// report.mjs — stage 4 of D1 (measurements/resonance-post-200ms-prereg-2026-12-14.md):
// the pre-registered outcomes and bars from cadence/replay.mjs's rows.
//
//   node scripts/heard-as/pitch-only/cadence/report.mjs --rows=<rows.jsonl> [--out=<summary.json>]
//
// Definitions (the warning note's §8.6 / Appendix I §4; measurements/heard-as-
// pitch-only-warning-2026-10-07.md), per arm ("225" = legacy post schedule,
// "200" = the new clock), on the regular 2 s panel updates ("T"; the
// switch-on, model-ready and 250 ms check updates drive the module but are
// not scored); eligible = the update's pitchOnlyEligible with S0's P0:
//   failure set (per phase, from the on0 panel of that phase; the panel does
//     not read resonance, so it is the same in both arms — checked): hcsL-PO
//     sessions whose shown estimate (median two-way share s over the shown T
//     updates at t >= t_shift + 10 s, >= 3 of them) differs from the listener
//     two-way share by >= 20 points (Hillenbrand & Clark 2009 sentences: MPO
//     65.7 for men raised, WPO 19.1 for women lowered); base sex = the
//     reader's sex.
//   hit within 10 s (15 s): on at >= 1 T update in (t_shift, t_shift + 10 s]
//     ((t_shift, t_shift + 15 s]) and off at the last eligible T update at or
//     before t_shift (none: counted as off; how often that happens is
//     reported). Rate per base sex = the mean over phases of the phase's rate
//     (a phase with an empty failure set contributes nothing).
//   natural false alarms (natL): per reader, the share of eligible T updates
//     with the warning on, averaged over the phases with eligible updates;
//     per sex reader-balanced = the mean over readers; update-weighted = all
//     the sex's warned eligible T updates / all its eligible T updates (every
//     reader and phase pooled); per-reader maximum = the largest reader.
//   identity: the share of T updates eligible in either arm (and, reported
//     too, in both arms; and every update of any kind) whose on / off is the
//     same in both arms.
// Bars (delta = 200 - 225): |delta hits within 10 s| <= 0.03 per base sex;
// |delta natural FA| <= 0.3 points per sex, both weightings; |delta per-reader
// maximum| <= 5 points per sex. late60 (reported, no bar): the same hits (its
// failure set = the on0 panel of phase 0's) and natural false alarms.
import { readFileSync, writeFileSync } from "node:fs";

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const ROWS = arg("rows", ""), OUT = arg("out", "");
if (!ROWS) { console.error("--rows=<rows.jsonl> is required"); process.exit(2); }
const S = readFileSync(ROWS, "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
const ARMS = ["225", "200"];
const COL = { 225: [4, 5], 200: [6, 7] }; // [on, elig] in a row
const LISTENER = { m: 0.657, f: 0.191 };  // H&C MPO / WPO two-way share "man"
const FAIL_PTS = 0.20, EPS = 1e-12;
const median = (v) => { const a = [...v].sort((x, y) => x - y), h = a.length >> 1; return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2; };
const mean = (v) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : null);
const T = (rows) => rows.filter((r) => r[0] === "T");

function failure(rows, tShiftS) {
  const vis = T(rows).filter((r) => r[1] / 1000 >= tShiftS + 10 && r[2]);
  if (vis.length < 3) return { inSet: false, n: vis.length, est: null };
  const est = median(vis.map((r) => r[3]));
  return { est, n: vis.length };
}
function hit(rows, tShiftS, arm, withinS) {
  const [on, el] = COL[arm];
  const tr = T(rows);
  const pre = tr.filter((r) => r[1] / 1000 <= tShiftS && r[el]);
  const lastPre = pre.length ? pre[pre.length - 1] : null;
  const offBefore = !lastPre || !lastPre[on];
  const after = tr.filter((r) => r[1] / 1000 > tShiftS && r[1] / 1000 <= tShiftS + withinS + EPS && r[on]);
  const first = tr.find((r) => r[1] / 1000 > tShiftS && r[on]);
  return { hit: offBefore && after.length > 0, offBefore, noPreElig: !lastPre, firstS: first ? first[1] / 1000 - tShiftS : null };
}

