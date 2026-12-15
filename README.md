# Sentiment Analysis

Teaching a computer to tell whether a movie review is good or bad. Course: Applied Artificial Intelligence, Application 2.

## The lab (for students)

`web_app/index.html` is a step-by-step lab that really trains a neural network in the browser with TensorFlow.js, using a real IMDB subset (5,000 training, 1,000 validation and 1,000 test reviews). It follows the course's four steps, prints a live log, shows the Python course code next to the JavaScript that actually runs, and ends with a page where students test their own sentences.

### Run it

- **Simplest:** open `web_app/index.html` in a browser. It needs internet only to fetch TensorFlow.js from a CDN.
- **Local server:** `cd web_app && python3 -m http.server 8000`, then open <http://localhost:8000>.
- **Host it:** upload the `web_app` folder to any static host. On Vercel, set the root directory to `web_app` and leave the build command empty.

### Use it in a lesson

1. Walk through Steps 1 and 2 together. Students try the "feeling" messages and count words in real reviews.
2. In Step 3b pick **Fast** (about 1 minute, about 84% accuracy) or **Full** (about 1.5 minutes, about 87%). Accuracy varies a little between runs.
3. Ask students to find the point where validation stops improving, then press Save.
4. In Step 4, have students try to fool the model. The sarcasm and "not" presets are good starting points.
5. The **Tech Stack** page lists every tool and where it is used. The **Glossary** and the quiz at the end of each step support revision.

Students' text stays in the browser. Nothing is sent anywhere.

### Rebuild the data (optional)

`web_app/data/imdb-subset.js` is already included. To rebuild it, run `python3 scripts/prepare_data.py` (needs only NumPy). It downloads the same files as `keras.datasets.imdb`, checks the checksum and writes the subset. The data is a `.js` file, not `.json`, so the lab also opens straight from disk.

If that file cannot be loaded, the lab falls back to a tiny hand-written set and says so on screen.

## Warm-up activity

`web_app/warmup.html` is the earlier activity: students type their own examples and train a small word-score model.

## Python version

- `train.py` trains a Keras model on the IMDB movie review dataset and saves it as `SentimentAnalysisModel.keras`. Running it overwrites the saved model.
- `test.py` loads the saved model and classifies a sentence you type.

The Python setup targets Windows (`tensorflow-intel`) with Python 3.10 and is run with `uv run test.py`. The web lab is separate and does not use the saved Keras model.
