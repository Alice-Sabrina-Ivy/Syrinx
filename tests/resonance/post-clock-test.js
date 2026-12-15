// post-clock-test.js — src/resonance/postClock.js: the resonance worker's
// state posts come every 200 ms of audio, counted in samples. Until
// 2026-12-14 a float sum of chunk durations posted every 9th 25 ms chunk
// (225 ms): 8 × 0.025 = 0.19999999999999998 < 0.2.
// measurements/resonance-post-200ms-2026-12-14.md
//
//   node tests/resonance/post-clock-test.js

import { createPostClock, POST_EVERY_S } from "../../src/resonance/postClock.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}${detail ? `  (${detail})` : ""}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}

// Feeds up to `seconds` of audio in chunks of sizes[i % sizes.length] samples;
// returns the sample index at the end of each chunk that posted.
function run(sr, sizes, seconds = 60, clock = createPostClock(sr)) {
  const ends = [];
  let n = 0, i = 0;
  for (;;) {
    const c = sizes[i++ % sizes.length]; // whole chunks only, as capture sends them
    if (n + c > seconds * sr) break;
    n += c;
    if (clock.add(c)) ends.push(n);
  }
  return ends;
}
// The old worker's float sum, for the contrast checks.
function runFloat(sr, size, seconds = 60) {
  const ends = [];
  let s = 0, n = 0;
  while (n < seconds * sr) {
    n += size;
    s += size / sr;
    if (s >= 0.2) { s = 0; ends.push(n); }
  }
  return ends;
}
// Every post at or after its 200 ms mark and less than one chunk later.
function onGrid(sr, ends, maxChunk) {
  return ends.every((n, k) => {
    const mark = (k + 1) * Math.round(POST_EVERY_S * sr);
    return n >= mark && n - mark < maxChunk;
  });
}

console.log("the old float sum (why this exists)");
{
  let s = 0;
  for (let i = 0; i < 8; i++) s += 0.025;
  check("8 × 0.025 < 0.2", s < 0.2, String(s));
  const old = runFloat(48000, 1200);
  check("posted every 9th chunk: 266 posts per 60 s at 48 kHz", old.length === 266 && old[0] === 9 * 1200, `${old.length}, first at ${old[0] / 1200}`);
}

console.log("\nsample clock, capture-path chunks (Math.floor(0.025 × sr))");
for (const sr of [16000, 32000, 48000, 96000]) {
  const ch = Math.floor(0.025 * sr);
  const e = run(sr, [ch]);
  check(`${sr} Hz: 300 posts per 60 s, every 8 chunks`, e.length === 300 && e.every((n, k) => n === (k + 1) * 8 * ch), `${e.length}`);
}
{
  const e = run(44100, [1102]);
  check("44.1 kHz (1102-sample chunks): first post at chunk 9, then on the 200 ms grid", e[0] === 9 * 1102 && onGrid(44100, e, 1102), `first ${e[0] / 1102}`);
  check("...299 posts per 60 s (the remainder is carried, not dropped)", e.length === 299, `${e.length}`);
  const gaps = e.slice(1).map((n, k) => (n - e[k]) / 1102);
  check("...gaps of 8 chunks, an occasional 9", gaps.every((g) => g === 8 || g === 9) && gaps.filter((g) => g === 9).length <= 2, JSON.stringify([...new Set(gaps)]));
  const alt = run(44100, [1102, 1103]);
  check("44.1 kHz alternating 1102 / 1103 (the parity test's chunking): 300 posts", alt.length === 300 && onGrid(44100, alt, 1103), `${alt.length}`);
}

console.log("\nirregular chunks (5–50 ms, the ?chunk=N range)");
for (const sr of [16000, 44100, 48000]) {
  const sizes = [Math.round(sr * 0.005), Math.round(sr * 0.05), Math.round(sr * 0.0137), Math.round(sr * 0.038) - 4, Math.round(sr * 0.021) + 7];
  const e = run(sr, sizes);
  check(`${sr} Hz: every post on its 200 ms mark, within one chunk; 299–300 posts`, onGrid(sr, e, Math.max(...sizes)) && e.length >= 299 && e.length <= 300, `${e.length}`);
}

console.log("\nreset and limits");
{
  const c = createPostClock(48000);
  check("interval 9600 at 48 kHz, 8820 at 44.1 kHz, 3200 at 16 kHz",
    c.interval === 9600 && createPostClock(44100).interval === 8820 && createPostClock(16000).interval === 3200);
  for (let i = 0; i < 5; i++) c.add(1200);
  check("pending counts samples", c.pending === 6000, String(c.pending));
  c.reset();
  let k = 0;
  while (!c.add(1200)) k++;
  check("reset(): a full interval before the next post (8 chunks)", k + 1 === 8, String(k + 1));
  let threw = 0;
  for (const bad of [0, -1, NaN, undefined]) { try { createPostClock(bad); } catch { threw++; } }
  check("a bad sample rate throws", threw === 4);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
