// post-clock-replicas-test.js — the study harnesses that replay the resonance
// worker's state-post schedule use the worker's own clock
// (src/resonance/postClock.js: one post per 200 ms of audio, counted in
// samples); the float sum it replaced on 2026-12-14 (a post every 9th 25 ms
// chunk = 225 ms) is only an explicit legacy clock,
// scripts/resonance/legacy-post-clock.mjs, chosen with --post-clock=legacy.
// measurements/resonance-post-200ms-prereg-2026-12-14.md (G4, D2)
//
//   node tests/resonance/post-clock-replicas-test.js
//
// (a) each of the seven harness copies imports postClock.js and picks its
//     clock with postClockFromArgv (process.argv: --post-clock=new|legacy);
//     chain.mjs honours the flag from an entry point that imports it;
// (b) no float-sum post throttle is left under scripts/ or src/ (but the
//     legacy clock itself);
// (c) the legacy clock reproduces the float sum (266 posts per 60 s at 48 kHz
//     with 1200-sample chunks; the sample clock 300);
// (d) the frozen K4 report code (pause-report.mjs, narrow-report.mjs) still
//     matches scripts/resonance/mobile/narrow-freeze.json;
// (e) sbs-replay.mjs starts a replay where a fresh worker clock posts on the
//     live first post's chunk (synthetic device log, no workers run).

import { readFileSync, readdirSync, statSync, mkdtempSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPostClock } from "../../src/resonance/postClock.js";
import { createLegacyPostClock, postClockFromArgv } from "../../scripts/resonance/legacy-post-clock.mjs";
import { segmentChunks, firstPostStart, workerPostClock } from "../../scripts/resonance/mobile/sbs/sbs-replay.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}${detail ? `  (${detail})` : ""}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}
const read = (rel) => readFileSync(path.join(repo, rel), "utf8");

const REPLICAS = [
  "scripts/resonance/faster.mjs",
  "scripts/resonance/faster-cpu.mjs",
  "scripts/resonance/start-reference.mjs",
  "scripts/resonance/switch-asymmetry.mjs",
  "scripts/resonance/switch-cand.mjs",
  "scripts/resonance/mobile/chain.mjs",
  "scripts/resonance/mobile/timing-drops.mjs",
];

// ---- (b)'s scanner: a float-sum post throttle in code (not in a comment or a
// string): `x += <…> / SR` (or sr / sampleRate) compared `x >= 0.2` (or
// >= …POST_EVERY…) within the next three lines, or `since(Last)Post… +=`.
function inString(line, i) {
  let q = null;
  for (let j = 0; j < i; j++) {
    const c = line[j];
    if (c === "\\") { j++; continue; }
    if (q) { if (c === q) q = null; } else if (c === "\"" || c === "'" || c === "`") q = c;
  }
  return q !== null;
}
function inComment(line, i) {
  for (let k = line.indexOf("//"); k >= 0 && k < i; k = line.indexOf("//", k + 2)) if (!inString(line, k)) return true;
  return false;
}
function floatThrottles(src) {
  const lines = src.replace(/\r\n/g, "\n").split("\n"), hits = new Set();
  const acc = /\b([A-Za-z_$][\w$]*)\s*\+=\s*[^;\n]*?\/\s*(?:SR|sr|sampleRate|this\.sampleRate|engine\.sampleRate)\b/g;
  const named = /\bsince(?:Last)?Post\w*\s*\+=/g;
  lines.forEach((line, i) => {
    for (const m of line.matchAll(named)) if (!inString(line, m.index) && !inComment(line, m.index)) hits.add(i + 1);
    for (const m of line.matchAll(acc)) {
      if (inString(line, m.index) || inComment(line, m.index)) continue;
      const v = m[1].replace(/\$/g, "\\$");
      const cmp = new RegExp(`\\b${v}\\s*>=\\s*(?:0?\\.2\\b|\\w*POST_EVERY\\w*)`);
      if (cmp.test(lines.slice(i, i + 4).join("\n"))) hits.add(i + 1);
    }
  });
  return [...hits];
}
function* codeFiles(dir) {
  for (const n of readdirSync(dir)) {
    if (n === "node_modules" || n.startsWith(".")) continue;
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) yield* codeFiles(p);
    else if (/\.(mjs|cjs|js)$/.test(n)) yield p;
  }
}

