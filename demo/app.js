import {publicFinding, publicRow, localRows} from "./metrics.mjs";

const el = id => document.getElementById(id);
const count = value => new Intl.NumberFormat(undefined, {maximumFractionDigits: 0}).format(value);
const fixed = (value, digits) => new Intl.NumberFormat(undefined, {
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
}).format(value);
const percent = value => new Intl.NumberFormat(undefined, {style: "percent", maximumFractionDigits: 1}).format(value);

function node(tag, text, className) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  result.textContent = text;
  return result;
}

function card(row) {
  const article = document.createElement("article");
  const undefinedMetric = row.perCorrect === null && row.correct === 0;
  const metric = row.perCorrect === null ? "—" : fixed(row.perCorrect, 2);
  const unit = undefinedMetric
    ? "No correct answers — undefined, not zero"
    : row.perCorrect === null
      ? "Energy not measured"
      : "joules per correct answer";
  const details = document.createElement("dl");
  const info = [
    ["Scored correct", `${count(row.correct)} / ${count(row.attempts)}`],
    ["Accuracy", percent(row.quality.point)],
    ["95% accuracy interval", `${percent(row.quality.low)}–${percent(row.quality.high)}`],
    ["Quality gate", row.quality.gate],
    ["Run energy", row.joules === null ? "Not measured" : `${fixed(row.joules, 2)} J`],
  ];
  if (row.boundary) info.push(["Meter boundary", row.boundary]);
  if (Number.isInteger(row.fallbacks)) info.push(["Fallbacks", count(row.fallbacks)]);
  info.forEach(([name, value]) => details.append(node("dt", name), node("dd", value)));
  article.append(node("h3", row.label), node("p", metric, "metric"), node("p", unit, "metric-unit"), details);
  return article;
}

function stat(label, value, detail) {
  return [node("p", label, "stat-label"), node("p", value, "stat-value"), node("p", detail, "stat-detail")]
    .reduce((article, child) => { article.append(child); return article; }, document.createElement("article"));
}

function drawChart(rows, lowId, highId) {
  const sorted = [...rows].sort((a, b) => a.joules - b.joules);
  const min = Math.log10(sorted[0].joules);
  const max = Math.log10(sorted[sorted.length - 1].joules);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 1000 168");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label",
    `Log-scale device-0 joules for ${rows.length} language runs. ` +
    `The lowest bar is ${sorted[0].name}. The highest bar is ${sorted[sorted.length - 1].name}.`);
  const gap = 1.2;
  const barW = (1000 - gap * (sorted.length - 1)) / sorted.length;
  const span = max - min || 1;
  sorted.forEach((row, index) => {
    const t = (Math.log10(row.joules) - min) / span;
    const height = 6 + t * 150;
    const rect = document.createElementNS(svg.namespaceURI, "rect");
    rect.setAttribute("x", (index * (barW + gap)).toFixed(2));
    rect.setAttribute("y", (162 - height).toFixed(2));
    rect.setAttribute("width", Math.max(barW, 0.4).toFixed(2));
    rect.setAttribute("height", height.toFixed(2));
    rect.setAttribute("fill", row.id === lowId ? "#0b5a40" : row.id === highId ? "#8a4b12" : "#d5cfc3");
    const title = document.createElementNS(svg.namespaceURI, "title");
    title.textContent = `${row.name}: ${fixed(row.joules, 2)} J, ${count(row.strict)} strict-correct of ${count(row.attempts)}`;
    rect.append(title);
    svg.append(rect);
  });
  el("chart").replaceChildren(svg);
}

