// engine-startup-check.mjs — the resonance lab engine (createLabEngine) of two
// source trees on identical inputs: G1 (bit-identity) and M1 / M2 (memory,
// construction time) of measurements/resonance-engine-startup-prereg-2026-12-14.md.
//
//   node --expose-gc scripts/resonance/engine-startup-check.mjs --base=<tree> [--head=<tree>]
//        --part=g1|m1|m2 [--out=<dir>] [--rates=16000,44100,48000] [--inputs=<name,...>] [--control]
//
// As run for the 2026-12-14 note (base = `git archive 414a1e9 src scripts
// public tests` extracted to build/base-src; one part per process):
//   node --max-old-space-size=4096 scripts/resonance/engine-startup-check.mjs --base=build/base-src --part=g1
//   node --max-old-space-size=4096 scripts/resonance/engine-startup-check.mjs --base=build/base-src --part=g1 \
//        --rates=16000,48000 --inputs=ls_woman_high,vs_m1_128 --control
//   node --expose-gc scripts/resonance/engine-startup-check.mjs --base=build/base-src --part=m1
//   node --expose-gc scripts/resonance/engine-startup-check.mjs --base=build/base-src --part=m2
//
// <tree> = a source tree root holding src/, public/resonance-lab/ and
// scripts/resonance-lab/ (the base: `git archive <rev> src scripts public
// tests` of the unchanged revision; the head defaults to this checkout).
// Models: public/resonance-lab/vtln_warp.json + reference.json of the head
// (the script checks the base's copies are byte-identical); models: { vtln }.
//
// g1  Base and head engines run in lockstep, one input step at a time; after
//     every step (each pushChunk, each pushPitchFrame, finish()) the step's
//     return value (===), every onStamped call's arguments, every onGridFrame
//     call's (j, f0) plus, on voiced frames, the 512 16 kHz ring samples the
//     resonance worker's narrowband detector reads there ([c - 512, c),
//     c = round((0.005 + 0.01 j) * 16000), via ring16.at) and snapshot() are
//     compared with assert.deepStrictEqual (SameValue on numbers, bytes on
//     typed arrays); gridTrack() once more at the end.
//     Modes:
//       internal  pitchSource "internal" (the lab's pitch replica)
//       frames    pitchSource "frames": the REAL pitch worker of the head
//                 (src/dsp/pitch-worker.js, fake `self`, no voice detector)
//                 fed the same chunks; its posted { voiced, pitch, contextTime }
//                 relayed through pushPitchFrame(contextTime, voiced ? pitch : 0)
//                 as src/resonance/resonance-worker.js does, relay delay 0
//                 (and 20 chunks for the default vtln options)
//       ext       externalF0 = the head's internal-mode 10 ms grid track
//                 (createLabEngine({ models: {} }) + finish(), gridTrack())
//       ext-x16   tests/resonance-lab/parity-test.js's usage (lab fixtures,
//                 48 kHz only): the prototypes' f0 track (expected.json),
//                 the 16 kHz audio injected as x16, nativeFloat64
//     vtln options: defaults {}; { prune: false }; { prune: false,
//     realFft: false, noDither: false } (the exact port); { coarse: true }.
//     Inputs: the three lab fixtures (tests/resonance-lab/fixtures/) and the
//     four committed notch-real clips (tests/dsp/data/notch-real/: three
//     voices and an air conditioner), 16 kHz as stored, 48 kHz by the lab's
//     band-limited x3 upsample, 44.1 kHz linear-resampled from the 48 kHz
//     signal (as tests/resonance/vtln-production-parity-test.js); 25 ms
//     chunks (400 / 1200 / alternating 1102-1103 samples), contextTime = the
//     chunk's end. Every pushChunk gets its own copy of the chunk, as every
//     capture message has its own buffer in the app: at a 16 kHz capture rate
//     the internal pitch replica notches the caller's array in place
//     (createStreamingResampler passes it through, noise-notch.js filters in
//     place), so a shared chunk would differ for the second engine.
//     One JSON line per case in <out>/g1.jsonl; cases already
//     there are skipped (resumable: re-run until it prints the summary).
// m1  (a) process.memoryUsage().arrayBuffers with 20 live engines after
//     global.gc(), base vs head alternating, 5 rounds, frames and internal
//     modes (48 kHz); then (b) the typed-array bytes requested during one
//     createLabEngine() call, counted by Proxy-wrapping the global typed-array
//     constructors (views on an existing ArrayBuffer not counted), per mode
//     (frames / internal / ext) and rate, with a per-constructor breakdown.
// m2  construction time: 3 warm-up + 11 timed batches of 10 constructions,
//     base / head order alternating per batch, gc() before each batch, ms per
//     engine; medians, frames and internal modes (48 kHz). Indicative only.
// --control (g1): sensitivity check — the head runs with prune flipped where the
//     base runs its vtln options, so every case with voiced bins must FAIL
//     (written to g1-control.jsonl instead).
// Results -> <out>/{g1.jsonl, g1-summary.json, m1.json, m2.json}
// (default <out> = build/resonance-engine-startup/, gitignored).

