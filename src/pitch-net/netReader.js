// netReader.js — the pitch network at work in the pitch worker (dsp/pitch-worker.js): where it comes from, and when it is there. Beside the
// autocorrelation detector, which always runs: while there is no network, that one draws the line (detectorSwitch.js).
//
// Told to the page, on every change: say({ status, reason?, message? }), status =
//   loading | ready
//   slow    the page said pause: the computer is full (audio/loadControl.js)
//   error   reason "browser": no WebAssembly with SIMD here; "load": a damaged file, no connection, no answer in time; "reload": the site no longer
//           has the file (net-files.js loadFailure); "run": it kept failing. Until the next start of the microphone, or until the network is chosen
//           again.
// A network that fails starts again as a new instance; the fourth time within a minute it is over (as resonance-net/net-worker.js).
import { canRunKernel } from "../net-kernel/net-kernel.js";
import { loadFailure, loadNetFile } from "../net-kernel/net-files.js";
import { createPitchNet, loadPitchKernel, readPitchNet } from "./pitch-net.js";
import { PITCH_NET } from "./model.js";

const HOLE_S = 1; // no sound for that long: the network's past is over
const MAX_FAILS = 3, FAILS_WITHIN_S = 60;
const words = (err) => String(err?.message || err);

/** The app's network: { module, net } for createPitchNet(). */
async function loadApp(assetBase) {
  const [module, file] = await Promise.all([loadPitchKernel(), loadNetFile(PITCH_NET, { assetBase })]);
  return { module, net: readPitchNet(file) };
}

/** load: assetBase -> { module, net } (tests: a made-up network) */
export function createNetReader({ rate, assetBase = "/", say = () => {}, load = loadApp, canRun = canRunKernel }) {
  let on = false, paused = false, model = null, net = null, state = "off", asked = 0; // model: once loaded; asked: counts the loads, an old one's answer is dropped
  let heardTo = null, heardS = 0, fails = [], gave = false; // gave: it has said something since its last start
  const tell = (status, more) => { state = status; say({ status, ...more }); };
  const build = () => { net = createPitchNet(model.module, model.net, rate); heardTo = null; gave = false; };
  const end = (reason, err) => { net = model = null; tell("error", { reason, message: words(err) }); };
  function begin() {
    if (paused) { tell("slow"); return; }
    try { build(); tell("ready"); } catch (err) { end("load", err); }
  }
  async function fetchModel() {
    if (!canRun()) { end("browser", "no WebAssembly with SIMD"); return; }
    tell("loading");
    const mine = ++asked;
    try {
      const got = await load(assetBase);
      if (mine !== asked) return;
      model = got; fails = [];
    } catch (err) { if (mine === asked) end(loadFailure(words(err)), err); return; }
    if (on) begin();
  }
  return {
    /** Shall the network draw the line? */
    want(yes) {
      if (on === !!yes) return;
      on = !!yes;
      if (!on) { asked++; net = null; state = "off"; }
      else if (model) begin();
      else fetchModel();
    },
    /** The page: the computer is full / is free again. */
    pause() { paused = true; if (net) { net = null; tell("slow"); } },
    resume() { paused = false; if (on && model && !net) begin(); },
    /**
     * A chunk of the microphone's sound, before any filter; endTime: of its last sample (s, audio clock), or null; hum: () => [[Hz, tolerance], ...],
     * asked only for a network that knows hum lines. -> what the line says now, in time order: none or two; null: no network, or it has said
     * nothing yet
     */
    hear(samples, endTime, hum) {
      if (!net) return null;
      const s = samples.length / rate; heardS += s;
      try {
        if (heardTo !== null && endTime !== null && Math.abs(endTime - s - heardTo) > HOLE_S) { net.reset(); gave = false; }
        if (endTime !== null) heardTo = endTime;
        const line = net.push(samples, endTime ?? undefined, net.head.decoder.veto ? hum() : null).flatMap((step) => step.line);
        gave ||= line.length > 0;
        return gave ? line : null;
      } catch (err) {
        fails = fails.filter((t) => heardS - t < FAILS_WITHIN_S);
        if (fails.push(heardS) > MAX_FAILS) end("run", err);
        else try { build(); } catch (again) { end("run", again); }
        return null;
      }
    },
    get state() { return state; },
    get working() { return net !== null; },
  };
}
