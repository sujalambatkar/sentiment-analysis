"use strict";
/*
 * The machine learning. This mirrors train.py and test.py from the course.
 *
 * Comments that start with "//@name" mark the blocks shown in the
 * "code side by side" panels. The page prints these real lines, so what a
 * student reads is exactly what runs. "//@" ends a block.
 */
const ML = (() => {
  const PAD = 0, START = 1, UNK = 2, OFFSET = 3;
  const SAVE_URL = "indexeddb://SentimentAnalysisModel";
  const META_KEY = "sentiment-lab-model-v1";

  /* ---------- text to numbers ---------- */
  function tokenize(text) {
    //@tokenize
    // Same idea as NLTK's RegexpTokenizer(r'\w+'), then lowercase.
    const tokens = (text.match(/[\p{L}\p{N}_]+/gu) || []).map((w) => w.toLowerCase());
    //@
    return tokens;
  }

  function buildWordIndex(words) {
    //@wordindex
    // words[0] is the most common word. IDs 0 to 3 are kept for special tokens.
    const wordIndex = new Map();
    words.forEach((word, i) => { if (word !== null) wordIndex.set(word, i + 1 + OFFSET); });
    //@
    return wordIndex;
  }

  function encode(tokens, wordIndex, numWords) {
    //@encode
    const ids = [START];
    for (const word of tokens) {
      const id = wordIndex.get(word);
      ids.push(id !== undefined && id < numWords ? id : UNK);
    }
    //@
    return ids;
  }

  function padSequences(sequences, maxLen) {
    //@pad
    // Long reviews lose words from the front; short ones get 0s at the end.
    const flat = new Int32Array(sequences.length * maxLen).fill(PAD);
    sequences.forEach((seq, row) => flat.set(seq.slice(-maxLen), row * maxLen));
    //@
    return flat;
  }

  /* ---------- data ---------- */
  // Turns either data file into one common shape.
  function prepare(raw, isFallback) {
    if (!isFallback) {
      return { ...raw, isFallback, wordIndex: buildWordIndex(raw.words) };
    }
    const count = new Map();
    raw.train.forEach(([, text]) => tokenize(text).forEach((w) => count.set(w, (count.get(w) || 0) + 1)));
    const words = [...count].sort((a, b) => b[1] - a[1]).map(([w]) => w);
    const wordIndex = buildWordIndex(words);
    const numWords = words.length + 4, maxLen = 20;
    const split = (rows) => ({
      x: rows.map(([, text]) => encode(tokenize(text), wordIndex, numWords).slice(-maxLen)),
      y: rows.map(([label]) => label),
    });
    return {
      isFallback, words, wordIndex, numWords, maxLen, source: raw.source,
      fullSize: null, train: split(raw.train), val: split(raw.val), test: split(raw.test),
    };
  }

  function toTensors(set, maxLen, limit = set.x.length) {
    //@tensors
    const n = Math.min(limit, set.x.length);
    const x = tf.tensor2d(padSequences(set.x.slice(0, n), maxLen), [n, maxLen], "int32");
    const y = tf.tensor2d(set.y.slice(0, n), [n, 1]);
    //@
    return { x, y, n };
  }

  /* ---------- the model ---------- */
  function buildModel(numWords, maxLen) {
    //@build
    const model = tf.sequential();
    model.add(tf.layers.embedding({ inputDim: numWords, outputDim: 16, inputLength: maxLen }));
    model.add(tf.layers.globalAveragePooling1d({}));
    model.add(tf.layers.dense({ units: 16, activation: "relu" }));
    model.add(tf.layers.dense({ units: 1, activation: "sigmoid" }));
    //@
    //@compile
    model.compile({ optimizer: "adam", loss: "binaryCrossentropy", metrics: ["accuracy"] });
    //@
    return model;
  }

  async function train(model, training, validation, options, callbacks) {
    //@fit
    await model.fit(training.x, training.y, {
      epochs: options.epochs,
      batchSize: options.batchSize,
      validationData: [validation.x, validation.y],
      shuffle: true,
      yieldEvery: "batch", // let the page redraw while training
      callbacks,
    });
    //@
  }

  async function evaluate(model, test) {
    //@evaluate
    const [lossT, accT] = model.evaluate(test.x, test.y, { batchSize: 256 });
    const loss = (await lossT.data())[0];
    const accuracy = (await accT.data())[0];
    //@
    //@testpredict
    const output = model.predict(test.x, { batchSize: 256 });
    const probabilities = Array.from(await output.data());
    //@
    tf.dispose([lossT, accT, output]);
    return { loss, accuracy, probabilities };
  }

  function predictMany(model, sequences, maxLen) {
    return tf.tidy(() => {
      //@predict
      const n = sequences.length;
      const x = tf.tensor2d(padSequences(sequences, maxLen), [n, maxLen], "int32");
      const probabilities = Array.from(model.predict(x).dataSync());
      //@
      return probabilities;
    });
  }

  function decide(probability) {
    //@decide
    const result = probability >= 0.5 ? [1, "good review"] : [0, "bad review"];
    //@
    return result;
  }

  /* ---------- saving and loading ---------- */
  async function save(model, meta) {
    //@save
    await model.save(SAVE_URL); // stored inside this browser
    //@
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  }

  function savedMeta() {
    try { return JSON.parse(localStorage.getItem(META_KEY)); } catch (e) { return null; }
  }

  async function load() {
    //@load
    const model = await tf.loadLayersModel(SAVE_URL);
    //@
    return model;
  }

  async function forget() {
    localStorage.removeItem(META_KEY);
    try { await tf.io.removeModel(SAVE_URL); } catch (e) { /* nothing was saved */ }
  }

  const toBase64 = (buffer) => {
    const bytes = new Uint8Array(buffer);
    let text = "";
    for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(text);
  };
  const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;

  // One downloadable file holding the layers and the learned numbers.
  async function toFile(model, meta) {
    let file;
    await model.save(tf.io.withSaveHandler(async (artifacts) => {
      const weightData = await new Blob([].concat(artifacts.weightData)).arrayBuffer();
      file = JSON.stringify({
        meta, modelTopology: artifacts.modelTopology,
        weightSpecs: artifacts.weightSpecs, weightData: toBase64(weightData),
      });
      return { modelArtifactsInfo: { dateSaved: new Date(), modelTopologyType: "JSON" } };
    }));
    return new Blob([file], { type: "application/json" });
  }

  async function fromFile(text) {
    const file = JSON.parse(text);
    const model = await tf.loadLayersModel(tf.io.fromMemory({
      modelTopology: file.modelTopology, weightSpecs: file.weightSpecs,
      weightData: fromBase64(file.weightData),
    }));
    return { model, meta: file.meta };
  }

  // Blocks of source code, keyed by their "//@name" marker.
  const snippets = {};
  [tokenize, buildWordIndex, encode, padSequences, toTensors, buildModel, train,
    evaluate, predictMany, decide, save, load].forEach((fn) => {
    let name = null, lines = [];
    for (const line of fn.toString().split("\n")) {
      const mark = line.trim().match(/^\/\/@(\w*)$/);
      if (!mark) { if (name) lines.push(line); continue; }
      if (name) {
        const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
        snippets[name] = lines.map((l) => l.slice(indent)).join("\n");
      }
      name = mark[1] || null;
      lines = [];
    }
  });

  return {
    PAD, START, UNK, tokenize, encode, padSequences, prepare, toTensors, buildModel,
    train, evaluate, predictMany, decide, save, savedMeta, load, forget, toFile, fromFile, snippets,
  };
})();
