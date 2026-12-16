// early-replay.mjs -- E1-E6 of measurements/early-tip-prereg-2026-12-15.md: the pitch line's tip.
//
//   node --import ./scripts/session-oracle/lib/register.mjs scripts/live-timing/early-replay.mjs --set=ptdb|fda|voc|hil|hum|fan
//        --data=<checkout with tests/dsp/data> --base=<base source tree> --arr=<dir of arrivals.mjs jsons> --out=<json> [--shard=i/n]
//
// The base tree's REAL pitch worker and this tree's on the same audio (posts compared field by field), this
// tree's REAL hook with and without the posts' `early`, frames and posts paired by src/audio/hopPairing.js
// under the recorded browser schedules.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const { loadSrc, driveHook } = await import("../session-oracle/lib/chain.mjs");
const V = await import("../session-oracle/lib/voice-gate.mjs");
const { createHopPairing } = await import("../../src/audio/hopPairing.js");
const { nextPost } = await import("../../src/audio/earlyTip.js");
const C = await import(pathToFileURL(resolve(arg("data", "."), "tests/dsp/data/corpora.js")).href);
const SET = arg("set", "ptdb"), [si, sn] = arg("shard", "0/1").split("/").map(Number);
const sexOf = (t) => (t.gender === "w" || t.gender === "f" ? "f" : t.gender === "m" ? "m" : "all");

function tracks() {
  if (SET !== "hum" && SET !== "fan") return { ptdb: C.loadPtdbTug, fda: C.loadFda, voc: C.loadVocadito, hil: C.loadHillenbrand }[SET]().map((t) => ({ id: t.trackId, sex: sexOf(t), x: t.samples, sr: t.sampleRate }));
  // 90 s of one speaker's files with 0.3 s between them, a tone from 8 to 50 s, 10 dB under the speech
  const all = C.loadPtdbTug(), sr = all[0].sampleRate, out = [];
  for (const spk of ["F01", "F02", "M01", "M02"]) {
    const files = all.filter((t) => t.trackId.startsWith(`mic_${spk}_`));
    for (let part = 0, i = 0; part < 3; part++) {
      const x = new Float32Array(90 * sr); let n = 0;
      while (n < x.length && i < files.length) { const s = files[i++].samples.subarray(0, x.length - n); x.set(s, n); n += s.length + Math.round(0.3 * sr); }
      let e = 0, c = 0; for (const v of x) if (Math.abs(v) > 0.01) { e += v * v; c++; }
      const rms = Math.sqrt(e / Math.max(1, c)), amp = [1, 0.6, 0.4, 0.25], norm = Math.sqrt(amp.reduce((s, a) => s + a * a / 2, 0));
      let ph = 0;
      for (let j = 8 * sr; j < Math.min(50 * sr, x.length); j++) {
        ph += 2 * Math.PI * (SET === "hum" ? 120 : 118 + 1.5 * Math.sin(2 * Math.PI * 0.3 * j / sr)) / sr;
        let s = 0; amp.forEach((a, h) => { s += a * Math.sin((h + 1) * ph); });
        x[j] += s / norm * rms * 10 ** -0.5;
      }
      out.push({ id: `${spk}-${part}`, sex: spk[0] === "F" ? "f" : "m", x: n > 60 * sr ? x.subarray(0, Math.min(n, x.length)) : null, sr });
    }
  }
  return out.filter((t) => t.x);
}
const recorded = { even: null };
for (const f of readdirSync(arg("arr", "arr")).filter((x) => /^base-(chrome-mstp|chrome-ac|firefox)-\d\.json$/.test(x))) {
  const { log } = JSON.parse(readFileSync(resolve(arg("arr", "arr"), f), "utf8")), key = (x) => x.toFixed(6), at = new Map(log.pitch.map((p) => [key(p[1]), p[0]])), rows = [];
  for (let i = 80; i < log.dsp.length; i++) { const own = at.get(key(log.dsp[i - 2][1])); if (own !== undefined) rows.push([log.dsp[i][0] - log.dsp[i][1] * 1000, own - log.dsp[i][0]]); }
  recorded[f.slice(5, -5)] = rows.map(([j, l], i) => [j - Math.min(...rows.slice(Math.max(0, i - 20), i + 21).map((r) => r[0])), l]);
}
let fileAt = 0;
function frames(W, posts, rec, tell = true) { // this tree's pairing on a virtual clock -> driveHook frames
  const ev = []; let la = 0, lp = 0;
  for (let k = 0; k < W.n; k++) {
    const [j, l] = rec ? rec[(fileAt + k) % rec.length] : [5, 2];
    const a = la = Math.max((k + 1) * 25 + j, la + 0.01), p = lp = Math.max(a + l, lp + 0.01);
    if (!Number.isNaN(W.col.inten[k])) ev.push([a, 1, k]); if (posts[k]) ev.push([p, 0, k]);
  }
  ev.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const out = []; let now = 0, timer = null, last = { pitch: null, confidence: null, ts: 0, vadVoice: null, early: null };
  const P = createHopPairing({ now: () => now, foretell: (post) => (tell ? nextPost(post, now) : null), setTimer: (fn, ms) => (timer = { fn, at: now + ms }), clearTimer: () => { timer = null; },
    release(f, post, info) { if (post) last = { ...post, early: info.own ? post.early : null }; out.push({ ...last, own: info.own, k: f.k, now: f.a, intensity: W.col.inten[f.k] }); } });
  for (const [t, kind, k] of ev) { while (timer && timer.at <= t) { const x = timer; timer = null; now = x.at; x.fn(); } now = t;
    if (kind) P.frame(k + 1, { k, a: t }); else { const m = posts[k]; P.post(k + 1, { pitch: m.pitch, confidence: m.confidence, ts: t, early: m.early ?? null, vadVoice: m.vad ? m.vad.voice : null }); } }
  while (timer) { const x = timer; timer = null; now = x.at; x.fn(); }
  return out;
}

