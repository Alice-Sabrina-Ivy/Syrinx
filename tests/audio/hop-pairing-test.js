// hop-pairing-test.js — each DSP frame gets its own chunk's pitch, once
// (src/audio/hopPairing.js, and the hook's use of it;
// measurements/live-timing-2026-12-15.md).
//
//   node tests/audio/hop-pairing-test.js
import { register } from "node:module";
import { createHopPairing, WAIT_MS, GIVE_UP, RESUME, START_GIVE_UP } from "../../src/audio/hopPairing.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name}${detail ? `  (${detail})` : ""}`); }
}
// A virtual clock with one timer. run(events): [time, "frame" | "post", chunk]
function bench() {
  let now = 0, timer = null;
  const out = [];
  const P = createHopPairing({ now: () => now, setTimer: (fn, ms) => (timer = { fn, at: now + ms }), clearTimer: () => { timer = null; },
    release: (f, post, info) => out.push({ f, post, at: now, ...info }) });
  const advance = (t) => { while (timer && timer.at <= t) { const x = timer; timer = null; now = x.at; x.fn(); } now = t; };
  return { P, out, advance, get timer() { return timer; },
    run(events) { for (const [t, kind, k, key = k * 0.025] of [...events].sort((a, b) => a[0] - b[0])) { advance(t); P[kind](key, kind === "post" ? `p${k}` : k); } } };
}
const stream = (n, late, from = 0) => Array.from({ length: n }, (_, i) => i + from).flatMap((k) => [[k * 25, "frame", k], [k * 25 + late(k), "post", k]]);
const ownAll = (out) => out.every((o) => o.post === `p${o.f}`);

console.log("pairing");
for (const [name, late] of [["the pitch 2 ms after the frame", () => 2], ["the pitch 2 ms before", (k) => (k ? -2 : 0)], ["alternating", (k) => (k % 2 ? 2 : k ? -2 : 0)], ["anything up to 15 ms", (k) => (k * 7) % 16]]) {
  const b = bench(); b.run(stream(200, late)); b.advance(1e6);
  check(`${name}: every frame gets its own post, in order`, b.out.length === 200 && ownAll(b.out) && b.out.every((o, i) => o.f === i), JSON.stringify(b.out.find((o) => o.post !== `p${o.f}`)));
}
{
  const b = bench(); b.run(stream(40, () => 2)); // then the pitch worker stops
  b.run(Array.from({ length: 20 }, (_, i) => [1000 + i * 25, "frame", 40 + i])); b.advance(1e6);
  const after = b.out.slice(40);
  check("a pitch worker that stops: no post is handed out twice", after.every((o) => o.post === null));
  check(`... the first ${GIVE_UP} frames wait ${WAIT_MS} ms, the rest do not`, after.slice(0, GIVE_UP).every((o) => o.waitedMs === WAIT_MS) && after.slice(GIVE_UP).every((o) => o.waitedMs === 0), after.map((o) => o.waitedMs).join(","));
  // it comes back: three posts at once, then on time again
  b.run([[1510, "post", 58], [1511, "post", 59], ...stream(30, () => 2, 80)]); b.advance(1e6);
  const back = b.out.slice(60);
  check("... back again: the newest waiting post goes to the next frame", back[0].post === "p59");
  check(`... and after ${RESUME} posts on time frames get their own again`, ownAll(back.slice(RESUME + 1)), back.map((o) => `${o.f}:${o.post}`).join(" "));
}
{
  const b = bench(); b.run(stream(200, () => 60)); b.advance(1e6);
  const o = b.out.slice(20);
  check("a pitch worker always 60 ms late: no waits, each post used once, none lost", o.every((x) => x.waitedMs === 0 && x.post !== null) && new Set(o.map((x) => x.post)).size === o.length);
}
{
  const b = bench(); b.run(Array.from({ length: 60 }, (_, k) => [k * 25, "frame", k])); b.advance(1e6);
  check("no pitch at all: the frames keep coming, and waiting ends after a second", b.out.length === 60 && b.out.slice(START_GIVE_UP).every((o) => o.waitedMs === 0));
}
{
  const b = bench(); b.run([[0, "frame", 0, null], [1, "post", 0, undefined], [25, "frame", 1, null], [26, "post", 1, undefined]]); b.advance(1e6);
  check("without capture times: nothing waits, the newest post is used once", b.out.length === 2 && b.out.every((o) => o.waitedMs === 0) && b.out[0].post === null && b.out[1].post === "p0");
}
{
  // a hidden page: the timer never fires, arrivals release what is due
  let now = 0; const out = [];
  const P = createHopPairing({ now: () => now, setTimer: () => 1, clearTimer() {}, release: (f) => out.push(f) });
  for (let k = 0; k < 10; k++) { now = k * 25; P.frame(k, k); }
  check("timers asleep: the next frame's arrival releases the one before", out.length >= 9);
  P.reset();
  check("reset: nothing held", P.held === 0);
}

console.log("\nthe display: a post counts once");
register(new URL("../../scripts/session-oracle/lib/hooks.mjs", import.meta.url));
const { M } = await import(new URL("../../scripts/session-oracle/lib/react-mock.mjs", import.meta.url).href);
let gen = 0;
// posts[i] = pitch newly posted for frame i, null = posted unvoiced, undefined = no new post
async function display(posts) {
  M.refs = []; M.effects = []; M.state = null;
  const mod = await import(`${new URL("../../src/audio/useAudioPipeline.js", import.meta.url).href}?hp=${++gen}`);
  const api = mod.useAudioPipeline();
  for (const e of M.effects) { try { e(); } catch { /* needs a DOM */ } }
  const latest = M.refs.find((r) => r.current && typeof r.current === "object" && "pitch" in r.current && "ts" in r.current && "confidence" in r.current && "voiced" in r.current);
  const har = M.refs.find((r) => typeof r.current === "function" && r.current.name === "handleAnalysisResult");
  let rec = null; api.frameCallbackRef.current = (f) => { rec = f; };
  let t = 1e6;
  return posts.map((p) => {
    t += 25;
    if (p !== undefined) latest.current = { pitch: p, confidence: p === null ? 0.2 : 0.8, voiced: p !== null, ts: t };
    har.current({ intensity: -30, formants: null, spectralTilt: null, hnr: null, cpp: null, absoluteTime: t });
    const e = api.pitchTraceRef.current.at(-1);
    return { painted: e.pitch ?? 0, recorded: rec.voiced };
  });
}
{
  const one = await display([180, ...Array(30).fill(undefined)]);
  check("one post, then a stalled worker: recorded as one voiced frame", one.filter((o) => o.recorded).length === 1, String(one.filter((o) => o.recorded).length));
  check("... and never drawn (an onset needs three detections)", one.every((o) => o.painted === 0));
  const three = await display([180, 180, 180, 180, 180]);
  check("separate posts of the same Hz do confirm an onset", three[4].painted === 180 && three.every((o) => o.recorded));
  const hold = await display([...Array(20).fill(180), ...Array(30).fill(undefined)]);
  const held = hold.slice(20).filter((o) => o.painted > 0).length;
  check("a stall inside a word: the line is held for at most 400 ms, not recorded", held > 0 && held <= 16 && hold.slice(20).every((o) => !o.recorded), String(held));
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
