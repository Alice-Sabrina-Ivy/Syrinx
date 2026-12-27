// pitch-worker.js — On-device pitch detection via Boersma-style
// autocorrelation (Praat AC method) with a bounded-Viterbi path tracker.
//
// Replaces SwiftF0 (ONNX CNN), cut over 2026-06-09. SwiftF0 confidently
// reported 2×F0 on weak-fundamental phonation (H2 louder than H1 —
// routine in voice training) in the 80–110 Hz low register on real
// session audio, far more often than the tuned AC detector (private
// measurement), at corpus parity or better on two of four
// ground-truth corpora and ~25–50× less compute (0.21 ms/frame pure JS
// vs 5–11 ms browser-WASM inference). Decision data:
// measurements/boersma-ac-tuning-2026-06-09.md (the 2026-06-09 session
// comparison and detector shootout are private measurements, kept outside
// this repo).
//
// Streaming protocol (cadence unchanged from the SwiftF0 era):
//   Each capture chunk arrives at ~25 ms cadence with `contextTime`
//   (AudioContext seconds). We resample to 16 kHz via linear
//   interpolation, maintain a rolling 1280-sample (80 ms) buffer, and
//   evaluate candidates on every chunk once the buffer is full. The
//   path tracker (octave-jump + voiced/unvoiced transition costs, the
//   retired pYIN's bounded-Viterbi pattern) decodes the frame that is
//   `lookback` hops old — so each posted pitch describes audio centered
//   40 ms before the latest sample of a chunk L hops in the past
//   (~90 ms total display latency at the deployed L=2 vs SwiftF0's
//   ~56 ms; the trade for octave-flip rates at Praat parity).
//
// Protocol:
//   main → worker: { type: "init", inputSampleRate, diag?, vad?, net? }
//                  { type: "audioPort", port }       MessagePort from captureSource
//                  { type: "net", on }               shall the pitch network draw the line? (Settings, at any time)
//                  { type: "pause" } | { type: "resume" } the network only: the page, when the computer is full (audio/loadControl.js)
//                  { type: "save" } | { type: "end" } the microphone's last minute, please (end: Mic off, nothing else follows)
//                  { type: "forget" }                what the last minute holds so far
//   worker → main: { type: "status", status, message? }     "ready"|"error"
//                  { type: "pitch", pitch, confidence, voiced, ts, contextTime, triggerTime, early?, inferMs?, vad?, vadMs?,
//                    detector, line: [{ t, hz, conf, regular }], levelDb, own, clock? }     the second row: audio/pitchPost.js; clock (with a
//                    network): how far the audio clock was behind the computer's when the capture sent the chunk, ms (audio/lineFeed.js)
//                  { type: "vad-status", status, message? } (voice detector, below)
//                  { type: "net-status", status, reason?, message? } (pitch-net/netReader.js)
//                  { type: "load", behindS }         once a second (audio/loadControl.js); { short: true } with it: see the lag safeguard
//                  { type: "mic", cut, now }         sounds are being cut out, now: into the voice, in the last seconds (cutMic.js), on every change
//                  { type: "wav", buffer, end }      the last minute (lastMinute.js)
//
// The pitch network (pitch-net/, 2026-12-22), only when init carries `net: { assetBase, on }`, as the app's does: it reads the same chunks,
// from the microphone, before the hum filter, and draws the line (`detector`, `line`) once it is loaded; the detector below keeps running, sends its
// fields as ever, and draws while there is no network. One thread holds both and the voice detector:
// measurements/pitch-network-live-2026-12-22.md.
//
// Voice detector (the voice gate: noise-detector try-out 2026-10-20, merged
// into cue-strip 2026-10-21; src/dsp/firered-vad.js,
// measurements/noise-detector-tryout-2026-10-20.md).
// Only when init carries `vad: { modelBase, source? }` (the app does: the
// Hugging Face mirror at the commit firered-vad.js pins, source "mirror"
// (the app's own models/firered/, source "app", only for offline development
// with mirrorCommit set to null); the Node
// harnesses that drive this worker do not, and then nothing below runs and
// the worker is exactly as before). FireRedVAD runs on this worker's own
// 16 kHz stream (the resampler's output, before the notch), hop by hop, so
// the decision for the pitch message of chunk k is computed from the audio up
// to the end of chunk k — the alignment the 2026-10-20 screen scored. Each
// pitch message then carries `vad: { p, voice }` (p = smoothed score at the
// hop; voice = the R1 h decision). The main thread hides the pitch display,
// the HNR readout and (through its pitch hint) the resonance position when
// voice is false and the user's setting is on; every other consumer (DSP / ML
// hints, heard-as, pitch-only warning) gets the posted pitch unchanged. While
// the model loads, or if it is unavailable,
// messages carry no `vad` (not gated); when it arrives, the audio that waited
// for it (the last 4 s at most) is scored a little per hop, and messages carry
// no `vad` until that has caught up (createVoiceDetector). The model runs
// through onnxruntime-web (asynchronous), so once it is ready chunks are
// processed through a promise chain that keeps them in order.
//
// Lag safeguard (2026-12-21, measurements/load-control-2026-12-21.md): the
// pitch display must not wait for the detector. A hop whose chunk has waited
// more than VAD_LIMIT_S for its turn does without the detector (no `vad`,
// unless its hangover or a "no voice" of just now covers the hop) and its
// sound waits for it; when more than half of the last
// 10 s went that way it pauses (status "slow") for 20 s, doubling to 160 s
// (createOverloadGuard), then starts afresh ("ready"). Off for the session would
// be too much: one stop of the computer is enough to get there.
// The pitch network goes first: while it runs, the detector is not paused, and
// the page is told instead (load, short: true), which stops the next reader the
// line can do without.
// The wait is measured (`sentAt` in the chunk, audio/loadControl.js
// createBehind). Adding up the handling times instead
// misses the time between two chunks: 0.3 ms of
// it a chunk put the line 7 s behind within 10 minutes, unnoticed. Nor is it
// "chunks waiting": onnxruntime-web's run() finishes without yielding to the
// event loop, so the next chunk's message is never dispatched while one is
// being handled. Nor wall clock minus stream time: that would also count a
// main-thread stall (the MSTP capture reader runs there; its chunks then come
// late and all at once), lost audio, and the audio clock's drift.
//
// (The main thread tears workers down via Worker.terminate(). The
// SwiftF0-era inference timeout machinery is gone — the detector is a
// synchronous pure function; there is nothing to hang.)
//
// `pitch`     — Hz, or null when the decoded frame is unvoiced OR decodes
//               above PITCH_DISPLAY_RANGE.high (see processChunk)
// `confidence`— [0, 1]; preserves the SwiftF0-era invariant that
//               pitch !== null ⟺ confidence ≥ 0.5, so the silence
//               gate's voicedness arm (pitchGate.js, threshold 0.5)
//               works unchanged. Derived from the decoded frame's
//               best-candidate strength vs its unvoiced strength.
// `voiced`    — pitch !== null
// `ts`        — wall-clock epoch ms when the frame was decoded
// `contextTime`— AudioContext seconds of the LATEST sample of the
//               decoded frame's chunk (i.e. the chunk L hops back —
//               the ring below carries it through the decode delay).
// `inferMs`   — candidates+decode duration, only when init.diag === true.

