// maker-net.js — runs the voice maker: the project's own small network that makes the voiced stretches of a changed
// voice at 24 kHz, under 11 kHz (inputs and the way from its output to sound: ./maker-inputs.js). For a worker
// (../shaper-worker.js) and for Node.
//
//   loadMakerFile(source)            the file, size and sha256 checked (../maker-model.js says where it lies)
//   createMakerNet({ bytes, ort })   ort: onnxruntime-web, set up by the caller (one thread, the app's own runtime files)
//     -> { run(cond, maps, F, { wanted, onPiece, signal, piece }) -> Promise<Float32Array(6 * 256 * F)>, close(), tell, fall }
//        tell, fall: what makerInputs() has to know about this network; the file says it itself
//
// A frame is 256 samples at 24 kHz. cond: Float32Array(100 * F), [value][frame]; maps: Float32Array(6 * 256 * F),
// [map][bin][frame]; the result lies as maps does. The file is scripts/voice-maker/export.py's.
//
// The recording goes through in pieces of half a second. That is not cutting: every piece takes over what the network's
// thirteen convolutions still need of the frames before it, nothing is worked out twice, and the pieces give what the
// whole gives but for the last digit of a 32-bit float (scripts/voice-maker/check.py: under -120 dB). Between two
// pieces the worker reads its messages, so a newer order can stop an old one, and memory does not grow with the
// recording's length.
import { loadVerified } from "../../dsp/firered-vad.js";
import { loadVerifiedModel } from "../../ml/speech-detector.js";
import { MAKER_MODEL, MAKER_CACHE } from "../maker-model.js";

export { MAKER_MODEL, makerModelSource } from "../maker-model.js";

export const COND = 100, MAPS = 6, BINS = 256;
const SEE = 3; // frames every convolution sees to either side
const LATE = 5 * SEE; // the part that reads cond is this far ahead of the part that reads maps
/** Frames to either side that a frame of the result depends on (.42 s). */
export const LOOK = 13 * SEE;
const PIECE = 48; // half a second: as quick as any other length, 80 MB instead of 200 (scripts/voice-maker/bench.mjs)
const LOAD_S = 120; // for the whole download: 4.8 MB at 40 kB a second

/** The file from makerModelSource() -> Uint8Array. A file that is not there, not the pinned one, or not here after `seconds`: code "unavailable". */
export async function loadMakerFile(source, { fetchFn = globalThis.fetch, cachesApi = globalThis.caches, model = MAKER_MODEL, seconds = LOAD_S } = {}) {
  const gone = (why) => Object.assign(new Error(`voice maker: ${why}`), { code: "unavailable" });
  if (!source || typeof source.base !== "string" || !model.sha256) throw gone("no file");
  const url = source.base + model.name, end = new AbortController(), asked = (u) => fetchFn(u, { signal: end.signal });
  async function file() {
    if (source.kind !== "mirror") return loadVerified(url, model, { fetchFn: asked });
    let got;
    try { got = await loadVerifiedModel({ url, sha256: model.sha256, fetchFn: asked, cachesApi, cacheName: MAKER_CACHE }); } catch (err) { throw gone(String(err?.message || err).replace(/^speech detector model /, "")); }
    if (got.bytes.byteLength !== model.bytes) throw gone(`${got.bytes.byteLength} bytes, expected ${model.bytes}`);
    return new Uint8Array(got.bytes);
  }
  let timer;
  const late = new Promise((_, no) => { timer = setTimeout(() => { no(gone(`not here after ${seconds} s`)); end.abort(); }, 1000 * seconds); });
  try { return await Promise.race([file(), late]); } finally { clearTimeout(timer); }
}

/** Lets waiting messages in (a timer would wait 4 ms, a promise lets nothing in). */
export const breathe = () => new Promise((go) => {
  const c = new MessageChannel();
  c.port1.onmessage = () => { c.port1.close(); go(); };
  c.port2.postMessage(0);
});

/**
 * What a file says about itself, as export.py wrote it: { form, step, tell, fall, .. }, all strings. That is the ONNX file's own place for
 * it (field 14 of the model, pairs of a key and a value), which ONNX Runtime Web does not hand out. So whoever holds the bytes knows
 * what they are; a list beside them in the code could name another file's.
 */
export function factsOf(bytes) {
  const facts = {}, text = new TextDecoder();
  /** Every field of one message: its number, and where what it holds lies. */
  function fields(from, to, found) {
    let i = from;
    const number = () => { let v = 0, by = 1, b; do { if (i >= to) throw new Error("voice maker: the file ends too early"); b = bytes[i++]; v += (b & 127) * by; by *= 128; } while (b & 128); return v; };
    while (i < to) {
      const tag = number(), kind = tag % 8, size = kind === 2 ? number() : kind === 1 ? 8 : kind === 5 ? 4 : 0;
      if (kind === 0) number(); else if (!size && kind !== 2) throw new Error("voice maker: not an ONNX file");
      if (i + size > to) throw new Error("voice maker: the file ends too early");
      if (kind === 2) found(Math.floor(tag / 8), i, i + size);
      i += size;
    }
  }
  fields(0, bytes.length, (n, a, b) => { if (n !== 14) return; const pair = {}; fields(a, b, (k, p, q) => { pair[k] = text.decode(bytes.subarray(p, q)); }); if (pair[1]) facts[pair[1]] = pair[2] ?? ""; });
  return facts;
}

