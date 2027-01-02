// maker-test.js — the whole way from a recording to a finished sound with the voice maker (src/voice-preview/engine/maker.js), on
// made-up voices: the join gives the numbers of the measuring's own code; what is asked of whom and how often; that nothing
// but the network's sound ever comes out, whatever goes wrong; other rates.
//
//   node tests/voice-preview/maker-test.js
//
// fixtures/maker-join.json holds what the measuring's render.py (join()) made of the made-up sounds below, every 29th sample. That
// code is not in this repository. --write=<folder> writes the sounds and marks the fixture was made from.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createFFT } from "../../src/resonance-lab/fft.js";
import * as grains from "../../src/voice-preview/engine/grains.js";
import { join, makeVoice, readVoice } from "../../src/voice-preview/engine/maker.js";
import { BINS, MAPS, createMakerNet, piecesOf } from "../../src/voice-preview/engine/maker-net.js";
import { gainFor, loudness } from "../../src/voice-preview/loudness.js";
import { costOf } from "../../src/voice-preview/parts.js";
import { whiteNoise } from "../../src/voice-preview/engine/maker-inputs.js";
import { makeChecker, REPO } from "./vp-test-lib.js";

const T = makeChecker(), TWO_PI = 2 * Math.PI;
const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
const db = (v) => 20 * Math.log10(v + 1e-12), finite = (x) => x.every(Number.isFinite), same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const apart = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), a.length === b.length ? 0 : Infinity);

/** A recording with words: [{ from, to (s), hz, size }], four formants, breath, a hiss between them, the room. -> { x, rate, track (Hz every 25 ms) } */
function said(rate, seconds, words, { formants = [[600, 90], [1500, 110], [2600, 160], [4200, 300]], breath = 0.01 } = {}) {
  const n = Math.round(seconds * rate), x = new Float64Array(n), hiss = whiteNoise(n, 5);
  for (const { from, to, hz, size = 1 } of words) {
    for (let t = from; t < to; t += 1 / hz) for (let i = Math.ceil((t - 0.0003) * rate); i <= (t + 0.0003) * rate; i++) x[i] += (0.5 + 0.5 * Math.cos((Math.PI * (i / rate - t)) / 0.0003)) * size;
    for (let i = Math.round(from * rate); i < to * rate; i++) x[i] += breath * size * hiss[i];
  }
  for (const [hz, width] of formants) { if (hz > 0.4 * rate) continue; const r = Math.exp((-Math.PI * width) / rate), c = 2 * r * Math.cos((TWO_PI * hz) / rate), g = 1 - c + r * r; let a = 0, b = 0; for (let i = 0; i < n; i++) { const y = g * x[i] + c * a - r * r * b; b = a; a = y; x[i] = y; } }
  const g = 0.1 / rms(x), end = words[0].to * rate;
  const y = Float32Array.from(x, (v, i) => g * v + 0.0003 * hiss[n - 1 - i] + (i > end + 0.03 * rate && i < end + 0.09 * rate ? 0.02 * hiss[i] : 0)); // an "s" behind the first word
  return { x: y, rate, track: Float32Array.from({ length: Math.floor(seconds / 0.025) }, (_, k) => { const t = k * 0.025 - 0.015; return words.find((w) => t > w.from + 0.02 && t < w.to - 0.02)?.hz ?? 0; }) };
}
/** The pitch over [a, b] s: the lag at which 60 ms repeat best, the middle of all places. */
function pitchOf(x, rate, about, a, b) {
  const w = Math.round(0.03 * rate), found = [];
  for (let c = Math.round(a * rate) + w; c + 2 * w < b * rate; c += Math.round(0.02 * rate)) {
    const like = (l) => { let s = 0, p = 0, q = 0; for (let i = c - w; i < c + w; i++) { s += x[i] * x[i + l]; p += x[i] * x[i]; q += x[i + l] * x[i + l]; } return s / Math.sqrt(p * q + 1e-20); };
    let best = -2, at = 0; for (let l = Math.floor(rate / about / 1.35); l <= (1.35 * rate) / about; l++) { const r = like(l); if (r > best) { best = r; at = l; } }
    const [l, m, r] = [like(at - 1), best, like(at + 1)]; found.push(rate / (at + (0.5 * (l - r)) / (l - 2 * m + r)));
  }
  return found.sort((p, q) => p - q)[found.length >> 1];
}
/** Power of x between two frequencies over [a, b] samples. */
function band(x, rate, a, b, lo, hi) {
  const n = 1024, fft = createFFT(n); let s = 0;
  for (let c = a; c + n <= b; c += n / 2) { const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = x[c + i] * (0.5 - 0.5 * Math.cos((TWO_PI * i) / n)); fft.forward(re, im); for (let k = Math.ceil((lo * n) / rate); k < (hi * n) / rate; k++) s += re[k] ** 2 + im[k] ** 2; }
  return s;
}

