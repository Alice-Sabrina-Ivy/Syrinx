// pitch-net.js — the app's own pitch network, live: sound in, two values of the pitch line per 25 ms out. The work is done in one
// WebAssembly module (net-kernel/pitch.wasm, scripts/net-kernel/pitch.c: resampler, features, network, and the path through its scores).
// Synchronous; no worker, no loading of weights and no display rules here.
//
//   const module = await loadPitchKernel();                      once
//   const net = createPitchNet(module, bytes, sampleRate);       bytes: a weight file (scripts/net-kernel/pack_pitch.py)
//   for (const s of net.push(samples, endTime)) ...              any chunk size; 0, 1 or more steps
//     s: { t, line: [{ t, hz, conf, regular }, { ... }], early: { t, hz } | null }
//        s.t      the end of the newest sound this step used
//        line     two moments, 90 and 77.5 ms before s.t: hz is null where there is no pitch, exactly when conf < 0.5; regular: do the pulses of the
//                 folds come evenly (false in creak; null without a pitch)
//        early    (the page does not use it) a first answer for 52.5 ms before s.t, where the network is sure already. It is NOT checked against hum lines (as in the study's decode.py):
//                 whoever draws it while a hum is known has to leave it out there
//     All times are on the clock of endTime = the time of the last sample pushed (the capture chunk's contextTime); without it they count
//     from the first sample. The first three steps of a stream give nothing.
//
// The sound must be the microphone's own, before any hum filter: the network was trained on that. When another network runs in the same thread, it
// can read net.x16, the 16 kHz samples of the last push, instead of filtering the same sound again.
import { compileModule, kernelResampler, LOAD_LIMIT_MS, openWeightFile } from "../net-kernel/net-kernel.js";

export const STEP_S = 0.025;
const AGO_S = [0.09, 0.0775, 0.0525]; // how far before the step's end its two values and the early answer lie
const RATE = 16000, HOP = 400, MOMENTS = 5, HUM_LINES = 16;
const FIXED = { rows: 180, channels: 44, side: 60, heads: MOMENTS }; // what pitch.c makes and reads
const DECODER = ["jump", "limit", "voice", "offset", "pull"]; // in path()'s order
const TABLES = { spectrumL: 290 * 1028, spectrumS: 290 * 516, lags: 180 * 64 }; // most values each can have
const MOST_WIDTH = 4096, MOST_STEM = 512, MOST_BLOCKS = 64, MOST_DILATION = 1024;
const isCount = (n, most) => Number.isInteger(n) && n > 0 && n <= most;

/** What the data of a network of this shape is made of, in pitch.c's order: tables, four convolutions, first dense layer, blocks, output layer, direct path. [kind, how many] each */
export function pitchLayout({ stem, d, dil }, { spectrumL, spectrumS, lags }) {
  const outs = MOMENTS * 180 + MOMENTS + 1, conv = (i, o, n) => [["float", n * i * o + 3 * o]], dense = (inp, out) => [["float", out], ["byte", inp * out], ["float", out]];
  return [
    ["float", 47 + 63 + 31 + 4 * 63 + 40 + 1024 + 640 + 384 + 3 * 280 + 1028 + 516], ["int", 2 * 290], ["float", spectrumL], ["int", 2 * 290], ["float", spectrumS], ["int", 180 + lags], ["float", 4 * lags], ["int", 16 + 15],
    ...conv(FIXED.channels, stem[0], 1), ...conv(stem[0], stem[1], 15), ...conv(stem[1], stem[2], 15), ...conv(stem[2], stem[3], 15), ...dense(23 * stem[3] + FIXED.side, d),
    ...dil.flatMap(() => [["float", 6 * d], ...dense(d, 2 * d), ...dense(d, d)]), ["float", outs * d + outs], ...conv(stem[0], 8, 15), ["float", 8 * MOMENTS + MOMENTS],
  ];
}
/** a part's length in bytes: whole numbers of 8 bits are filled up to four bytes */
const sizeOf = ([kind, n]) => (kind === "byte" ? Math.ceil(n / 4) * 4 : 4 * n);
/** Bytes of data for a pitch network of this shape. */
export const pitchDataBytes = (shape, tables) => pitchLayout(shape, tables).reduce((n, part) => n + sizeOf(part), 0);

