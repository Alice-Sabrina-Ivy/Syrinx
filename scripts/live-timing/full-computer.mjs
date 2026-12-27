// full-computer.mjs — the pitch worker on a computer that is stopped, full or slow (measurements/load-control-prereg-2026-12-21.md, part A;
// "stops" = what the page would do with the worker's reports, part B).
//
// The REAL pitch worker with the real FireRedVAD model, on a clock of its own: a chunk is handled when it has come and the one before is done.
// What the work costs is given by the scene, not measured, so every rule meets the same load and a run says the same twice.
// "Late" is a post minus the moment its sound was over.
//
// --net=0.45: the pitch network (a made-up one) runs in the worker as well and takes that many ms a chunk; N1 to N3 bring their own. The page's orders reach the worker then
// (measurements/pitch-network-live-prereg-2026-12-22.md, part D). Without --net nothing of it is there.
//
//   node scripts/live-timing/full-computer.mjs --base=<today's source tree> --voices=<json: [{ id, files: [48 kHz mono f32] }]> --out=<json>
//        [--rules=today,0.1,0.25,0.5] [--scenes=S1,...] [--shard=0/5]            needs node scripts/fetch-firered-model.mjs once
import { register } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const REPO = resolve(fileURLToPath(import.meta.url), "../../.."), SR = 48000, HOP = 1200;
const [shard, shards] = (arg.shard ?? "0/1").split("/").map(Number);

register("data:text/javascript," + encodeURIComponent(`
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export async function load(url, c, next) {
  if (url.endsWith("/dsp/firered-vad.js")) { // notes the hops whose decision came without a score (rule 2)
    const { source } = await next(url, c), text = String(source), out = text.replace("settled(t) {", "settled(t) { globalThis.__settled?.push([t, t - lastOnT <= hang, t - lastOffT]);");
    return { format: "module", shortCircuit: true, source: out };
  }
  const limit = /pitch-worker\\.js\\?limit=([\\d.]+)/.exec(url)?.[1]; if (!limit) return next(url, c);
  const text = readFileSync(fileURLToPath(url.split("?")[0]), "utf8"), out = text.replace(/VAD_LIMIT_S = [\\d.]+/, "VAD_LIMIT_S = " + limit);
  if (!/VAD_LIMIT_S = /.test(text)) throw new Error("no limit in this worker");
  return { format: "module", shortCircuit: true, source: out };
}`));
const imp = (p) => import(pathToFileURL(resolve(p)).href), turn = () => new Promise((r) => { setImmediate(r); });
const ORT = join(REPO, "node_modules/onnxruntime-web/dist"), ort = await imp(join(ORT, "ort.wasm.bundle.min.mjs"));
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(join(ORT, "ort-wasm-simd-threaded.wasm"));
const { createLoadControl } = await imp(join(REPO, "src/audio/loadControl.js"));
const { LOCAL_MODEL_DIR } = await import("../firered/local-model.mjs"), FV = await imp(join(REPO, "src/dsp/firered-vad.js"));
const file = (key) => readFileSync(join(LOCAL_MODEL_DIR, FV.FIRERED_MODEL.files.find((f) => f.key === key).name));
const net = await ort.InferenceSession.create(file("onnx"), { executionProviders: ["wasm"] }), cmvn = FV.parseKaldiCmvn(file("cmvn"));

let clock = 0; // ms
Date.now = () => clock;
Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });

const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + 0.5) / 4294967296; };
const at = (s) => Math.round(s * 40);
/** What chunk k costs: { pitch, call, frame, stop, outside } in ms (outside: after it is done; lost: during the stop nothing was recorded); the model comes with chunk `ready` and holds the worker up for `loading` ms; sent(end): when a chunk that ends then is sent. */
function scene(name, seed) {
  const plain = { pitch: 0.6, call: 1, frame: 0.08, stop: 0 }, stops = (list) => (k) => ({ ...plain, stop: list.find(([s]) => at(s) === k)?.[1] ?? 0 });
  const r = rng(seed), normal = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r()), full = [];
  const S = {
    S1: { cost: () => plain, end: 0 },
    S2: { cost: stops([[12, 700]]), end: 12.7 },
    S3: { cost: stops(Array.from({ length: 8 }, (_, i) => [12 + 3.7 * i, 700])), end: 12 + 3.7 * 7 + 0.7 },
    S4: { cost: stops([[12, 3000]]), end: 15 },
    S5: { cost: stops([[12, 10000]]), end: 22 },
    S6: { cost: (k) => { while (full.length <= k) { const f = 2 * Math.exp(normal()), g = 2 * Math.exp(normal()), stop = r() < 0.02 ? 30 + 270 * r() : 0; full.push({ pitch: 0.6 * f, call: g, frame: 0.08 * g, stop, net: netMs * f }); } return full[k]; }, end: 0 },
    S8: { cost: (k) => (k >= at(20) && k < at(80) ? { ...plain, call: 40, frame: 3.2 } : plain), end: 80 },
    S8p: { cost: (k) => (k >= at(20) && k < at(80) ? { ...plain, pitch: 30 } : plain), end: 80 }, // part B
    S9: { cost: () => plain, end: 20, ready: at(20) },
    S10: { cost: () => ({ ...plain, call: 30, outside: 0.3 }), end: 0, sec: 600 },
    "S11-10": { cost: (k) => (k === at(12) ? { ...plain, stop: 10000, lost: true } : plain), end: 12 },
    "S11-120": { cost: (k) => (k === at(12) ? { ...plain, stop: 120000, lost: true } : plain), end: 12 },
    S12: { cost: () => plain, sent: (end) => (end > 12000 && end < 15000 ? 15000 : end), end: 15 },
    S13: { cost: () => ({ ...plain, call: 30 }), end: 0, sec: 600, ready: at(1), loading: 400 },
  };
  S.N1 = { cost: () => ({ ...plain, call: 10, net: 20 }), end: 0, sec: 600 };
  S.N2 = { ...S.N1, alone: true }; // the resonance network is switched off
  S.N3 = { cost: (k) => (k >= at(20) && k < at(80) ? { ...plain, call: 10, net: 20 } : plain), end: 80, sec: 600 };
  for (const ms of [15, 24, 30, 40, 60]) S[`S7-${ms}`] = { cost: () => ({ ...plain, call: ms }), end: 0, sec: 600 };
  return { sec: 120, ready: 0, ...S[name] };
}

// What the model says of a frame depends on the sound, not on when it is asked, so it is looked up in the voice's full run (known: key -> [index, p][]).
// Only after a start from empty caches does the model itself run, for the 152 frames in which that shows (firered-vad.js).
const key = (f) => f.slice(0, 6).join();
function modelRunner(known, fill) {
  const real = FV.createFireRedRunner(ort, net); let since = 0, at = -1;
  return {
    reset() { real.reset(); since = 0; },
    async run(frames) {
      const seen = fill ? [] : frames.map((f) => known.get(key(f))?.find(([i]) => i > at));
      if (fill || since < 153 || seen.some((x) => !x)) {
        const p = await real.run(frames); since += frames.length;
        frames.forEach((f, i) => { if (!fill) { at = seen[i]?.[0] ?? at; return; } const k = key(f); if (!known.has(k)) known.set(k, []); known.get(k).push([++at, p[i]]); });
        return p;
      }
      at = seen.at(-1)[0]; return Float32Array.from(seen, ([, p]) => p);
    },
  };
}