function hitsFor(cond, phases, failPhaseOf) {
  // -> per arm, per sex: { rate10, rate15, perPhase: [...], nFail, firstMedianS }
  const out = {};
  for (const arm of ARMS) {
    out[arm] = {};
    for (const sex of ["m", "f"]) {
      const r10 = [], r15 = [], perPhase = [], firsts = [];
      let noPre = 0;
      for (const ph of phases) {
        const sess = S.filter((s) => s.set === "hcsL" && s.sex === sex);
        const fs = sess.filter((s) => {
          const f = failure(s.conds.on0[failPhaseOf(ph)], s.tShiftS);
          return f.est !== null && Math.abs(f.est - LISTENER[sex]) >= FAIL_PTS - EPS;
        });
        if (!fs.length) { perPhase.push({ ph, nFail: 0 }); continue; }
        let h10 = 0, h15 = 0;
        for (const s of fs) {
          const rows = s.conds[cond][ph];
          const a = hit(rows, s.tShiftS, arm, 10), b = hit(rows, s.tShiftS, arm, 15);
          h10 += a.hit; h15 += b.hit; if (a.noPreElig) noPre++;
          if (a.firstS !== null) firsts.push(a.firstS);
        }
        r10.push(h10 / fs.length); r15.push(h15 / fs.length);
        perPhase.push({ ph, nFail: fs.length, hits10: h10, hits15: h15, failKeys: fs.map((s) => s.key) });
      }
      out[arm][sex] = { rate10: mean(r10), rate15: mean(r15), perPhase, noPreEligible: noPre, firstWarningMedianS: firsts.length ? median(firsts) : null };
    }
  }
  return out;
}

function faFor(cond, phases) {
  const out = {};
  for (const arm of ARMS) {
    const [on, el] = COL[arm];
    out[arm] = {};
    for (const sex of ["m", "f"]) {
      const readers = [];
      let sumOn = 0, sumE = 0;
      for (const s of S.filter((x) => x.set === "natL" && x.sex === sex)) {
        const shares = [];
        for (const ph of phases) {
          const e = T(s.conds[cond][ph]).filter((r) => r[el]);
          const o = e.filter((r) => r[on]).length;
          sumOn += o; sumE += e.length;
          if (e.length) shares.push(o / e.length);
        }
        if (shares.length) readers.push({ key: s.key, fa: mean(shares) });
      }
      const max = readers.reduce((m, r) => (r.fa > m.fa ? r : m), { fa: -1 });
      out[arm][sex] = {
        readerBalanced: mean(readers.map((r) => r.fa)), updateWeighted: sumE ? sumOn / sumE : null,
        perReaderMax: max.fa, perReaderMaxKey: max.key ?? null, readers: readers.length, eligibleUpdates: sumE, warnedUpdates: sumOn,
        readersWithAnyFA: readers.filter((r) => r.fa > 0).length,
      };
    }
  }
  return out;
}

function identity(cond, phases) {
  const acc = {};
  const add = (k, same) => { acc[k] ??= { n: 0, same: 0 }; acc[k].n++; acc[k].same += same ? 1 : 0; };
  for (const s of S) for (const ph of phases) {
    const rows = s.conds[cond]?.[ph];
    if (!rows) continue;
    for (const r of rows) {
      const same = r[4] === r[6];
      add("allUpdatesAnyKind", same);
      if (r[0] !== "T") continue;
      if (r[5] || r[7]) { add("eligibleEither", same); add(`eligibleEither_${s.set}_${s.sex}`, same); }
      if (r[5] && r[7]) add("eligibleBoth", same);
      if (r[5] !== r[7]) add("eligibilityDiffers", false);
    }
  }
  return Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, { ...v, share: v.n ? v.same / v.n : null }]));
}

// The panel does not read resonance: shown / share identical in both arms by construction (one row holds both);
// the failure set is computed once from the on0 rows. Sanity counts:
function sanity() {
  const shownT = (cond) => { let n = 0, s = 0; for (const x of S) for (const rows of Object.values(x.conds[cond] ?? {})) for (const r of T(rows)) { n++; s += r[2]; } return { tUpdates: n, shown: s, share: n ? s / n : null }; };
  const warnSessions = (set, arm, when) => {
    const [on] = COL[arm];
    return S.filter((x) => x.set === set).filter((x) => Object.values(x.conds.on0).some((rows) => T(rows).some((r) => r[on] && when(x, r)))).length;
  };
  const out = { on0: shownT("on0"), late60: shownT("late60") };
  for (const arm of ARMS) {
    out[`hcsL sessions warned after t_shift (any on0 phase), arm ${arm}`] = warnSessions("hcsL", arm, (x, r) => r[1] / 1000 > x.tShiftS);
    out[`hcsL sessions warned at or before t_shift (any on0 phase), arm ${arm}`] = warnSessions("hcsL", arm, (x, r) => r[1] / 1000 <= x.tShiftS);
    out[`natL sessions warned (any on0 phase), arm ${arm}`] = warnSessions("natL", arm, () => true);
  }
  return out;
}

