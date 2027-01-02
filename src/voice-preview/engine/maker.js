// maker.js — a recorded voice made higher / lower and brighter / darker, the whole way from a recording to a finished sound.
//
//   1  the grain engine (grains.js) finds the pulses and moves the recording: g, a whole sound
//   2  the recording at 24 kHz (its top filled where the microphone or a codec left none: maker-top.js) and its pulses give the inputs
//      of the voice maker, the project's own small network (maker-inputs.js)
//   3  the network goes through the voiced stretches in pieces of half a second (maker-net.js); its answer becomes the sound y
//   4  joined: inside a stretch of voice y under 11 kHz and g over it, g everywhere else (consonants, breath, pauses)
//   5  no peak over .99 (finish.js). It is as loud as g then, and g is as loud as the recording
// 3 and 4 go on together, stretch by stretch: whoever asks (onPart) gets what is final after every piece, so that it can be heard while the rest is made. It is the same sound; only 5, which has to
// know all of it, is left out then. In its place a stretch of voice that would go over .99 as the player plays it is made softer.
// Without a network, or when that fails, it throws, in words: g alone is rougher than what can be had, and nobody is to hear it (user decision 2026-12-30).
//
// All of it is the measuring's own render.py, number for number at 48 kHz (tests/voice-preview/maker-test.js, scripts/voice-maker/whole.py):
// scripts/voice-maker/README.md says which corrections both have.
//
// For a worker (../shaper-worker.js) and for Node.
import { createFFT } from "../../resonance-lab/fft.js";
import { createSincResampler } from "../../resonance-lab/sinc-resampler.js";
import { finish } from "./finish.js";
import * as grains from "./grains.js";
import { gainFor, loudness } from "../loudness.js";
import { costOf, waitFor } from "../parts.js";
import { makerInputs, readRecording, soundAsMade, MAKER_RATE } from "./maker-inputs.js";
import { breathe, piecesOf } from "./maker-net.js";
import { endOf, withTop, WHOLE } from "./maker-top.js";

const HOP = 256; // samples of 24 kHz a frame of the network
const TOP = 11700, TOP_REACH = 256 / 48000; // Hz: whole up to 11.5 kHz, gone at 12; s that this low-pass reaches to either side
const CROSS = 11400, CROSS_REACH = 166 / 48000; // whole up to 11 kHz, gone at 11.8
const INSIDE = 300; // Hz: so far under a recording's own end lies the crossing, where that is lower
const LOW = 1000, LOW_REACH = 240 / 48000; // which way up a voice is shows under 1 kHz
const UNDER = 100; // Hz: what lies under the voice (rumble, hum, a microphone's offset) is not counted in its level
const FADE_S = 0.008; // from g into the voice and back
const BLOCK = 4096; // samples that a low-pass goes through at a time
const REACH = 340; // samples of 24 kHz that the three low-passes together reach beyond a stretch, at the most
const HIGHEST = 0.99; // no sample is to be heard over it
const SURE = 0.5, SURE_S = 0.6; // which way up a voice is counts as known from this likeness on, after so much of it
const WAIT_S = 20; // so long an order waits for a network that is still on its way

/** A low-pass as the app's resampler has it: a sinc under a Blackman window, cut in Hz, half as many samples to either side; sum 1. */
function lowpass(cut, half, rate) {
  const h = new Float64Array(2 * half + 1);
  let sum = 0;
  for (let i = 0; i <= 2 * half; i++) { const d = i - half, u = (2 * cut * d) / rate; sum += h[i] = (d ? Math.sin(Math.PI * u) / (Math.PI * u) : 1) * (0.42 + 0.5 * Math.cos((Math.PI * d) / half) + 0.08 * Math.cos((2 * Math.PI * d) / half)); }
  return h.map((v) => v / sum);
}

/**
 * Two sounds of N samples (b may be missing) through the low-pass h, nothing delayed, silence before and behind: both with one transform, block by block.
 * -> { A, B, go(a, b, upTo, there) }: A and B are worked out before sample upTo. there: the samples of a and b from here on are not final yet; a block that reaches so far is worked out again the next time,
 * and until then A and B are right only half of h before `there`. The blocks lie in the same places however often it is asked.
 */