const netMs = +(arg.net ?? 0), { file: bytes, module } = arg.net ? { file: (await import("../../tests/pitch-net/pitch-test-lib.js")).pitchFile((await import("../../tests/pitch-net/pitch-test-lib.js")).handNet()).file, module: await (await import("../../tests/pitch-net/pitch-test-lib.js")).kernel() } : {};
let made = 0;
async function run(rule, sound, sc, known, fill = false) {
  const posts = [], port = {}, over = []; let give = null, cost = null, busy = 0, slept = 0; // over: when each chunk's sound was over
  clock = 0; globalThis.__settled = []; globalThis.self = { postMessage: (m) => posts.push({ at: clock, m: structuredClone(m) }) };
  const W = await import(`${pathToFileURL(join(resolve(rule === "today" ? arg.base : join(REPO, "src")), "dsp/pitch-worker.js")).href}?${rule === "today" ? "" : `limit=${rule}&`}g=${++made}`);
  const real = modelRunner(known, fill);
  W.setVadModelLoaderForTests(() => new Promise((r) => { give = () => r({ cmvn, runner: { reset: () => real.reset(), async run(f) { busy++; clock += cost.call + cost.frame * f.length; try { return await real.run(f); } finally { busy--; } } } }); }));
  const control = createLoadControl({ order: ["resonance network", "pitch network"], runs: (name) => name !== "resonance network" || !sc.alone }), orders = []; let told = 0;
  if (arg.net) W.setNetLoaderForTests(async () => { const { readPitchNet } = await imp(join(REPO, "src/pitch-net/pitch-net.js")), { data, head: { decoder, ...head } } = readPitchNet(bytes); return { module, net: { data, head: { ...head, get decoder() { clock += cost?.net ?? netMs; return decoder; } } } }; }); // read once a chunk
  self.onmessage({ data: { type: "init", inputSampleRate: SR, vad: { modelBase: "test:" }, ...(arg.net ? { net: { assetBase: "/", on: true } } : {}) } }); if (arg.net) for (let i = 0; i < 5; i++) await turn(); self.onmessage({ data: { type: "audioPort", port } });
  for (let k = 0; k < sc.sec * 40; k++) {
    if (k === sc.ready) { give(); await turn(); clock += sc.loading ?? 0; }
    const end = 25 * (k + 1), sentAt = (sc.sent?.(end) ?? end) + slept, x = sound.slice((k * HOP) % sound.length, ((k * HOP) % sound.length) + HOP); let paid = false;
    over.push(end + slept); clock = Math.max(clock, sentAt); cost = sc.cost(k);
    port.onmessage({ data: { buffer: x.buffer, sentAt, get contextTime() { if (!paid) { paid = true; clock += cost.pitch + cost.stop; } return end / 1000; } } }); // read in the middle of the work
    do await turn(); while (busy);
    clock += cost.outside ?? 0; if (cost.lost) slept += cost.stop;
    if (arg.net) for (; told < posts.length; told++) { // the page obeys
      const { at: t, m } = posts[told], o = m.type === "load" ? control.report("pitch", m.short ? Infinity : m.behindS, t / 1000) : null;
      if (o) { orders.push(`${Math.round(t) / 1000} ${o.name} ${o.run ? "on" : "off"}`); if (o.name === "pitch network") self.onmessage({ data: { type: o.run ? "resume" : "pause" } }); }
    }
  }
  W.setVadModelLoaderForTests(null);
  const pitch = posts.filter(({ m }) => m.type === "pitch");
  return {
    net: pitch.map(({ m }) => +(m.detector === "net")), stops: arg.net ? orders : posts.filter(({ m }) => m.type === "load").map(({ at: t, m }) => [Math.round(t) / 1000, control.report("pitch", m.behindS, t / 1000)]).filter(([, o]) => o).map(([t, o]) => `${t} ${o.name} ${o.run ? "on" : "off"}`),
    late: pitch.map(({ at: t, m }) => t - over[Math.round(40 * m.triggerTime) - 1]), behind: posts.filter(({ m }) => m.type === "load").map(({ at: t, m }) => [t, m.behindS]), t: pitch.map(({ m }) => m.triggerTime), hz: pitch.map(({ m }) => m.pitch),
    voice: pitch.map(({ m }) => (m.vad ? +m.vad.voice : null)), settled: globalThis.__settled.map(([t, hang, off]) => [Math.round(1000 * t), hang, off]),
    says: posts.filter(({ m }) => m.type === "vad-status").map(({ at: t, m }) => [Math.round(t) / 1000, m.status]),
  };
}