import {
  createBoersmaAC,
  createPathTracker,
  createHarmonicVoicingGuard,
  LOW_GUARD,
  lowHarmonics,
  BOERSMA_FRAME_LENGTH_16K,
} from "./boersma-ac.js";
import { createNoiseNotch, isNearNotch } from "./noise-notch.js";
import { createStreamingResampler } from "../ml/audio-utils.js";
import { PITCH_DISPLAY_RANGE } from "../utils/constants.js";
import { AC, HALF_WINDOW_S, NET } from "../audio/pitchPost.js";
import { createBehind, LOAD } from "../audio/loadControl.js";
import { createOverloadGuard } from "../resonance/overloadGuard.js";
import { createCutMicCheck, loudest } from "./cutMic.js";
import { createLastMinute } from "./lastMinute.js";
import { createVoiceDetector, createFireRedRunner, parseKaldiCmvn, loadFireRedFiles } from "./firered-vad.js";
import { createNetReader } from "../pitch-net/netReader.js";
import { createDetectorSwitch } from "../pitch-net/detectorSwitch.js";

const TARGET_SAMPLE_RATE = 16000;
const FRAME_LENGTH = BOERSMA_FRAME_LENGTH_16K; // 1280 = 80 ms

let inputSampleRate = 48000;
let _diag = false;
let ready = false;

