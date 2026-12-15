"use strict";

const STORAGE_KEY = "review-lab-v1";
const ROUNDS = 60;
const MIN_EACH = 3;
// Very common words that carry no feeling. "not" is kept on purpose.
const SKIP = new Set(("a an the is was are were be been it its this that i we he she they my our " +
  "of to in on at and or so as with for me very really movie film").split(" "));

const STARTERS = [
  [1, "I loved this movie"], [1, "The story was great and fun"],
  [1, "What a wonderful and happy film"], [1, "The acting was excellent"],
  [1, "I enjoyed every minute"], [1, "The songs were beautiful"],
  [1, "A funny movie with a great ending"], [1, "My family loved it"],
  [1, "The animals were amazing and cute"], [1, "It was good and I want to watch it again"],
  [0, "I hated this movie"], [0, "The story was boring and slow"],
  [0, "What a terrible and silly film"], [0, "The acting was bad"],
  [0, "I wanted to sleep the whole time"], [0, "The songs were awful"],
  [0, "A dull movie with a poor ending"], [0, "My family disliked it"],
  [0, "It was a waste of time"], [0, "It was bad and I will not watch it again"],
];

const $ = (id) => document.getElementById(id);
const tokenize = (text) => text.toLowerCase().match(/[\p{L}\p{N}_]+/gu) || [];
const features = (text) => [...new Set(tokenize(text))].filter((w) => !SKIP.has(w));
const sigmoid = (x) => 1 / (1 + Math.exp(-x));
const starters = () => STARTERS.map(([label, text]) => ({ label, text }));

/* ---------- saved state ---------- */
const state = { examples: starters(), right: 0, total: 0 };
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (saved && Array.isArray(saved.examples)) Object.assign(state, saved);
} catch (e) { /* storage blocked or damaged: start fresh */ }

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

/* ---------- the student's model: one score per word ---------- */
let model = null;      // { weights: Map, bias: number }
let outOfDate = false; // examples changed since last training
let training = false;
let current = null;    // sentence being tested

function predict(m, text) {
  const words = features(text);
  const known = words.filter((w) => m.weights.has(w));
  const sum = known.reduce((s, w) => s + m.weights.get(w), m.bias);
  return { p: sigmoid(sum), words, known };
}

function trainRound(m, data) {
  const rate = 0.3;
  for (const { words, label } of data) {
    const sum = words.reduce((s, w) => s + m.weights.get(w), m.bias);
    const error = label - sigmoid(sum);
    m.bias += rate * error * 0.2;
    for (const w of words) {
      const old = m.weights.get(w);
      m.weights.set(w, old + rate * (error - 0.01 * old));
    }
  }
}

function countCorrect(m, data) {
  return data.filter(({ words, label }) => {
    const sum = words.reduce((s, w) => s + m.weights.get(w), m.bias);
    return (sum >= 0 ? 1 : 0) === label;
  }).length;
}

function train() {
  const good = state.examples.filter((e) => e.label === 1).length;
  const bad = state.examples.length - good;
  if (good < MIN_EACH || bad < MIN_EACH) {
    $("train-status").textContent = `Add at least ${MIN_EACH} positive and ${MIN_EACH} negative examples first.`;
    return;
  }
  const data = state.examples.map((e) => ({ words: features(e.text), label: e.label }));
  const m = { weights: new Map(), bias: 0 };
  data.forEach((d) => d.words.forEach((w) => m.weights.set(w, 0)));

  const balance = Math.max(good, bad) > 1.5 * Math.min(good, bad)
    ? " Tip: one list is much bigger than the other, so the model may favour that side." : "";
  let round = 0;
  training = true;
  setLocked(true);
  (function step() {
    trainRound(m, data);
    round += 1;
    $("progress").value = round;
    const correct = countCorrect(m, data);
    $("train-status").textContent = `Round ${round} of ${ROUNDS}: ${correct} of ${data.length} examples correct.`;
    if (round < ROUNDS) return setTimeout(step, 40);
    model = m;
    outOfDate = false;
    training = false;
    setLocked(false);
    $("train-status").textContent =
      `Training finished. Your model gets ${correct} of ${data.length} examples correct.${balance}`;
    showLearned();
    clearResults();
  })();
}

function setLocked(locked) {
  document.querySelectorAll("#panel-train button").forEach((b) => { b.disabled = locked; });
}

function chip(text, kind) {
  const el = document.createElement("span");
  el.className = "chip " + kind;
  el.textContent = text;
  return el;
}

function showLearned() {
  const sorted = [...model.weights].sort((a, b) => b[1] - a[1]);
  $("top-good").replaceChildren(...sorted.filter(([, s]) => s > 0.1).slice(0, 8).map(([w]) => chip(w, "good")));
  $("top-bad").replaceChildren(...sorted.filter(([, s]) => s < -0.1).reverse().slice(0, 8).map(([w]) => chip(w, "bad")));
  $("learned").hidden = false;
}

/* ---------- examples ---------- */
function renderExamples() {
  for (const [label, name] of [[1, "good"], [0, "bad"]]) {
    const items = state.examples.filter((e) => e.label === label).reverse().map((example) => {
      const li = document.createElement("li");
      const span = document.createElement("span");
      span.textContent = example.text;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove: " + example.text);
      remove.disabled = training;
      remove.onclick = () => {
        state.examples.splice(state.examples.indexOf(example), 1);
        examplesChanged();
      };
      li.append(span, remove);
      return li;
    });
    $("list-" + name).replaceChildren(...items);
    $("count-" + name).textContent = items.length;
  }
}

