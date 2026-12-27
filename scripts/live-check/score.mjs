// score.mjs — from what the page showed (probe.js) and what was said (scenes.py) to numbers. Pure: no browser, no files; tests/live-check/score-test.js.
//
// Times: `scene` time in s, `page` time in ms of performance.now(). A moment of the scene was heard at heard(s) = the time its sound could first be in the page.
// Every share is over the 10 ms moments in which the truth is decided.

import { PITCH_AXIS, PITCH_AXIS_EXTENDED } from "../../src/utils/pitchAxis.js";

export const st = (a, b) => 12 * Math.log2(a / b);
export const median = (v) => quantile(v, 0.5);
export function quantile(v, q) { if (!v.length) return null; const s = [...v].sort((a, b) => a - b), i = q * (s.length - 1), k = Math.floor(i); return s[k] === s[Math.ceil(i)] ? s[k] : s[k] + (s[Math.ceil(i)] - s[k]) * (i - k); }
const near = (a, b, tol) => Math.abs(Math.log(a / b)) <= Math.log(tol) + 1e-9;

// ---------------------------------------------------------------- where the sound was
/** scene: Int16Array of the WAV; data.sound: pieces of what went to the workers. -> { heard(s), lostMs, pieces }.
 *  Each piece is found in the scene sample by sample; the page time of a sample is that of its chunk, less the delay the quickest chunk nearby had. */
export function whenHeard(data, wav, rate) {
  const chunks = data.chunks; let total = 0;
  const C = chunks.map(([t, , n]) => { total += n; return [total, t - (1000 * total) / rate]; });
  const least = (n) => { let m = Infinity; for (const [e, d] of C) if (Math.abs(e - n) < 5 * rate && d < m) m = d; return m; };
  const guess = C.length ? C.reduce((b, c) => (Math.abs(c[1] + (1000 * c[0]) / rate - data.played) < Math.abs(b[1] + (1000 * b[0]) / rate - data.played) ? c : b))[0] : 0;
  const L = Math.round(0.06 * rate), found = [];
  for (const { at, x } of data.sound) {
    let from = 0, most = 0; for (let i = 0; i + L <= x.length; i += L >> 1) { let e = 0; for (let k = i; k < i + L; k++) e += x[k] * x[k]; if (e > most) { most = e; from = i; } }
    if (most / L < 150 ** 2) continue; // a pause
    const search = (p0, reach) => { // the shift with the least difference, or null
      let best = null; for (let d = -reach; d <= reach; d++) { const b = p0 + from + d; if (b < 0 || b + L > wav.length) continue; let s = 0; for (let k = 0; k < L && (best === null || s < best[0]); k += 3) s += Math.abs(x[from + k] - wav[b + k]); if (best === null || s < best[0]) best = [s, d]; }
      return best && best[0] / (L / 3) < 0.25 * Math.sqrt(most / L) ? [p0 + best[1], at] : null; // [scene sample, stream sample]
    }, last = found.at(-1), hit = (last && search(last[0] + at - last[1], Math.round(0.002 * rate))) ?? search(at - guess, Math.round(0.7 * rate));
    if (hit) found.push(hit);
  }
  if (!found.length) return { heard: (s) => data.played + 1000 * s, lostMs: null, pieces: 0, shift: null };
  return {
    heard(s) { const n = s * rate; let f = found[0]; for (const q of found) if (q[0] <= n + 1) f = q; const e = n + f[1] - f[0]; return least(e) + (1000 * e) / rate; },
    lostMs: Math.round((1000 * (Math.max(...found.map((f) => f[0] - f[1])) - Math.min(...found.map((f) => f[0] - f[1])))) / rate), pieces: found.length, shift: found[0][1] - found[0][0], // the stream's sample that is the scene's first
  };
}

