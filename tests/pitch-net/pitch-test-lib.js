// pitch-test-lib.js — shared by the tests/pitch-net scripts and scripts/net-kernel/pitch_ref.mjs: weight files made here (random ones, and one put
// together by hand that really follows a voice), sounds, and made-up scores for the decoder.
import { file, random, weightFile } from "../net-kernel/net-test-lib.js";
import { openWeightFile } from "../../src/net-kernel/net-kernel.js";

export { file, makeChecker, random, REPO, thrown, wav16, weightFile } from "../net-kernel/net-test-lib.js";
export const FIXTURES = "tests/pitch-net/fixtures/", CLIPS = ["ls_man_low.wav", "ls_man_hi8_f105.wav", "ls_woman_high.wav"];
export const kernel = () => WebAssembly.compile(file("src/net-kernel/pitch.wasm"));
export const RATE = 16000, HOP = 400, X_SIZE = 180 * 44, SIDE = 60, OUTS = 906;

/** pitch_ref.mjs's result, in the weight file's own form: head.arrays names what is in the data */
export function reference(name = "reference.bin") {
  const { head, data } = openWeightFile(file(FIXTURES + name)), out = { head }; let at = 0;
  for (const [k, type, n] of head.arrays) { const A = { f4: Float32Array, u2: Uint16Array }[type], bytes = n * A.BYTES_PER_ELEMENT; out[k] = new A(new Uint8Array(data.subarray(at, at + bytes)).buffer); at += Math.ceil(bytes / 4) * 4; }
  return out;
}

/** the reference's weight sets [shape, seed]; and the steps of which it has the whole map and all pitch scores. Side inputs, voice scores and roughness: every step */
export const NETS = [[{}, 1], [{}, 2], [{ stem: [8, 16, 8, 24], d: 64, dil: [1, 3] }, 3], [{ stem: [24, 24, 40, 32], d: 336, dil: [1, 2, 4, 8, 16, 1] }, 4]], MAP_STEPS = [2, 60, 199], SCORE_STEPS = [60, 199];

// ---- weights --------------------------------------------------------------------------------------------------------------------------
export const DECODER = { jump: 12, limit: 6, voice: 1, offset: 0, pull: 0.5 };
export const SHAPE = { rows: 180, channels: 44, side: SIDE, heads: 5, stem: [16, 24, 32, 48], d: 256, dil: [1, 2, 4, 8, 16] };
const F = (n) => new Float32Array(n), conv = (i, o, n) => ({ w: F(n * i * o), b: F(o), g: F(o).fill(1), s: F(o) }), dense = (i, o) => ({ k: F(o).fill(1), q: new Int8Array(i * o), b: F(o) });
/** a network of zeros (gains 1), its parts in the weight file's order */
export function blankNet(o = {}) {
  const shape = { ...SHAPE, ...o }, { stem: c, d, dil } = shape;
  return { shape, stem: [conv(44, c[0], 1), conv(c[0], c[1], 15), conv(c[1], c[2], 15), conv(c[2], c[3], 15)], lin: dense(23 * c[3] + SIDE, d), blocks: dil.map(() => ({ w: F(5 * d), bias: F(d), a: dense(d, 2 * d), b: dense(d, d) })), out: { w: F(OUTS * d), b: F(OUTS) }, k1: conv(c[0], 8, 15), k2: { w: F(40), b: F(5) } };
}
/** the tables of the features as pack_pitch.py writes them (features.py's own numbers) */
export const tables = () => { const { head, data } = openWeightFile(file(FIXTURES + "tables.bin")); return { sizes: head.tables, data }; };
export function pitchFile(net, head = {}) {
  const t = tables(), parts = [t.data], add = (o) => { for (const a of Object.values(o)) if (ArrayBuffer.isView(a)) { parts.push(new Uint8Array(a.buffer)); if (a.length * a.BYTES_PER_ELEMENT % 4) parts.push(new Uint8Array(4 - (a.length % 4))); } else add(a); };
  add([net.stem, net.lin, net.blocks, net.out, net.k1, net.k2]);
  const data = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0;
  for (const p of parts) { data.set(p, at); at += p.length; }
  const h = { name: "made for a test", kind: "pitch", shape: net.shape, input: { sampleRate: RATE, hop: HOP }, tables: t.sizes, decoder: DECODER, regularBelow: 0.1, ...head };
  return { head: h, data, file: weightFile(h, data) };
}
/** random weights as large as trained ones */
export function randomNet(shape, seed) {
  const net = blankNet(shape), r = random(seed), fill = (a, sd, mean = 0) => { for (let i = 0; i < a.length; i++) a[i] = mean + sd * 3.46 * (r() - 0.5); };
  const conv = (L, sd) => { fill(L.w, sd); fill(L.b, 0.1); fill(L.g, 0.2, 1); fill(L.s, 0.2); }, dense = (L, sd) => { fill(L.k, sd / 400, sd / 73); for (let i = 0; i < L.q.length; i++) L.q[i] = Math.round(254 * (r() - 0.5)); fill(L.b, 0.1); };
  net.stem.forEach((L, i) => conv(L, i ? 0.05 : 0.09)); dense(net.lin, 0.043);
  for (const B of net.blocks) { fill(B.w, 0.26); fill(B.bias, 0.1); dense(B.a, 0.07); dense(B.b, 0.06); }
  fill(net.out.w, 0.05); fill(net.out.b, 0.2); conv(net.k1, 0.063); fill(net.k2.w, 0.3); fill(net.k2.b, 0.1);
  return net;
}
/** Put together by hand, so that a test can ask for the right pitch and the right time: the direct path scores a pitch by its own correlation, against the one an octave up, and by the
 *  spectrum at its first two partials; the side input "largest correlation" decides about voice. */