console.log("the join: the same numbers as the measuring's own code");
{
  // three stretches: one from the first sample on, one of 5 ms, one until the last sample; g and y24 with everything up to their half rates
  const rate = 48000, n = 24001, marks = [[0, 300.25, 610, 905.5, 1220, 1530, 1822.75, 2130, 2400], [6000.5, 6120, 6240.25], Array.from({ length: 38 }, (_, k) => 12000 + 324.324 * k).concat(n - 1)];
  const hiss = whiteNoise(3 * n, 11), wave = (t, hz, top) => { let s = 0; for (let h = 1; h * hz < top; h++) s += Math.cos(TWO_PI * h * hz * t + 0.3 * h) / h; return s; };
  const g = Float32Array.from({ length: n }, (_, i) => 0.04 * (1 + i / n) * wave(i / rate, 187, 15000) + 0.004 * hiss[n + i]);
  const y24 = Float32Array.from({ length: (n + 1) / 2 }, (_, i) => -0.13 * wave((2 * i) / rate + 0.00004, 187, 11900) + 0.01 * hiss[2 * n + i]);
  const folder = process.argv.find((a) => a.startsWith("--write="))?.slice(8);
  if (folder) { for (const [name, a] of Object.entries({ g, y24 })) writeFileSync(path.join(folder, `${name}.f32`), Buffer.from(a.buffer)); writeFileSync(path.join(folder, "marks.json"), JSON.stringify(marks)); process.exit(0); }
  const { every, steps } = JSON.parse(readFileSync(path.join(REPO, "tests/voice-preview/fixtures/maker-join.json"), "utf8"));
  for (const { pct, turned, end, sound, gains } of steps) {
    const b = Buffer.from(sound, "base64"), want = Float32Array.from({ length: b.length / 4 }, (_, i) => b.readFloatLE(4 * i)), a = join(g, rate, turned ? y24.map((v) => -v) : y24, marks, pct, end);
    const d = apart(want, a.pcm.filter((_, i) => i % every === 0)), e = apart(gains, a.gains);
    T.check(`formants ${pct} %${turned ? ", the network's voice the other way up" : ""}${end < 12000 ? `, a recording that ends at ${end} Hz` : ""}: every sample within 2e-7, the levels within .00001 dB`, d < 2e-7 && e < 1e-5 && a.pcm.length === n && a.way === (turned ? 1 : -1), `${d.toExponential(1)}, ${e.toExponential(1)} dB`);
  }
}

{ // two stretches of voice, and the network is silent in the first: nothing can be made louder there, and nothing may be lost
  const rate = 48000, n = 24000, marks = [[2000, 2320, 2640, 9000], [14000, 14320, 22000]], x = Float32Array.from({ length: n }, (_, i) => 0.1 * Math.cos((TWO_PI * 150 * i) / rate) + 0.03 * Math.cos((TWO_PI * 1100 * i) / rate)), y24 = Float32Array.from({ length: n / 2 }, (_, i) => (i > 6000 ? 0.2 * Math.cos((TWO_PI * 150 * i) / 24000) : 0));
  const a = join(x, rate, y24, marks, 0);
  T.check("silent in one stretch: the grain engine's sound stays there, the other stretch is the network's", a.gains[0] === null && Number.isFinite(a.gains[1]) && same(a.pcm.subarray(0, 13000), x.subarray(0, 13000)) && rms(a.pcm.map((s, i) => s - x[i]), 15000, 21000) > 0.01, a.gains.join(", "));
  const near = [[2000, 2320, 2640, 9000], [9040, 9360, 22000]], [c, d] = [(i) => i > 4515, (i) => i < 4500].map((on) => join(x, rate, y24.map((_, i) => (on(i) ? 0.2 * Math.cos((TWO_PI * 150 * i) / 24000) : 0)), near, 0));
  T.check("the same with the other stretch close to it, whose sound the filters spread into the silent one", c.gains[0] === null && Number.isFinite(c.gains[1]) && same(c.pcm.subarray(0, 9040), x.subarray(0, 9040)), c.gains.join(", "));
  T.check("... and with the silent one behind it", d.gains[1] === null && Number.isFinite(d.gains[0]) && same(d.pcm.subarray(9001), x.subarray(9001)), d.gains.join(", "));
  const long = Float32Array.from({ length: n }, (_, i) => 0.1 * Math.cos((TWO_PI * 150 * i) / rate)), half = join(long, rate, Float32Array.from({ length: n / 2 }, (_, i) => (i < 1875 ? 1 : -1.5) * long[2 * i]), [[300, 620, 940, 3700], [3800, 4120, 7000]], 0);
  T.check("which way up: all stretches have their say, each as much as it is loud and long", half.way === -1, half.way);
  const loud = join(x.map((s) => 9 * s), rate, y24, marks, 0).pcm; T.check("no peak over .99", Math.abs(loud.reduce((m, s) => Math.max(m, Math.abs(s)), 0) - 0.99) < 1e-6);
}

const ort = await import("onnxruntime-web/wasm");
ort.env.wasm.numThreads = 1;
/** Stands in for createMakerNet()'s answer; "nothing to add" is the plain vocoder: a voice at the ordered pitch. */
const stand = (answer = () => new Float32Array(0)) => { const net = { asked: 0, async run(cond, maps, F, o) { net.asked++; net.order = { F, ...o }; const out = new Float32Array(MAPS * BINS * F); out.set(answer(F)); return out; } }; return net; };
const v = said(48000, 1.2, [{ from: 0.1, to: 0.5, hz: 130 }, { from: 0.7, to: 1.1, hz: 115, size: 0.3 }]), { marks } = readVoice({ ...v, network: false }), order = (more = {}) => makeVoice({ ...v, st: 6, pct: 10, ...more });
/** Why an order has no sound; "" when it has one after all. */
const whyNot = (p) => p.then(() => "", (e) => String(e?.message ?? e));

console.log("\nnothing asked for, or no network");
{
  const net = stand(), engine = { pitchMarks() { throw new Error("asked"); } }, a = await order({ st: 0, pct: 0, net, engine }), b = await whyNot(order());
  T.check("0 / 0: the recording itself, sample for sample, in an array of its own; nobody was asked", a.by === "recording" && same(a.pcm, v.x) && a.pcm !== v.x && net.asked === 0);
  T.check("without a network: no sound, and it says why", b === "no network", b);
  const c = await order({ st: 0, pct: 0, net, rebuild: true });
  T.check("0 / 0 through the network, for tests", c.by === "maker" && net.asked === 1 && !same(c.pcm, v.x) && Math.abs(db(rms(c.pcm) / rms(v.x))) < 0.1);
}

