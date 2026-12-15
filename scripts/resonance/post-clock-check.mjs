// post-clock-check.mjs — checks G1, G2 and M2 of
// measurements/resonance-post-200ms-prereg-2026-12-14.md: the resonance
// worker's state posts every 200 ms of audio, counted in samples
// (src/resonance/postClock.js), against the base worker's float sum (every
// 225 ms at 25 ms chunks). Node, the REAL workers, public audio only.
//
//   node --max-old-space-size=4096 scripts/resonance/post-clock-check.mjs --base=<base source tree> \
//        [--out=build/res200/clock-check] [--parts=run,report] [--only=<condition id substring>]
//
// --base: a source tree of the base revision with src/ and public/ (e.g.
//   `git archive <rev> src scripts public tests`, unpacked inside this repo
//   so it resolves node_modules from here). Its resonance worker and the
//   modules that worker imports run from there; the head is this repo.
// Workers (fake `self` / `fetch`, each worker file its own module instance):
//   pitch: the head's src/dsp/pitch-worker.js, no voice detector; its posts
//     are relayed to the resonance worker after the chunk they came with, as
//     the hook relays them ({ type: "pitch-hint", voiced, pitch, contextTime },
//     voice gate off: no model needed).
//   resonance, per tree: the worker as shipped ("normal") and an every-chunk
//     variant, made IN MEMORY by a node:module load hook on a second import of
//     the same file (URL ?everyChunk) — base: the float check
//     `if (!force && sinceLastPostS < POST_EVERY_S) return;` dropped; head:
//     `const due = postClock.add(x.length);` -> always due. No file is edited.
//     Each tree's fetch reads that tree's public/resonance-lab/.
// Inputs (16 kHz PCM16, resampled with src/resonance-lab/sinc-resampler.js):
//   the three lab fixtures (tests/resonance-lab/fixtures/, 5 s each) looped to
//   60 s each; "mix" = the three in turn, four times (60 s); the voices of
//   tests/dsp/data/notch-real/ (vs_f2_262, vs_m1_128, pvqd_cresc; ac114 is the
//   noise clip and is not used) at their own length.
// Conditions (each one pitch run + four resonance runs, cached per condition
// under <out>/cond/<id>.json so a run can be resumed):
//   G1: "mix" at 16 / 44.1 / 48 kHz, capture chunks Math.floor(0.025 * sr) and
//       irregular chunks (5-50 ms, seeded); every condition is exactly 60 s of
//       audio (the last chunk cut to fit).
//   G2: every input at 44.1 and 48 kHz, capture chunks.
// Checks:
//   G1 (head): post k at or after k x interval samples and less than its own
//       chunk later; 300 posts at 16 / 48 kHz; at 44.1 kHz with 1102-sample
//       chunks the first post at chunk 9 and 299 or 300 posts. Base counts
//       and intervals reported.
//   G2: (a) every head post deepStrictEqual the head every-chunk post at its
//       chunk; (b) the same for base; (c) base and head every-chunk posts
//       equal at every chunk. Nothing excluded (diag is off: no perf field).
//       The same checks on the G1-only conditions are reported as extra.
//   M2: from the G2 conditions' post times, the age of the newest post at
//       cue-strip ticks every 250 ms, phases 0 / 62.5 / 125 / 187.5 ms (post
//       time = the end of its chunk; a post exactly at a tick counts as seen,
//       the other convention reported too), mean and max, base vs head, per
//       input and pooled.
// A run whose worker posts any status other than loading / ready (overload,
// error) is marked invalid in its condition file.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import { registerHooks } from "node:module";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const baseArg = arg("base", "");
if (!baseArg) { console.error("--base=<base source tree> is required"); process.exit(2); }
const BASE = path.resolve(baseArg);
const HEAD = repo;
const OUT = path.resolve(repo, arg("out", "build/res200/clock-check"));
const PARTS = new Set(arg("parts", "run,report").split(","));
const ONLY = arg("only", "");
for (const f of ["src/resonance/resonance-worker.js", "public/resonance-lab/vtln_warp.json", "public/resonance-lab/reference.json"]) {
  if (!existsSync(path.join(BASE, f))) { console.error(`base tree: ${f} missing`); process.exit(2); }
}
mkdirSync(path.join(OUT, "cond"), { recursive: true });

const INTERVAL_S = 0.2;
const TICK_MS = 250;
const PHASES_MS = [0, 62.5, 125, 187.5];