function lowpassed(h, N, two = true) {
  const half = h.length >> 1, n = BLOCK, step = n - 2 * half, fft = createFFT(n), re = new Float64Array(n), im = new Float64Array(n), H = new Float64Array(n), A = new Float64Array(N), B = two ? new Float64Array(N) : null;
  let done = 0;
  H[0] = h[half] / n;
  for (let i = 1; i <= half; i++) H[i] = H[n - i] = h[half + i] / n;
  fft.forward(H, im); // even, so its transform is real
  return {
    A, B,
    go(a, b, upTo, there) {
      for (let from = done; from < Math.min(N, upTo); from += step) {
        for (let i = 0, k = from - half; i < n; i++, k++) { const on = k >= 0 && k < N; re[i] = on ? a[k] : 0; im[i] = on && b ? b[k] : 0; }
        fft.forward(re, im);
        for (let k = 0; k < n; k++) { re[k] *= H[k]; im[k] *= H[k]; }
        fft.inverse(re, im);
        for (let i = half, k = from; i < half + step && k < N; i++, k++) { A[k] = re[i]; if (b) B[k] = im[i]; }
        if (there >= Math.min(N, from - half + n)) done = from + step;
      }
    },
  };
}

/** x behind a high-pass at UNDER (Butterworth, fourth order), to measure it, not to hear it: -> (i) => its sample i, asked for from the front. As if x had been at its first value for ever: an offset is nothing from the first sample on. */
function above(x, rate) {
  const w = (2 * Math.PI * UNDER) / rate, c = Math.cos(w);
  const two = [0.5411961001461970, 1.3065629648763766].map((q) => { const a = Math.sin(w) / (2 * q), a0 = 1 + a; return { b: (1 + c) / 2 / a0, a1: (-2 * c) / a0, a2: (1 - a) / a0, x1: 0, x2: 0, y1: 0, y2: 0 }; });
  let first = 0, done = 0, v = 0;
  return (i) => {
    if (!done) first = x[0];
    for (; done <= i; done++) {
      v = x[done] - first;
      for (const s of two) { const o = s.b * (v - 2 * s.x1 + s.x2) - s.a1 * s.y1 - s.a2 * s.y2; s.x2 = s.x1; s.x1 = v; s.y2 = s.y1; s.y1 = o; v = o; }
    }
    return v;
  };
}

/** x at another rate, n samples: -> { y, go(there) }: x is there before sample `there`; -> so many samples of y are. */
function resampler(x, from, to, n) {
  const go = createSincResampler(from, to, { halfTaps: 128, cutoffHz: Math.min(TOP, 0.4875 * from, 0.4875 * to) }), piece = Math.ceil(from / 40), y = new Float32Array(n), silence = new Float32Array(piece);
  let m = 0, fed = 0;
  return { y, go(there) {
    while (m < n && (fed < there || there >= x.length)) { const next = fed < x.length ? Math.min(fed + piece, there) : fed + piece, v = go(fed < x.length ? x.subarray(fed, next) : silence), k = Math.min(v.length, n - m); y.set(v.subarray(0, k), m); m += k; fed = next; }
    return m;
  } };
}
/** The recording as the network hears it. At 48 kHz every second sample behind the low-pass, a tenth of the resampler's work. */
function to24(x, rate) {
  const n = Math.ceil((x.length * MAKER_RATE) / rate);
  if (rate !== 2 * MAKER_RATE) { const r = resampler(x, rate, MAKER_RATE, n); r.go(x.length); return r.y; }
  const low = lowpassed(lowpass(TOP, Math.round(TOP_REACH * rate), rate), x.length, false); low.go(x, null, x.length, x.length);
  return Float32Array.from({ length: n }, (_, i) => low.A[2 * i]);
}
/** The network's sound at the recording's rate, n samples; at 48 kHz with its mirror image over 12 kHz, which the crossing takes off. As resampler(). */
function from24(y24, rate, n) {
  if (rate !== 2 * MAKER_RATE) return resampler(y24, MAKER_RATE, rate, n);
  const y = new Float32Array(n);
  let i = 0;
  return { y, go(there) { for (; i < there && 2 * i < n; i++) y[2 * i] = 2 * y24[i]; return Math.min(n, 2 * i); } };
}