let detector = null;
let tracker = null;
// Persistent-peak tonal-interferer notch (fan hum, mains harmonics) —
// applied to the resampled stream BEFORE the analysis buffer. Tonal
// noise is the one measured pitch catastrophe (octave capture + false
// voicing); the tracker only notches narrow peaks that stay
// frequency-stable for >=5 s at ~90 % duty, which measured speech
// never does. measurements/noise-robustness-oracle-2026-07-19.md +
// noise-notch-validation section.
let noiseNotch = null;
// Harmonic-structure voicing guard (SWIPE-flavored; see
// createHarmonicVoicingGuard in boersma-ac.js). Vetoes sustained
// voicing whose spectrum lacks >=2 harmonics of the decoded F0 — the
// noise class that survives the notch (broadband shaped through the
// pitch band, e.g. "white noise" videos through speaker/room
// resonances). Debounced so transient weak speech frames pass.
let harmonicGuard = null;
let lowFails = 0; // frames in a row that failed the low-pitch test
const LOW_GUARD_DEBOUNCE = 4; // as createHarmonicVoicingGuard's
// Delay line of analysis-buffer copies so the guard evaluates the
// DECODED frame's audio (the tracker delays decoding by L hops).
let bufferDelayLine = [];

// Rolling 16 kHz analysis buffer. Newest samples at the tail; zeros at
// the front until warm.
const buffer16k = new Float32Array(FRAME_LENGTH);
let buffer16kFill = 0;

// Per-frame metadata ring, carried through the tracker's decode delay so
// each decoded pitch is posted with ITS OWN frame's contextTime, level and
// strength data (not the just-arrived chunk's). Length lookback+1.
let frameMeta = [];

// Voice detector state (see the header). vadDetector exists from init
// (its front end runs from the first sample) until the model is found to be
// unavailable or broken, and not while it is paused; vadQueue is the in-order chain used once the
// model is ready.
let vadDetector = null;
let vadQueue = null;
let vadQueued = 0;
let vadGen = 0;
let vadModel = null;          // { runner, cmvn } once loaded
let vadGuard = null;          // pauses the detector (vadDetector is null meanwhile) when it cannot keep up
let vadFails = [];            // stream times of its failed model calls
let load = null;              // how far this worker is behind
let turnAt = -Infinity, passedS = 0; // sound that may count for the guard: no more than time has passed
let lastMinute = null, cutMic = null, micCut = { cut: false, now: false };
let streamSamplesIn = 0;      // input samples since init: hop time = samplesIn / inputSampleRate
let reader = null, drawing = null; // the pitch network and who draws the line; null: init without `net`
export const VAD_LIMIT_S = 0.1;
const RESERVE_S = 0.25;       // passedS at most: what is worked off after a stop is no fault of the detector
const MAX_FAILS = 3, FAILS_WITHIN_S = 60; // as net-worker.js

// Test seam (tests/dsp/pitch-worker-vad-test.js drives this worker in Node):
// replaces how the model is obtained — fetching and checking the files and
// creating the onnxruntime-web session — with a function returning
// { runner, cmvn }. Everything after it (the chain, the lag safeguard, the
// detector and gate) is the code the app runs. null = the app's loader.
let vadModelLoader = null;
export function setVadModelLoaderForTests(fn) {
  vadModelLoader = typeof fn === "function" ? fn : null;
}