// ---------------------------------------------------------------- workers
let sink = null;
globalThis.self = { postMessage: (m) => sink.push(m) };
let assetRoot = HEAD;
globalThis.fetch = async (url) => {
  const name = String(url).split("resonance-lab/").pop();
  const file = path.join(assetRoot, "public", "resonance-lab", name);
  if (!existsSync(file)) return { ok: false, status: 404, json: async () => null };
  const body = readFileSync(file, "utf8");
  return { ok: true, status: 200, json: async () => JSON.parse(body) };
};

// Import a worker file as its own module instance (tag = URL query) and take
// the onmessage it installs. transform(src) -> src rewrites that one module
// in memory (load hook, removed again right after the import).
async function loadWorker(file, tag = "", transform = null) {
  const url = pathToFileURL(file).href + (tag ? `?${tag}` : "");
  let hook = null;
  let applied = false;
  if (transform) {
    hook = registerHooks({
      load(u, context, next) {
        const r = next(u, context);
        if (u !== url) return r;
        applied = true;
        return { ...r, source: transform(Buffer.from(r.source).toString("utf8")) };
      },
    });
  }
  self.onmessage = null;
  try { await import(url); } finally { hook?.deregister(); }
  if (transform && !applied) throw new Error(`load hook did not see ${url}`);
  const on = self.onmessage;
  if (typeof on !== "function") throw new Error(`${file}: no onmessage installed`);
  self.onmessage = null;
  return on;
}
function replaceOnce(src, from, to, what) {
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error(`${what}: expected 1 occurrence of ${JSON.stringify(from)}, found ${n}`);
  return src.replace(from, to);
}
const BASE_CHECK = "if (!force && sinceLastPostS < POST_EVERY_S) return;";
const HEAD_DUE = "const due = postClock.add(x.length);";

const pitchOn = await loadWorker(path.join(HEAD, "src/dsp/pitch-worker.js"));
const WORKERS = {
  base: { root: BASE, on: await loadWorker(path.join(BASE, "src/resonance/resonance-worker.js")) },
  baseEvery: {
    root: BASE,
    on: await loadWorker(path.join(BASE, "src/resonance/resonance-worker.js"), "everyChunk",
      (s) => replaceOnce(s, BASE_CHECK, "/* every chunk (post-clock-check) */", "base worker")),
  },
  head: { root: HEAD, on: await loadWorker(path.join(HEAD, "src/resonance/resonance-worker.js")) },
  headEvery: {
    root: HEAD,
    on: await loadWorker(path.join(HEAD, "src/resonance/resonance-worker.js"), "everyChunk",
      (s) => replaceOnce(s, HEAD_DUE, "const due = (postClock.add(x.length), true); // every chunk (post-clock-check)", "head worker")),
  },
};
const { createSincResampler } = await import(pathToFileURL(path.join(HEAD, "src/resonance-lab/sinc-resampler.js")).href);

// ---------------------------------------------------------------- audio
function readWav16(file) {
  const b = readFileSync(file);
  if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WAVE") throw new Error(`${file}: not RIFF/WAVE`);
  let p = 12, fmt = null;
  while (p + 8 <= b.length) {
    const id = b.toString("ascii", p, p + 4), len = b.readUInt32LE(p + 4), body = p + 8;
    if (id === "fmt ") fmt = { format: b.readUInt16LE(body), ch: b.readUInt16LE(body + 2), sr: b.readUInt32LE(body + 4), bits: b.readUInt16LE(body + 14) };
    if (id === "data") {
      if (!fmt || fmt.format !== 1 || fmt.ch !== 1 || fmt.bits !== 16 || fmt.sr !== 16000) throw new Error(`${file}: need 16 kHz mono PCM16, got ${JSON.stringify(fmt)}`);
      const n = len >> 1, x = new Float32Array(n);
      for (let i = 0; i < n; i++) x[i] = b.readInt16LE(body + 2 * i) / 32768;
      return x;
    }
    p = body + len + (len & 1);
  }
  throw new Error(`${file}: no data chunk`);
}
const concat = (parts) => {
  const y = new Float32Array(parts.reduce((s, a) => s + a.length, 0));
  let o = 0;
  for (const a of parts) { y.set(a, o); o += a.length; }
  return y;
};
// Deterministic 16 kHz -> sr: the lab's sinc resampler, flushed with zeros,
// cut to exactly round(n * sr / 16000) samples.
function toRate(x16, sr) {
  if (sr === 16000) return x16;
  const want = Math.round((x16.length * sr) / 16000);
  const rs = createSincResampler(16000, sr);
  const a = rs(x16), b = rs(new Float32Array(4096));
  const y = concat([a, b]);
  if (y.length < want) throw new Error(`resampler gave ${y.length} < ${want}`);
  return y.slice(0, want);
}

