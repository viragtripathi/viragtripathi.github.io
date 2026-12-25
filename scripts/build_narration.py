"""Render on-demand Fieldbook narration locally with Kokoro 1.0.

Install kokoro-onnx==0.6.1 and soundfile==0.14.0, then point --model-dir at a directory
containing kokoro-v1.0.onnx and voices-v1.0.bin. --extra accepts a JSON
object mapping clip names (without .mp3) to plain text, instead of the course.
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
import time

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / 'ai' / 'audio'


def course():
    """Read only the repository's trusted course declarations, as in check_ai."""
    source = r"""
const fs = require('node:fs'), vm = require('node:vm');
const context = vm.createContext({window:{lessons:[]}});
for (const file of ['chapters','foundations','models','retrieval','agents','inference','production','interviews']) {
  const path = 'ai/content/' + file + '.js';
  vm.runInContext(fs.readFileSync(path, 'utf8'), context, {filename:path});
}
const clips = {};
for (const t of context.window.fieldbookChapters) {
  // Kokoro reads AI as "ay eye". Spacing the letters makes A an unstressed article.
  clips['intro-'+t.id] = (t.title + '. ' + t.desc).replaceAll('&','and')
    .replaceAll('RAG','rag').replaceAll('GPU','G P U');
}
for (const l of context.window.lessons) {
  const parts = [l.title,l.question,l.lead,...(l.wordSwap||[]),l.example,...l.steps.flat(),l.bridge,l.pitfall];
  clips['lesson-'+l.id] = parts.map(s => /[.!?]$/.test(s) ? s : s+'.').join(' ');
}
for (const x of context.window.interviews) {
  clips['prompt-'+x.id] = x.prompt;
  clips['followup-'+x.id] = x.followup;
}
for (const story of ['ai/chatbot-scenes.js','ai/activation-scenes.js','ai/llm-scenes.js']) {
  vm.runInContext(fs.readFileSync(story, 'utf8'), context, {filename:story});
}
for (const s of [...context.window.chatbotScenes, ...context.window.activationScenes, ...context.window.llmScenes]) {
  clips['story-'+s.key] = s.text.replaceAll('ChatGPT','Chat G P T')
    .replaceAll('pretraining','pre-training')
    .replaceAll('ReLU', 'ree loo')
    .replaceAll('an ID','an I D').replaceAll('That ID','That I D');
}
process.stdout.write(JSON.stringify(clips));
"""
    return json.loads(subprocess.check_output(['node', '-e', source], cwd=ROOT))


def price(match):
    dollars, cents = match.groups()
    if cents and len(cents) != 2:
        return f'{dollars}.{cents} dollars'
    # "A twelve dollar refund", but "a refund of twelve dollars".
    adjective = re.search(r'\b(a|an|one) (?:real )?$', match.string[:match.start()], re.I)
    units = []
    if dollars != '0' or not cents:
        units.append(dollars + (' dollar' if adjective or dollars == '1' else ' dollars'))
    if cents and int(cents):
        units.append(str(int(cents)) + (' cent' if adjective or cents == '01' else ' cents'))
    return ' and '.join(units) or 'zero dollars'


def spoken(text):
    """Expand notation for speech without changing visible lesson text."""
    words = {
        'RoPE': 'rope', 'HyDE': 'Hyde', 'GraphRAG': 'graph rag', 'IDs': 'identifiers',
        'GPUs': 'G P U’s', 'KiB': 'kibibytes', 'MiB': 'mebibytes', 'GiB': 'gibibytes',
        'GB': 'gigabytes', 'TFLOP/s': 'teraflops per second', 'TB/s': 'terabytes per second',
        'yes/no': 'yes or no', 'key/value': 'key value', 'tools/': 'tools slash ',
        '√': ' square root of ', '×': ' times ', '÷': ' divided by ', '²': ' squared ',
        '+': ' plus ', '=': ' equals ', '≈': ' approximately equals ', '−': ' minus ',
        '/': ' over ', '–': ' through ', '_': ' ', '%': ' percent',
        '{"report_id":"B17"}': 'report ID, B seventeen',
    }
    text = re.sub('|'.join(map(re.escape, words)), lambda m: words[m[0]], text)
    text = re.sub(r'\$(\d+(?:,\d{3})*)(?:\.(\d+))?', price, text)
    text = re.sub(r'(\d):00\b', r"\1 o'clock", text)
    text = re.sub(r'(\d):0(\d)', r'\1 oh \2', text)
    text = re.sub(r'(\d):(\d)', r'\1 \2', text)
    return ' '.join(text.split())


def initialize(directory):
    import onnxruntime as rt
    from kokoro_onnx import Kokoro
    global engine
    options = rt.SessionOptions()
    options.intra_op_num_threads = 4
    session = rt.InferenceSession(str(directory / 'kokoro-v1.0.onnx'), sess_options=options,
                                  providers=['CPUExecutionProvider'])
    engine = Kokoro.from_session(session, str(directory / 'voices-v1.0.bin'))


def render(item):
    import numpy as np
    import soundfile as sf
    name, text = item
    samples, rate = engine.create(spoken(text), voice='af_heart', speed=1.02, lang='en-us')
    if not len(samples) or not np.isfinite(samples).all() or not samples.any():
        raise ValueError(f'Invalid narration for {name}')
    dest = AUDIO / (name + '.mp3')
    with TemporaryDirectory(dir=AUDIO) as work:
        temporary = Path(work) / dest.name
        sf.write(temporary, samples, rate, compression_level=.75)
        temporary.replace(dest)
    seconds = len(samples) / rate
    return f'{name} {seconds:.1f}s {dest.stat().st_size * 8 / seconds / 1000:.1f}kbps'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--model-dir', required=True, type=Path)
    parser.add_argument('--extra', type=Path)
    parser.add_argument('--jobs', type=int, default=1)
    parser.add_argument('names', nargs='*', help='Only generate these clip names, e.g. lesson-attention')
    args = parser.parse_args()
    if args.jobs < 1:
        parser.error('--jobs must be positive')
    for filename in ('kokoro-v1.0.onnx', 'voices-v1.0.bin'):
        if not (args.model_dir / filename).is_file():
            parser.error(f'Missing {filename} in {args.model_dir}')
    clips = json.loads(args.extra.read_text()) if args.extra else course()
    if not isinstance(clips, dict):
        parser.error('Expected a JSON object mapping clip names to narration text')
    unknown = set(args.names) - clips.keys()
    if unknown:
        parser.error('Unknown clip names: ' + ', '.join(sorted(unknown)))
    if args.names:
        clips = {name: clips[name] for name in args.names}
    if not clips or not all(re.fullmatch('[a-z0-9-]+', name) and isinstance(text, str) and text.strip()
                            for name, text in clips.items()):
        parser.error('Expected filename stems and nonempty text')
    AUDIO.mkdir(exist_ok=True)
    start = time.monotonic()
    with ProcessPoolExecutor(args.jobs, initializer=initialize, initargs=(args.model_dir,)) as pool:
        for i, status in enumerate(pool.map(render, clips.items()), 1):
            print(f'{i}/{len(clips)} after {time.monotonic()-start:.1f}s, {status}', flush=True)


if __name__ == '__main__':
    main()
