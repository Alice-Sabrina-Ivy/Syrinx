// truth.mjs — what the voice did, for meter.mjs: true short pieces and true changes of register out of a truth track, and what a stray piece of the line really was. Pure.
//
// row: { T: Hz per 10 ms (0 none, NaN undecided), K: kind (0 ordinary, 1 slow, 2 slow and irregular, 3 irregular, 4 doubled), closures: [[s, strength], ...] of the vocal folds or null, x: the
// sound at 16 kHz }.
import { median, st } from "./lib.mjs";

export const LEAP = 8; // semitones: from here on a step of the line is a jump (the exam's rule, scripts/live-check/score.mjs)
export const NEAR_MS = 300; // ... if its two points lie no further apart
const LONGEST = 0.045; // s: the longest interval between two closures inside voicing
const voiced = (v) => v > 0, near = (a, b, tol) => Math.abs(Math.log(a / b)) <= Math.log(tol);

/** The truth's own pieces: runs of voiced moments (gaps of up to 30 ms bridged) without a step of LEAP or more -> [{ a, b (10 ms, both in), hz (median), low (share of kinds 1-3) }] */
export function truePieces({ T, K }) {
  const P = []; let p = null, last = -9;
  for (let i = 0; i < T.length; i++) {
    if (!voiced(T[i])) continue;
    // a step may take a few moments: compared with the middle of the piece's last 50 ms
    const far = p && Math.abs(st(T[i], median(p.v.slice(-5)))) >= LEAP;
    if (!p || i - last > 4 || far) P.push(p = { a: i, b: i, v: [] });
    p.b = last = i; p.v.push(T[i]);
  }
  return P.filter((q) => q.v.length >= 3).map((q) => { let low = 0; for (let i = q.a; i <= q.b; i++) low += K[i] >= 1 && K[i] <= 3; return { a: q.a, b: q.b, hz: median(q.v), low: low / (q.b - q.a + 1) }; });
}
/**
 * True short pieces a calm line must not lose: 40 ms to .3 s long, LEAP or more from a neighbour less than .3 s away.
 * -> [{ a, b, hz, step (semitones from the nearer neighbour), what: "creak at the end" | "creak inside" | "leap" }]
 */
export function trueShort(row) {
  const P = truePieces(row), out = [];
  P.forEach((p, k) => {
    const len = p.b - p.a + 1; if (len < 4 || len > 30) return;
    const u = P[k - 1], v = P[k + 1], pu = u && p.a - u.b <= 30 ? st(p.hz, u.hz) : null, pv = v && v.a - p.b <= 30 ? st(p.hz, v.hz) : null, step = [pu, pv].filter((s) => s !== null && Math.abs(s) >= LEAP).sort((a, b) => Math.abs(b) - Math.abs(a))[0];
    if (step === undefined) return;
    out.push({ a: p.a, b: p.b, hz: p.hz, step, what: step < 0 && (p.low >= 0.5 || p.hz < 75) ? (pv === null ? "creak at the end" : "creak inside") : "leap" });
  });
  return out;
}
/** True changes of register: LEAP - 1 or more semitones between the middles of .5 s of voice before and after, both sides steady -> [{ i: first moment of the new voice, from, to, gap (s) }] */
export function trueChanges({ T }, { least = LEAP - 1, side = 50 } = {}) {
  const V = []; for (let i = 0; i < T.length; i++) if (voiced(T[i])) V.push(i);
  const out = [], mid = (k0, k1) => median(V.slice(k0, k1).map((i) => T[i]));
  for (let k = side; k + side <= V.length; k++) {
    if (Math.abs(st(T[V[k]], T[V[k - 1]])) < least - 3 && V[k] - V[k - 1] < 5) continue; // only at a step or after a pause
    if (V[k] - V[k - 1] > 150 || V[k + side - 1] - V[k] > 100 || V[k - 1] - V[k - side] > 100) continue;
    const a = mid(k - side, k), b = mid(k, k + side); if (Math.abs(st(b, a)) < least) continue;
    if (Math.abs(st(T[V[k]], b)) > 4 || Math.abs(st(T[V[k - 1]], a)) > 5) continue; // the step itself is here
    const here = V.slice(k, k + side).filter((i) => Math.abs(st(T[i], b)) < 4).length, before = V.slice(k - side, k).filter((i) => Math.abs(st(T[i], a)) < 4).length;
    if (here < 0.85 * side || before < 0.7 * side) continue;
    if (out.length && V[k] - out.at(-1).i < 60) continue;
    out.push({ i: V[k], from: a, to: b, gap: (V[k] - V[k - 1]) / 100 });
  }
  return out;
}

/** How alike the sound is one period later (1 = the same): 3 periods, at least 25 ms, around s, period of hz, 6 % to either side */
export function alike(x, s, hz) {
  const best = { r: -1 }, n = Math.round(Math.max(0.025, 1.5 / hz) * 16000), c = Math.round(s * 16000);
  for (let L = Math.floor(16000 / hz / 1.06); L <= Math.ceil((16000 / hz) * 1.06); L++) {
    const from = c - ((n + L) >> 1); if (from < 0 || from + n + L >= x.length) continue; let a = 0, b = 0, d = 0;
    for (let i = from; i < from + n; i++) { a += x[i] * x[i]; b += x[i + L] * x[i + L]; d += x[i] * x[i + L]; }
    const r = d / Math.sqrt(a * b + 1e-20); if (r > best.r) best.r = r;
  }
  return best.r;
}