console.log("\nwhose sound is where");
{
  T.check("(the made-up recording has two stretches of voice)", marks.length === 2);
  const g = grains.reshape(v.x, v.rate, marks, 6, 10), a = await order({ net: stand() }), at = Math.floor(marks[0].at(-1)) + 1, next = Math.ceil(marks[1][0]);
  let off = 0; for (let i = 0; i < g.length; i++) if (i < marks[0][0] || (i >= at && i < next) || i > marks[1].at(-1)) off = Math.max(off, Math.abs(a.pcm[i] - g[i]));
  T.check("outside the voice: the grain engine's, sample for sample", a.by === "maker" && off === 0, off.toExponential(1));
  const [from, to] = [marks[0][0] + 1000, marks[0].at(-1) - 1000].map(Math.round), d = a.pcm.map((s, i) => s - g[i]);
  T.check("inside it: the grain engine's over 12 kHz, the network's under 11", db(Math.sqrt(band(d, 48000, from, to, 12200, 23000) / band(g, 48000, from, to, 12200, 23000))) < -60 && band(d, 48000, from, to, 100, 10500) > 0.05 * band(g, 48000, from, to, 100, 10500), `${db(Math.sqrt(band(d, 48000, from, to, 12200, 23000) / band(g, 48000, from, to, 12200, 23000))).toFixed(0)} dB`);
  T.check("at the ordered pitch, as loud as the recording, as long", [[0.15, 0.45, 130], [0.75, 1.05, 115]].every(([p, q, hz]) => Math.abs(12 * Math.log2(pitchOf(a.pcm, 48000, hz * 2 ** 0.5, p, q) / hz) - 6) < 0.1) && Math.abs(db(rms(a.pcm) / rms(v.x))) < 0.1 && a.pcm.length === v.x.length && finite(a.pcm));
  T.check("each word at the level the grain engine gives it", marks.every((L) => Math.abs(db(rms(a.pcm, Math.round(L[0]), Math.round(L.at(-1))) / rms(g, Math.round(L[0]), Math.round(L.at(-1))))) < 0.1));
  const parts = marks.map((L) => [Math.round(L[0]) + 400, Math.round(L.at(-1)) - 400]);
  const louder = async (x) => { const own = grains.reshape(x, v.rate, readVoice({ ...v, x, network: false }).marks, 6, 10), r = await makeVoice({ ...v, x, st: 6, pct: 10, net: stand() }); return { r, own, by: parts.map(([p, q]) => 10 * Math.log10(band(r.pcm, 48000, p, q, 200, 5000) / band(own, 48000, p, q, 200, 5000))) }; }, still = await louder(v.x);
  for (const [what, add] of [["an offset of the microphone", () => 0.1], ["rumble", (i) => 0.08 * Math.sin((TWO_PI * 13 * i) / 48000) + 0.04 * Math.sin((TWO_PI * 31 * i) / 48000 + 1)]]) { // both stronger than the quiet word
    const c = await louder(v.x.map((s, i) => s + add(i))), off = c.by.map((d, k) => d - still.by[k]);
    T.check(`${what} under the voice does not make the voice louder, nor what is beside it`, c.r.by === "maker" && off.every((d) => Math.abs(d) < 0.7) && same(c.r.pcm.subarray(26000, 32000), c.own.subarray(26000, 32000)), `${off.map((d) => d.toFixed(2)).join(", ")} dB`);
  }
  const w = await makeVoice({ ...v, x: v.x.map((s) => -s), st: 6, pct: 10, net: stand() });
  T.check("a microphone the other way up: the same sound the other way up", w.way === -a.way && apart(w.pcm.map((s) => -s), a.pcm) < 1e-6);
}

console.log("\na recording whose own top is empty");
{
  // the same words as a 16 kHz microphone gives them: nothing over 7.2 kHz. The network whistles at 9 kHz wherever it is asked
  const low = said(16000, 1.2, [{ from: 0.1, to: 0.5, hz: 130 }, { from: 0.7, to: 1.1, hz: 115, size: 0.3 }], { formants: [[600, 300], [1500, 400], [2600, 500], [4200, 900], [6200, 1200]] }).x, x = new Float32Array(3 * low.length), H = 60;
  for (let i = 0; i < x.length; i++) { let s = 0; for (let k = Math.ceil((i - 3 * H) / 3); k <= (i + 3 * H) / 3; k++) if (k >= 0 && k < low.length) { const d = i / 3 - k; s += low[k] * 0.9 * (d ? Math.sin(Math.PI * 0.9 * d) / (Math.PI * 0.9 * d) : 1) * (0.5 + 0.5 * Math.cos((Math.PI * d) / (H + 1))); } x[i] = s; }
  const whistle = (F) => { const out = new Float32Array(MAPS * BINS * F); out.fill(30, (4 * BINS + 192) * F, (4 * BINS + 193) * F); return out; };
  let maps = null, F = 0; const net = stand(whistle), ear = { ...net, run: (c, m, f, o) => { maps = m; F = f; return net.run(c, m, f, o); } }, end = readVoice({ x, rate: 48000, track: v.track }).end;
  const size = (hz) => { const at = 4 * BINS + Math.round((hz * 512) / 24000), row = Array.from(maps.subarray(at * F + 20, at * F + 40)).sort((a, b) => a - b); return (20 / Math.LN10) * (2 * row[10] - 5); }; // the outline as the network sees it, dB
  /** The whistle in the finished sound, dB against the voice: what differs at 9 kHz from the sound of a network that adds nothing. */
  const heard = async (y, st, pct, whistling) => { const [a, b] = await Promise.all([whistling, stand()].map((n) => makeVoice({ x: y, rate: 48000, track: v.track, st, pct, net: n, rebuild: true }))), d = a.pcm.map((s, i) => s - b.pcm[i]); return a.by !== "maker" ? NaN : 10 * Math.log10((band(d, 48000, 7200, 21600, 8800, 9200) + 1e-20) / band(b.pcm, 48000, 7200, 21600, 200, 5000)); };
  for (const [st, pct] of [[0, 0], [6, 10], [-3, -16]]) {
    const over = await heard(x, st, pct, ear), drop = Math.max(...[8500, 9500, 10500].map((hz) => size(5500 * (1 + pct / 100)) - size(hz)));
    T.check(`${st} st ${pct} %: the network sees no cliff, and what it makes over the recording's own end is not heard`, end > 6900 && end < 7600 && drop < 14 && over < -90, `ends at ${end.toFixed(0)} Hz, ${drop.toFixed(0)} dB down over it, the whistle ${over.toFixed(0)} dB`);
  }
  const loud = await heard(v.x, 6, 10, stand(whistle)); T.check("(a recording that goes on to the top: there the whistle is heard)", readVoice(v).end === 12000 && loud > -60, `${loud.toFixed(0)} dB`);
}

