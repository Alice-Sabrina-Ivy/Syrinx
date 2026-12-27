// net-worker.js — the learned resonance line, live. One more capture consumer: audio -> 16 kHz -> features.js -> one small network step per 20 ms
// (net-kernel/, synchronous) -> standing.js. Which moments enter: ownVoice.js.
//   in:  { type: "init", sampleRate, assetBase, model?, back? (tests: another weight file than model.js's, another rule than standing.js RETURN) },
//        { type: "audioPort", port },
//        { type: "pitch-hint", contextTime, voice (the voice detector's decision; null: none), heard (its probability over the threshold: without the
//          decision's hangover), voiced (has the pitch line a pitch?), own (false: not the user) },
//        { type: "pause" } / { type: "resume" } (the page: the pitch line needs the computer, audio/loadControl.js),
//        { type: "page", from, to } (ms, as sentAt: the page plays a voice itself, training/bridge.js; that sound is silence here, so the network's level
//          and its past stay the user's, and the posts go on)
//   out: { type: "net", t, u, sure, quietS, missedS, goneS, heardS, softS, voicedS, rough, voice, clock, ms } every 40 ms of audio
//        { type: "status", status, reason?, message?, restarted?, skippedS?, scale? (with "ready": readout.js scaleOf) }, { type: "load", behindS } once a second
// t = the newest step's end on the audio clock. u as the cue's: 0 = typical man, 1 = typical woman of these weights (null: nothing shown yet); it stands
// still while nothing counts. sure ... voicedS: standing.js; asOfNow.js and rowState.js make the page's state of them. rough: { u, sure, goneS, heardS,
// softS } with the values that are only roughly right counted in. voice: one is heard at this moment.
// clock: how far the audio clock was behind the computer's when the capture sent the sound (ms, null: unknown; audio/lineFeed.js createPlacing).
// ms = busy time per second of audio.
//
// status: loading | ready | slow | error.
//   slow   this device is too slow at the moment (SPEED, or the page said pause): no network for a while, then a fresh start and "ready".
//   error  reason "browser": no WebAssembly with SIMD here; "load" or "reload": it could not be loaded (net-files.js loadFailure); "run": it kept
//          failing. All last until the next start.
//   ready with restarted "step" (a step failed) or "behind" (more than BEHIND_S of audio was waiting: all but the newest is skipped,
//   skippedS; Chrome only, Firefox hands over one chunk at a time and all of it is worked off): the network starts again without a past; the
//   reading and the user's level stay. A hole in the audio (the computer slept) starts it again too, without a word: it is a pause.
import { checkInput, createFeatures } from "./features.js";
import { readoutOf, scaleOf, STEP_S } from "./readout.js";
import { createStanding, RETURN } from "./standing.js";
import { createOwnVoice } from "./ownVoice.js";
import { RESONANCE_NET } from "./model.js";
import { canRunKernel, createNet, loadKernel, readNet } from "../net-kernel/net-kernel.js";
import { loadFailure, loadNetFile } from "../net-kernel/net-files.js";
import { createOverloadGuard } from "../resonance/overloadGuard.js";
import { createBehind } from "../audio/loadControl.js";

const POST_EVERY = 2; // steps
const FULL = 1, BROKEN = 2; // a sample over full scale is limited (a filter's overshoot); one beyond BROKEN, or none at all, is 0: it would stay in the level for seconds (rule B of the plan)
const BEHIND_S = 5; // ~0.1 s of work
const HOLE_S = 1; // the network's past is over
const SPEED = { warmupS: 1, windowS: 8, minJudgeS: 4, overMsPerS: 350, backoffS: 20, maxBackoffS: 160, calmS: 300 }; // a desktop needs ~20 ms per second
const STALL_MS = 250; // one chunk that takes longer was a stall of the computer, not the network's work
const MAX_FAILS = 3, FAILS_WITHIN_S = 60;

let state = "idle", rate = 48000, heardS = 0, paused = false, page = null; // paused: by the page; page: { from, to }, the newest time it spoke
const load = createBehind((behindS) => self.postMessage({ type: "load", behindS }));
let module = null, net = null, kernel = null, resample = null, feats = null, frames = [], guard = null, fails = [];
let own = null, stand = null, back = RETURN, scale = null, steps = 0, heardTo = NaN, voice = false; // heardTo: audio clock

const words = (err) => String(err?.message || err);
const status = (s, more) => { state = s; self.postMessage({ type: "status", status: s, ...more }); };

/** The network without a past: features, filter and waiting columns too. */
function clearNet() {
  kernel.reset();
  frames = [[new Float32Array(net.head.shape.bins * net.head.shape.channels), 0]]; // step k takes columns 2k-1 and 2k: the first one is a pad
  feats = createFeatures((f, pw) => frames.push([f.slice(), pw]), net.head.input);
}
function buildNet() {
  kernel = createNet(module, net);
  resample = kernel.resampler(rate, Math.ceil(rate / 4));
  clearNet();
}
/** Nothing heard yet: the user's level and the reading too. */
function clearReading() {
  own = createOwnVoice(); stand = createStanding(readoutOf(net.head), back);
  steps = 0; heardTo = NaN; voice = false;
}

/** ms this device needs for one second of network steps (50), on silence: the best of five tries after a warm-up. */
function probe() {
  const still = new Float32Array(net.head.shape.bins * net.head.shape.channels), run = (n) => { const t = performance.now(); for (let i = 0; i < n; i++) kernel.step(still, still); return performance.now() - t; };
  run(40);
  return 5 * Math.min(run(10), run(10), run(10), run(10), run(10));
}