// The same for the pitch network (tests/pitch-net/): assetBase -> { module, net }.
let netLoader;
export function setNetLoaderForTests(fn) {
  netLoader = typeof fn === "function" ? fn : undefined;
}

function vadStatus(s, message) {
  self.postMessage({ type: "vad-status", status: s, ...(message ? { message } : {}) });
}

// The app's loader: the two model files (size + sha256 checked) and an
// onnxruntime-web WASM session -> { runner, cmvn }.
async function loadVadModel(cfg) {
  const { onnx: onnxBytes, cmvn: cmvnBytes } = await loadFireRedFiles({
    kind: cfg.source === "mirror" ? "mirror" : "app",
    base: String(cfg.modelBase),
  });
  const cmvn = parseKaldiCmvn(cmvnBytes);
  // onnxruntime-web's WASM build and the app's own copy of its plain
  // runtime file (shipped since 2026-10-07 for Safari; src/ml/
  // ort-runtime-files.js) — no new download source. Imported here so the
  // Node harnesses that load this worker never touch them.
  const [ort, files, paths] = await Promise.all([
    import("onnxruntime-web/wasm"),
    import("../ml/ort-runtime-files.js"),
    import("../ml/ort-wasm-paths.js"),
  ]);
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = paths.selfHostedWasmPaths({ wasm: paths.ORT_RUNTIME_VARIANTS.plain.wasm }, files.ORT_RUNTIME_URLS);
  const session = await ort.InferenceSession.create(onnxBytes, { executionProviders: ["wasm"] });
  return { runner: createFireRedRunner(ort, session), cmvn };
}

async function loadVad(cfg, gen) {
  vadStatus("loading");
  try {
    const model = await (vadModelLoader ?? loadVadModel)(cfg);
    if (gen !== vadGen || !vadDetector) return;
    vadModel = model;
    vadDetector.setModel(model);
    vadStatus("ready");
  } catch (err) {
    if (gen !== vadGen) return;
    vadDetector = null;
    vadStatus(err?.code === "unavailable" ? "unavailable" : "error", String(err?.message || err));
  }
}

function status(s, message, extra) {
  self.postMessage({
    type: "status",
    status: s,
    ...(message ? { message } : {}),
    ...(extra ?? {}),
  });
}

// Streaming linear resampler (audio-utils createStreamingResampler,
// 2026-07-20): carries fractional phase + the previous chunk's last
// sample across chunks. The old per-chunk resampleLinear restarted its
// phase every 25 ms, splicing ~0.8 source samples out of every chunk
// boundary at 44.1 kHz — a measured +0.094 % (~1.6 cent) pitch bias.
// Instantiated in init once inputSampleRate is known.
let resample = null;

function appendToBuffer(incoming) {
  const k = incoming.length;
  if (k === 0) return;
  if (k >= FRAME_LENGTH) {
    buffer16k.set(incoming.subarray(k - FRAME_LENGTH));
    buffer16kFill = FRAME_LENGTH;
    return;
  }
  buffer16k.copyWithin(0, k, FRAME_LENGTH);
  buffer16k.set(incoming, FRAME_LENGTH - k);
  buffer16kFill = Math.min(FRAME_LENGTH, buffer16kFill + k);
}

// Map a decoded frame to the confidence value posted to the main thread.
// Preserves the SwiftF0-era invariant pitch!==null ⟺ confidence ≥ 0.5
// that the silence gate's voicedness arm depends on; the magnitude
// reflects how decisively the frame's best voiced candidate beat (or
// lost to) its unvoiced option.
function frameConfidence(voiced, meta) {
  const delta = meta ? meta.bestStrength - meta.unvoicedStrength : 0;
  const c = 0.5 + delta;
  return voiced ? Math.min(1, Math.max(0.5, c)) : Math.max(0, Math.min(0.499, c));
}

