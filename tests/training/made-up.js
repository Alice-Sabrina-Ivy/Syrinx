// made-up.js — made-up takes, turns, versions and an example of every finding, for the tests and for the pictures of all screens (scripts/training-gallery.mjs).
// Nothing the page loads knows this file (contract-test.js).
import { KEYS } from "../../src/training/contract.js";

/** The next take: its middle pitch, how fast its time passes, how creaky, how loud, whether anything is heard at all. */
export const fake = { hz: 118, speed: 1, creak: 0.08, db: -32, heard: true };

const RATE = 16000, HOP = 0.0125, LEAD_S = 0.4;
// "I'll be home around six, so let's cook something nice.": per phrase [s, semitones from the middle]
const PHRASES = [[[0, .6], [.15, 1.1], [.3, .4], [.45, 2.2], [.6, 3.4], [.75, 1.6], [.9, .5], [1.03, .2]], [[1.05, .1], [1.2, .7], [1.32, 1.2]], [[1.57, .5], [1.7, 1.1], [1.81, .2], [1.92, .9], [2.03, 2.6], [2.11, 1.8]], [[2.19, .3], [2.35, -.2], [2.47, -.7], [2.62, -1.6], [2.78, -3]]];
const PERIOD_S = 3.4;

function line(voicedS) {
  const pts = [];
  for (let n = 0; pts.length * HOP < voicedS; n++) {
    for (const p of PHRASES) {
      for (let t = p[0][0], i = 0; t <= p.at(-1)[0] && pts.length * HOP < voicedS; t += HOP) {
        while (p[i + 1][0] < t) i++;
        const k = (t - p[i][0]) / (p[i + 1][0] - p[i][0]), st = p[i][1] + (p[i + 1][1] - p[i][1]) * k + 0.12 * Math.sin(37 * t + n);
        pts.push({ t: LEAD_S + n * PERIOD_S + t, hz: fake.hz * 2 ** ((st + (n % 3) - 0.8 * (n > 0)) / 12) });
      }
    }
  }
  return pts;
}

/** A buzz with three formants along the line: enough to hear higher, lower, brighter, darker. */
export function fakeSound(pts, seconds, { st = 0, pct = 0, db = fake.db } = {}) {
  const pcm = new Float32Array(Math.ceil(seconds * RATE)), up = 2 ** (st / 12), scale = 1 + pct / 100, peak = 3 * 10 ** (db / 20);
  const formants = [[550, 90, 1], [1500, 130, .4], [2600, 200, .2]].map(([f, w, g]) => [f * scale, w, g]);
  let phase = 0, i = 0, loud = 0;
  for (let n = 0; n < pcm.length; n++) {
    const t = n / RATE;
    while (i + 1 < pts.length && pts[i + 1].t <= t) i++;
    const on = Math.abs(pts[i].t - t) < 2 * HOP, hz = pts[i].hz * up;
    loud += ((on ? 1 : 0) - loud) * 0.004; phase += (2 * Math.PI * hz) / RATE;
    if (loud < 1e-3) continue;
    let s = 0;
    for (let k = 1; k * hz < 3600; k++) { let g = 0; for (const [f, w, a] of formants) g += a / (1 + ((k * hz - f) / w) ** 2); s += g * Math.sin(k * phase); }
    pcm[n] = Math.max(-1, Math.min(1, peak * loud * s));
  }
  return { pcm, rate: RATE };
}

/** @returns {import("../../src/training/contract.js").Take} */
export function fakeTake({ voicedS = 2.5, ended = "pause" } = {}) {
  const all = fake.heard ? line(voicedS) : [], holes = Math.round(1 / Math.max(fake.creak, 1e-3)), pts = all.filter((_, i) => Math.floor(i / 4) % holes !== holes - 1 || holes > 500);
  const from = pts[0]?.t ?? 0, to = pts.at(-1)?.t ?? 0, seconds = to + 0.9;
  return { pts, from, to, seconds, voicedS: all.length * HOP, levelDb: fake.heard ? fake.db : -Infinity, creak: fake.heard ? fake.creak : 0, audio: all.length ? fakeSound(pts, seconds) : { pcm: new Float32Array(RATE), rate: RATE }, ended, source: null };
}