const FIX = ["ls_woman_high", "ls_man_low", "ls_man_hi8_f105"];
const VOICES = ["vs_f2_262", "vs_m1_128", "pvqd_cresc"];
const src16 = {};
for (const f of FIX) src16[f] = readWav16(path.join(HEAD, "tests/resonance-lab/fixtures", `${f}.wav`));
for (const v of VOICES) src16[v] = readWav16(path.join(HEAD, "tests/dsp/data/notch-real", `${v}.wav`));
const SIXTY = 60 * 16000;
const loop60 = (x) => { const parts = []; let n = 0; while (n < SIXTY) { parts.push(x); n += x.length; } return concat(parts).slice(0, SIXTY); };
const INPUTS = {
  ...Object.fromEntries(FIX.map((f) => [`${f}_x60`, () => loop60(src16[f])])),
  mix: () => loop60(concat(FIX.map((f) => src16[f]))),
  ...Object.fromEntries(VOICES.map((v) => [v, () => src16[v]])),
};

function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Chunk lengths covering exactly `total` samples (the last one cut to fit).
function chunkSizes(total, sr, kind) {
  const sizes = [];
  let n = 0;
  if (kind === "capture") {
    const c = Math.floor(0.025 * sr);
    while (n < total) { const k = Math.min(c, total - n); sizes.push(k); n += k; }
  } else {
    const rnd = mulberry32(20261214 + sr);
    const lo = Math.round(0.005 * sr), hi = Math.round(0.05 * sr);
    while (n < total) { const k = Math.min(lo + Math.floor(rnd() * (hi - lo + 1)), total - n); sizes.push(k); n += k; }
  }
  return sizes;
}

// ---------------------------------------------------------------- conditions
const CONDS = [];
for (const sr of [16000, 44100, 48000]) for (const chunking of ["capture", "irregular"]) {
  CONDS.push({ id: `mix_${sr}_${chunking}`, input: "mix", sr, chunking, g1: true, g2: false });
}
for (const sr of [44100, 48000]) for (const input of Object.keys(INPUTS)) {
  const id = `${input}_${sr}_capture`;
  const prev = CONDS.find((c) => c.id === id);
  if (prev) prev.g2 = true;
  else CONDS.push({ id, input, sr, chunking: "capture", g1: false, g2: true });
}

function runPitch(sr, chunks) {
  sink = [];
  pitchOn({ data: { type: "init", inputSampleRate: sr } });
  if (sink.at(-1)?.status !== "ready") throw new Error(`pitch worker init: ${JSON.stringify(sink.at(-1))}`);
  const port = {};
  pitchOn({ data: { type: "audioPort", port } });
  const hints = [], statuses = [];
  let voiced = 0, posts = 0;
  for (const ch of chunks) {
    sink = [];
    port.onmessage({ data: { buffer: ch.x.slice().buffer, contextTime: ch.end / sr } });
    const h = [];
    for (const m of sink) {
      if (m.type === "pitch") {
        posts++;
        if (m.voiced) voiced++;
        h.push({ type: "pitch-hint", voiced: m.voiced, pitch: m.pitch, contextTime: m.contextTime ?? null });
      } else statuses.push(m);
    }
    hints.push(h);
  }
  return { hints, statuses, posts, voiced };
}

async function runResonance(w, sr, chunks, hints) {
  assetRoot = w.root;
  sink = [];
  await w.on({ data: { type: "init", sampleRate: sr, assetBase: "/" } });
  const initStatus = sink.map((m) => m.status);
  if (sink.at(-1)?.status !== "ready") throw new Error(`resonance init: ${JSON.stringify(sink)}`);
  const port = {};
  w.on({ data: { type: "audioPort", port } });
  const states = [], statuses = [];
  for (let c = 0; c < chunks.length; c++) {
    sink = [];
    port.onmessage({ data: { buffer: chunks[c].x.slice().buffer, contextTime: chunks[c].end / sr } });
    for (const h of hints[c]) w.on({ data: h });
    for (const m of sink) {
      if (m.type === "state") states.push({ c, end: chunks[c].end, m });
      else statuses.push(m);
    }
  }
  return { states, statuses, initStatus };
}

