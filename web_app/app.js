"use strict";
/* The page: what the student sees and clicks. The maths is in ml.js. */

const $ = (id) => document.getElementById(id);
const MODES = {
  fast: { name: "Fast", trainCount: 2000, epochs: 15, batchSize: 32 },
  full: { name: "Full", trainCount: 5000, epochs: 15, batchSize: 64 },
};
const freshHistory = () => ({ loss: [], valLoss: [], acc: [], valAcc: [] });

const state = {
  page: "understand", visited: new Set(), logs: {}, quiz: {}, mode: "fast",
  data: null, model: null, history: freshHistory(), trainedWith: null,
  training: false, run: 0, progress: 0, result: null,
  testModel: null, testMeta: null, sentence: "",
};

/* ---------- small helpers ---------- */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") node.className = value;
    else if (key.startsWith("on")) node[key] = value;
    else if (value !== false && value !== null && value !== undefined) node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}
const card = (title, ...children) => el("section", { class: "card" }, title && el("h3", {}, title), ...children);
const button = (text, onclick, props = {}) => el("button", { type: "button", onclick, ...props }, text);
const percent = (x) => (x * 100).toFixed(1) + "%";
const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 30));

function log(message, page = state.page) {
  const line = `${new Date().toLocaleTimeString()}  ${message}`;
  (state.logs[page] ||= []).push(line);
  if (page === state.page) {
    $("log").append(line + "\n");
    $("log").scrollTop = $("log").scrollHeight;
  }
}

function fail(error, what) {
  console.warn(error);
  log(`Problem while ${what}: ${error.message || error}`);
}

/* Turns [[word]] into a tooltip button. */
function rich(text) {
  return text.split(/\[\[(.+?)\]\]/g).map((part, i) => {
    if (i % 2 === 0) return part;
    const key = Object.keys(GLOSSARY).find((k) => k.toLowerCase() === part.toLowerCase().replace(/s$/, "")) ||
      Object.keys(GLOSSARY).find((k) => k.toLowerCase() === part.toLowerCase());
    return tip(part, GLOSSARY[key] || "", "term");
  });
}

function tip(label, text, className) {
  const inline = className === "term";
  const node = el(inline ? "span" : "button", { type: inline ? null : "button", tabindex: inline ? "0" : null,
    class: className, "aria-describedby": "tooltip" }, label);
  const show = () => {
    const box = $("tooltip");
    box.textContent = text;
    box.hidden = false;
    const r = node.getBoundingClientRect();
    box.style.left = Math.max(12, Math.min(r.left, innerWidth - box.offsetWidth - 12)) + scrollX + "px";
    box.style.top = r.bottom + scrollY + 6 + "px";
  };
  const hide = () => { $("tooltip").hidden = true; };
  Object.assign(node, { onmouseenter: show, onfocus: show, onclick: show, onmouseleave: hide, onblur: hide });
  node.onkeydown = (e) => { if (e.key === "Escape") hide(); };
  return node;
}

/* ---------- loading the data ---------- */
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = el("script", { src });
    script.onload = resolve;
    script.onerror = () => { script.remove(); reject(new Error("could not load " + src)); };
    document.head.append(script);
  });
}

let dataPromise = null;
function loadData() {
  dataPromise ||= (async () => {
    log("Fetching the IMDB movie reviews…");
    let raw, isFallback = false;
    try {
      if (new URLSearchParams(location.search).has("fallback")) throw new Error("fallback asked for in the address");
      await loadScript("data/imdb-subset.js");
      raw = window.IMDB_DATA;
      if (!raw) throw new Error("the data file is empty");
    } catch (error) {
      log(`Could not get IMDB (${error.message}). Using the small fallback set instead.`);
      await loadScript("data/fallback.js");
      raw = window.FALLBACK_DATA;
      isFallback = true;
    }
    state.data = ML.prepare(raw, isFallback);
    const d = state.data;
    log(`Loaded ${d.train.y.length} training, ${d.val.y.length} validation and ${d.test.y.length} test reviews.`);
    showBanner();
    return d;
  })().catch((error) => { dataPromise = null; fail(error, "loading data"); throw error; });
  return dataPromise;
}

function showBanner() {
  const messages = [];
  if (!window.tf) messages.push("TensorFlow.js did not load, so training and testing are switched off. Check your internet connection and reload. You can still read the lessons.");
  if (state.data?.isFallback) messages.push("FALLBACK DATA: the IMDB reviews could not be loaded. You are using a tiny hand-written set. It is only a demo: with so few test sentences, its accuracy figure cannot be trusted.");
  $("banner").textContent = messages.join(" ");
  $("banner").hidden = !messages.length;
}

