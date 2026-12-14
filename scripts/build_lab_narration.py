"""Render the seven Lab briefings. Uses the same model files as build_narration.py."""
import argparse
import json
from pathlib import Path
import subprocess

import build_narration as narration


def briefings():
    source = r"""
const fs = require('node:fs'), vm = require('node:vm');
const source = fs.readFileSync('assets/lab.js','utf8');
const start = source.indexOf('const missions =');
const end = source.indexOf('let progress =', start);
if (start < 0 || end < 0) throw Error('Could not locate mission declarations');
const data = vm.runInNewContext(source.slice(start, end) + '\n[...missions,freePlay]',
  {window:{LabAliens:{},LabLanguage:{}}});
process.stdout.write(JSON.stringify(Object.fromEntries(
  data.map(m => [m.id, m.definition + ' ' + m.intro]))));
"""
    return json.loads(subprocess.check_output(['node', '-e', source], cwd=narration.ROOT))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--model-dir', required=True, type=Path)
    args = parser.parse_args()
    clips = briefings()
    narration.AUDIO = narration.ROOT / 'lab' / 'audio'
    narration.AUDIO.mkdir(exist_ok=True)
    narration.initialize(args.model_dir)
    for clip in clips.items():
        print(narration.render(clip), flush=True)


if __name__ == '__main__':
    main()