async function init(m) {
  status("loading");
  rate = m.sampleRate; back = m.back ?? RETURN; heardS = 0; fails = []; queue = []; queuedS = 0; skippedS = 0;
  if (!canRunKernel()) { status("error", { reason: "browser", message: "no WebAssembly with SIMD" }); return; }
  try {
    const [compiled, file] = await Promise.all([loadKernel(), loadNetFile(m.model ?? RESONANCE_NET, { assetBase: m.assetBase ?? "/" })]);
    module = compiled; net = readNet(file);
    checkInput(net.head.input, net.head.shape, STEP_S); readoutOf(net.head); scale = scaleOf(net.head);
    buildNet();
    const ms = probe(); clearNet(); clearReading();
    guard = createOverloadGuard(SPEED);
    guard.add(0, SPEED.warmupS); // the probe counts as the first seconds
    status(guard.add(ms * SPEED.minJudgeS, SPEED.minJudgeS) === "overloaded" || paused ? "slow" : "ready", { scale });
  } catch (err) { status("error", { reason: loadFailure(words(err)), message: words(err) }); }
}

function runChunk(x, ct, clock) {
  const hole = ct - x.length / rate - heardTo;
  heardTo = ct;
  if (Math.abs(hole) > HOLE_S) { clearNet(); stand.pause(Math.max(0, hole), hole < 0); }
  for (let i = 0; i < x.length; i++) if (!(Math.abs(x[i]) <= FULL)) x[i] = !(Math.abs(x[i]) <= BROKEN) ? 0 : x[i] > 0 ? FULL : -FULL;
  feats(resample(x));
  while (frames.length >= 2) {
    const [a] = frames.shift(), [b, power] = frames.shift(), y = kernel.step(a, b), t = ct - (frames.length >> 1) * STEP_S;
    if (!Number.isFinite(power + y[0] + y[1] + y[2])) throw new Error("the network's input or output is not a number");
    for (const { what: m, counts, heard } of own.decide(t, 10 * Math.log10(power + 1e-12), STEP_S, { t, y: [y[0], y[1], y[2]] })) {
      stand.step(m.t, m.y, counts, heard); voice = heard;
    }
    if (++steps % POST_EVERY === 0) {
      const u = (v) => (v === null ? null : (v - scale.menMedian) / (scale.womenMedian - scale.menMedian)), { value, rough, ...of } = stand.at(t);
      self.postMessage({ type: "net", t, u: u(value), ...of, ...(rough && { rough: { u: u(rough.value), sure: rough.sure, goneS: rough.goneS, heardS: rough.heardS, softS: rough.softS } }), voice, clock, ms: guard.rate() });
    }
  }
}

function failed(err) {
  fails = fails.filter((t) => heardS - t < FAILS_WITHIN_S); fails.push(heardS);
  try {
    if (fails.length > MAX_FAILS) throw err;
    buildNet(); // a new instance: whatever the failed one left behind goes with it
    status("ready", { restarted: "step", message: words(err) });
  } catch (e) { queue = []; queuedS = 0; status("error", { reason: "run", message: words(e) }); }
}

// One chunk per task, so that pitch messages get their turn and Chrome can show what waits behind it.
let queue = [], queuedS = 0, skippedS = 0, pumping = false;
const pump = new MessageChannel();
pump.port1.onmessage = () => {
  pumping = false;
  if (state !== "ready" || !queue.length) return;
  if (skippedS) { status("ready", { restarted: "behind", skippedS, message: `${skippedS.toFixed(1)} s of audio skipped` }); skippedS = 0; } // once per backlog; the hole clears the network's past
  const { x, ct, sentAt } = queue.shift(), s = x.length / rate, t0 = performance.now(); queuedS -= s; load.turn(sentAt);
  try { runChunk(x, ct, Number.isFinite(sentAt) ? sentAt - 1000 * ct : null); } catch (err) { failed(err); }
  const ms = performance.now() - t0;
  if (state === "ready" && guard.add(Math.min(STALL_MS, ms), s) === "overloaded") rest();
  next();
};
function next() { if (!pumping && queue.length) { pumping = true; pump.port2.postMessage(0); } }

function rest() { queue = []; queuedS = 0; skippedS = 0; status("slow"); }
function resume() { clearNet(); clearReading(); status("ready", { scale }); }

function hear(x, ct, sentAt) {
  const s = x.length / rate; heardS += s;
  if (page && sentAt >= page.from && sentAt <= page.to) x.fill(0);
  if (state === "slow" && !paused && guard.add(0, s) === "resume") resume();
  if (state !== "ready") return;
  queue.push({ x, ct, sentAt }); queuedS += s;
  if (queuedS > BEHIND_S) { skippedS += queuedS - s; queue = [{ x, ct, sentAt }]; queuedS = s; }
  next();
}

self.onmessage = ({ data: m }) => {
  if (m.type === "init") return init(m);
  if (m.type === "pitch-hint") { if (state === "ready") own.hint({ voiced: m.own !== false && (m.voice ?? m.voiced), heard: !!m.heard || m.voiced, contextTime: m.contextTime }); }
  else if (m.type === "page") page = m;
  else if (m.type === "pause") { paused = true; if (state === "ready") rest(); }
  else if (m.type === "resume") { paused = false; if (state === "slow" && !guard.paused()) resume(); }
  else if (m.type === "audioPort") m.port.onmessage = ({ data }) => { if (data?.buffer) hear(new Float32Array(data.buffer), data.contextTime ?? 0, data.sentAt); };
};