import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const HEAD = path.resolve(arg("head", path.resolve(here, "../..")));
const BASE = path.resolve(arg("base", ""));
const PART = arg("part", "g1");
const OUT = path.resolve(arg("out", path.join(HEAD, "build/resonance-engine-startup")));
const RATES = arg("rates", "16000,44100,48000").split(",").map(Number);
const ONLY_INPUTS = arg("inputs", "") ? new Set(arg("inputs", "").split(",")) : null;
const CONTROL = process.argv.includes("--control");
if (!arg("base", "")) throw new Error("--base=<tree> is required");
mkdirSync(OUT, { recursive: true });
const imp = (root, p) => import(pathToFileURL(path.join(root, p)).href);

// ---- models (head copies; the base's must be byte-identical) ----
const ASSETS = path.join(HEAD, "public/resonance-lab");
for (const f of ["vtln_warp.json", "reference.json"]) {
  const a = readFileSync(path.join(ASSETS, f)), b = readFileSync(path.join(BASE, "public/resonance-lab", f));
  if (!a.equals(b)) throw new Error(`${f} differs between base and head`);
}
const vtlnModel = JSON.parse(readFileSync(path.join(ASSETS, "vtln_warp.json"), "utf8"));
const reference = JSON.parse(readFileSync(path.join(ASSETS, "reference.json"), "utf8"));

const make = {
  base: (await imp(BASE, "src/resonance-lab/lab-engine.js")).createLabEngine,
  head: (await imp(HEAD, "src/resonance-lab/lab-engine.js")).createLabEngine,
};

// ------------------------------------------------------------------ audio
function readWav16(p) {
  const b = readFileSync(p);
  let off = 12, data = null, sr = 0;
  while (off < b.length) {
    const id = b.toString("ascii", off, off + 4);
    const len = b.readUInt32LE(off + 4);
    if (id === "fmt ") sr = b.readUInt32LE(off + 12);
    if (id === "data") { data = b.subarray(off + 8, off + 8 + len); break; }
    off += 8 + len + (len & 1);
  }
  if (sr !== 16000) throw new Error(`${p}: ${sr} Hz, expected 16 kHz`);
  const x = new Float32Array(data.length / 2);
  for (let i = 0; i < x.length; i++) x[i] = data.readInt16LE(2 * i) / 32768;
  return x;
}
function linearResample(x, from, to) {
  const n = Math.floor((x.length - 1) * to / from) + 1;
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = i * from / to;
    const k = Math.floor(p);
    const f = p - k;
    y[i] = k + 1 < x.length ? x[k] + f * (x[k + 1] - x[k]) : x[k];
  }
  return y;
}
function chunksOf(y, sr) {
  const out = [];
  let s = 0, i = 0;
  while (s < y.length) {
    const len = sr === 16000 ? 400 : sr === 48000 ? 1200 : (i % 2 ? 1103 : 1102);
    const e = Math.min(y.length, s + len);
    out.push({ x: y.slice(s, e), contextTime: e / sr });
    s = e; i++;
  }
  return out;
}

const FIXDIR = path.join(HEAD, "tests/resonance-lab/fixtures");
const NOTCHDIR = path.join(HEAD, "tests/dsp/data/notch-real");
const INPUTS = [
  ...["ls_woman_high", "ls_man_low", "ls_man_hi8_f105"].map((n) => ({ name: n, wav: path.join(FIXDIR, `${n}.wav`), fixture: true })),
  ...["vs_f2_262", "vs_m1_128", "pvqd_cresc", "ac114"].map((n) => ({ name: n, wav: path.join(NOTCHDIR, `${n}.wav`), fixture: false })),
];
const VTLN_OPTS = {
  defaults: {},
  noprune: { prune: false },
  exact: { prune: false, realFft: false, noDither: false },
  coarse: { coarse: true },
};