function diffFields(a, b) {
  const keys = new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})]);
  return [...keys].filter((k) => !isDeepStrictEqual(a?.[k], b?.[k])).map((k) => ({ k, a: a?.[k], b: b?.[k] }));
}
// Posts of a normal run vs the every-chunk run of the same tree at their chunk.
function compareAtChunks(normal, every) {
  let bad = 0, first = null;
  for (const p of normal.states) {
    const e = every.states[p.c];
    if (!e || e.c !== p.c || !isDeepStrictEqual(p.m, e.m)) {
      bad++;
      if (!first) first = { chunk: p.c, fields: diffFields(p.m, e?.m) };
    }
  }
  return { compared: normal.states.length, mismatches: bad, first };
}
// Sensitivity of (a) / (b): the same posts against the every-chunk post one
// chunk earlier (should mostly differ; reported, not a check).
function shiftedMismatches(normal, every) {
  let n = 0, bad = 0;
  for (const p of normal.states) {
    const e = every.states[p.c - 1];
    if (!e) continue;
    n++;
    if (!isDeepStrictEqual(p.m, e.m)) bad++;
  }
  return { compared: n, mismatches: bad };
}
function compareEvery(a, b) {
  let bad = 0, first = null;
  const n = Math.max(a.states.length, b.states.length);
  for (let i = 0; i < n; i++) {
    if (!isDeepStrictEqual(a.states[i]?.m, b.states[i]?.m)) {
      bad++;
      if (!first) first = { chunk: i, fields: diffFields(a.states[i]?.m, b.states[i]?.m) };
    }
  }
  return { compared: Math.min(a.states.length, b.states.length), lengths: [a.states.length, b.states.length], mismatches: bad, first };
}
function stateStats(run) {
  const ms = run.states.map((s) => s.m);
  return {
    posts: ms.length,
    withU: ms.filter((m) => m.u != null).length,
    withStartU: ms.filter((m) => m.startU != null).length,
    narrowbandOn: ms.filter((m) => m.narrowband?.on).length,
    verdicts: [...new Set(ms.map((m) => m.verdict))],
  };
}

async function runCondition(cond) {
  const file = path.join(OUT, "cond", `${cond.id}.json`);
  if (existsSync(file)) { console.log(`skip ${cond.id} (done)`); return; }
  const t0 = performance.now();
  const x = toRate(INPUTS[cond.input](), cond.sr);
  const sizes = chunkSizes(x.length, cond.sr, cond.chunking);
  const chunks = [];
  let n = 0;
  for (const k of sizes) { chunks.push({ x: x.subarray(n, n + k), end: n + k, len: k }); n += k; }
  const pitch = runPitch(cond.sr, chunks);
  const runs = {};
  for (const key of ["base", "baseEvery", "head", "headEvery"]) runs[key] = await runResonance(WORKERS[key], cond.sr, chunks, pitch.hints);
  const everyOk = (r) => r.states.length === chunks.length && r.states.every((s, i) => s.c === i);
  const invalid = Object.entries(runs).filter(([, r]) => r.statuses.length > 0).map(([k, r]) => ({ run: k, statuses: r.statuses }));
  const rec = {
    id: cond.id, input: cond.input, sr: cond.sr, chunking: cond.chunking, g1: cond.g1, g2: cond.g2,
    totalSamples: x.length, chunks: chunks.length,
    chunkMin: Math.min(...sizes), chunkMax: Math.max(...sizes), lastChunk: sizes.at(-1),
    pitch: { posts: pitch.posts, voiced: pitch.voiced, statuses: pitch.statuses },
    invalid,
    posts: {
      // [chunk index, sample index at the chunk's end, at its start]
      base: runs.base.states.map((s) => [s.c, s.end, s.end - chunks[s.c].len]),
      head: runs.head.states.map((s) => [s.c, s.end, s.end - chunks[s.c].len]),
    },
    stats: Object.fromEntries(Object.entries(runs).map(([k, r]) => [k, stateStats(r)])),
    g2: {
      everyChunkComplete: { base: everyOk(runs.baseEvery), head: everyOk(runs.headEvery) },
      a: compareAtChunks(runs.head, runs.headEvery),
      b: compareAtChunks(runs.base, runs.baseEvery),
      c: compareEvery(runs.baseEvery, runs.headEvery),
      shifted: { head: shiftedMismatches(runs.head, runs.headEvery), base: shiftedMismatches(runs.base, runs.baseEvery) },
    },
    seconds: +((performance.now() - t0) / 1000).toFixed(1),
  };
  writeFileSync(file, JSON.stringify(rec));
  const g = rec.g2;
  console.log(`${cond.id}: ${chunks.length} chunks, posts base ${rec.posts.base.length} / head ${rec.posts.head.length}, ` +
    `G2 a ${g.a.mismatches}/${g.a.compared} b ${g.b.mismatches}/${g.b.compared} c ${g.c.mismatches}/${g.c.compared}, ` +
    `head u ${rec.stats.head.withU}, invalid ${invalid.length}, ${rec.seconds} s`);
}