const ON0 = ["0", "500", "1000", "1500"];
const R = {
  sessions: { natL: S.filter((s) => s.set === "natL").length, hcsL: S.filter((s) => s.set === "hcsL").length },
  on0: { hits: hitsFor("on0", ON0, (ph) => ph), fa: faFor("on0", ON0), identity: identity("on0", ON0) },
  sanity: sanity(),
};
if (S.every((s) => s.conds.late60)) R.late60 = { hits: hitsFor("late60", ["0"], () => "0"), fa: faFor("late60", ["0"]), identity: identity("late60", ["0"]) };

const d = (a, b) => (a == null || b == null ? null : b - a);
const bars = [];
for (const sex of ["m", "f"]) {
  const h = R.on0.hits, f = R.on0.fa;
  bars.push({ name: `hits within 10 s, ${sex === "m" ? "male" : "female"} base`, v225: h["225"][sex].rate10, v200: h["200"][sex].rate10, delta: d(h["225"][sex].rate10, h["200"][sex].rate10), limit: 0.03, unit: "rate" });
  for (const [w, k] of [["reader-balanced", "readerBalanced"], ["update-weighted", "updateWeighted"]]) {
    bars.push({ name: `natural FA ${w}, ${sex === "m" ? "men" : "women"}`, v225: 100 * f["225"][sex][k], v200: 100 * f["200"][sex][k], delta: 100 * d(f["225"][sex][k], f["200"][sex][k]), limit: 0.3, unit: "points" });
  }
  bars.push({ name: `per-reader maximum FA, ${sex === "m" ? "men" : "women"}`, v225: 100 * f["225"][sex].perReaderMax, v200: 100 * f["200"][sex].perReaderMax, delta: 100 * d(f["225"][sex].perReaderMax, f["200"][sex].perReaderMax), limit: 5, unit: "points" });
}
for (const b of bars) b.pass = b.delta !== null && Math.abs(b.delta) <= b.limit + 1e-12;
R.bars = bars;
R.allBarsPass = bars.every((b) => b.pass);

const f4 = (x) => (x == null ? "n/a" : x.toFixed(4));
console.log(`sessions: natL ${R.sessions.natL}, hcsL ${R.sessions.hcsL}`);
console.log("\nBars (delta = 200 ms - 225 ms):");
for (const b of bars) console.log(`  ${b.pass ? "PASS" : "FAIL"}  ${b.name}: 225 ${f4(b.v225)}  200 ${f4(b.v200)}  delta ${f4(b.delta)} (|delta| <= ${b.limit} ${b.unit})`);
for (const cond of ["on0", "late60"]) {
  if (!R[cond]) continue;
  console.log(`\n${cond}:`);
  for (const sex of ["m", "f"]) for (const arm of ARMS) {
    const h = R[cond].hits[arm][sex], f = R[cond].fa[arm][sex];
    console.log(`  ${sex} arm ${arm}: hits10 ${f4(h.rate10)} hits15 ${f4(h.rate15)} failure set per phase ${h.perPhase.map((p) => p.nFail).join("/")}, first warning median ${f4(h.firstWarningMedianS)} s; ` +
      `FA reader-balanced ${f4(100 * f.readerBalanced)} % update-weighted ${f4(100 * f.updateWeighted)} % (${f.warnedUpdates}/${f.eligibleUpdates}), max ${f4(100 * f.perReaderMax)} % (${f.perReaderMaxKey}), readers with any FA ${f.readersWithAnyFA}/${f.readers}`);
  }
  for (const [k, v] of Object.entries(R[cond].identity)) console.log(`  identity ${k}: ${v.same}/${v.n} = ${f4(v.share)}`);
}
console.log("\nsanity:", JSON.stringify(R.sanity, null, 1));
console.log(`\nall bars pass: ${R.allBarsPass}`);
if (OUT) writeFileSync(OUT, JSON.stringify(R, null, 1));
