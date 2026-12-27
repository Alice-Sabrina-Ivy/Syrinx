// chain.mjs — the cached per-session chain for D1 of
// measurements/resonance-post-200ms-prereg-2026-12-14.md (the pitch-only
// warning, paired replay at 225 ms vs 200 ms resonance posts). Node, the REAL
// workers, public audio only (LibriSpeech test-clean; cadence/build_stimuli.py).
//
//   node --max-old-space-size=4096 scripts/heard-as/pitch-only/cadence/chain.mjs <stage> \
//        --jobs=<jobs_natL.json,jobs_hcsL.json> --cache=<dir> [--only=<key,...>] [--budget-s=540] ...
//
// A session = the job's utterances in order, each upsampled 16 -> 48 kHz
// (scripts/resonance-lab/candidates/formant-vtl/extract_app.mjs upsample) and
// followed by a 0.25 s gap — scripts/heard-as/pitch-only/session.mjs build() —
// fed as 1200-sample (25 ms) capture chunks, contextTime = the chunk's end (s).
// Each stage writes <cache>/<stage>/<key>.json and skips keys already written;
// --budget-s stops starting new sessions after that many seconds (the next
// call resumes).
//
// pitch  The REAL pitch worker (src/dsp/pitch-worker.js, fake `self`) with the
//        REAL FireRedVAD (test seam setVadModelLoaderForTests, the model from
//        --firered=<dir> (default scripts/firered/local-model.mjs
//        LOCAL_MODEL_DIR), onnxruntime-web WASM, 1 thread), ready before the
//        first chunk (as scripts/resonance/start-reference.mjs; the frozen
//        performance clock keeps the detector's 0.5 s "slow" switch-off out:
//        a device that keeps up). After each chunk the event loop is turned
//        until that chunk's post has arrived, so every post is attributed to
//        the chunk it was made for. Cached per chunk: [voiced, pitch,
//        contextTime, vad.voice (1 / 0 / -1 none), vad.p].
//
// ml     The gender worker's chain on the audio clock, exactly as
//        scripts/heard-as/chain.mjs replay() runs it (the fit-time chain:
//        streaming resampler, 0.75 s ring, a decision every 150 ms,
//        decideMlWindow with the REAL utterance gate fed the posted pitch
//        relayed after the chunk it came with, the silence floor, the Silero
//        speech detector (--silero=<silero_vad.onnx>, sha256-checked) fed the
//        chunk's 16 kHz samples before the decision, the classifier on a
//        scored window every 450 ms, audio-utils classifyDue) with the
//        deployed q8-v2 classifier (chain.mjs loadClassifier). on0 (panel on
//        and model ready from the start) = replay() itself; checks: its posted
//        pitch equals the pitch stage's posts (the voice detector changes no
//        posted value), and this file's own loop (mlLoop, below) with start 0
//        reproduces replay()'s windows, decisions and speech probabilities
//        exactly. late60 (--late=60, the late switch-on at T60, panel phase 0;
//        the late-panel study's T60 j = 0: switched on at A = 60 s, model and
//        speech detector ready at A + 4.05 s, a NEW worker from A: fresh
//        resampler, ring, gate, silence floor, speech framer and LSTM state,
//        classify schedule; chunks with end > A and the pitch hints posted from
//        then on; no decision until ready): mlLoop. Classifier outputs are
//        cached by the sha1 of the window's samples (bit-identical windows
//        only). Cached: decisions [audioMs, voiceState, scored, classified] and
//        scored windows [audioMs, mode, spanId, classified, logit | null, sha1].
//
// res    The REAL resonance worker of this tree (src/resonance/resonance-worker.js)
//        made to post at EVERY chunk by an in-memory load hook on its own
//        module instance (`const due = postClock.add(x.length);` -> always due;
//        scripts/resonance/post-clock-check.mjs's pattern, no file edited),
//        plus the worker as shipped (posts every 200 ms) and the base tree's
//        worker as shipped (--base=<tree>; every 225 ms). Each gets the chunk,
//        then the hints posted with it, as useAudioPipeline.js handlePitchMessage
//        relays them with the voice gate on (the app's default): { type:
//        "pitch-hint", voiced, pitch, contextTime }, voiced: false on hops
//        whose vad.voice is false. Checks: every shipped post deepStrictEqual
//        the every-chunk post at its chunk (head and base); the head's post
//        chunks = src/resonance/postClock.js's, the base's = the legacy float
//        sum's (scripts/resonance/legacy-post-clock.mjs). Frozen performance
//        clock: the overload guard sees 0 ms (as start-reference.mjs --worker);
//        any status other than loading / ready marks the session invalid.
//        Cached per chunk: [u, uPlain, startU, fill, verdict, sinceResumeS,
//        voicedS, n, narrowband.on].
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import { registerHooks } from "node:module";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const imp = (p) => import(pathToFileURL(path.isAbsolute(p) ? p : path.join(repo, p)).href);
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const stage = process.argv[2];
if (!["pitch", "ml", "res"].includes(stage)) { console.error("stage: pitch | ml | res"); process.exit(2); }
const CACHE = arg("cache", "");
const JOBS = arg("jobs", "").split(",").filter(Boolean);
if (!CACHE || !JOBS.length) { console.error("--jobs=<jobs.json,...> and --cache=<dir> are required"); process.exit(2); }
const ONLY = new Set(arg("only", "").split(",").filter(Boolean));
const BUDGET_S = Number(arg("budget-s", "0"));
const SR = 48000, CH = 1200, GAP_DEFAULT_S = 0.25;
const turn = () => new Promise((r) => setImmediate(r));
const T_START = Date.now();

