"use strict";
/* Small SVG charts, standing in for the course's matplotlib plots. */
const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}, text) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  if (text !== undefined) el.textContent = text;
  return el;
}

/* Two lines per chart: training and validation, one value per epoch. */
function lineChart(box, title, trainValues, valValues, digits = 3) {
  const W = 460, H = 250, L = 46, R = 12, T = 10, B = 40;
  const all = trainValues.concat(valValues);
  let low = Math.floor(Math.min(...all, 1) * 10) / 10;
  let high = Math.ceil(Math.max(...all, 0) * 10) / 10;
  if (high <= low) high = low + 0.1;
  const n = trainValues.length;
  const px = (i) => L + (n === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (n - 1));
  const py = (v) => T + ((high - v) * (H - T - B)) / (high - low);

  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${title} by epoch. The table below has the numbers.` });
  for (let i = 0; i <= 4; i++) {
    const v = low + ((high - low) * i) / 4;
    svg.append(svgEl("line", { x1: L, x2: W - R, y1: py(v), y2: py(v), class: "grid-line" }),
      svgEl("text", { x: L - 6, y: py(v) + 4, "text-anchor": "end", class: "tick" }, v.toFixed(2)));
  }
  const every = Math.ceil(n / 10);
  for (let i = 0; i < n; i += every) {
    svg.append(svgEl("text", { x: px(i), y: H - B + 16, "text-anchor": "middle", class: "tick" }, i + 1));
  }
  svg.append(svgEl("text", { x: (W + L) / 2, y: H - 6, "text-anchor": "middle", class: "tick" }, "Epoch"));

  [[trainValues, "series-train"], [valValues, "series-val"]].forEach(([values, cls]) => {
    svg.append(svgEl("polyline", { points: values.map((v, i) => `${px(i)},${py(v)}`).join(" "), class: "line " + cls }));
    values.forEach((v, i) => svg.append(svgEl("circle", { cx: px(i), cy: py(v), r: 4, class: "dot " + cls })));
  });

  const cross = svgEl("line", { y1: T, y2: H - B, class: "cross", visibility: "hidden" });
  svg.append(cross);
  const readout = document.createElement("p");
  readout.className = "hint readout";
  readout.textContent = "Point at the chart to read the values.";
  svg.addEventListener("pointermove", (event) => {
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * W;
    const i = Math.max(0, Math.min(n - 1, Math.round(((x - L) / (W - L - R)) * (n - 1))));
    cross.setAttribute("x1", px(i));
    cross.setAttribute("x2", px(i));
    cross.setAttribute("visibility", "visible");
    readout.textContent = `Epoch ${i + 1}: training ${trainValues[i].toFixed(digits)}, validation ${valValues[i].toFixed(digits)}`;
  });

  const head = document.createElement("h4");
  head.textContent = title;
  const legend = document.createElement("p");
  legend.className = "legend";
  legend.innerHTML = '<span class="key series-train"></span> Training <span class="key series-val"></span> Validation';

  const details = document.createElement("details");
  details.open = box.querySelector("details")?.open || false;
  details.innerHTML = "<summary>Show the numbers</summary><table><thead><tr><th>Epoch</th><th>Training</th><th>Validation</th></tr></thead><tbody></tbody></table>";
  trainValues.forEach((v, i) => {
    const row = details.querySelector("tbody").insertRow();
    [i + 1, v.toFixed(digits), valValues[i].toFixed(digits)].forEach((t) => { row.insertCell().textContent = t; });
  });
  box.replaceChildren(head, legend, svg, readout, details);
}

/* Flattens the 16-number word vectors to 2D (principal component analysis). */
function toTwoDimensions(vectors) {
  const size = vectors[0].length;
  const mean = Array.from({ length: size }, (_, j) => vectors.reduce((s, v) => s + v[j], 0) / vectors.length);
  const centred = vectors.map((v) => v.map((x, j) => x - mean[j]));
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const axes = [];
  for (let axis = 0; axis < 2; axis++) {
    let w = Array.from({ length: size }, (_, j) => 1 + ((j * 7 + axis * 3) % 5));
    for (let step = 0; step < 60; step++) {
      const next = new Array(size).fill(0);
      centred.forEach((v) => { const d = dot(v, w); v.forEach((x, j) => { next[j] += d * x; }); });
      axes.forEach((a) => { const d = dot(next, a); a.forEach((x, j) => { next[j] -= d * x; }); });
      const length = Math.hypot(...next) || 1;
      w = next.map((x) => x / length);
    }
    axes.push(w);
  }
  return centred.map((v) => [dot(v, axes[0]), dot(v, axes[1])]);
}

/* points: [{word, group, x, y}] where group is "happy", "unhappy" or "plain" */
function wordMap(box, points) {
  const W = 460, H = 320, M = 34;
  const scale = (values, size) => {
    const low = Math.min(...values), span = Math.max(...values) - low || 1;
    return (v) => M + ((v - low) / span) * (size - 2 * M);
  };
  const px = scale(points.map((p) => p.x), W), py = scale(points.map((p) => p.y), H);
  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Learned word vectors shown in two dimensions" });
  const placed = [];
  const clash = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && Math.abs(a.y - b.y) < 12;
  for (const p of points) {
    const w = p.word.length * 6.2, cx = px(p.x), cy = py(p.y);
    const x = cx + 7 + w > W ? cx - 7 - w : cx + 7;
    let label = { x, y: cy + 4, w };
    for (let k = 1; k < 20 && placed.some((other) => clash(label, other)); k++) {
      label = { x, y: cy + 4 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 12, w };
    }
    placed.push(label);
    const dot = svgEl("circle", { cx: px(p.x), cy: py(p.y), r: 5, class: "dot " + p.group });
    dot.append(svgEl("title", {}, `${p.word} (${p.group})`));
    svg.append(dot, svgEl("text", { x: label.x, y: label.y, class: "tick" }, p.word));
  }
  const legend = document.createElement("p");
  legend.className = "legend";
  legend.innerHTML = '<span class="key happy"></span> happy words <span class="key unhappy"></span> unhappy words <span class="key plain"></span> other words';
  box.replaceChildren(legend, svg);
}