// ------------------------------------------------------------------- g1
async function partG1() {
  const { upsample } = await imp(HEAD, "scripts/resonance-lab/candidates/formant-vtl/extract_app.mjs");
  let sink = [];
  globalThis.self = { postMessage: (m) => sink.push(m) };
  await imp(HEAD, "src/dsp/pitch-worker.js");
  const pitchOn = self.onmessage;
  function pitchPosts(chunks, sr) {
    pitchOn({ data: { type: "init", inputSampleRate: sr } });
    const port = {};
    pitchOn({ data: { type: "audioPort", port } });
    const per = [];
    for (const c of chunks) {
      sink = [];
      port.onmessage({ data: { buffer: c.x.slice().buffer, contextTime: c.contextTime } });
      per.push(sink.filter((m) => m.type === "pitch").map((m) => ({ voiced: m.voiced, pitch: m.pitch, contextTime: m.contextTime })));
    }
    sink = [];
    return per;
  }

  const file = path.join(OUT, CONTROL ? "g1-control.jsonl" : "g1.jsonl");
  const done = new Map();
  if (existsSync(file)) for (const l of readFileSync(file, "utf8").split("\n")) if (l.trim()) { const r = JSON.parse(l); done.set(r.key, r); }

  // the cases, grouped per (input, rate) so the audio, posts and grid track are made once
  const groups = [];
  for (const inp of INPUTS.filter((i) => !ONLY_INPUTS || ONLY_INPUTS.has(i.name))) for (const sr of RATES) {
    const cases = [];
    for (const [optName, vo] of Object.entries(VTLN_OPTS)) {
      cases.push({ mode: "internal", optName, vo });
      cases.push({ mode: "frames", optName, vo, delay: 0 });
      if (optName === "defaults") cases.push({ mode: "frames", optName, vo, delay: 20 });
      cases.push({ mode: "ext", optName, vo });
      if (inp.fixture && sr === 48000) cases.push({ mode: "ext-x16", optName, vo });
    }
    for (const c of cases) c.key = `${inp.name}@${sr}|${c.mode}${c.delay ? `-d${c.delay}` : ""}|${c.optName}`;
    groups.push({ inp, sr, cases });
  }
  const total = groups.reduce((a, g) => a + g.cases.length, 0);
  console.log(`g1: ${total} cases, ${done.size} already in ${file}`);

  for (const { inp, sr, cases } of groups) {
    const todo = cases.filter((c) => !done.has(c.key));
    if (!todo.length) continue;
    const x16 = readWav16(inp.wav);
    const y48f64 = upsample(x16); // Float64Array, as parity-test.js passes it
    const y48 = Float32Array.from(y48f64);
    const y = sr === 16000 ? x16 : sr === 48000 ? y48 : linearResample(y48, 48000, 44100);
    const chunks = chunksOf(y, sr);
    const posts = todo.some((c) => c.mode === "frames") ? pitchPosts(chunks, sr) : null;
    let grid = null;
    if (todo.some((c) => c.mode === "ext")) {
      const e = make.head({ sampleRate: sr, models: {}, reference });
      for (const c of chunks) e.pushChunk(c.x.slice());
      e.finish();
      grid = e.gridTrack();
    }
    for (const c of todo) {
      const t0 = Date.now();
      const r = runCase({ inp, sr, chunks, posts, grid, x16, y48f64, ...c });
      r.key = c.key; r.input = inp.name; r.sr = sr; r.mode = c.mode; r.delay = c.delay ?? null; r.vtln = c.optName;
      r.audioS = +(y.length / sr).toFixed(3);
      r.wallS = +((Date.now() - t0) / 1000).toFixed(1);
      appendFileSync(file, JSON.stringify(r) + "\n");
      done.set(c.key, r);
      console.log(`  ${r.ok ? "PASS" : "FAIL"} ${c.key}  steps ${r.steps}, stamped ${r.stamped} (non-null ${r.stampedNonNull}), grid ${r.grid} (voiced ${r.gridVoiced}), ring reads ${r.ringSamples}, snapshots ${r.snapshots}${r.mismatch ? `  MISMATCH ${r.mismatch}` : ""}  [${r.wallS} s]`);
    }
  }
  if (done.size < total) { console.log(`g1: ${done.size} / ${total} done — re-run to continue`); return; }

  // summary
  const rows = [...done.values()];
  const sum = (k, f = () => true) => rows.filter(f).reduce((a, r) => a + r[k], 0);
  const by = {};
  for (const r of rows) {
    const k = `${r.mode}${r.delay ? `-d${r.delay}` : ""} / ${r.vtln}`;
    by[k] ??= { cases: 0, pass: 0, steps: 0, stamped: 0, stampedNonNull: 0, grid: 0, gridVoiced: 0, ringSamples: 0, snapshots: 0 };
    const b = by[k];
    b.cases++; if (r.ok) b.pass++;
    for (const f of ["steps", "stamped", "stampedNonNull", "grid", "gridVoiced", "ringSamples", "snapshots"]) b[f] += r[f];
  }
  const summary = {
    cases: rows.length, pass: rows.filter((r) => r.ok).length,
    steps: sum("steps"), stamped: sum("stamped"), stampedNonNull: sum("stampedNonNull"), grid: sum("grid"),
    gridVoiced: sum("gridVoiced"), ringSamples: sum("ringSamples"), snapshots: sum("snapshots"),
    framesDroppedMax: Math.max(...rows.map((r) => r.framesDropped ?? 0)),
    gridForcedUnvoicedMax: Math.max(...rows.map((r) => r.gridForcedUnvoiced ?? 0)),
    failed: rows.filter((r) => !r.ok).map((r) => `${r.key}: ${r.mismatch}`),
    by,
  };
  writeFileSync(path.join(OUT, CONTROL ? "g1-control-summary.json" : "g1-summary.json"), JSON.stringify(summary, null, 1));
  console.log("\nmode / vtln options                 cases  pass   steps  stamped (non-null)   grid (voiced)   ring samples  snapshots");
  for (const [k, b] of Object.entries(by)) {
    console.log(`${k.padEnd(36)} ${String(b.cases).padStart(5)} ${String(b.pass).padStart(5)} ${String(b.steps).padStart(7)} ${String(b.stamped).padStart(8)} (${String(b.stampedNonNull).padStart(6)}) ${String(b.grid).padStart(8)} (${String(b.gridVoiced).padStart(6)}) ${String(b.ringSamples).padStart(13)} ${String(b.snapshots).padStart(10)}`);
  }
  console.log(`\n${CONTROL ? "CONTROL (head prune flipped; expected to fail)" : "G1"}: ${summary.pass} / ${summary.cases} cases bit-identical — ${summary.pass === summary.cases ? "PASS" : "FAIL"}`);
  console.log(`   ${summary.steps} steps, ${summary.stamped} stamped bins (${summary.stampedNonNull} non-null), ${summary.grid} grid frames (${summary.gridVoiced} voiced), ${summary.ringSamples} ring samples, ${summary.snapshots} snapshots compared`);
  console.log(`   max framesDropped ${summary.framesDroppedMax}, max gridForcedUnvoiced ${summary.gridForcedUnvoicedMax}`);
  for (const f of summary.failed) console.log(`   FAIL ${f}`);
}