function levelDb(x) {
  let e = 0;
  for (let i = 0; i < x.length; i++) e += x[i] * x[i];
  return 10 * Math.log10(e / x.length + 1e-12);
}

// One capture chunk -> { out: the pitch message to post (or null), t: the
// hop's stream time (s), vadMs, net: the network's values (or null) } ; null when the chunk is not a hop.
function processChunk(msg) {
  const hop = detect(msg);
  if (hop && typeof msg.sentAt === "number" && typeof msg.contextTime === "number") hop.clock = msg.sentAt - 1000 * msg.contextTime;
  if (hop && reader?.working) {
    const t0 = _diag ? performance.now() : 0;
    hop.net = reader.hear(new Float32Array(msg.buffer), typeof msg.contextTime === "number" ? msg.contextTime : null, humLines);
    if (_diag && hop.out) hop.out.netMs = performance.now() - t0;
  }
  return hop;
}

/** the hum filter's lines with the width the network leaves out around them: isNearNotch's */
const humLines = () => noiseNotch.activeLines().map(({ freq, dev }) => [freq, Math.max(0.02 * freq, 6 * dev)]);

function detect(msg) {
  if (!ready || !msg || !msg.buffer) return null;
  const incoming = new Float32Array(msg.buffer);
  if (incoming.length === 0) return null;
  streamSamplesIn += incoming.length;
  const hop = { out: null, t: streamSamplesIn / inputSampleRate, vadMs: 0 };
  const t0 = _diag ? performance.now() : 0;
  const x16 = resample(incoming);
  if (vadDetector) {
    const v0 = _diag ? performance.now() : 0;
    vadDetector.pushAudio(x16); // copies the samples before the notch below runs
    if (_diag) hop.vadMs += performance.now() - v0;
  }
  appendToBuffer(noiseNotch.process(x16 === incoming ? x16.slice() : x16)); // (from a 16 kHz microphone it is the chunk itself, which the network still has to hear)
  if (buffer16kFill < FRAME_LENGTH) return hop;

  const frameCandidates = detector.candidates(buffer16k);
  frameMeta.push({
    contextTime: typeof msg.contextTime === "number" ? msg.contextTime : null,
    levelDb: levelDb(incoming),
    bestStrength: frameCandidates.voiced.length > 0 ? frameCandidates.voiced[0].strength : 0,
    unvoicedStrength: frameCandidates.unvoicedStrength,
  });
  bufferDelayLine.push(Float32Array.from(buffer16k));
  if (bufferDelayLine.length > tracker.config.lookback + 1) bufferDelayLine.shift();
  const decoded = tracker.emit(frameCandidates);
  // (the voice detector's front end above is timed separately, in vadMs)
  const inferMs = _diag ? performance.now() - t0 - hop.vadMs : null;

  // Tracker warm-up: no decode for the first `lookback` frames.
  if (frameMeta.length <= tracker.config.lookback) return hop;
  const meta = frameMeta.shift();

  // Ghost-voicing veto: never report a pitch AT an actively-notched
  // interferer line (or its octave) — see isNearNotch in noise-notch.js.
  // The notch rarely removes an interferer completely (unpromoted
  // harmonics, wobble outside the notch, rumble), and the residual is
  // still periodic at the line frequency. Narrow (+-2 %, widened only for
  // wobbling lines) since 2026-10-03: the old +-4 % window around f/2, f
  // and 2f blanked real voice across whole registers.
  let vetoed = decoded;
  if (vetoed > 0 && isNearNotch(vetoed, noiseNotch.activeLines())) vetoed = null;
  // Above the display range: post as UNVOICED. The detector searches to
  // 2x the display ceiling (boersma-ac.js maxPitchHz 800) precisely so
  // that phonation above 400 Hz decodes at its true F0 here instead of
  // aliasing to a confident half-pitch value inside the display range
  // (2026-10-03: with the old 400 Hz search ceiling a large share of such
  // frames on the private session recordings painted at half). Applied
  // BEFORE the harmonic guard so these frames never advance its fail
  // streak (posting them after the guard let spurious high decodes build
  // a streak that then vetoed correct low-voice frames: PTDB male
  // -0.8 pp). Unvoiced keeps the pitch !== null <=> confidence >= 0.5
  // invariant (frameConfidence below) and every consumer's range assumption (trace, readout,
  // session stats, formant/ML hints) unchanged.
  // measurements/pitch-ceiling-2026-10-03.md
  if (vetoed > PITCH_DISPLAY_RANGE.high) vetoed = null;
  // Harmonic-structure guard on the decoded frame's own audio (delay
  // line front = the frame L hops back).
  const asked = vetoed > 0 ? vetoed : null;
  if (vetoed > 0 && !harmonicGuard.check(bufferDelayLine[0], vetoed, TARGET_SAMPLE_RATE)) {
    vetoed = null;
  }
  // A low pitch the guard cannot judge (boersma-ac.js LOW_GUARD) is asked again with a test that can; postHop uses the
  // answer only when the voice detector hears a voice at this hop. Same debounce as the guard.
  if (asked !== null && asked < LOW_GUARD.belowHz) {
    lowFails = lowHarmonics(bufferDelayLine[0], asked, TARGET_SAMPLE_RATE) >= LOW_GUARD.partials ? 0 : lowFails + 1;
    if (vetoed === null && lowFails < LOW_GUARD_DEBOUNCE) hop.low = { pitch: asked, confidence: frameConfidence(true, meta) };
  } else if (vetoed > 0) lowFails = 0;
  const voiced = vetoed !== null && vetoed !== undefined && vetoed > 0;
  // The next post's pitch when the tracker can no longer change it (most
  // voiced frames), through the same three checks: the pitch line's tip
  // (audio/earlyTip.js). Only a hum-filter line that comes or goes within
  // this hop can still make the next post differ.
  // measurements/early-tip-2026-12-15.md
  const next = tracker.settled();
  const early = next > 0 && next <= PITCH_DISPLAY_RANGE.high && !isNearNotch(next, noiseNotch.activeLines())
    && harmonicGuard.peek(bufferDelayLine[1], next, TARGET_SAMPLE_RATE) ? next : null;
  hop.out = {
    type: "pitch",
    pitch: voiced ? vetoed : null,
    confidence: frameConfidence(voiced, meta),
    voiced,
    ts: performance.timeOrigin + performance.now(),
    contextTime: meta.contextTime,
    detector: AC,
    levelDb: meta.levelDb,
    own: null, // the page decides (audio/ownVoice.js), and only for the network's line
    // The chunk whose arrival produced this post (lookback chunks after the
    // decoded frame's): what the page pairs DSP frames on (audio/hopPairing.js).
    triggerTime: typeof msg.contextTime === "number" ? msg.contextTime : null,
    ...(early !== null ? { early } : {}),
    ...(_diag && inferMs !== null ? { inferMs } : {}),
    // Active notch frequencies (empty ⇒ omitted, the overwhelmingly
    // common case). Not diag-gated: a diagnostic / field-observability
    // field (diag snapshots, the session oracle). Not relayed to the ML
    // worker since 2026-10-07 — its utterance gate dropped the sub-floor
    // voicing probe that consumed them (audio-utils subFloorVoiced).
    ...(noiseNotch.activeFreqs().length > 0
      ? { notchedFreqs: noiseNotch.activeFreqs() }
      : {}),
  };
  return hop;
}

