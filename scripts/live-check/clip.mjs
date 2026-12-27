// clip.mjs — a private recording has no truth. What can be told without it, for run.mjs --clip: how much of the loud time has a line, time over 150 Hz,
// steps of an octave, how long line end, number and marker are apart, resonance live and wobble. Written to the private folder only.
import { drawnLine, median, range, runs, st, swings, together, whenHeard } from "./score.mjs";

export function clipNumbers(scene, { data, notes, left }, x, step) {
  const { heard, lostMs } = whenHeard(data, x, scene.rate), shift = 115, line = drawnLine(data.full.pitch, data.colors), L = together(data, line), hop = scene.rate / 100;
  const db = scene.truth.map((_, i) => { let e = 0; for (let k = Math.round(i * hop); k < (i + 1) * hop; k++) e += x[k] * x[k]; return 10 * Math.log10(e / hop + 1); }), top = [...db].sort((a, b) => a - b)[Math.floor(0.95 * db.length)];
  const one = (p) => {
    const I = range(p).filter((i) => i < db.length), loud = I.filter((i) => db[i] > top - 20), v = (i) => { const q = line?.at(heard(i / 100) + shift); return q && !q.grey ? q : null; }, a = heard(p.a), b = heard(p.b), S = L.filter((l) => l.t >= a && l.t < b), U = S.map((l) => l.u).filter((u) => u !== null), N = (line?.nodes ?? []).filter((q) => q[0] >= a + shift && q[0] < b + shift && q[2] >= 0.9);
    let steps = 0; for (let k = 1; k < N.length; k++) if (N[k][0] - N[k - 1][0] <= 300 && Math.abs(st(N[k][1], N[k - 1][1])) >= 8) steps++;
    const hz = I.map(v).filter(Boolean).map((q) => q.hz), m = U.reduce((s, u) => s + u, 0) / U.length, both = runs(S, (l) => { const w = [l.end, l.number, l.marker].filter((z) => z !== null); return w.length > 1 && st(Math.max(...w), Math.min(...w)) > 1; });
    return { part: p.name, from: p.a, to: p.b, loudS: loud.length / 100, drawnOfLoud: loud.filter(v).length / Math.max(1, loud.length), medianHz: median(hz), over150S: hz.filter((h) => h > 150).length / 100, under60S: hz.filter((h) => h < 60).length / 100, stepsOver8Semitones: steps, apartS: both.s,
      resonanceLive: U.length / Math.max(1, S.length), resonance: median(U), resonanceWobblePercent: U.length > 20 ? step * Math.sqrt(U.reduce((s, u) => s + (u - m) ** 2, 0) / U.length) : null, resonanceSwings: swings(U) };
  };
  return { lostMs, errors: [...data.errors, ...notes], left, parts: [{ name: "all", a: 0, b: scene.seconds }, ...scene.parts].map(one) };
}
