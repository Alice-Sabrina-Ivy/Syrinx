// A soft, light voice keeps its resonance reading (measurements/resonance-faint-voice-2026-12-15.md):
// the same speech with its upper spectrum 24 dB down, in a quiet room, reads about as before,
// where vtln alone goes to an end of its range; a clear voice is left exactly as it was.
//   node tests/resonance/soft-voice-test.js
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createFFT } from "../../src/resonance-lab/fft.js";
import { createLabEngine } from "../../src/resonance-lab/lab-engine.js";
import { createSoftVoice, STEEP_DB, NOISE_DB } from "../../src/resonance/softVoice.js";
import { VTLN_CLAMP_EDGE } from "../../src/resonance/resonanceCue.js";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), SR = 16000;
const asset = (f) => JSON.parse(readFileSync(path.join(repo, "public/resonance-lab", f), "utf8"));
const fixture = (f) => readFileSync(path.join(repo, "tests/resonance-lab/fixtures", f));
const model = asset("vtln_warp.json"), reference = asset("reference.json"), ref = reference.vtln;
const U = (v) => (v - ref.menMedian) / (ref.womenMedian - ref.menMedian);
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
let passed = 0, failed = 0;
function check(name, ok, info = "") { if (ok) passed++; else failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? `  (${info})` : ""}`); }

function clip(name, times = 3) { // the fixture over and over, with its pitch track (10 ms)
  const b = fixture(`${name}.wav`), n = (b.length - 44) >> 1, f = JSON.parse(fixture(`${name}.expected.json`)).prodf0, x = new Float32Array(n * times), f0 = [];
  for (let i = 0; i < x.length; i++) x[i] = b.readInt16LE(44 + 2 * (i % n)) / 32768;
  for (let j = 0; j < (x.length / SR) * 100; j++) f0.push(f[j % Math.round((n / SR) * 100)] || 0);
  return { x, f0 };
}
function soften({ x, f0 }, dBPerOct = 15) { // falls from 900 to 2700 Hz, flat above
  const N = 1 << Math.ceil(Math.log2(x.length)), re = new Float64Array(N), im = new Float64Array(N), fft = createFFT(N);
  re.set(x); fft.forward(re, im);
  for (let k = 0; k < N; k++) { const f = (Math.min(k, N - k) * SR) / N, g = 10 ** ((-dBPerOct / 20) * Math.log2(Math.min(2700, Math.max(900, f)) / 900)); re[k] *= g; im[k] *= g; }
  fft.inverse(re, im);
  return { x: Float32Array.from(x, (_, i) => re[i] / N), f0 };
}
function room({ x, f0 }, rms) { // steady noise, the same every run
  let s = 7, p = 0;
  const r = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x40000000 - 1; };
  return { x: x.map((v) => { p = 0.8 * p + 0.6 * (r() + r() + r()); return v + rms * p; }), f0 };
}
function bins({ x, f0 }, on) {
  const soft = on ? createSoftVoice({ model, reference }) : null, out = [];
  const e = createLabEngine({
    sampleRate: SR, models: { vtln: model }, reference, externalF0: f0,
    ...(on ? { vtln: { onBand: (t, X) => soft.band(t, X), needed: (te) => soft.needsOwn(te) }, onGridFrame: (j, f, ring) => soft.grid(j, f, ring) } : {}),
    onStamped: (n, te, s, v) => { out.push(on ? soft.bin(te, v) : v); },
  });
  for (let i = 0; i < x.length; i += 400) e.pushChunk(x.subarray(i, i + 400));
  e.finish();
  return { out };
}
const read = (b) => U(median(b.out.filter((v) => v !== null))), ends = (b) => b.out.filter((v) => v !== null && Math.abs(v) >= VTLN_CLAMP_EDGE).length / b.out.filter((v) => v !== null).length;

for (const name of ["ls_woman_high", "ls_man_low"]) {
  const clear = clip(name), own = bins(clear, false), now = bins(clear, true);
  const same = own.out.filter((v, i) => v === now.out[i]).length / own.out.length;
  check(`${name}, clear: the reading stays`, Math.abs(read(own) - read(now)) < 0.15, `${read(own).toFixed(2)} -> ${read(now).toFixed(2)}, ${(100 * same).toFixed(0)} % of bins bit-identical`);
  for (const [label, y] of [["soft", soften(clear)], ["soft, over room noise", room(soften(clear), 0.0002)]]) {
    const a = bins(y, false), b = bins(y, true);
    check(`${name}, ${label}: closer to the clear voice than vtln alone`, Math.abs(read(b) - read(own)) < 0.75 && Math.abs(read(b) - read(own)) < 0.6 * Math.abs(read(a) - read(own)), `clear ${read(own).toFixed(2)}, vtln alone ${read(a).toFixed(2)} (${(100 * ends(a)).toFixed(0)} % at an end), now ${read(b).toFixed(2)}`);
    check(`${name}, ${label}: never at an end, never NaN`, ends(b) === 0 && b.out.every((v) => v === null || Number.isFinite(v)) && b.out.filter((v) => v !== null).length > 40, `${b.out.filter((v) => v !== null).length} values`);
  }
}
{ // vtln's lazy scoring gives vtln's own values, bit for bit, and skips only what nobody reads
  const { x, f0 } = clip("ls_woman_high", 1), run = (needed) => { const out = []; const e = createLabEngine({ sampleRate: SR, models: { vtln: model }, reference, externalF0: f0, vtln: needed ? { needed } : {}, onBin: (n, te, v) => out.push(v) }); for (let i = 0; i < x.length; i += 400) e.pushChunk(x.subarray(i, i + 400)); e.finish(); return out; };
  const a = run(null), b = run(() => true), c = run((te) => Math.round(te / 0.15) % 7 === 0);
  const d = Math.max(...a.map((v, i) => (v === null ? (b[i] === null ? 0 : 9) : Math.abs(v - b[i]))));
  check("vtln scored when a bin needs it: the same values", d < 1e-12, `max difference ${d}`);
  check("bins nobody needs are null, the others unchanged", c.every((v, i) => ((i + 1) % 7 ? v === null : v === a[i] || Math.abs(v - a[i]) < 1e-12)));
}
{ // silence, then nothing but zeros under a voiced track
  const z = { x: new Float32Array(SR * 4), f0: Array.from({ length: 400 }, (_, j) => (j > 150 ? 200 : 0)) };
  check("digital silence: no NaN", bins(z, true).out.every((v) => v === null || Number.isFinite(v)));
  check("the blends are ordered ranges", STEEP_DB[0] < STEEP_DB[1] && NOISE_DB[0] < NOISE_DB[1]);
}
// --- the real worker is wired to it
const posts = [];
globalThis.self = { postMessage: (m) => posts.push(m) };
globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => asset(String(url).split("/").pop()) });
await import("../../src/resonance/resonance-worker.js");
async function shown({ x, f0 }) {
  posts.length = 0;
  self.onmessage({ data: { type: "init", sampleRate: SR, assetBase: "/", diag: false } });
  for (let i = 0; i < 200 && !posts.some((m) => m.status === "ready"); i++) await new Promise((r) => setImmediate(r));
  const port = {};
  self.onmessage({ data: { type: "audioPort", port } });
  for (let k = 0; (k + 1) * 400 <= x.length; k++) {
    const contextTime = (k + 1) * 0.025, f = f0[Math.max(0, Math.round((contextTime - 0.045) * 100))] || 0;
    port.onmessage({ data: { buffer: x.slice(k * 400, (k + 1) * 400).buffer, contextTime } });
    self.onmessage({ data: { type: "pitch-hint", voiced: f > 0, pitch: f || null, contextTime } });
  }
  const s = posts.filter((m) => m.type === "state" && m.u !== null);
  return median(s.slice(s.length >> 1).map((m) => m.u));
}
{
  const c = clip("ls_woman_high"), a = await shown(c), b = await shown(room(soften(c), 0.0002));
  check("worker: a woman's voice and its soft version read alike", Math.abs(a - b) < 0.75, `clear ${a.toFixed(2)}, soft ${b.toFixed(2)}`);
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
