// shaper.js — the user's own voice, one step further (contract.js), by Voice Shaper's worker (voice-preview/vp-worker.js) out of one take. "As you said it" is
// the same take, taken apart and put together again with nothing changed. No noise reduction: nobody waits for its 8.6 MB on a first visit; `loud` says when
// the room was loud. How near the voices come to what is said of them: measurements/training-first-visit-2026-12-27.md.
import { pitchLimits, pitchStats } from "../voice-preview/controls.js";
import { LEAST } from "./steps.js";

const HOP_S = 0.025, EARLY_S = 0.015; // Voice Shaper's own grid: its value k belongs to (k + 1) * 25 - 40 ms
const LOAD_MS = 30000, WORK_MS = 20000;

/** The pitch line as Voice Shaper wants it: Hz every 25 ms, 0 where there is none. */
export function trackOf({ pts, seconds }) {
  const sum = new Float64Array(Math.ceil(seconds / HOP_S)), n = new Uint8Array(sum.length);
  for (const { t, hz } of pts) { const k = Math.round((t + EARLY_S) / HOP_S); if (k >= 0 && k < sum.length) { sum[k] += Math.log(hz); n[k]++; } }
  return Float32Array.from(sum, (v, k) => (n[k] ? Math.exp(v / n[k]) : 0));
}

/** How far down this take can go (semitones, 0 or less): Voice Shaper brings nobody's lowest tones under 75 Hz. Known before anything is made. */
export const lowestSt = (take) => pitchLimits(pitchStats(trackOf(take)).p5Hz).stMin;

/** What a step becomes inside the limits. A pitch that would move by less than an ear is sure of stays where it is. */
export function within({ st, pct }, { stMin, stMax, pctMin, pctMax }) {
  const to = Math.min(stMax, Math.max(stMin, st));
  return { st: Math.abs(to) < Math.min(LEAST.st, Math.abs(st)) ? 0 : to, pct: Math.min(pctMax, Math.max(pctMin, pct)) };
}

async function startWorker() {
  const { VP_GLUE_URL, VP_WASM_URLS } = await import("../voice-preview/wasm-files.js");
  const worker = new Worker(new URL("../voice-preview/vp-worker.js", import.meta.url), { type: "module" });
  worker.postMessage({ type: "init", glueUrl: VP_GLUE_URL, wasmUrls: VP_WASM_URLS });
  return worker;
}

export function createShaper({ start = startWorker } = {}) {
  let shop = null; // { worker, ready }: the worker, and when it is
  let work = null; // { take, seen: analysed | no-voice, voices: Map }: the take it holds
  let line = Promise.resolve(), newest = 0, asked = 0;
  const waiting = new Map(); // what an answer is waited for: type or number -> { ok, no }

  function dispose() {
    newest++; work = null;
    const old = shop; shop = null;
    for (const w of [...waiting.values()]) w.no(new Error("let go"));
    old?.worker.then((w) => w.terminate(), () => {});
  }
  /** the answer called key; send: how to ask for it */
  function answer(key, ms, send) {
    return new Promise((ok, no) => {
      const over = (tell) => (v) => { clearTimeout(timer); waiting.delete(key); tell(v); }, timer = setTimeout(() => waiting.get(key)?.no(new Error(`no answer: ${key}`)), ms);
      waiting.set(key, { ok: over(ok), no: over(no) }); send();
    });
  }
  function open() {
    if (shop) return shop;
    const worker = Promise.resolve().then(start), mine = shop = { worker, ready: answer("ready", LOAD_MS, () => {}) };
    worker.then((w) => {
      const lost = (err) => { for (const x of [...waiting.values()]) x.no(err); };
      w.onmessage = ({ data }) => {
        if (shop !== mine) return;
        if (data.type === "error") lost(new Error(data.message));
        else waiting.get(data.type === "rendered" ? data.id : data.type === "no-voice" ? "analysed" : data.type)?.ok(data);
      };
      w.onerror = () => { if (shop === mine) lost(new Error("the worker could not start")); };
      w.onmessageerror = w.onerror;
    }, (err) => { if (shop === mine) waiting.get("ready")?.no(err); });
    mine.ready.catch(() => {});
    return mine;
  }

  async function make(take, steps, onVersion, mine) {
    const versions = [], made = (problem, loud = false) => ({ versions, loud, problem }), old = () => mine !== newest;
    if (!take?.pts.length) return made("voice");
    try {
      const { worker, ready } = open(); await ready; const w = await worker;
      if (old()) return made(null);
      if (work?.take !== take) {
        work = null;
        const pcm = take.audio.pcm.slice(), track = trackOf(take);
        const seen = await answer("analysed", WORK_MS, () => w.postMessage({ type: "take", pcm, sampleRate: take.audio.rate, track }, [pcm.buffer]));
        work = { take, seen, voices: new Map(seen.type === "analysed" ? [["0 0", { pcm: seen.rebuild, rate: seen.rate }]] : []) };
      }
      const { seen, voices } = work, loud = seen.check.noise;
      if (seen.type === "no-voice") return made("voice", loud);
      for (const want of steps) {
        if (old()) break;
        const { st, pct } = within(want, seen.limits), key = `${st} ${pct}`;
        if ((key === "0 0" && (want.st !== 0 || want.pct !== 0)) || versions.some((v) => v.st === st && v.pct === pct)) continue;
        if (!voices.has(key)) { const id = ++asked, r = await answer(id, WORK_MS, () => w.postMessage({ type: "render", id, st, pct })); voices.set(key, { pcm: r.pcm, rate: r.rate }); }
        if (old()) break;
        const up = 2 ** (st / 12);
        versions.push({ want: { st: want.st, pct: want.pct }, st, pct, sound: voices.get(key), pts: take.pts.map((p) => ({ ...p, hz: p.hz * up })), from: take.from, to: take.to });
        onVersion(versions.at(-1));
      }
      return made(null, loud);
    } catch {
      if (old()) return made(null);
      dispose(); // it starts afresh the next time
      return made("browser");
    }
  }

  return {
    prepare() { open(); },
    /** A newer call takes the place of an older one, which comes back with what it had. */
    versions(take, steps, onVersion = () => {}) {
      const mine = ++newest, done = line.then(() => make(take, steps, onVersion, mine));
      line = done.then(() => {}, () => {}); // (not the answer itself: it would keep every sound of it)
      return done;
    },
    dispose,
  };
}

/** The page's. */
const shaper = createShaper();
export const { prepare, versions, dispose } = shaper;