function runCase({ sr, chunks, posts, grid, x16, y48f64, mode, vo, delay = 0, inp }) {
  const ev = { base: [], head: [] };
  const opts = (who) => {
    const o = {
      sampleRate: sr, models: { vtln: vtlnModel }, reference, vtln: CONTROL && who === "head" ? { ...vo, prune: !(vo.prune ?? true) } : vo,
      onStamped: (name, te, st, v) => ev[who].push(["s", name, te, st, v]),
      onGridFrame: (j, f0, ring16) => {
        let r = null;
        if (f0 > 0) {
          const c = Math.round((0.005 + 0.01 * j) * 16000);
          r = new Float64Array(512);
          for (let i = 0; i < 512; i++) r[i] = ring16.at(c - 512 + i);
        }
        ev[who].push(["g", j, f0, r]);
      },
    };
    if (mode === "frames") o.pitchSource = "frames";
    if (mode === "ext") o.externalF0 = grid;
    if (mode === "ext-x16") {
      o.sampleRate = 48000;
      o.externalF0 = Float32Array.from(JSON.parse(readFileSync(path.join(FIXDIR, `${inp.name}.expected.json`), "utf8")).f0);
      o.nativeFloat64 = true;
    }
    return o;
  };
  const eng = { base: make.base(opts("base")), head: make.head(opts("head")) };
  const r = { ok: true, steps: 0, stamped: 0, stampedNonNull: 0, grid: 0, gridVoiced: 0, ringSamples: 0, snapshots: 0, mismatch: null };
  function step(label, fn) {
    const rb = fn(eng.base), rh = fn(eng.head);
    r.steps++;
    try {
      assert.ok(rb === rh, "return value");
      assert.deepStrictEqual(ev.base, ev.head, "events");
      for (const e of ev.head) {
        if (e[0] === "s") { r.stamped++; if (e[4] !== null) r.stampedNonNull++; }
        else { r.grid++; if (e[3]) { r.gridVoiced++; r.ringSamples += e[3].length; } }
      }
      assert.deepStrictEqual(eng.base.snapshot(), eng.head.snapshot(), "snapshot");
      r.snapshots++;
    } catch (err) {
      r.ok = false;
      r.mismatch = `${label} (step ${r.steps}): ${String(err.message).split("\n")[0]}`;
      return false;
    }
    ev.base.length = 0; ev.head.length = 0;
    return true;
  }

  if (mode === "ext-x16") {
    // parity-test.js: 400-sample 16 kHz chunks with the matching 48 kHz slice
    for (let s = 0; s < x16.length && r.ok; s += 400) {
      const a = y48f64.subarray(3 * s, 3 * Math.min(x16.length, s + 400)), b = x16.subarray(s, Math.min(x16.length, s + 400));
      step(`chunk@${s}`, (e) => e.pushChunk(a.slice(), b.slice()));
    }
  } else if (mode === "frames") {
    const queue = [];
    for (let i = 0; i < chunks.length && r.ok; i++) {
      const c = chunks[i];
      if (!step(`chunk ${i}`, (e) => e.pushChunk(c.x.slice(), null, c.contextTime))) break;
      for (const m of posts[i]) queue.push({ at: i, m });
      while (r.ok && queue.length && queue[0].at <= i - delay) {
        const { m } = queue.shift();
        step(`frame ${m.contextTime}`, (e) => e.pushPitchFrame(m.contextTime, m.voiced ? m.pitch : 0));
      }
    }
    while (r.ok && queue.length) {
      const { m } = queue.shift();
      step(`frame ${m.contextTime}`, (e) => e.pushPitchFrame(m.contextTime, m.voiced ? m.pitch : 0));
    }
  } else {
    for (let i = 0; i < chunks.length && r.ok; i++) step(`chunk ${i}`, (e) => e.pushChunk(chunks[i].x.slice()));
  }
  if (r.ok) step("finish", (e) => e.finish());
  if (r.ok) {
    try { assert.deepStrictEqual(eng.base.gridTrack(), eng.head.gridTrack(), "gridTrack"); }
    catch (err) { r.ok = false; r.mismatch = `gridTrack: ${String(err.message).split("\n")[0]}`; }
  }
  const s = eng.head.snapshot();
  r.framesDropped = s.framesDropped;
  r.gridForcedUnvoiced = s.gridForcedUnvoiced;
  r.endRaw = s.finalists.vtln?.raw ?? null;
  r.endN = s.finalists.vtln?.n ?? null;
  return r;
}

