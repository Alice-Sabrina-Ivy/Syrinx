// net-kernel.js — runs the resonance network: reads and checks a weight file (scripts/net-kernel/pack.py) and puts it into an instance of
// net.wasm (scripts/net-kernel/net.c, built by build.mjs). A step is synchronous: no promise, no tensor objects. The pitch network has a module
// of its own (pitch.wasm, run by pitch-net/pitch-net.js); the weight file's form, loading and the resampler here serve both.
//
// The weight file is one file with everything that belongs to those weights: 8 bytes "SYXNET01", the header's and the data's length
// (uint32), the header (JSON) and the data. The header holds the shape, how the input columns are made (input), what each output is, and
// the calibration that turns an output into the app's scale. All sizes are worked out from the shape and compared with the file.
//
// Every createNet() is an instance with its own memory and its own past, so several networks can run side by side in one worker.

const MAGIC = "SYXNET01", HEAD = 16;
const up4 = (n) => Math.ceil(n / 4) * 4;
/** A download that has not finished by then has failed. */
export const LOAD_LIMIT_MS = 60000;
const isCount = (n) => Number.isInteger(n) && n > 0;
// Far above what a phone could run live, and far below where a size or an address would leave the kernel's 32 bits.
const MOST = { bins: 2048, channels: 64, d: 4096, outputs: 2048 }, MOST_STEM = 512, MOST_BLOCKS = 64;

/** Throws, in words, for a shape the kernel cannot run. */
function checkShape(s) {
  const no = (why) => { throw new Error(`weight file: ${why}`); };
  if (!s) no("no shape in its header");
  for (const k in MOST) if (!isCount(s[k]) || s[k] > MOST[k]) no(`shape.${k} is ${s[k]}, not a number from 1 to ${MOST[k]}`);
  if (!Array.isArray(s.stem) || s.stem.length !== 3 || !s.stem.every((n) => isCount(n) && n % 8 === 0 && n <= MOST_STEM)) no(`the stem needs three widths in steps of 8, up to ${MOST_STEM}, not ${JSON.stringify(s.stem)}`);
  if (s.d % 16) no(`the width d must be a multiple of 16, not ${s.d}`);
  if ((s.bins * s.channels) % 8) no(`bins x channels must be a multiple of 8, not ${s.bins} x ${s.channels}`);
  if (!Array.isArray(s.dil) || !s.dil.length || !s.dil.every((n) => isCount(n) && n <= 1024)) no(`needs a dilation of 1 to 1024 per block, not ${JSON.stringify(s.dil)}`); // the past each block keeps is not in the file's size
  if (s.dil.length > MOST_BLOCKS) no(`${s.dil.length} blocks, at most ${MOST_BLOCKS}`);
}

/** Bytes of weight data a network of this shape has (the order is net.c's: stem, first dense layer, blocks, output layer). */
export function dataBytes({ bins, channels, stem, d, dil, outputs }) {
  const dense = (inp, out) => 4 * out + up4(inp * out) + 4 * out; // scales, int8 weights, biases
  let n = 0, c = channels, f = bins;
  for (const o of stem) { n += 4 * (15 * c * o + 3 * o); c = o; f = (f + 1) >> 1; }
  n += dense(c * f, d) + dil.length * (4 * 6 * d + dense(d, 2 * d) + dense(d, d));
  return n + 4 * (outputs * d + outputs);
}

/** Any weight file (ArrayBuffer or Uint8Array) -> { head, data }, the header not looked at yet; throws in words when it is not one or not whole. */
export function openWeightFile(file) {
  const b = file instanceof Uint8Array ? file : new Uint8Array(file);
  if (b.length < HEAD || String.fromCharCode(...b.subarray(0, 8)) !== MAGIC) throw new Error("weight file: not a SYXNET01 file");
  const v = new DataView(b.buffer, b.byteOffset, HEAD), headLen = v.getUint32(8, true), dataLen = v.getUint32(12, true);
  if (b.length !== HEAD + headLen + dataLen) throw new Error(`weight file: ${b.length} bytes, its header says ${HEAD + headLen + dataLen}`);
  let head;
  try { head = JSON.parse(new TextDecoder().decode(b.subarray(HEAD, HEAD + headLen))); } catch { throw new Error("weight file: unreadable header"); }
  return { head, data: b.subarray(HEAD + headLen) };
}

/** The resonance network's weight file -> { head, data }; throws in words when anything about it is off. */
export function readNet(file) {
  const { head, data } = openWeightFile(file);
  checkShape(head?.shape);
  if (head.input && head.input.bins !== head.shape.bins) throw new Error(`weight file: its input has ${head.input.bins} bins, its shape ${head.shape.bins}`);
  const want = dataBytes(head.shape);
  if (data.length !== want) throw new Error(`weight file: ${data.length} bytes of weights, a network of this shape has ${want} (${JSON.stringify(head.shape)})`);
  return { head, data };
}

