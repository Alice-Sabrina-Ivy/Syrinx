// pair-replay.mjs -- part A of measurements/live-timing-prereg-2026-12-15.md: the pitch display when
// DSP frames read the newest pitch post (base tree) and when each gets its own chunk's (this tree).
//
//   node --import ./scripts/session-oracle/lib/register.mjs scripts/live-timing/pair-replay.mjs
//        --corpus=ptdb|fda --data=<checkout with tests/dsp/data> --base=<base source tree> --arr=<dir of arrivals.mjs jsons>
//        --out=<json> [--shard=i/n]
//
// Real pitch worker with the real voice gate and real DSP worker once per file; then, per arrival
// schedule, the order in which their messages reach the page is simulated on a virtual clock and each
// tree's REAL hook handles the frames: base = the newest post at every frame, always as a new detection;
// head = src/audio/hopPairing.js (real module, virtual timer), a frame without a new post as a repeat.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const { loadSrc, driveHook } = await import("../session-oracle/lib/chain.mjs");
const V = await import("../session-oracle/lib/voice-gate.mjs");
const { createHopPairing } = await import("../../src/audio/hopPairing.js");
const { nextPost } = await import("../../src/audio/earlyTip.js");
const corpora = await import(pathToFileURL(resolve(arg("data", "."), "tests/dsp/data/corpora.js")).href);
const [loader, off] = { ptdb: [corpora.loadPtdbTug, 20], fda: [corpora.loadFda, 0] }[arg("corpus", "ptdb")];
const baseHook = resolve(arg("base", "build/trees/base"), "src/audio/useAudioPipeline.js");
const S = await loadSrc("src"), VG = await V.loadVoiceGate(S);
const early = new Map(); // trigger chunk -> the post's early pitch
S.P.postMessage = function post(m) { this.posts.push(m); if (m.type === "pitch") early.set(Math.round(m.triggerTime * 40) - 1, m.early ?? null); };

// recorded schedules: per frame, how late the DSP message came against an even 25 ms, and its own post after it
const recorded = {};
for (const f of readdirSync(arg("arr", "arr")).filter((x) => x.startsWith("base-") && x.endsWith(".json"))) {
  const { log } = JSON.parse(readFileSync(resolve(arg("arr", "arr"), f), "utf8"));
  const key = (x) => x.toFixed(6), at = new Map(log.pitch.map((p) => [key(p[1]), p[0]]));
  const c = log.dsp.map((d) => d[1]), rows = [];
  for (let i = 80; i < c.length; i++) { const own = at.get(key(c[i - 2])); if (own === undefined) continue; const j = log.dsp[i][0] - c[i] * 1000; rows.push([j, own - log.dsp[i][0]]); }
  // a fake mic that runs slow drifts: lateness against the earliest of the 20 frames either side
  recorded[f.slice(5, -5)] = rows.map(([j, l], i) => [j - Math.min(...rows.slice(Math.max(0, i - 20), i + 21).map((r) => r[0])), l]);
}
let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
// schedule -> per chunk k: [arrival of the frame, arrival of its own post] in ms
const even = (late) => (k) => [(k + 1) * 25 + 5, (k + 1) * 25 + 5 + late(k)];
const stall = (ms) => (k) => { const t = (k + 1) * 25, s = Math.floor(t / 5000) * 5000 + 2500; const a = t + 5; return [a, t >= s && t < s + ms ? Math.max(a + 2, s + ms + 5) : a + 2]; };
let fileAt = 0; // the recorded schedules go on from file to file
const SCHED = {
  pitchFirst: even(() => -1), dspFirst: even(() => 2), alternating: even((k) => (k % 2 ? 2 : -1)), random: even(() => rnd() * 16 - 1),
  ...Object.fromEntries(Object.entries(recorded).map(([n, r]) => [`rec:${n}`, (k) => { const [j, l] = r[(fileAt + k) % r.length]; const a = (k + 1) * 25 + j; return [a, a + l]; }])),
  stall100: stall(100), stall200: stall(200), stall300: stall(300), slow60: even(() => 60), slow200: even(() => 200),
};

