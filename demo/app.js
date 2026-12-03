import {publicRow, localRows} from "./metrics.mjs";
const el = id => document.getElementById(id);
const amount = value => new Intl.NumberFormat(undefined, {maximumFractionDigits:2}).format(value);
const percent = value => new Intl.NumberFormat(undefined,{style:"percent",maximumFractionDigits:1}).format(value);
function node(tag, content, className) {
  const result = document.createElement(tag);
  if (className) result.className=className;
  result.textContent=content;
  return result;
}
function card(row) {
  const article=node("article","");
  const details=node("dl","");
  const info=[
    ["Scored correct",`${amount(row.correct)} / ${amount(row.attempts)}`],
    ["Accuracy", percent(row.quality.point)],
    ["95% accuracy interval",`${percent(row.quality.low)}–${percent(row.quality.high)}`],
    ["Quality gate",row.quality.gate],
    ["Run energy", row.joules === null ? "Not measured" : `${amount(row.joules)} J`],
  ];
  if (row.boundary) info.push(["Meter boundary",row.boundary]);
  if (Number.isInteger(row.fallbacks)) info.push(["Fallbacks",amount(row.fallbacks)]);
  info.forEach(([name,value])=>details.append(node("dt",name),node("dd",value)));
  article.append(node("h3",row.label),node("strong",row.perCorrect===null ? "—" : amount(row.perCorrect),"metric"),
    node("span",row.perCorrect===null && row.correct===0 ? "No correct answers" :
    row.perCorrect===null ? "Energy not measured" : "joules per correct answer","metric-unit"),details);
  return article;
}
try {
  const response = await fetch("data/belebele.json");
  if (!response.ok) throw new Error("Dataset unavailable");
  const {rows} = await response.json();
  rows.sort((a,b)=>a.name.localeCompare(b.name));
  const byId=new Map(rows.map(row=>[row.id,row]));
  const picks=[el("left"),el("right")];
  picks.forEach(select=>rows.forEach(row=>select.add(new Option(`${row.name} (${row.id})`,row.id))));
  picks[0].value="eng_Latn";
  picks[1].value="spa_Latn";
  function update() {
    const floor=Number(el("floor").value)/100;
    const denominator=el("scoring").value;
    el("floor-label").value=percent(floor);
    el("cards").replaceChildren(...picks.map(select=>card(publicRow(byId.get(select.value),denominator,floor))));
  }
  [...picks,el("floor"),el("scoring")].forEach(control=>control.addEventListener("input",update));
  el("source-status").textContent=`${amount(rows.length)} recorded language runs · ${amount(rows.reduce((n,row)=>n+row.attempts,0))} scored responses`;
  update();
} catch (error) {
  el("source-status").textContent="Couldn’t load the public benchmark. Serve this directory over HTTP.";
}
let latestFile;
el("local-file").addEventListener("change", async event=>{
  const file=event.target.files[0];
  latestFile=file;
  el("local-cards").replaceChildren();
  el("local-status").textContent="";
  if (!file) return;
  try {
    if(file.size>12_000_000) throw new Error("Choose a report smaller than 12 MB.");
    const result=localRows(JSON.parse(await file.text()));
    if (latestFile!==file) return;
    el("local-status").textContent=result.comparable ? "Paired IDs and measured meter boundaries match." :
      "No paired energy comparison: the run has incomplete or incompatible measurement boundaries.";
    el("local-cards").replaceChildren(...result.rows.map(card));
  } catch (error) {
    if (latestFile===file) el("local-status").textContent=`Can’t open this evaluation report: ${error.message}`;
  }
});
