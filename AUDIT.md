# Audit

## Verdict: keep and extend

The existing web app is plain HTML, CSS and JavaScript with no build step, which is the stack the brief asks for. Its styles, keyboard handling and safe DOM code were reused. The word-score activity was kept as a separate "warm-up" page (`web_app/warmup.html`, `web_app/warmup.js`) and still works.

Be aware of the size of the gap: the old app taught a much simpler idea (one score per word), so most of the course lab is new code.

## Final status (after the build)

Checked by running `index.html` in Chrome with Playwright: Fast and Full training, saving, reloading, four or more test sentences, phone (375 px) and laptop (1280 px) widths, opening from `file://`, a blocked data file, a blocked TensorFlow.js CDN, Stop, and Reset during training.

| ID | Requirement | Before | Now | Evidence |
|---|---|---|---|---|
| R1 | Static site, no install | Met | Met | `web_app/index.html`; opens from `file://` and from a static server |
| R2 | 4-step framework and progress bar | Missing | Partly removed | The progress bar was removed at your request. The four steps are still the page list (1 Problem, 2 Solution, 3a to 3c, 4 Testing) and the step titles |
| R3 | "What is happening" numbered points | Partial | Met | `points` in `web_app/content.js:6-68`, shown by `render()` in `web_app/app.js:651` |
| R4 | Live log | Missing | Met | `log()` in `web_app/app.js:33`; per-epoch lines in `startTraining` (`app.js:269`) |
| R5 | Next/Back, step list, Reset | Partial | Met | `web_app/index.html:47-49`, `app.js:665`, `reset()` at `app.js:693` |
| R6 | Real IMDB data, samples, balance, split | Missing | Met | `scripts/prepare_data.py`, `web_app/data/imdb-subset.js`, `viewData` (`app.js:189`) |
| R7 | Preprocessing on a real review | Partial | Met | Raw reviews from aclImdb in `content.js`; `viewData` preprocessing card |
| R8 | TensorFlow.js network like the course | Missing | Met | `ML.buildModel` (`web_app/ml.js:83`); layer table in `viewTrain` (`app.js:327`) |
| R9 | Live loss and accuracy charts | Missing | Met | `lineChart` (`web_app/charts.js:13`), `drawCharts` (`app.js:320`) |
| R10 | Measured test accuracy | Missing | Met | `ML.evaluate` (`ml.js:110`), `viewEvaluate` (`app.js:421`). Nothing is hard-coded |
| R11 | Save and load the model | Missing | Met | IndexedDB `ML.save`/`ML.load` (`ml.js:143,154`); the model stays in the browser's own storage (no download, by design) |
| R12 | Type a sentence and analyse | Met | Met | `viewImplement` (`app.js:509`) |
| R13 | Visible pipeline stages | Missing | Met | `analyseSentence` (`app.js:543`), seven stages |
| R14 | Confidence bar and why it may be wrong | Partial | Met | Confidence bar and reasons in `analyseSentence`; reasons depend on the sentence |
| R15 | Preset sentences | Partial | Met | `PRESETS` (`content.js:154`), including sarcasm and unknown words |
| R16 | Tech Stack page and tooltips | Missing | Met | `TOOLS` (`content.js:94`, 15 tools), `viewTools` (`app.js:612`), tooltips via `tip()` (`app.js:58`) |
| R17 | Python and JavaScript side by side | Missing | Removed at your request | The side-by-side code panel was taken out of every step. The Tech Stack page still shows one Python line and its JavaScript equivalent for each tool (`viewTools`, `web_app/app.js`) |
| R18 | NLP section | Missing | Met | `viewNlp` (`app.js:593`) with the three example sentences; wheel in `viewSolution` |
| R19 | Quizzes and glossary | Missing | Partly removed | The check-your-understanding questions were taken out at your request. The glossary remains (`GLOSSARY`, `viewGlossary`) |
| R20 | Phone and laptop, keyboard, contrast | Partial | Met, with a caveat | No horizontal overflow at 375 px or 1280 px on any page. Tooltips and code rows are keyboard reachable. Contrast was checked by eye and by the chart palette check only, not with an automated audit |
| R21 | Graceful fallback | Missing | Met | `loadData` (`app.js:87`), `web_app/data/fallback.js`, banner. Add `?fallback` to the address to see it |

## Known limits (not requirements, but you should know)

- **Chart colours:** the palette validator could not be run (it needs a module setup that did not work here), so the two chart colours were chosen from the standard palette and checked by eye only. Each chart also has a legend and a "Show the numbers" table, so colour is not the only cue.
- **Course model difference:** the course's pooling layer averages the padding too, so very short sentences end up close to 0.5. The lab keeps the course architecture and shows this in "Why it might be wrong".
- **Tokenizer difference:** Keras prepared IMDB with its own splitting, while the course's `test.py` uses `\w+`. The lab uses `\w+` for typed sentences, as the course does, and says so.

## Python files

`train.py`, `test.py` and `SentimentAnalysisModel.keras` are unchanged.
