// shaper-worker.js — Voice Shaper's worker: holds one sentence and makes it higher or lower, darker or brighter, on demand. (vp-worker.js is the
// earlier one, with WORLD; only Training uses it, on its own branch.)
//
// Of every setting there is one sound, the network's voice in the grain engine's surroundings (engine/maker.js). The grain engine's own one is never sent: nobody is to hear anything rougher than what can be
// had (user decision 2026-12-30). When the network cannot be had, the page is told so, ends this worker and has a new one with the next press: only that asks for everything anew, a part of the app that
// did not load, too. What the network needs is a chunk of its own, asked for together with its file: a build without one loads nothing of it.
//
// One order at a time, and the newest wins: an order that comes in replaces the one that waits, and gives up the one that is being worked out (makeVoice
// asks between two pieces of half a second). ONNX Runtime's memory never shrinks: deleting the sentence ends this worker.
//
// Main thread -> worker:
//   init   { maker: { source, model } | null, dfn3Source | null, resonance: { model, assetBase } | null, ortWasmPaths }   where the files come from (in the app
//                                             shaper-worker-start.js says it); nothing is fetched yet
//   fetch  {}                                 the networks are wanted soon: the user has begun to speak. They are fetched and made ready
//   take   { id, pcm, rate, pts, clean, less }   the sentence and its pitch line, [{ t (s), hz }]; what was here before is dropped. clean: { pcm, pts }, the same with
//                                             less noise, if it was made before; less: that one is used
//   order  { id, st, pct, parts? }            st semitones, pct percent of the formants; parts: the sound is wanted as it is made, so that it can begin before all of it is there
//   rest   {}                                 nothing is wanted: whatever is being worked out is given up
//   less   { on }                             less noise in the sentence (DeepFilterNet 3, dfn3.js), for both sounds. While its files are on their way,
//                                             orders are still made of the sentence as it is
// Worker -> main thread:
//   sound  { id, pcm (transferred), rate, ms }                        all of it
//   part   { id, from, pcm (transferred), rate, n, loud, top, wait }  only with `parts`, after every piece of the network: what has come since the last one, from sample `from` of n on (there may be
//                                             nothing); in `wait` s all of it can be heard without a break; loud, top: engine/maker.js. The last one is a `sound`, with `from`, n, loud, top, and the rest of the samples
//   busy   { id }                             it is still being worked out, or its network is on its way: once a second
//   failed { id, message }                    it cannot be made
//   less   { on, pcm? (transferred), pts?, failed?, dropped? }   the sentence as it now is ("As you said it") and its pitch line; failed: it stays as it was; dropped: the order that was being worked out
//                                             was given up for it, else that goes on
//   home   { id, less, home }                 where the voice of the sentence that is used (less: the one with less noise) lies by itself between dark and bright
//                                             (engine/place.js), or null: it says too little, or the resonance network cannot be had. id: the take's
import { pointsOf } from "./engine/grains.js";

const NET_WAIT_S = 130; // for a network that is still on its way: its download ends after 120 s by itself (maker-net.js)
const CHUNK_S = 0.025;
const SIGN_MS = 1000;

let from = { maker: null, dfn3Source: null, resonance: null, ortWasmPaths: null };
let half = null, net = null; // promises: the network's half of the engine, the network
let rests = 0, voice = null; // voice: { x, rate, track }, what the orders are made of
let said = null, cleaned = null, takeId = null; // the sentence as it was said, and with less noise
let wanted = null, less = null, busy = false; // less: true | false, asked for, everything for it is here, and not done yet
let asked = 0; // counts what was said about less noise: an older word that is still on its way counts for nothing

const send = (m, sounds = []) => self.postMessage(m, sounds.map((s) => s.buffer));
/** Lets waiting messages in. */
const breathe = () => new Promise((go) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); go(); }; c.port2.postMessage(0); });

// ---- the network
/** A promise of it, or null: this build has none. */
function network() {
  if (net || !from.maker?.source) return net;
  half = Promise.all([import("./engine/maker.js"), import("./engine/maker-net.js")]).then(([a, b]) => ({ ...a, ...b }));
  net = Promise.all([half, half.then((m) => m.loadMakerFile(from.maker.source, { model: from.maker.model })), runtime()]).then(([m, bytes, ort]) => m.createMakerNet({ bytes, ort }));
  const mine = net; mine.catch(() => { if (net === mine) net = null; }); // whoever waits for it says so; the next order asks for everything once more
  return net;
}
async function runtime() {
  const ort = await import("onnxruntime-web/wasm");
  ort.env.wasm.numThreads = 1;
  const { ortWasmPaths } = from;
  if (ortWasmPaths) ort.env.wasm.wasmPaths = ortWasmPaths;
  return ort;
}

// ---- the sounds
async function make({ id, st, pct, parts }) {
  const mine = voice, still = rests, t0 = performance.now();
  let told = t0;
  /** Is it given up? makeVoice() asks whenever messages may have come in, and so the page hears that it goes on. */
  const cancelled = () => {
    const t = performance.now();
    if (t - told > SIGN_MS) { told = t; send({ type: "busy", id }); }
    return wanted !== null || less !== null || voice !== mine || rests !== still;
  };
  const net = network();
  if (!net) throw new Error("this build has no network");
  let from = 0;
  const onPart = parts ? (p) => { from = p.from + p.pcm.length; send({ type: "part", id, rate: mine.rate, ...p }, [p.pcm]); } : null;
  const made = await (await half).makeVoice({ ...mine, st, pct, net, cancelled, onPart, wait: NET_WAIT_S });
  if (!made) return;
  const pcm = parts ? made.pcm.slice(from) : made.pcm;
  send({ type: "sound", id, pcm, rate: mine.rate, ms: performance.now() - t0, ...(parts ? { from, n: made.pcm.length, loud: made.loud, top: made.top } : {}) }, [pcm]);
}

