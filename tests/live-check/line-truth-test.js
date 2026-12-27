// line-truth-test.js — the meter of the pitch line (scripts/line-truth/): made-up voices whose folds close at known moments, and lines that show them right, halved, over a breath, or
// without their creak. Every line must get the counts it has earned.
//
//   node tests/live-check/line-truth-test.js
import { lineOf, strokes, STYLES } from "../../scripts/line-truth/lib.mjs";
import { FIGURES, interval, LATE, score } from "../../scripts/line-truth/meter.mjs";
import { judgePiece, judgeTrack, trueChanges, truePieces, trueShort } from "../../scripts/line-truth/truth.mjs";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name}${detail === "" ? "" : `  (${detail})`}`); }
}

// ---- a voice: [[from s, to s, Hz, kind], ...]; its folds close at that rate, its sound is one pulse per closure
function voice(parts, seconds) {
  const F = Math.round(100 * seconds), T = new Float32Array(F), K = new Float32Array(F), closures = [], x = new Float32Array(16000 * seconds);
  for (const [a, b, hz, kind = 0] of parts) { for (let i = Math.round(100 * a); i < Math.round(100 * b); i++) { T[i] = hz; K[i] = kind; } for (let s = a; s < b; s += 1 / hz) closures.push([s, 1]); }
  for (const [s] of closures) for (let i = 0; i < 40; i++) x[Math.round(s * 16000) + i] += Math.exp(-i / 8) * Math.cos(i / 2);
  return { id: "made", sex: "F", speaker: "made", group: "made", T, K, closures, x };
}
/** a page's points, two for every 25 ms, that show hz(s) LATE.new ms after second s; looks with the same value */
function session(hz, seconds) {
  const points = [], looks = []; for (let t = 0; t < 1000 * seconds + 200; t += 12.5) { const v = hz((t - LATE.new) / 1000) ?? 0; points.push([t, v, v ? 1 : 0, t + 10]); }
  for (let t = 0; t < 1000 * seconds; t += 200) { const v = hz((t - LATE.new) / 1000) ?? 0; looks.push([t, v, 0.1, v ? 1 : 0]); }
  return { points, looks };
}
const inside = (parts) => (s) => parts.find((p) => s >= p[0] && s < p[1])?.[2] ?? null, count = (row, hz, n = 6) => score(row, session(hz, n), "new");

{ // ---- a steady voice
  const P = [[1, 5, 200]], v = voice(P, 6), good = count(v, inside(P)), z = good.sums;
  check("a line on the voice: all of it right, no jump, nothing drawn beside the voice", z.right === z.n && z.n > 380 && z.jumps === 0 && z.silentDrawn === 0, JSON.stringify(z));
  check("the number and nothing else is judged where there is a number", z.numberN > 50 && z.numberRight === z.numberN);
  const half = count(v, (s) => (s >= 3 && s < 3.1 ? 100 : inside(P)(s)));
  check("a tenth of a second an octave low: one stray piece, half, two false jumps, one drop and back", half.strays.length === 1 && half.strays[0].what === "half" && half.sums.falseJumps === 2 && half.sums.drops === 1 && half.strays[0].place === "inside", JSON.stringify([half.strays, half.sums.falseJumps, half.sums.drops]));
  check("its length and what lies beside it", Math.abs(half.strays[0].ms - 100) <= 13 && half.strays[0].beside === 200 && half.strays[0].hz === 100, JSON.stringify(half.strays[0]));
  const breath = count(v, (s) => (s >= 5.1 && s < 5.2 ? 90 : inside(P)(s)));
  check("a piece in the breath after the word: nobody's voice", breath.strays[0]?.what === "silent" && breath.strays[0].place === "outside the voice" && breath.sums.falseJumps === 1, JSON.stringify(breath.strays));
  const wide = count(v, (s) => (s >= 5.5 && s < 5.8 ? 90 : inside(P)(s)));
  check("the same half a second later is no jump, but drawn where nobody speaks", wide.sums.jumps === 0 && wide.sums.silentDrawn > 20, JSON.stringify([wide.sums.jumps, wide.sums.silentDrawn]));
  check("somebody else's grey line counts neither way", score(v, { ...session(inside(P), 6), points: session(inside(P), 6).points.map((p) => (p[0] > 5300 ? [p[0], 90, 3, p[3]] : p)) }, "new").sums.silentDrawn === 0);
}
{ // ---- creak at the end of a phrase
  const P = [[1, 3, 200], [3, 3.2, 60, 1]], v = voice(P, 6), drawn = count(v, inside(P)), left = count(v, (s) => (s < 3 ? inside(P)(s) : null)), high = count(v, (s) => (s >= 1 && s < 3.2 ? 200 : null));
  check("single pulses at the end: a true short piece", trueShort(v).length === 1 && trueShort(v)[0].what === "creak at the end", JSON.stringify(trueShort(v)));
  check("the line that goes down with them makes a true jump and keeps the piece", drawn.sums.trueJumps === 1 && drawn.sums.falseJumps === 0 && drawn.sums.endsKept === 1, JSON.stringify(drawn.sums));
  check("the line that stops before them, or stays up, does not", left.sums.ends === 1 && left.sums.endsKept === 0 && high.sums.endsKept === 0);
}
{ // ---- changes of register, leaps, a doubled voice
  const P = [[1, 2.5, 110], [2.6, 4.5, 220]], v = voice(P, 6), z = count(v, inside(P)), late = count(v, (s) => inside(P)(s - 0.1 > 2.6 || s < 2.6 ? s : 9));
  check("a true change of register is a true jump, with its moment", trueChanges(v).length === 1 && Math.abs(trueChanges(v)[0].i - 260) <= 1 && z.sums.trueJumps === 1 && z.sums.falseJumps === 0, JSON.stringify([trueChanges(v), z.sums.jumps]));
  check("and the time until the line is there", Math.abs(z.delays[0].after - 0.09) < 0.03 && late.delays[0].after - z.delays[0].after > 0.08, JSON.stringify([z.delays, late.delays]));
  const Y = [[1, 2, 200], [2, 2.2, 340], [2.2, 3, 200]], y = voice(Y, 6);
  check("a short leap up and back is kept or lost as a leap", trueShort(y)[0]?.what === "leap" && count(y, inside(Y)).sums.leapsKept === 1 && count(y, (s) => (inside(Y)(s) ? 200 : null)).sums.leapsKept === 0, JSON.stringify(trueShort(y)));
  const D = [[1, 2, 200], [2, 3, 200, 4], [3, 4, 200]], d = voice(D, 6), low = count(d, (s) => (s >= 2 && s < 3 ? 100 : inside(D)(s)));
  check("the strong pulses of a doubled voice are neither false nor a true leap", low.sums.doubledJumps === 2 && low.sums.falseJumps === 0 && low.sums.trueJumps === 0, JSON.stringify(low.sums));
}
{ // ---- without a laryngograph
  const T = new Float32Array(300).fill(200), K = new Float32Array(300); T.fill(NaN, 150, 200); T.fill(0, 200); const x = new Float32Array(48000), one = (s, hz) => judgeTrack([[s, hz]], { T, K, x }).what;
  check("by the track alone: true, half, double, silent, undecided", [one(1, 205), one(1, 100), one(1, 400), one(2.5, 100), one(1.75, 100)].join() === "true,half,double,silent,undecided", [one(1, 205), one(1, 100), one(1, 400), one(2.5, 100), one(1.75, 100)].join());
  check("no closures and a sound that does not repeat: silent", judgePiece([[1, 200]], { closures: [], x }).what === "silent");
  check("a gap of three moments does not cut a true piece, a leap does", truePieces({ T: Float32Array.from([...Array(20).fill(200), 0, 0, 0, ...Array(20).fill(205), ...Array(20).fill(400)]), K: new Float32Array(80) }).length === 2);
}
{ // ---- the interval of a difference: people as unlike as can be, the same half jump a minute less for everybody
  const sum = (jumps) => ({ ...count(voice([[1, 2, 200]], 3), inside([[1, 2, 200]]), 3).sums, n: 6000, falseJumps: jumps }), A = new Map([1, 9, 30, 4, 60].map((j, i) => [i, sum(j)])), B = new Map([1, 9, 30, 4, 60].map((j, i) => [i, sum(j - 0.5)])), f = FIGURES["false jumps a minute"], d = interval(B, f, A), w = interval(A, f);
  check("drawn for the same people the difference is sure, though the figure is not", Math.abs(d[0] + 0.5) < 1e-6 && Math.abs(d[1] + 0.5) < 1e-6 && w[1] - w[0] > 10, JSON.stringify([d, w]));
}
{ // ---- how the two versions join their points
  const pts = [[0, 200, 1], [25, 200, 1], [50, 200, 2], [75, 200, 2], [100, 200, 1], [125, 200, 1]];
  check("the live version draws a held value as a reading, this one bridges it at half strength", strokes(pts, STYLES.live).length === 1 && strokes(pts, STYLES.new).some((s) => s.a === 0.5), JSON.stringify(strokes(pts, STYLES.new).map((s) => s.a)));
  check("a value under the live chart is not on it", lineOf([[0, 60, 1], [25, 60, 1]], STYLES.live).at(10) === null && lineOf([[0, 60, 1], [25, 60, 1]], STYLES.new).at(10)?.hz.toFixed(0) === "60");
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
