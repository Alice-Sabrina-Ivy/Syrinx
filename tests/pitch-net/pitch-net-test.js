// src/pitch-net/pitch-net.js as the app uses it: the right pitch at the right time (with weights put together by hand, pitch-test-lib.js), any chunk size and
// sample rate, streams side by side, silence, clipping and broken samples, and what it says to a weight file that is damaged or does not fit.
import { createPitchNet, instantiatePitch, loadPitchKernel, pitchDataBytes, readPitchNet, STEP_S } from "../../src/pitch-net/pitch-net.js";
import { createSincResampler } from "../../src/resonance-lab/sinc-resampler.js";
import { resonanceNet } from "../net-kernel/net-test-lib.js";
import { blankNet, CLIPS, DECODER, file, handNet, HOP, kernel, makeChecker, noise, pitchFile, randomNet, SHAPE, thrown, tone, wav16, weightFile } from "./pitch-test-lib.js";

const T = makeChecker(), module = await kernel(), hand = pitchFile(handNet()), small = { stem: [8, 16, 8, 24], d: 64, dil: [1, 3] }, wild = pitchFile(randomNet(small, 3)).file;
const make = (rate = 16000, f = hand.file, most) => createPitchNet(module, f, rate, most);
/** the whole of x through net in chunks of `size` samples, the first one of `first` */
function run(net, x, size = x.length, first = size) { const out = []; for (let i = 0, n = first; i < x.length; i += n, n = size) out.push(...net.push(x.subarray(i, i + n))); return out; }
const values = (steps) => steps.flatMap((s) => s.line), cents = (a, b) => 1200 * Math.log2(a / b), plain = (steps) => JSON.stringify(steps);
const finite = (steps) => steps.every((s) => [s.t, ...s.line.flatMap((v) => [v.t, v.conf, v.hz ?? 0]), s.early?.hz ?? 0].every(Number.isFinite) && s.line.every((v) => (v.hz !== null) === (v.conf >= 0.5) && (v.hz === null) === (v.regular === null) && (v.hz === null || (v.hz >= 25 && v.hz <= 700))));