const decodeReview = (ids) => ids.slice(ids[0] === ML.START ? 1 : 0)
  .map((id) => (id === ML.UNK ? "<UNK>" : state.data.words[id - 4])).join(" ");

/* ---------- code side by side ---------- */
function codePanel(pageId) {
  if (!CODE[pageId]) return "";
  return card("Code side by side",
    el("p", { class: "hint" }, "Left: the Python from the course. Right: the JavaScript this page really runs. Point at a row to see which lines match."),
    el("div", { class: "code-heads" }, el("span", {}, "Course code (Python / Keras)"), el("span", {}, "This page (JavaScript / TensorFlow.js)")),
    ...CODE[pageId].map(([name, python]) => el("div", { class: "code-pair", tabindex: "0", "data-code": name },
      el("pre", {}, python), el("pre", {}, ML.snippets[name] || ""))));
}

function running(name) {
  document.querySelectorAll(".code-pair").forEach((row) => row.classList.toggle("running", row.dataset.code === name));
}

/* ---------- Step 1 ---------- */
function viewUnderstand() {
  return [card("How does this message feel?", ...MESSAGES.map(([text, why]) => {
    const answer = el("p", { class: "hint", "aria-live": "polite" });
    return el("div", { class: "stage" }, el("p", {}, `“${text}”`),
      el("div", { class: "row" }, ...["Happy", "Unhappy", "Cannot tell"].map((guess) => button(guess, () => {
        answer.textContent = `You said “${guess}”. ${why}`;
        log(`You read “${text}” as: ${guess}.`);
      }))), answer);
  }))];
}

/* ---------- Step 2 ---------- */
function viewSolution() {
  const out = el("div", { "aria-live": "polite" });
  const input = el("input", { id: "word", type: "text", value: "love", maxlength: "30" });
  async function count() {
    const data = await loadData();
    const word = ML.tokenize(input.value)[0];
    if (!word) return;
    const id = data.wordIndex.get(word);
    if (id === undefined || id >= data.numWords) {
      out.replaceChildren(el("p", {}, `“${word}” is not in the vocabulary.`));
      return;
    }
    const share = (label) => {
      const rows = data.train.x.filter((_, i) => data.train.y[i] === label);
      return rows.filter((ids) => ids.includes(id)).length / rows.length;
    };
    const good = share(1), bad = share(0);
    out.replaceChildren(el("div", { class: "stats" },
      el("div", {}, el("b", {}, percent(good)), "of good reviews contain it"),
      el("div", {}, el("b", {}, percent(bad)), "of bad reviews contain it")));
    log(`Counted “${word}”: in ${percent(good)} of good and ${percent(bad)} of bad training reviews.`);
  }
  return [
    card("Spot the pattern in real reviews", el("label", { for: "word" }, "A word to count"), input,
      el("div", { class: "row" }, button("Count it", count, { class: "primary" }),
        ...["love", "hate", "excellent", "awful", "the"].map((w) => button(w, () => { input.value = w; count(); }))), out),
    card("The NLP process wheel", el("p", { class: "hint" }, "It is a cycle. After step 8 we go back to step 1, a bit wiser each time."),
      el("ol", { class: "wheel" }, ...WHEEL.map(([name, text]) => el("li", {}, el("strong", {}, name), el("br"), text)))),
  ];
}

/* ---------- Step 3 stage tracker ---------- */
function stageTracker() {
  const done = [state.model, state.data, state.data, state.history.loss.length && !state.training, state.result, state.testMeta, state.testMeta];
  const names = ["Load Model for Training", "Load Data for Training", "Process Data for Training", "Train the Model", "Evaluate the Model", "Save the Model", "Exit program"];
  return el("ol", { class: "stages", "aria-label": "Stages from the course's block program" },
    ...names.map((name, i) => el("li", { class: done[i] ? "done" : "" }, `${done[i] ? "✓ " : ""}${name}`)));
}