/** One answer for a piece: there (true or doubled) or false when more than half of its values say so, else unsure. Drawn pieces moved to a pitch 4-8 semitones off pass as there in 2 of 10 cases, not in 3 as with the most frequent answer */
function most(all, n) {
  const sum = (K) => K.reduce((q, k) => q + (all[k] ?? 0), 0), top = (K) => K.reduce((a, b) => ((all[b] ?? 0) > (all[a] ?? 0) ? b : a)), there = ["true", "doubled"], wrong = ["half", "double", "multiple", "other", "silent"], open = ["undecided", "unsure"];
  const K = [there, wrong, open].find((k) => sum(k) > n / 2); return K ? { what: top(K), share: sum(K) / n } : { what: "unsure", share: 0 };
}

/**
 * What was there while the line showed this piece? By the closures of the vocal folds; per value of the line, then one answer for all of them.
 * nodes: [[s (moment of the sound), Hz], ...] -> { what, share (of the values that agree), rate (closures per second there, median), all: { ... } }
 *   true     the folds closed at that rate (10 %, slow and uneven creak 20 %, or one of the two intervals nearest)
 *   doubled  they closed twice as often, every second time weaker or later: a doubled voice, and the line shows its strong pulses. Both rates are there
 *   half / double / multiple   they closed twice / half / a third of as often (or three times, 1.5 times ...)
 *   other    they closed at some other rate
 *   silent   no closures: breath, consonant, the room, another voice
 *   unsure   some of its values are there and some are not; or no closures, but the sound repeats at the line's own period (r >= .75): a voice whose folds hardly touch, or closures too weak to see
 */
export function judgePiece(nodes, { closures, x, K }) {
  const all = {}, rates = [], twofold = (s) => { const c = Math.round(100 * s); for (let i = c - 2; i <= c + 2; i++) if (K?.[i] === 4) return true; return false; };
  for (const [s, hz] of nodes) {
    let k = lower(closures, s); const D = []; for (let j = k - 2; j <= k + 1; j++) if (j >= 1 && j < closures.length) { const d = closures[j][0] - closures[j - 1][0]; if (d < LONGEST) D.push([d, closures[j - 1][0] - 0.004 <= s + 0.02 && closures[j][0] + 0.004 >= s - 0.02]); }
    const here = D.filter((d) => d[1]); let what;
    if (!here.length) what = x && alike(x, s, hz) >= 0.75 ? "unsure" : "silent";
    else {
      const rate = D.length / D.reduce((q, d) => q + d[0], 0), uneven = D.length > 1 && Math.max(...D.map((d) => d[0])) > 1.3 * Math.min(...D.map((d) => d[0])), tol = uneven || rate < 71 ? 1.2 : 1.1; rates.push(rate);
      what = near(hz, rate, tol) ? "true" : near(2 * hz, rate, tol) ? (twofold(s) ? "doubled" : "half") : near(hz, 2 * rate, tol) ? "double" : uneven && here.some((d) => near(hz, 1 / d[0], 1.1)) ? "true" : [3, 1 / 3, 1.5, 2 / 3, 4, 1 / 4].some((m) => near(hz, m * rate, 1.08)) ? "multiple" : "other";
    }
    all[what] = (all[what] ?? 0) + 1;
  }
  return { ...most(all, nodes.length), rate: rates.length ? median(rates) : null, all };
}
/** The same without a laryngograph, by the truth track (whichever moment within 20 ms agrees best); undecided = the track says nothing and the sound does not repeat at the line's period */
export function judgeTrack(nodes, { T, K, x }) {
  const all = {}, order = ["true", "doubled", "half", "double", "multiple", "other"];
  for (const [s, hz] of nodes) {
    const c = Math.round(100 * s); let best = 9, open = false;
    for (let i = c - 2; i <= c + 2; i++) {
      if (Number.isNaN(T[i])) open = true; if (!voiced(T[i])) continue;
      const tol = K[i] >= 1 && K[i] <= 3 ? 1.2 : 1.1, w = near(hz, T[i], tol) ? 0 : near(2 * hz, T[i], tol) ? (K[i] === 4 ? 1 : 2) : near(hz, 2 * T[i], tol) ? 3 : [3, 1 / 3, 1.5, 2 / 3, 4, 1 / 4].some((m) => near(hz, m * T[i], 1.08)) ? 4 : 5;
      best = Math.min(best, w);
    }
    const what = best < 9 && !(open && best > 1) ? order[best] : !open && best === 9 && alike(x, s, hz) < 0.75 ? "silent" : alike(x, s, hz) >= 0.75 ? "unsure" : "undecided"; all[what] = (all[what] ?? 0) + 1;
  }
  return { ...most(all, nodes.length), rate: null, all };
}
function lower(C, s) { let a = 0, b = C.length; while (a < b) { const m = (a + b) >> 1; if (C[m][0] < s) a = m + 1; else b = m; } return a; }