/**
 * Step 4, as far as the network has gone. g: the grain engine's sound at `rate`; y24: the network's, at 24 kHz, which is filled from the front; marks: the pulses of the recording,
 * samples at `rate`; pct: the formants' step; end: where the recording ends, Hz (endOf()); way: which way up the network's voice is, where that is known: 1 or -1; early: else it may be decided as soon as
 * it is sure, and pcm is a Float32Array; most: a stretch with a higher sample gets softer, all of it, until it has none. -> { pcm (else a Float64Array), gains: dB that y got, a stretch each (null: silent there), way, add(there), after(there) }
 *   add(there)     y24 is final before sample `there`: every stretch of voice that this is enough for is joined. -> so many samples of pcm are final now
 *   after(there)   how many would be
 *
 * y gets g's level, counted from UNDER on: the network makes no rumble and no hum, and where they were counted its voice came out
 * too loud against the consonants, by 2 dB and more (measurements/voice-maker-low-end-2026-12-30.md).
 * The crossing goes down with the formants: moved down, what the network makes ends that much lower too. And it lies under the end of a
 * recording whose own top is empty: over that the network was shown a filling.
 * The network makes every voice the way up its teachers had it; a microphone may have it the other way up. Then y is turned over,
 * once for the whole recording, or the two would cancel at every crossing.
 */
function joiner({ g, rate, y24, marks, pct, end = WHOLE, way = null, early = false, most = Infinity }) {
  const N = g.length, factor = 1 + pct / 100, cut = Math.min(rate / 2, CROSS * Math.min(1, factor), end < WHOLE ? (end - INSIDE) * factor : Infinity), pcm = (early ? Float32Array : Float64Array).from(g), gains = [];
  const up = from24(y24, rate, N), reach = Math.round(CROSS_REACH * rate), voice = lowpassed(lowpass(cut, reach, rate), N), { A: low, B: y } = voice, under = way ? null : lowpassed(lowpass(LOW, Math.round(LOW_REACH * rate), rate), N);
  const heardG = above(low, rate), heardY = above(y, rate), ends = marks.map((L) => [Math.ceil(L[0]), Math.floor(L.at(-1))]), known = []; // known: how much louder y has to be, a stretch each (null: g stays)
  let like = 0, one = 0, other = 0, length = 0, laid = 0;
  /** How much of y a stretch has at its sample i, 0 to 1. */
  const share = (s, i) => Math.sin((Math.PI / 2) * Math.min(1, (i - marks[s][0]) / (FADE_S * rate), (marks[s].at(-1) - i) / (FADE_S * rate))) ** 2;
  const enough = (s, there) => there >= y24.length || (marks[s].at(-1) * MAKER_RATE) / rate + REACH < there;

  function measure(s, ready) {
    const [from, to] = ends[s];
    voice.go(g, up.y, to + 1 + (way ? 0 : BLOCK), ready); // (a block of the other low-pass reaches so far)
    if (!way) {
      under.go(low, y, to + 1, ready - reach);
      for (let i = from; i <= to; i++) { like += under.A[i] * under.B[i]; one += under.A[i] ** 2; other += under.B[i] ** 2; }
      length += to - from;
    }
    let own = 0, his = 0, all = 0;
    for (let i = from; i <= to; i++) { const v = share(s, i); own += (v * heardY(i)) ** 2; his += (v * heardG(i)) ** 2; all += (v * y[i]) ** 2; }
    if (!Number.isFinite(own)) throw new Error("the network's answer is not a sound");
    // one level for a whole stretch: as loud as the grain engine has it. Where the network was silent there is nothing to make
    // louder (40 dB too soft is silence too: its neighbours' sound, spread by the low-passes): there g stays
    known.push(own <= 1e-12 || all < 1e-4 * his ? null : Math.sqrt(his / own));
  }
  function lay(s) {
    if (known[s] === null) { gains.push(null); return; }
    const [from, to] = ends[s], k = way * known[s];
    let top = 0;
    for (let i = from; i <= to; i++) top = Math.max(top, Math.abs(pcm[i] += share(s, i) * (k * y[i] - low[i])));
    const softer = Math.min(1, most / top);
    if (softer < 1) for (let i = from; i <= to; i++) pcm[i] *= 1 - share(s, i) * (1 - softer);
    gains.push(20 * Math.log10(Math.abs(k) * softer + 1e-9));
  }
  const start = (s) => (s < ends.length ? ends[s][0] : N);
  return {
    pcm, gains,
    get way() { return way; },
    add(there) {
      const ready = up.go(there);
      while (known.length < ends.length && enough(known.length, there)) measure(known.length, there >= y24.length ? N : ready);
      if (!way && (known.length === ends.length || (early && length >= SURE_S * rate && Math.abs(like) >= SURE * Math.sqrt(one * other)))) way = like < 0 ? -1 : 1;
      while (way && laid < known.length) lay(laid++);
      return start(laid);
    },
    after(there) { let s = laid; while (s < ends.length && enough(way ? s : ends.length - 1, there)) s++; return start(s); },
  };
}
/** Steps 4 and 5, all at once. -> { pcm, way, gains } */
export function join(g, rate, y24, marks, pct, end = WHOLE) {
  const j = joiner({ g, rate, y24, marks, pct, end });
  j.add(y24.length);
  return { pcm: finish(j.pcm, j.pcm), way: j.way, gains: j.gains }; // against itself: only the peaks
}