// -> { base: frames, head: frames, age... } as driveHook wants them
function simulate(W, sched) {
  const ev = [];
  let lastA = 0, lastP = 0;
  const num = (v) => (v > 0 ? v : null);
  for (let k = 0; k < W.n; k++) {
    let [a, p] = sched(k); a = lastA = Math.max(a, lastA + 0.01); p = lastP = Math.max(p, lastP + 0.01); // messages of one worker stay in order
    if (!Number.isNaN(W.col.inten[k])) ev.push([a, 1, k]);
    if (!Number.isNaN(W.msgPitch[k])) ev.push([p, 0, k]);
  }
  ev.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const postOf = (k, t) => ({ early: early.get(k) ?? null, k, pitch: num(W.msgPitch[k]), confidence: W.msgConf[k], ts: t, vadVoice: W.msgVad[k] < 0 ? null : W.msgVad[k] === 1 });
  const none = { k: null, pitch: null, confidence: null, ts: 0, vadVoice: null };
  const out = { base: [], head: [], waits: [], ageB: [], ageH: [], timeouts: 0, held: 0, reuseB: 0 };
  const push = (list, age, f, post, t) => { list.push({ k: f.k, now: f.a, intensity: W.col.inten[f.k], ...post, k: f.k, src: post.k }); if (post.k !== null && f.k > 80) age.push(t - (post.k + 1 - W.L) * 25); };
  // base
  let cur = none, prevB = null;
  for (const [t, kind, k] of ev) { if (kind === 0) cur = postOf(k, t); else { push(out.base, out.ageB, { k, a: t }, cur, t); if (cur.k !== null && cur.k === prevB) out.reuseB++; prevB = cur.k; } }
  // head: the real module on a virtual clock
  let now = 0, timer = null, last = none; // timeouts: after the first post
  const P = createHopPairing({ now: () => now, foretell: (post) => { const n = nextPost(post, now); return n && { ...n, k: post.k + 1 }; }, setTimer: (fn, ms) => (timer = { fn, at: now + ms }), clearTimer: () => { timer = null; },
    release(f, post, info) { if (post) last = post; push(out.head, out.ageH, f, last, now); out.waits.push(info.waitedMs); if (info.waitedMs > 0) out.held++; if (info.waitedMs >= 20 && last.k !== null) out.timeouts++; } });
  for (const [t, kind, k] of ev) {
    while (timer && timer.at <= t) { const x = timer; timer = null; now = x.at; x.fn(); }
    now = t;
    if (kind === 0) P.post(k + 1, postOf(k, t)); else P.frame(k + 1, { k, a: t });
  }
  while (timer) { const x = timer; timer = null; now = x.at; x.fn(); }
  return out;
}

const [si, sn] = arg("shard", "0/1").split("/").map(Number);
const R = {};
const q = (a, p) => { const s = Float64Array.from(a).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
for (const tr of loader().filter((_, i) => i % sn === si)) {
  early.clear();
  const W = await V.runWorkersVad(S, VG, tr.samples, tr.sampleRate), sex = tr.gender === "w" ? "f" : tr.gender;
  const ref = (t) => { const i = Math.round((t * 1000 - off) / tr.ref.hopMs); return i >= 0 && i < tr.ref.f0.length ? tr.ref.f0[i] : null; };
  let first = null;
  const inten = W.col.inten, k0 = inten.findIndex((x) => !Number.isNaN(x));
  for (const [name, sched] of Object.entries(SCHED)) {
    const sim = simulate(W, sched);
    const D = { base: await driveHook(baseHook, sim.base, W.n), head: await driveHook(S.hookPath, sim.head, W.n) };
    const g = R[`${name}|${sex}`] ??= { frames: 0, timeouts: 0, held: 0, reuseBase: 0, maxWait: 0, diffFirst: 0, ageB: [], ageH: [], base: { v: 0, ok: 0, blank: 0, uv: 0, uvp: 0, paint: 0, rec: 0, phantom: 0 }, head: { v: 0, ok: 0, blank: 0, uv: 0, uvp: 0, paint: 0, rec: 0, phantom: 0 } };
    g.frames += sim.head.length; g.timeouts += sim.timeouts; g.held += sim.held; g.reuseBase += sim.reuseB; g.maxWait = Math.max(g.maxWait, ...sim.waits);
    for (const v of sim.ageB) g.ageB.push(v); for (const v of sim.ageH) g.ageH.push(v);
    if (!first) first = D.head;
    else for (const c of ["paint", "ro", "style", "rec"]) for (let k = 0; k < W.n; k++) if (first[c][k] !== D.head[c][k]) g.diffFirst++;
    for (const arm of ["base", "head"]) {
      const F = sim[arm], d = D[arm], a = g[arm];
      const lag = arm === "base" && !["pitchFirst"].includes(name) && !name.startsWith("slow") ? 1 : name === "slow60" ? 3 : name === "slow200" ? 8 : 0; // each arm at its own usual delay (posts 60 / 200 ms late are 3 / 8 frames old)
      let prev = null;
      for (const f of F) {
        const k = f.k, x = d.paint[k];
        if (x > 0) a.paint++; if (d.rec[k] > 0) { a.rec++; if (f.src !== null && f.src === prev) a.phantom++; }
        prev = f.src;
        // the same stretch of audio for both arms (8 = the latest arm)
        if (k - lag >= k0 && k - lag < W.n - 8) {
          const r = ref((k + 1 - W.L - lag) * 0.025 - 0.07);
          if (r > 0) { a.v++; if (!x) a.blank++; else if (Math.abs(x / r - 1) < 0.05) a.ok++; } else if (r === 0) { a.uv++; if (x > 0) a.uvp++; }
        }
        // both arms against what was being said at one fixed time before the frame
        const r0 = k < W.n - 8 ? ref((k + 1 - W.L) * 0.025 - 0.07) : null;
        if (r0 > 0) { a.v0 = (a.v0 ?? 0) + 1; a.ok0 = (a.ok0 ?? 0) + (x > 0 && Math.abs(x / r0 - 1) < 0.05 ? 1 : 0); }
      }
    }
  }
  fileAt += W.n;
}
for (const g of Object.values(R)) for (const s of ["B", "H"]) { const a = g[`age${s}`]; g[`age${s}`] = { p50: q(a, 0.5), p95: q(a, 0.95), n: a.length }; }
writeFileSync(arg("out", "pair.json"), JSON.stringify(R));
console.log(`${arg("corpus", "ptdb")} ${si}/${sn} done`);
process.exit(0);
