"use strict";

// Timed requests from VoiceBench Local v0.1.0. Rows preserve clip and pass order.
// Values are microseconds rounded before display, with no audio or text.
const lab = (() => {
  const times = {
    forward: {
      "CPU · 1 thread": [1424402, 1548735, 1416340, 1401761, 1439717, 1269717, 1622108, 1573844, 1524201, 1593438, 1383409, 1745657, 1572440, 1349996, 1419807, 1407676, 1632769, 1358206, 1478428, 1552552],
      "CPU · 4 threads": [1163486, 1508119, 1227388, 1195102, 1362716, 1652237, 1583638, 1206876, 1105123, 1099180, 968409, 1144205, 1032968, 973208, 1080818, 965771, 1254565, 1030836, 1268662, 1181321],
      "Apple MPS": [2144622, 2690471, 2308880, 1840761, 2526159, 2001754, 3805043, 1477033, 2151772, 2663359, 1264766, 2000065, 2504246, 1296377, 1553852, 1482888, 2246460, 1507331, 2552975, 1943740],
      "CTranslate2": [1129529, 1210470, 1086416, 1045447, 1138031, 973421, 1207415, 1024931, 1219084, 1174280, 1059702, 1304823, 1109045, 1085766, 1183792, 1053260, 1375940, 1036617, 1208727, 1202986],
    },
    reverse: {
      "CPU · 1 thread": [1328302, 1483562, 1426264, 1300387, 1425287, 1307409, 1572532, 1374270, 1629125, 2031972, 1807304, 2080687, 1774526, 1793322, 1796360, 1662085, 2115358, 1747994, 2004470, 1968762],
      "CPU · 4 threads": [934634, 1109237, 919304, 922016, 1000581, 853389, 1040726, 872271, 998728, 1028088, 905717, 1034549, 958698, 887005, 954372, 821073, 1041954, 874810, 1047197, 1146051],
      "Apple MPS": [1593267, 2119944, 1433909, 1524956, 1602096, 926915, 1890589, 1842168, 1724540, 1664566, 1751755, 1919787, 1414825, 1472767, 1716182, 1125981, 1985417, 1864558, 1921755, 2343254],
      "CTranslate2": [1070550, 1215765, 1156890, 1108614, 1154563, 1093802, 1429921, 1177522, 1245232, 1283773, 1086052, 1265790, 1120804, 1058992, 1094463, 960878, 1272402, 1082145, 1179853, 1225259],
    },
  };

  function benchmark(order) {
    return Object.entries(times[order]).map(([name, samples]) => {
      const sorted = [...samples].sort((a, b) => a - b);
      return {name, p90: sorted[17] / 1e6, median: (sorted[9] + sorted[10]) / 2e6};
    }).sort((a, b) => a.p90 - b.p90);
  }

  // Offline optima recorded on balanced_high-0. First column is a required
  // number of timely requests per language out of 200. No interpolation.
  const frontier = [
    [0, 918], [150, 918], [160, 918], [165, 918], [166, 918], [167, 918],
    [168, 917], [169, 917], [170, 916], [172, 914], [174, 912], [175, 911],
    [176, 910], [177, 909], [178, 908], [179, 906], [180, 902], [181, null]
  ];

  // The toy instance has releases and deadlines in the same order. Swapping
  // an inverted pair leaves a feasible ordered schedule. Enumerate all 64
  // subsets, processing each in release order as early as possible.
  function solve(quota, duration) {
    const jobs = [
      ["A1", 0, 3], ["B2", 0, duration], ["A3", 2, 2],
      ["A4", 2, 3], ["B5", 3, 6], ["A6", 5, 3]
    ];
    let best = null;
    for (let mask = 0; mask < 64; mask++) {
      let end = 0, feasible = true;
      const plan = [];
      const counts = {A: 0, B: 0};
      for (const [i, [name, release, cost]] of jobs.entries()) {
        if (!(mask & (1 << i))) continue;
        const start = Math.max(end, release);
        end = start + cost;
        if (end > release + 6) { feasible = false; break; }
        counts[name[0]]++;
        plan.push({name, start, end});
      }
      if (!feasible) continue;
      if (counts.A * 100 < 4 * quota || counts.B * 100 < 2 * quota) continue;
      if (best === null || plan.length > best.length) best = plan;
    }
    return best;
  }

  // Published study, rounded entries. Decimal megabytes. Columns are
  // active, resident, top-1 count vs FP32, perplexity, median rates A and B.
  const formats = [
    ["FP32", 497.76, 497.76, 1110, 20.3514, 60.05, 38.76],
    ["FP16", 250.70, 744.82, 1108, 20.3553, 62.76, 48.57],
    ["INT8", 127.70, 621.82, 950, 20.7222, 139.26, 48.25],
    ["INT8 mixed", 166.09, 660.22, 1088, 20.3267, 126.90, 52.30],
    ["INT4 mixed", 128.60, 622.73, 916, 21.3996, 131.92, 53.41],
    ["INT4", 73.12, 567.25, 429, 293.6751, 152.41, 55.59]
  ];
  function memory(budget, resident) {
    return formats.map(([name, activeMB, residentMB, matches, ppl, a, b]) => {
      const mb = resident ? residentMB : activeMB;
      const agreement = matches / 1110 * 100;
      const quality = agreement >= 95 && ppl <= 21;
      return {name, mb, agreement, ppl, quality, fits: mb <= budget && quality, speed: Math.min(a,b)};
    });
  }

  // Synthetic demonstration only. Limit the rule to a single fixed name
  // and literal numeric sequences. No input is sent to a remote model.
  const reference = "Nori paid 15,000 FCFA.";
  const speechCases = [
    "Noli paid 50,000 FCFA.", "Nori paid 15,000 FCFA.",
    "Nori never paid 15,000 FCFA.", "Nori paid fifteen thousand FCFA."
  ];
  function flags(text) {
    const words = text.normalize("NFC").toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];
    const nums = text.match(/[+\-−]?[0-9]+(?:[.,:/][0-9]+)*%?/g) || [];
    return {name: words.filter(x => x === "nori").length !== 1,
      amount: nums.length !== 1 || nums[0] !== "15,000"};
  }

  // Browser wall time in seconds from WAV upload to answer. Two matched clips.
  const offline = {32: [3.04, 2.79], 64: [4.75, 4.44]};

  // Word edit counts, sites 0 through 7. Calibration has 160 reference
  // words and evaluation has 166. Average all tied choices before regions.
  const sites = {
    A: [[72, 73, 72, 74, 69, 70, 68, 74], [61, 68, 69, 74, 73, 71, 75, 67]],
    B: [[76, 77, 70, 78, 73, 69, 71, 66], [64, 74, 72, 67, 68, 65, 65, 61]],
    C: [[77, 72, 74, 69, 77, 73, 75, 69], [70, 67, 68, 65, 67, 65, 71, 74]]
  };
  function region(id) {
    const [cal, test] = sites[id];
    const chosen = cal.map((_, i) => i).filter(i => cal[i] === Math.min(...cal));
    const mean = xs => xs.reduce((a, x) => a + x, 0) / xs.length;
    const selected = mean(chosen.map(i => test[i])) * 100 / 166;
    const uniform = mean(test) * 100 / 166;
    return {cal, test, chosen, selected, uniform, gain: uniform - selected};
  }
  return {benchmark, frontier, solve, memory, speechCases, reference, flags, offline, region};
})();

if (typeof module !== "undefined") module.exports = lab;