console.log("\na network of the real form, with weights by chance");
{
  const net = await createMakerNet({ bytes: new Uint8Array(readFileSync(path.join(REPO, "tests/voice-preview/fixtures/maker-tiny.onnx"))), ort }), seen = [], a = await order({ net, onProgress: (p) => seen.push(p) });
  const plain = await order({ net: stand() }), two = said(48000, 4, [{ from: 0.6, to: 0.9, hz: 130 }, { from: 2.9, to: 3.3, hz: 150 }]), all = { ...net, frames: 0, run: (cond, maps, F) => { all.frames = F; return net.run(cond, maps, F); } };
  let went = 0; const some = await makeVoice({ ...two, st: 6, pct: 10, net, onProgress: (p) => { went = p.done; } }), every = await makeVoice({ ...two, st: 6, pct: 10, net: all }), d = apart(some.pcm, every.pcm);
  T.check("two words far apart: only the frames of the voice are gone through, and nothing of the others is missed", d < 1e-5 && went < 0.75 * all.frames && apart(a.pcm, plain.pcm) > 1e-3, `${d.toExponential(1)}, ${went} of ${all.frames} frames`);
  T.check("progress: the pieces up to all of them, and no sound", seen.length > 1 && seen.every((p, i) => p.stage === "maker" && !("pcm" in p) && p.done <= p.all && (!i || p.done > seen[i - 1].done)) && seen.at(-1).done === seen.at(-1).all);
  { // the file says that its network is told the step and is ordered a breath of its own (make-test-net.py)
    const seen2 = {}, ear = (more) => ({ ...net, run: (c, m, F, o) => { seen2.cond = c; seen2.F = F; return net.run(c, m, F, o); }, ...more }), at = (r) => seen2.cond[r * seen2.F + 30], ask = async (more, step) => { await order({ net: ear(more), ...step }); return [at(97), at(98), at(80)]; };
    const told = await ask({}), silent = await ask({ tell: undefined, fall: undefined }), appOwn = await ask({ fall: null });
    T.check("a network that is told the step is told it, 12 semitones and 20 % being 1; another is not", Math.abs(told[0] - 0.5) < 1e-6 && Math.abs(told[1] - Math.log(1.1) / 0.2) < 1e-6 && silent[0] === 0 && silent[1] === 0, `${told[0].toFixed(3)}, ${told[1].toFixed(3)}`);
    const quarter = v.x.map((s, i) => s + 0.02 * Math.sin(i * i * 1e-3)); // enough breath that no floor is reached
    const own = await ask({}, { x: quarter }), app = await ask({ fall: null }, { x: quarter });
    T.check("the breath it is ordered is the one its file names, else the app's", net.fall.join() === "-9,-8,-7,-6,-5,-4,-3,-2" && Math.abs(10 * (own[2] - app[2]) - 0.5 * (-9 + 8.3)) < 0.02 && appOwn[2] === silent[2], `${(10 * (own[2] - app[2])).toFixed(3)} dB for half an octave`);
  }
  const again = await order({ net }), fresh = await makeVoice({ x: v.x.slice(), rate: v.rate, track: v.track, st: 6, pct: 10, net });
  T.check("the same order again, and for a copy of the recording: the same sound", same(again.pcm, a.pcm) && same(fresh.pcm, a.pcm));
  T.check("another seed: another breath, nothing else", (await order({ net, seed: 2 }).then((b) => apart(b.pcm, a.pcm))) > 1e-5);
  let pieces = 0, stop = false; const c = new MessageChannel(); c.port1.onmessage = () => { stop = true; c.port1.close(); };
  const long = said(48000, 6, [{ from: 0.1, to: 5.9, hz: 140 }]), gone = await makeVoice({ ...long, st: 6, pct: 10, net, cancelled: () => stop, onProgress: () => { if (++pieces === 2) c.port2.postMessage("a newer order"); } });
  T.check("a newer order that comes in meanwhile ends it: null", gone === null && pieces >= 2 && pieces < 6, `${pieces} pieces of about 12`);
  T.check("the next one knows nothing of it", (await makeVoice({ ...long, st: 6, pct: 10, net })).by === "maker");
  await net.close();
  const b = await whyNot(order({ net })); T.check("a network that is closed: no sound, and why", /closed/.test(b), b);
}