console.log("pitch and time");
for (const rate of [16000, 44100, 48000, 96000]) {
  const hz = (t) => (t < 0.5 || t >= 2.5 ? 0 : 110 * 2 ** ((t - 0.5) / 2)), S = run(make(rate), tone(rate, 3, hz), Math.round(rate / 40)), V = values(S); // an octave up in two seconds
  const inside = V.filter((v) => v.t > 0.65 && v.t < 2.4), wrong = inside.filter((v) => !v.hz || Math.abs(cents(v.hz, hz(v.t))) > 100).length, mean = inside.reduce((a, v) => a + (v.hz ? cents(v.hz, hz(v.t)) : 0), 0) / inside.length;
  const quiet = V.filter((v) => v.t < 0.4 || v.t > 2.62), early = S.filter((s) => s.early && s.early.t > 0.7 && s.early.t < 2.4);
  // the window's middle is 40 ms old, the hand-made network says the same for all moments: a value for 90 ms ago is ahead by the glide of 50 ms (30 cents), then corrected toward the spectrum of its own moment
  T.check(`${rate} Hz: a voice gliding from 110 to 220 Hz`, inside.length > 130 && wrong === 0 && Math.abs(mean) < 30, `${inside.length} values, ${wrong} off by over a semitone, mean ${mean.toFixed(1)} cents`);
  T.check(`${rate} Hz: nothing in the silence around it; early answers`, quiet.length > 30 && quiet.every((v) => v.hz === null) && early.length > 50 && early.every((s) => Math.abs(cents(s.early.hz, hz(s.early.t))) < 100), `${quiet.length} values, ${early.length} early`);
  T.check(`${rate} Hz: every 12.5 ms one value, ${S.length} steps`, S.length === Math.floor(V.length / 2) && V.every((v, i) => i === 0 || Math.abs(v.t - V[i - 1].t - STEP_S / 2) < 1e-9) && S.every((s) => Math.abs(s.t - s.line[0].t - 0.09) < 1e-9 && (!s.early || Math.abs(s.t - s.early.t - 0.0525) < 1e-9)));
}
{
  const x = tone(48000, 2, () => 150), a = run(make(48000), x, 1200), net = make(48000), b = [];
  for (let i = 0; i < x.length; i += 1200) b.push(...net.push(x.subarray(i, i + 1200), 1000 + (i + 1200) / 48000));
  T.check("times on the clock of the pushed chunks", b.length === a.length && b.every((s, k) => Math.abs(s.t - a[k].t - 1000) < 1e-6 && s.line[0].hz === a[k].line[0].hz));
  // fed so finely that a push makes at most one 16 kHz sample, a step's t is the end of the sample that completed it; so a click has a place on the steps' clock
  const clicks = [16000, 44100, 48000].map((rate) => {
    const net = make(rate), n = Math.floor(rate / 16000), at = Math.round(0.1534 * rate), y = new Float32Array(Math.round(0.3 * rate)), out = [], first = []; let p = 0; y[at] = 1;
    for (let i = 0; i < y.length; i += n) { const S = net.push(y.subarray(i, i + n), 100 + (i + n) / rate); out.push(...net.x16); if (S.length) first.push(S[0].t - out.length / 16000); }
    out.forEach((v, i) => { if (Math.abs(v) > Math.abs(out[p])) p = i; });
    const [l, m, r] = [out[p - 1], out[p], out[p + 1]].map(Math.abs), top = p + (0.5 * (l - r)) / (l - 2 * m + r); return first.length < 5 ? NaN : 1000 * Math.max(...first.map((f) => Math.abs(f + top / 16000 - 100 - at / rate)));
  });
  T.check("a click at its own time by the steps' clock, at 16, 44.1 and 48 kHz", clicks.every((ms) => ms < 0.1), clicks.map((ms) => `${ms.toFixed(3)} ms`).join(", "));
  const ages = (net, rate) => { const n = Math.floor(rate / 40), z = new Float32Array(n), A = []; for (let i = 1; i <= 60; i++) for (const s of net.push(z, 500 + (i * n) / rate)) A.push(500 + (i * n) / rate - s.t); return A; };
  T.check("after reset() the clock is a new stream's: the steps are as old as those of a new instance", [16000, 44100, 48000].every((rate) => { const used = make(rate), z = new Float32Array(Math.floor(rate / 40)); for (let i = 1; i <= 400; i++) used.push(z, (i * z.length) / rate); used.push(z.subarray(0, 333), 11); used.reset(); const A = ages(used, rate), B = ages(make(rate), rate); return A.length === B.length && A.length > 50 && A.every((v, i) => Math.abs(v - B[i]) < 1e-9); }));
  const holed = make(48000), long = thrown(() => { for (let i = 0; i < 48000; i += 1200) holed.push(x.subarray(i, i + 1200), (i + 1200) / 48000); holed.push(new Float32Array(14400), 1.3); }), after = []; for (let i = 0; i < 24000; i += 1200) after.push(...holed.push(x.subarray(i, i + 1200), 1.3 + (i + 1200) / 48000));
  T.check("a chunk that is too long is refused, and the steps after it have the right times", /at most 12000/.test(long) && after.length === 20 && Math.abs(after.at(-1).t - 1.798) < 1e-9, `${long}; the last step ends at ${after.at(-1).t.toFixed(3)} s`);
  const waits = [16000, 48000, 96000, 44100].map((rate) => { const net = make(rate), n = Math.floor(rate / 40), y = tone(rate, 1.5, () => 150); let most = 0, missing = 0; for (let i = 0, k = 0; i + n <= y.length; i += n, k++) { const S = net.push(y.subarray(i, i + n), (i + n) / rate); if (S.length) most = Math.max(most, (i + n) / rate - S[0].t); else if (k > 2) missing++; } return [most * 1000, missing]; });
  T.check("the app's chunks: a step with every chunk, made of sound up to 2 ms before the chunk's end", waits.slice(0, 3).every(([ms, missing]) => ms < 2.1 && missing === 0), waits.slice(0, 3).map(([ms]) => `${ms.toFixed(2)} ms`).join(", "));
  T.check("... at 44.1 kHz a chunk is 0.2 samples short of a step: up to one chunk more", waits[3][0] < 27.1 && waits[3][1] <= 1, `${waits[3][0].toFixed(2)} ms`);
  const uneven = values(run(make(16000, pitchFile(handNet(), { regularBelow: 0.01 }).file), tone(16000, 1, () => 150))).filter((v) => v.hz), even = values(a).filter((v) => v.hz);
  T.check("regular: roughness against the file's limit", even.length > 100 && even.every((v) => v.regular === true) && uneven.length > 50 && uneven.every((v) => v.regular === false));
  const lines = [[150, 3]], on = make(16000, pitchFile(handNet(), { decoder: { ...DECODER, veto: true } }).file), off = make(), y = tone(16000, 1, () => 150);
  T.check("a known hum line is left out only when the decoder has veto", on.push(y, 1, lines).every((s) => s.line.every((v) => v.hz === null)) && off.push(y, 1, lines).at(-1).line[0].hz !== null);
}