// ------------------------------------------------------------------- m1 / m2
const SR_M = 48000;
const cfg = (mode, sr = SR_M, grid = null) => {
  const o = { sampleRate: sr, models: { vtln: vtlnModel }, reference };
  if (mode === "frames") o.pitchSource = "frames";
  if (mode === "ext") o.externalF0 = grid;
  return o;
};
const median = (a) => a.toSorted((x, y) => x - y)[a.length >> 1];

function partM1() {
  if (typeof global.gc !== "function") throw new Error("run with node --expose-gc");
  const res = { arrayBuffers: {}, typedArrayBytes: {} };
  // (a) arrayBuffers with 20 live engines
  const ROUNDS = 5, LIVE = 20;
  for (const mode of ["frames", "internal"]) {
    const per = { base: [], head: [] };
    for (let i = 0; i < ROUNDS; i++) {
      for (const who of i % 2 ? ["head", "base"] : ["base", "head"]) {
        global.gc(); global.gc();
        const a0 = process.memoryUsage().arrayBuffers;
        let live = Array.from({ length: LIVE }, () => make[who](cfg(mode)));
        global.gc(); global.gc();
        const a1 = process.memoryUsage().arrayBuffers;
        assert.equal(live.at(-1).snapshot().t, 0);
        per[who].push((a1 - a0) / LIVE);
        live = null;
        global.gc();
      }
    }
    res.arrayBuffers[mode] = {
      rounds: ROUNDS, live: LIVE, bytesPerEngine: per,
      median: { base: median(per.base), head: median(per.head) },
      diff: median(per.head) - median(per.base),
    };
    console.log(`arrayBuffers per live engine, ${mode} (48 kHz, ${LIVE} live, ${ROUNDS} rounds): base ${per.base.join(" / ")}; head ${per.head.join(" / ")}; median head - base ${res.arrayBuffers[mode].diff}`);
  }

  // (b) typed-array bytes requested at construction (Proxy count; installed last)
  // externalF0 is not read at construction: any track will do (made before counting)
  const grids = {};
  for (const sr of RATES) grids[sr] = new Float32Array(1000);
  let total = 0;
  const byType = {};
  const NAMES = ["Float32Array", "Float64Array", "Int8Array", "Int16Array", "Int32Array", "Uint8Array", "Uint8ClampedArray", "Uint16Array", "Uint32Array", "BigInt64Array", "BigUint64Array"];
  for (const name of NAMES) {
    globalThis[name] = new Proxy(globalThis[name], {
      construct(T, args) {
        const result = new T(...args);
        if (!(args[0] instanceof ArrayBuffer)) { total += result.byteLength; byType[name] = (byType[name] ?? 0) + result.byteLength; }
        return result;
      },
    });
  }
  for (const mode of ["frames", "internal", "ext"]) {
    for (const sr of RATES) {
      const row = {};
      for (const who of ["base", "head"]) {
        const c = cfg(mode, sr, grids[sr]);
        total = 0;
        for (const k of Object.keys(byType)) delete byType[k];
        make[who](c);
        row[who] = { bytes: total, byType: { ...byType } };
      }
      row.diff = row.head.bytes - row.base.bytes;
      res.typedArrayBytes[`${mode}@${sr}`] = row;
      console.log(`typed-array bytes at construction, ${mode} @ ${sr / 1000} kHz: base ${row.base.bytes}, head ${row.head.bytes}, head - base ${row.diff}`);
    }
  }
  writeFileSync(path.join(OUT, "m1.json"), JSON.stringify(res, null, 1));
  console.log(`-> ${path.join(OUT, "m1.json")}`);
}