console.log("\nin parts: it can be heard while the rest is made");
{
  const net = await createMakerNet({ bytes: new Uint8Array(readFileSync(path.join(REPO, "tests/voice-preview/fixtures/maker-tiny.onnx"))), ort }), words = [{ from: 0.3, to: 0.7, hz: 130 }, { from: 0.8, to: 1.5, hz: 115, size: 0.6 }, { from: 2.3, to: 2.6, hz: 150 }, { from: 2.65, to: 3.1, hz: 140 }];
  /** An order in parts -> { r: its answer, parts, row: the parts put together, before: were the samples of every part the last word? } */
  const go = async (w, more = {}) => { const row = new Float32Array(w.x.length), parts = [], r = await makeVoice({ ...w, st: 6, pct: 10, net, onPart: (p) => { row.set(p.pcm, p.from); parts.push(p); }, ...more }), upTo = parts.length ? parts.at(-1).from + parts.at(-1).pcm.length : 0; if (r) row.set(r.pcm.subarray(upTo), upTo); return { r, parts, row, upTo }; }, limited = (y) => { const p = y.reduce((m, s) => Math.max(m, Math.abs(s)), 0); return p > 0.99 ? y.map((s) => s * (0.99 / p)) : y; };
  for (const rate of [16000, 44100, 48000, 96000]) {
    const w = said(rate, 3.4, words), { r, parts, row } = await go(w), again = await go(w), whole = await makeVoice({ ...w, st: 6, pct: 10, net }), first = readVoice({ ...w }).marks[0][0];
    T.check(`${rate} Hz: put together they are the finished sound, and that is the one that is made in one go`, same(row, r.pcm) && r.way === whole.way && apart(limited(r.pcm), whole.pcm) < 1e-9 && apart(r.gains, whole.gains) < 1e-6, apart(limited(r.pcm), whole.pcm).toExponential(1));
    T.check("... several, each where the one before ended; the last word is there before the last piece only if nothing is left", parts.length > 4 && parts.every((p, i) => p.from === (i ? parts[i - 1].from + parts[i - 1].pcm.length : 0) && p.n === w.x.length) && again.parts.filter((p) => p.pcm.length).length >= 4, again.parts.map((p) => p.pcm.length).join(" "));
    T.check("... once it is known which way up the voice is, already the first piece says something: up to the first word nothing is waited for", again.parts[0].pcm.length >= Math.floor(first) && same(again.row, again.r.pcm) && same(again.r.pcm, r.pcm));
  }
  const w = said(48000, 3.4, words), g = grains.reshape(w.x, 48000, readVoice(w).marks, 6, 10), { r, parts } = await go(w);
  T.check("how loud it will be is said from the first part on, always the same: the grain engine's sound", parts.every((p) => p.loud === loudness({ pcm: g, rate: 48000 }) && p.top === g.reduce((m, s) => Math.max(m, Math.abs(s)), 0)) && r.loud === parts[0].loud && r.top === parts[0].top && Math.abs(loudness(r.pcm && { pcm: r.pcm, rate: 48000 }) - r.loud) < 0.5, `${r.loud.toFixed(2)}, in the end ${loudness({ pcm: r.pcm, rate: 48000 }).toFixed(2)} LUFS`);
  T.check("the time to wait: never under nought, and nought once the last piece is through", parts.every((p) => p.wait >= 0 && Number.isFinite(p.wait)) && parts.at(-1).wait === 0);
  { // a network ten times slower: the wait that is said is about what comes
    const slow = { ...net, run: (c, m, F, o) => net.run(c, m, F, { ...o, onPiece: (...a) => { const end = performance.now() + 150; while (performance.now() < end); o.onPiece(...a); } }) }, came = [], t0 = performance.now(); await go(w, { net: slow, onPart: (p) => came.push({ at: performance.now() - t0, wait: 1000 * p.wait, upTo: p.from + p.pcm.length }) });
    const dry = came.filter((c, i) => came.slice(i + 1).some((d, k) => d.upTo > came[i + k].upTo && c.at + c.wait + came[i + k].upTo / 48 < d.at)); T.check("... who begins when it says so never runs dry", came.length > 4 && dry.length === 0, came.map((c) => `${c.at.toFixed(0)}+${c.wait.toFixed(0)}`).join(" ")); T.check("... and need not wait for the end", came[1].at + came[1].wait < came.at(-1).at, `${(came[1].at + came[1].wait).toFixed(0)} of ${came.at(-1).at.toFixed(0)} ms`);
  }
  const plain = await makeVoice({ ...w, st: 6, pct: 10, net }); T.check("who does not ask for parts gets none, and nothing is said of them", !("loud" in plain) && !("top" in plain));
  { const top = (y) => y.reduce((m, s) => Math.max(m, Math.abs(s)), 0), most = top(w.x), loud = { ...w, x: w.x.map((s) => (1.4 * s) / most) }, { r: a } = await go(loud), b = await makeVoice({ ...loud, st: 6, pct: 10, net }); T.check("nothing is done about peaks, which only the end of it knows; in one go it is, as ever", top(a.pcm) > 1 && Math.abs(top(b.pcm) - 0.99) < 1e-6, `${top(a.pcm).toFixed(2)}, ${top(b.pcm).toFixed(2)}`); }
  { // a network whose voice is all peaks: in the first two words, a click every .43 s in the place of the voice
    const clicks = { run: async (c, m, F, o) => { const out = new Float32Array(MAPS * BINS * F), pieces = piecesOf(o.wanted, F), upTo = (1.6 * 24000) / 256; for (let b = 0; b < BINS; b++) for (let f = 0; f < Math.min(F, upTo); f++) { out[b * F + f] = -1; if (f % 40 === 10) out[(4 * BINS + b) * F + f] = b % 2 ? -1 : 1; } if (o.onPiece) for (const i of pieces.keys()) o.onPiece(i + 1, pieces.length, out, i); return out; } };
    const { r: a, row } = await go({ ...w, x: w.x.slice() }, { net: clicks }), b = await makeVoice({ ...w, st: 6, pct: 10, net: clicks }), played = gainFor(a), top = (y, from, to) => y.subarray(from * 48000, to * 48000).reduce((m, s) => Math.max(m, Math.abs(s)), 0), raw = b.gains.map((d, i) => d - a.gains[i]);
    T.check("a stretch that would go over .99 as it is played is softer, all of it, until it goes to there, and at its ends it still goes over into what is around it", [[0.25, 0.75], [0.75, 1.55]].every(([p, q]) => Math.abs(top(a.pcm, p, q) * played - 0.99) < 1e-4) && raw[0] > 1 && raw[1] > 1 && same(row, a.pcm) && [0, 1].every((s) => { const L = readVoice(w).marks[s]; return [Math.ceil(L[0]), Math.floor(L.at(-1))].every((i) => Math.abs(a.pcm[i] - g[i]) < 1e-3 * played); }), `by ${raw.map((v) => v.toFixed(1)).join(", ")} dB`);
    const [p, q] = [a, b].map((r) => r.pcm.subarray(1.7 * 48000)), all = top(a.pcm, 1.7, 3.4) / top(b.pcm, 1.7, 3.4); T.check("... the others are what they were (in one go the limit for peaks makes all of it softer)", all > 1.1 && raw.slice(2).every((v) => Math.abs(v) < 1e-6) && apart(p, q.map((v) => v * all)) < 1e-6, all.toFixed(2)); }
  { // a stretch from the first sample on and one until the last; one word alone
    const edge = said(48000, 1.6, [{ from: 0, to: 0.6, hz: 130 }, { from: 0.9, to: 1.6, hz: 115 }]), a = await go(edge), one = said(48000, 1.4, [{ from: 0.3, to: 1.1, hz: 120 }]), b = await go(one);
    T.check("a voice from the first sample to the last; a single word", [[edge, a], [one, b]].every(([, q]) => same(q.row, q.r.pcm)) && apart(a.r.pcm, (await makeVoice({ ...edge, st: 6, pct: 10, net })).pcm) < 1e-9 && apart(b.r.pcm, (await makeVoice({ ...one, st: 6, pct: 10, net })).pcm) < 1e-9);
  }
  { // it is decided once for a recording, as soon as it is sure, and stays so whatever later orders would say by themselves
    const y = { ...w, x: w.x.slice() }, a = await go(y), kept = readVoice(y).way, z = { ...w, x: w.x.map((s) => -s) }, b = await go(z); T.check("which way up: kept with the recording; the recording turned over gives the sound turned over", kept === a.r.way && b.r.way === -a.r.way && apart(b.r.pcm.map((s) => -s), a.r.pcm) < 1e-6);
    readVoice(y).way = -kept; const c = await go(y); T.check("... what is kept is what counts", c.r.way === -kept && !same(c.r.pcm, a.r.pcm) && readVoice(y).way === -kept); T.check("... an order in one go decides for itself, and keeps nothing", (await makeVoice({ ...y, st: 6, pct: 10, net })).way === kept && readVoice(y).way === -kept);
    /** Goes through its pieces and has nothing to add: the plain vocoder, whose voice is clearly one way up or the other. */
    const plain = { run: async (c, m, F, o) => { const out = new Float32Array(MAPS * BINS * F), pieces = piecesOf(o.wanted, F); for (const i of pieces.keys()) o.onPiece(i + 1, pieces.length, out, i); return out; } }, voices = ({ parts: l }) => l.slice(1, -1).filter((p) => p.pcm.length).length;
    const clear = { ...w, x: w.x.slice() }, f = await go(clear, { net: plain }), short = said(48000, 2.6, [{ from: 0.3, to: 0.6, hz: 130 }, { from: 1.6, to: 1.85, hz: 120 }]), d = await go(short, { net: plain });
    T.check("... where it is sure after .6 s of voice, that is enough; with less voice only the end says it, and until then nothing but the quiet before the first word is sent", voices(f) >= 1 && voices(d) === 0 && same(d.row, d.r.pcm) && same(f.row, f.r.pcm), `${f.parts.map((p) => p.pcm.length).join(" ")}; ${d.parts.map((p) => p.pcm.length).join(" ")}`);
    { const y = { ...w, x: w.x.slice() }, l = [], asks = { run: async (c, m, F, o) => { const out = new Float32Array(MAPS * BINS * F), pieces = piecesOf(o.wanted, F); for (const i of pieces.keys()) { o.signal.throwIfAborted(); o.onPiece(i + 1, pieces.length, out, i); } return out; } }; let stop = false; const a = await go(y, { net: asks, cancelled: () => stop, onPart: (p) => { l.push(p); if (l.slice(1).some((q) => q.pcm.length)) stop = true; } }), kept = readVoice(y).way, b = await go(y, { net: plain }), c = await go(clear, { net: plain }), ends = (q) => q.parts.map((p) => p.from + p.pcm.length).join(" ");
      T.check("... kept as soon as it is known: an order that is given up then has said it for the next one, which comes in the parts of any later one", a.r === null && kept === f.r.way && ends(b) === ends(c) && ends(b) !== ends(f) && same(b.r.pcm, c.r.pcm), `${ends(b)}; the first one's ${ends(f)}`); }
    T.check("... and as long as it is not known, the time to wait is the time until the end", d.parts.length > 2 && f.r.way === (await makeVoice({ ...clear, st: 6, pct: 10, net: plain })).way);
    const hiss = whiteNoise(6 * 256 * 400, 9), unlike = { ...net, run: async (c, m, F, o) => net.run(c, m, F, { ...o, onPiece: (done, all, out, i) => { for (let k = 0; k < 4 * BINS * F; k++) out[k] = (Math.floor(k / (BINS * F)) % 2 ? 0 : -1); for (let k = 4 * BINS * F; k < 6 * BINS * F; k++) out[k] = 0.7 * hiss[k % hiss.length]; o.onPiece(done, all, out, i); } }) }, e = await go({ ...w, x: w.x.slice() }, { net: unlike }); T.check("... a voice that is like the recording neither way up: at the end, too", voices(e) === 0 && same(e.row, e.r.pcm), e.parts.map((p) => p.pcm.length).join(" "));
  }
  { // a word that ends right where a piece of the network does, a little before, a little after; the next one close behind it: what the low-passes need of the sound beyond its end is there or it has to wait
    const vocoder = { run: async (c, m, F, o) => { const out = new Float32Array(MAPS * BINS * F), pieces = piecesOf(o.wanted, F); if (o.onPiece) for (const i of pieces.keys()) o.onPiece(i + 1, pieces.length, out, i); return out; } }, bad = [], ways = new Set();
    for (const rate of [44100, 48000]) for (let long = 0.56; long < 0.595; long += 0.01) { const v = said(rate, 1.9, [{ from: 0.6, to: 0.6 + long, hz: 130 }, { from: 0.64 + long, to: 1.7, hz: 150 }]), one = await makeVoice({ ...v, st: 6, pct: 10, net: vocoder }); for (const time of ["the first", "a later"]) { const q = await go(v, { net: vocoder }), d = apart(q.r.pcm, one.pcm); if (d > 1e-9 || !same(q.row, q.r.pcm)) bad.push(`${rate} Hz, ${long.toFixed(2)} s, ${time} order: ${d.toExponential(1)}`); ways.add(q.parts.filter((p) => p.pcm.length).length); } }
    T.check("words that end where a piece of the network ends: the same sound as in one go", bad.length === 0 && Math.max(...ways) >= 3, bad.join("; ") || [...ways].join());
  }
  { // as long as nobody knows which way up the voice is, nothing of it can be heard before the end, and that is what has to be waited for. (Some .2 s a piece, each what it costs: the times are the clock's, so a computer that is busy with something else may miss it, and has three tries)
    const slow = { run: async (c, m, F, o) => { const out = new Float32Array(MAPS * BINS * F), pieces = piecesOf(o.wanted, F); for (const [i, p] of pieces.entries()) { const end = performance.now() + 4 * costOf(p.next - p.took, p.took === p.from); while (performance.now() < end); o.onPiece(i + 1, pieces.length, out, i); } return out; } }, tries = [];
    let holds = false;
    while (!holds && tries.length < 3) {
      const short = said(48000, 2.6, [{ from: 0.3, to: 0.6, hz: 130 }, { from: 1.6, to: 1.85, hz: 120 }]), came = [], first = readVoice(short).marks[0][0] / 48; await go(short, { net: slow, onPart: (p) => came.push([performance.now(), 1000 * p.wait]) });
      holds = came.length > 2 && came.slice(0, -1).every(([at, wait]) => at + wait + first >= came.at(-1)[0]); tries.push(came.map(([at, wait]) => `${(at - came[0][0]).toFixed(0)}+${wait.toFixed(0)}`).join(" "));
    }
    T.check("... the time to wait knows that, too", holds, tries.join("; "));
  }
  { let n = 0, stop = false; const c = new MessageChannel(); c.port1.onmessage = () => { stop = true; c.port1.close(); }; const a = await makeVoice({ ...w, st: 5, pct: 0, net, cancelled: () => stop, onPart: () => { if (++n === 2) c.port2.postMessage("a newer order"); } }); T.check("given up in the middle: no more parts, no sound", a === null && n >= 2 && n < 5, n); }
  await net.close();
}