// vad: the detector's decision for this hop (null: none). timed: the
// detector worked on this hop with its model loaded (diag: vadMs is posted
// then, also on the hops that carry no decision while it catches up).
function postHop(hop, vad, timed = false) {
  if (!hop || !hop.out) return;
  if (vad) hop.out.vad = { p: vad.p, voice: vad.voice };
  if (vad?.voice && hop.low) Object.assign(hop.out, hop.low, { voiced: true });
  const { contextTime, pitch, confidence } = hop.out;
  const line = [{ t: contextTime === null ? null : contextTime - HALF_WINDOW_S, hz: pitch, conf: confidence, regular: null }];
  if (reader) {
    drawing.want(reader.working ? NET : AC);
    if (hop.clock != null) hop.out.clock = hop.clock;
    const { detector, line: drawn } = drawing.next(hop.t, { [AC]: line, ...(hop.net ? { [NET]: hop.net } : {}) });
    hop.out.detector = detector; hop.out.line = drawn;
  } else hop.out.line = line;
  if (_diag && (vad || timed)) hop.out.vadMs = hop.vadMs;
  self.postMessage(hop.out);
}

const seconds = (data) => (data?.buffer ? data.buffer.byteLength / Float32Array.BYTES_PER_ELEMENT / inputSampleRate : 0);