/** The frames [a, b) of rows of `F` frames, side by side. */
function columns(from, rows, F, a, b) {
  const n = b - a, to = new Float32Array(rows * n);
  for (let r = 0; r < rows; r++) to.set(from.subarray(r * F + a, r * F + b), r * n);
  return to;
}

/** wanted -> in order, inside the recording, and as one where the network has to go through the frames between them anyway. */
function stretches(wanted, F) {
  if (!wanted) return F > 0 ? [[0, F]] : [];
  const out = [];
  for (const [a, b] of wanted.map(([p, q]) => [Math.max(0, Math.floor(p)), Math.min(F, Math.ceil(q))]).filter(([p, q]) => q > p).sort((p, q) => p[0] - q[0])) {
    const last = out[out.length - 1];
    if (last && a - last[1] <= 2 * LOOK) last[1] = Math.max(last[1], b); else out.push([a, b]);
  }
  return out;
}

/**
 * The pieces in which run() goes through these frames, in order: { from: the first frame that the network sees of this stretch, a, b: the frames of it that are wanted, took, next: what
 * goes in, made, then: what comes out, upTo: the frames of the whole answer that are final after it (between two stretches it is zeros) }.
 */
export function piecesOf(wanted, F, piece = PIECE) {
  const out = [], todo = stretches(wanted, F);
  for (const [i, [a, b]] of todo.entries()) {
    // From LOOK frames before a stretch on: what the zeros before the first piece spoil is over by its first frame.
    const from = Math.max(0, a - LOOK), to = Math.min(F, b + LOOK);
    for (let took = from, made = from; made < b;) {
      const next = Math.min(to, took + piece + (took === from ? LOOK : 0)), then = next === F ? F : next - LOOK;
      out.push({ from, a, b, took, next, made, then, upTo: then < b ? Math.max(a, then) : todo[i + 1]?.[0] ?? F });
      took = next; made = then;
    }
  }
  return out;
}

export async function createMakerNet({ bytes, ort }) {
  // Files from before 2026-12-30 say neither: all of them are never told the step, and are ordered what makerInputs() orders by itself.
  const facts = factsOf(bytes), tell = facts.tell === "1", fall = facts.fall ? facts.fall.split(",").map(Number) : null;
  if (!["1", "0", undefined].includes(facts.tell) || (fall && !(fall.length === 8 && fall.every(Number.isFinite)))) throw new Error(`voice maker: not a file for this runner (tell ${facts.tell}, fall ${facts.fall})`);
  const session = await ort.InferenceSession.create(bytes, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
  const K = session.inputMetadata.find((i) => i.name === "before")?.shape?.[1]; // numbers a frame that the convolutions keep
  if (!Number.isInteger(K) || !["cond", "maps", "end"].every((n) => session.inputNames.includes(n))) { await session.release(); throw new Error("voice maker: not a file for this runner"); }
  let closed = false;

  /**
   * wanted: [[from, to], ..] frames that are needed (none: all). The others come back as zeros, "nothing to add", unless
   * they had to be worked out for their neighbours' sake. The wanted ones are the same as in a full run.
   * onPiece(done, all, out, i) is called after every piece: frames gone through, the answer as far as it goes, and which one of piecesOf() it was. signal: an AbortSignal, looked at between two pieces;
   * the promise is then rejected with its reason. piece: frames at a time.
   */
  async function run(cond, maps, F, { wanted = null, onPiece = null, signal = null, piece = PIECE } = {}) {
    if (closed) throw new Error("voice maker: closed");
    if (cond.length !== COND * F || maps.length !== MAPS * BINS * F) throw new Error(`voice maker: ${cond.length} and ${maps.length} values are not ${F} frames`);
    const out = new Float32Array(MAPS * BINS * F), pieces = piecesOf(wanted, F, piece), all = pieces.reduce((s, p) => s + p.next - p.took, 0);
    let done = 0, before = null;
    for (const [i, { from, a, b, took, next, made, then }] of pieces.entries()) {
      signal?.throwIfAborted();
      if (took === from) before = new ort.Tensor("float32", new Float32Array(K * SEE), [1, K, SEE]);
      const end = next === F ? SEE : 0; // zeros behind the recording's end, as in the training
      const m0 = Math.max(from, took - LATE), m1 = end ? F : next - LATE;
      const got = await session.run({
        cond: new ort.Tensor("float32", columns(cond, COND, F, took, next), [1, COND, next - took]),
        maps: new ort.Tensor("float32", columns(maps, MAPS * BINS, F, m0, m1), [1, MAPS, BINS, m1 - m0]),
        before,
        end: new ort.Tensor("int64", BigInt64Array.of(BigInt(end)), [1]),
      });
      const y = got.out.data, n = then - made, p = Math.max(a, made), q = Math.min(b, then);
      if (got.out.dims[3] !== n) throw new Error(`voice maker: ${got.out.dims[3]} frames came back, not ${n}`);
      if (q > p) for (let r = 0; r < MAPS * BINS; r++) out.set(y.subarray(r * n + p - made, r * n + q - made), r * F + p);
      done += next - took; before = got.after;
      onPiece?.(done, all, out, i);
      await breathe();
    }
    signal?.throwIfAborted();
    return out;
  }

  return { run, tell, fall, close: async () => { if (!closed) { closed = true; await session.release(); } } };
}
