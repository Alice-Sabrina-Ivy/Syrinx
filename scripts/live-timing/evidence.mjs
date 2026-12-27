// evidence.mjs -- part B of measurements/live-timing-prereg-2026-12-15.md: which resonance bins count
// as speech for the resume clock and the start.
//
//   node scripts/live-timing/evidence.mjs --streams=<streams.json of prep.py> --base=<base source tree>
//        --out=<jsonl> [--shard=i/n] [--cands=K,F,V]
//
// The REAL resonance worker, fed the REAL pitch worker's posts (voice gate on) as the hook relays them.
// Its cue is a fan-out: the base tree's cue (S0, whose answers the worker uses) and one cue of this tree
// per candidate get the same calls, so every posted state exists once per rule.
import { readFileSync, appendFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { registerHooks } from "node:module";
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const url = (p) => pathToFileURL(resolve(p)).href;
const FAN = new URL("./evidence-fan.mjs", import.meta.url).href;
registerHooks({ resolve(spec, ctx, next) {
  if (spec === "./resonanceCue.js" && /resonance-worker\.js/.test(ctx.parentURL ?? "")) return { url: FAN, shortCircuit: true };
  return next(spec, ctx);
} });
const NAMES = arg("cands", "K,F,V").split(","), KIND = { K: "kept", F: "finite", V: "voiced" };
const fan = await import(FAN);
fan.setup({ base: await import(url(`${arg("base", "build/trees/base")}/src/resonance/resonanceCue.js`)), head: await import(url("src/resonance/resonanceCue.js")), cands: NAMES.map((n) => KIND[n]) });
await import("../session-oracle/lib/register.mjs");
const { loadSrc } = await import("../session-oracle/lib/chain.mjs");
const V = await import("../session-oracle/lib/voice-gate.mjs");
const S = await loadSrc("src"), VG = await V.loadVoiceGate(S);
const M = await import(url("src/components/cueStripModel.js"));
const json = (n) => JSON.parse(readFileSync(resolve("public/resonance-lab", n), "utf8"));
const R = { postMessage(m) { if (m.type === "status" && !["ready", "loading"].includes(m.status)) throw new Error(JSON.stringify(m)); if (m.type === "state") posts.push({ k: at, s: m, v: fan.last() }); } };
let posts = [], at = 0;
globalThis.self = R;
globalThis.fetch = async (p) => ({ ok: true, json: async () => json(String(p).split("/").pop()) });
Object.defineProperty(globalThis, "performance", { value: { now: () => 0, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });
await import(url("src/resonance/resonance-worker.js"));

const LIVE_FIELDS = ["u", "raw", "uPlain", "n", "fill", "voicedS", "clamp", "verdict", "startProgress", "binsAdmitted", "binsDropped"];
const WORDS = new Set(["about where you started", "brighter than your start", "darker than your start"]);
// one pass; split / gap in chunks (gap = silence put in before chunk `split`), noise: rms of the gap
async function pass(x, W, split = W.n, gap = 0, noise = 0, until = Infinity) {
  posts = []; at = 0;
  globalThis.self = R;
  await R.onmessage({ data: { type: "init", sampleRate: 48000, diag: true } });
  const port = {}; await R.onmessage({ data: { type: "audioPort", port } });
  const src = (i) => (i < split ? i : i < split + gap ? -1 : i - gap);
  let seed = 1; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2147483648 - 1;
  let voiced = false; const flags = [];
  for (let k = 0; k < Math.min(W.n + gap, until); k++) {
    at = k; const i = src(k), t = (k + 1) * 0.025, b = new Float32Array(1200);
    if (i >= 0) b.set(x.subarray(i * 1200, (i + 1) * 1200)); else if (noise) for (let j = 0; j < 1200; j++) b[j] = noise * rnd() * 1.732;
    flags[k] = voiced;
    port.onmessage({ data: { buffer: b.buffer, contextTime: t } });
    const h = k - W.L; if (h < 0) continue;
    const j = src(h), p = j < 0 ? 0 : W.msgPitch[j + W.L];
    if (p === undefined || Number.isNaN(p)) continue;
    voiced = p > 0 && W.msgVad[j + W.L] !== 0;
    await R.onmessage({ data: { type: "pitch-hint", contextTime: (h + 1) * 0.025, voiced, pitch: p || null } });
  }
  return posts.map((p) => ({ k: p.k, voiced: flags[p.k], s: p.s, v: p.v }));
}
const snapOf = (p, a) => ({ ...p.s, ...p.v[a], u: p.s.u, raw: p.s.raw, narrowband: p.s.narrowband }); // u withheld until the narrowband detector has decided, as posted
const row = (p, a, holding = true) => M.resonanceRowState({ workerStatus: "ready", snap: snapOf(p, a), voiced: p.voiced, holding });
const med = (v) => { const a = [...v].sort((x, y) => x - y), h = a.length >> 1; return a.length ? (a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2) : null; };
const ARMS = ["S0", ...NAMES];

const rows = JSON.parse(readFileSync(arg("streams", ""), "utf8")), [si, sn] = arg("shard", "0/1").split("/").map(Number), out = arg("out", "evidence.jsonl");
const spk = [...new Set(rows.map((r) => r.speaker))].filter((_, i) => i % sn === si);
writeFileSync(out, "");
const put = (o) => appendFileSync(out, JSON.stringify(o) + "\n");
for (const r of rows.filter((q) => spk.includes(q.speaker))) {
  const b = readFileSync(r.file), x = new Float32Array(b.buffer, b.byteOffset, b.byteLength >> 2);
  const W = await V.runWorkersVad(S, VG, x, 48000);
  const P = await pass(x, W);
  const base = { id: r.id, sex: r.sex, speaker: r.speaker, cond: r.cond };
  const long = med(P.slice(P.length >> 1).map((p) => p.s.uPlain).filter((u) => u !== null));
  const o = { ...base, kind: "asread", posts: P.length, long, arms: {} };
  ARMS.forEach((n, a) => {
    let fieldDiff = 0, settling = 0, word = 0, wrong = 0, first = null, done = null;
    for (const p of P) {
      for (const f of LIVE_FIELDS) if (p.v[a][f] !== p.v[0][f]) fieldDiff++;
      const st = row(p, a), s0 = row(p, 0);
      if (st === "settling" && s0 !== "settling") settling++;
      const h = M.resonanceHeader(st, snapOf(p, a));
      if (WORDS.has(h)) { word++; if (h !== "about where you started") wrong++; first ??= (p.k + 1) * 0.025; }
      if (done === null && p.v[a].startU !== null) done = (p.k + 1) * 0.025;
    }
    o.arms[n] = { startU: P.at(-1).v[a].startU, done, first, word, wrong, settling, fieldDiff, resumes: P.at(-1).v[a].resumes };
  });
  put(o);
  if (r.cond !== "read") continue;
  const voiced = (i) => W.msgPitch[i + W.L] > 0 && W.msgVad[i + W.L] !== 0;
  for (const q of [0.25, 0.5, 0.75]) {
    const m = P.find((p) => p.v[0].startU === null && p.v[0].startProgress >= q);
    if (!m) { put({ ...base, kind: "nopause", q }); continue; }
    let split = Math.ceil(m.k / 6) * 6;
    while (split < W.n - 12 && Array.from({ length: 12 }, (_, i) => voiced(split - 6 + i)).some(Boolean)) split += 6;
    const beforeEnd = P.findLast((p) => p.k < split).v[0].startU === null;
    for (const [sec, noise] of [[6, 0], [15, 0], [30, 0], [15, 0.001]]) {
      const gap = sec * 40, Q = await pass(x, W, split, gap, noise, split + gap + Math.max(1600, Math.ceil((Math.max(...ARMS.map((n) => o.arms[n].done ?? 0)) * 40)) - split + 400));
      const pre = Q.findLast((p) => p.k < split), back = Q.find((p) => p.k >= split + gap && p.voiced);
      const e = { ...base, kind: "pause", q, sec, noise, pauseAt: split * 0.025, beforeEnd, arms: {} };
      ARMS.forEach((n, a) => {
        const live = Q.find((p) => p.k >= (back?.k ?? Infinity) && row(p, a) === "live");
        e.arms[n] = { startU: Q.at(-1).v[a].startU, d: Q.at(-1).v[a].startU === null || o.arms[n].startU === null ? null : Q.at(-1).v[a].startU - o.arms[n].startU,
          back: back ? row(back, a) : null, liveVoiced: live ? live.v[a].voicedS - pre.v[a].voicedS : null, everSettling: Q.some((p) => p.k >= split && row(p, a) === "settling") };
      });
      put(e);
    }
  }
  console.log(r.id, "done");
}
process.exit(0);
