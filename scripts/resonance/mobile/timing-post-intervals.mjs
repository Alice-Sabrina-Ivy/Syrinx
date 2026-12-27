// timing-post-intervals.mjs — the resonance worker's state-post cadence in the
// BUILT app, from timing-run.mjs logs (measurements/resonance-post-200ms-prereg-2026-12-14.md, M1).
//
//   node scripts/resonance/mobile/timing-post-intervals.mjs <run.json> [<run.json> ...] [--out=<summary.json>]
//
// Per run (one timing-run.mjs output JSON), the interval between consecutive
// resonance "state" posts in AUDIO time, two ways:
//   * chunks: (nCh at this post − nCh at the previous post) × chunk length /
//     sample rate — nCh is the worker-side count of capture chunks received,
//     added to every post by timing-run.mjs's hook (__tm); the chunk length is
//     the capture's (logged per chunk on the page; must be one value) and the
//     sample rate the diag's capture rate;
//   (AudioContext path: the page does not see the worklet's chunks, so the
//   length is capture-processor.js's floor(sampleRate × 25 ms), checked
//   against Δ contextTime / Δ nCh);
//   * contextTime: the difference of the capture contextTime of the chunk
//     that triggered each post (__tm.ct);
// plus the wall-clock interval between post arrivals on the page (reported
// only; the post clock counts audio, not wall time). Also: the histogram of
// chunks per post, posts per 60 s of audio, page-side chunk continuity
// (contextTime steps more than a quarter chunk off one chunk) and any resonance worker status other than
// loading / ready (a forced post before an overload pause would show here).
// Statistics: mean / median / min / max over all consecutive post pairs.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const OUT = (args.find((a) => a.startsWith("--out=")) ?? "").slice(6);
const files = args.filter((a) => !a.startsWith("--"));
if (!files.length) { console.error("usage: timing-post-intervals.mjs <run.json> ... [--out=<summary.json>]"); process.exit(2); }

const stats = (v) => {
  const s = [...v].sort((a, b) => a - b);
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  const med = s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  return { n: v.length, mean, median: med, min: s[0], max: s[s.length - 1] };
};
const ms = (x) => (1000 * x).toFixed(2);

const rows = [];
for (const f of files) {
  const j = JSON.parse(readFileSync(f, "utf8"));
  const L = j.log;
  const sr = L.diagAudio?.sampleRate;
  const lens = new Map();
  for (let i = 3; i < L.chunks.length; i += 4) lens.set(L.chunks[i], (lens.get(L.chunks[i]) ?? 0) + 1);
  // The AudioContext path posts its chunks from the AudioWorklet, which the
  // page log does not see: there the length is capture-processor.js's rule,
  // floor(sampleRate × 25 ms), checked below against contextTime.
  const chunkSource = lens.size ? "page log" : "floor(sr x 25 ms)";
  if (lens.size > 1) throw new Error(`${f}: chunk lengths ${[...lens.keys()]} — not one capture chunk length`);
  const len = lens.size ? [...lens.keys()][0] : Math.floor(sr * 0.025);
  const chunkS = len / sr;
  // page-side continuity: contextTime steps between consecutive dispatched chunks
  // (a step more than a quarter chunk off one chunk = a gap or overlap; the
  // MSTP contextTime is microsecond-rounded, so steps jitter by ~1 µs)
  const st = L.states.filter((s) => s.tm && Number.isFinite(s.tm.nCh));
  const ct0 = st[0]?.tm.ct ?? Infinity;
  let gaps = 0, gapsInPosts = 0, maxDev = 0;
  for (let i = 4; i < L.chunks.length; i += 4) {
    const dev = Math.abs(L.chunks[i + 1] - L.chunks[i - 3] - chunkS);
    if (dev > 0.25 * chunkS) { gaps++; if (L.chunks[i + 1] > ct0) gapsInPosts++; }
    else maxDev = Math.max(maxDev, dev);
  }
  const byChunks = [], byCt = [], wall = [], perPost = new Map();
  let ctPerChunkDev = 0; // |Δct / Δchunks − chunk length| over the post pairs: the chunk length agrees with the audio clock
  for (let i = 1; i < st.length; i++) {
    const dn = st[i].tm.nCh - st[i - 1].tm.nCh;
    perPost.set(dn, (perPost.get(dn) ?? 0) + 1);
    byChunks.push((dn * len) / sr);
    byCt.push(st[i].tm.ct - st[i - 1].tm.ct);
    ctPerChunkDev = Math.max(ctPerChunkDev, Math.abs((st[i].tm.ct - st[i - 1].tm.ct) / dn - chunkS));
    wall.push((st[i].a - st[i - 1].a) / 1000);
  }
  const audioS = st.length > 1 ? st[st.length - 1].tm.ct - st[0].tm.ct : 0;
  const resStatus = L.wstatus.filter((w) => w.kind === "resonance").map((w) => w.status);
  const row = {
    run: path.basename(f, ".json"), cond: j.cond, ua: j.ua, sampleRate: sr, chunkLen: len, chunkLenSource: chunkSource, ctPerChunkMaxDevS: ctPerChunkDev, captureKind: L.diagAudio?.captureKind,
    srOverride: L.diagAudio?.srOverride ?? null, posts: st.length, statesLogged: L.states.length, audioSpanS: audioS,
    postsPer60sAudio: audioS > 0 ? ((st.length - 1) * 60) / audioS : null,
    chunksPerPost: Object.fromEntries([...perPost].sort((a, b) => a[0] - b[0])),
    intervalChunksS: stats(byChunks), intervalContextTimeS: stats(byCt), intervalWallS: stats(wall),
    pageChunkGaps: gaps, pageChunkGapsAfterFirstPost: gapsInPosts, pageChunkMaxStepDevS: maxDev, resonanceStatuses: resStatus, overloads: st[st.length - 1]?.perf?.overloads ?? null,
    framesDropped: st[st.length - 1]?.framesDropped ?? null,
  };
  rows.push(row);
  const c = row.intervalChunksS, t = row.intervalContextTimeS, w = row.intervalWallS;
  console.log(`${row.run}: ${sr} Hz (${row.captureKind}, chunk ${len} from ${chunkSource}; Δct per chunk within ${(ctPerChunkDev * 1e6).toFixed(1)} µs of it), ${row.posts} posts over ${audioS.toFixed(2)} s audio (${row.postsPer60sAudio?.toFixed(1)} per 60 s)`);
  console.log(`  chunks per post ${JSON.stringify(row.chunksPerPost)}; page chunk gaps ${lens.size ? `${gaps} (${gapsInPosts} after the first post; other steps within ${(maxDev * 1e6).toFixed(1)} µs)` : "n/a (AudioWorklet chunks)"}; resonance status ${resStatus.join(",")}; overloads ${row.overloads}`);
  console.log(`  interval (chunks)      mean ${ms(c.mean)} median ${ms(c.median)} min ${ms(c.min)} max ${ms(c.max)} ms`);
  console.log(`  interval (contextTime) mean ${ms(t.mean)} median ${ms(t.median)} min ${ms(t.min)} max ${ms(t.max)} ms`);
  console.log(`  interval (wall)        mean ${ms(w.mean)} median ${ms(w.median)} min ${ms(w.min)} max ${ms(w.max)} ms`);
}
if (OUT) writeFileSync(OUT, JSON.stringify(rows, null, 1));
