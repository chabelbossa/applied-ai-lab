"use strict";

const get = id => document.getElementById(id);
const write = (id, text) => { get(id).textContent = text; };

function bar(label, value, max, digits = 3) {
  const row = document.createElement("div");
  const fill = document.createElement("i");
  const key = document.createElement("span");
  const number = document.createElement("strong");
  key.textContent = label;
  number.textContent = value.toFixed(digits) + " s";
  fill.style.setProperty("--portion", (100 * value / max) + "%");
  row.append(key, fill, number);
  return row;
}

function tableRow(cells, selected) {
  const row = document.createElement("tr");
  if (selected) row.className = "chosen";
  cells.forEach((value, index) => {
    const cell = document.createElement(index ? "td" : "th");
    if (!index) cell.scope = "row";
    cell.textContent = value;
    row.append(cell);
  });
  return row;
}

function latency() {
  const order = get("order").value;
  const results = lab.benchmark(order);
  const setups = ["CPU 1 thread", "CPU 4 threads", "Apple MPS", "CTranslate2"];
  if (order === "reverse") setups.reverse();
  write("orderText", "Run order · " + setups.join(" → "));
  get("latencies").replaceChildren(...results.map(r => bar(r.name, r.p90, 3)));
  const fastest = results[0];
  write("speed", fastest.name + " had the lowest warm p90 at " + fastest.p90.toFixed(3) +
    " seconds. Its median was " + fastest.median.toFixed(3) + " seconds.");
}

function schedule() {
  const duration = Number(get("duration").value);
  const quota = Number(get("quota").value);
  write("b2", duration);
  const plan = lab.solve(quota, duration);
  const elements = (plan || []).map(job => {
    const task = document.createElement("span");
    task.className = job.name[0];
    task.textContent = job.name;
    task.style.gridColumn = (job.start + 1) + " / " + (job.end + 1);
    return task;
  });
  get("timeline").replaceChildren(...elements);
  const text = plan ? plan.length + " finish on time. One optimum is " +
    plan.map(job => job.name + " (" + job.start + "–" + job.end + ")").join(", ") + "."
    : "Infeasible. At 75%, three A jobs and both B jobs must finish. Even the shortest such plan needs more than 11 units.";
  write("schedule", text);
}

function quotaCurve() {
  const control = get("floor");
  const [count, total] = lab.frontier[Number(control.value)];
  write("floorValue", count / 2 + "%");
  control.setAttribute("aria-valuetext", count / 2 + " percent");
  const cost = 918 - total;
  write("maximum", total === null ? "Infeasible. At least 905 timely replies would be required."
    : "At least " + count + " per language. The optimum is " + total +
      " replies, a loss of " + cost + " compared with the unconstrained schedule.");
}

function gpu() {
  const control = get("memory");
  const budget = Number(control.value);
  const rows = lab.memory(budget, get("metric").value === "resident");
  write("limit", budget + " MB");
  control.setAttribute("aria-valuetext", budget + " megabytes");
  get("formats").replaceChildren(...rows.map(r => tableRow([
    r.name, r.mb.toFixed(2), r.agreement.toFixed(2) + "%", r.ppl.toFixed(2), r.speed.toFixed(2),
    r.fits ? "Fits" : r.quality ? "Over budget" : r.mb > budget ? "Fails both" : "Below quality target"
  ], r.fits)));
  const headings = get("formats").closest("table").querySelectorAll("thead th");
  for (const cell of get("formats").querySelectorAll("td")) {
    const key = document.createElement("span");
    key.textContent = headings[cell.cellIndex].textContent;
    key.className = "mobileLabel";
    key.setAttribute("aria-hidden", "true");
    cell.prepend(key);
  }
  const matches = rows.filter(r => r.fits).sort((a,b) => b.speed - a.speed);
  write("match", matches.length === 0 ? "No format meets all three requirements."
    : "Qualifying formats in speed order · " + matches.map(r => r.name).join(", ") + ".");
}

function speech() {
  const n = Number(get("case").value);
  const example = lab.speechCases[n];
  const flags = lab.flags(example);
  write("hypothesis", example);
  const reasons = [];
  if (flags.name) reasons.push("protected name count changed");
  if (flags.amount) reasons.push("written number sequence changed");
  const result = reasons.length ? "Review · " + reasons.join(" and ") + "." : "Name and digits match.";
  const notes = [
    "Noli replaces Nori, and the amount moves from 15,000 to 50,000.",
    "The transcript matches the reference exactly.",
    "A missed error. The word “never” reverses the meaning, and both checks pass.",
    "A possible false alarm. The amount is expressed in words instead of digits."
  ];
  write("verdict", result + " " + notes[n]);
}

function voice() {
  const limit = get("cap").value;
  const times = lab.offline[limit];
  const differences = times.map((v,i) => (v - lab.offline[32][i]).toFixed(2));
  get("waits").replaceChildren(...times.map((v,i) => bar("Clip " + (i+1), v, 5, 2)));
  write("extra", limit === "32" ? "The browser showed an answer after 3.04 s on clip 1 and 2.79 s on clip 2."
    : "The larger cap added " + differences[0] + " s on the first clip and " + differences[1] + " s on the second.");
}

function spatial() {
  const id = get("region").value;
  const data = lab.region(id);
  get("sites").replaceChildren(...data.cal.map((edits, i) => tableRow([
    id + i + (data.chosen.includes(i) ? " · selected" : ""), edits, data.test[i],
    (data.test[i] * 100 / 166).toFixed(2) + "%"
  ], data.chosen.includes(i))));
  write("gain", "Uniform choice " + data.uniform.toFixed(2) + "% · Calibration choice " +
    data.selected.toFixed(2) + "% · Gain " + (data.gain > 0 ? "+" : "−") +
    Math.abs(data.gain).toFixed(2) + " percentage points.");
}

const studies = Array.from(document.querySelectorAll(".study"));
function navigate() {
  const i = studies.findIndex(node => "#" + node.id === location.hash);
  const active = studies[i];
  if (active) {
    const next = studies[(i+1) % studies.length];
    document.title = active.querySelector("h2").textContent + " · Chabel Bossa";
    get("nextLink").href = "#" + next.id;
    write("nextLink", next.querySelector("h2").textContent + " →");
    active.focus({preventScroll:true});
  } else {
    document.title = "Applied AI Lab · Chabel Bossa";
    if (location.hash === "#work" || location.hash === "#top") get("title").focus({preventScroll:true});
  }
  window.scrollTo(0, 0);
}

const bindings = {
  order: latency, quota: schedule, duration: schedule, floor: quotaCurve,
  metric: gpu, memory: gpu, case: speech, cap: voice, region: spatial
};
for (const [id, update] of Object.entries(bindings)) {
  get(id).addEventListener("input", update);
  get(id).addEventListener("change", update);
}
for (const update of new Set(Object.values(bindings))) update();
window.addEventListener("hashchange", navigate);
window.addEventListener("pageshow", () => {
  for (const update of new Set(Object.values(bindings))) update();
});
navigate();