// ---------------------------------------------------------------- the axes of a graph
const fit = (P) => { const n = P.length, mx = P.reduce((s, p) => s + p[0], 0) / n, my = P.reduce((s, p) => s + p[1], 0) / n, b = P.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / P.reduce((s, p) => s + (p[0] - mx) ** 2, 0); return { a: my - b * mx, b, off: Math.max(...P.map((p) => Math.abs(p[1] - my - b * (p[0] - mx)))) }; };
/** [Hz, y] pairs -> y to Hz, on whichever scale fits (even steps in Hz or in semitones, or the app's own, which squeezes what is under 75 Hz) */
export function hzAxis(pairs) {
  const lin = fit(pairs), log = fit(pairs.map(([h, y]) => [Math.log(h), y])), even = Math.min(lin.off, log.off);
  for (const A of [PITCH_AXIS, PITCH_AXIS_EXTENDED]) { const own = fit(pairs.map(([h, y]) => [A.frac(h), y])); if (own.off < even - 0.5 && own.off < 0.5) return { hz: (y) => A.hz((y - own.a) / own.b), y: (h) => own.a + own.b * A.frac(h), off: own.off, log: true }; }
  return log.off <= lin.off ? { hz: (y) => Math.exp((y - log.a) / log.b), y: (h) => log.a + log.b * Math.log(h), off: log.off, log: true } : { hz: (y) => (y - lin.a) / lin.b, y: (h) => lin.a + lin.b * h, off: lin.off, log: false };
}
export function graphAxes(labels) {
  const T = labels.flatMap(([t, x]) => (t === "now" ? [[0, x]] : /^-\d+s$/.test(t) ? [[-1000 * parseInt(t.slice(1), 10), x]] : [])); if (T.length > 2) T.splice(T.reduce((m, p, i) => (p[0] < T[m][0] ? i : m), 0), 1); // the oldest mark may be moved inward
  const time = fit(T), num = labels.filter((l) => /^\d+$/.test(l[0])).map((l) => [+l[0], l[2]]);
  return { time: (x) => (x - time.a) / time.b, msPerPx: 1 / time.b, ...(num.length >= 3 ? { pitch: hzAxis(num), low: Math.min(...num.map((n) => n[0])), high: Math.max(...num.map((n) => n[0])) } : {}) };
}

// ---------------------------------------------------------------- the pitch line as it was drawn
export const STEP = 5; // ms of one cell
/** All full pictures of the graph -> the line over page time: hz, strength and colour per STEP ms; each moment is taken when it was about 2 s old, so
 *  what the page adds or takes back in the first moments is settled. Caps reach half a hop past an end. nodes: the points themselves. */
