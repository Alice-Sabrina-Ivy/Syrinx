// resonance-trace-model-test.js — the Dashboard's resonance graph buffer
// (src/components/resonanceTraceModel.js): a point is where the cue strip's
// resonance thumb was (axisPos with the clamp, dotOpacity), gaps where no
// thumb shows, a 15 s window, and listeners only while something visible is
// in it (no animation-frame loop on an empty graph).
//
// Usage: node tests/audio/resonance-trace-model-test.js

import { createResonanceTrace, RESONANCE_TRACE_MS } from "../../src/components/resonanceTraceModel.js";
import { axisPos, dotOpacity } from "../../src/components/cueStripModel.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}${detail ? `  (${detail})` : ""}`); }
}

console.log("points follow the thumb");
{
  const t = createResonanceTrace();
  t.push({ time: 0, state: "live", value: 0.8 });
  t.push({ time: 250, state: "holding", value: 0.8 });
  t.push({ time: 500, state: "idle", value: 0.8 });
  t.push({ time: 750, state: "warming", value: null });
  t.push({ time: 1000, state: "live", value: 5, clamp: 1 });
  t.push({ time: 1250, state: "narrowband", value: 0.4 });
  const [live, held, idle, warm, beyond, narrow] = t.points;
  check("live: the meter's position, full opacity", live.x === axisPos("resonance", 0.8).x && live.opacity === dotOpacity("live") && live.opacity === 1);
  check("holding: same position, the thumb's dimmed opacity", held.x === live.x && held.opacity === dotOpacity("holding"));
  check("idle: a gap even with a value", idle.x === null);
  check("warming: a gap", warm.x === null);
  check("beyond the scale: pinned at the brighter end", beyond.x === 1 && beyond.beyond === 1);
  check("phone-quality audio: a gap", narrow.x === null);
  for (const s of ["live", "holding", "settling", "sustained", "idle", "warming", "starting", "paused", "narrowband", "unavailable", "reload", "restarting"]) {
    const u = createResonanceTrace();
    u.push({ time: 0, state: s, value: 0.5 });
    if ((u.points[0].x !== null) !== (dotOpacity(s) !== null)) check(`state ${s}: a point exactly when the thumb shows`, false);
  }
  check("every state: a point exactly when the thumb shows", true);
}

console.log("\nthe 15 s window");
{
  const t = createResonanceTrace();
  for (let i = 0; i <= 80; i++) t.push({ time: i * 250, state: "live", value: 0.5 });
  const oldest = t.points[0].time, newest = t.points[t.points.length - 1].time;
  check("keeps 15 s", newest - oldest === RESONANCE_TRACE_MS, `${oldest}…${newest}`);
}

console.log("\nlisteners");
{
  const t = createResonanceTrace();
  let n = 0;
  const off = t.subscribe(() => n++);
  for (let i = 0; i < 8; i++) t.push({ time: i * 250, state: "idle", value: null });
  check("nothing visible yet: no notifications", n === 0, String(n));
  t.push({ time: 2000, state: "live", value: 0.5 });
  check("a visible point notifies", n === 1, String(n));
  let time = 2000;
  for (; time < 2000 + RESONANCE_TRACE_MS; time += 250) t.push({ time: time + 250, state: "idle", value: null });
  const before = n;
  t.push({ time: time + 500, state: "idle", value: null });
  t.push({ time: time + 750, state: "idle", value: null });
  check("notifies while the point scrolls across, then stops", before > 50 && n === before, `${before} → ${n}`);
  t.setMeta({ bands: null, highlight: null, startX: 0.4 });
  check("a meta change notifies", n === before + 1);
  t.setMeta({ bands: null, highlight: null, startX: 0.4 });
  check("an unchanged meta does not", n === before + 1);
  off();
  t.push({ time: time + 1000, state: "live", value: 0.5 });
  check("unsubscribe stops it", n === before + 1);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