/** false: no WebAssembly here (switched off), or none with SIMD (an old browser or processor). Nothing then needs to be fetched. */
export function canRunKernel() {
  try { return WebAssembly.validate(SIMD_PROBE); } catch { return false; }
}
const SIMD_PROBE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]); // voice-preview/engine/world.js's

export async function compileModule(url, name, fetchFn, limitMs) {
  const r = await fetchFn(url, { signal: AbortSignal.timeout(limitMs) });
  if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
  return WebAssembly.compile(await r.arrayBuffer());
}
/** The compiled module (one is enough for any number of networks). */
export function loadKernel(fetchFn = globalThis.fetch, limitMs = LOAD_LIMIT_MS) {
  return compileModule(new URL("./net.wasm", import.meta.url), "net.wasm", fetchFn, limitMs);
}

const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };

/**
 * createSincResampler(rate, 16000) of resonance-lab/sinc-resampler.js with its sum in WebAssembly (32-bit), in an instance x of either module
 * (both have fir.h): chunk -> its 16 kHz samples, a view that the next call overwrites.
 */
export function kernelResampler(x, rate, maxChunk) {
  const g = gcd(rate, 16000), L = 16000 / g, M = rate / g, fc = Math.min(7200, rate / 2) / rate, span = Math.ceil(32 * Math.max(1, rate / 16000)), T = 2 * span, R = (T + 3) & ~3;
  if (!isCount(rate) || L > 4096) throw new Error(`unsupported sample rate ${rate}`);
  const p = x.fir_init(T, L, M, maxChunk), taps = new Float32Array(x.memory.buffer, p, L * R), k = new Float64Array(T);
  for (let ph = 0; ph < L; ph++) {
    let s = 0;
    for (let t = 0; t < T; t++) {
      const u = ph / L + span - 1 - t; // output position minus input index
      k[t] = Math.abs(u) >= span ? 0 : (Math.abs(u) < 1e-12 ? 2 * fc : Math.sin(2 * Math.PI * fc * u) / (Math.PI * u)) * (0.42 + 0.5 * Math.cos((Math.PI * u) / span) + 0.08 * Math.cos((2 * Math.PI * u) / span));
      s += k[t];
    }
    for (let t = 0; t < T; t++) taps[ph * R + t] = k[t] / s;
  }
  return (c) => {
    if (c.length > maxChunk) throw new Error(`a chunk of ${c.length} samples, at most ${maxChunk}`);
    new Float32Array(x.memory.buffer, x.fir_in(), c.length).set(c);
    return new Float32Array(x.memory.buffer, x.fir_out(), x.fir(c.length));
  };
}

/** module: loadKernel()'s; net: readNet()'s. Synchronous (workers and Node may instantiate any size at once). */
export function createNet(module, { head, data }) {
  const { bins, channels, stem, d, dil, outputs } = head.shape, x = new WebAssembly.Instance(module, {}).exports, col = bins * channels;
  try {
    const at = x.alloc(data.length), dp = x.alloc(4 * dil.length); // first: they may grow the memory, which replaces its buffer
    new Uint8Array(x.memory.buffer, at, data.length).set(data);
    new Int32Array(x.memory.buffer, dp, dil.length).set(dil);
    const used = x.init(bins, channels, ...stem, d, dil.length, outputs, dp, at);
    if (used === -1) throw new Error("weight file: a row of weights is too large for the kernel's sums (pack.py scales it down)");
    if (used !== data.length) throw new Error(`weight file: the kernel read ${used} of ${data.length} bytes`);
  } catch (err) {
    if (err instanceof WebAssembly.RuntimeError) throw new Error("not enough memory for the network", { cause: err });
    throw err;
  }
  let mem = null, input = null, out = null, resample = null;
  const views = () => { mem = x.memory.buffer; input = new Float32Array(mem, x.input(), 2 * col); out = null; };
  views();
  const silence = (x.step(), new Float32Array(x.memory.buffer, x.step(), outputs));
  if (!silence.every(Number.isFinite)) throw new Error("weight file: the network gives no numbers");
  x.reset();
  return {
    head,
    /** a, b: the two newest columns, channels x bins values each -> Float32Array of the outputs, reused by the next step */
    step(a, b) {
      if (a.length !== col || b.length !== col) throw new Error(`the network takes columns of ${col} values, not ${a.length} and ${b.length}`);
      if (mem !== x.memory.buffer) views();
      input.set(a, 0); input.set(b, col);
      const p = x.step();
      return (out ??= new Float32Array(mem, p, outputs));
    },
    /** the past back to silence, the resampler's too */
    reset() { x.reset(); if (resample) x.fir_reset(); },
    /** kernelResampler() of this instance, one per instance; reset() clears it too */
    resampler(rate, maxChunk = 8192) {
      if (rate === 16000) return (c) => c;
      if (resample) throw new Error("this instance already has a resampler");
      return (resample = kernelResampler(x, rate, maxChunk));
    },
    bytes: () => x.memory.buffer.byteLength,
  };
}