console.log("\nchunks, rates, neighbours");
const speech = Float32Array.from(CLIPS.flatMap((c) => [...wav16(c).subarray(0, 32000)]));
for (const [name, f] of [["hand-made", hand.file], ["random", wild]]) {
  const whole = plain(run(make(16000, f), speech));
  T.check(`${name} weights: chunks of 1, 7, 160, 400, 401, 2048, 4000 samples, also after odd first ones: the same line bit for bit`, [[1], [7], [160, 3], [400], [401, 1], [2048, 399], [4000, 1999]].every(([n, first]) => plain(run(make(16000, f), speech.subarray(0), n, first ?? n)) === whole));
}
for (const rate of [44100, 48000, 96000]) {
  const x = tone(rate, 1.5, (t) => 120 + 40 * t), net = make(rate, wild), whole = plain(run(net, x, Math.round(rate / 40))), slow = createSincResampler(rate, 16000), same = []; net.reset();
  for (let i = 0; i < x.length; i += 1024) { const c = x.subarray(i, i + 1024); net.push(c); const w = slow(c.slice()); same.push(net.x16.length === w.length && w.every((v, j) => Math.abs(v - net.x16[j]) < 1e-6)); }
  T.check(`${rate} Hz: chunk sizes do not matter; x16 is what sinc-resampler.js gives`, same.every(Boolean) && [128, 441, 480, 997, 8192].every((n) => { net.reset(); return plain(run(net, x, n, (n * 7) % 113 || n)) === whole; }), `${same.length} chunks`);
}
{
  const x = speech.subarray(0, 48000), y = noise(48000, 0.3, 5), alone = [plain(run(make(16000, wild), x)), plain(run(make(), y))], a = make(16000, wild), b = make(), A = [], B = [];
  for (let i = 0; i < x.length; i += 320) { A.push(...a.push(x.subarray(i, i + 320))); B.push(...b.push(y.subarray(i, i + 320))); }
  T.check("two streams with different weights in turn: bit for bit what each gives alone", plain(A) === alone[0] && plain(B) === alone[1]);
  a.push(y.subarray(0, 777)); a.reset(); T.check("reset(): a new stream, also in the middle of a step", plain(run(a, x)) === alone[0]);
  T.check("a chunk of nothing", a.push(new Float32Array(0)).length === 0);
}