console.log("\nwhat is known about a recording is kept");
{
  let asked = 0; const engine = { ...grains, pitchMarks: (...a) => { asked++; return grains.pitchMarks(...a); } }, x = v.x.slice(), net = stand(), go = (more = {}) => makeVoice({ ...v, x, engine, net, st: 4, pct: 7, ...more });
  const a = await go(), b = await go({ st: -3, pct: -16 }), c = await go();
  T.check("three orders: the pulses are looked for once, the recording is read once", asked === 1 && "recording" in a.ms && a.ms.recording > 5 * c.ms.recording && b.by === "maker" && same(a.pcm, c.pcm), `${a.ms.recording.toFixed(1)}, then ${c.ms.recording.toFixed(3)} ms`);
  await go({ track: Float32Array.from(v.track) }); T.check("another pitch line: read again", asked === 2);
  const y = v.x.slice(); readVoice({ ...v, x: y, engine }); await go({ x: y }); T.check("read ahead, while nobody waits: not again", asked === 3);
  const p = await go({ x: v.x.slice(), track: grains.pointsOf(v.track) }); T.check("the pitch as points: the same", same(p.pcm, a.pcm));
  const before = readVoice({ ...v, x, engine }), as44 = readVoice({ ...v, x, engine, rate: 44100 }), fresh = readVoice({ ...v, x: v.x.slice(), engine, rate: 44100 });
  T.check("the same samples at another rate are another recording", before.rate === 48000 && as44.rate === 44100 && as44.x24.length === fresh.x24.length && as44.x24.length !== before.x24.length && same(as44.x24, fresh.x24));
}

