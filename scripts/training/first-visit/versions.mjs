// versions.mjs — the changed voices as the page makes them (src/training/shaper.js with Voice Shaper's real worker), for versions.py to measure.
// (measurements/training-first-visit-plan-2026-12-27.md, section 2)
//   node scripts/training/first-visit/versions.mjs --set=<dir> --log=<dir> --out=<dir>
// -> <out>/versions.i16 (16 kHz... at the engine's rate) and versions.json: { voice, kind, sex, odd, name, st, pct, wantSt, wantPct, start, n, rate, lufs }
import { closeSync, mkdirSync, openSync, writeFileSync, writeSync } from "node:fs";
import { middle } from "../../../src/training/judge.js";
import { loudness } from "../../../src/training/loudness.js";
import { gainFor } from "../../../src/training/player.js";
import { createShaper, lowestSt } from "../../../src/training/shaper.js";
import { GLUE_URL, WASM_URLS } from "../../../tests/voice-preview/vp-test-lib.js";
import { hopsOf, read, soundOf, streams, takesOf } from "./takes.mjs";

const dirs = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split("="))); mkdirSync(dirs.out, { recursive: true });
const STEPS = [[0, 0], [2, 8], [4, 12], [6, 16], [0, 10], [0, -10], [-2, -12], [-3, -16], [3, 0], [-3, 0]].map(([st, pct]) => ({ st, pct }));
let count = 0;
async function start() {
  const w = { onmessage: null, terminate() {} }, self = globalThis.self = { postMessage: (data) => setTimeout(() => w.onmessage?.({ data }), 0) };
  await import(`../../../src/voice-preview/vp-worker.js?v=${++count}`); const hear = self.onmessage; let line = Promise.resolve();
  w.postMessage = (data) => { line = line.then(() => { globalThis.self = self; return hear({ data }); }); };
  w.postMessage({ type: "init", glueUrl: GLUE_URL, wasmUrls: WASM_URLS }); return w;
}
// 16 -> 48 kHz, as log.mjs
const TAPS = (() => { const i0 = (x) => { let s = 1, t = 1; for (let k = 1; k < 40; k++) { t *= (x / (2 * k)) ** 2; s += t; } return s; }, h = Float64Array.from({ length: 61 }, (_, n) => { const m = n - 30, a = (Math.PI * m) / 3; return (m ? Math.sin(a) / a : 1) * i0(5 * Math.sqrt(1 - (m / 30) ** 2)); }), s = h.reduce((p, q) => p + q, 0); return h.map((v) => (3 * v) / s); })();
const up3 = (x) => { const y = new Float32Array(3 * x.length); for (let i = 0; i < y.length; i++) { let s = 0; for (let j = Math.max(0, Math.ceil((i - 30) / 3)); 3 * j <= i + 30 && j < x.length; j++) s += x[j] * TAPS[i - 3 * j + 30]; y[i] = s; } return y; };
const under1k = ({ pcm }) => { let a = 0, low = 0, all = 0; const c = 1 - Math.exp((-2 * Math.PI * 1000) / 16000); for (const v of pcm) { a += c * (v - a); low += a * a; all += v * v; } return low / all; };

const one = (name, keep) => streams(dirs, name, (r) => r.room === 0 && keep(r)).map((r) => ({ id: `${r.person}`, ...takesOf(dirs, r)[0], row: r })).filter((t) => t.take.ended === "pause" && t.take.voicedS > 1.8 && t.take.creak < 0.4);
const pool = [...one("ears", () => true), ...one("ends", () => true)], voices = [], take = (kind, l, n) => { for (const t of l.filter((v) => !voices.some((u) => u.id === v.id)).slice(0, n)) voices.push({ ...t, kind }); };
take("deep", pool.toSorted((a, b) => middle(a.take) - middle(b.take)), 8); take("light", pool.toSorted((a, b) => middle(b.take) - middle(a.take)), 8); take("thin", pool.toSorted((a, b) => under1k(a.take.audio) - under1k(b.take.audio)), 8);
const truth = read(`${dirs.set}/creak-truth.json`), creaky = [];
for (const r of streams(dirs, "creak", (q) => q.way === "creak")) { // two neighbouring pieces, the creakiest pair of each speaker
  const T = truth[r.id], pairs = r.parts.slice(0, -1).map((p, i) => { const a = Math.round(100 * p.a), b = Math.round(100 * r.parts[i + 1].b), k = T.kind.slice(a, b), h = T.hz.slice(a, b), voice = h.filter((v) => v === null || v > 0).length; return { a: p.a, b: r.parts[i + 1].b, share: k.filter((v, j) => v > 0 && h[j] !== 0).length / Math.max(1, voice) }; }).filter((p) => p.b - p.a < 8).sort((x, y) => y.share - x.share);
  if (pairs[0]) { const [t] = takesOf(dirs, { ...r, parts: [{ ...pairs[0], text: 0, way: "creak" }] }, { over: () => false }); creaky.push({ id: r.person, ...t, row: r, share: pairs[0].share }); }
}
take("creaky", creaky.sort((a, b) => b.share - a.share), 10);

