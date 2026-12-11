# Sentiment Analysis

Teaching a computer to tell whether a movie review is positive or negative.

## Web app for students

A browser activity for 6th grade students with two tabs:

1. **Training**: students edit example sentences and train their own model.
2. **Testing**: students try new sentences, see which words influenced the answer, and keep score.

To run it, download the repository and open `web_app/index.html` in a browser. No installation or server is needed, and what students type stays in their browser.

## Python version

- `train.py` trains a Keras model on the IMDB movie review dataset and saves it as `SentimentAnalysisModel.keras`. Running it overwrites the saved model.
- `test.py` loads the saved model and classifies a sentence you type.

The Python setup targets Windows (`tensorflow-intel`) with Python 3.10 and is run with `uv run test.py`. The web app is separate and does not use the saved Keras model.