/* ---------- Step 3a ---------- */
function viewData() {
  const d = state.data;
  if (!d) {
    return [stageTracker(), card("Get the reviews",
      button("Load the IMDB reviews", async () => { await loadData(); render(); }, { class: "primary" }))];
  }
  const goodShare = (set) => set.y.filter((y) => y === 1).length;
  const sets = [["Training", d.train], ["Validation", d.val], ["Test", d.test]];
  const total = sets.reduce((s, [, set]) => s + set.y.length, 0);
  const colours = ["#2f4fc4", "#8a5a00", "#5b2a86"];

  let sampleAt = 0;
  const samples = el("div");
  function showSamples() {
    samples.replaceChildren(...[1, 0].map((label) => {
      const rows = d.train.x.map((ids, i) => i).filter((i) => d.train.y[i] === label);
      const text = decodeReview(d.train.x[rows[sampleAt % rows.length]]);
      return el("div", { class: "stage" }, el("h4", {}, label ? "Label 1: good review" : "Label 0: bad review"),
        el("p", {}, text.length > 300 ? text.slice(0, 300) + " …" : text));
    }));
  }
  showSamples();

  const pipe = el("div", { "aria-live": "polite" });
  function preprocess([label, text]) {
    const tokens = ML.tokenize(text);
    const ids = ML.encode(tokens, d.wordIndex, d.numWords);
    const padded = Array.from(ML.padSequences([ids], d.maxLen));
    pipe.replaceChildren(
      stage("1. Raw review (" + (label ? "good" : "bad") + ")", el("p", {}, text)),
      stage("2. Lowercase", el("p", {}, text.toLowerCase())),
      stage(`3. Tokens (${tokens.length})`, chipsOf(tokens.slice(0, 25), tokens.length)),
      stage("4. Word IDs (<START>=1, unknown=2)", chipsOf(ids.slice(0, 26), ids.length)),
      stage(`5. Padded to ${d.maxLen} numbers (<PAD>=0)`, el("p", { class: "mono" }, `[${padded.join(", ")}]`)));
    log(`Prepared one review: ${tokens.length} words became ${d.maxLen} numbers.`);
  }

  return [
    stageTracker(),
    card("What we loaded",
      el("p", {}, d.fullSize
        ? `The full IMDB set has ${(d.fullSize.train + d.fullSize.test).toLocaleString()} reviews. To keep training quick, we use ${total.toLocaleString()} of them and only the ${d.numWords.toLocaleString()} most common words.`
        : `Fallback set: only ${total} short sentences and ${d.numWords} different words.`),
      el("div", { class: "table-wrap" }, el("table", {},
        el("tr", {}, ...["Group", "Reviews", "Good", "Bad"].map((h) => el("th", {}, h))),
        ...sets.map(([name, set]) => el("tr", {}, ...[name, set.y.length, goodShare(set), set.y.length - goodShare(set)].map((v) => el("td", {}, String(v))))))),
      el("h4", {}, "The three piles"),
      el("div", { class: "bar", "aria-hidden": "true" }, ...sets.map(([name, set], i) =>
        el("span", { style: `flex:${set.y.length};background:${colours[i]}` }, name)))),
    card("Sample reviews", el("p", { class: "hint" }, "The data stores each review as numbers. We turned them back into words, so capital letters and punctuation are gone."),
      samples, button("Show two more", () => { sampleAt += 1; showSamples(); })),
    card("Preprocessing one review",
      el("p", { class: "hint" }, "Small detail: the tokenizer used on typed sentences cuts “it's” into “it” and “s”. The IMDB data keeps “it's” as one word."),
      el("div", { class: "row" }, ...RAW_REVIEWS.map((r, i) => button(`Prepare review ${i + 1}`, () => preprocess(r)))), pipe),
  ];
}

const stage = (title, ...content) => el("div", { class: "stage" }, el("h4", {}, title), ...content);
const chipsOf = (items, total) => el("p", { class: "tokens mono" },
  ...items.map((t) => el("span", {}, String(t))), total > items.length ? ` … ${total - items.length} more` : "");

/* ---------- Step 3b ---------- */
function disposeModel() {
  state.model?.dispose();
  state.model = null;
  state.result = null;
  state.history = freshHistory();
  state.trainedWith = null;
  state.progress = 0;
}

async function createModel() {
  const data = await loadData();
  disposeModel();
  state.model = ML.buildModel(data.numWords, data.maxLen);
  running("build");
  log("Built a new, untrained model. This is model.summary():");
  state.model.summary(64, undefined, (line) => log(line));
}