/** A chunk's turn has come. -> how long it has waited, s */
function turn(data) {
  const now = performance.now();
  passedS = Math.min(RESERVE_S, passedS + Math.max(0, now - turnAt) / 1000); turnAt = now;
  return load.turn(data?.sentAt);
}

function freshVad() {
  vadModel.runner.reset?.();
  vadDetector = createVoiceDetector();
  vadDetector.setModel(vadModel);
}

// The lag safeguard (see the header): a hop of s seconds with the model there, scored by the detector or not, or a chunk of its pause.
function guardVad(s, scored) {
  if (passedS < s) return;
  passedS -= s;
  const word = vadGuard.add(scored ? 0 : 1000 * s, s);
  if (word === "overloaded" && reader?.working) {
    vadGuard = createOverloadGuard({ calmS: LOAD.calmS });
    self.postMessage({ type: "load", behindS: VAD_LIMIT_S, short: true });
  } else if (word === "overloaded") {
    vadDetector = null;
    vadStatus("slow", "the voice detector could not keep up with the sound; it tries again after a pause");
  } else if (word === "resume") {
    freshVad();
    vadStatus("ready");
  }
}

// Synchronous path (no detector, or its model not ready yet): exactly the
// pre-try-out worker, plus the detector's front end and hop bookkeeping.
function handleChunkSync(data) {
  turn(data);
  noteCuts(data, null);
  const hop = processChunk(data);
  if (hop && vadDetector) vadDetector.noteHop(hop.t);
  postHop(hop, null);
  if (hop && vadGuard?.paused()) guardVad(seconds(data), false);
}

// Asynchronous path (model ready): the pitch part runs at once, the post
// waits for the detector's decision on the same hop.
async function handleChunkAsync(data) {
  const wait = turn(data) > VAD_LIMIT_S, s = seconds(data), peak = peakOf(data);
  const hop = processChunk(data);
  let vad = null;
  if (hop) {
    let timed = false;
    if (vadDetector?.ready) {
      timed = true;
      const v0 = _diag ? performance.now() : 0;
      try {
        vad = wait ? vadDetector.wait(hop.t) : await vadDetector.hop(hop.t);
        guardVad(s, vad !== null && "on" in vad);
      } catch (err) {
        vad = null;
        vadFails = vadFails.filter((t) => hop.t - t < FAILS_WITHIN_S);
        if (vadFails.push(hop.t) <= MAX_FAILS) freshVad();
        else { vadDetector = null; vadStatus("error", String(err?.message || err)); }
      }
      if (_diag) hop.vadMs += performance.now() - v0;
    } else if (vadDetector) {
      vadDetector.noteHop(hop.t);
    } else if (vadGuard?.paused()) guardVad(s, false);
    postHop(hop, vad, timed);
  }
  noteCuts(data, vad?.p ?? null, peak);
}

// Every chunk when it comes, also the ones that then wait for the detector.
function noteMic(data) {
  if (!data?.buffer?.byteLength) return;
  lastMinute.add(new Float32Array(data.buffer));
}