/** A turn in real time over a made-up take. @returns {import("../../src/training/contract.js").Turn} */
/** lines: so many, one after the other (read()) */
export function fakeTurn({ voicedS, maxS, lines = 0 }) {
  const take = fakeTake({ voicedS }), listeners = new Set(), began = performance.now();
  let state = { phase: "waiting", level: 0, point: null, pts: [], voicedS: 0, seconds: 0, forgot: false, line: 0, quietS: 0 }, end, on = 0; // on: lines gone on by hand
  const result = new Promise((ok) => { end = ok; });
  function over(value) {
    if (state.phase === "over") return;
    clearInterval(timer);
    state = { ...state, phase: "over", level: 0, point: null };
    end(value);
    for (const fn of listeners) fn();
  }
  const upTo = (s, ended) => { const pts = take.pts.filter((p) => p.t <= s); return { ...take, pts, to: pts.at(-1)?.t ?? 0, voicedS: Math.min(take.voicedS, pts.length * HOP), seconds: s, audio: { ...take.audio, pcm: take.audio.pcm.slice(0, Math.ceil(s * RATE)) }, ended }; };
  const lineAt = (s) => Math.min(Math.max(0, lines - 1), on + Math.floor((s / voicedS) * lines + 1e-9)), next = () => { if (state.line >= lines - 1) over(upTo(Math.max(0.1, state.seconds), "done")); else { on++; state = { ...state, line: state.line + 1 }; for (const fn of listeners) fn(); } };
  const timer = setInterval(() => {
    const s = ((performance.now() - began) / 1000) * fake.speed, pts = take.pts.filter((p) => p.t <= s), last = pts.at(-1), now = last && s - last.t < 0.1 ? last : null;
    if (s >= maxS) { over(upTo(maxS, "limit")); return; }
    if (pts.length && s >= take.seconds) { over(take); return; }
    state = { phase: now ? "voice" : last ? "pause" : "waiting", level: now ? 0.45 + 0.35 * Math.abs(Math.sin(9 * s)) : 0.04, point: now, pts, voicedS: pts.length * HOP, seconds: s, forgot: false, line: lineAt(pts.length * HOP), quietS: s - (last?.t ?? 0) };
    for (const fn of listeners) fn();
  }, 50);
  return { subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; }, getState: () => state, next, done: () => over(upTo(Math.max(0.1, state.seconds), "done")), cancel: () => over(null), result };
}

/** @returns {import("../../src/training/contract.js").Version} */
export function fakeVersion(take, { st, pct }) {
  const up = 2 ** (st / 12);
  return { want: { st, pct }, st, pct, sound: fakeSound(take.pts, take.seconds, { st, pct }), pts: take.pts.map((p) => ({ t: p.t, hz: p.hz * up })), from: take.from, to: take.to };
}

/** An answer of every kind, with the numbers it has. */
export const EXAMPLES = Object.freeze({
  usualVoice: { heard: { hz: 118 }, little: {} },
  afterTry: { fine: {}, louder: { db: 8 }, far: { st: 5, wantSt: 2 }, unheard: {}, unread: {} },
  compareTry: {
    moved: { usualHz: 118, exampleHz: 132, tryHz: 130, st: 1.5, wantSt: 2 }, same: { usualHz: 118, exampleHz: 132, tryHz: 119, st: 0, wantSt: 2 }, beyond: { usualHz: 118, exampleHz: 132, tryHz: 157, st: 5, wantSt: 2 },
    louder: { db: 8 }, nopitch: { usualHz: 118, tryHz: 119 }, unread: { usualHz: 118 },
  },
  compareVoices: { apart: { aHz: 118, bHz: 176, st: 7 }, close: { aHz: 118, bHz: 121, st: 0.5 }, unread: { bHz: 176 } },
  ownWords: { stayed: { hz: 172 }, back: { hz: 158 }, unread: {} },
});
export const example = (fn, key) => ({ key, numbers: { ...EXAMPLES[fn][key] } });