async function startTraining() {
  if (state.training) return;
  const run = ++state.run;
  state.training = true;
  let tensors = [];
  try {
    const data = await loadData();
    await createModel();
    const mode = MODES[state.mode];
    const options = data.isFallback
      ? { trainCount: data.train.y.length, epochs: 40, batchSize: 8 } : mode;
    const training = ML.toTensors(data.train, data.maxLen, options.trainCount);
    const validation = ML.toTensors(data.val, data.maxLen);
    tensors = [training.x, training.y, validation.x, validation.y];
    log(`${mode.name} mode: ${training.n} reviews, ${options.epochs} epochs, batches of ${options.batchSize}. (The course uses 15,000 reviews, 20 epochs, batches of 512.)`);
    render();
    running("fit");
    const model = state.model;
    const batches = Math.ceil(training.n / options.batchSize);
    let epoch = 0;
    await ML.train(model, training, validation, options, {
      onEpochBegin: (e) => { epoch = e; if (run === state.run) log(`Epoch ${e + 1} of ${options.epochs}: reading the reviews…`, "train"); },
      onBatchEnd: (batch) => {
        if (run !== state.run) { model.stopTraining = true; return; }
        state.progress = (epoch + (batch + 1) / batches) / options.epochs;
        if ($("progress")) $("progress").value = state.progress;
      },
      onEpochEnd: (e, logs) => {
        // A stopped epoch ends before validation, so it has no numbers to chart.
        if (run !== state.run || logs.val_loss === undefined) return;
        const h = state.history;
        h.loss.push(logs.loss); h.valLoss.push(logs.val_loss); h.acc.push(logs.acc); h.valAcc.push(logs.val_acc);
        log(`Epoch ${e + 1} done: loss ${logs.loss.toFixed(3)}, accuracy ${percent(logs.acc)}; on validation loss ${logs.val_loss.toFixed(3)}, accuracy ${percent(logs.val_acc)}.`, "train");
        drawCharts();
      },
    });
    if (run === state.run) {
      const epochs = state.history.loss.length;
      state.trainedWith = { mode: data.isFallback ? "Fallback" : mode.name, epochs, reviews: training.n };
      log(epochs < options.epochs ? `Stopped after ${epochs} epochs.` : "Training finished. Next: evaluation (3c).", "train");
    }
  } catch (error) {
    fail(error, "training");
  } finally {
    tf.dispose(tensors);
    state.training = false;
    if (run !== state.run) disposeModel(); // Reset was pressed during training
    render();
  }
}

function drawCharts() {
  const box = $("loss-chart");
  if (!box || !state.history.loss.length) return;
  lineChart(box, "Loss (lower is better)", state.history.loss, state.history.valLoss);
  lineChart($("acc-chart"), "Accuracy (higher is better)", state.history.acc, state.history.valAcc);
}

function viewTrain() {
  const nodes = [stageTracker()];
  const off = !window.tf || state.training;
  const modeRadio = (key) => el("label", {}, el("input", {
    type: "radio", name: "mode", value: key, checked: state.mode === key, disabled: state.training,
    onchange: () => { state.mode = key; },
  }), `${MODES[key].name}: ${MODES[key].trainCount.toLocaleString()} reviews, ${MODES[key].epochs} epochs`);

  nodes.push(card("Build and train",
    el("fieldset", {}, el("legend", {}, "How much training?"), modeRadio("fast"), modeRadio("full")),
    el("div", { class: "row" },
      button("Build the model", async () => { await createModel(); render(); }, { disabled: off }),
      button(state.training ? "Training…" : "Train the model", startTraining, { class: "primary", disabled: off }),
      button("Stop", () => { if (state.model) state.model.stopTraining = true; }, { disabled: !state.training })),
    el("progress", { id: "progress", max: "1", value: String(state.progress), "aria-label": "Training progress" })));

  if (state.model) {
    const rows = state.model.layers.map((layer) => el("tr", {}, ...[
      layer.getClassName(), JSON.stringify(layer.outputShape).replaceAll("null", "any"), layer.countParams().toLocaleString(),
    ].map((v) => el("td", {}, v))));
    nodes.push(card("The layers",
      el("div", { class: "table-wrap" }, el("table", {},
        el("tr", {}, ...["Layer", "Output shape", "Numbers it learns"].map((h) => el("th", {}, h))), ...rows)),
      el("p", {}, `Total parameters: ${state.model.countParams().toLocaleString()}. The course model, with 88,000 words, has 1,408,289.`)));
  }
  nodes.push(card("Loss and accuracy, live",
    el("div", { id: "loss-chart" }, el("p", { class: "hint" }, "The loss chart appears after the first epoch.")),
    el("div", { id: "acc-chart" })));

  if (state.model && state.history.loss.length && !state.training && !state.data.isFallback) {
    const map = el("div");
    nodes.push(card("What the Embedding layer learned",
      el("p", { class: "hint" }, "Each word has 16 numbers, but we can only draw 2. So we squash them down to 2. Words with similar meanings often end up near each other."),
      button("Draw the word map", () => {
        const groups = { happy: ["great", "excellent", "wonderful", "love", "best", "perfect", "enjoyed", "beautiful"],
          unhappy: ["bad", "awful", "terrible", "boring", "worst", "waste", "poor", "stupid"],
          plain: ["the", "movie", "film", "a", "story", "actor"] };
        const weights = state.model.layers[0].getWeights()[0];
        const table = weights.arraySync();
        const chosen = Object.entries(groups).flatMap(([group, list]) => list.map((word) => ({ word, group })))
          .filter((p) => state.data.wordIndex.get(p.word) < state.data.numWords);
        const flat = toTwoDimensions(chosen.map((p) => table[state.data.wordIndex.get(p.word)]));
        wordMap(map, chosen.map((p, i) => ({ ...p, x: flat[i][0], y: flat[i][1] })));
        log("Drew the learned word vectors in two dimensions.");
      }), map));
  }
  return nodes;
}

