// trace-clock-test.js — the pitch trace draws on the clock its points are
// stamped with (src/audio/traceClock.js; the hook's traceNow).
//
// The points carry the DSP worker's timeOrigin + now(). After a phone sleeps
// between page load and Start Listening, Chrome's worker clock runs ahead of
// the page's by the sleep (performance.timeOrigin is sampled per context), so
// a trace drawn on the page clock put every point in its future, off the plot:
// an empty graph on phones. Part 1 checks the estimator; part 2 drives the
// REAL useAudioPipeline hook (as display-hook-test.js does) with worker stamps
// an hour ahead and checks where the trace would draw its newest point.
//
// Usage: node tests/audio/trace-clock-test.js

import { register } from "node:module";
import { createTraceClock } from "../../src/audio/traceClock.js";

register(new URL("../../scripts/session-oracle/lib/hooks.mjs", import.meta.url));
const { M } = await import(new URL("../../scripts/session-oracle/lib/react-mock.mjs", import.meta.url).href);
const HOOK = new URL("../../src/audio/useAudioPipeline.js", import.meta.url).href;
const TRACE_MS = 15000;

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}${detail ? `  (${detail})` : ""}`); }
}

console.log("estimator");
{
  const c = createTraceClock();
  check("0 before any sample", c.offset() === 0);
  // Offset 5000 ms, delivery delays 3, 0.4, 12, 1 ms.
  for (const [page, delay] of [[100, 3], [125, 0.4], [150, 12], [175, 1]]) c.note(page - delay + 5000, page);
  check("converges on the offset to within the shortest delay", Math.abs(c.offset() - (5000 - 0.4)) < 1e-9, String(c.offset()));
  c.note(NaN, 200);
  check("ignores a non-finite sample", Math.abs(c.offset() - 4999.6) < 1e-9);
  c.reset();
  check("reset clears it", c.offset() === 0);
  for (const page of [0, 25, 50]) c.note(page - 2 - 30000, page);
  check("a data clock behind the page's: negative offset", Math.abs(c.offset() + 30002) < 1e-9, String(c.offset()));
}

// The real hook: frames stamped `ahead` ms ahead of the page clock, each
// delivered 1 ms after its stamp; returns the newest point's age as the trace
// would draw it (traceNow() − time) and the page-clock age it drew with before.
let gen = 0;
async function newestAge(ahead, frames = 40) {
  M.refs = []; M.effects = []; M.state = null;
  const mod = await import(`${HOOK}?g=${++gen}`);
  const api = mod.useAudioPipeline();
  for (const e of M.effects) { try { e(); } catch { /* effects that need a DOM */ } }
  const latest = M.refs.find((r) => r.current && typeof r.current === "object" &&
    "pitch" in r.current && "ts" in r.current && "confidence" in r.current && "voiced" in r.current);
  const har = M.refs.find((r) => typeof r.current === "function" && r.current.name === "handleAnalysisResult");
  if (!latest || !har) throw new Error("hook refs not found — did useAudioPipeline's ref layout change?");
  if (typeof api.traceNow !== "function") throw new Error("useAudioPipeline no longer returns traceNow");
  for (let i = 0; i < frames; i++) {
    const t = performance.timeOrigin + performance.now() + ahead - 1;
    latest.current = { pitch: 200, confidence: 0.8, voiced: true, ts: t };
    har.current({ intensity: -28, formants: null, spectralTilt: null, hnr: null, cpp: null, absoluteTime: t });
  }
  const trace = api.pitchTraceRef.current;
  const newest = trace[trace.length - 1].time;
  return {
    age: api.traceNow() - newest,
    pageAge: performance.timeOrigin + performance.now() - newest,
    painted: trace.filter((p) => p.voiced).length,
  };
}

console.log("\nthe real hook: worker clock one hour ahead (a phone that slept)");
{
  const r = await newestAge(3_600_000);
  check("frames painted", r.painted > 10, String(r.painted));
  check("newest point drawn at 'now' (age within 0–50 ms)", r.age >= -1 && r.age < 50, `${r.age.toFixed(2)} ms`);
  check("(on the page clock it would be an hour in the future)", r.pageAge < -TRACE_MS, `${r.pageAge.toFixed(0)} ms`);
}

console.log("\nthe real hook: clocks agree (a freshly loaded page)");
{
  const r = await newestAge(0);
  check("newest point drawn at 'now' (age within 0–50 ms)", r.age >= -1 && r.age < 50, `${r.age.toFixed(2)} ms`);
  check("traceNow within 2 ms of the page clock", Math.abs(r.age - r.pageAge) < 2, `${(r.age - r.pageAge).toFixed(3)} ms`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