console.log("\nsilence and broken sound");
for (const [name, f] of [["hand-made", hand.file], ["random", wild]]) {
  const net = make(16000, f), size = net.bytes(), S = run(net, new Float32Array(60 * 16000), 400);
  T.check(`${name} weights: a minute of digital zeros`, S.length === 2397 && finite(S) && (f === wild || values(S).every((v) => v.hz === null)));
  const loud = run(net, noise(5 * 16000, 1e-7, 9), 400), clip = tone(16000, 3, () => 180, 30).map((v) => Math.max(-1, Math.min(1, v))), C = run(net, clip, 400);
  T.check(`${name} weights: then a floor of 1e-7, then a clipped voice`, finite(loud) && finite(C) && (f === wild || (values(loud).every((v) => v.hz === null) && values(C).slice(20).every((v) => v.hz && Math.abs(cents(v.hz, 180)) < 15))));
  const bad = tone(16000, 2, () => 180), odd = [NaN, Infinity, -Infinity, 1e30, -1e38, 1e-42, 0]; for (let i = 0; i < bad.length; i += 37) bad[i] = odd[(i / 37) % odd.length];
  T.check(`${name} weights: samples that are no numbers or far too large`, finite(run(net, bad, 333)));
  T.check(`${name} weights: afterwards the line is there again, and the memory has not grown`, finite(run(net, speech, 512)) && (f === wild || values(run(net, tone(16000, 1, () => 180))).slice(-20).every((v) => Math.abs(cents(v.hz ?? 1, 180)) < 5)) && net.bytes() === size, `${(size / 1e6).toFixed(1)} MB`);
}
T.check("a resampler's stream with broken samples", (() => { const net = make(48000), bad = tone(48000, 2, () => 180); bad[30000] = NaN; bad[30001] = Infinity; const S = run(net, bad, 1200); return finite(S) && values(S).slice(-20).every((v) => v.hz && Math.abs(cents(v.hz, 180)) < 5); })());

{
  // under the range of 32-bit floats a processor is several times slower; whether sound so faint is left out shows in what comes of it, on any computer
  const raw = instantiatePitch(module, readPitchNet(wild)), buffer = raw.memory.buffer, hop = new Float32Array(buffer, raw.sound(), HOP), power = new Float32Array(buffer, raw.scores() + 4 * 910, 513), voice = tone(48000, 0.2, () => 180), net = make(48000);
  const left = (level) => { raw.reset(); hop.set(tone(16000, 0.025, () => 180, level)); raw.features(); const a = power.some((v) => v !== 0); net.reset(); net.push(voice.map((v) => v * 10 * level)); return [a, net.x16.some((v) => v !== 0)]; };
  T.check("sound under -240 dB is silence, in the filter and in the features; at -200 dB it is not", left(1e-10).every(Boolean) && !left(1e-14).some(Boolean) && !left(1e-39).some(Boolean));
}

