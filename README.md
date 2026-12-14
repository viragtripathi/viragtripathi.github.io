# Virag Tripathi — portfolio

My portfolio, selected project stories, and two-page resume.

**Live site:** https://viragtripathi.github.io/

The site uses static HTML, CSS, and JavaScript. Python scripts generate the main pages, resume, and social preview image. Generated files are committed so GitHub Pages can serve the site directly from `main`.

## Work on the site

```sh
git clone https://github.com/viragtripathi/viragtripathi.github.io.git
cd viragtripathi.github.io
python3 -m venv .venv
.venv/bin/pip install -r scripts/requirements.txt
```

| File | Purpose |
| --- | --- |
| `scripts/build_site.py` | Homepage, case studies, and shared layout |
| `content/portfolio.json` | Project and writing links |
| `content/resume.json` | Resume content shared by the HTML and PDF |
| `assets/site.css` and `assets/site.js` | Site styling and interactions |
| `assets/resume.css` and `assets/resume.js` | Resume styling and optional terminal introduction |
| `work/debezium-explainer.html`, `assets/debezium-explainer.css`, `assets/debezium-explainer.js` | Interactive CDC walkthrough |
| `terminal.html` | Optional terminal interface |

Edit the source files, then rebuild the outputs you changed:

```sh
.venv/bin/python scripts/build_site.py
.venv/bin/python scripts/build_resume.py
.venv/bin/python scripts/build_social.py
.venv/bin/python scripts/check_site.py
node --check assets/site.js
node --check assets/resume.js
```

The social image builder uses system fonts. Set `PORTFOLIO_FONT_DIR` to a directory containing `Arial.ttf` and `Arial Bold.ttf` if needed. On Linux it also checks for DejaVu Sans.

## Preview

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765/. The site needs no runtime server beyond static file hosting.

## Publish

Commit the source changes and regenerated files, then push to `main`. GitHub Pages publishes from the repository root; `.nojekyll` keeps the files served as built.

For a standalone site bundle, run `python3 scripts/export_public.py /path/to/empty-output-directory`. This optional exporter copies only the rendered pages and assets.

Keep credentials, local planning documents, and working notes out of commits. The `docs/` and `notes/` folders are reserved for ignored local notes.

## AI Engineering Fieldbook

The guide at [viragtripathi.github.io/ai/](https://viragtripathi.github.io/ai/) is a standalone static app. It uses hash URLs so deep links work on GitHub Pages without redirects. Edit the six chapter files, interview bank and Python exercises in `ai/content/`. Keep IDs stable for links and saved progress. Rebuild the downloadable exercises and run checks with Python 3.10+ and Node 18+.

```sh
python3 scripts/build_ai_labs.py
node scripts/check_ai.cjs
python3 scripts/check_site.py
```

Append new definitions to a lesson’s `terms` array. Glossary links and saved flashcards use the lesson ID and the term’s original position in that list. The dotted words, glossary, search and flashcards all use those same definitions. Add alternate names or limits for ambiguous words in `ai/definitions.js`.

The [Python essentials guide](ai/index.html#python) shares the browser editor with the AI labs. Edit `ai/content/python.js` to change the examples, tips, pitfalls and challenges. The lab build command also generates `ai/python-essentials.py`. Run it with `--list`, an example ID like `generators`, or `--check`.

Serve the repository over HTTP for the browser Python worker. Open /ai/ and press Run code inside a lab to load Pyodide 0.27.7 from jsDelivr. No credentials are needed. Downloadable Python exercises use the standard library, including SQLite. Progress stays in local storage. The audio controls use Web Audio and the browser's optional speech synthesis.

## Saffron portfolio and Pip’s AI Lab

The home page and three stories share `assets/site.css` and `assets/site.js`. The hero uses the checked-in `assets/sun.webp` for its static layer. `assets/solar.js` shares its projection with the artwork generator and animates only the highlights and motion. The three links, navigation, case studies and writing links remain available without JavaScript.

The homepage and Fieldbook share six orbiting AI concepts in `assets/orbit.js` and `assets/orbit.css`. The planets use procedurally shaded surfaces from `assets/worlds.js` with a CSS fallback. The theme control uses `assets/theme.js` and `assets/theme.css` and saves the selected palette under `vt:theme`. The game build bundles those shared files into the offline edition.

The [AI Lab](lab/index.html) runs in the browser without an account or API key. Six guided missions cover supervised learning, shortcuts in training data, nearest neighbors, next-word prediction, grounding, and reinforcement learning. The separate free-play studio trains a 2–10–1 classifier on a player's points. Completed mission IDs stay in local storage when available. Nothing from the drawing canvas is saved. Sound is opt-in.

- Edit the map, lessons and common UI in `assets/lab.js`, `assets/lab.css`, `assets/pip.js` and `lab/index.html`.
- Mission implementations are in `assets/lab-aliens.js`, `assets/lab-language.js` and `assets/lab-rover.js`. The network and drawing tools live in `assets/lab-studio.js`.
- Run `python3 scripts/build_lab.py` after any game change. Commit the generated `lab/Pips-AI-Lab.html` with its sources. The download embeds all six missions, the studio and artwork. The optional NASA, portfolio and Fieldbook links need internet access.

Run the game checks with Node 18+ and a test-only DOM implementation. These exercise both editions, retries, keyboard controls, progress, resets and lesson links. Check visual layout, animation and sound in browsers separately.

```sh
npm install --prefix .venv/lab-tests --no-save --no-package-lock --ignore-scripts domino@2.1.6
NODE_PATH="$PWD/.venv/lab-tests/node_modules" node scripts/check_definitions.cjs
NODE_PATH="$PWD/.venv/lab-tests/node_modules" node scripts/check_orbits.cjs
NODE_PATH="$PWD/.venv/lab-tests/node_modules" node scripts/check_lab.cjs
NODE_PATH="$PWD/.venv/lab-tests/node_modules" node scripts/check_lab.cjs --offline
```

Artwork regeneration is optional. The standard site build uses the checked-in images. For a new sun or game share image, use Node 22+ with `@napi-rs/canvas@0.1.100` and `sharp@0.35.5` available to Node. Run `node scripts/build_sun.cjs` before `python3 scripts/build_social.py`, and run `node scripts/build_lab_card.cjs` after changing Pip’s appearance.

## Family journal

Posts live at `/journal/<slug>/`. To publish another post, create a folder with an
`index.html` and cover image. Add a record to `content/journal.json` using the
author’s public byline and the month or day of publication. The index sorts by date.
The demo, code download and note are optional. Add new public files to
`scripts/export_public.py`, then run `python3 scripts/build_site.py` and
`python3 scripts/check_site.py`.

The Morphics reader uses manuscript line numbers for chapter and proof navigation.
After editing, run `node scripts/check_morphics.cjs` with Python 3.10 or later.
It compares the Python download with the appendix, runs the finite checks and
validates the displayed results and the memory sliders. To regenerate the cover
from the article’s renderer, use `node scripts/build_morphics_cover.cjs` with Node 22 or later.