/* ---------- Step 3c ---------- */
async function runEvaluation() {
  const data = state.data;
  const test = ML.toTensors(data.test, data.maxLen);
  try {
    running("evaluate");
    log(`Testing on ${test.n} reviews the model has never seen…`);
    await nextFrame();
    const r = await ML.evaluate(state.model, test);
    state.result = { ...r, n: test.n };
    log(`Loss: ${r.loss.toFixed(4)}`);
    log(`Accuracy: ${percent(r.accuracy)}`);
  } catch (error) {
    fail(error, "evaluating");
  } finally {
    tf.dispose([test.x, test.y]);
  }
}

const makeMeta = () => ({
  fallback: state.data.isFallback, numWords: state.data.numWords, maxLen: state.data.maxLen,
  accuracy: state.result?.accuracy ?? null, ...state.trainedWith, saved: new Date().toLocaleString(),
});

async function saveModel() {
  try {
    running("save");
    const meta = makeMeta();
    await ML.save(state.model, meta);
    state.testMeta = meta;
    log("Saved the model in this browser. Step 4 can load it now.");
  } catch (error) {
    fail(error, "saving (try the download button instead)");
  }
  render();
}

async function downloadModel() {
  const blob = await ML.toFile(state.model, makeMeta());
  const link = el("a", { href: URL.createObjectURL(blob), download: "SentimentAnalysisModel.tfjs.json" });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  log("Downloaded SentimentAnalysisModel.tfjs.json (like SentimentAnalysisModel.keras).");
}

function viewEvaluate() {
  const nodes = [stageTracker()];
  if (!state.model || !state.history.loss.length || state.training) {
    nodes.push(card("Train a model first",
      el("p", {}, state.training ? "The model is still training." : "There is no trained model to examine yet."),
      button("Go to 3b Training", () => go("train"), { class: "primary" })));
    return nodes;
  }
  const r = state.result;
  nodes.push(card("The exam",
    button(r ? "Evaluate again" : "Evaluate on the test set", async () => { await runEvaluation(); render(); }, { class: "primary" }),
    r && el("div", { class: "stats" },
      el("div", {}, el("b", { id: "test-acc" }, percent(r.accuracy)), "test accuracy"),
      el("div", {}, el("b", {}, r.loss.toFixed(3)), "test loss")),
    r && el("p", {}, `Measured on ${r.n} unseen reviews after ${state.trainedWith.epochs} epochs on ${state.trainedWith.reviews.toLocaleString()} reviews. The course slide says “more than 85%” for its larger training run.`)));

  if (r) {
    const d = state.data;
    const guesses = r.probabilities.map((p) => (p >= 0.5 ? 1 : 0));
    const count = (truth, guess) => d.test.y.filter((y, i) => y === truth && guesses[i] === guess).length;
    const wrong = d.test.y.map((_, i) => i).filter((i) => guesses[i] !== d.test.y[i])
      .sort((a, b) => Math.abs(r.probabilities[b] - 0.5) - Math.abs(r.probabilities[a] - 0.5)).slice(0, 3);
    nodes.push(card("Right and wrong answers",
      el("table", {}, el("tr", {}, ...["", "Model said good", "Model said bad"].map((h) => el("th", {}, h))),
        el("tr", {}, el("th", {}, "Really good"), el("td", {}, String(count(1, 1))), el("td", {}, String(count(1, 0)))),
        el("tr", {}, el("th", {}, "Really bad"), el("td", {}, String(count(0, 1))), el("td", {}, String(count(0, 0))))),
      wrong.length ? el("h4", {}, "Mistakes it was very sure about") : null,
      ...wrong.map((i) => stage(`Really ${d.test.y[i] ? "good" : "bad"}, model gave ${r.probabilities[i].toFixed(2)}`,
        el("p", {}, decodeReview(d.test.x[i]).slice(0, 280) + " …")))));
  }
  const h = state.history;
  const best = h.valLoss.indexOf(Math.min(...h.valLoss)) + 1;
  nodes.push(card("Was it overfitting?",
    el("p", {}, best < h.valLoss.length
      ? `The practice-test loss (orange) was lowest at epoch ${best}, then got worse while the training loss (blue) kept falling. After epoch ${best} the model started memorising instead of learning.`
      : `The practice-test loss (orange) was still at its best in the last epoch (${best}), so there is no clear overfitting yet. Try Full mode and compare.`),
    el("div", { id: "loss-chart" }), el("div", { id: "acc-chart" })));
  nodes.push(card("Save the model",
    el("div", { class: "row" },
      button("Save in this browser", saveModel, { class: "primary" }),
      button("Download as a file", downloadModel),
      state.testMeta && button("Go to Step 4: testing", () => go("implement"))),
    state.testMeta && el("p", {}, `Saved ${state.testMeta.saved}.`)));
  return nodes;
}