const S = await loadSrc("src"), B = await loadSrc(resolve(arg("base", "build/trees/base"), "src"));
const VG = await V.loadVoiceGate(S), VB = await V.loadVoiceGate(B);
function tap(X) { const seen = []; X.P.postMessage = function post(m) { this.posts.push(m); if (m.type === "pitch") seen.push(m); }; return seen; }
const seenS = tap(S), seenB = tap(B);
const st = (a, b) => Math.abs(12 * Math.log2(a / b)), R = {};
const q = (a, p) => { const s = Float64Array.from(a).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
for (const tr of tracks().filter((_, i) => i % sn === si)) {
  seenS.length = 0; seenB.length = 0;
  const W = await V.runWorkersVad(S, VG, tr.x, tr.sr); await V.runWorkersVad(B, VB, tr.x, tr.sr);
  const g = R[tr.sex] ??= { files: 0, posts: 0, postDiff: 0, voiced: 0, early: 0, earlyOfVoiced: 0, wrong: 0, wrongLines: 0, displayDiff: 0, sched: {}, steps: { with: [], without: [] } };
  g.files++; g.posts += seenS.length; if (seenS.length !== seenB.length) g.postDiff += 1e6;
  const strip = ({ early: _e, triggerTime: _t, ts: _s, ...m }) => JSON.stringify(m);
  const posts = [];
  for (let i = 0; i < seenS.length; i++) {
    const m = seenS[i], next = seenS[i + 1];
    if (seenB[i] && strip(m) !== strip(seenB[i])) g.postDiff++;
    posts[Math.round(m.triggerTime * tr.sr / W.C) - 1] = m;
    if (m.pitch > 0) { g.voiced++; if (seenS[i - 1]?.early !== undefined) g.earlyOfVoiced++; }
    if (m.early !== undefined && next) { g.early++; if (next.pitch !== m.early) { g.wrong++; if (JSON.stringify(m.notchedFreqs) !== JSON.stringify(next.notchedFreqs) || m.notchedFreqs) g.wrongLines++; } }
  }
  for (const [name, rec] of Object.entries(recorded)) {
    const F = frames(W, posts, rec), D = await driveHook(S.hookPath, F, W.n), N = await driveHook(S.hookPath, F.map((f) => ({ ...f, early: null })), W.n);
    for (const c of ["paint", "brk", "ro", "style", "rec"]) for (let k = 0; k < W.n; k++) if (D[c][k] !== N[c][k]) g.displayDiff++;
    // frames without their own post, with and without foretelling, against the same stream with every post on time
    const late = F.filter((f) => !f.own && f.k > 80).length;
    g.late = (g.late ?? 0) + late;
    if (late) {
      const O = await driveHook(S.hookPath, frames(W, posts, rec.map(([j]) => [j, 2])), W.n), U = await driveHook(S.hookPath, frames(W, posts, rec, false), W.n);
      for (let k = 81; k < W.n; k++) { if (O.paint[k] !== D.paint[k]) g.lateWith = (g.lateWith ?? 0) + 1; if (O.paint[k] !== U.paint[k]) g.lateWithout = (g.lateWithout ?? 0) + 1; }
    }
    const s = g.sched[name] ??= { painted: 0, fresh: 0, ahead: 0, lateNext: 0, hidden: 0, tips: 0, broken: 0, unpainted: 0 };
    let head = 0, plain = 0;
    for (let i = 0; i < F.length; i++) {
      const k = F[i].k, nx = F[i + 1]?.k, tip = D.tip[k], p = D.paint[k];
      if (p > 0) { s.painted++; if (D.rec[k] > 0) s.fresh++; if (i && D.tip[F[i - 1].k] === p) s.ahead++; }
      if (tip > 0 && nx !== undefined) { s.tips++; if (D.paint[nx] !== tip) { s.broken++; if (!(D.paint[nx] > 0)) s.unpainted++; if (F[i + 1].vadVoice === false) s.hidden++; else if (!(D.rec[nx] > 0) || F[i + 1].ts === F[i].ts) s.lateNext++; } }
      if (name === "even") { const h = tip || p; if (h && head) g.steps.with.push(st(h, head)); if (p && plain) g.steps.without.push(st(p, plain)); head = h; plain = p; }
    }
  }
  fileAt += W.n;
}
for (const g of Object.values(R)) for (const a of ["with", "without"]) g.steps[a] = { n: g.steps[a].length, p50: q(g.steps[a], 0.5), p95: q(g.steps[a], 0.95), p99: q(g.steps[a], 0.99), p999: q(g.steps[a], 0.999) };
writeFileSync(arg("out", "early.json"), JSON.stringify(R)); console.log(SET, si, "done"); process.exit(0);