// ---- where the voice lies by itself, for the goal's frame on the Resonance slider and for where the big slider leads: the Dashboard's resonance network, over the whole sentence
let places = null; // a promise of the reader
function placeReader() {
  if (!from.resonance) return null;
  places ??= Promise.all([import("./engine/place.js"), import("../net-kernel/net-kernel.js"), import("../net-kernel/net-files.js")]).then(async ([{ createPlaceReader }, { canRunKernel, loadKernel }, { loadNetFile }]) => {
    if (!canRunKernel()) throw new Error("no WebAssembly with SIMD");
    return createPlaceReader(...await Promise.all([loadKernel(), loadNetFile(from.resonance.model, { assetBase: from.resonance.assetBase })]));
  });
  places.catch(() => {});
  return places;
}
/** Reads the sentence that is used, in pieces: an order that comes in does not wait for all of it. */
async function findHome() {
  const mine = voice;
  let home = null;
  try {
    home = await (await placeReader())?.read(mine.x, mine.rate, mine.track, async () => { await breathe(); return voice === mine; }) ?? null;
  } catch (e) { places = null; console.warn("Voice Shaper goes on without knowing where the voice lies between dark and bright:", String(e?.message ?? e)); } // the next sentence tries again
  if (voice === mine) send({ type: "home", id: takeId, less: mine === cleaned, home });
}

// ---- less noise
let dfn3 = null;
async function cleaner() {
  if (!from.dfn3Source) throw new Error("no model for less noise");
  const mod = await import("./dfn3.js"), [files, ort] = await Promise.all([mod.loadDfn3Files(from.dfn3Source), runtime()]);
  const dfn = mod.createDfn3(ort, await mod.createDfn3Sessions(ort, files));
  return (x, rate) => mod.denoiseClipDfn3(dfn, x, rate);
}
const pitchWorker = () => new Worker(new URL("../dsp/pitch-worker.js", import.meta.url), { type: "module" });

const noLess = (e, dropped = false) => { dfn3 = null; send({ type: "less", on: false, failed: String(e?.message ?? e), dropped }); }; // the next try begins anew: a connection may be back
async function askLess(on) {
  const mine = ++asked;
  if (on && !cleaned) {
    try { await (dfn3 ??= cleaner()); } catch (e) { if (mine === asked) noLess(e); else dfn3 = null; }
    if (mine !== asked || !dfn3) return;
  }
  less = on;
  work();
}
async function setLess(on) {
  const mine = asked, sentence = said;
  if (on && !cleaned) {
    try {
      const x = Float32Array.from(await (await dfn3)(sentence.x, sentence.rate));
      if (sentence !== said) return;
      // its pitch is read again: the line was made from the noisy sound
      const n = Math.round(CHUNK_S * sentence.rate), lens = Array.from({ length: Math.floor(x.length / n) }, () => n);
      const { retrack } = await import("./retrack.js"), track = await retrack(x.slice(0, lens.length * n), sentence.rate, lens, pitchWorker).catch(() => null);
      if (sentence !== said) return;
      cleaned = { x, rate: sentence.rate, track: track?.some((hz) => hz > 0) ? pointsOf(track) : sentence.track };
    } catch (e) { if (mine === asked) noLess(e, true); return; }
  }
  if (mine !== asked) return; // switched again meanwhile
  voice = on ? cleaned : said;
  const pcm = voice.x.slice();
  send({ type: "less", on, pcm, pts: voice.track }, [pcm]);
  findHome();
}

/** Whatever is asked for, one after the other, the newest of each kind. */
async function work() {
  if (busy) return;
  busy = true;
  while (voice && (less !== null || wanted)) {
    if (less !== null) { const on = less; less = null; await setLess(on); continue; }
    const order = wanted;
    wanted = null;
    try { await make(order); } catch (e) { send({ type: "failed", id: order.id, message: String(e?.stack ?? e) }); }
  }
  busy = false;
}

self.onmessage = ({ data: m }) => {
  if (m.type === "init") from = { maker: m.maker ?? null, dfn3Source: m.dfn3Source ?? null, resonance: m.resonance ?? null, ortWasmPaths: m.ortWasmPaths ?? null };
  else if (m.type === "fetch") { network(); placeReader(); }
  else if (m.type === "take") {
    asked++; wanted = less = null; takeId = m.id ?? null;
    said = { x: m.pcm, rate: m.rate, track: m.pts };
    cleaned = m.clean ? { x: m.clean.pcm, rate: m.rate, track: m.clean.pts } : null;
    voice = m.less && cleaned ? cleaned : said;
    network();
    findHome();
  } else if (m.type === "order") { wanted = m; work(); }
  else if (m.type === "rest") { wanted = null; rests++; }
  else if (m.type === "less") askLess(m.on);
};