console.log("\nweight files that are damaged or do not fit");
const good = hand.file, { head, data } = readPitchNet(good), says = (name, f, words) => { const m = thrown(f); T.check(name, m !== null && words.test(m), m ?? "accepted"); };
const H = (o) => () => createPitchNet(module, weightFile({ ...head, ...o }, data), 16000), shaped = (o) => H({ shape: { ...head.shape, ...o } });
T.check("a good one, also from an ArrayBuffer and from the middle of another one", data.length === pitchDataBytes(head.shape, head.tables) && readPitchNet(good.slice().buffer).data.length === data.length && make(16000, new Uint8Array([9, 9, 9, ...good]).subarray(3)).push(tone(16000, 1, () => 150)).at(-1).line[0].hz > 0);
says("an HTML page instead", () => readPitchNet(new TextEncoder().encode("<!doctype html><title>404</title>")), /not a SYXNET01 file/);
says("cut short", () => readPitchNet(good.subarray(0, good.length - 100)), /bytes, its header says/);
says("something behind it", () => readPitchNet(new Uint8Array([...good, 0, 0, 0, 0])), /bytes, its header says/);
says("the resonance network's file", () => readPitchNet(resonanceNet().file), /not a pitch network/);
for (const [name, f, words] of [
  ["no header fields", () => readPitchNet(weightFile({}, data)), /not a pitch network/], ["steps of 20 ms", H({ input: { sampleRate: 16000, hop: 320 } }), /steps of 320 samples/], ["another sample rate", H({ input: { sampleRate: 8000, hop: 400 } }), /at 8000 Hz/],
  ["another map", shaped({ channels: 43 }), /shape\.channels is 43/], ["six moments", shaped({ heads: 6 }), /shape\.heads is 6/], ["another width", shaped({ d: 48 }), /a network of this shape has/], ["width 40", shaped({ d: 40 }), /multiple of 16/],
  ["width as a text", shaped({ d: "32" }), /multiple of 16/], ["three stem layers", shaped({ stem: [8, 8, 8] }), /four widths/], ["stem width 12", shaped({ stem: [8, 12, 8, 8] }), /four widths in steps of 8/], ["no blocks", shaped({ dil: [] }), /dilation of 1 to 1024/],
  ["one block more", shaped({ dil: [1, 2, 4] }), /a network of this shape has/], ["a dilation that would need gigabytes", shaped({ dil: [1, 2e8] }), /dilation of 1 to 1024/], ["no table sizes", H({ tables: undefined }), /tables\.spectrumL/],
  ["tables of other sizes", H({ tables: { ...head.tables, lags: head.tables.lags + 4, spectrumS: head.tables.spectrumS - 20 } }), /tables point outside/], ["no decoder", H({ decoder: undefined }), /decoder\.jump/], ["a decoder setting missing", H({ decoder: { ...DECODER, pull: undefined } }), /decoder\.pull/],
  ["no limit for regular", H({ regularBelow: undefined }), /regularBelow/],
]) says(name, f, words);
says("one weight that is no number, wherever it is", () => { for (const at of [0, 4 * 3000, data.length - 4, data.length - 4 * 400]) { const d = data.slice(); new DataView(d.buffer).setFloat32(at, NaN, true); if (thrown(() => readPitchNet(weightFile(head, d))) === null) return; } throw new Error("all refused"); }, /all refused/);
says("weights that lead to no numbers", () => { const n = handNet(); n.k2.b.fill(3e38); n.out.b.fill(3e38); make(16000, pitchFile(n).file); }, /gives no numbers/);
says("scores that turn into no numbers with the first voice: an error, not a line", () => { const n = handNet(); n.k2.w.fill(0); for (let m = 0; m < 5; m++) n.k2.w[8 * m] = 1e38; const net = make(16000, pitchFile(n).file); net.push(new Float32Array(16000)); net.push(tone(16000, 1, () => 150)); }, /output is not a number/);
says("a row too large for 32-bit sums", () => { const n = blankNet({ stem: [8, 8, 8, 128], d: 16, dil: [1] }); n.lin.q.fill(127); make(16000, pitchFile(n).file); }, /too large for the kernel's sums/);
T.check("the network of the plan: bytes for 1,572,087 weights", pitchDataBytes(SHAPE, head.tables) === 2504748);
{
  const never = (u, { signal } = {}) => new Promise((_, no) => signal?.addEventListener("abort", () => no(signal.reason))), alive = setTimeout(() => {}, 5000);
  const m = await loadPitchKernel(never, 30).then(() => "loaded", (e) => String(e.message)); clearTimeout(alive); T.check("no answer from the server: an error after the time limit", /timeout|timed out/i.test(m), m);
  const wasm = file("src/net-kernel/pitch.wasm"), ok = await loadPitchKernel(async () => new Response(wasm, { headers: { "Content-Type": "application/wasm" } })); T.check("loadPitchKernel()", createPitchNet(ok, good, 48000).push(new Float32Array(4800)).length === 1);
}
T.done();
