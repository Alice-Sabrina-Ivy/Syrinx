// takeSums.js against the sums written out, its edges, its memory. Run: node scripts/training/take-reading/take-sums-test.js
import { createTakeSums, TAKE_SUMS } from "../../../src/resonance-net/takeSums.js";
import { STEP_S } from "../../../src/resonance-net/readout.js";

let failed = 0; const check = (name, ok) => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}`); if (!ok) failed++; };
const K = { gain: 0.95, c: [18.5, 0.78, 1.2], ranges: [[-0.6, 0.6], [-12, 12], [-11, -2]] }, near = (a, b, d = 1e-9) => Math.abs(a - b) <= d;
let s = 7; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, N = 1000, steps = Array.from({ length: N }, () => [rnd() * 1.6 - 0.8, rnd() * 26 - 13, rnd() * 12 - 12]);
const feed = (keep) => { const q = createTakeSums(K, keep); steps.forEach((y, k) => q.step((k + 1) * STEP_S, y)); return q; };
const byHand = (from, to) => { let W = 0, A = 0, B = 0, n = 0; steps.forEach(([v, la, lb], k) => { const t = (k + 1) * STEP_S; if (t <= from + 1e-9 || t > to + 0.06 + 1e-9) return; const w = Math.exp(Math.min(12, Math.max(-12, la))); W += w; A += w * 0.95 * Math.min(0.6, Math.max(-0.6, v)); B += w * Math.exp(Math.min(-2, Math.max(-11, lb))); n++; }); return { value: A / W, error: Math.sqrt(18.5 / W + (0.78 * B) / W), told: W, seconds: n * STEP_S }; };
const q = feed();
for (const [a, b] of [[2, 5.5], [0, 1], [10.01, 13.33], [19, 25]]) { const x = q.between(a, b), y = byHand(a, b); check(`${a} to ${b} s: value, error, information and seconds as written out`, ["value", "error", "told", "seconds"].every((k) => near(x[k], y[k], 1e-9 * Math.max(1, Math.abs(y[k]))))); }
check("a stretch before the first or after the last moment: null", q.between(-5, -1) === null && q.between(30, 33) === null);
check("one take after another gives the same as asked alone", near(q.between(2, 5.5).value, feed().between(2, 5.5).value));
const short = feed({ keepS: 5, lagS: 0.06 }); check("only the last 5 s kept: an older take is gone, a recent one exact", short.between(2, 5) === null && near(short.between(16, 19).value, byHand(16, 19).value));
q.clear(); check("cleared: nothing", q.between(2, 5) === null); q.step(1, [0.2, 3, -5]); check("and it starts again", near(q.between(0.5, 1).value, 0.19));
check("a moment with little information hardly moves the value", (() => { const z = createTakeSums(K); z.step(0.02, [0.1, 5, -5]); z.step(0.04, [-0.5, -5, -5]); return near(z.between(0, 0.04).value, 0.095, 1e-4); })());
check("frozen settings", Object.isFrozen(TAKE_SUMS));
console.log(failed ? `${failed} FAILED` : "all passed"); process.exit(failed ? 1 : 0);