/* ---------- Step 4 ---------- */
function useTestModel(model, meta) {
  state.testModel?.dispose();
  state.testModel = model;
  state.testMeta = meta;
}

async function loadSaved() {
  const meta = ML.savedMeta();
  if (!meta || !window.tf) return log("No saved model yet. Train one and save it, or load a model file.");
  try {
    const data = await loadData();
    checkFits(meta, data);
    running("load");
    useTestModel(await ML.load(), meta);
    log(`Loaded the saved model (${meta.mode} mode, saved ${meta.saved}).`);
  } catch (error) {
    fail(error, "loading the saved model");
  }
  render();
}

function checkFits(meta, data) {
  if (meta.fallback !== data.isFallback || meta.numWords !== data.numWords || meta.maxLen !== data.maxLen) {
    throw new Error("this model was trained with a different word list");
  }
}

async function loadFile(file) {
  if (!file) return;
  try {
    const data = await loadData();
    const { model, meta } = await ML.fromFile(await file.text());
    checkFits(meta, data);
    useTestModel(model, meta);
    log(`Loaded the model from ${file.name}.`);
  } catch (error) {
    fail(error, "reading that file");
  }
  render();
}

function viewImplement() {
  const out = el("div", { id: "outcome", "aria-live": "polite" });
  const ready = Boolean(state.testModel);
  const input = el("textarea", { id: "sentence", rows: "3", maxlength: "1000" });
  input.value = state.sentence;
  input.oninput = () => { state.sentence = input.value; out.replaceChildren(); };
  const analyse = () => {
    if (!state.testModel) { out.replaceChildren(el("p", {}, "Load a model first.")); return; }
    analyseSentence(input.value, out);
  };
  const nodes = [
    card("1. Load the saved model",
      el("p", {}, ready
        ? `Model ready: ${state.testMeta.mode} mode, ${state.testMeta.accuracy === null ? "not yet evaluated" : "test accuracy " + percent(state.testMeta.accuracy)}.`
        : "No model loaded yet."),
      el("div", { class: "row" },
        button("Load from this browser", loadSaved, { disabled: !window.tf }),
        button("Go to training", () => go("train"))),
      el("label", { for: "model-file" }, "Or load a downloaded model file"),
      el("input", { id: "model-file", type: "file", accept: ".json", onchange: (e) => loadFile(e.target.files[0]) })),
    card("2. Type a sentence",
      el("label", { for: "sentence" }, "Enter the Text:"), input,
      el("div", { class: "row" }, button("Analyse it", analyse, { class: "primary", disabled: !ready })),
      el("p", { class: "hint" }, "Or try one of these:"),
      el("div", { class: "row" }, ...PRESETS.map(([name, text]) => button(name, () => {
        input.value = state.sentence = text;
        analyse();
      })))),
    out,
  ];
  if (ready && state.sentence) analyseSentence(state.sentence, out, true);
  return nodes;
}