export function handNet() {
  const net = blankNet({ stem: [8, 8, 8, 8], d: 32, dil: [1, 2] }), s0 = net.stem[0].w, d = 32;
  s0[30] = 1; s0[32] = -0.6; s0[0] = s0[1] = 0.5;                       // to channel 0, from the input's 44
  net.k1.w[2 * 3 + 2] = 1;                                             // channel 0 -> 0: the same pitch, the newest step
  for (let m = 0; m < 5; m++) net.k2.w[8 * m] = 4;
  for (let j = 0; j < d; j++) { const sign = j % 2 ? -1 : 1; net.lin.k[j] = 10 / 127; net.lin.q[j * (23 * 8 + SIDE) + 23 * 8 + 12] = 127 * sign; net.lin.b[j] = -6.5 * sign; for (let m = 0; m < 5; m++) net.out.w[(900 + m) * d + j] = (6 * sign) / d; }
  net.out.b[905] = 0.05;
  return net;
}

// ---- sounds ----------------------------------------------------------------------------------------------------------------------------
/** a voice-like tone whose pitch is hz(t), partials to 3.5 kHz, louder below; quiet where hz(t) is 0 */
export function tone(rate, seconds, hz, level = 0.1) {
  const x = new Float32Array(Math.round(rate * seconds)); let phase = 0;
  for (let i = 0; i < x.length; i++) { const f = hz(i / rate); if (!f) continue; phase += f / rate; let s = 0; for (let h = 1; h * f < 3500; h++) s += Math.sin(2 * Math.PI * h * phase) / h; x[i] = level * s; }
  return x;
}
export function noise(n, level, seed) { const r = random(seed); return Float32Array.from({ length: n }, () => level * (2 * r() - 1)); }

// ---- the decoder's input ------------------------------------------------------------------------------------------------------------------
export const SETTINGS = [DECODER, { jump: 6, limit: 3, voice: 2.5, offset: 0.5, pull: 0 }, { jump: 24, limit: 6, voice: 1, offset: -0.5, pull: 0.5 }, { ...DECODER, veto: true }], DECODER_STEPS = 400, STEP_SIZE = 5 * 182 + 513;
/** a hum line for the setting with veto, from step 200 on: Hz and tolerance */
export const HUM = [[110, 3], [60, 1.2]], HUM_FROM = 200;
/** scores of a voice that wanders up from 95 to 870 Hz, past the decoder's limit, with pauses, octave doubts and noise, and the spectra that fit it: per step 5 x 182, then 513 (decode_test.py's recipe) */
export function madeUp(seed = 1) {
  const r = random(seed), out = new Float32Array(DECODER_STEPS * STEP_SIZE), normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), near = (a, w) => Math.exp(-0.5 * (a / w) ** 2);
  let walk = 0;
  for (let k = 0; k < DECODER_STEPS; k++) {
    walk += 0.3 + normal(); const p = 60 + (((walk % 115) + 115) % 115), voice = k % 70 > 15 ? 4 : -4, o = k * STEP_SIZE, f = 30 * 2 ** (p / 36), M = new Float64Array(513); let sum = 0;
    for (let m = 0; m < 5; m++) { const below = 2 + 5.5 * r(); for (let i = 0; i < 180; i++) out[o + 182 * m + i] = 0.7 * normal() + 7 * near(i - p, 1.5) + below * near(i - p + 36, 1.5); out[o + 182 * m + 180] = voice + 2 * normal(); }
    for (let b = 0; b < 513; b++) { M[b] = 1e-4 * r(); for (let h = 1; h * f < 3500; h++) M[b] += near(b - (h * f) / 7.8125, 1.2) / h; sum += M[b]; }
    for (let b = 0; b < 513; b++) out[o + 910 + b] = M[b] / sum;
  }
  return out;
}