// Every chunk in its turn, with the detector's score (null: none). peak: taken before processChunk, whose filters may work in the chunk itself.
const peakOf = (data) => (data?.buffer ? loudest(new Float32Array(data.buffer)) : 0);
function noteCuts(data, p, peak = peakOf(data)) {
  if (!data?.buffer?.byteLength) return;
  const cut = cutMic.push(seconds(data), peak, p);
  if (cut.cut !== micCut.cut || cut.now !== micCut.now) { micCut = cut; self.postMessage({ type: "mic", ...cut }); }
}

function attachAudioPort(port) {
  port.onmessage = (e) => {
    noteMic(e.data);
    if (!vadQueue && !vadDetector?.ready) {
      try {
        handleChunkSync(e.data);
      } catch (err) {
        status("error", String(err?.message || err));
      }
      return;
    }
    // In order behind any chunk still being handled.
    vadQueued++;
    const data = e.data;
    vadQueue = (vadQueue ?? Promise.resolve())
      .then(() => handleChunkAsync(data))
      .catch((err) => status("error", String(err?.message || err)))
      .finally(() => {
        vadQueued--;
        if (vadQueued === 0) vadQueue = null;
      });
  };
}

self.onmessage = (e) => {
  const msg = e.data;
  if (!msg || !msg.type) return;
  switch (msg.type) {
    case "init":
      if (typeof msg.inputSampleRate === "number") inputSampleRate = msg.inputSampleRate;
      _diag = msg.diag === true;
      detector = createBoersmaAC(TARGET_SAMPLE_RATE, FRAME_LENGTH);
      tracker = createPathTracker();
      noiseNotch = createNoiseNotch(TARGET_SAMPLE_RATE);
      harmonicGuard = createHarmonicVoicingGuard();
      lowFails = 0;
      bufferDelayLine = [];
      resample = createStreamingResampler(inputSampleRate, TARGET_SAMPLE_RATE);
      buffer16k.fill(0);
      buffer16kFill = 0;
      frameMeta = [];
      streamSamplesIn = 0;
      vadGen++;
      vadQueue = null;
      vadQueued = 0;
      vadModel = null;
      vadGuard = createOverloadGuard({ calmS: LOAD.calmS });
      vadFails = [];
      load = createBehind((behindS) => self.postMessage({ type: "load", behindS }));
      turnAt = -Infinity;
      passedS = 0;
      lastMinute = createLastMinute(inputSampleRate);
      cutMic = createCutMicCheck();
      micCut = { cut: false, now: false };
      vadDetector = null;
      if (msg.vad && typeof msg.vad.modelBase === "string") {
        vadDetector = createVoiceDetector(); // fresh state per start
        loadVad(msg.vad, vadGen);
      }
      reader?.want(false);
      reader = null; drawing = null;
      if (msg.net) {
        drawing = createDetectorSwitch(AC);
        reader = createNetReader({ rate: inputSampleRate, assetBase: msg.net.assetBase, load: netLoader, say: (m) => self.postMessage({ type: "net-status", ...m }) });
        reader.want(msg.net.on);
      }
      ready = true;
      // Same "ready" shape the SwiftF0 worker posted so diag snapshots
      // keep recording which pitch backend loaded; modelUrl is null and
      // device is "js" on this pure-JS path.
      status("ready", null, {
        modelUrl: null,
        device: "js",
        detector: "boersma-ac",
        threshold: detector.config.voicingThreshold,
      });
      break;
    case "audioPort":
      attachAudioPort(msg.port);
      break;
    case "net":
      reader?.want(msg.on);
      break;
    case "pause":
    case "resume":
      reader?.[msg.type]();
      break;
    case "forget": // "Delete all data"
      lastMinute.clear();
      break;
    case "save":
    case "end": {
      const buffer = lastMinute.wav();
      self.postMessage({ type: "wav", buffer, end: msg.type === "end" }, [buffer]);
      break;
    }
  }
};