function analyseSentence(text, out, quiet) {
  const d = state.data;
  const tokens = ML.tokenize(text);
  if (!tokens.length) { out.replaceChildren(el("p", {}, "Please write a sentence first.")); return; }
  const ids = ML.encode(tokens, d.wordIndex, d.numWords);
  const padded = Array.from(ML.padSequences([ids], d.maxLen));
  running("predict");

  // Ask again with one word missing each time, to see which words matter.
  const checked = tokens.slice(0, 30);
  const variants = checked.map((_, i) => ML.encode(tokens.filter((__, j) => j !== i), d.wordIndex, d.numWords));
  const [p, ...without] = ML.predictMany(state.testModel, [ids, ...variants], d.maxLen);
  const [value, label] = ML.decide(p);
  const neutral = p >= 0.4 && p <= 0.6;

  const unknown = tokens.filter((t, i) => ids[i + 1] === ML.UNK);
  const reasons = [
    unknown.length && `${unknown.length} word(s) are new to the model (${unknown.slice(0, 6).join(", ")}). It cannot tell what they mean, so it treats each one as “unknown”.`,
    tokens.length < 8 && `Your text is very short. The model learned from long reviews. Here, ${d.maxLen - ids.length} of the ${d.maxLen} slots are just zeros, so there is little to go on.`,
    tokens.some((t) => ["not", "no", "never", "t"].includes(t)) && "It has a “not” word. The model mixes all the words together and ignores their order, so it can miss that “not” flips the meaning.",
    "Sarcasm can fool it. The model learns which words show up in happy reviews. It does not understand what the writer really means.",
  ].filter(Boolean);

  const effects = checked.map((word, i) => [word, p - without[i]]);
  out.replaceChildren(
    card("Result",
      el("p", { class: "answer " + (value ? "good" : "bad"), id: "decision" }, `[${value}, "${label}"]`),
      el("div", { class: "confidence", role: "meter", "aria-label": "Probability of a good review", "aria-valuemin": "0", "aria-valuemax": "1", "aria-valuenow": p.toFixed(4) },
        el("div", { class: "fill", style: `width:${p * 100}%` }), el("div", { class: "zone" })),
      el("div", { class: "scale" }, el("span", {}, "0 bad"), el("span", {}, "0.4 to 0.6: neutral zone"), el("span", {}, "1 good")),
      el("p", {}, `Probability of a good review: ${p.toFixed(4)}`),
      neutral && el("p", { class: "banner" }, "Bonus: neutral zone. The course model only knows good or bad. A score between 0.4 and 0.6 means it is almost guessing, so we call it unsure or neutral."),
      el("h4", {}, "Why it might be wrong"), el("ul", {}, ...reasons.map((r) => el("li", {}, r)))),
    card("The pipeline for your sentence",
      stage("1. Raw text", el("p", {}, text)),
      stage(`2. Tokens (${tokens.length})`, chipsOf(tokens.slice(0, 40), tokens.length)),
      stage("3. Integer IDs (<START>=1, unknown=2)", chipsOf(ids.slice(0, 41), ids.length)),
      stage(`4. Padded sequence of ${d.maxLen} (padding=0)`, el("p", { class: "mono" }, `[${padded.join(", ")}]`)),
      stage("5. Model", el("p", {}, "Embedding → average → Dense(16, relu) → Dense(1, sigmoid)")),
      stage("6. Probability", el("p", {}, p.toFixed(4))),
      stage("7. Decision", el("p", {}, `${p.toFixed(4)} ${value ? "≥" : "<"} 0.5, so: ${label}`))),
    card("Which words mattered?",
      el("p", { class: "hint" }, "We took each word out and checked how the answer changed. A plus (+) means the word pushes towards “good”. A minus (−) means it pushes towards “bad”."),
      el("div", { class: "chips" }, ...effects.map(([word, delta]) => el("span", {
        class: "chip " + (delta > 0.005 ? "good" : delta < -0.005 ? "bad" : ""),
      }, `${word} ${delta >= 0 ? "+" : "−"}${Math.abs(delta).toFixed(3)}`)))));
  if (!quiet) log(`“${text.length > 80 ? text.slice(0, 80) + "…" : text}” → ${p.toFixed(4)} → ${label}`);
}

/* ---------- reference pages ---------- */
function viewNlp() {
  const block = (title, ...items) => card(title, el("ul", {}, ...items.map((t) => el("li", {}, t))));
  return [
    block("What is NLP?", "Natural Language Processing is teaching computers to work with human language, written or spoken.",
      "Translators, chatbots, voice assistants and spam filters all use it."),
    block("What does NLP mean for sentiment analysis?", "It lets a computer read text and guess the feeling in it: happy, unhappy or in between.",
      "A company can then sort thousands of comments in seconds."),
    block("How NLP works",
      "1. Tokens: the text is cut into small pieces, such as words.",
      "2. Meaning: the pieces become numbers, and the computer learns which ones are used together.",
      "3. Processing emotions: it uses patterns from labelled examples to score the feeling.",
      "4. Responding: it gives an answer, such as a label, a score or a reply."),
    card("Examples", el("table", {}, el("tr", {}, el("th", {}, "Sentence"), el("th", {}, "Feeling")),
      ...[["I love pizza!", "positive"], ["I hate waiting.", "negative"], ["I'm okay with the weather.", "neutral"]]
        .map(([a, b]) => el("tr", {}, el("td", {}, a), el("td", {}, b)))),
    el("p", { class: "hint" }, "Some tools give three answers (negative, neutral, positive). Our course model gives two: good or bad.")),
  ];
}

function viewTools() {
  return Object.entries(TOOLS).map(([name, [what, why, pages, python, js]]) => card(name,
    el("p", {}, el("strong", {}, "What it is: "), what),
    el("p", {}, el("strong", {}, "Why we use it: "), why),
    el("div", { class: "code-heads" }, el("span", {}, "Python"), el("span", {}, "JavaScript")),
    el("div", { class: "code-pair" }, el("pre", {}, python), el("pre", {}, js)),
    el("div", { class: "row" }, el("span", {}, "Used in:"),
      ...pages.map((id) => button(PAGES.find((p) => p.id === id).nav, () => go(id))))));
}