/** A weight file (ArrayBuffer or Uint8Array) -> { head, data }; throws in words when anything about it is off. */
export function readPitchNet(file) {
  const no = (why) => { throw new Error(`pitch weight file: ${why}`); }, { head, data } = openWeightFile(file), s = head?.shape;
  if (head?.kind !== "pitch" || !s) no("not a pitch network");
  for (const k in FIXED) if (s[k] !== FIXED[k]) no(`shape.${k} is ${s[k]}, this app makes ${FIXED[k]}`);
  if (head.input?.sampleRate !== RATE || head.input.hop !== HOP) no(`steps of ${head.input?.hop} samples at ${head.input?.sampleRate} Hz, this app makes ${HOP} at ${RATE}`);
  if (!Array.isArray(s.stem) || s.stem.length !== 4 || !s.stem.every((n) => isCount(n, MOST_STEM) && n % 8 === 0)) no(`the stem needs four widths in steps of 8, up to ${MOST_STEM}, not ${JSON.stringify(s.stem)}`);
  if (!isCount(s.d, MOST_WIDTH) || s.d % 16) no(`the width d must be a multiple of 16 up to ${MOST_WIDTH}, not ${s.d}`);
  if (!Array.isArray(s.dil) || !s.dil.length || s.dil.length > MOST_BLOCKS || !s.dil.every((n) => isCount(n, MOST_DILATION))) no(`needs a dilation of 1 to ${MOST_DILATION} for each of up to ${MOST_BLOCKS} blocks, not ${JSON.stringify(s.dil)}`);
  for (const k in TABLES) if (!isCount(head.tables?.[k], TABLES[k])) no(`tables.${k} is ${head.tables?.[k]}`);
  for (const k of DECODER) if (!Number.isFinite(head.decoder?.[k])) no(`decoder.${k} is ${head.decoder?.[k]}`);
  if (!(head.regularBelow > 0)) no(`regularBelow is ${head.regularBelow}`);
  const want = pitchDataBytes(s, head.tables);
  if (data.length !== want) no(`${data.length} bytes of data, a network of this shape has ${want} (${JSON.stringify(s)})`);
  let at = 0;
  for (const part of pitchLayout(s, head.tables)) {
    if (part[0] === "float" && !new Float32Array(new Uint8Array(data.subarray(at, at + 4 * part[1])).buffer).every(Number.isFinite)) no("it has weights that are not numbers");
    at += sizeOf(part);
  }
  return { head, data };
}

/** The compiled module (one is enough for any number of instances). */
export function loadPitchKernel(fetchFn = globalThis.fetch, limitMs = LOAD_LIMIT_MS) {
  return compileModule(new URL("../net-kernel/pitch.wasm", import.meta.url), "pitch.wasm", fetchFn, limitMs);
}

/** An instance of the module with this network and its decoder settings in it: the raw calls, for createPitchNet() and the tests. */
export function instantiatePitch(module, { head: { shape: { stem, d, dil }, tables, decoder }, data }) {
  const x = new WebAssembly.Instance(module, {}).exports;
  try {
    const at = x.alloc(data.length), dp = x.alloc(4 * dil.length); // first: they may grow the memory, which replaces its buffer
    new Uint8Array(x.memory.buffer, at, data.length).set(data);
    new Int32Array(x.memory.buffer, dp, dil.length).set(dil);
    const used = x.init(...stem, d, dil.length, dp, tables.spectrumL, tables.spectrumS, tables.lags, at);
    if (used === -1) throw new Error("pitch weight file: a row of weights is too large for the kernel's sums (pack_pitch.py scales it down)");
    if (used === -3) throw new Error("pitch weight file: its tables point outside of the data");
    if (used !== data.length) throw new Error(`pitch weight file: the kernel read ${used} of ${data.length} bytes`);
  } catch (err) {
    if (err instanceof WebAssembly.RuntimeError) throw new Error("not enough memory for the network", { cause: err });
    throw err;
  }
  x.path(...DECODER.map((k) => decoder[k]));
  return x;
}

