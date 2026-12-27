// early-tip-test.js — the pitch line's tip (src/audio/earlyTip.js) shows exactly the point the next frame
// draws, and nothing else changes (measurements/early-tip-2026-12-15.md).
//
//   node tests/audio/early-tip-test.js
import { readFileSync } from "node:fs";
import { createPathTracker, createHarmonicVoicingGuard } from "../../src/dsp/boersma-ac.js";
import { createPaintGate } from "../../src/audio/pitchPaintGate.js";
import { createSmoothingGapTracker, smoothingBufferFor, pushAndMedianPitch } from "../../src/audio/pitchSmoothing.js";
import { earlyTip, nextPost } from "../../src/audio/earlyTip.js";
import { createHopPairing } from "../../src/audio/hopPairing.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name}${detail ? `  (${detail})` : ""}`); }
}
let seed = 5; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

console.log("the tracker's settled()");
{
  const t = createPathTracker(); let told, right = 0, wrong = 0, open = 0;
  for (let k = 0; k < 20000; k++) {
    const f = 120 * 2 ** (Math.sin(k / 40) / 2), voiced = k % 60 < 45;
    const c = [f, f * 2, f / 2].map((freq) => ({ freq: freq * (1 + 0.01 * rnd()), strength: (voiced ? 0.6 : 0.2) + 0.5 * rnd() })).sort((a, b) => b.strength - a.strength);
    const out = t.emit({ voiced: c, unvoicedStrength: 0.5 + 0.4 * rnd() });
    if (k > 3) { if (told === undefined) open++; else if (told === out) right++; else wrong++; }
    told = t.settled();
  }
  check("what it tells is what comes out next, every time", wrong === 0 && right > 5000, `${right} right, ${wrong} wrong`);
  check("... and it keeps quiet when the paths disagree", open > 500, String(open));
  const one = createPathTracker({ lookback: 1 }); one.emit({ voiced: [{ freq: 100, strength: 1 }], unvoicedStrength: 0 }); one.emit({ voiced: [{ freq: 100, strength: 1 }], unvoicedStrength: 0 });
  check("no answer for another look-back than 2", one.settled() === undefined);
}

console.log("\nreading ahead leaves no trace");
{
  const noise = () => Float32Array.from({ length: 1280 }, () => rnd() - 0.5);
  const a = createHarmonicVoicingGuard(), b = createHarmonicVoicingGuard(); let same = true, told = true;
  for (let i = 0; i < 40; i++) { const x = noise(), p = a.peek(x, 150, 16000), va = a.check(x, 150, 16000), vb = b.check(x, 150, 16000); same &&= va === vb; told &&= p === va; }
  check("harmonic guard: peek() = the next check(), which is unchanged by it", same && told);

  // the hook's smoothing and paint gate, with words, gaps, held frames and register jumps
  const make = () => ({ smooth: [], gap: createSmoothingGapTracker(), gate: createPaintGate() });
  const A = make(), B = make(); let differ = 0, tips = 0, broken = 0, f = 150;
  const step = (S, p, held) => {
    const after = S.gap.frame(p > 0);
    if (p > 0) { S.smooth = smoothingBufferFor(S.smooth, p, after); return S.gate.push(pushAndMedianPitch(S.smooth, p), { fresh: true, raw: p }) ? [...S.smooth].sort((x, y) => x - y)[S.smooth.length >> 1] : 0; }
    if (held && S.smooth.length) { const m = [...S.smooth].sort((x, y) => x - y)[S.smooth.length >> 1]; return S.gate.push(m, { fresh: false }) ? m : 0; }
    S.gate.resetSegment(); return 0;
  };
  const seq = Array.from({ length: 8000 }, (_, k) => { if (k % 97 === 0) f = [110, 150, 220, 300][Math.floor(rnd() * 4)]; return k % 37 < 30 || rnd() < 0.1 ? f * (1 + 0.04 * rnd()) * (rnd() < 0.03 ? 2 : 1) : 0; });
  for (let k = 0; k + 1 < seq.length; k++) {
    const x = step(A, seq[k], k % 3), y = step(B, seq[k], k % 3);
    if (x !== y) differ++;
    const tip = earlyTip(seq[k + 1] > 0 ? seq[k + 1] : null, A);
    const next = { smooth: [...B.smooth], gap: B.gap, gate: B.gate };
    if (tip !== null) { tips++; const buf = smoothingBufferFor(next.smooth, seq[k + 1], B.gap.peek()); if (pushAndMedianPitch([...buf], seq[k + 1]) !== tip) broken++; }
  }
  check("smoothing and paint gate: the same with and without reading ahead", differ === 0, String(differ));
  check("the tip is the next smoothed value", tips > 3000 && broken === 0, `${tips} tips, ${broken} off`);
  check("no early pitch, no tip", earlyTip(null, A) === null && earlyTip(0, A) === null);
}

console.log("\na late post: its pitch from the one before");
{
  let now = 0, timer = null; const out = [];
  const P = createHopPairing({ now: () => now, setTimer: (fn, ms) => (timer = { fn, at: now + ms }), clearTimer: () => { timer = null; }, foretell: (p) => nextPost(p, now), release: (f, post, info) => out.push({ f, post, own: info.own }) });
  const at = (t) => { while (timer && timer.at <= t) { const x = timer; timer = null; now = x.at; x.fn(); } now = t; };
  const post = (k, early) => ({ k, pitch: 100 + k, early, confidence: 0.9, voiced: true, vadVoice: true });
  at(0); P.frame(1, 1); at(2); P.post(1, post(1, 102));
  at(25); P.frame(2, 2); at(49); P.post(2, post(2, 103)); // 24 ms late: after the 20 ms wait
  at(50); P.frame(3, 3); at(52); P.post(3, post(3, null));
  at(75); P.frame(4, 4); at(99); P.post(4, post(4, null)); at(100); P.frame(5, 5); at(200);
  check("the frame gets the foretold pitch", out[1].post?.pitch === 102 && !out[1].own && out[1].post.early === null && out[1].post.vadVoice === true);
  check("the late post is not used a second time", out[2].own && out[2].post.k === 3);
  check("nothing foretold: no new detection, and the late post goes to the next frame", out[3].post === null && out[4].post?.k === 4);
}

console.log("\nwiring");
{
  const src = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), "utf8");
  const hook = src("audio/useAudioPipeline.js"), trace = src("components/PitchTrace.jsx");
  check("the hook sets the tip after the frame's point and clears it first", /pitchTipRef\.current = null;[\s\S]*if \(!vadHide && !repeat\) \{\s*const tip = earlyTip\(/.test(hook));
  check("only the trace reads it", (hook.match(/pitchTipRef\.current = /g) ?? []).length === 3 && !/pitchTipRef\.current(?! = )/.test(hook) && !/pitchTipRef/.test(src("components/CueStrip.jsx")));
  check("the trace draws it only for the newest point", /pitchTipRef\?\.current\?\.after === last\.time/.test(trace));
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