function viewGlossary() {
  return [card(null, el("dl", {}, ...Object.entries(GLOSSARY).sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([term, meaning]) => [el("dt", {}, el("strong", {}, term)), el("dd", {}, meaning)])))];
}

/* ---------- page frame ---------- */
const VIEWS = { understand: viewUnderstand, solution: viewSolution, data: viewData, train: viewTrain,
  evaluate: viewEvaluate, implement: viewImplement, nlp: viewNlp, tools: viewTools, glossary: viewGlossary };
// The quiz for step 3 sits at the end of step 3 (page 3c).
const QUIZ_PAGES = new Set(Object.keys(QUIZZES));

function renderQuiz(page) {
  const box = $("quiz");
  box.hidden = !QUIZ_PAGES.has(page.id);
  if (box.hidden) return;
  const quiz = QUIZZES[page.id];
  const feedback = el("p", { "aria-live": "polite" });
  const show = (choice) => {
    feedback.textContent = choice === quiz.answer ? `Correct. ${quiz.why}` : "Not quite. Look back at the points on the left and try again.";
  };
  box.replaceChildren(el("h3", {}, "Check your understanding"), el("p", {}, quiz.q),
    el("div", { class: "quiz-options" }, ...quiz.options.map((text, i) => button(text, () => {
      state.quiz[page.id] = i;
      show(i);
      log(`Quiz answer: “${text}” (${i === quiz.answer ? "correct" : "try again"}).`);
    }))), feedback);
  if (page.id in state.quiz) show(state.quiz[page.id]);
}

function render() {
  const index = PAGES.findIndex((p) => p.id === state.page);
  const page = PAGES[index];
  state.visited.add(page.id);
  $("tooltip").hidden = true;

  const steps = ["Understand the problem", "Find the solution using technology", "Train the model", "Implement the solution"];
  $("progress-bar").replaceChildren(...steps.map((name, i) => {
    const pages = PAGES.filter((p) => p.step === i + 1);
    const here = page.step === i + 1;
    const done = !here && pages.every((p) => state.visited.has(p.id));
    return el("li", { class: here ? "here" : done ? "done" : "", "aria-current": here ? "step" : null },
      `${done ? "✓ " : ""}${i + 1}. ${name}${i === 2 ? " (a data, b technique, c evaluation)" : ""}`);
  }));
  $("step-list").replaceChildren(...PAGES.map((p) =>
    button(p.nav, () => go(p.id), { "aria-current": p.id === page.id ? "page" : null })));

  $("page-title").textContent = page.title;
  $("big").textContent = page.big ? "Big idea: " + page.big : "";
  $("big").hidden = !page.big;
  $("tool-tags").replaceChildren(...(page.tools || []).map((name) =>
    tip(name, `${TOOLS[name][0]} ${TOOLS[name][1]} Example: ${TOOLS[name][3]}`, "chip")));
  $("columns").classList.toggle("single", !page.points);
  $("points").replaceChildren(...(page.points || []).map((text) => el("li", {}, ...rich(text))));
  $("log").textContent = (state.logs[page.id] || []).map((l) => l + "\n").join("");

  $("visual").replaceChildren(...VIEWS[page.id]());
  $("code").replaceChildren(codePanel(page.id));
  if (state.training) running("fit");
  drawCharts();
  renderQuiz(page);
  $("log").scrollTop = $("log").scrollHeight;
  $("back").disabled = index === 0;
  $("next").disabled = index === PAGES.length - 1;
}

function go(id, focus = true) {
  state.page = id;
  if (!state.logs[id] && PAGES.find((p) => p.id === id).points) log(`Opened: ${PAGES.find((p) => p.id === id).title}.`);
  render();
  if (focus) { $("page").focus({ preventScroll: true }); scrollTo(0, 0); }
  if (id === "implement" && !state.testModel && ML.savedMeta()) loadSaved();
}

async function reset() {
  if (!confirm("Start again? This removes the trained model, the saved model, the logs and your quiz answers.")) return;
  state.run += 1;
  if (state.training) state.model.stopTraining = true;
  else disposeModel();
  useTestModel(null, null);
  await ML.forget();
  Object.assign(state, { visited: new Set(), logs: {}, quiz: {}, sentence: "", mode: "fast" });
  go("understand");
  log("Everything was reset.");
}

$("back").onclick = () => go(PAGES[PAGES.findIndex((p) => p.id === state.page) - 1].id);
$("next").onclick = () => go(PAGES[PAGES.findIndex((p) => p.id === state.page) + 1].id);
$("reset").onclick = reset;
addEventListener("keydown", (e) => { if (e.key === "Escape") $("tooltip").hidden = true; });

showBanner();
go("understand", false);