/** module: loadPitchKernel()'s; bytes: a weight file, or what readPitchNet() made of it; maxChunk: the most samples per push. */
export function createPitchNet(module, bytes, sampleRate, maxChunk = Math.ceil(sampleRate / 4)) {
  const net = bytes?.head ? bytes : readPitchNet(bytes), { head } = net, x = instantiatePitch(module, net);
  const chunk = Math.floor(sampleRate * STEP_S), resample = sampleRate === RATE ? (c) => c : kernelResampler(x, sampleRate, Math.max(maxChunk, chunk));
  // The resampler keeps the last 2 ms back until more sound comes. A step that began with the stream would therefore wait for a whole chunk more
  // whenever chunks are 25 ms long, so the stream begins with that much silence.
  const late = sampleRate === RATE ? 0 : HOP - resample(new Float32Array(chunk)).length;
  // the memory grows no more from here on
  const mem = x.memory.buffer, sound = new Float32Array(mem, x.sound(), HOP), scores = new Float32Array(mem, x.scores(), MOMENTS * 182), lines = new Float64Array(mem, x.hum(), 2 * HUM_LINES), veto = !!head.decoder.veto;
  let have = 0, heard = 0, step = 0, x16 = new Float32Array(0), post = null; // heard: samples at the capture rate; post: what decode() writes
  // asked of the scores, not of the line: the decoder would make an ordinary-looking pitch of scores that are no numbers
  const areNumbers = () => { let sum = 0; for (let i = 0; i < scores.length; i++) sum += scores[i]; return Number.isFinite(sum); };
  x.features(); x.step();
  if (!areNumbers()) throw new Error("pitch weight file: the network gives no numbers");

  const setHum = (hum) => { const n = Math.min(hum.length, HUM_LINES); for (let i = 0; i < n; i++) { lines[2 * i] = hum[i][0]; lines[2 * i + 1] = hum[i][1]; } return n; };

  const live = {
    head,
    /** samples at the capture rate; endTime: the time of the last one; hum: [[Hz, tolerance], ...] of the hum lines known now, only for a decoder with veto */
    push(samples, endTime, hum = null) {
      x16 = resample(samples); heard += samples.length; // in this order: a chunk that is refused as too long was not heard, and must not shift the clock
      const start = (endTime ?? heard / sampleRate) - heard / sampleRate, steps = []; // start: the time of the stream's first sample
      for (let i = 0; i < x16.length;) {
        const n = Math.min(HOP - have, x16.length - i);
        sound.set(x16.subarray(i, i + n), have); i += n; have += n;
        if (have < HOP) break;
        have = 0; x.features(); x.step();
        if (!areNumbers()) throw new Error("the pitch network's output is not a number");
        const p = x.decode(veto && hum ? setHum(hum) : 0), t = start + (++step * HOP - late) / RATE;
        if (!p) continue;
        post ??= new Float64Array(mem, p, 5);
        const [hz0, conf0, hz1, conf1, early] = post, even = scores[181] < head.regularBelow;
        const value = (i, hz, conf) => ({ t: t - AGO_S[i], hz: hz || null, conf, regular: hz ? even : null });
        const line = [value(0, hz0, conf0), value(1, hz1, conf1)];
        steps.push({ t, line, early: early ? { t: t - AGO_S[2], hz: early } : null });
      }
      return steps;
    },
    /** the 16 kHz samples of the last push: a view, good until the next one */
    get x16() { return x16; },
    /** the past back to silence: a new stream, its own clock from 0 */
    reset() { x.reset(); if (sampleRate !== RATE) x.fir_reset(); sound.fill(0); have = late; heard = 0; step = 0; x16 = x16.subarray(0, 0); },
    bytes: () => mem.byteLength,
  };
  live.reset();
  return live;
}
