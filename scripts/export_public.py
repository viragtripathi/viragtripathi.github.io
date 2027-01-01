"""Export the rendered website. Requires Node to read the Fieldbook clip names."""
import argparse
from pathlib import Path
import re
import shutil

if __name__ == '__main__' and not __package__:
    from build_narration import course
else:
    from scripts.build_narration import course

ROOT = Path(__file__).resolve().parents[1]


def narration_files():
    # The renderer also accepts custom recordings. Publish only course clips.
    for stem in course():
        if not re.fullmatch(r'(lesson|prompt|followup|story|intro)-[a-z0-9-]+', stem):
            raise ValueError(f'Unexpected narration name: {stem}')
        yield f'ai/audio/{stem}.mp3'


PUBLIC_FILES = (
    'index.html', 'resume.html', 'terminal.html', 'licensing.html', 'LICENSE',
    'assets/theme.js', 'assets/theme.css', 'assets/orbit.js', 'assets/orbit.css', 'assets/worlds.js',
    'assets/ambience.js', 'assets/music.js',
    'lab/index.html', 'lab/Pips-AI-Lab.html', 'assets/pip.js', 'assets/lab.js', 'assets/lab.css',
    'assets/lab-aliens.js', 'assets/lab-studio.js', 'assets/lab-language.js', 'assets/lab-language.css',
    *(f'lab/audio/{name}.mp3' for name in ('labels','shortcuts','signals','words','evidence','rover','studio')),
    'assets/lab-rover.js', 'assets/lab-rover.css',
    'assets/cover-ai.svg', 'assets/cover-debezium.svg', 'assets/cover-ibm.svg',
    'assets/solar.js', 'assets/sun.webp', 'assets/lab-social.png',
    'ai/ai-labs.ipynb',
    'ai/ai-labs.py', 'ai/python-essentials.py',
    'ai/art.js',
    'ai/voice.js', 'ai/visual-guide.js', 'ai/chatbot-scenes.js', 'ai/chatbot.js', 'ai/chatbot.css',
    'ai/llm-scenes.js', 'ai/llm.js', 'ai/llm.css',
    'ai/gpu.js', 'ai/gpu.css', 'ai/gpu-batch.js', 'ai/gpu-batch.css', 'ai/gpu-surge.js', 'ai/gpu-surge.css',
    'ai/gpu-compare.js', 'ai/gpu-compare.css', 'ai/gpu-plan.js', 'ai/gpu-plan.css',
    'ai/gpu-serve.js', 'ai/gpu-serve.css', 'ai/gpu-practice.js', 'ai/gpu-practice.css',
    'ai/activation-scenes.js', 'ai/activations.js',
    *narration_files(),
    'ai/content/agents.js', 'ai/content/chapters.js',
    'ai/content/foundations.js',
    'ai/content/inference.js',
    'ai/content/interviews.js',
    'ai/content/data-systems.js', 'ai/content/data-sql.js', 'ai/content/data-cloud.js',
    'ai/data-architecture.js', 'ai/data-examples.js', 'ai/data-guide.js', 'ai/data-guide.css', 'ai/data-worker.js',
    'ai/vendor/sqljs/sql-wasm.js', 'ai/vendor/sqljs/sql-wasm.wasm', 'ai/vendor/sqljs/LICENSE',
    'ai/order-service.zip',
    'ai/content/labs.js',
    'ai/content/models.js', 'ai/content/python.js',
    'ai/content/production.js',
    'ai/content/retrieval.js',
    'ai/definitions.js',
    'ai/fieldbook.css',
    'ai/fieldbook.js',
    'ai/index.html',
    'ai/python-worker.js',
    'ai/sims.css',
    'ai/sims.js',
    'ai/hill-climbing.js', 'ai/hill-climbing.css',
    'ai/sun.svg',

    'work/debezium-explainer.html', 'assets/debezium-explainer.css', 'assets/debezium-explainer.js',
    'work/ai.html', 'work/debezium.html', 'work/ibm.html',
    'assets/site.css', 'assets/site.js', 'assets/resume.css', 'assets/resume.js',
    'assets/favicon.svg', 'assets/virag-portrait.jpg',
    'assets/codex-demo.mp4', 'assets/codex-poster.jpg',
    'assets/social-preview.png', 'assets/virag-tripathi-resume.pdf',
)


def export(destination, root=ROOT):
    root = Path(root).resolve()
    destination = Path(destination).resolve()
    if destination.exists() and any(destination.iterdir()):
        raise ValueError('Export destination must be empty')
    for name in PUBLIC_FILES:
        source = root / name
        if not source.is_file() or source.is_symlink() or source.resolve() != source:
            raise ValueError(f'Expected a regular public artifact: {name}')
    destination.mkdir(parents=True, exist_ok=True)
    for name in PUBLIC_FILES:
        target = destination / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(root / name, target)
    (destination / '.nojekyll').touch()
    print(f'Exported {len(PUBLIC_FILES)} public artifacts and .nojekyll to {destination}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path)
    export(parser.parse_args().destination)