const fd = openSync(`${dirs.out}/versions.i16`, "w"), rows = []; let at = 0;
const put = (pcm, row) => { const b = Buffer.alloc(2 * pcm.length); pcm.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 2 * i)); writeSync(fd, b); rows.push({ ...row, start: at, n: pcm.length }); at += pcm.length; };
const lufs = (s) => { const g = gainFor(s); return { lufs: +loudness(s).toFixed(2), heard: +(loudness(s) + 20 * Math.log10(g)).toFixed(2) }; };
const shaper = createShaper({ start }), times = [];
for (const [i, v] of voices.entries()) {
  const t = { ...v.take, audio: { pcm: up3(v.take.audio.pcm), rate: 48000 } }, me = { voice: v.id, kind: v.kind, sex: v.sex, odd: i % 2, usualHz: Math.round(2 ** (middle(t) / 12)), creak: +t.creak.toFixed(2), lowest: lowestSt(t), seconds: +t.seconds.toFixed(2) };
  put(t.audio.pcm, { ...me, name: "original", st: 0, pct: 0, rate: 48000, ...lufs(t.audio) });
  const t0 = performance.now(), when = [], made = await shaper.versions(t, STEPS, () => when.push(performance.now() - t0)); times.push([when[0], when[1], when[3]]);
  if (made.problem) { console.log(`${v.kind} ${v.id}: ${made.problem}`); rows.push({ ...me, name: "problem", problem: made.problem, n: 0 }); continue; }
  for (const m of made.versions) put(m.sound.pcm, { ...me, name: `${m.want.st}/${m.want.pct}`, st: m.st, pct: m.pct, wantSt: m.want.st, wantPct: m.want.pct, rate: m.sound.rate, loud: made.loud, ...lufs(m.sound) });
  // the other pitch track: every posted value, as Voice Shaper's own tab takes it, also where the line hides it
  const start = v.a - 0.6, hops = hopsOf(dirs, v.stream), first = Math.min(...hops.filter((h) => h.t > start && h.values.some((q) => q.t > start)).flatMap((h) => h.values.map((q) => q.t)).filter((q) => q > start)), zero = first - t.pts[0].t;
  const pts = hops.filter((h) => h.posted > 0).map((h) => ({ t: h.t - 0.09 - zero, hz: h.posted })).filter((p) => p.t >= 0 && p.t < t.seconds), other = await shaper.versions({ ...t, pts }, [{ st: 0, pct: 0 }]);
  if (other.versions[0]) put(other.versions[0].sound.pcm, { ...me, name: "0/0 posted", st: 0, pct: 0, rate: 48000 });
}
closeSync(fd); writeFileSync(`${dirs.out}/versions.json`, JSON.stringify(rows)); shaper.dispose();
const q = (l, p) => l.toSorted((a, b) => a - b)[Math.floor(p * (l.length - 1))];
console.log(`${voices.length} voices, ${rows.length} sounds; first voice after ${times.map((t) => t[0]).sort((a, b) => a - b).at(0).toFixed(0)}-${q(times.map((t) => t[0]), 0.9).toFixed(0)} ms, the changed one ${q(times.map((t) => t[1] ?? NaN), 0.5).toFixed(0)}, three ${q(times.map((t) => t[2] ?? NaN), 0.5).toFixed(0)} ms (median)`);
process.exit(0);