console.log("(a) the seven harness copies use the worker's clock and take --post-clock");
for (const rel of REPLICAS) {
  const s = read(rel);
  const importsClock = /["'`]src\/resonance\/postClock\.js["'`]/.test(s);
  const importsLegacy = /["'`]scripts\/resonance\/legacy-post-clock\.mjs["'`]/.test(s);
  const picks = /\bpostClockFromArgv\(createPostClock\)/.test(s); // no argv given: the process's own
  const perStream = /\bPOST_CLOCK\.create\(SR\)/.test(s) && /\bclock\.add\((?:x\.length|CH)\)/.test(s);
  check(`${rel}: imports postClock.js and legacy-post-clock.mjs, postClockFromArgv(createPostClock), a clock per stream`,
    importsClock && importsLegacy && picks && perStream,
    `postClock ${importsClock}, legacy ${importsLegacy}, argv ${picks}, per stream ${perStream}`);
}
{
  const lines = [];
  const orig = console.error;
  console.error = (m) => lines.push(String(m));
  let a, b, c, d, bad = 0;
  try {
    a = postClockFromArgv(createPostClock, ["node", "x.mjs"]);
    b = postClockFromArgv(createPostClock, ["node", "x.mjs", "run", "--post-clock=new"]);
    c = postClockFromArgv(createPostClock, ["node", "x.mjs", "--post-clock=legacy", "--worker"]);
    d = postClockFromArgv(createPostClock, ["node", "x.mjs", "--post-clock=legacy"]);
    for (const argv of [["--post-clock=old"], ["--post-clock"], ["--post-clock=new", "--post-clock=legacy"], ["--post-clock="]]) {
      try { postClockFromArgv(createPostClock, ["node", "x.mjs", ...argv]); } catch { bad++; }
    }
  } finally { console.error = orig; }
  check("default and --post-clock=new: the sample clock (9600 samples at 48 kHz)", a.name === "new" && b.name === "new" && a.create(48000).interval === 9600);
  check("--post-clock=legacy: the float sum (interval null)", c.name === "legacy" && d.name === "legacy" && c.create(48000).interval === null);
  check("an unknown, empty, bare or contradictory --post-clock throws", bad === 4, `${bad} / 4`);
  check("the choice is printed once per process and clock", lines.length === 2 && /^post clock: new /.test(lines[0]) && /^post clock: legacy /.test(lines[1]), JSON.stringify(lines.map((l) => l.slice(0, 24))));
}
{
  // chain.mjs (the K4 runners' chain) from an entry point that imports it, as
  // narrow-confirm-chain.mjs / hold-noise-run.mjs / as-run.mjs do: 3 s of
  // silence through binsPass, the post chunks per clock.
  const code = `import { pathToFileURL } from "node:url";
const C = await import(pathToFileURL(process.argv.at(-1)).href);
const y = new Float32Array(3 * C.SR);
const r = await C.binsPass(y, Array.from({ length: Math.ceil(y.length / C.CH) }, () => []), { gate: "on" });
console.log(JSON.stringify(r.posts.map((p) => p[0])));`;
  const chain = path.join(repo, "scripts/resonance/mobile/chain.mjs");
  const run = (...flags) => spawnSync(process.execPath, ["--input-type=module", "-e", code, "--", ...flags, chain], { cwd: repo, encoding: "utf8" });
  const dflt = run(), legacy = run("--post-clock=legacy"), bogus = run("--post-clock=old");
  const ks = (r) => (r.status === 0 ? JSON.parse(r.stdout.trim().split("\n").pop()) : null);
  const kd = ks(dflt), kl = ks(legacy);
  check("chain.mjs, no flag: posts on chunks 7, 15, 23, … (every 8th) and says so once",
    kd && kd.length === 15 && kd.every((k, i) => k === 8 * i + 7) && (dflt.stderr.match(/post clock: new/g) ?? []).length === 1, `${JSON.stringify(kd)} ${dflt.stderr.trim().slice(0, 60)}`);
  check("chain.mjs, --post-clock=legacy on the importer's command line: chunks 8, 17, 26, … (every 9th)",
    kl && kl.length === 13 && kl.every((k, i) => k === 9 * i + 8) && (legacy.stderr.match(/post clock: legacy/g) ?? []).length === 1, `${JSON.stringify(kl)}`);
  check("chain.mjs, --post-clock=old: refuses to run", bogus.status !== 0 && /--post-clock=old/.test(bogus.stderr));
}

console.log("\n(b) no float-sum post throttle left under scripts/ and src/");
{
  // the scanner finds the old forms (the seven copies and the worker before 2026-12-14) …
  const OLD = [
    "    sincePost += x.length / SR;\n    let rep = null;\n    if (sincePost >= 0.2) {\n      sincePost = 0;",
    "    since += x.length / SR;\n    if (since >= 0.2) { since = 0; cue.snapshot(); }",
    "  for (let k = 0; k < n; k++) { sp += CH / SR; if (sp >= 0.2) { sp = 0; out.push(k); } }",
    "  sinceLastPostS += audioS;\n  if (guard.add(ms, audioS) === \"overloaded\") {",
  ];
  check("the scanner flags each pre-2026-12-14 form", OLD.every((s) => floatThrottles(s).length === 1), OLD.map((s) => floatThrottles(s).length).join(","));
  // … but not the new one, a comment or a string
  const NEW = [
    "    let rep = null;\n    if (clock.add(x.length)) {",
    "// sincePost += x.length / SR; if (sincePost >= 0.2) {",
    "const BASE = \"sinceLastPostS += audioS; if (sinceLastPostS >= 0.2)\";",
  ];
  check("… and not the sample clock, a comment or a string", NEW.every((s) => floatThrottles(s).length === 0));
  const hits = [];
  for (const sub of ["scripts", "src"]) for (const f of codeFiles(path.join(repo, sub))) {
    for (const ln of floatThrottles(readFileSync(f, "utf8"))) hits.push(`${path.relative(repo, f).replace(/\\/g, "/")}:${ln}`);
  }
  const legacy = hits.filter((h) => h.startsWith("scripts/resonance/legacy-post-clock.mjs:"));
  const other = hits.filter((h) => !h.startsWith("scripts/resonance/legacy-post-clock.mjs:"));
  check("the legacy clock's own float sum is found (the scanner sees real code)", legacy.length === 1, legacy.join(" "));
  check("no other float-sum post throttle", other.length === 0, other.join(" "));
}

console.log("\n(c) the legacy clock = the old float sum");
{
  const posts = (clock, size, sr, seconds = 60) => {
    let n = 0, p = 0;
    while (n + size <= seconds * sr) { n += size; if (clock.add(size)) p++; }
    return p;
  };
  const nl = posts(createLegacyPostClock(48000), 1200, 48000), nn = posts(createPostClock(48000), 1200, 48000);
  check("60 s at 48 kHz, 1200-sample chunks: legacy 266 posts, sample clock 300", nl === 266 && nn === 300, `${nl} / ${nn}`);
  // decision for decision against the old code, on the capture chunks and irregular ones
  let same = true, total = 0;
  for (const [sr, sizes] of [[48000, [1200]], [44100, [1102]], [16000, [400]], [44100, [1102, 1103]], [48000, [240, 2400, 657, 1820, 1015]]]) {
    const c = createLegacyPostClock(sr);
    let s = 0;
    for (let i = 0; i < 4000; i++) {
      const n = sizes[i % sizes.length];
      s += n / sr;
      const want = s >= 0.2;
      if (want) s = 0;
      if (c.add(n) !== want) same = false;
      total += want;
    }
  }
  check("legacy add() = `s += n / sr; if (s >= 0.2) { s = 0; post }` on 20 000 chunks", same, `${total} posts`);
  const c = createLegacyPostClock(48000);
  for (let i = 0; i < 5; i++) c.add(1200);
  const p5 = c.pending;
  c.reset();
  let k = 0;
  while (!c.add(1200)) k++;
  let threw = 0;
  for (const bad of [0, -1, NaN, undefined]) { try { createLegacyPostClock(bad); } catch { threw++; } }
  check("interface: interval null, pending = samples since the last post, reset() = a fresh sum (9 chunks), bad rate throws",
    c.interval === null && p5 === 6000 && k + 1 === 9 && c.pending === 0 && threw === 4, `pending ${p5}, ${k + 1} chunks, ${threw} throws`);
}

console.log("\n(d) the frozen K4 report code is unchanged");
{
  // as narrow-report.mjs checkFreeze: sha256 of the LF-normalised file
  const sha = (rel) => createHash("sha256").update(read(rel).replace(/\r\n/g, "\n"), "utf8").digest("hex");
  const want = JSON.parse(read("scripts/resonance/mobile/narrow-freeze.json")).files;
  for (const rel of ["scripts/resonance/mobile/pause-report.mjs", "scripts/resonance/mobile/narrow-report.mjs"]) {
    check(`${rel} = narrow-freeze.json`, want[rel] && sha(rel) === want[rel], `${sha(rel).slice(0, 12)}…`);
  }
}

console.log("\n(e) sbs-replay.mjs: the replay starts where the live worker started");
{
  // A synthetic device log: `loading` chunks the live worker dropped while it
  // loaded, then every chunk counted by its clock (posts with __tm.ct / nCh).
  function device(sr, sizes, mk, loading = 37, n = 2400) {
    const idx = [], state = [];
    const c = mk(sr);
    let t = 0;
    for (let k = 0; k < n; k++) {
      const len = sizes[k % sizes.length];
      t += len;
      const ct = 10 + t / sr;
      idx.push({ ct, off: 0, len });
      if (k >= loading && c.add(len)) state.push({ tm: { ct, nCh: k + 1 }, u: 0 });
    }
    const D = { segments: [{ pcm: {}, sr, ct0: idx[0].ct, ct1: idx[n - 1].ct, chunks: [] }], pcm: { idx, all: new Float32Array(Math.max(...sizes)) }, rows: { state } };
    return { D, state };
  }
  // the replayed worker: a fresh clock from the replay's first chunk
  function sameChunk(D, state, sr, mk, opts) {
    const { chunks, start } = segmentChunks(D, 0, opts);
    const c = mk(sr), rep = new Set();
    for (const ch of chunks) if (c.add(ch.len)) rep.add(ch.ct.toFixed(6));
    return { start, same: state.filter((s) => rep.has(s.tm.ct.toFixed(6))).length, n: state.length };
  }
  const gaps = (state) => [...new Set(state.slice(1).map((s, i) => s.tm.nCh - state[i].tm.nCh))].sort();
  for (const [name, mk] of [["sample clock", createPostClock], ["legacy", createLegacyPostClock]]) {
    for (const [sr, sizes] of [[48000, [1200]], [44100, [1102]], [16000, [400]], [44100, [1102, 1103]]]) {
      const { D, state } = device(sr, sizes, mk);
      const r = sameChunk(D, state, sr, mk, { postClock: mk });
      // Uneven chunks and the float sum: 9 chunks from 37 and 8 from 38 both
      // reach 0.2 s first on the same chunk (summation order), and the sum
      // restarts at 0 at each post, so the posts cannot tell them apart: the
      // latest start is taken (the fewest chunks, as the median-gap rule).
      const want = name === "legacy" && sizes.length > 1 ? 38 : 37;
      check(`${name}, ${sr} Hz, chunks ${sizes.join("/")}: start ${want}, every replayed post on its live chunk (live gaps ${gaps(state).join(", ")})`,
        r.start === want && r.same === r.n && r.n > 250, `start ${r.start}, ${r.same} / ${r.n}`);
    }
  }
  {
    // the reason for the fix: before it, the median gap (8) started the replay
    // one chunk late at 44.1 kHz with the sample clock (9 chunks to the first post)
    const { D, state } = device(44100, [1102], createPostClock);
    const old = sameChunk(D, state, 44100, createPostClock, {});
    check("without the clock (the old median-gap rule, still chainCheck's): 44.1 kHz starts one chunk late, no post on its chunk",
      old.start === 38 && old.same === 0, `start ${old.start}, ${old.same} / ${old.n}`);
    const ch = D.pcm.idx.map((e) => ({ len: e.len }));
    check("firstPostStart: 9 chunks of 1102 at 44.1 kHz; null past maxN chunks back, or when the clock fires before that chunk",
      firstPostStart(ch, 53, 44100, createPostClock) === 45 && firstPostStart(ch, 53, 44100, createPostClock, 8) === null
      && firstPostStart([{ len: 9000 }, { len: 100 }], 1, 44100, createPostClock) === null);
  }
  // A live log from another app version than the replayed tree: the clock
  // rule alone gives a start one chunk off at 48 kHz (36 or 38). Its gaps
  // differ from the live ones, so the median-gap rule decides, as before
  // 2026-12-14 (start 37: the live worker's real start).
  for (const [liveName, liveMk, repMk] of [["200 ms", createPostClock, createLegacyPostClock], ["225 ms", createLegacyPostClock, createPostClock]]) {
    const { D, state } = device(48000, [1200], liveMk);
    const ch = D.pcm.idx.map((e) => ({ len: e.len })), kAt = state[0].tm.nCh - 1;
    const clockOnly = firstPostStart(ch, kAt, 48000, repMk, state[0].tm.nCh);
    const { start } = segmentChunks(D, 0, { postClock: repMk });
    check(`a ${liveName} live log replayed with the other clock (48 kHz): the clock alone says ${clockOnly}, the replay starts at 37 (median gap)`,
      clockOnly !== 37 && start === 37, `clock ${clockOnly}, start ${start}`);
  }
  const tmp = mkdtempSync(path.join(os.tmpdir(), "post-clock-replicas-"));
  try {
    const here = await workerPostClock(repo), old = await workerPostClock(tmp);
    check("workerPostClock: postClock.js of the replayed tree, the float sum for a tree without it",
      here(48000).interval === 9600 && old(48000).interval === null);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
