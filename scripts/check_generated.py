"""Compare committed pages and downloads against a clean build in a temporary directory."""
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

import build_narration
import build_order_starter

ROOT = Path(__file__).resolve().parents[1]
BUILDS = {
    'scripts/build_site.py': ('index.html', 'licensing.html', 'work/ai.html', 'work/debezium.html', 'work/ibm.html'),
    'scripts/build_ai_labs.py': ('ai/ai-labs.py', 'ai/ai-labs.ipynb', 'ai/python-essentials.py'),
    'scripts/build_order_starter.py': ('ai/order-service.zip',),
    'scripts/build_lab.py': ('lab/Pips-AI-Lab.html',),
}
INPUTS = (
    'LICENSE', 'content/portfolio.json', 'ai/content/labs.js', 'ai/content/python.js',
    *build_order_starter.INPUTS,
    'lab/index.html', 'lab/audio/*.mp3', 'assets/favicon.svg', 'assets/*.css', 'assets/*.js',
)


def main():
    errors = []
    # Check the text sent to Kokoro without loading the optional voice model.
    for name, text in build_narration.course().items():
        if name.startswith('intro-') and re.search(r'\b(A I|L L Ms)\b', build_narration.spoken(text)):
            errors.append(f'{name}: keep AI and LLMs intact for natural pronunciation')
    with TemporaryDirectory(prefix='portfolio-build-') as directory:
        work = Path(directory)
        # Copy only inputs so an omitted output cannot pass by accident.
        for pattern in (*BUILDS, *INPUTS):
            for source in ROOT.glob(pattern):
                target = work / source.relative_to(ROOT)
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(source, target)
        (work / 'work').mkdir()
        for script, outputs in BUILDS.items():
            subprocess.run([sys.executable, script], cwd=work, check=True)
            for name in outputs:
                actual, expected = ROOT / name, work / name
                if not expected.is_file():
                    errors.append(f'{script} did not produce {name}')
                elif not actual.is_file() or actual.read_bytes() != expected.read_bytes():
                    errors.append(f'{name} is missing or outdated. Run python3 {script}')
    if errors:
        raise SystemExit('\n'.join(errors))
    print('PASS: Generated portfolio pages, Fieldbook downloads and offline game match their sources.')


if __name__ == '__main__':
    main()
