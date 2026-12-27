// display-hook-test.js — drives the REAL useAudioPipeline hook
// (handleAnalysisResult with the real pitchGate / pitchSmoothing /
// pitchPaintGate) frame by frame, so a change to the hook's wiring of the
// display chain is caught here and not only by the session-oracle replay.
// The paint-gate test's chain() is a hand-written copy of that wiring;
// review of bd89dc1 showed mutations of the hook itself (unconditional
// median restart, dropping the raw-agreement argument) passed it.
//
// Loads the hook in Node with the session oracle's module hooks: "react"
// -> scripts/session-oracle/lib/react-mock.mjs (a single-render mock whose
// refs/state stay alive), extensionless imports -> .js/.jsx.
// measurements/pitch-display-reacquire-2026-10-04.md §10.
//
// Usage: node tests/audio/display-hook-test.js

import { register } from "node:module";

register(new URL("../../scripts/session-oracle/lib/hooks.mjs", import.meta.url));
const { M } = await import(new URL("../../scripts/session-oracle/lib/react-mock.mjs", import.meta.url).href);
const HOOK = new URL("../../src/audio/useAudioPipeline.js", import.meta.url).href;
const { createHopPairing } = await import(new URL("../../src/audio/hopPairing.js", import.meta.url).href);
const { nextPost } = await import(new URL("../../src/audio/earlyTip.js", import.meta.url).href);

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}${detail ? `  (${detail})` : ""}`); }
}

// One fresh hook instance per sequence (module re-evaluated, so no state
// leaks between cases). Inputs per frame: a number = fresh detection (loud,
// confidence 0.8); "q" = quiet pitchless frame (-70 dB); "l" = loud
// pitchless frame (-38 dB, the pitch-hold bridge). Returns the value the
// trace painted on each frame (0 = gap); "w" = the pitch message is late.
let gen = 0;
// onFrame(newest trace entry, { x, tip, recorded, trace }) sees more of each frame;
// { early } = the next frame's pitch comes with this one (audio/earlyTip.js).
async function run(seq, { onFrame = null, early = false } = {}) {
  M.refs = []; M.effects = []; M.state = null;
  const mod = await import(`${HOOK}?g=${++gen}`);
  const api = mod.useAudioPipeline();
  for (const e of M.effects) { try { e(); } catch { /* effects that need a DOM */ } }
  const latest = M.refs.find((r) => r.current && typeof r.current === "object" &&
    "pitch" in r.current && "ts" in r.current && "confidence" in r.current && "voiced" in r.current);
  const har = M.refs.find((r) => typeof r.current === "function" && r.current.name === "handleAnalysisResult");
  if (!latest || !har) throw new Error("hook refs not found — did useAudioPipeline's ref layout change?");
  let t = 1e6, recorded = null;
  api.frameCallbackRef.current = (f) => { recorded = f; };
  return seq.map((x, i) => {
    t += 25;
    let intensity, pitch = null, confidence;
    if (x === "w" || x === "W") { // this frame's pitch message has not come: the last one stays, already used (audio/hopPairing.js)
      if (x === "W") t += 275; // ... after a hole in the sound
      har.current({ intensity: -28, formants: null, spectralTilt: null, hnr: null, cpp: null, absoluteTime: t });
      const e = api.pitchTraceRef.current.at(-1);
      onFrame?.(e, { x, tip: api.pitchTipRef.current, recorded, trace: api.pitchTraceRef.current });
      return e.pitch ?? 0;
    }
    if (typeof x === "number") { intensity = -28; pitch = x; confidence = 0.8; }
    else if (x === "q") { intensity = -70; confidence = 0.2; }
    else { intensity = -38; confidence = 0.3; }
    latest.current = { pitch, confidence, voiced: pitch !== null, ts: t, early: early && typeof seq[i + 1] === "number" ? seq[i + 1] : null };
    har.current({ intensity, formants: null, spectralTilt: null, hnr: null, cpp: null, absoluteTime: t });
    const trace = api.pitchTraceRef.current;
    const e = trace[trace.length - 1];
    onFrame?.(e, { x, tip: api.pitchTipRef.current, recorded, trace });
    return e && e.time === Math.round(t) && e.pitch !== null ? e.pitch : 0;
  });
}

const rep = (v, n) => Array(n).fill(v);
const st = (f, s) => f * Math.pow(2, s / 12);
const firstIndex = (arr, pred) => arr.findIndex(pred);
const near = (a, b) => Math.abs(a - b) < 1e-6;

console.log("register switch after a short gap (re-acquisition)");
for (const [label, from, to] of [["up 110→225", 110, 225], ["down 225→110", 225, 110], ["up 11 st", 110, st(110, 11)]]) {
  for (const g of ["q", "l"]) {
    const out = (await run([...rep(from, 30), g, g, ...rep(to, 12)])).slice(32);
    const i = firstIndex(out, (v) => near(v, to));
    check(`${label} after 2×${g === "q" ? "quiet" : "held"} gap paints by the 4th frame and stays`,
      i >= 0 && i <= 3 && out.slice(i).every((v) => near(v, to)), out.map((v) => Math.round(v)).join(","));
  }
}

console.log("\nregister switch inside a word (no gap)");
{
  const out = (await run([...rep(110, 30), ...rep(225, 12)])).slice(30);
  const i = firstIndex(out, (v) => near(v, 225));
  // The median-3 still shows the old register on the first new frame
  // (index 0); the smoothed value turns on index 1, and EXCURSION_SUSTAIN 7
  // accepts the 7th off-level smoothed frame (index 7). Index 8 would mean
  // the mid-word wait regressed to 8 frames.
  check("mid-word switch paints after the 7-frame off-level wait (index 7)", i === 7, out.map((v) => Math.round(v)).join(","));
}

console.log("\none-frame flips and outliers after a short gap never paint");
for (const g of ["q", "l"]) {
  const gl = g === "q" ? "quiet" : "held";
  for (const [name, word, blip] of [["octave-up flip", 110, 220], ["octave-down flip", 225, 112.5], ["on-level outlier 150", 110, 150], ["on-level outlier 165", 110, 165]]) {
    const out = (await run([...rep(word, 30), g, g, blip, ...rep(word, 8)])).slice(32);
    check(`${name} after 2×${gl} gap is never painted`, out.every((v) => !near(v, blip)), out.map((v) => Math.round(v)).join(","));
  }
}

console.log("\nshort octave lock right after a gap never anchors the display");
for (const g of ["q", "l"]) {
  const gl = g === "q" ? "quiet" : "held";
  // A 3-frame lock restarts the median on the locked value, so the 4th
  // smoothed frame is still the lock while the raw pitch is already back:
  // only the raw-agreement check (push(..., { raw })) keeps the gate from
  // accepting the lock as a new register.
  for (const [name, word, lock] of [["octave-up lock", 110, 220], ["octave-down lock", 225, 112.5]]) {
    const out = (await run([...rep(word, 30), g, g, lock, lock, lock, ...rep(word, 10)])).slice(32);
    check(`3-frame ${name} after 2×${gl} gap is never painted`, out.every((v) => !near(v, lock)), out.map((v) => Math.round(v)).join(","));
  }
}

console.log("\nevery painted value is a real detection (random sequences)");
{
  // Deterministic LCG; words at a few registers, 1-5 frame quiet/held gaps,
  // 1-3 frame octave and x1.5 blips. The df497b9 median restart painted
  // averages of two detections here; the trace must only ever show a value
  // the worker actually posted.
  let seed = 12345;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  let bad = 0, paintedTotal = 0, example = "";
  for (let s = 0; s < 80; s++) {
    const seq = [];
    let f = pick([110, 130, 220, 250]);
    for (let w = 0; w < 6; w++) {
      const len = 6 + Math.floor(rnd() * 20);
      for (let k = 0; k < len; k++) {
        const r = rnd();
        if (r < 0.06) seq.push(f * pick([2, 0.5, 1.5]));
        else seq.push(f * Math.pow(2, (rnd() - 0.5) * 0.4 / 12));
      }
      const gl = 1 + Math.floor(rnd() * 5), gk = pick(["q", "l"]);
      for (let k = 0; k < gl; k++) seq.push(gk);
      if (rnd() < 0.5) f = pick([110, 130, 220, 250]);
    }
    const posted = seq.filter((x) => typeof x === "number");
    const out = await run(seq);
    for (const v of out) {
      if (v === 0) continue;
      paintedTotal++;
      if (!posted.some((p) => near(p, v))) { bad++; if (!example) example = `seq ${s}: painted ${v.toFixed(2)}`; }
    }
  }
  check(`no painted value outside the posted detections (${paintedTotal} painted frames)`, bad === 0 && paintedTotal > 1000, example);
}

console.log("\nheld values are marked on the trace (components/pitchLine.js draws them as links)");
{
  const marks = async (seq, opt) => { const out = []; await run(seq, { ...opt, onFrame: (e, more) => out.push({ ...e, ...more }) }); return out; };
  const show = (out) => out.map((e) => (e.pitch === null ? "." : `${Math.round(e.pitch)}${e.held ? "h" : ""}`)).join(" ");
  for (const [g, name] of [["l", "loud"], ["q", "quiet"]]) {
    const out = (await marks([...rep(120, 10), g, g, 120, 120, 120])).slice(8);
    check(`readings plain, a 2-frame ${name} dropout held at the last value`, show(out) === "120 120 120h 120h 120 120 120", show(out));
  }
  // After a gap the median still answers with a value from before it: no
  // reading of that frame, although the detector heard something.
  let out = (await marks([...rep(120, 10), ...rep("l", 4), 135, 135, 135, 135])).slice(9);
  check("the old value on the first detection after the gap is held too", show(out) === "120 120h 120h 120h 120h 120h 135 135 135", show(out));
  out = (await marks([...rep(120, 10), "l", 135, 135, 135])).slice(9);
  check("after a single dropped frame it is the median's ordinary lag: not held", show(out) === "120 120h 120 135 135", show(out));
  out = (await marks([118, 119, ...rep(120, 8), 118, 122, "l", "l", 120, 121])).slice(9);
  check("a first detection the median lets through is a reading", !out.at(-2).held && out.at(-2).pitch === 120, show(out));
  out = (await marks([...rep(110, 20), "l", "l", ...rep(225, 8)])).slice(20);
  check("a new register is never marked held", out.some((e) => e.pitch === 225) && out.every((e) => !e.held || e.pitch === 110), show(out));
  out = await marks([...rep(120, 10), ...rep("l", 30)]);
  check("the hold ends after 400 ms", out.filter((e) => e.held).length === 16 && out.at(-1).pitch === null, show(out));

  const rec = await marks([...rep(120, 10), "l", "l", 135, 135]);
  check("the recorded frames know nothing of it: a held frame is unvoiced, the rest as before",
    rec.every((e) => !("held" in e.recorded)) && rec[10].recorded.voiced === false && rec[10].recorded.f0 === null && rec[12].recorded.voiced && rec[12].recorded.f0 === 120);

  out = await marks([...rep(120, 10), "l", "l", 135, 135, 135], { early: true });
  check("the line's tip: none while the next frame will still show the old value",
    out[11].tip === null && out[12].tip?.pitch === 135 && out[8].tip?.pitch === 120, JSON.stringify([out[8].tip, out[11].tip, out[12].tip]));

  out = await marks(rep(150, 700));
  const kept = out.at(-1).trace, span = kept.at(-1).time - kept[0].time;
  check("the trace keeps two holds more than the 15 s the graph shows", span >= 15800 && span <= 16000, `${span} ms`);

  // Random speech-like sequences: a plain value is a detection made since the
  // last gap of 2+ frames; everything else is marked.
  let seed = 99, plain = 0, held = 0, wrong = 0, unmarked = 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let s = 0; s < 60; s++) {
    const seq = []; let f = 100 + 150 * rnd();
    while (seq.length < 200) {
      for (let k = 3 + Math.floor(rnd() * 15); k > 0; k--) seq.push(f *= 2 ** ((rnd() - 0.5) / 12));
      for (let k = 1 + Math.floor(rnd() * 5); k > 0; k--) seq.push(rnd() < 0.5 ? "l" : "q");
      f *= 2 ** ((rnd() - 0.5) * 6 / 12);
    }
    let since = [], gap = 0;
    await run(seq, { onFrame: (e, { x }) => {
      if (typeof x === "number") { if (gap >= 2) since = []; gap = 0; since.push(x); } else gap++;
      if (e.pitch === null) return;
      if (e.held) { held++; if (typeof x === "number" && e.pitch === x) wrong++; return; }
      plain++;
      if (typeof x !== "number") unmarked++;
      else if (!since.some((v) => near(v, e.pitch)) && since.length < 2) unmarked++;
    } });
  }
  check(`random sequences: ${plain} plain and ${held} held points, each marked right`, wrong === 0 && unmarked === 0 && plain > 5000 && held > 1000, `${wrong} readings marked held, ${unmarked} held not marked`);
}

console.log("\na pitch message that comes late is no dropout of the voice");
{
  const marks = async (seq) => { const out = []; await run(seq, { onFrame: (e) => out.push(e) }); return out; };
  const show = (out) => out.map((e) => (e.pitch === null ? "." : `${Math.round(e.pitch)}${e.held ? "h" : ""}`)).join(" ");
  let out = (await marks([...rep(120, 10), "w", 121, "w", "w", 122, "w", "w", "w", 123, 124])).slice(9);
  check("one to three frames without a message, between readings: readings", out.every((e) => e.pitch !== null && !e.held), show(out));
  out = (await marks([...rep(120, 10), ...rep("w", 6), 135, 135, 135])).slice(9);
  check("a worker silent for longer has stalled: held from the fourth frame on", show(out) === "120 120 120 120 120h 120h 120h 120h 135 135", show(out));
  out = (await marks([...rep(120, 10), "l", "w", "w", 135, 135, 135])).slice(9);
  check("the last message said \"no pitch\": held while the next is late too", show(out) === "120 120h 120h 120h 120h 135 135", show(out));
  out = (await marks([...rep(120, 10), "W", 120, 120])).slice(9);
  check("a last message older than 250 ms says nothing about now: held", show(out) === "120 120h 120 120", show(out));

  // The REAL hop pairing before the hook, on a simulated clock: a voice the
  // detector hears in every frame but for a dropout of six; only the messages are
  // late. latency(k) ms after the chunk; buffer = ms of audio per capture buffer.
  const late = async (latency, buffer) => {
    M.refs = []; M.effects = []; M.state = null;
    const api = (await import(`${HOOK}?g=${++gen}`)).useAudioPipeline();
    for (const e of M.effects) { try { e(); } catch { /* DOM-only effects */ } }
    const latest = M.refs.find((r) => r.current && typeof r.current === "object" && "pitch" in r.current && "ts" in r.current && "confidence" in r.current && "voiced" in r.current);
    const har = M.refs.find((r) => typeof r.current === "function" && r.current.name === "handleAnalysisResult");
    let clock = 0, noPost = 0, id = 0; const queue = [], dropped = (k) => k >= 200 && k < 206;
    const at = (t, fn) => { const e = { t, fn, id: ++id }; queue.push(e); return e; };
    const P = createHopPairing({
      now: () => clock, setTimer: (fn, ms) => at(clock + ms, fn), clearTimer: (e) => { e.off = true; }, foretell: (p) => nextPost(p, 1e6 + clock),
      release: (t, post, info) => { if (post) { latest.current = post; if (!info.own) post.early = null; } else noPost++; har.current({ intensity: -28, formants: null, spectralTilt: null, hnr: null, cpp: null, absoluteTime: 1e6 + t }); },
    });
    let free = 0; const hz = (k) => (dropped(k) ? null : 200 + 2 * Math.sin(k / 6));
    for (let k = 1; k <= 400; k++) {
      const t = 25 * k, came = Math.ceil(t / buffer) * buffer; free = Math.max(came + latency(k), free + 0.1);
      at(came, () => P.frame(t, t)); at(free, () => P.post(t, { pitch: hz(k), confidence: hz(k) ? 0.8 : 0.2, voiced: !!hz(k), ts: 1e6 + clock, early: hz(k + 1), vadVoice: true, vadP: 1 }));
    }
    while (queue.length) { queue.sort((a, b) => a.t - b.t || a.id - b.id); const e = queue.shift(); if (!e.off) { clock = Math.max(clock, e.t); e.fn(); } }
    const pts = api.pitchTraceRef.current.filter((p) => p.pitch !== null), near200 = (p) => p.time - 1e6 >= 190 * 25 && p.time - 1e6 <= 212 * 25;
    return { noPost, wrong: pts.filter((p) => p.held && !near200(p)).length, dropout: pts.filter((p) => p.held && near200(p)).length };
  };
  let seed = 3; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (const [name, latency, buffer] of [["in time", () => 3, 25], ["15 to 35 ms late", () => 15 + 20 * rnd(), 25], ["25 ms late, 40 ms audio buffers (phones)", () => 25, 40], ["15 to 55 ms late", () => 15 + 40 * rnd(), 25]]) {
    const r = await late(latency, buffer);
    check(`${name}: ${r.noPost} of 400 frames without a message, none of them held; a real dropout is`, r.wrong === 0 && r.dropout >= 2 && (name === "in time" ? r.noPost < 5 : r.noPost > 40), JSON.stringify(r));
  }
}

console.log("\ntrace notification (the hook notifies PitchTrace's redraw scheduler on append / reset)");
{
  M.refs = []; M.effects = []; M.state = null;
  const mod = await import(`${HOOK}?g=${++gen}`);
  const api = mod.useAudioPipeline();
  for (const e of M.effects) { try { e(); } catch { /* effects that need a DOM */ } }
  const latest = M.refs.find((r) => r.current && typeof r.current === "object" &&
    "pitch" in r.current && "ts" in r.current && "confidence" in r.current && "voiced" in r.current);
  const har = M.refs.find((r) => typeof r.current === "function" && r.current.name === "handleAnalysisResult");
  let calls = 0;
  const lens = [];
  const unsub = api.subscribeTrace(() => { calls++; lens.push(api.pitchTraceRef.current.length); });
  let t = 2e6;
  const frames = [...rep(150, 10), ...rep("q", 6), ...rep(300, 6), ...rep("l", 3)];
  for (const x of frames) {
    t += 25;
    const pitch = typeof x === "number" ? x : null;
    latest.current = { pitch, confidence: pitch ? 0.8 : 0.2, voiced: pitch !== null, ts: t };
    har.current({ intensity: x === "q" ? -70 : pitch ? -28 : -38, formants: null, spectralTilt: null, hnr: null, cpp: null, absoluteTime: t });
  }
  check("subscribers are notified once per analysis frame, after the append",
    calls === frames.length && lens.every((n) => n > 0), `${calls} calls for ${frames.length} frames`);
  unsub();
  t += 25;
  har.current({ intensity: -70, formants: null, spectralTilt: null, hnr: null, cpp: null, absoluteTime: t });
  check("unsubscribe stops notifications", calls === frames.length);
  // Node drivers (session oracle, steadiness hook-check) read the hook's one
  // state object through this mock: the trace notifier must not add state.
  check("the hook keeps a single useState (its readout state)", M.state && typeof M.state === "object" && "steadiness" in M.state && "status" in M.state);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