const jobs = JOBS.flatMap((f) => JSON.parse(readFileSync(f, "utf8"))).filter((j) => !ONLY.size || ONLY.has(j.key));
const { upsample } = await imp("scripts/resonance-lab/candidates/formant-vtl/extract_app.mjs");

// scripts/heard-as/pitch-only/session.mjs build()
function readAudio({ audio, sr }) {
  const b = readFileSync(audio);
  const x = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
  if (sr === 48000) return Float32Array.from(x);
  if (sr === 16000) return Float32Array.from(upsample(x));
  throw new Error(`sr ${sr}`);
}
function buildSession(job) {
  const parts = [], bounds = [];
  let n = 0;
  for (const ph of job.phases) {
    const t0 = n / SR;
    const gap = new Float32Array(Math.round((ph.gapS ?? GAP_DEFAULT_S) * SR));
    for (const f of ph.files) { const y = readAudio(f); parts.push(y, gap); n += y.length + gap.length; }
    bounds.push({ phase: ph.phase, t0, t1: n / SR });
  }
  const y = new Float32Array(n);
  let o = 0; for (const p of parts) { y.set(p, o); o += p.length; }
  return { y, bounds };
}
const chunkEnd = (k, len) => Math.min(len, (k + 1) * CH);
const nChunks = (len) => Math.ceil(len / CH);
const outFile = (st, key) => path.join(CACHE, st, `${key}.json`);
const readCache = (st, key) => JSON.parse(readFileSync(outFile(st, key), "utf8"));
const sha1 = (f32) => createHash("sha1").update(Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength)).digest("hex");
function frozenClock() {
  Object.defineProperty(globalThis, "performance", { value: { now: () => 0, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });
}
function overBudget() { return BUDGET_S > 0 && (Date.now() - T_START) / 1000 > BUDGET_S; }

async function forEachSession(st, fn) {
  mkdirSync(path.join(CACHE, st), { recursive: true });
  let done = 0, skipped = 0, left = 0;
  for (const job of jobs) {
    if (existsSync(outFile(st, job.key))) { skipped++; continue; }
    if (overBudget()) { left++; continue; }
    const t0 = Date.now();
    const out = await fn(job);
    writeFileSync(outFile(st, job.key), JSON.stringify(out));
    done++;
    console.log(`${st} ${job.key} ${out.durS.toFixed(1)} s audio in ${((Date.now() - t0) / 1000).toFixed(1)} s${out.note ? `  ${out.note}` : ""}`);
  }
  console.log(`${st}: ${done} done, ${skipped} already cached, ${left} left (budget)${left ? "" : " — complete"}`);
}

// =================================================================== pitch
if (stage === "pitch") {
  const ORT_DIST = path.join(repo, "node_modules/onnxruntime-web/dist");
  const ort = await imp(path.join(ORT_DIST, "ort.wasm.bundle.min.mjs"));
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = readFileSync(path.join(ORT_DIST, "ort-wasm-simd-threaded.wasm"));
  const { createFireRedRunner, parseKaldiCmvn } = await imp("src/dsp/firered-vad.js");
  const { LOCAL_MODEL_DIR, LOCAL_MODEL_HINT } = await imp("scripts/firered/local-model.mjs");
  const MD = arg("firered", LOCAL_MODEL_DIR);
  if (!existsSync(path.join(MD, "cmvn.ark"))) { console.error(`FireRedVAD model files missing in ${MD}: ${LOCAL_MODEL_HINT}`); process.exit(2); }
  const session = await ort.InferenceSession.create(readFileSync(path.join(MD, "fireredvad_stream_vad_with_cache.onnx")), { executionProviders: ["wasm"] });
  const cmvn = parseKaldiCmvn(readFileSync(path.join(MD, "cmvn.ark")));
  let target = [];
  globalThis.self = { postMessage: (m) => target.push(m) };
  frozenClock();
  const W = await imp("src/dsp/pitch-worker.js");
  const pitchOn = self.onmessage;
  const MAX_TURNS = 2000;

  await forEachSession("pitch", async (job) => {
    const { y, bounds } = buildSession(job);
    const posts = [];
    target = posts;
    W.setVadModelLoaderForTests(async () => ({ runner: createFireRedRunner(ort, session), cmvn }));
    pitchOn({ data: { type: "init", inputSampleRate: SR, vad: { modelBase: "test:" } } });
    for (let i = 0; i < 2000 && !posts.some((m) => m.type === "vad-status" && m.status === "ready"); i++) await turn();
    if (!posts.some((m) => m.type === "vad-status" && m.status === "ready")) throw new Error(`${job.key}: detector not ready`);
    const port = {};
    pitchOn({ data: { type: "audioPort", port } });
    const N = nChunks(y.length), byChunk = [];
    let seen = posts.length, maxTurns = 0, noPost = 0;
    for (let k = 0; k < N; k++) {
      const e = chunkEnd(k, y.length);
      const x = y.slice(k * CH, e);
      port.onmessage({ data: { buffer: x.buffer, contextTime: e / SR } });
      let t = 0;
      for (; t < MAX_TURNS; t++) {
        await turn();
        if (posts.slice(seen).some((m) => m.type === "pitch")) break;
      }
      if (t < MAX_TURNS) maxTurns = Math.max(maxTurns, t + 1); else noPost++;
      const mine = posts.slice(seen);
      seen = posts.length;
      for (const m of mine) {
        if (m.type === "vad-status" && m.status !== "ready") throw new Error(`${job.key}: detector ${m.status} ${m.message ?? ""}`);
        if (m.type === "status" && m.status === "error") throw new Error(`${job.key}: pitch worker error: ${m.message}`);
      }
      byChunk.push(mine.filter((m) => m.type === "pitch").map((m) => [m.voiced ? 1 : 0, m.pitch, m.contextTime, m.vad ? (m.vad.voice ? 1 : 0) : -1, m.vad ? m.vad.p : null]));
    }
    for (let i = 0; i < 200; i++) await turn();
    if (posts.slice(seen).some((m) => m.type === "pitch")) throw new Error(`${job.key}: a post arrived after the last chunk`);
    W.setVadModelLoaderForTests(null);
    // Attribution check: after the tracker's warm-up every chunk k posts once, for frame k - 2 (L = 2).
    let attrBad = 0, multi = 0;
    for (let k = 0; k < N; k++) {
      if (byChunk[k].length > 1) multi++;
      for (const p of byChunk[k]) if (k < 2 || p[2] !== chunkEnd(k - 2, y.length) / SR) attrBad++;
    }
    const flat = byChunk.flat();
    return {
      key: job.key, meta: job.meta, durS: y.length / SR, bounds, nChunks: N, byChunk,
      checks: { posts: flat.length, voiced: flat.filter((p) => p[0]).length, withVad: flat.filter((p) => p[3] >= 0).length,
        vadHidden: flat.filter((p) => p[3] === 0).length, chunksWithoutPost: noPost, chunksWithSeveralPosts: multi, attributionMismatches: attrBad, maxTurnsToPost: maxTurns },
      note: `posts ${flat.length}, vad on ${flat.filter((p) => p[3] >= 0).length}, attr bad ${attrBad}, no post ${noPost}, max turns ${maxTurns}`,
    };
  });
  process.exit(0);
}

// =================================================================== ml
if (stage === "ml") {
  const C = await imp("scripts/heard-as/chain.mjs");
  const { createStreamingResampler, RingWindow, SilenceTracker, windowPeak, TARGET_SAMPLE_RATE, ML_DECISION_HOP_MS, ML_CLASSIFY_HOP_MS, classifyDue } = await imp("src/ml/audio-utils.js");
  const { createUtteranceGate, decideMlWindow } = await imp("src/ml/utterance-gate.js");
  const SILERO = arg("silero", "");
  if (!SILERO || !existsSync(SILERO)) { console.error("--silero=<silero_vad.onnx> is required"); process.exit(2); }
  const detector = await C.loadSpeechDetector(SILERO);
  const classifier = await C.loadClassifier();
  if (!classifier) { console.error("classifier missing: node_modules/@huggingface/transformers/.cache/Alice-Sabrina-Ivy/voice-gender-classifier-onnx-q8-v2"); process.exit(2); }
  const LATE = arg("late", "").split(",").filter(Boolean).map(Number); // e.g. 60
  const LATE_LOAD_MS = 4050;  // the late-panel study's L_0 (T60 j = 0)
  const PARITY = arg("parity", "1") !== "0";

  // chain.mjs replay()'s loop, driven by the pitch stage's cached posts, for a
  // gender worker created at startMs (chunks with end > startMs) whose models
  // are ready at readyMs (decisions and the speech framer from the first chunk
  // end >= readyMs). startMs = readyMs = 0: replay() exactly (checked).
  async function mlLoop(y, byChunk, { startMs = 0, readyMs = 0, speech = null }) {
    const resample = createStreamingResampler(SR, TARGET_SAMPLE_RATE);
    const ring = new RingWindow(C.ML_WINDOW_SAMPLES);
    const gate = createUtteranceGate({ windowMs: 750 });
    const silence = new SilenceTracker();
    let lastGateMode = null, lastInferMs = -Infinity, lastClassifyMs = null;
    const ticks = [], windows = [], probs = [];
    let relay = [];
    const framer = speech ? speech.framer : null;
    framer?.reset();
    const N = nChunks(y.length);
    for (let k = 0; k < N; k++) {
      const e = chunkEnd(k, y.length);
      const audioNowMs = (e / SR) * 1000;
      if (audioNowMs <= startMs) continue; // the worker does not exist yet
      for (const m of relay) gate.notePitchHint({ voiced: m.voiced, pitch: m.pitch, ts: m.contextTime * 1000 });
      relay = [];
      const x16 = resample(y.slice(k * CH, e));
      ring.append(x16);
      const ready = audioNowMs >= readyMs;
      if (framer && ready) {
        for (const f of framer.push(x16, audioNowMs)) {
          const p = await speech.run(f.input);
          probs.push(p);
          gate.noteSpeech({ ts: f.ts, p });
        }
      }
      if (ready && ring.isFull() && audioNowMs - lastInferMs >= ML_DECISION_HOP_MS - 1e-6) {
        const win = ring.snapshot();
        const d = decideMlWindow({ gate, audioNowMs, peak: windowPeak(win), lastGateMode, silenceTracker: silence });
        lastGateMode = d.mode;
        lastInferMs = audioNowMs;
        const classify = d.score && classifyDue(audioNowMs, lastClassifyMs, ML_CLASSIFY_HOP_MS);
        if (classify) lastClassifyMs = audioNowMs;
        if (d.score) windows.push({ audioMs: audioNowMs, mode: d.mode, spanId: d.spanId, classify, win: classify ? win : null });
        ticks.push([audioNowMs, d.voiceState, d.score ? 1 : 0, classify ? 1 : 0]);
      }
      relay = byChunk[k].map((p) => ({ voiced: !!p[0], pitch: p[1], contextTime: p[2] }));
    }
    return { windows, ticks, speechProbs: framer ? probs : null };
  }

  const logitCache = new Map();
  let inferences = 0, cacheHits = 0;
  async function logitOf(win) {
    const h = sha1(win);
    if (logitCache.has(h)) { cacheHits++; return { h, logit: logitCache.get(h) }; }
    const logit = await classifier(win);
    inferences++;
    logitCache.set(h, logit);
    return { h, logit };
  }
  const packWindows = async (ws) => {
    const out = [];
    for (const w of ws) {
      if (w.classify) { const { h, logit } = await logitOf(w.win); out.push([w.audioMs, w.mode, w.spanId, 1, logit, h]); }
      else out.push([w.audioMs, w.mode, w.spanId, 0, null, null]);
    }
    return out;
  };

  await forEachSession("ml", async (job) => {
    const P = readCache("pitch", job.key);
    const { y } = buildSession(job);
    if (nChunks(y.length) !== P.nChunks) throw new Error(`${job.key}: chunk count differs from the pitch cache`);
    inferences = 0; cacheHits = 0;
    const R = await C.replay(y, { sr: SR, speech: detector() });
    // check 1: replay()'s own (synchronous, no voice detector) pitch worker posted what the pitch stage cached
    const flat = P.byChunk.flat().map((p) => [p[2] * 1000, p[0] ? p[1] : 0]);
    let pitchBad = flat.length === R.pitch.length ? 0 : Math.abs(flat.length - R.pitch.length);
    for (let i = 0; i < Math.min(flat.length, R.pitch.length); i++) if (flat[i][0] !== R.pitch[i][0] || flat[i][1] !== R.pitch[i][1]) pitchBad++;
    // check 2: mlLoop (start 0) = replay()
    let loopBad = null;
    if (PARITY) {
      const M = await mlLoop(y, P.byChunk, { speech: detector() });
      loopBad = 0;
      if (M.windows.length !== R.windows.length || M.ticks.length !== R.ticks.length || M.speechProbs.length !== R.speechProbs.length) loopBad++;
      for (let i = 0; i < Math.min(M.windows.length, R.windows.length); i++) {
        const a = M.windows[i], b = R.windows[i];
        if (a.audioMs !== b.audioMs || a.mode !== b.mode || a.spanId !== b.spanId || a.classify !== b.classify || (a.classify && sha1(a.win) !== sha1(b.win))) loopBad++;
      }
      for (let i = 0; i < Math.min(M.ticks.length, R.ticks.length); i++) if (!isDeepStrictEqual(M.ticks[i], R.ticks[i])) loopBad++;
      for (let i = 0; i < Math.min(M.speechProbs.length, R.speechProbs.length); i++) if (M.speechProbs[i] !== R.speechProbs[i]) loopBad++;
    }
    const on0 = { windows: await packWindows(R.windows), ticks: R.ticks };
    const late = {};
    for (const T of LATE) {
      const A = T * 1000, L = await mlLoop(y, P.byChunk, { startMs: A, readyMs: A + LATE_LOAD_MS, speech: detector() });
      late[`T${T}`] = { startMs: A, readyMs: A + LATE_LOAD_MS, windows: await packWindows(L.windows), ticks: L.ticks };
    }
    const nCl = on0.windows.filter((w) => w[3]).length;
    return {
      key: job.key, durS: y.length / SR, on0, late,
      checks: { pitchMismatchesVsReplay: pitchBad, loopMismatchesVsReplay: loopBad, decisions: R.ticks.length, scored: R.windows.length, classified: nCl, inferences, cacheHits },
      note: `decisions ${R.ticks.length}, scored ${R.windows.length}, classified ${nCl}, inferences ${inferences} (cache hits ${cacheHits}), pitch mismatches ${pitchBad}, loop mismatches ${loopBad}`,
    };
  });
  process.exit(0);
}

// =================================================================== res
if (stage === "res") {
  const baseArg = arg("base", "");
  if (!baseArg) { console.error("--base=<base source tree> is required"); process.exit(2); }
  const BASE = path.resolve(baseArg);
  for (const f of ["src/resonance/resonance-worker.js", "public/resonance-lab/vtln_warp.json", "public/resonance-lab/reference.json"]) {
    if (!existsSync(path.join(BASE, f))) { console.error(`base tree: ${f} missing`); process.exit(2); }
  }
  const { createPostClock } = await imp("src/resonance/postClock.js");
  const { createLegacyPostClock } = await imp("scripts/resonance/legacy-post-clock.mjs");
  let sink = [];
  globalThis.self = { postMessage: (m) => sink.push(m) };
  frozenClock();
  let assetRoot = repo;
  globalThis.fetch = async (url) => {
    const file = path.join(assetRoot, "public", "resonance-lab", String(url).split("resonance-lab/").pop());
    if (!existsSync(file)) return { ok: false, status: 404, json: async () => null };
    const body = readFileSync(file, "utf8");
    return { ok: true, status: 200, json: async () => JSON.parse(body) };
  };
  // scripts/resonance/post-clock-check.mjs loadWorker(): its own module instance (URL query), optional in-memory rewrite
  async function loadWorker(file, tag = "", transform = null) {
    const url = pathToFileURL(file).href + (tag ? `?${tag}` : "");
    let hook = null, applied = false;
    if (transform) {
      hook = registerHooks({
        load(u, context, next) {
          const r = next(u, context);
          if (u !== url) return r;
          applied = true;
          return { ...r, source: transform(Buffer.from(r.source).toString("utf8")) };
        },
      });
    }
    self.onmessage = null;
    try { await import(url); } finally { hook?.deregister(); }
    if (transform && !applied) throw new Error(`load hook did not see ${url}`);
    const on = self.onmessage;
    if (typeof on !== "function") throw new Error(`${file}: no onmessage installed`);
    self.onmessage = null;
    return on;
  }
  const HEAD_DUE = "const due = postClock.add(x.length);";
  const replaceOnce = (src, from, to) => {
    const n = src.split(from).length - 1;
    if (n !== 1) throw new Error(`expected 1 occurrence of ${JSON.stringify(from)}, found ${n}`);
    return src.replace(from, to);
  };
  const WORKERS = {
    headEvery: { root: repo, on: await loadWorker(path.join(repo, "src/resonance/resonance-worker.js"), "everyChunk",
      (s) => replaceOnce(s, HEAD_DUE, "const due = (postClock.add(x.length), true); // every chunk (D1 cadence/chain.mjs)")) },
    head: { root: repo, on: await loadWorker(path.join(repo, "src/resonance/resonance-worker.js")) },
    base: { root: BASE, on: await loadWorker(path.join(BASE, "src/resonance/resonance-worker.js")) },
  };
  async function runWorker(w, y, hints) {
    assetRoot = w.root;
    sink = [];
    await w.on({ data: { type: "init", sampleRate: SR, assetBase: "/" } });
    if (sink.at(-1)?.status !== "ready") throw new Error(`resonance init: ${JSON.stringify(sink)}`);
    const port = {};
    w.on({ data: { type: "audioPort", port } });
    const states = [], statuses = [];
    const N = nChunks(y.length);
    for (let k = 0; k < N; k++) {
      sink = [];
      const e = chunkEnd(k, y.length);
      port.onmessage({ data: { buffer: y.slice(k * CH, e).buffer, contextTime: e / SR } });
      for (const h of hints[k]) w.on({ data: h });
      for (const m of sink) {
        if (m.type === "state") states.push({ c: k, m });
        else statuses.push({ c: k, ...m });
      }
    }
    return { states, statuses };
  }

  await forEachSession("res", async (job) => {
    const P = readCache("pitch", job.key);
    const { y } = buildSession(job);
    const N = nChunks(y.length);
    if (N !== P.nChunks) throw new Error(`${job.key}: chunk count differs from the pitch cache`);
    // the hook's relay with the voice gate on (useAudioPipeline.js handlePitchMessage)
    const hints = P.byChunk.map((ps) => ps.map((p) => ({ type: "pitch-hint", voiced: p[3] === 0 ? false : !!p[0], pitch: p[1], contextTime: p[2] })));
    const R = {};
    for (const k of ["headEvery", "head", "base"]) R[k] = await runWorker(WORKERS[k], y, hints);
    const every = R.headEvery;
    if (every.states.length !== N || !every.states.every((s, i) => s.c === i)) throw new Error(`${job.key}: every-chunk worker did not post at every chunk`);
    const cmp = (run) => {
      let bad = 0;
      for (const p of run.states) if (!isDeepStrictEqual(p.m, every.states[p.c].m)) bad++;
      return { posts: run.states.length, mismatches: bad };
    };
    const clockChunks = (clock) => { const out = []; for (let k = 0; k < N; k++) if (clock.add(chunkEnd(k, y.length) - k * CH)) out.push(k); return out; };
    const c200 = clockChunks(createPostClock(SR)), c225 = clockChunks(createLegacyPostClock(SR));
    const headChunks = R.head.states.map((s) => s.c), baseChunks = R.base.states.map((s) => s.c);
    const statuses = Object.fromEntries(Object.entries(R).map(([k, r]) => [k, r.statuses]));
    const invalid = Object.values(statuses).some((s) => s.length > 0);
    const checks = {
      head: cmp(R.head), base: cmp(R.base),
      headChunksEqualPostClock: isDeepStrictEqual(headChunks, c200), baseChunksEqualLegacyClock: isDeepStrictEqual(baseChunks, c225),
      invalid,
    };
    return {
      key: job.key, durS: y.length / SR, nChunks: N,
      every: every.states.map(({ m }) => [m.u, m.uPlain, m.startU, m.fill, m.verdict, m.sinceResumeS, m.voicedS, m.n, m.narrowband?.on ?? null]),
      c200, c225, statuses, checks,
      note: `head ${checks.head.posts} posts ${checks.head.mismatches} bad, base ${checks.base.posts} posts ${checks.base.mismatches} bad, clocks ${checks.headChunksEqualPostClock}/${checks.baseChunksEqualLegacyClock}${invalid ? " INVALID (status)" : ""}`,
    };
  });
  process.exit(0);
}
