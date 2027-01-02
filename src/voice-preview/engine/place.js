// place.js — where a sentence's own voice lies between dark and bright: the app's resonance network over the whole of it, for the goal's frame on the Resonance
// slider. The same network, the same features and the same error as the Dashboard's line has (resonance-net/); but that line forgets, here every moment
// counts. A moment counts by the page's own rule (OWN_VOICE): there is a pitch where it listens, and it is not much softer than the voice is otherwise.
// It gives no answer when its own stated error is over MOST_ERROR. (A held "ah" gets one, some 3 steps too bright; a rule against it took it from 1.2 % of the women's calm sentences, 1 allowed: not built.)
// Measured in measurements/voice-shaper-resonance-goal-2026-12-30.md.
import { PCT_MAX } from "../controls.js";
import { STEPS } from "../sliders.js";
import { checkInput, createFeatures } from "../../resonance-net/features.js";
import { OWN_VOICE } from "../../resonance-net/ownVoice.js";
import { createReadout, readoutOf, scaleOf, STEP_S } from "../../resonance-net/readout.js";
import { createNet, readNet } from "../../net-kernel/net-kernel.js";

/** ln, as the network's own scale: .023 is one step of the slider. */
export const MOST_ERROR = 0.043;
const CHUNK_S = 0.025, REST_S = 0.5, STEP = Math.log(1 + PCT_MAX / 100) / STEPS, SOFT = 0.15; // SOFT: ownVoice.js, dips between sounds do not count as quiet
const at = (sorted, q) => sorted[Math.floor(sorted.length * q)];

/** module: loadKernel()'s; file: the weight file's bytes. Throws, in words, when they do not belong together. */
export function createPlaceReader(module, file) {
  const read = readNet(file), { input, shape } = read.head, constants = { ...readoutOf(read.head), slowS: Infinity, hide: Infinity, show: Infinity }, scale = scaleOf(read.head);
  checkInput(input, shape, STEP_S);
  /** The network's answers to a sound: [{ t: a step's end (s), y: its three outputs, db }], or null: go() said no */
  async function answers(x, rate, go) {
    const net = createNet(module, read), every = Math.round(REST_S / CHUNK_S), chunk = Math.round(CHUNK_S * rate), resample = net.resampler(rate, chunk), out = [];
    let frames = [[new Float32Array(shape.bins * shape.channels), 0]]; // step k takes columns 2k-1 and 2k: the first one is a pad (net-worker.js)
    const feats = createFeatures((f, power) => frames.push([f.slice(), power]), input);
    for (let i = 0, n = 1; i + chunk <= x.length; i += chunk, n++) {
      if (go && n % every === 0 && !(await go())) return null;
      feats(resample(x.subarray(i, i + chunk)));
      while (frames.length >= 2) {
        const [a] = frames.shift(), [b, power] = frames.shift();
        out.push({ t: (i + chunk) / rate - (frames.length >> 1) * STEP_S, y: Array.from(net.step(a, b)), db: 10 * Math.log10(power + 1e-12) });
      }
    }
    return out;
  }
  return {
    scale,
    /** What the page needs of it: { u: its place, 0 = the typical man, 1 = the typical woman; step: how much of that one step of the slider is; scale (readout.js scaleOf) }, or null: the sentence says too little.
     *  go() -> go on? is asked every half second of sound */
    async read(x, rate, pts, go) {
      const at = await this.measure(x, rate, pts, go), wide = scale.womenMedian - scale.menMedian;
      return at && at.error <= MOST_ERROR ? { u: (at.place - scale.menMedian) / wide, step: STEP / wide, scale } : null;
    },
    /** x: the sentence; pts: its pitch line [{ t, hz }] -> { place (ln, on the scale), error (ln, the stated one), margin: how far the voice stands over the rest (dB), moments } or null: nothing of it counts */
    async measure(x, rate, pts, go) {
      const steps = await answers(x, rate, go), { fromS, toS, belowDb } = OWN_VOICE; let k = 0, smooth = null;
      if (!steps) return null;
      for (const s of steps) {
        while (k < pts.length && pts[k].t < s.t - fromS) k++;
        s.voice = k < pts.length && pts[k].t <= s.t - toS;
        smooth = s.smooth = smooth === null ? s.db : Math.max(s.db, smooth + SOFT * (s.db - smooth));
      }
      const loud = at(steps.filter((s) => s.voice).map((s) => s.db).sort((a, b) => a - b), 0.7), mine = steps.filter((s) => s.voice && s.smooth >= loud - belowDb);
      if (!mine.length) return null;
      const reading = createReadout(constants), rest = steps.filter((s) => !s.voice).map((s) => s.db).sort((a, b) => a - b);
      for (const s of mine) reading.step(...s.y, true);
      const { value: place, limit: error } = reading;
      return { place, error, margin: rest.length ? mine.reduce((n, s) => n + s.db, 0) / mine.length - at(rest, 0.1) : Infinity, moments: mine.length };
    },
  };
}
