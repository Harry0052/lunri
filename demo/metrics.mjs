export function energyPerCorrect(joules, correct) {
  return Number.isFinite(joules) && joules > 0 && Number.isInteger(correct) && correct > 0
    ? joules / correct : null;
}

export function accuracy(correct, total, floor, minimum = 1) {
  if (!Number.isInteger(total) || !Number.isInteger(correct) || total <= 0 || correct < 0 || correct > total)
    throw new Error("Invalid correct/attempt count");
  if (!Number.isFinite(floor) || floor < 0 || floor > 1 || !Number.isInteger(minimum) || minimum < 1)
    throw new Error("Invalid quality gate");
  const point = correct / total, z = 1.96, z2 = z * z;
  const center = (point + z2 / (2 * total)) / (1 + z2 / total);
  const margin = z * Math.sqrt(point * (1 - point) / total + z2 / (4 * total * total)) / (1 + z2 / total);
  const low = Math.max(0, center - margin), high = Math.min(1, center + margin);
  const gate = total < minimum ? "Inconclusive" : low >= floor ? "Meets floor" : high < floor ? "Below floor" : "Inconclusive";
  return {point, low, high, gate};
}

export function publicRow(row, scoring, floor) {
  const correct = row[scoring];
  return {
    label: row.name, correct, attempts: row.attempts, joules: row.joules,
    perCorrect: energyPerCorrect(row.joules, correct), quality: accuracy(correct, row.attempts, floor),
  };
}

export function publicFinding(rows) {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("No public rows");
  for (const row of rows) {
    if (!row || typeof row.id !== "string" || typeof row.name !== "string") throw new Error("Invalid public row");
    if (!Number.isFinite(row.joules) || row.joules <= 0) throw new Error("Invalid joules");
    if (!Number.isInteger(row.attempts) || row.attempts <= 0) throw new Error("Invalid attempts");
    if (!Number.isInteger(row.strict) || !Number.isInteger(row.lenient)) throw new Error("Invalid scores");
    if (row.strict < 0 || row.lenient < row.strict || row.lenient > row.attempts) throw new Error("Scores out of range");
  }
  const low = rows.reduce((best, row) => (row.joules < best.joules ? row : best));
  const high = rows.reduce((best, row) => (row.joules > best.joules ? row : best));
  const strictPerCorrectRatio = low.strict > 0 && high.strict > 0
    ? (high.joules / high.strict) / (low.joules / low.strict) : null;
  return {
    languages: rows.length,
    responses: rows.reduce((n, row) => n + row.attempts, 0),
    low, high,
    energyRatio: high.joules / low.joules,
    strictPerCorrectRatio,
    strictZero: rows.filter(row => row.strict === 0).map(row => row.name),
  };
}

export function providerNote(report) {
  if (report?.inference_label === "SIMULATED" || report?.backend === "mock") {
    return "Fixture provider. This report is simulated: a deterministic stand-in, not a live model, and its energy is not a measurement.";
  }
  if (report?.inference_label === "REAL") {
    return "Inference is labeled REAL. Energy is shown only when this file records a complete measured trace.";
  }
  return "Unrecognized provider label.";
}

export function localRows(report) {
  if (!["REAL", "SIMULATED"].includes(report?.inference_label) || !report.config || !report.strategies)
    throw new Error("This file is not a Lunri evaluation report.");
  const names = Object.keys(report.strategies);
  if (!names.length || names.some(name => !["small", "large", "cascade"].includes(name)))
    throw new Error("Invalid strategy set.");
  const canonical = report.strategies[names[0]]?.rows?.map(row => row.id);
  if (!canonical || canonical.some(id => typeof id !== "string" || !id) || new Set(canonical).size !== canonical.length)
    throw new Error("Invalid or duplicate case IDs.");
  const rows = names.map(name => {
    const strategy = report.strategies[name], energy = strategy.energy;
    if (strategy.rows?.length !== strategy.attempts || strategy.attempts !== canonical.length
        || strategy.rows.some((r, i) => r.id !== canonical[i] || typeof r.correct !== "boolean")
        || strategy.rows.filter(r => r.correct).length !== strategy.correct)
      throw new Error("Attempts, correct count or paired IDs disagree.");
    const measured = report.inference_label === "REAL" && energy?.label === "MEASURED"
      && energy.trace_status === "complete" && typeof energy.boundary === "string" && energy.boundary.length
      && Number.isFinite(energy.aggregate_joules) && energy.aggregate_joules > 0;
    const joules = measured ? energy.aggregate_joules : null;
    return {label:name, attempts:strategy.attempts, correct:strategy.correct, joules,
      perCorrect:energyPerCorrect(joules,strategy.correct),
      boundary:measured ? energy.boundary : null, fallbacks:strategy.fallbacks,
      quality:accuracy(strategy.correct,strategy.attempts,report.config.quality_target,
        report.config.minimum_attempts_for_decision)};
  });
  return {
    rows,
    comparable: rows.length > 1 && rows.every(row => row.boundary && row.boundary === rows[0].boundary),
    providerNote: providerNote(report),
  };
}