if (PARTS.has("run")) {
  for (const cond of CONDS) {
    if (ONLY && !cond.id.includes(ONLY)) continue;
    await runCondition(cond);
  }
}

// ---------------------------------------------------------------- report
function intervalsMs(posts, sr) {
  const ends = posts.map((p) => p[1]);
  const d = ends.slice(1).map((e, i) => ((e - ends[i]) / sr) * 1000);
  if (!d.length) return null;
  return { mean: d.reduce((a, b) => a + b, 0) / d.length, min: Math.min(...d), max: Math.max(...d) };
}
function g1Check(rec) {
  const iv = Math.round(INTERVAL_S * rec.sr);
  const head = rec.posts.head;
  let early = 0, late = 0, worstLate = 0;
  head.forEach(([, end, start], k) => {
    const mark = (k + 1) * iv;
    if (end < mark) early++;
    if (!(start < mark)) late++; // the mark must fall inside the posting chunk: end - mark < chunk length
    worstLate = Math.max(worstLate, end - mark);
  });
  const count = head.length;
  const firstChunk = head.length ? head[0][0] + 1 : null; // 1-based
  let countBar, countPass;
  if (rec.sr === 44100 && rec.chunking === "capture") {
    countBar = "first post at chunk 9, 299 or 300 posts";
    countPass = firstChunk === 9 && (count === 299 || count === 300);
  } else if (rec.sr === 16000 || rec.sr === 48000) {
    countBar = "300 posts";
    countPass = count === 300;
  } else {
    countBar = "none pre-registered (44.1 kHz, chunks not dividing the interval)";
    countPass = null;
  }
  const gridPass = early === 0 && late === 0;
  return {
    id: rec.id, sr: rec.sr, chunking: rec.chunking, chunkRange: [rec.chunkMin, rec.chunkMax], lastChunk: rec.lastChunk,
    head: { count, firstChunk, early, late, worstLateSamples: worstLate, worstLateMs: (worstLate / rec.sr) * 1000, intervals: intervalsMs(head, rec.sr) },
    base: { count: rec.posts.base.length, firstChunk: rec.posts.base.length ? rec.posts.base[0][0] + 1 : null, intervals: intervalsMs(rec.posts.base, rec.sr) },
    gridPass, countBar, countPass,
    pass: gridPass && countPass !== false && rec.invalid.length === 0,
  };
}
// Age of the newest post at each tick, in ms. Ticks at (62.5 j + 250 k) ms
// = (j + 4 k) * sr / 16 samples: compared in quarter samples (sr / 4 is an
// integer at 16 / 44.1 / 48 kHz), so ties are exact. From the first tick at
// which both arms have posted to the end of the audio.
function m2Ages(rec, phaseIdx, inclusive) {
  const sr4 = rec.sr / 4;
  if (!Number.isInteger(sr4)) throw new Error("sr / 4 not an integer");
  const q = (arm) => rec.posts[arm].map((p) => 4 * p[1]);
  const arms = { base: q("base"), head: q("head") };
  const start = Math.max(arms.base[0], arms.head[0]);
  const endQ = 4 * rec.totalSamples;
  const out = { base: [], head: [] };
  for (let k = 0; ; k++) {
    const t = (phaseIdx + 4 * k) * sr4;
    if (t > endQ) break;
    if (t < start) continue;
    for (const arm of ["base", "head"]) {
      const a = arms[arm];
      // newest post <= t (inclusive) or < t (exclusive): binary search
      let lo = 0, hi = a.length - 1, idx = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (inclusive ? a[mid] <= t : a[mid] < t) { idx = mid; lo = mid + 1; } else hi = mid - 1;
      }
      out[arm].push(idx < 0 ? NaN : ((t - a[idx]) / 4 / rec.sr) * 1000);
    }
  }
  return out;
}
const summ = (xs) => ({ n: xs.length, mean: xs.reduce((a, b) => a + b, 0) / xs.length, max: Math.max(...xs) });
const f1 = (v) => (v == null ? "—" : Number(v).toFixed(1));
const f3 = (v) => (v == null ? "—" : Number(v).toFixed(3));

