"""Rebuild both downloadable Python formats from the fieldbook's browser labs."""
import json
from pathlib import Path
import re
import textwrap

AI = Path(__file__).resolve().parents[1] / "ai"
SITE = "https://viragtripathi.github.io/ai/"
NOTICE = (AI.parent / "LICENSE").read_text(encoding="utf-8").splitlines()[0]
LICENSE_URL = "https://viragtripathi.github.io/licensing.html"


def read_labs(file="labs", variable="labs"):
    # The assignments deliberately use JSON arrays, so the build never evaluates JavaScript.
    raw = (AI / f"content/{file}.js").read_text(encoding="utf-8").strip()
    labs = json.loads(raw.removeprefix(f"window.{variable} = ").removesuffix(";"))
    seen = set()
    for lab in labs:
        key = lab["id"]
        if key in seen or not re.fullmatch(r"[a-z][a-z0-9-]{0,48}", key):
            raise ValueError(f"Duplicate or invalid lab ID {key!r}")
        seen.add(key)
        compile(lab["code"], key, "exec")
    return labs


def markdown(key, text):
    return {"cell_type": "markdown", "metadata": {}, "id": key,
            "source": text.strip().splitlines(keepends=True)}


def notebook(labs):
    contents = "\n".join(
        f"{i}. [{lab['title']}](#lab-{lab['id']})"
        for i, lab in enumerate(labs, 1)
    )
    cells = [markdown("contents", f"""
<a id="labs"></a>

# AI Engineering Fieldbook
**{len(labs)} Python labs · Virag Tripathi** · [Interactive guide]({SITE})

{NOTICE} [Copyright & Licensing]({LICENSE_URL})

Start anywhere with a Python 3.10+ kernel. Every exercise uses synthetic data
and the standard library, including SQLite. You can work offline without a GPU or API key.

1. Predict the result before you read the saved output.
2. Click the code cell and press **Shift + Enter** to run it.
3. Change one input, rerun the cell, then explain the difference to a teammate.

To keep the original examples, save a working copy first. Use **Run All** to try the whole collection.

## Choose a lab

{contents}
""")]
    for i, lab in enumerate(labs, 1):
        key = lab["id"]
        cells.append(markdown(key + "-intro", f"""
<a id="lab-{key}"></a>

## {i:02d} · {lab['title']}

{lab['lead']}

`{key}` · [Read the lesson]({SITE}#lesson/{lab['lesson']}) · [All labs](#labs)
"""))
        cells.append({
            "cell_type": "code", "id": key, "execution_count": i,
            "metadata": {"tags": [lab["lesson"]]},
            "source": lab["code"].splitlines(keepends=True),
            "outputs": [{"output_type": "stream", "name": "stdout",
                         "text": lab["output"].splitlines(keepends=True)}]
        })
        cells.append(markdown(key + "-review", f"""
> **Try it yourself**
>
> {lab['challenge']}

**What to notice**

{lab['explain']}
"""))
    return {
        "nbformat": 4, "nbformat_minor": 5,
        "metadata": {
            "kernelspec": {"name": "python3", "display_name": "Python 3", "language": "python"},
            "language_info": {"name": "python"},
        },
        "cells": cells,
    }


RUNNER = '''
def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                    formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("ids", nargs="*", help="Lab IDs to run. Defaults to all labs.")
    parser.add_argument("--list", action="store_true", help="Show the lab directory.")
    parser.add_argument("--check", action="store_true", help="Compare with the original output.")
    args = parser.parse_args()
    if args.list:
        for key, (title, _, _) in LABS.items():
            print(f"{key:25} {title}")
        return
    selected = args.ids or list(LABS)
    for key in selected:
        if key not in LABS:
            parser.error(f"Unknown lab {key!r}. Use --list to see available IDs.")
    for key in selected:
        title, run, expected = LABS[key]
        print(f"\\n{title} [{key}]")
        if args.check:
            with redirect_stdout(io.StringIO()) as capture:
                run()
            if capture.getvalue() != expected:
                raise SystemExit(f"Output changed for {key}. Received {capture.getvalue()!r}")
            print("Output matches.")
        else:
            run()


if __name__ == "__main__":
    main()
'''


def python_script(labs):
    parts = [f'''"""AI Engineering Fieldbook · Virag Tripathi

Use Python 3.10+ with SQLite. Each lab uses synthetic data and runs offline.
Run all labs      python3 ai-labs.py
List lab IDs      python3 ai-labs.py --list
Run one lab       python3 ai-labs.py pizza-prices
Check originals   python3 ai-labs.py --check

Edit one input in a lab function below and rerun it to test a prediction.

{NOTICE}
{LICENSE_URL}
"""
import argparse
from contextlib import redirect_stdout
import io
''']
    entries = []
    for i, lab in enumerate(labs, 1):
        key = lab["id"]
        name = "lab_" + key.replace("-", "_")
        notes = "\n#\n".join(
            textwrap.fill(t, width=86, break_on_hyphens=False,
                          initial_indent="# ", subsequent_indent="# ")
            for t in (lab["lead"], lab["challenge"], lab["explain"])
        )
        parts.append(f"\n\n# {i:02d} · {lab['title']} [{key}]\n"
                     f"# {SITE}#lesson/{lab['lesson']}\n{notes}\n"
                     f"def {name}():\n{textwrap.indent(lab['code'].rstrip(), '    ')}\n")
        entries.append(f"    {key!r}: ({lab['title']!r}, {name},\n"
                       f"        {lab['output']!r}),\n")
    return "".join(parts) + "\n\nLABS = {\n" + "".join(entries) + "}\n\n" + RUNNER


def essentials(topics):
    parts = [f'''"""Python essentials · Virag Tripathi

Run all the examples with Python 3.10 or newer.
    python3 python-essentials.py

Run one example by its ID or check that the originals still match.
    python3 python-essentials.py values
    python3 python-essentials.py --list
    python3 python-essentials.py --check

{NOTICE}
{LICENSE_URL}
"""
import argparse
from contextlib import redirect_stdout
import io
''']
    entries = []
    for i, topic in enumerate(topics, 1):
        key = topic["id"]
        name = "example_" + key.replace("-", "_")
        parts.append(f"\n\n# {i:02d} · {topic['section']} · {topic['title']} [{key}]\n")
        for note in (topic["lead"], topic["tip"], topic["pitfall"],
                     "Try it. " + topic["challenge"], topic["explain"]):
            parts.append(textwrap.fill(note, width=86, break_on_hyphens=False,
                                       initial_indent="# ", subsequent_indent="# ") + "\n")
        parts.append(f"def {name}():\n{textwrap.indent(topic['code'].rstrip(), '    ')}\n")
        entries.append(f"    {key!r}: ({topic['title']!r}, {name}, {topic['output']!r}),\n")
    return "".join(parts) + "\n\nLABS = {\n" + "".join(entries) + "}\n\n" + RUNNER


if __name__ == "__main__":
    labs = read_labs()
    script = python_script(labs)
    compile(script, "ai-labs.py", "exec")
    data = json.dumps(notebook(labs), ensure_ascii=False, indent=1)
    (AI / "ai-labs.ipynb").write_text(data + "\n", encoding="utf-8")
    (AI / "ai-labs.py").write_text(script, encoding="utf-8")
    print(f"Built a notebook and Python script with {len(labs)} labs each.")
    topics = read_labs("python", "pythonTopics")
    examples = essentials(topics)
    compile(examples, "python-essentials.py", "exec")
    (AI / "python-essentials.py").write_text(examples, encoding="utf-8")
    print(f"Built {len(topics)} standalone Python examples.")