function examplesChanged() {
  save();
  renderExamples();
  if (model) {
    outOfDate = true;
    $("train-status").textContent = "Your examples changed. Train again so the model can learn from them.";
  }
}

function addExample(text, label) {
  const clean = text.trim();
  if (!features(clean).length) return "Please write a sentence with some describing words.";
  if (state.examples.some((e) => e.text.toLowerCase() === clean.toLowerCase())) {
    return "That example is already in your list.";
  }
  state.examples.push({ text: clean, label });
  examplesChanged();
  return "";
}

/* ---------- testing ---------- */
function showAnswer(p, unsure) {
  const el = $("mine-answer");
  el.textContent = unsure ? "Not sure" : p >= 0.5 ? "Positive" : "Negative";
  el.className = "answer" + (unsure ? "" : p >= 0.5 ? " good" : " bad");
  $("mine-meter").value = Math.round(p * 100);
  const closeCall = !unsure && p > 0.4 && p < 0.6;
  $("mine-detail").textContent = unsure
    ? "Your model has not learned any of these words yet."
    : `Positive score: ${Math.round(p * 100)} out of 100.` + (closeCall ? " This was a close call." : "");
}

function clearResults() {
  $("results").hidden = true;
  current = null;
}

function check(text) {
  if (!model) {
    $("test-message").textContent = "Your model is not trained yet. Go to the Training tab and press Train my model.";
    return;
  }
  if (!tokenize(text).length) {
    $("test-message").textContent = "Please write a sentence first.";
    return;
  }
  $("test-message").textContent = outOfDate
    ? "Note: you changed your examples. Train again to use them." : "";

  const mine = predict(model, text);
  const unsure = mine.known.length === 0;
  showAnswer(mine.p, unsure);
  $("mine-words").replaceChildren(...mine.words.map((w) => {
    const s = model.weights.get(w);
    if (s === undefined) return chip(w + ": new word", "");
    if (Math.abs(s) <= 0.1) return chip(w + ": neutral", "");
    return s > 0 ? chip(w + ": positive", "good") : chip(w + ": negative", "bad");
  }));

  current = { text: text.trim(), mine: unsure ? null : mine.p >= 0.5 ? 1 : 0, answered: false };
  $("feedback-message").textContent = "";
  document.querySelectorAll("#feedback button").forEach((b) => { b.disabled = false; });
  $("results").hidden = false;
}

function answer(truth) {
  if (!current || current.answered) return;
  current.answered = true;
  state.total += 1;
  if (current.mine === truth) state.right += 1;
  document.querySelectorAll("#feedback button").forEach((b) => { b.disabled = true; });

  const message = $("feedback-message");
  if (current.mine === truth) {
    message.textContent = "Your model was correct.";
  } else {
    message.textContent = "Your model did not get this one. You can teach it. ";
    const teach = document.createElement("button");
    const text = current.text;
    teach.type = "button";
    teach.textContent = "Add this sentence to my examples";
    teach.onclick = () => {
      message.textContent = addExample(text, truth) ||
        "Added. Now go to the Training tab and train again.";
    };
    message.append(teach);
  }
  save();
  renderScore();
}

function renderScore() {
  $("score").textContent = state.total
    ? `Your model: ${state.right} correct out of ${state.total}.`
    : "No tests yet. Check a sentence and tell us the true answer.";
}

/* ---------- tabs and buttons ---------- */
const tabs = [$("tab-train"), $("tab-test")];

function selectTab(tab) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute("aria-selected", on);
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute("aria-controls")).hidden = !on;
  });
}

tabs.forEach((tab, i) => {
  tab.onclick = () => selectTab(tab);
  tab.onkeydown = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const other = tabs[1 - i];
    selectTab(other);
    other.focus();
  };
});

$("add-form").onsubmit = (event) => {
  event.preventDefault();
  if (training || !event.submitter) {
    $("add-message").textContent = "Press Add as Positive or Add as Negative.";
    return;
  }
  const problem = addExample($("new-text").value, Number(event.submitter.value));
  $("add-message").textContent = problem || "Added.";
  if (!problem) $("new-text").value = "";
};
// Enter must not silently pick a label
$("new-text").onkeydown = (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  $("add-message").textContent = "Press Add as Positive or Add as Negative.";
};

$("train-button").onclick = train;
$("reset-button").onclick = () => {
  if (!confirm("Remove your examples, model and score, and start again?")) return;
  Object.assign(state, { examples: starters(), right: 0, total: 0 });
  model = null;
  outOfDate = false;
  $("progress").value = 0;
  $("learned").hidden = true;
  $("train-status").textContent = "Not trained yet.";
  $("test-text").value = "";
  save();
  renderExamples();
  renderScore();
  clearResults();
};
$("go-test").onclick = () => { selectTab($("tab-test")); $("test-text").focus(); };
$("test-form").onsubmit = (event) => { event.preventDefault(); check($("test-text").value); };
$("test-text").oninput = clearResults;
document.querySelectorAll("#feedback button").forEach((b) => {
  b.onclick = () => answer(Number(b.dataset.truth));
});

renderExamples();
renderScore();