export function drawnLine(full, colors, { settleMs = 2000, capMs = 12.5 } = {}) {
  if (!full.length) return null;
  const t0 = full[0].t - 15000, n = Math.ceil((full.at(-1).t - t0) / STEP) + 1, hz = new Float32Array(n).fill(NaN), a = new Float32Array(n), c = new Int16Array(n).fill(-1), core = new Uint8Array(n), nodes = []; const known = []; let from = t0;
  full.forEach((F, i) => {
    const axes = graphAxes(F.labels); if (!axes.pitch) return; known.push([F.t, axes]); const last = i === full.length - 1, to = last ? F.t : F.t - settleMs, [, ct, , ch] = F.clip ?? [0, 0, 0, F.h];
    const put = (t, h, l, solid) => { const k = Math.round((t - t0) / STEP); if (t < from || t >= to || k < 0 || k >= n || !(h > 0)) return; if (Number.isNaN(hz[k]) || solid > core[k] || (solid === core[k] && l.a > a[k])) { hz[k] = h; a[k] = l.a; c[k] = l.c; core[k] = solid; } };
    for (const l of F.lines) for (let q = 3; q < l.p.length; q += 3) {
      if (l.p[q + 2]) continue; // a new piece starts here
      const ta = F.t + axes.time(l.p[q - 3]), tb = F.t + axes.time(l.p[q]), ya = l.p[q - 2], yb = l.p[q + 1]; if (tb < from || ta >= to) continue; // a point off the chart: only the piece of its line inside the clip is seen
      const ha = axes.pitch.hz(ya), hb = axes.pitch.hz(yb); if (ta >= from && ta < to) nodes.push([ta, ha, l.a, l.c]); if (tb >= from && tb < to) nodes.push([tb, hb, l.a, l.c]);
      for (let k = Math.ceil((ta - capMs) / STEP) * STEP; k <= tb + capMs; k += STEP) { const f = tb > ta ? Math.max(0, Math.min(1, (k - ta) / (tb - ta))) : 0, y = ya + f * (yb - ya); if (y >= ct && y <= ct + ch) put(k, axes.pitch.hz(y), l, k >= ta && k <= tb ? 1 : 0); }
    }
    from = Math.max(from, to);
  });
  if (!known.length) return null; const axesAt = (t) => (known.find((k) => k[0] >= t) ?? known.at(-1))[1]; // the page may change its size or its tab
  nodes.sort((p, q) => p[0] - q[0]); const cell = (t) => Math.round((t - t0) / STEP);
  return { t0, end: full.at(-1).t, at: (t) => { const k = cell(t); return k >= 0 && k < n && !Number.isNaN(hz[k]) ? { hz: hz[k], a: a[k], grey: isGrey(colors[c[k]]) } : null; }, nodes, low: known[0][1].low, high: known[0][1].high, axesAt };
}
/** a line without a hue: how the page marks a voice that is not the user's (plan P3) */
export function isGrey(color) { const m = String(color).match(/^#(..)(..)(..)/), v = m ? m.slice(1).map((h) => parseInt(h, 16)) : String(color).match(/[\d.]+/g)?.slice(0, 3).map(Number); return !!v && v.length === 3 && Math.max(...v) - Math.min(...v) < 0.12 * Math.max(...v); }

// ---------------------------------------------------------------- one moment against the truth
export const TOL = 1.1, TOL_SLOW = 1.2;
export function judge(shown, truth, kind) {
  const tol = kind >= 1 && kind <= 3 ? TOL_SLOW : TOL;
  return shown === null ? "none" : near(shown, truth, tol) ? "right" : near(2 * shown, truth, tol) ? "half" : near(shown, 2 * truth, tol) ? "double" : "other";
}

/** May a right line show nothing here? The chart ends at the voice's pitch or before it (within what still counts as right), and the line leaves it there. */
export const offChart = (truth, line) => truth < line.low * TOL || truth > line.high / TOL;

/** How late the line lies: the shift (ms) with the most moments within 3 %, over parts with a gliding known pitch. */
export function shiftOf(scene, line, heard, parts, { from = -100, to = 800 } = {}) {
  const I = parts.flatMap((p) => range(p).filter((i) => scene.truth[i] > 0)), H = I.map((i) => heard(i / 100)); let best = null;
  for (let d = from; d <= to; d += STEP) { let s = 0; I.forEach((i, k) => { const v = line.at(H[k] + d); if (v) s += Math.max(0, 1 - Math.abs(st(v.hz, scene.truth[i])) / 0.5); }); if (!best || s > best[0]) best = [s, d]; }
  return best && best[0] > 0.2 * I.length ? best[1] : null;
}
export const range = (p) => Array.from({ length: Math.round((p.b - p.a) * 100) }, (_, k) => Math.round(p.a * 100) + k);

const COUNTS = ["right", "half", "double", "other", "none"];
export const tally = () => ({ n: 0, right: 0, half: 0, double: 0, other: 0, none: 0, faint: 0, over: 0, overN: 0, jumps: 0, drops: 0, holes: 0, minutes: 0 });
export const add = (a, b) => { for (const k in b) if (typeof b[k] === "number") a[k] = (a[k] ?? 0) + b[k]; return a; };
export const share = (t, k) => (t.n ? (100 * t[k]) / t.n : null);

/** The line in one part against the truth; only: which moments count (kind of voice). */
export function scorePart(scene, line, page, part, only = () => true) {
  const o = tally(), I = range(part), T = scene.truth, solid = (i) => { const v = line.at(page(i)); return v && !v.grey ? v : null; };
  const lastTrue = (i) => { for (let k = 0; k < 30; k++) for (const j of [i - k, i + k]) if (T[j] > 0) return T[j]; return null; };
  for (const i of I) {
    if (!only(scene.kind[i], T[i])) continue; const v = solid(i), near0 = T[i] > 0 ? T[i] : T[i] < 0 ? lastTrue(i) : null;
    if (near0 !== null && near0 <= 130) { o.overN++; if (v && v.hz > 150) o.over++; }
    if (!(T[i] > 0) || T[i] > line.high || (!v && offChart(T[i], line))) continue; o.n++; o[judge(v ? v.hz : null, T[i], scene.kind[i])]++; if (v && v.a < 0.9) o.faint++;
  }
  o.minutes = o.n / 6000;
  // jumps of the drawn points that the voice did not make; a drop = down to well under the voice and back up within a second
  const a = page(I[0]), b = page(I.at(-1)), N = line.nodes.filter((p) => p[0] >= a && p[0] <= b && p[2] >= 0.9), at = (t) => I[0] + Math.round((t - a) / 10); let down = null;
  for (let k = 1; k < N.length; k++) {
    const dt = N[k][0] - N[k - 1][0], j = st(N[k][1], N[k - 1][1]); if (dt > 300 || Math.abs(j) < 8) continue;
    const p = lastTrue(at(N[k - 1][0])), q = lastTrue(at(N[k][0])); if (!only(scene.kind[at(N[k][0])], 1) && !only(scene.kind[at(N[k - 1][0])], 1)) continue; if (p && q && Math.abs(st(q, p)) >= 4) continue;
    o.jumps++; if (j < 0) down = q && st(N[k][1], q) < -4 ? N[k][0] : null; else if (down !== null && N[k][0] - down < 1000) { o.drops++; down = null; }
  }
  let run = 0; for (const i of [...I, null]) { const v = i === null ? 1 : T[i] > 0 && only(scene.kind[i], T[i]) && (solid(i) || !offChart(T[i], line)) ? (solid(i)?.a ?? 0) >= 0.9 : null; if (v === false) run++; else { if (run >= 5) o.holes++; run = 0; } }
  return o;
}

/** seconds in which a line stands where nobody speaks; wait: s after the last voice that do not count */
export function falseLine(scene, line, page, part, { wait = 0.15, which = () => true } = {}) {
  let n = 0, on = 0, grey = 0; for (const i of range(part)) { let k = 0; while (k <= wait * 100 && !(scene.truth[i - k] !== 0 && i - k >= 0)) k++; if (k <= wait * 100 || !which(i)) continue; n++; const v = line.at(page(i)); if (v) { if (v.grey) grey++; else on++; } }
  return { s: n / 100, on: on / 100, grey: grey / 100 };
}

// ---------------------------------------------------------------- number, markers, words, dome (20 looks a second)
/** the marker's place on the pitch meter -> Hz, from the places of the two bands */
export function meterAt(axes) { const A = axes.map((x) => ({ t: x.t, ...hzAxis(x.pts) })); return (t, y) => { if (!A.length || y === null) return null; let b = A[0]; for (const x of A) if (x.t <= t + 50) b = x; return b.off < 1.5 ? b.hz(y) : null; }; }
/** the marker's place on the resonance meter -> u, from the moments it stands still within the scale; and how far (u) it then lies from the value the page names */
export function warpAt(dom) {
  const R = dom.map((d) => d.resonance), P = R.filter((r, i) => r?.y != null && r.value !== null && r.value > -0.95 && r.value < 2.15 && R[i - 1]?.y === r.y && R[i - 1]?.value === r.value).map((r) => [r.y, r.value]);
  if (P.length < 10 || Math.max(...P.map((p) => p[0])) - Math.min(...P.map((p) => p[0])) < 8) return null; const f = fit(P); return { u: (y) => f.a + f.b * y, off: f.off };
}
/** the number as it is written: "114 Hz ..."; "— Hz ±1.0 st" has none */
export const numberOf = (text) => { const m = String(text ?? "").match(/^\D{0,2}(\d+)\s*Hz/); return m ? +m[1] : null; };
/** The page's word on a number that is no longer the voice of the moment; it is dim by its colour, which its strength does not tell. */
const HELD = "last heard";
/** Everything one look says about pitch at once: line's end, number, marker (null = not shown at full strength) */
export function together(data, line) {
  const warp = warpAt(data.dom), u = (r) => (r.value === null ? null : warp && r.y !== null ? warp.u(r.y) : r.value);
  const mark = meterAt(data.axes), E = data.ends.pitch; let k = 0;
  return data.dom.map((d) => {
    while (k + 1 < E.length && E[k + 1][0] <= d.t) k++;
    const e = E[k], fresh = e && e[1] !== null && Math.abs(d.t - e[0]) < 150 && line && -line.axesAt(e[0]).time(e[1]) < 250 ? line.axesAt(e[0]).pitch.hz(e[2]) : null, p = d.pitch ?? {}, hz = numberOf(p.text);
    return { t: d.t, end: fresh, number: hz !== null && p.ta >= 0.9 && p.word !== HELD ? hz : null, held: hz, marker: p.a >= 0.9 ? mark(d.t, p.y) : null, word: p.word || null, status: d.status,
      u: d.resonance?.a >= 0.9 ? u(d.resonance) : null, uAny: d.resonance?.a > 0 ? u(d.resonance) : null, words: d.resonance?.text ?? null, dome: d.dome, model: d.model };
  });
}
/** Runs of looks for which bad(look) holds, longer than minMs: total s, count, the longest [from, ms] */
export function runs(L, bad, minMs = 500) { let from = null, last = null; const o = { s: 0, n: 0, longest: [0, 0] }; const close = () => { if (from !== null && last - from > minMs) { o.s += (last - from) / 1000; o.n++; if (last - from > o.longest[1]) o.longest = [from, last - from]; } from = null; }; for (const l of L) { if (bad(l)) { from ??= l.t; last = l.t; } else close(); } close(); return o; }
/** the same resonance line that must not swing: turns of at least `size` u, there and back */
export function swings(U, size = 0.5) { let n = 0, lo = Infinity, hi = -Infinity, dir = 0; for (const u of U) { lo = Math.min(lo, u); hi = Math.max(hi, u); if (dir >= 0 && hi - u >= size) { if (dir > 0) n++; dir = -1; lo = u; hi = u; } else if (dir <= 0 && u - lo >= size) { if (dir < 0) n++; dir = 1; hi = u; lo = u; } } return n; }

/** What follows a change of voice in one person. -> { number, tip (the end of the line, as it stood then), line (as it stands 2 s later), half, dome, size } in s after the new voice's first sound; Infinity = not in this part, null = nothing to follow. */
export function afterSwitch(scene, line, heard, page, L, was, part) {
  const I = range(part), first = I.find((i) => scene.truth[i] > 0), t0 = heard(first / 100), end = heard(part.b), S = L.filter((l) => l.t >= t0 && l.t < end), B = L.filter((l) => l.t >= t0 - 1500 && l.t < t0);
  const T = scene.truth, of = (p) => median(range(p).map((i) => T[i]).filter((v) => v > 0));
  // right = inside the pitches the new voice has had in the last 1.5 s, 10 % to either side: any average or the moment itself passes, the old voice does not
  const ok = (l, v) => { const i = Math.floor(first + (l.t - t0) / 10), q = T.slice(Math.max(first, i - 150), i + 1).filter((x) => x > 0); return q.length > 0 && v >= Math.min(...q) / 1.1 && v <= Math.max(...q) * 1.1; };
  const stays = (test) => { const k = S.findIndex((l, i) => test(l) && S.slice(i, i + 8).every((m) => test(m))); return k < 0 ? Infinity : (S[k].t - t0) / 1000; }; // right, and still right 0.4 s later
  const tips = (k) => S.slice(k, k + 8).filter((l) => l.end !== null), tip = S.findIndex((l, i) => l.end !== null && ok(l, l.end) && tips(i).length >= 3 && tips(i).every((m) => ok(m, m.end))); // (the line has pauses within a word, the number has none)
  let drawn = Infinity; for (const i of I) if (i >= first && T[i] > 0) { const v = line?.at(page(i)); if (v && judge(v.hz, T[i], scene.kind[i]) === "right") { drawn = i / 100 - first / 100; break; } }
  const live = (Q) => Q.map((l) => l.u).filter((u) => u !== null), u0 = live(B).length >= 5 ? median(live(B)) : null, u1 = live(S.slice(-40)).length >= 5 ? median(live(S.slice(-40))) : null; let half = null;
  if (u0 !== null && (u1 === null || Math.abs(u1 - u0) >= 0.35)) { half = Infinity; if (u1 !== null) { const past = (l) => l.u !== null && (l.u - u0) * Math.sign(u1 - u0) >= Math.abs(u1 - u0) / 2; for (let k = 0; k < S.length; k++) if (past(S[k])) { const rest = S.slice(k).filter((l) => l.u !== null); if (rest.filter(past).length >= 0.8 * rest.length) { half = (S[k].t - t0) / 1000; break; } } } }
  const old = B.at(-1)?.dome, side = old === "man" || old === "woman" ? old : null, k = side ? S.findIndex((l) => l.dome !== side) : -1;
  return { size: Math.abs(st(of(part), of(was))), number: stays((l) => l.number !== null && ok(l, l.number)), tip: tip < 0 ? Infinity : (S[tip].t - t0) / 1000, line: drawn, half, u: [u0, u1], dome: !side ? null : k < 0 ? (S.at(-1).t - t0) / 1000 : (S[k].t - t0) / 1000, t0 };
}

/** How long readings stay after the last voice of a part. full = at full strength, any = visible at all */
export function afterVoice(scene, heard, L, data, line, part, until) {
  const last = range(part).filter((i) => scene.truth[i] !== 0).at(-1), t0 = heard((last + 1) / 100), stop = heard(until), S = L.filter((l) => l.t >= t0 && l.t < stop), left = (test) => { let e = t0; for (const l of S) if (test(l)) e = l.t; else if (l.t - e > 300) break; return (e - t0) / 1000; };
  const seen = data.ends.resonance.filter((e) => e[0] >= t0 && e[0] < stop), R = seen.filter((e) => e[1] !== null), G = data.full.resonance.map((F) => [F.t, F.labels]), ax = seen.length && G.length ? { time: (x, t) => graphAxes((G.find((g) => g[0] >= t) ?? G.at(-1))[1]).time(x) } : null; let res = t0; if (ax) for (const e of R) if (-ax.time(e[1], e[0]) < 400) res = e[0];
  return { number: left((l) => l.number !== null), numberAny: left((l) => l.held !== null), word: left((l) => l.word !== null && l.number !== null), marker: left((l) => l.u !== null), markerAny: left((l) => l.uAny !== null), resonanceLine: ax ? (res - t0) / 1000 : null, dome: left((l) => l.dome !== null) };
}
/** from the first sound of a part to the first point of its line on the screen, s */
export function firstDrawn(scene, line, heard, shift, data, part) {
  const first = range(part).find((i) => scene.truth[i] > 0), t0 = heard(first / 100); for (const e of data.ends.pitch) if (e[0] >= t0 && e[0] < t0 + 3000 && e[1] !== null && e[0] + line.axesAt(e[0]).time(e[1]) >= t0 + shift - 15) return (e[0] - t0) / 1000; return Infinity;
}
export { COUNTS };
