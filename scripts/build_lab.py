"""Make the AI Lab available as one portable, offline HTML download."""
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / 'lab'
ASSETS = ROOT / 'assets'
BASE = 'https://viragtripathi.github.io/'


def build():
    page = (LAB / 'index.html').read_text()
    logo = base64.b64encode((ASSETS / 'favicon.svg').read_bytes()).decode('ascii')
    page = page.replace('../assets/favicon.svg', 'data:image/svg+xml;base64,' + logo)
    page = re.sub(r' *<a href="Pips-AI-Lab.html" download>[^<]*</a>\n', '', page)
    page = re.sub(
        r'<link rel="stylesheet" href="../assets/([\w.-]+)">',
        lambda m: '<style>\n' + (ASSETS / m[1]).read_text() + '\n</style>',
        page,
    )
    def inline_script(name):
        source = (ASSETS / name).read_text()
        if name == 'lab.js':
            clips = {
                file.stem: 'data:audio/mpeg;base64,' + base64.b64encode(file.read_bytes()).decode('ascii')
                for file in sorted((LAB / 'audio').glob('*.mp3'))
            }
            if len(clips) != 7 or 'const offlineBriefings = null;' not in source:
                raise ValueError('Expected seven Lab briefings and a place to embed them')
            source = source.replace('const offlineBriefings = null;',
                                    'const offlineBriefings = ' + json.dumps(clips) + ';')
        if '</script' in source.lower():
            raise ValueError(f'Unexpected closing tag in {name}')
        return '<script>\n' + source + '\n</script>'

    # Preserve blocking scripts in the head so the saved theme applies before paint.
    page = re.sub(
        r'<script src="../assets/([\w.-]+)"></script>',
        lambda m: inline_script(m[1]),
        page,
    )
    # The deferred game modules need the play area to exist before they run.
    pattern = r' *<script src="../assets/([\w.-]+)" defer></script>\n'
    scripts = [inline_script(name) for name in re.findall(pattern, page)]
    if not scripts:
        raise ValueError('No game modules found')
    page = re.sub(pattern, '', page).replace('</body>', '\n'.join(scripts) + '\n</body>')
    page = page.replace('href="../', 'href="' + BASE)
    if '../assets/' in page or '<script src=' in page or 'rel="stylesheet"' in page:
        raise ValueError('Offline edition still depends on another file')
    (LAB / 'Pips-AI-Lab.html').write_text(page)
    print(f'Built portable AI Lab with {len(scripts)} embedded modules.')


if __name__ == '__main__':
    build()
