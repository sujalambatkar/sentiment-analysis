#!/usr/bin/env python3
"""Build the small IMDB subset used by the web lab.

Run from the project folder (needs only numpy):   python3 scripts/prepare_data.py

It downloads the same files that keras.datasets.imdb uses, checks them,
and writes web_app/data/imdb-subset.js. The data is a .js file rather than
.json so that index.html also works when opened straight from disk.
"""
import hashlib
import json
import pathlib
import urllib.request

import numpy as np

BASE = "https://storage.googleapis.com/tensorflow/tf-keras-datasets/"
FILES = {
    "imdb.npz": "69664113be75683a8fe16e3ed0ab59fda8886cb3cd7ada244f7d9544e4676b9f",
    "imdb_word_index.json": None,
}
ROOT = pathlib.Path(__file__).resolve().parent.parent
CACHE = pathlib.Path.home() / ".keras" / "datasets"
OUT = ROOT / "web_app" / "data" / "imdb-subset.js"

NUM_WORDS = 10000   # the course uses 88000
MAXLEN = 200        # the course uses 250
N_TRAIN, N_VAL, N_TEST = 5000, 1000, 1000
SEED = 113


def fetch(name, sha256):
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / name
    if not path.exists():
        print("Downloading", name)
        urllib.request.urlretrieve(BASE + name, path)
    if sha256 and hashlib.sha256(path.read_bytes()).hexdigest() != sha256:
        raise SystemExit(f"{path} does not match the expected checksum. Delete it and retry.")
    return path


def encode(review):
    """What imdb.load_data() then pad_sequences() do, without the padding."""
    ids = [1] + [w + 3 for w in review]               # <START> = 1, +3 offset
    ids = [i if i < NUM_WORDS else 2 for i in ids]    # rare words become <UNK>
    return ids[-MAXLEN:]                              # Keras cuts from the front


def balanced_sample(x, y, total, rng):
    """Equal numbers of good and bad reviews, in random order."""
    picks = np.concatenate([
        rng.choice(np.flatnonzero(y == label), total // 2, replace=False)
        for label in (0, 1)
    ])
    rng.shuffle(picks)
    return [encode(x[i]) for i in picks], [int(y[i]) for i in picks]


def main():
    paths = {name: fetch(name, sha) for name, sha in FILES.items()}
    # allow_pickle is needed for this file; its checksum was verified above.
    with np.load(paths["imdb.npz"], allow_pickle=True) as data:
        x_train, y_train = data["x_train"], data["y_train"]
        x_test, y_test = data["x_test"], data["y_test"]
    word_index = json.loads(paths["imdb_word_index.json"].read_text())

    rng = np.random.default_rng(SEED)
    # Train and validation come from the training half, without overlap.
    xs, ys = balanced_sample(x_train, y_train, N_TRAIN + N_VAL, rng)
    test_x, test_y = balanced_sample(x_test, y_test, N_TEST, rng)

    # words[k] is the word whose ID is k + 4 (IDs 0-3 are special tokens).
    words = [None] * (NUM_WORDS - 4)
    for word, rank in word_index.items():
        if rank + 3 < NUM_WORDS:
            words[rank - 1] = word

    payload = {
        "source": "IMDB (keras.datasets.imdb), Maas et al. 2011",
        "fullSize": {"train": len(x_train), "test": len(x_test)},
        "numWords": NUM_WORDS,
        "maxLen": MAXLEN,
        "words": words,
        "val": {"x": xs[:N_VAL], "y": ys[:N_VAL]},
        "train": {"x": xs[N_VAL:], "y": ys[N_VAL:]},
        "test": {"x": test_x, "y": test_y},
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("window.IMDB_DATA=" + json.dumps(payload, separators=(",", ":")) + ";\n")
    print(f"Wrote {OUT} ({OUT.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