const to24Marks = (marks, rate) => marks.map((L) => L.map((m) => m * (MAKER_RATE / rate)));

/** recording -> what is known about it, for as long as somebody holds the recording. */
const kept = new WeakMap();
/**
 * What does not depend on the order: the pulses, and for the network the 24 kHz version, where it ends, and its outline. Worked out once for a
 * recording (the same x and track objects, unchanged) and kept until x is let go of, about .9 MB a second of sound.
 * May be called ahead, while nobody waits: then the first order is as fast as the second. network: false = only the pulses.
 */
export function readVoice({ x, rate, track, engine = grains, network = true }) {
  let r = kept.get(x);
  if (!r || r.rate !== rate || r.track !== track || r.pitchMarks !== engine.pitchMarks) {
    r = { rate, track, pitchMarks: engine.pitchMarks, marks: engine.pitchMarks(x, rate, typeof track[0] === "number" ? grains.pointsOf(track) : track), known: null };
    kept.set(x, r);
  }
  if (network && !r.known && r.marks.length) {
    r.x24 = to24(x, rate); r.marks24 = to24Marks(r.marks, rate);
    r.end = endOf(r.x24);
    r.known = readRecording(withTop(r.x24, r.end), r.marks24);
  }
  return r;
}

/**
 * The network once it is there. A download may stand still for ever, but no order may: after `seconds` it fails, and
 * ask(), which throws when the order is given up, is asked all the while (the timer lets the worker read its messages).
 */
const arrival = (net, seconds, ask) => new Promise((ok, no) => {
  const end = performance.now() + 1000 * seconds;
  let timer = setTimeout(function look() {
    try { ask(); if (performance.now() >= end) throw new Error("the network is not here yet"); timer = setTimeout(look, 40); } catch (e) { no(e); }
  }, Math.min(40, 1000 * seconds));
  Promise.resolve(net).then(ok, no).finally(() => clearTimeout(timer));
});

/**
 * The recording st semitones higher and with its formants pct percent higher.
 *   x, rate     the recording, a Float32Array; not to be changed afterwards (what is known about it is kept with it)
 *   track       its pitch: Voice Shaper's posted track (Hz every 25 ms, 0 = none), or points [{ t (s), hz }] in order
 *   net         createMakerNet()'s answer, a promise of it (whoever makes that one catches its error too: it may fail before any order comes), or null.
 *               It says itself whether it is to be told the step (tell) and how much less breath a higher voice gets (fall)
 *   engine      the grain engine: { pitchMarks, newMarks, reshape }
 *   onProgress  ({ stage: "maker", done, all }) after every piece. An error in it is printed and changes nothing
 *   onPart      ({ from, pcm, wait, n, loud, top }) after every piece: the samples from `from` on that are final since the last time (a new Float32Array; there may be none), and in how many s from now all n
 *               can be heard without running dry (parts.js). loud, top: about how loud the whole will be, LUFS, and its highest sample: the grain engine's sound's, which every stretch has its level from. What
 *               comes after the last part is only in the answer. With it no stretch of voice goes over HIGHEST at the gain that the player gives the sound (gainFor()), and nothing else is done about peaks; and
 *               which way up the voice is, is decided once for a recording, with less than all of it where that is sure, and kept with it from then on
 *   cancelled   () => true once nobody wants this order any more: asked at the start and whenever the worker has read its messages.
 *               Orders that overlap are all worked out side by side, and each takes as long as all of them: give the older one up
 *   wait        s that the order waits for a network that is still on its way; then it throws. The next order waits for it anew
 *   seed        of the breath's noise: the same order sounds the same every time
 * For tests: noise (instead of the seed's, maker-inputs.js), rebuild: at 0 / 0 through the network all the same.
 * -> null if cancelled, else { pcm, by, ms, .. }. pcm: a new Float32Array as long and as loud as x (softer where a peak
 *   would go over .99: a clipped recording by up to 13 dB, and more than g). by: whose sound it is:
 *   "recording"  nothing was asked for: x itself, sample for sample
 *   "maker"      the network's voice in the grain engine's surroundings; with it way, gains (join()), and with onPart loud, top
 *   Throws: "no network", "no voice" (no pulses found: there is nothing for the network to do), "the network is not here yet", or what went wrong.
 * ms: what every part took.
 */
