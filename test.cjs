"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const lab = require("./core.js");

test("Nearest-rank latency matches the published per-process table", () => {
  const times = order => lab.benchmark(order).map(r => [r.name, r.p90.toFixed(3)]);
  assert.deepEqual(times("forward"), [
    ["CTranslate2","1.219"], ["CPU · 4 threads","1.508"],
    ["CPU · 1 thread","1.622"], ["Apple MPS","2.663"]
  ]);
  assert.deepEqual(times("reverse"), [
    ["CPU · 4 threads","1.047"], ["CTranslate2","1.272"],
    ["Apple MPS","1.985"], ["CPU · 1 thread","2.032"]
  ]);
});

// Independent brute force. This version tries every job order, including
// the ones that deliberately idle before starting a later arrival.
function exhaustive(q, duration) {
  const jobs = [
    ["A1",0,3,6], ["B2",0,duration,6], ["A3",2,2,8],
    ["A4",2,3,8], ["B5",3,6,9], ["A6",5,3,11]
  ];
  const winners = new Set();
  let max = -1;
  function visit(rest, clock, selected, a, b) {
    if (a >= Math.ceil(q * 4 / 100) && b >= Math.ceil(q * 2 / 100)) {
      if (selected.length > max) {
        max = selected.length;
        winners.clear();
      }
      if (selected.length === max) winners.add(JSON.stringify(selected));
    }
    for (const item of rest) {
      const [name, release, cost, due] = item;
      const start = Math.max(release,clock);
      const end = start + cost;
      if (end <= due) {
        visit(rest.filter(x=>x!==item), end, [...selected, {name,start,end}],
          a + Number(name.startsWith("A")), b + Number(name.startsWith("B")));
      }
    }
  }
  visit(jobs, 0, [], 0, 0);
  return winners;
}

test("Every scheduling option returns an actual optimum or detects infeasibility", () => {
  for (const q of [0,50,75]) for (const d of [3,4]) {
    const plans = exhaustive(q,d);
    const found = lab.solve(q,d);
    if (!plans.size) assert.equal(found,null);
    else assert.ok(plans.has(JSON.stringify(found)));
  }
});

test("Service floor is monotone and 181 per language exceeds the looser upper bound", () => {
  assert.equal(lab.frontier.length,18);
  assert.deepEqual(lab.frontier.slice(5,7),[[167,918],[168,917]]);
  assert.deepEqual(lab.frontier.slice(-2),[[180,902],[181,null]]);
  for (let i=1;i<lab.frontier.length;i++) {
    const [n, total] = lab.frontier[i];
    assert.ok(n > lab.frontier[i-1][0]);
    if (total === null) assert.ok(5*n > lab.frontier[i-1][1]);
    else assert.ok(5*n <= total && total <= lab.frontier[i-1][1]);
  }
});

test("Keep the quality threshold when changing the memory definition", () => {
  const names = (mb,all) => lab.memory(mb,all).filter(x=>x.fits).map(x=>x.name);
  assert.deepEqual(names(180,false),["INT8 mixed"]);
  assert.deepEqual(names(180,true),[]);
  assert.deepEqual(names(500,true),["FP32"]);
  assert.deepEqual(names(660,true),["FP32"]);
  assert.deepEqual(names(665,true),["FP32","INT8 mixed"]);
  assert.deepEqual(names(800,true),["FP32","FP16","INT8 mixed"]);
});

test("SpeechGuard both misses negation and flags equivalent amounts written in words", () => {
  assert.deepEqual(lab.speechCases.map(lab.flags),[
    {name:true,amount:true},{name:false,amount:false},
    {name:false,amount:false},{name:false,amount:true}
  ]);
  assert.equal(lab.flags("NORIT paid 15,000 FCFA").name,true);
  assert.equal(lab.flags("Nori Nori paid 15,000 FCFA").name,true);
});

test("Paired browser latency deltas are by recording", () => {
  const extra = lab.offline[64].map((s,i) => (s-lab.offline[32][i]).toFixed(2));
  assert.deepEqual(extra,["1.71","1.65"]);
});

test("Selection uses calibration counts, averages C ties, and preserves the gain sign", () => {
  const rows = ["A","B","C"].map(lab.region);
  assert.deepEqual(rows.map(r=>r.chosen),[[6],[7],[3,7]]);
  assert.deepEqual(rows.map(r=>r.gain.toFixed(2)),["-3.16","3.61","-0.68"]);
  assert.equal((rows.reduce((a,r)=>a+r.gain,0)/3).toFixed(4),"-0.0753");
});
