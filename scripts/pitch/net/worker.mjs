// worker.mjs — the REAL pitch worker of this tree with the real voice detector over every stream of a list, for the pitch-network bench.
//   node scripts/pitch/net/worker.mjs --list=<dev.json> --out=<dir> [--shard=i/n]
// -> <dir>/<id>.npy, float32 [chunks, 15], one row per 25 ms chunk of 48 kHz sound:
//    0 t_post (s: the end of the chunk)  1 t_sound (s: the middle of the decoded 80 ms frame)  2 pitch (Hz, 0 = null)  3 confidence  4 early (Hz, 0 = none; for the next row's sound)
//    5 voice detector (1, 0, -1 = no decision)  6 drawn: what today's display makes of the post (median of 3, 400 ms hold, paint gate, voice gate, silence gate; 0 = nothing)
//    7-14 up to four hum lines the noise filter knows: Hz, tolerance (Hz) of its veto
// Finished streams are skipped, so it can be stopped and started again.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
os.setPriority(19);
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.."), imp = (p) => import(pathToFileURL(path.join(repo, p)).href);
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const out = arg("out", ""), [si, sn] = arg("shard", "0/1").split("/").map(Number), items = JSON.parse(readFileSync(arg("list", ""), "utf8")).sort((a, b) => !!b.quick - !!a.quick).filter((_, i) => i % sn === si);
const SR = 48000, CH = 1200, COLS = 15, FRAME = .040, turn = () => new Promise((r) => setImmediate(r));
mkdirSync(out, { recursive: true });
Object.defineProperty(globalThis, "performance", { value: { now: () => 0, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });

// ---- the voice detector's model, as scripts/resonance/edge/pitch.mjs
const D = path.join(repo, "node_modules/onnxruntime-web/dist"), ort = await import(pathToFileURL(path.join(D, "ort.wasm.bundle.min.mjs")).href);
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(path.join(D, "ort-wasm-simd-threaded.wasm"));
const { applyCmvn, createFireRedFrontend, createFireRedRunner, parseKaldiCmvn } = await imp("src/dsp/firered-vad.js"), { LOCAL_MODEL_DIR: MD, LOCAL_MODEL_HINT } = await imp("scripts/firered/local-model.mjs");
if (!existsSync(path.join(MD, "cmvn.ark"))) { console.error(`model files missing: ${LOCAL_MODEL_HINT}`); process.exit(2); }
const session = await ort.InferenceSession.create(readFileSync(path.join(MD, "fireredvad_stream_vad_with_cache.onnx")), { executionProviders: ["wasm"] }), cmvn = parseKaldiCmvn(readFileSync(path.join(MD, "cmvn.ark")));

const { createNoiseNotch } = await imp("src/dsp/noise-notch.js"), { createStreamingResampler } = await imp("src/ml/audio-utils.js");
const { createGateState, evaluateFrameGate } = await imp("src/audio/pitchGate.js"), { createSmoothingGapTracker, median, pushAndMedianPitch, smoothingBufferFor } = await imp("src/audio/pitchSmoothing.js"), { createPaintGate } = await imp("src/audio/pitchPaintGate.js");
// Two or three frames at a time, as in the app, the model costs more than the pitch. Its output does not depend on how the frames are cut (its caches carry over), so it runs
// ahead over the whole stream and the worker's detector gets the stored answers; every frame it asks for is compared with the one that was scored. --direct runs it as the app does.
async function ahead(y) {
  if (direct) return createFireRedRunner(ort, session);
  const rs = createStreamingResampler(SR, 16000), fe = createFireRedFrontend(null), run = createFireRedRunner(ort, session), F = [], P = []; let at = 0;
  for (let k = 0; (k + 1) * CH <= y.length; k++) for (const f of fe.push(rs(y.slice(k * CH, (k + 1) * CH)))) F.push(applyCmvn(f, cmvn));
  for (let i = 0; i < F.length; i += 400) P.push(...await run.run(F.slice(i, i + 400)));
  return { async run(frames) { const a = at; at += frames.length; if (frames[0].some((v, j) => v !== F[a][j])) throw new Error("the voice detector was given another frame than expected"); return Float32Array.from(P.slice(a, at)); }, reset() { at = 0; } };
}
const direct = process.argv.includes("--direct"); let target = []; globalThis.self = { postMessage: (m) => target.push(m) };
const W = await imp("src/dsp/pitch-worker.js"), on = self.onmessage;

// the hook's display chain (useAudioPipeline.js handleAnalysisResult; the same copy as chain() in tests/audio/pitch-paint-gate-test.js), the voice gate's mask last
function display() {
  const g = createPaintGate(), tr = createSmoothingGapTracker(), gs = createGateState(); let buf = [], i = 0;
  return (pitch, confidence, db, voice) => {
    const raw = pitch > 0 ? pitch : null, now = 1e6 + 25 * i++, afterGap = tr.frame(raw !== null), fr = evaluateFrameGate(gs, { now, intensity: db, pitch: raw, confidence, pitchTs: now }); let v = 0;
    if (fr.isQuiet) { g.resetSegment(); if (!fr.holdAllowed) buf = []; }
    else if (fr.hasPitch) { buf = smoothingBufferFor(buf, fr.pitch, afterGap); const s = pushAndMedianPitch(buf, fr.pitch); if (g.push(s, { raw: fr.pitch })) v = s; }
    else if (fr.holdAllowed && buf.length > 0) { const s = median(buf); if (g.push(s, { fresh: false })) v = s; }
    else { buf = []; g.resetSegment(); }
    return voice === 0 ? 0 : v;
  };
}
const header = (n) => { const h = `{'descr': '<f4', 'fortran_order': False, 'shape': (${n}, ${COLS}), }`, l = Math.ceil((h.length + 11) / 64) * 64 - 10; const b = Buffer.alloc(10 + l, 32); b.write("\x93NUMPY\x01\x00", 0, "latin1"); b.writeUInt16LE(l, 8); b.write(h, 10, "latin1"); b[9 + l] = 10; return b; };

// give way while other people need the processor: up to 10 s after each stream
const busy = () => os.cpus().reduce((a, c) => { const t = c.times, s = t.user + t.nice + t.sys + t.idle + t.irq; return [a[0] + s - t.idle, a[1] + s]; }, [0, 0]);
async function polite() { for (let i = 0; i < 10; i++) { const a = busy(); await new Promise((r) => setTimeout(r, 1000)); const b = busy(); if ((b[0] - a[0]) / (b[1] - a[1]) < .9) return; } }
let done = 0, sound = 0; const t0 = process.hrtime.bigint(), cpu0 = process.cpuUsage();
for (const it of items) {
  const file = path.join(out, `${it.id}.npy`); if (existsSync(file)) continue;
  const b = readFileSync(it.file), y = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + Math.min(b.byteLength >> 2, (it.use ?? 1e9) * SR) * 4)), posts = [], runner = await ahead(y); target = posts;
  W.setVadModelLoaderForTests(async () => ({ runner, cmvn }));
  on({ data: { type: "init", inputSampleRate: SR, vad: { modelBase: "test:" } } });
  const ready = () => posts.some((m) => m.type === "vad-status" && m.status === "ready"); for (let i = 0; i < 200 && !ready(); i++) await turn(); if (!ready()) throw new Error("voice detector not ready");
  const port = {}; on({ data: { type: "audioPort", port } }); const n = Math.floor(y.length / CH);
  for (let k = 0; k < n; k++) { port.onmessage({ data: { buffer: y.slice(k * CH, (k + 1) * CH).buffer, contextTime: (k + 1) * CH / SR } }); if (direct) await turn(); else for (let i = 0; i < 12; i++) await null; if (k % 400 === 0) await turn(); }      // stored answers need no real waiting
  for (let i = 0; i < 400 && posts.filter((m) => m.type === "pitch").length < n - 6; i++) await turn();
  W.setVadModelLoaderForTests(null); if (posts.some((m) => m.status === "error" || (m.type === "vad-status" && !["ready", "loading"].includes(m.status)))) throw new Error(`${it.id}: worker status`);
  const R = new Float32Array(n * COLS), show = display(), at = new Map(posts.filter((m) => m.type === "pitch").map((m) => [Math.round((m.triggerTime ?? m.contextTime + .05) / .025) - 1, m])); let hum = false;
  for (let k = 0; k < n; k++) {
    const m = at.get(k), o = k * COLS; R[o] = (k + 1) * .025; R[o + 1] = R[o] - .050 - FRAME; R[o + 5] = -1; if (!m) { show(0, 0, -99, -1); continue; }
    if (Math.abs(m.contextTime - FRAME - R[o + 1]) > .001) throw new Error(`${it.id}: a post at an unexpected moment`);
    const v = m.vad ? (m.vad.voice ? 1 : 0) : -1; let e = 0; for (let i = Math.max(0, (k + 1) * CH - 2400); i < (k + 1) * CH; i++) e += y[i] * y[i];
    R[o + 2] = m.voiced && m.pitch > 0 ? m.pitch : 0; R[o + 3] = m.confidence; R[o + 4] = m.early ?? 0; R[o + 5] = v; R[o + 6] = show(R[o + 2], m.confidence, 10 * Math.log10(e / 2400 + 1e-12), v); hum ||= !!m.notchedFreqs?.length;
  }
  if (hum) {                                                                         // the noise filter once more, for the tolerance of its lines
    const rs = createStreamingResampler(SR, 16000), nn = createNoiseNotch(16000);
    for (let k = 0; k < n; k++) { nn.process(rs(y.slice(k * CH, (k + 1) * CH))); nn.activeLines().slice(0, 4).forEach((l, j) => { R[k * COLS + 7 + 2 * j] = l.freq; R[k * COLS + 8 + 2 * j] = Math.max(.02 * l.freq, 6 * l.dev); }); }
  }
  writeFileSync(file + ".part", Buffer.concat([header(n), Buffer.from(R.buffer)])); renameSync(file + ".part", file); done++; sound += y.length / SR; if (done % 5 === 0) await polite();
  if (done % 20 === 0) console.log(`${done} done, ${(sound / 60).toFixed(1)} min of sound, ${(Number(process.hrtime.bigint() - t0) / 1e9).toFixed(0)} s`);
}
const c = process.cpuUsage(cpu0); console.log(`finished: ${done} streams, ${(sound / 60).toFixed(1)} min, ${(Number(process.hrtime.bigint() - t0) / 1e9).toFixed(0)} s, ${((c.user + c.system) / 1000 / Math.max(1, sound)).toFixed(0)} ms of CPU per second of sound (this harness)`);
process.exit(0);
