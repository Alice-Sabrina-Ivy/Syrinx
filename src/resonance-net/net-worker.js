// net-worker.js — the learned resonance readout, live (test branch resonance-desktop). One more capture
// consumer: audio -> 16 kHz -> features.js -> one small network step per 20 ms (explicit state) -> readout.js.
//   in:  { type: "init", sampleRate, assetBase }, { type: "audioPort", port }, { type: "pitch-hint", voiced, contextTime }
//   out: { type: "status", status, message? }, every POST_S of audio:
//        { type: "net", u: { fast, balanced, steady }, live, quietS, ms }
// u as the cue's: 0 = typical man, 1 = typical woman (LibriSpeech readers). Only moments that count as
// the user's own voice enter (ownVoice.js): live = one of this post's did, quietS = seconds since the last one. ms = CPU-bound time per second of audio, last 5 s.
import { createFeatures, BINS } from "./features.js";
import { createWeightedReadout, HALF_LIVES, STEP_S } from "./readout.js";
import { createOwnVoice } from "./ownVoice.js";
import { createCutMicCheck } from "./cutMic.js";
import { createSincResampler } from "../resonance-lab/sinc-resampler.js";

const POST_EVERY = 2, SURE = -2.5; // steps; log certainty
let own = createOwnVoice(), cutMic = createCutMicCheck(), cut = false;
let ort = null, session = null, cfg = null, run = null, sampleRate = 48000, queue = Promise.resolve(), waiting = 0;
// The last minute of the microphone, in memory only; leaves it when the user presses "Save last minute" (a file on their own PC).
const KEEP_S = 60; let tape = null, taped = 0;
function keep(x) {
  tape ??= new Float32Array(KEEP_S * sampleRate);
  for (let i = 0; i < x.length; i++) tape[(taped + i) % tape.length] = x[i];
  taped += x.length;
}
function wav() {
  const n = tape ? Math.min(taped, tape.length) : 0, b = new DataView(new ArrayBuffer(44 + 2 * n)), w = (o, s) => { for (let i = 0; i < s.length; i++) b.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); b.setUint32(4, 36 + 2 * n, true); w(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, sampleRate, true); b.setUint32(28, 2 * sampleRate, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, "data"); b.setUint32(40, 2 * n, true);
  for (let i = 0; i < n; i++) b.setInt16(44 + 2 * i, Math.max(-1, Math.min(1, tape[(taped - n + i) % tape.length])) * 32767, true);
  return b.buffer;
}
const status = (s, message) => self.postMessage({ type: "status", status: s, ...(message ? { message } : {}) });

function createRun(sampleRate) {
  const resample = createSincResampler(sampleRate, 16000), lines = Object.entries(HALF_LIVES).map(([k, h]) => [k, createWeightedReadout(h)]);
  const frames = [[new Float32Array(2 * BINS), 0]]; // step k takes frames 2k-1 and 2k: the first one is a pad
  let state = new ort.Tensor("float32", new Float32Array(cfg.state), [1, cfg.state]), steps = 0, quiet = Infinity, ms = 0, sec = 0, live = false;
  const feats = createFeatures((f, pw) => frames.push([f.slice(), pw]));
  return async (chunk, rate, ct) => {
    const t0 = performance.now();
    feats(resample(chunk)); sec += chunk.length / rate;
    while (frames.length >= 2) {
      const [a] = frames.shift(), [b, pw] = frames.shift(), x = new Float32Array(4 * BINS);
      for (let i = 0; i < 2 * BINS; i++) { x[2 * i] = a[i]; x[2 * i + 1] = b[i]; }
      const r = await session.run({ frames: new ort.Tensor("float32", x, [1, 2, BINS, 2]), state });
      state = r.next; const [v, c] = r.value.data; steps++;
      const mine = own.step(ct - (frames.length >> 1) * STEP_S, 10 * Math.log10(pw + 1e-12), STEP_S);
      if (mine) for (const [, l] of lines) l.add(v, c);
      if (mine && c > SURE) { quiet = 0; live = true; } else quiet += STEP_S;
      if (steps % POST_EVERY === 0) { self.postMessage({ type: "net", u: Object.fromEntries(lines.map(([k, l]) => { const y = l.value(); return [k, y === null ? null : (y - cfg.men) / (cfg.women - cfg.men)]; })), live, quietS: quiet, ms: sec > 1 ? ms / sec : null }); live = false; }
    }
    ms += performance.now() - t0;
    if (sec > 5) { ms *= 0.5; sec *= 0.5; }
  };
}

self.onmessage = async ({ data: m }) => {
  if (m.type === "init") {
    status("loading"); sampleRate = m.sampleRate; tape = null; taped = 0; cutMic = createCutMicCheck(); cut = false;
    try {
      const base = `${m.assetBase ?? "/"}resonance-net/`, get = async (f) => { const r = await fetch(base + f); if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`); return r; };
      const [o, files, paths, j, bytes] = await Promise.all([import("onnxruntime-web/wasm"), import("../ml/ort-runtime-files.js"), import("../ml/ort-wasm-paths.js"), get("net.json").then((r) => r.json()), get("net.onnx").then((r) => r.arrayBuffer())]);
      ort = o; cfg = j; ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = paths.selfHostedWasmPaths({ wasm: paths.ORT_RUNTIME_VARIANTS.plain.wasm }, files.ORT_RUNTIME_URLS);
      session = await ort.InferenceSession.create(new Uint8Array(bytes), { executionProviders: ["wasm"] });
      own = createOwnVoice(); run = createRun(m.sampleRate); status("ready");
    } catch (err) { status("error", String(err?.message || err)); }
  } else if (m.type === "save") {
    const b = wav(); self.postMessage({ type: "wav", buffer: b }, [b]);
  } else if (m.type === "pitch-hint") {
    own.hint(m);
  } else if (m.type === "audioPort") {
    m.port.onmessage = ({ data }) => {
      if (!run || !data?.buffer) return;
      const x = new Float32Array(data.buffer); keep(x);
      const c = cutMic.push(x, sampleRate); if (c !== cut) { cut = c; self.postMessage({ type: "mic", cut }); }
      if (waiting > 40) return; // a second behind: skip rather than pile up
      waiting++;
      queue = queue.then(() => run(x, sampleRate, data.contextTime ?? 0)).catch((err) => { run = null; status("error", String(err?.message || err)); }).finally(() => { waiting--; });
    };
  }
};