console.log("\nthe recording at 24 kHz");
for (const rate of [16000, 44100, 48000, 96000]) { // a voice, and a tone near the upper end of what the network makes; then one that must not come back mirrored at 12 kHz
  const w = said(rate, 0.6, [{ from: 0.1, to: 0.5, hz: 130 }]), tone = (hz) => w.x.map((s, i) => s + 0.05 * Math.sin((TWO_PI * hz * i) / rate));
  const size = (hz, at) => { const y = readVoice({ ...w, x: tone(hz) }).x24, n = y.length; let a = 0, b = 0, s = 0; for (let i = 0; i < n; i++) { const h = 0.5 - 0.5 * Math.cos((TWO_PI * i) / n), t = (TWO_PI * at * i) / 24000; a += h * y[i] * Math.cos(t); b += h * y[i] * Math.sin(t); s += h; } return db((2 * Math.hypot(a, b)) / s / 0.05); };
  const top = rate === 16000 ? 7400 : 11400, kept = size(top, top), mirrored = rate === 16000 ? -Infinity : size(12400, 11600);
  T.check(`${rate} Hz: whole up to ${top} Hz${rate === 16000 ? "" : ", gone at 12400"}`, Math.abs(kept) < 0.1 && mirrored < -45, `${kept.toFixed(2)} dB${rate === 16000 ? "" : `, ${mirrored.toFixed(0)} dB`}`);
}

