// net-test-lib.js — shared by the tests/net-kernel and tests/resonance-net scripts: files, a check counter, weight files of random networks and a
// plain JavaScript float version of the network (scripts/resonance/desktop/net.py) to compare the kernel with.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dataBytes } from "../../src/net-kernel/net-kernel.js";
import { INPUT } from "../../src/resonance-net/features.js";

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const file = (p) => new Uint8Array(readFileSync(path.join(REPO, p)));
export const kernel = () => WebAssembly.compile(file("src/net-kernel/net.wasm"));
export function makeChecker() {
  let bad = 0, n = 0;
  return {
    check(name, ok, detail = "") { n++; if (!ok) bad++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail !== "" ? `  (${detail})` : ""}`); },
    done() { console.log(`\n${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0); },
  };
}
export const thrown = (f) => { try { f(); return null; } catch (e) { return String(e.message); } };
/** a 16-bit mono WAV of the resonance lab's fixtures (public speech, 16 kHz, 5 s) */
export function wav16(name) {
  const b = file(`tests/resonance-lab/fixtures/${name}`), v = new DataView(b.buffer, b.byteOffset);
  return Float32Array.from({ length: (b.length - 44) >> 1 }, (_, i) => v.getInt16(44 + 2 * i, true) / 32768);
}
export function random(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** head + data as a weight file */
export function weightFile(head, data, { headLen, dataLen } = {}) {
  const h = new TextEncoder().encode(JSON.stringify(head)), b = new Uint8Array(16 + h.length + data.length), v = new DataView(b.buffer);
  b.set(new TextEncoder().encode("SYXNET01")); v.setUint32(8, headLen ?? h.length, true); v.setUint32(12, dataLen ?? data.length, true); b.set(h, 16); b.set(data, 16 + h.length);
  return b;
}

/** A network of this shape with random weights: its weight file, and the same weights as floats for refNet(). */
export function randomNet(shape, seed = 1) {
  const r = random(seed), data = new Uint8Array(dataBytes(shape)), v = new DataView(data.buffer); let at = 0;
  const f = (n, a, b = 0) => Float32Array.from({ length: n }, () => { v.setFloat32(at, b + a * (2 * r() - 1), true); at += 4; return v.getFloat32(at - 4, true); });
  const dense = (inp, out) => { const s = f(out, 0.2, 0.8).map((_, i) => { const p = at - 4 * (out - i), q = v.getFloat32(p, true) * 2 / (127 * Math.sqrt(inp)); v.setFloat32(p, q, true); return v.getFloat32(p, true); }), w = new Float64Array(inp * out); for (let o = 0; o < out; o++) for (let i = 0; i < inp; i++) { const q = Math.round(127 * (2 * r() - 1)); v.setInt8(at++, q); w[o * inp + i] = q * s[o]; } at = (at + 3) & ~3; return { inp, out, w, b: f(out, 0.3) }; };
  const net = { shape, stem: [], blocks: [] }; let c = shape.channels, F = shape.bins;
  for (const o of shape.stem) { net.stem.push({ c, o, w: f(15 * c * o, 1.5 / Math.sqrt(15 * c)), b: f(o, 0.3), g: f(o, 0.3, 1), s: f(o, 0.3) }); c = o; F = (F + 1) >> 1; }
  net.lin = dense(c * F, shape.d);
  for (const dil of shape.dil) net.blocks.push({ dil, w: f(5 * shape.d, 0.5), bias: f(shape.d, 0.2), a: dense(shape.d, 2 * shape.d), b: dense(shape.d, shape.d) });
  net.out = { w: f(shape.outputs * shape.d, 0.1), b: f(shape.outputs, 0.2) };
  return { net, data, file: weightFile({ name: "random", shape }, data) };
}

/** A small made-up resonance network with everything the page asks of a weight file; answer: its value (ln), ln information and ln lasting variance, on any sound (a little moves). */
export const CALIBRATION = { gain: 1, c1: 6, c2: 0.95, c3: 1.35, d1: 0.0026, d2: 0.28, h_balanced: 1.5, min_voice_s: 0, men: -0.08, women: 0.1, band_men: [-0.14, -0.01], band_women: [0.03, 0.17], n_readers: { M: 12, F: 10 }, readout: { fast: 5, give: 1, all: 3, hide: 0.05, show: 0.043 } };
export function resonanceNet({ answer = [0.01, 6, -9], calibration = {}, head = {}, seed = 1 } = {}) {
  const shape = { bins: 112, channels: 2, stem: [8, 8, 8], d: 16, dil: [1], outputs: 3 }, { data } = randomNet(shape, seed), v = new DataView(data.buffer), at = data.length - 4 * 3, w = at - 4 * 3 * shape.d;
  for (let i = 0; i < 3 * shape.d; i++) v.setFloat32(w + 4 * i, v.getFloat32(w + 4 * i, true) * 0.05, true);
  answer.forEach((a, i) => v.setFloat32(at + 4 * i, a, true));
  const h = { name: "made-up", shape, input: INPUT, outputs: [[-0.6, 0.6], [-12, 12], [-11, -2]].map((range) => ({ range })), calibration: { ...CALIBRATION, ...calibration }, ...head };
  return { head: h, data, file: weightFile(h, data) };
}

const erf = (x) => { const a = Math.abs(x); if (a > 6) return Math.sign(x); let s = 0, t = a; for (let n = 0; n < 200 && Math.abs(t) > 1e-17; n++) { s += t / (2 * n + 1); t *= -(a * a) / (n + 1); } return a > 3 ? Math.sign(x) * (1 - erfcTail(a)) : (Math.sign(x) * 2 * s) / Math.sqrt(Math.PI); };
const erfcTail = (a) => { let f = 0; for (let k = 60; k > 0; k--) f = k / 2 / (a + f); return Math.exp(-a * a) / Math.sqrt(Math.PI) / (a + f); };
const gelu = (x) => (x * (1 + erf(x / Math.SQRT2))) / 2;
const norm = (x) => { let m = 0, q = 0; for (const v of x) m += v; m /= x.length; for (const v of x) q += (v - m) ** 2; const s = 1 / Math.sqrt(q / x.length + 1e-5); return x.map((v) => (v - m) * s); };
const dot = (L, x) => Float64Array.from({ length: L.out }, (_, o) => { let s = L.b[o]; for (let i = 0; i < L.inp; i++) s += L.w[o * L.inp + i] * x[i]; return s; });

/** The network in 64-bit floats, the slow and obvious way: columns [channels][bins] in, outputs out. Frames before the first are silence (zeros). */
export function refNet({ shape, stem, lin, blocks, out }) {
  const past = stem.map(() => []), hist = blocks.map(() => []);
  const conv = (L, k, fi, three) => { // three frames [c][f], oldest first
    const fo = (fi + 1) >> 1, y = new Float64Array(L.o * fo);
    for (let o = 0; o < L.o; o++) for (let f = 0; f < fo; f++) { let s = L.b[o]; for (let c = 0; c < L.c; c++) for (let q = 0; q < 5; q++) { const p = 2 * f + q - 2; if (p >= 0 && p < fi) for (let t = 0; t < 3; t++) s += L.w[((o * L.c + c) * 5 + q) * 3 + t] * (three[t]?.[c * fi + p] ?? 0); } y[o * fo + f] = s; }
    return norm(y).map((v, i) => gelu(v * L.g[Math.floor(i / fo)] + L.s[Math.floor(i / fo)]));
  };
  const push = (k, x) => { past[k].push(x); if (past[k].length > 3) past[k].shift(); return past[k].length < 3 ? [...Array(3 - past[k].length).fill(null), ...past[k]] : past[k]; };
  const F0 = shape.bins, F1 = (F0 + 1) >> 1, F2 = (F1 + 1) >> 1;
  return (a, b) => {
    let last = null;
    for (const x of [a, b]) last = push(1, conv(stem[0], 0, F0, push(0, x)));
    let h = dot(lin, conv(stem[2], 2, F2, push(2, conv(stem[1], 1, F1, last))));
    blocks.forEach((B, i) => {
      const H = hist[i], d = shape.d; H.push(h); if (H.length > 4 * B.dil + 1) H.shift();
      const z = norm(Float64Array.from({ length: d }, (_, c) => { let s = B.bias[c]; for (let k = 0; k < 5; k++) s += B.w[5 * c + k] * (H[H.length - 1 - (4 - k) * B.dil]?.[c] ?? 0); return s; })), u = dot(B.a, z);
      const y = dot(B.b, Float64Array.from({ length: d }, (_, c) => u[c] / (1 + Math.exp(-u[d + c])))); h = h.map((v, c) => v + y[c]);
    });
    const n = norm(h); return Float64Array.from({ length: shape.outputs }, (_, o) => { let s = out.b[o]; for (let c = 0; c < shape.d; c++) s += out.w[o * shape.d + c] * n[c]; return s; });
  };
}