export async function makeVoice({ x, rate, track, st, pct, net = null, engine = grains, onProgress = null, onPart = null, cancelled = null, wait = WAIT_S, seed = 1, noise = null, rebuild = false }) {
  Promise.resolve(net).catch(() => {}); // if it fails while the grain engine works: it is asked below
  if (cancelled?.()) return null;
  if (st === 0 && pct === 0 && !rebuild) return { pcm: Float32Array.from(x), by: "recording", ms: {} };
  const ms = {}, STOP = {}, ask = () => { if (cancelled?.()) throw STOP; };
  const tell = (p) => { try { onProgress?.(p); } catch (e) { console.error("Voice Shaper: onProgress", e); } };
  const timed = (name, f) => { const t = performance.now(), v = f(); ms[name] = (ms[name] ?? 0) + performance.now() - t; return v; };
  if (!net) throw new Error("no network");
  const { marks } = timed("pulses", () => readVoice({ x, rate, track, engine, network: false })), g = timed("grains", () => engine.reshape(x, rate, marks, st, pct));
  await breathe();
  if (cancelled?.()) return null;
  if (!marks.length) throw new Error("no voice");
  try {
    const maker = await arrival(net, wait, ask);
    await breathe(); ask();
    const read = timed("recording", () => readVoice({ x, rate, track, engine })), { x24, marks24, known, end } = read;
    const inputs = timed("inputs", () => makerInputs(x24, marks24, to24Marks(engine.newMarks(marks, st), rate), { st, pct, seed, noise, known, tell: maker.tell ?? false, fall: maker.fall ?? undefined }));
    await breathe(); ask();
    const wanted = marks24.map((L) => [Math.floor((L[0] - REACH) / HOP), Math.floor((L.at(-1) + REACH) / HOP) + 2]);
    const level = onPart ? timed("level", () => ({ loud: loudness({ pcm: g, rate }), top: g.reduce((m, v) => Math.max(m, Math.abs(v)), 0) })) : {};
    const made = soundAsMade(inputs, x24.length), joined = onPart ? joiner({ g, rate, y24: made.y, marks, pct, end, way: read.way, early: true, most: HIGHEST / gainFor(level) }) : null, pieces = onPart ? piecesOf(wanted, inputs.frames) : [];
    const t = performance.now();
    let from = 0, spent = 0;
    /** The network has gone through piece i: what is final now, and when all of it can be heard. */
    const part = (out, i) => {
      const there = timed("join", () => joined.add(made.add(out, pieces[i].upTo))), cost = (p) => costOf(p.next - p.took, p.took === p.from); spent += cost(pieces[i]);
      if (joined.way) read.way = joined.way; // (also when this order is given up)
      const left = pieces.slice(i + 1).map((p) => ({ cost: cost(p), ends: joined.after(made.there(p.upTo)) / rate })), wait = waitFor(left, there / rate, (performance.now() - t) / 1000 / spent);
      onPart({ from, pcm: joined.pcm.slice(from, there), wait, n: g.length, ...level }); from = there;
    };
    const out = await maker.run(inputs.cond, inputs.maps, inputs.frames, { wanted, signal: { throwIfAborted: ask }, onPiece: (done, all, out, i) => { tell({ stage: "maker", done, all }); if (onPart) part(out, i); } });
    ms.network = performance.now() - t - (ms.join ?? 0);
    const { pcm, way, gains } = joined ?? timed("join", () => { made.add(out); return join(g, rate, made.y, marks, pct, end); });
    return { pcm, way, gains, ...level, by: "maker", ms };
  } catch (e) {
    if (e === STOP || cancelled?.()) return null;
    throw e;
  }
}