console.log("\nwhat can go wrong ends without a sound, and says why");
{
  const bad = {
    "the network throws": () => ({ run: async () => { throw new Error("out of memory"); } }), "it never loaded": () => Promise.reject(new Error("voice maker: HTTP 404")),
    "it answers with what is no number": () => stand((F) => new Float32Array(MAPS * BINS * F).fill(NaN)), "it answers with something else": () => ({ run: async () => null }),
  };
  for (const [what, make] of Object.entries(bad)) { const why = await whyNot(order({ net: make() })); T.check(what, why.length > 3, why); }
  const net = stand(), quiet = { x: whiteNoise(48000, 3).map((s) => 0.01 * s), rate: 48000, track: new Float32Array(40) }, a = await whyNot(makeVoice({ ...quiet, st: 6, pct: 10, net }));
  T.check("nobody speaks: the network is not asked", a === "no voice" && net.asked === 0);
  const soon = await order({ net: new Promise((ok) => setTimeout(() => ok(net), 30)) }); T.check("a network that is still loading is waited for", soon.by === "maker" && net.asked === 1);
}

console.log("\na network that never comes, orders given up, a page that throws");
{
  const never = new Promise(() => {}), late = (s) => new Promise((ok) => setTimeout(() => ok("still waiting"), 1000 * s)), net = stand();
  const a = await Promise.race([whyNot(order({ net: never, wait: 0.2 })), late(5)]);
  T.check("the download stands still: it ends after the set time, and says why", /not here yet/.test(a), a);
  let stop = false; setTimeout(() => { stop = true; }, 300);
  const t = performance.now(), b = await Promise.race([order({ net: never, wait: 60, cancelled: () => stop }), late(5)]);
  T.check("given up while it waits: null, soon", b === null && performance.now() - t < 1500, `${(performance.now() - t).toFixed(0)} ms${b === null ? "" : `, ${b}`}`);
  T.check("the network comes after all: the next order has it", (await order({ net: new Promise((ok) => setTimeout(() => ok(net), 100)), wait: 5 })).by === "maker");

  // given up at the start, by a message that came while the grain engine worked, and right after the network came
  const yes = () => true;
  T.check("given up before it began: null whatever was asked for, nobody asked", (await Promise.all([order({ net, cancelled: yes }), order({ net: null, cancelled: yes }), order({ st: 0, pct: 0, cancelled: yes })])).every((r) => r === null) && net.asked === 1);
  let inputs = 0, gone = false; const engine = { ...grains, newMarks: (...q) => { inputs++; return grains.newMarks(...q); } }, c = new MessageChannel(); c.port1.onmessage = () => { gone = true; c.port1.close(); }; c.port2.postMessage("a newer order");
  T.check("a newer order that came while the grain engine worked: null, the inputs are not made", await order({ net, engine, cancelled: () => gone }) === null && inputs === 0 && net.asked === 1);

  // as the page does it: a newer order gives the older ones up
  let newest = 0; const now = (st) => { const mine = ++newest; return order({ net, st, cancelled: () => mine !== newest }); }, all = await Promise.all([now(2), now(4), now(6)]);
  T.check("three orders at once, each giving up the one before: one sound, one run of the network", all[0] === null && all[1] === null && same(all[2].pcm, (await order({ net: stand() })).pcm) && net.asked === 2);

  const print = console.error, printed = []; console.error = (...q) => printed.push(q); // the page's own function fails: the sound is not lost, and the network is not blamed
  const tiny = await createMakerNet({ bytes: new Uint8Array(readFileSync(path.join(REPO, "tests/voice-preview/fixtures/maker-tiny.onnx"))), ort }), sound = await order({ net: tiny });
  const p = await order({ net: tiny, onProgress: () => { throw new Error("postMessage failed"); } }).catch((e) => e); console.error = print; await tiny.close();
  T.check("onProgress throws: the finished sound all the same, the error printed", p.by === "maker" && same(p.pcm, sound.pcm) && printed.length >= 1 && printed.every((s) => /postMessage failed/.test(s.at(-1)?.message)), p.by ?? p.message);
}

console.log("\nother rates");
for (const rate of [16000, 44100, 96000]) {
  const w = said(rate, 1.2, [{ from: 0.1, to: 0.5, hz: 130 }, { from: 0.7, to: 1.1, hz: 115 }]), g = grains.reshape(w.x, rate, readVoice({ ...w, network: false }).marks, 4, -7), a = await makeVoice({ ...w, st: 4, pct: -7, net: stand() }), from = Math.round(0.15 * rate), to = Math.round(0.45 * rate), top = Math.min(10000, 0.45 * rate);
  const parts = [[100, 1000], [1000, 3000], [3000, top]].map(([lo, hi]) => 10 * Math.log10(band(a.pcm, rate, from, to, lo, hi) / band(g, rate, from, to, lo, hi)));
  T.check(`${rate} Hz: pitch as ordered, the grain engine's level in every band, as loud, as long`, a.by === "maker" && Math.abs(12 * Math.log2(pitchOf(a.pcm, rate, 130 * 2 ** (1 / 3), 0.15, 0.45) / 130) - 4) < 0.1 && Math.abs(db(rms(a.pcm) / rms(w.x))) < 0.1 && a.pcm.length === w.x.length && finite(a.pcm) && parts.every((p) => Math.abs(p) < 4), `${parts.map((p) => p.toFixed(1)).join(", ")} dB under 1, 3 and ${top / 1000} kHz`);
}

for (const rate of [16000, 44100, 48000, 96000]) { // a network that gives the recording back: joined to the recording it must be the recording, or something lies at another moment
  const w = said(rate, 0.8, [{ from: 0.1, to: 0.7, hz: 130 }]), { marks: M, x24 } = readVoice(w), a = join(w.x, rate, x24, M, 0), d = db(rms(a.pcm.map((s, i) => s - w.x[i])) / rms(w.x));
  T.check(`${rate} Hz: there and back is the recording`, d < -60 && a.way === 1 && Math.abs(a.gains[0]) < 0.01, `${d.toFixed(0)} dB`);
}

T.done();
