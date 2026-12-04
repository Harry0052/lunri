import {readFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {tmpdir} from "node:os";
import {mkdtempSync, rmSync} from "node:fs";
import {join} from "node:path";
import {test} from "node:test";
import assert from "node:assert/strict";
import {accuracy, energyPerCorrect, publicFinding, providerNote, publicRow, localRows} from "../demo/metrics.mjs";

const data = JSON.parse(readFileSync(new URL("../demo/data/belebele.json", import.meta.url)));
const source = data.rows.find(row => row.id === "acm_Arab");

test("the cheapest and costliest GPU runs are English and Southern Pashto", () => {
  const finding = publicFinding(data.rows);
  assert.equal(finding.languages, 122);
  assert.equal(finding.responses, 109800);
  assert.equal(finding.low.id, "eng_Latn");
  assert.equal(finding.high.id, "pbt_Arab");
  assert.equal(finding.low.strict, 851);
  assert.equal(finding.high.strict, 1);
  assert.equal(finding.high.lenient, 364);
  assert.equal(finding.low.joules, 20293.579999923706);
  assert.equal(finding.high.joules, 3377773.0939998627);
  assert.ok(Math.abs(finding.energyRatio - (finding.high.joules / finding.low.joules)) < 1e-12);
  assert.ok(finding.energyRatio > 166 && finding.energyRatio < 167);
  assert.equal(finding.strictZero.length, 12);
  assert.ok(finding.strictZero.includes("Japanese"));
  assert.ok(finding.strictZero.includes("Thai"));
  assert.equal(data.source_sha256, "824c47bbc6a4f0f928daf4d101913ac0a7b77eced3beeabf82b6d3049ae3b5d7");
});

test("the page names the fixture provider separately from the measured study", () => {
  const html = readFileSync(new URL("../demo/index.html", import.meta.url), "utf8");
  assert.match(html, /Fixture provider/);
  assert.match(html, /SIMULATED/);
  assert.match(html, /Language–Energy Divide|language-energy-divide/);
  assert.equal(html.includes("166.4"), false);
});

test("public table covers 122 distinct languages, 900 scored results per language", () => {
  assert.equal(new Set(data.rows.map(row => row.id)).size, 122);
  assert.equal(data.rows.reduce((n,row) => n + row.attempts, 0), 109800);
});

test("public scoring changes the denominator but never the measured joules", () => {
  const strict = publicRow(source, "strict", 0.8);
  const lenient = publicRow(source, "lenient", 0.8);
  assert.equal(strict.joules, lenient.joules);
  assert.equal(strict.perCorrect, source.joules / source.strict);
  assert.equal(lenient.perCorrect, source.joules / source.lenient);
  assert.ok(lenient.perCorrect < strict.perCorrect);
});

test("unknown energy and zero correct answers leave the metric undefined", () => {
  assert.equal(energyPerCorrect(null, source.strict), null);
  assert.equal(energyPerCorrect(source.joules, 0), null);
  assert.throws(() => accuracy(source.attempts + 1, source.attempts, 0.8));
});

test("confidence gate uses the entire interval and a minimum sample size", () => {
  assert.equal(accuracy(source.lenient, source.attempts, 0, source.attempts+1).gate, "Inconclusive");
  assert.equal(accuracy(source.lenient, source.attempts, 0, source.attempts).gate, "Meets floor");
  assert.equal(accuracy(source.strict, source.attempts, 1).gate, "Below floor");
});

test("actual CLI-report adaptations reject conflicting paired IDs and simulated energy", () => {
  const run = mkdtempSync(join(tmpdir(), "lunri-test-"));
  let report;
  try {
    report = JSON.parse(execFileSync("python3", ["-m","lunri","eval","--backend","mock",
      "--split","smoke","--runs-dir",run,"--json"], {env:{...process.env,PYTHONPATH:"src"}}));
  } finally {
    rmSync(run, {recursive:true,force:true});
  }
  assert.equal(report.inference_label,"SIMULATED");
  const viewed = localRows(report);
  assert.match(viewed.providerNote, /Fixture provider/);
  assert.match(providerNote({inference_label:"REAL", backend:"ollama"}), /labeled REAL/);
  const rows=Object.values(report.strategies);
  assert.ok(viewed.rows.every(row=>row.joules === null));
  rows[0].rows[0].id = "conflict";
  assert.throws(()=>localRows(report), /paired IDs/);
});
