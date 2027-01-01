# Virag Tripathi — portfolio

My portfolio, selected project stories, and two-page resume.

**Live site:** https://viragtripathi.github.io/

The site uses static HTML, CSS, and JavaScript. Python scripts generate the main pages, resume, and social preview image. Generated files are committed so GitHub Pages can serve the site directly from `main`.

## Copyright & Licensing

© 2026 Virag Tripathi. All rights reserved.

You may share links, study and run the materials offline, and privately adapt the code and exercises for personal, noncommercial learning. See the [license](LICENSE) for professional review, reuse permissions and third-party rights. For other uses, [contact Virag](mailto:virag.tripathi@gmail.com).

The [public licensing page](https://viragtripathi.github.io/licensing.html) is generated from `LICENSE`. Keep each section heading on its own line above its paragraph and separate sections with a blank line. Run `python3 scripts/build_site.py` after editing the terms.

## Work on the site

```sh
git clone https://github.com/viragtripathi/viragtripathi.github.io.git
cd viragtripathi.github.io
python3 -m venv .venv
.venv/bin/pip install -r scripts/requirements.txt
```

| File | Purpose |
| --- | --- |
| `scripts/build_site.py` | Homepage, case studies, licensing page and shared layout |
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

For a standalone site bundle, install Node 18+ so the exporter can read the narration list, then run `python3 scripts/export_public.py /path/to/empty-output-directory`. This optional exporter copies only the rendered pages and assets.

Keep credentials, local planning documents, and working notes out of commits. The `docs/` and `notes/` folders are reserved for ignored local notes.

## AI Engineering Fieldbook

The guide at [viragtripathi.github.io/ai/](https://viragtripathi.github.io/ai/) is a standalone static app. It uses hash URLs so deep links work on GitHub Pages without redirects. Edit the six chapter files, interview bank and Python exercises in `ai/content/`. Keep IDs stable for links and saved progress. Rebuild the downloadable exercises and run checks with Python 3.10+ and Node 18+.

```sh
python3 scripts/build_ai_labs.py
python3 scripts/build_order_starter.py
node scripts/check_ai.cjs
node scripts/check_data_sql.cjs
python3 scripts/check_site.py
```

Append new definitions to a lesson’s `terms` array. Glossary links and saved flashcards use the lesson ID and the term’s original position in that list. The dotted words, glossary, search and flashcards all use those same definitions. Add alternate names or limits for ambiguous words in `ai/definitions.js`.

The [Python essentials guide](ai/index.html#python) shares the browser editor with the AI labs. Edit `ai/content/python.js` to change the examples, tips, pitfalls and challenges. The lab build command also generates `ai/python-essentials.py`. Run it with `--list`, an example ID like `generators`, or `--check`.

Serve the repository over HTTP for the browser Python worker. Open /ai/ and press Run code inside a lab to load Pyodide 0.27.7 from jsDelivr. No credentials are needed. Downloadable Python exercises use the standard library, including SQLite. Progress stays in local storage. Use **Review saved cards** to practice terms marked for later.

### Visual guides and audio

[What is an LLM?](ai/index.html#llm) follows Flight 42 through eight scenes inspired by [Andrej Karpathy’s talk](https://www.youtube.com/watch?v=zjkBMFhNj_g). Each scene links to the relevant moment in the talk. Edit the narration, timing and lesson links in `ai/llm-scenes.js` and the local simulations in `ai/llm.js`.

[From numbers to ChatGPT](ai/index.html#chatbot) is an interactive nine-scene guide. Edit the captions and lesson links in `ai/chatbot-scenes.js` and the exercises in `ai/chatbot.js`.

The [data systems interview](ai/index.html#data) connects a Google Cloud order flow to [deployment practice](ai/index.html#data/deploy), [43 questions](ai/index.html#data/questions) and a [timed round](ai/index.html#data/round). Edit the questions in `ai/content/data-*.js`. The interactive diagrams live in `ai/data-architecture.js` and `ai/data-examples.js`. The architecture and rollout are simulations. The [order service](ai/data-starter/README.md) implements the write path with Python and PostgreSQL. Run `python3 scripts/build_order_starter.py` to refresh the download after edits. The build packages only the files listed in the script and the repository license.

Serve the Fieldbook over HTTP to use the SQL editor. Its worker loads the locally bundled [sql.js 1.13.0](https://github.com/sql-js/sql.js/releases/tag/v1.13.0) JavaScript and WebAssembly from `ai/vendor/sqljs/` under the included [license](ai/vendor/sqljs/LICENSE). Each run gets a new SQLite database. Keep PostgreSQL solutions separate from SQLite adaptations and run `node scripts/check_data_sql.cjs` after changing the fixtures or the runtime.

[Hill climbing in practice](ai/index.html#hill-climbing) explores how the number of passages affects an assistant’s answers on 100 simulated questions. Try both score patterns in `ai/hill-climbing.js` and compare starting points. The glossary definitions live with the evaluation lesson in `ai/content/production.js`.

[Why neurons need a bend](ai/index.html#activations) uses a pond and a surrounding trail to show how nonlinear activations change a decision boundary. Its five captions are in `ai/activation-scenes.js`. The plots and training steps in `ai/activations.js` use the same 32 synthetic points. Training keeps the hidden units fixed and updates the final weight and bias.

All three narrated guides use `ai/visual-guide.js` for narration, timed captions and playback controls. Each scene also works at the reader’s pace. Keep “AI” together in recording scripts so Kokoro pronounces the first letter correctly. Device speech uses a separate pronunciation rule in `ai/voice.js`.

The [GPU inference playground](ai/index.html#gpu) follows a recipe request from the host to an H100, then explores streaming, memory, batching, [hardware comparisons](ai/index.html#gpu/compare), [capacity planning](ai/index.html#gpu/plan), routing, a [dinner-rush interview](ai/index.html#gpu/surge) and [19 practice questions](ai/index.html#gpu/practice). The map, stream and memory experiments live in `ai/gpu.js`. The other six steps each have a script and stylesheet named after the route, such as `ai/gpu-plan.js` and `ai/gpu-plan.css`. The examples use synthetic workloads and run locally. Keep the URLs in `gpuGuide.stops` stable for links from lessons and search. Run `node scripts/check_definitions.cjs` with the test DOM to check all nine steps.

The Fieldbook and Pip’s AI Lab start quietly. The music button uses `assets/ambience.js` and `assets/music.js` to play soft tones locally. Music drops in volume during speech. The sound effects button controls the short cues independently. The online pages load individual synthetic MP3 recordings on demand. The Fieldbook can use browser speech for definitions and missing clips, which may involve an online service.

Normal builds use the recordings in `ai/audio/` and `lab/audio/`. To regenerate them after a script change, install the optional voice packages in a separate environment with Python 3.12. Put `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [Kokoro ONNX v1.0 release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) outside the repository. Set `MODEL_DIR` to that folder. The scripts use the [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) English voice `af_heart`.

```sh
python3 -m pip install kokoro-onnx==0.6.1 soundfile==0.14.0
python3 scripts/build_narration.py --model-dir "$MODEL_DIR" story-weights story-activation-hinge lesson-attention
python3 scripts/build_lab_narration.py --model-dir "$MODEL_DIR"
python3 scripts/build_lab.py
```

Omit the clip names to render the full Fieldbook, including the six chapter introductions, lessons, prompts, follow-ups and all three narrated guides. Check the changed audio against its text before committing. Regenerate the portable game whenever the Lab recordings change.

## Saffron portfolio and Pip’s AI Lab

The home page and three stories share `assets/site.css` and `assets/site.js`. The hero uses the checked-in `assets/sun.webp` for its static layer. `assets/solar.js` shares its projection with the artwork generator and animates only the highlights and motion. The three links, navigation, case studies and writing links remain available without JavaScript.

The homepage and Fieldbook share six orbiting AI concepts in `assets/orbit.js` and `assets/orbit.css`. The planets use procedurally shaded surfaces from `assets/worlds.js` with a CSS fallback. The theme control uses `assets/theme.js` and `assets/theme.css` and saves the selected palette under `vt:theme`. The game build bundles those shared files into the offline edition.

The [AI Lab](lab/index.html) runs in the browser without an account or API key. Six guided missions cover supervised learning, shortcuts in training data, nearest neighbors, next-word prediction, grounding, and reinforcement learning. The separate free-play studio trains a 2–10–1 classifier on a player's points. Completed mission IDs stay in local storage when available. Nothing from the drawing canvas is saved. Sound is opt-in.

- Edit the map, lessons and common UI in `assets/lab.js`, `assets/lab.css`, `assets/pip.js` and `lab/index.html`.
- Mission implementations are in `assets/lab-aliens.js`, `assets/lab-language.js` and `assets/lab-rover.js`. The network and drawing tools live in `assets/lab-studio.js`.
- Run `python3 scripts/build_lab.py` after any game change. Commit the generated `lab/Pips-AI-Lab.html` with its sources. The download embeds all six missions, the studio and artwork. The optional NASA, portfolio and Fieldbook links need internet access.

The validation workflow runs on pull requests and manual dispatch. It does not publish the site. Run the checks locally before a direct push to `main`. The interactive checks use Node 18+ and a test-only DOM implementation. They exercise narration, music, keyboard controls, saved progress, the Fieldbook and both game editions. Check visual layout, animation and sound in browsers separately.

```sh
python3 scripts/check_site.py
python3 scripts/check_generated.py
node --check assets/site.js
node scripts/check_ai.cjs
node scripts/check_data_sql.cjs
node scripts/check_ambience.cjs
git diff --check
npm install --prefix .venv/lab-tests --no-save --no-package-lock --ignore-scripts domino@2.1.6
NODE_PATH="$PWD/.venv/lab-tests/node_modules" node scripts/check_chatbot.cjs
NODE_PATH="$PWD/.venv/lab-tests/node_modules" node scripts/check_terminal.cjs
NODE_PATH="$PWD/.venv/lab-tests/node_modules" node scripts/check_definitions.cjs
NODE_PATH="$PWD/.venv/lab-tests/node_modules" node scripts/check_orbits.cjs
NODE_PATH="$PWD/.venv/lab-tests/node_modules" node scripts/check_lab.cjs
NODE_PATH="$PWD/.venv/lab-tests/node_modules" node scripts/check_lab.cjs --offline
```

Artwork regeneration is optional. The standard site build uses the checked-in images. For a new sun or game share image, use Node 22+ with `@napi-rs/canvas@0.1.100` and `sharp@0.35.5` available to Node. Run `node scripts/build_sun.cjs` before `python3 scripts/build_social.py`, and run `node scripts/build_lab_card.cjs` after changing Pip’s appearance.

## Family journal

The [family journal](https://viragtripathi.github.io/journal/) is built by
[viragtripathi/journal](https://github.com/viragtripathi/journal) with Jekyll.
Edit posts in that repository. The portfolio links to the Journal in its
navigation and writing section, and provides the shared theme and navigation styles.