const voices = JSON.parse(readFileSync(arg.voices, "utf8")), rules = (arg.rules ?? "today,0.1,0.25,0.5").split(","), all = ["S1", "S2", "S3", "S4", "S5", "S6", "S7-15", "S7-24", "S7-30", "S7-40", "S7-60", "S8", "S9", "S10", "S11-10", "S11-120", "S12", "S13"];
const KEEP = [0.05, 0.1, 0.2, 0.3], median = (a) => (a.length ? a.toSorted((x, y) => x - y)[a.length >> 1] : null); let full = null; // full: the voice's S1, 600 s
const jobs = voices.flatMap((v) => (arg.scenes?.split(",") ?? all).map((name) => [v, name])).filter((_, i) => i % shards === shard), rows = [];
for (const [v, name] of jobs) {
  const r = rng(11), parts = v.files.flatMap((f) => { const b = readFileSync(f); return [new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 4 * Math.floor(b.length / 4))), Float32Array.from({ length: 3 * SR }, () => 0.001 * (r() - 0.5))]; });
  const n = Math.floor(parts.reduce((s, p) => s + p.length, 0) / HOP) * HOP, sound = new Float32Array(n); let o = 0; for (const p of parts) { sound.set(p.subarray(0, n - o), o); o += p.length; }
  const sc = () => scene(name, 77); if (full?.id !== v.id) { const known = new Map(); full = { id: v.id, known, ...(await run("0.1", sound, { ...scene("S1"), sec: arg.sec ? +arg.sec : 600 }, known, true)) }; }
  const S1 = full;
  for (const rule of rules) {
    const R = await run(rule, sound, sc(), full.known), hops = R.late.length, has = R.voice.map((x) => x !== null), end = sc().end;
    let back = null; for (let i = 0; i + 200 <= hops && back === null; i++) if (R.t[i] >= end && has.slice(i, i + 200).filter(Boolean).length >= 190) back = R.t[i] - end;
    const { sec, ready } = sc(), from = ready / 40 + 5, minute = (a) => median(R.late.filter((_, i) => R.t[i] > a && R.t[i] <= a + 60)), sleep = /S11-(\d+)/.exec(name)?.[1] ?? 0;
    // Hops the detector worked for but did not score: what the hangover covers is right by rule 2; the others would keep "no voice" for K s (rule 4).
    // Not counted as voice hidden: the 2 s after a pause (fresh), when the detector has no hangover from before.
    const said = new Map(S1.t.map((t, i) => [Math.round(1000 * t), S1.voice[i]])), bare = R.settled.filter(([, hang]) => !hang).map(([t, , off]) => [said.get(t), off, t]), fresh = R.says.filter(([, w], i) => w === "ready" && R.says[i - 1]?.[1] === "slow").map(([t]) => t), no = bare.filter(([s]) => s === 0), yes = bare.filter(([s, , t]) => s === 1 && !fresh.some((r) => t >= 1000 * r && t < 1000 * r + 2000)), within = (a, K) => a.filter(([, off]) => off <= K + 1e-9).length;
    const held = new Set(R.settled.filter(([, hang]) => hang).map(([t]) => t));
    rows.push({
      steady: Math.max(...R.late.filter((_, i) => R.t[i] >= from)), first: minute(60), last: minute(sec - 60), voiceHops: S1.voice.slice(0, hops).filter((x) => x === 1).length, noVoice: no.length, noVoiceKept: KEEP.map((K) => within(no, K)), startHidden: KEEP.map((K) => within(yes, K)),
      falseNo: R.voice.filter((x, i) => x === 0 && S1.voice[i] === 1).length, backShare: median([has.filter((_, i) => R.t[i] > end + 1).filter(Boolean).length / Math.max(1, has.filter((_, i) => R.t[i] > end + 1).length)]), saidBehind: Math.max(0, ...R.behind.filter(([t]) => t > 1000 * (end + +sleep + 1)).map(([, s]) => s)),
      voice: v.id, scene: name, rule, hops, longest: Math.max(...R.late), over: R.late.filter((x) => x > 250).length / 40, over100: R.late.filter((x) => x > 100).length / 40, decided: has.filter(Boolean).length / hops, back,
      differ: R.voice.filter((x, i) => x !== null && x !== S1.voice[i]).length, falseVoice: R.voice.filter((x, i) => x === 1 && S1.voice[i] === 0).length, settled: held.size, settledFalse: R.voice.filter((x, i) => x === 1 && S1.voice[i] === 0 && held.has(Math.round(1000 * R.t[i]))).length,
      differAt: R.t.filter((_, i) => R.voice[i] !== null && R.voice[i] !== S1.voice[i]).map((t) => +t.toFixed(3)), pitchDiffers: R.hz.filter((x, i) => x !== S1.hz[i]).length, pitchWrong: R.hz.filter((x, i) => x !== null && x !== S1.hz[i]).length, lowLost: R.hz.filter((x, i) => x === null && S1.hz[i] !== null).length, says: R.says, stops: R.stops,
    });
    const x = rows.at(-1); console.log(v.id, name, rule, "longest", Math.round(x.longest), "ms; over 0.25 s", x.over.toFixed(1), "s; decided", (100 * x.decided).toFixed(1), "%; back", x.back, "differ", x.differ, "low lost", x.lowLost, "steady", Math.round(x.steady), "medians", Math.round(x.first), Math.round(x.last), "no voice, undecided", x.noVoice, x.noVoiceKept.join(), "start hidden", x.startHidden.join(), JSON.stringify(x.says.slice(2, 8)), x.stops.join(", "));
    writeFileSync(arg.out, JSON.stringify(rows));
  }
}
process.exit(0);
