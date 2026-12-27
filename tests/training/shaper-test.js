// shaper-test.js — versions of a take (src/training/shaper.js) by the REAL Voice Shaper worker (its WebAssembly, in this thread) and by a made-up one that
// answers late, never or wrongly.
//
//   node tests/training/shaper-test.js
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { GLUE_URL, WASM_URLS } from "../voice-preview/vp-test-lib.js";
import { createShaper, lowestSt, trackOf, within } from "../../src/training/shaper.js";
import { fake, fakeTake } from "./made-up.js";
import { wrongVersion } from "./contract-lib.js";

const { check, done } = makeChecker(), said = (made) => made.versions.map((v) => `${v.st}/${v.pct}`).join(" "), asked = (...s) => s.map(([st, pct]) => ({ st, pct }));

let n = 0; const workers = [];
async function real() {
  const w = { onmessage: null, sent: [], terminated: false, terminate() { w.terminated = true; } }, self = globalThis.self = { postMessage: (data) => setTimeout(() => { if (!w.terminated) w.onmessage?.({ data }); }, 0) };
  await import(`../../src/voice-preview/vp-worker.js?t=${++n}`); const hear = self.onmessage; let line = Promise.resolve();
  w.postMessage = (data) => { w.sent.push(data.type); line = line.then(() => { globalThis.self = self; return hear({ data }); }); };
  workers.push(w); w.postMessage({ type: "init", glueUrl: GLUE_URL, wasmUrls: WASM_URLS }); return w;
}
{ // the track: Voice Shaper's grid
  const pts = Array.from({ length: 160 }, (_, i) => ({ t: 0.5 + i * 0.0125, hz: 100 * 2 ** (i / 160) })), track = trackOf({ pts, seconds: 3 }), at = (k) => (k + 1) * 0.025 - 0.04;
  const off = [...track].map((hz, k) => (hz ? Math.abs(12 * Math.log2(hz / (100 * 2 ** ((at(k) - 0.5) / 2)))) : 0));
  check("the pitch line on Voice Shaper's grid, moment for moment", track.length === 120 && track.filter((v) => v > 0).length >= 79 && Math.max(...off) < 0.1, Math.max(...off));
}
const lim = { stMin: -1, stMax: 12, pctMin: -21, pctMax: 26 };
check("a pitch that could only move by one semitone stays", within({ st: -3, pct: -16 }, lim).st === 0 && within({ st: -3, pct: 0 }, { ...lim, stMin: -2 }).st === -2 && within({ st: 2, pct: 40 }, lim).pct === 26 && within({ st: 1, pct: 0 }, lim).st === 1);

fake.hz = 118; const take = fakeTake(); fake.hz = 82; const deep = fakeTake(); fake.hz = 118;
{
  const shaper = createShaper({ start: real }), seen = [], steps = asked([0, 0], [2, 8], [2, 8], [-2, -12], [0, 10]); shaper.prepare(); shaper.prepare();
  const made = await shaper.versions(take, steps, (v) => seen.push(v));
  check("one worker, every version once and in order", workers.length === 1 && said(made) === "0/0 2/8 -2/-12 0/10" && seen.length === 4 && made.problem === null && seen.every((v, i) => v === made.versions[i]), said(made));
  check("...as the contract wants them", made.versions.every((v) => !wrongVersion(v, take, v.want)), made.versions.map((v) => wrongVersion(v, take, v.want)).join(" | "));
  const before = workers[0].sent.length, again = await shaper.versions(take, asked([2, 8], [3, 0]));
  check("the same take again: only what is new is made", workers[0].sent.slice(before).join() === "render" && again.versions[0].sound === made.versions[1].sound && said(again) === "2/8 3/0");
  const low = await shaper.versions(deep, asked([0, 0], [-2, -12], [-3, -16], [-3, 0], [2, 8]));
  check("a deep voice: how far down it goes is known before, and said", lowestSt(deep) > -2 && said(low) === "0/0 0/-12 0/-16 2/8" && low.versions[1].want.st === -2, `${lowestSt(deep)}: ${said(low)}`);
  check("...a usual one can go down", lowestSt(take) <= -3, lowestSt(take));
  const short = { ...take, pts: take.pts.slice(0, 40) }, none = await shaper.versions(short, asked([0, 0])), silent = await shaper.versions({ ...take, pts: [] }, asked([0, 0]));
  check("too little voice", none.problem === "voice" && !none.versions.length && silent.problem === "voice"); check("...and the next take works again", said(await shaper.versions(take, asked([0, 10]))) === "0/10");
  const pcm = take.audio.pcm.map((v, i) => v + 0.02 * Math.sin(i * i)); check("a loud room is said, a still one not", (await shaper.versions({ ...take, audio: { ...take.audio, pcm } }, asked([0, 0]))).loud === true && made.loud === false);
  const slow = [], first = shaper.versions(take, asked([0, 0], [4, 12], [6, 16]), (v) => slow.push(v)), second = shaper.versions(take, asked([0, -10]));
  check("a newer wish takes the older one's place", (await first).versions.length < 3 && said(await second) === "0/-10");
  const last = shaper.versions(take, asked([5, 5], [6, 6])); shaper.dispose(); check("dispose: the worker goes, whoever waits is told", (await last).versions.length === 0 && workers[0].terminated);
  check("...usable again after it", said(await shaper.versions(take, asked([0, 0]))) === "0/0" && workers.length === 2); shaper.dispose();
}
{ // what is let go is gone
  setFlagsFromString("--expose-gc"); const gc = runInNewContext("gc"), shaper = createShaper({ start: real });
  const held = await (async () => { const t = { ...take, audio: { ...take.audio, pcm: take.audio.pcm.slice() } }, made = await shaper.versions(t, asked([0, 0], [2, 8])); return [t, ...made.versions].map((v) => new globalThis.WeakRef(v)); })();
  shaper.dispose(); for (let i = 0; i < 5; i++) { await new Promise((ok) => { setTimeout(ok, 20); }); gc(); }
  check("dispose: no sound stays in memory", held.length === 3 && held.every((r) => r.deref() === undefined), held.map((r) => (r.deref() ? 1 : 0)).join(""));
}
{ // a browser that cannot
  const mute = (answer) => { const w = { terminated: 0, terminate() { w.terminated++; }, postMessage(m) { setTimeout(() => answer(m, w), 0); } }; return w; };
  const refuse = createShaper({ start: () => Promise.reject(new Error("no module worker")) }), made = await refuse.versions(take, asked([0, 0]));
  check("a worker that cannot start: said, not thrown", made.problem === "browser" && !made.versions.length);
  let w; const breaks = createShaper({ start: async () => { w = mute((m) => w.onmessage({ data: m.type === "take" ? { type: "error", message: "out of memory" } : { type: "ready" } })); setTimeout(() => w.onmessage({ data: { type: "ready" } }), 0); return w; } });
  check("one that breaks is let go, and the next wish starts another", (await breaks.versions(take, asked([0, 0]))).problem === "browser" && w.terminated === 1);
}
done();