function partM2() {
  if (typeof global.gc !== "function") throw new Error("run with node --expose-gc");
  const res = {};
  const N = 10;
  for (const mode of ["frames", "internal"]) {
    const samples = { base: [], head: [] };
    const c = cfg(mode);
    for (let i = -3; i < 11; i++) {
      for (const who of i % 2 ? ["head", "base"] : ["base", "head"]) {
        global.gc();
        const t = performance.now();
        const batch = Array.from({ length: N }, () => make[who](c));
        const ms = (performance.now() - t) / N;
        assert.equal(batch.at(-1).snapshot().t, 0);
        if (i >= 0) samples[who].push(ms);
        batch.length = 0;
      }
    }
    res[mode] = { batches: 11, perBatch: N, warmups: 3, samples, median: { base: median(samples.base), head: median(samples.head) } };
    console.log(`construction ms per engine, ${mode} (48 kHz): median base ${median(samples.base).toFixed(3)}, head ${median(samples.head).toFixed(3)}`);
    console.log(`   base ${samples.base.map((v) => v.toFixed(3)).join(" ")}`);
    console.log(`   head ${samples.head.map((v) => v.toFixed(3)).join(" ")}`);
  }
  writeFileSync(path.join(OUT, "m2.json"), JSON.stringify(res, null, 1));
  console.log(`-> ${path.join(OUT, "m2.json")}`);
}

if (PART === "g1") await partG1();
else if (PART === "m1") partM1();
else if (PART === "m2") partM2();
else throw new Error(`unknown --part=${PART}`);