function writeFinding(data) {
  const finding = publicFinding(data.rows);
  const {low, high} = finding;
  const ratio = fixed(finding.energyRatio, 1);
  el("hero-figure").textContent = `${ratio}×`;
  el("finding-title").textContent =
    `${high.name} used ${ratio}× the GPU energy of ${low.name} on the same 900 questions.`;
  document.title = `Lunri — ${ratio}× GPU energy, same 900 questions`;
  const notable = ["Japanese", "Thai"].filter(name => finding.strictZero.includes(name));
  const named = notable.length ? `, including ${notable.join(" and ")}` : "";
  const perCorrect = finding.strictPerCorrectRatio === null
    ? "Joules per strict-correct answer is undefined when a run has no strict-correct answers."
    : `${high.name} costs ${fixed(finding.strictPerCorrectRatio, 0)}× as many joules per strict-correct answer ` +
      `(${fixed(high.joules / high.strict, 2)} J versus ${fixed(low.joules / low.strict, 2)} J).`;
  el("finding-detail").textContent =
    `${low.name} used ${fixed(low.joules, 2)} J (${fixed(low.joules / 3600, 2)} Wh) and scored ` +
    `${count(low.strict)} of ${count(low.attempts)} strict-correct. ${high.name} used ` +
    `${fixed(high.joules, 2)} J (${fixed(high.joules / 3600, 2)} Wh) and scored ${count(high.strict)} strict-correct. ` +
    `${perCorrect} Lenient scoring marks ${count(high.lenient)} of the ${high.name} answers correct, ` +
    `so the strict count is an exact match, not a claim that every other answer was empty. ` +
    `${count(finding.strictZero.length)} of ${count(finding.languages)} languages have zero strict-correct answers${named}. ` +
    `Joules per correct answer is undefined in that case, not zero.`;
  el("stats").replaceChildren(
    stat(low.name, `${fixed(low.joules / 3600, 2)} Wh`,
      `${fixed(low.joules, 2)} J · ${count(low.strict)}/${count(low.attempts)} strict`),
    stat(high.name, `${fixed(high.joules / 3600, 2)} Wh`,
      `${fixed(high.joules, 2)} J · ${count(high.strict)}/${count(high.attempts)} strict`),
    stat("Same task", `${count(low.attempts)} questions`,
      `${count(finding.languages)} languages · ${count(finding.responses)} scored responses`),
  );
  const source = el("source-line");
  const link = document.createElement("a");
  link.href = data.source;
  link.textContent = "belebele_canonical_Qwen3-8B_0shot.csv";
  const sha = document.createElement("code");
  sha.textContent = data.source_sha256;
  source.replaceChildren(
    "Source: The Language–Energy Divide, Qwen3-8B, 0-shot, device 0. ",
    link,
    ". SHA-256 ",
    sha,
    ". Apache License 2.0. Recomputed in this browser from the prepared JSON.",
  );
  el("chart-note").textContent =
    `Bars run from lowest to highest device-0 joules on a log scale. Green is ${low.name}. ` +
    `Brown is ${high.name}. The shortest bar keeps a small stub so the lowest run stays visible; ` +
    `the order is still the measured order.`;
  return finding;
}

try {
  const response = await fetch(new URL("data/belebele.json", import.meta.url));
  if (!response.ok) throw new Error("Dataset unavailable");
  const data = await response.json();
  const finding = writeFinding(data);
  const rows = [...data.rows].sort((a, b) => a.name.localeCompare(b.name));
  const byId = new Map(rows.map(row => [row.id, row]));
  const picks = [el("left"), el("right")];
  picks.forEach(select => rows.forEach(row => select.add(new Option(`${row.name} (${row.id})`, row.id))));
  picks[0].value = finding.low.id;
  picks[1].value = finding.high.id;
  drawChart(data.rows, finding.low.id, finding.high.id);
  function update() {
    const floor = Number(el("floor").value) / 100;
    const scoring = el("scoring").value;
    el("floor-label").value = percent(floor);
    el("cards").replaceChildren(...picks.map(select => card(publicRow(byId.get(select.value), scoring, floor))));
  }
  [...picks, el("floor"), el("scoring")].forEach(control => control.addEventListener("input", update));
  el("source-status").textContent =
    `${count(rows.length)} recorded language runs · ${count(rows.reduce((n, row) => n + row.attempts, 0))} scored responses · Apache-2.0`;
  update();
} catch (error) {
  el("finding-title").textContent = "The public benchmark did not load.";
  el("finding-detail").textContent = "Serve this directory over HTTP. Opening the file directly cannot fetch the JSON.";
  el("source-status").textContent = "Couldn’t load the public benchmark. Use GitHub Pages or make demo.";
}

let latestFile;
el("local-file").addEventListener("change", async event => {
  const file = event.target.files[0];
  latestFile = file;
  el("local-cards").replaceChildren();
  el("local-status").textContent = "";
  if (!file) return;
  try {
    if (file.size > 12_000_000) throw new Error("Choose a report smaller than 12 MB.");
    const result = localRows(JSON.parse(await file.text()));
    if (latestFile !== file) return;
    const comparison = result.comparable
      ? " Paired IDs and measured meter boundaries match."
      : " No paired energy comparison: the run has incomplete or incompatible measurement boundaries.";
    el("local-status").textContent = result.providerNote + comparison;
    el("local-cards").replaceChildren(...result.rows.map(card));
  } catch (error) {
    if (latestFile === file) el("local-status").textContent = `Can’t open this evaluation report: ${error.message}`;
  }
});