if (PARTS.has("report")) {
  const recs = readdirSync(path.join(OUT, "cond")).filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(path.join(OUT, "cond", f), "utf8")));
  const byId = new Map(recs.map((r) => [r.id, r]));
  const missing = CONDS.filter((c) => !byId.has(c.id)).map((c) => c.id);
  const lines = [];
  const say = (s = "") => { lines.push(s); console.log(s); };
  if (missing.length) say(`MISSING conditions (run --parts=run first): ${missing.join(", ")}`);
  const invalid = recs.filter((r) => r.invalid.length || r.pitch.statuses.length);
  say(`conditions: ${recs.length} of ${CONDS.length}; runs with an overload / error status: ${invalid.length}${invalid.length ? " — " + invalid.map((r) => r.id).join(", ") : ""}`);

  say("\nG1 schedule (head checked; base reported)");
  const g1 = CONDS.filter((c) => c.g1 && byId.has(c.id)).map((c) => g1Check(byId.get(c.id)));
  for (const r of g1) {
    say(`  ${r.pass ? "PASS" : "FAIL"} ${r.id}: chunks ${r.chunkRange[0]}-${r.chunkRange[1]} (last ${r.lastChunk}); ` +
      `head ${r.head.count} posts, first at chunk ${r.head.firstChunk}, early ${r.head.early}, a chunk or more late ${r.head.late}, ` +
      `worst ${r.head.worstLateSamples} samples (${f3(r.head.worstLateMs)} ms) after its mark, interval mean ${f3(r.head.intervals.mean)} ` +
      `[${f3(r.head.intervals.min)}, ${f3(r.head.intervals.max)}] ms; count bar: ${r.countBar}${r.countPass == null ? " (reported)" : r.countPass ? " ok" : " MISSED"} | ` +
      `base ${r.base.count} posts, first at chunk ${r.base.firstChunk}, interval mean ${f3(r.base.intervals.mean)} [${f3(r.base.intervals.min)}, ${f3(r.base.intervals.max)}] ms`);
  }
  const g1Pass = g1.length === 6 && g1.every((r) => r.pass);
  say(`  G1 ${g1Pass ? "PASS" : "FAIL"} (${g1.filter((r) => r.pass).length} / ${g1.length} conditions)`);

  const g2Line = (r) => {
    const g = r.g2;
    return `${r.id}: every-chunk complete base ${g.everyChunkComplete.base} head ${g.everyChunkComplete.head}; ` +
      `(a) ${g.a.mismatches} mismatches / ${g.a.compared} head posts; (b) ${g.b.mismatches} / ${g.b.compared} base posts; ` +
      `(c) ${g.c.mismatches} / ${g.c.compared} chunks (lengths ${g.c.lengths.join(" / ")}); head posts with a position ${r.stats.head.withU}, ` +
      `with startU ${r.stats.head.withStartU}, narrowband on ${r.stats.head.narrowbandOn}, verdicts ${r.stats.headEvery.verdicts.join("/")}; ` +
      `sensitivity: vs the snapshot one chunk earlier ${g.shifted.head.mismatches} / ${g.shifted.head.compared} head, ${g.shifted.base.mismatches} / ${g.shifted.base.compared} base differ` +
      `${g.a.first ? `; (a) first ${JSON.stringify(g.a.first)}` : ""}${g.b.first ? `; (b) first ${JSON.stringify(g.b.first)}` : ""}${g.c.first ? `; (c) first ${JSON.stringify(g.c.first)}` : ""}`;
  };
  const g2ok = (r) => r.g2.everyChunkComplete.base && r.g2.everyChunkComplete.head && r.g2.a.mismatches === 0 && r.g2.b.mismatches === 0 && r.g2.c.mismatches === 0 && r.g2.c.lengths[0] === r.g2.c.lengths[1] && !r.invalid.length;
  say("\nG2 contents (pre-registered inputs, 44.1 / 48 kHz, capture chunks)");
  const g2 = CONDS.filter((c) => c.g2 && byId.has(c.id)).map((c) => byId.get(c.id));
  for (const r of g2) say(`  ${g2ok(r) ? "PASS" : "FAIL"} ${g2Line(r)}`);
  const tot = (rs, k, f) => rs.reduce((s, r) => s + r.g2[k][f], 0);
  const g2Pass = g2.length === CONDS.filter((c) => c.g2).length && g2.every(g2ok);
  say(`  G2 ${g2Pass ? "PASS" : "FAIL"}: (a) ${tot(g2, "a", "mismatches")} / ${tot(g2, "a", "compared")}, (b) ${tot(g2, "b", "mismatches")} / ${tot(g2, "b", "compared")}, (c) ${tot(g2, "c", "mismatches")} / ${tot(g2, "c", "compared")} over ${g2.length} conditions`);
  const extra = CONDS.filter((c) => !c.g2 && byId.has(c.id)).map((c) => byId.get(c.id));
  say("  extra, not pre-registered — the same checks on the G1-only conditions (16 kHz, irregular chunks):");
  for (const r of extra) say(`    ${g2ok(r) ? "pass" : "FAIL"} ${g2Line(r)}`);

  say("\nM2 age of the newest post at 250 ms ticks (phases 0 / 62.5 / 125 / 187.5 ms), ms");
  const m2 = {};
  for (const inclusive of [true, false]) {
    const label = inclusive ? "post at the tick counts as seen" : "post at the tick not yet seen";
    say(`  [${label}]`);
    const pool = { base: [], head: [] };
    const poolRate = { 44100: { base: [], head: [] }, 48000: { base: [], head: [] } };
    const rows = [];
    for (const r of g2) {
      const per = { base: [], head: [] };
      const perPhase = [];
      PHASES_MS.forEach((_, j) => {
        const a = m2Ages(r, j, inclusive);
        perPhase.push({ base: summ(a.base), head: summ(a.head) });
        for (const arm of ["base", "head"]) { per[arm].push(...a[arm]); pool[arm].push(...a[arm]); poolRate[r.sr][arm].push(...a[arm]); }
      });
      const b = summ(per.base), h = summ(per.head);
      rows.push({ id: r.id, base: b, head: h, perPhase });
      say(`    ${r.id}: ticks ${h.n}; base mean ${f1(b.mean)} max ${f1(b.max)} | head mean ${f1(h.mean)} max ${f1(h.max)} | per phase head mean ${perPhase.map((p) => f1(p.head.mean)).join(" / ")}, base ${perPhase.map((p) => f1(p.base.mean)).join(" / ")}`);
    }
    for (const sr of [44100, 48000]) {
      const b = summ(poolRate[sr].base), h = summ(poolRate[sr].head);
      say(`    pooled ${sr} Hz: ticks ${h.n}; base mean ${f1(b.mean)} max ${f1(b.max)} | head mean ${f1(h.mean)} max ${f1(h.max)}`);
    }
    const b = summ(pool.base), h = summ(pool.head);
    say(`    pooled all: ticks ${h.n}; base mean ${f1(b.mean)} max ${f1(b.max)} | head mean ${f1(h.mean)} max ${f1(h.max)}`);
    m2[inclusive ? "inclusive" : "exclusive"] = { rows, pooled: { base: b, head: h }, byRate: Object.fromEntries(Object.entries(poolRate).map(([sr, p]) => [sr, { base: summ(p.base), head: summ(p.head) }])) };
  }
  writeFileSync(path.join(OUT, "summary.json"), JSON.stringify({ g1, g1Pass, g2: g2.map((r) => ({ id: r.id, ok: g2ok(r), g2: r.g2, stats: r.stats })), g2Pass, extra: extra.map((r) => ({ id: r.id, ok: g2ok(r), g2: r.g2 })), m2, missing }, null, 1));
  writeFileSync(path.join(OUT, "report.txt"), lines.join("\n") + "\n");
  if (!g1Pass || !g2Pass || missing.length) process.exitCode = 1;
}
