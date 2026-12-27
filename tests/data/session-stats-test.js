// session-stats-test.js — computeSummaryStats (src/utils/sessionStats.js).
// Plain Node script: prints pass/fail per check, exits non-zero on failure.
//
//   node tests/data/session-stats-test.js

import { computeSummaryStats, isCounted, levelsByDetector } from "../../src/utils/sessionStats.js";
import { pitchLevels } from "../../src/utils/pitchLevel.js";
import { sessionReadersNote } from "../../src/utils/pitchReaderSetting.js";
import { readFileSync } from "node:fs";

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}
const near = (a, b, tol = 1e-9) => a != null && b != null && Math.abs(a - b) <= tol;

const frame = (f0, extra = {}) => ({
  voiced: f0 !== null, f0, f1: 500, f2: 1800, f3: 2700,
  intensity: -30, spectralTilt: 5, hnr: 15, ...extra,
});

// 1. Stray detector-limit excursions don't define the range.
{
  const frames = [];
  for (let i = 0; i < 980; i++) frames.push(frame(190 + (i % 21))); // 190..210 Hz
  for (let i = 0; i < 10; i++) frames.push(frame(75));              // octave-down strays
  for (let i = 0; i < 10; i++) frames.push(frame(400));             // octave-up strays
  const s = computeSummaryStats(frames);
  check("range ignores 2 % detector-limit strays (low)", s.pitchRangeLow >= 190 && s.pitchRangeLow < 192, `low=${s.pitchRangeLow}`);
  check("range ignores 2 % detector-limit strays (high)", s.pitchRangeHigh > 208 && s.pitchRangeHigh <= 210, `high=${s.pitchRangeHigh}`);
}

// 2. Percentiles on a known uniform set: 101 values 100..300 step 2 →
//    linear-interpolated p5 = 110, p95 = 290.
{
  const frames = [];
  for (let i = 0; i <= 100; i++) frames.push(frame(100 + 2 * i));
  frames.reverse(); // order-independent
  const s = computeSummaryStats(frames);
  check("p5 of uniform 100..300", near(s.pitchRangeLow, 110), `low=${s.pitchRangeLow}`);
  check("p95 of uniform 100..300", near(s.pitchRangeHigh, 290), `high=${s.pitchRangeHigh}`);
  check("range fields are numbers, low <= high", typeof s.pitchRangeLow === "number" && s.pitchRangeLow <= s.pitchRangeHigh);
}

// 3. Edge cases: empty, single voiced frame, all unvoiced.
{
  const empty = computeSummaryStats([]);
  check("empty session → null range", empty.pitchRangeLow === null && empty.pitchRangeHigh === null);
  const one = computeSummaryStats([frame(null), frame(222), frame(null)]);
  check("single voiced frame → low = high = its f0", one.pitchRangeLow === 222 && one.pitchRangeHigh === 222);
  const unvoiced = computeSummaryStats([frame(null), { ...frame(180), voiced: false }]);
  check("unvoiced frames excluded", unvoiced.pitchRangeLow === null && unvoiced.avgF0 === null);
}

// 4. Other stats keep their definitions (mean / median / sample stdev /
//    time-in-target / voiced duration).
{
  const f0s = [150, 170, 200, 260, 300];
  // 2 s apart, so each frame's pitch level (running 1.5 s median) is itself.
  const s = computeSummaryStats([...f0s.map((f, i) => frame(f, { timestampMs: i * 2000 })), frame(null)],
    { directionLog: [{ atMs: 0, direction: "feminine" }] });
  const mean = f0s.reduce((a, b) => a + b, 0) / f0s.length;
  const sd = Math.sqrt(f0s.reduce((a, v) => a + (v - mean) ** 2, 0) / (f0s.length - 1));
  check("avgF0 unchanged (mean)", near(s.avgF0, mean));
  check("medianF0 unchanged", s.medianF0 === 200);
  check("pitchStdev unchanged (sample stdev)", near(s.pitchStdev, sd));
  check("pctTimeInPitchTarget vs the feminine target (165–255 Hz only: 170 / 200 in, 260 / 300 past the band off → 2 of 5)", s.pctTimeInPitchTarget === 40);
  check("no resonance (F2) target any more", s.pctTimeInResonanceTarget === null);
  const noDir = computeSummaryStats(f0s.map((f) => frame(f)));
  check("no direction log → no time-in-target (never assumed)",
    noDir.pctTimeInPitchTarget === null && noDir.pctTimeInResonanceTarget === null);
  // (direction-aware targets: tests/data/training-direction-test.js)
  check("voicedDurationSeconds unchanged (25 ms/frame)", s.voicedDurationSeconds === Math.round((5 * 25) / 1000));
}

// 5. Long session: no spread/arg-count overflow, stays fast.
{
  const frames = new Array(400000);
  for (let i = 0; i < frames.length; i++) frames[i] = frame(120 + (i % 200));
  const t0 = Date.now();
  const s = computeSummaryStats(frames);
  const ms = Date.now() - t0;
  check("400k voiced frames computes", s.pitchRangeLow != null && s.pitchRangeHigh != null, `${ms} ms`);
}

// Two pitch detectors in one session: no figure mixes them.
{
  const f = (f0, i, detector) => frame(f0, { timestampMs: i * 25, ...(detector ? { detector } : {}) });
  const old = Array.from({ length: 400 }, (_, i) => f(100, i)), other = Array.from({ length: 600 }, (_, i) => f(200, 400 + i, "net"));
  const log = { directionLog: [{ atMs: 0, direction: "feminine" }] };
  const s = computeSummaryStats([...old, ...other], log), alone = computeSummaryStats(other, log);
  check("the detector with the most voiced frames gives every figure", s.detector === "net" && s.avgF0 === 200 && s.medianF0 === 200 && s.pitchStdev === 0 && s.pitchRangeLow === 200 && s.pctTimeInPitchTarget === 100 && s.pctVoicedWithPitchTarget === 100);
  check("... as if the others were not there, but for the voiced duration", s.voicedDurationSeconds === 25 && JSON.stringify({ ...s, voicedDurationSeconds: 15, detectorPct: 100 }) === JSON.stringify(alone));
  check("frames without a detector are the autocorrelation detector's", computeSummaryStats(old).detector === "ac" && computeSummaryStats([...old, f(300, 400, "ac")]).pitchRangeHigh === 100);
  check("a session without voice", computeSummaryStats([frame(null, { detector: "net" })]).detector === "ac");
  // ... and History says that the figures are of a part only
  const nearly = computeSummaryStats([...other, f(100, 2000)]), note = sessionReadersNote(s), card = readFileSync(new URL("../../src/components/SessionHistory.jsx", import.meta.url), "utf8");
  check("the share of the voiced time the figures are from: never 100 with two detectors, none without voice", s.detectorPct === 60 && alone.detectorPct === 100 && nearly.detectorPct === 99 && computeSummaryStats([]).detectorPct === null);
  check("the card says so in words, and nothing for one detector or an older session", /new network's part, 60 % of the voiced time/.test(note) && [alone, computeSummaryStats([]), { detector: "net" }, {}].every((x) => sessionReadersNote(x) === null) && /sessionReadersNote\(session\) && <p/.test(card), note);
  // History's levels: each detector's own, and for the one the figures come from the same as they were judged on.
  const levels = levelsByDetector([...old, ...other]);
  check("the pitch level never mixes detectors, not even right after a change", levels.slice(0, 400).every((v) => v === 100) && levels.slice(400).every((v) => v === 200));
  const turns = Array.from({ length: 80 }, (_, i) => f(i % 20 < 10 ? 100 : 200, i, i % 20 < 10 ? undefined : "net"));
  check("... with changes back and forth", levelsByDetector(turns).every((v, i) => v === turns[i].f0));
  check("one detector: the levels as before", JSON.stringify(levelsByDetector(old)) === JSON.stringify(pitchLevels(old, (x) => x.timestampMs, (x) => x.f0)));
}

// What the page hid (voiceGate "hidden": no voice, or the room's own tone) is in no figure.
{
  const at = (f0, i, more) => frame(f0, { timestampMs: i * 25, painted: true, ...more }), log = { directionLog: [{ atMs: 0, direction: "feminine" }] };
  const voice = Array.from({ length: 400 }, (_, i) => at(200 + (i % 9), i, { voiceGate: "voice", detector: "net" }));
  const room = Array.from({ length: 700 }, (_, i) => at(110, 400 + i, { voiceGate: "hidden", painted: false, detector: i % 2 ? "net" : undefined, f1: 300, f2: 900, hnr: 30, spectralTilt: 20 }));
  const s = computeSummaryStats([...voice, ...room], log), alone = computeSummaryStats(voice, log), all = [...voice, ...room], before = JSON.stringify(all);
  check("hidden moments change no figure, whichever detector they are from", JSON.stringify(s) === JSON.stringify(alone) && s.avgF0 > 200 && s.voicedDurationSeconds === 10 && s.pctTimeInPitchTarget === 100 && s.detectorPct === 100, `${s.avgF0} Hz, ${s.voicedDurationSeconds} s`);
  const free = (code) => computeSummaryStats(all.map((f) => ({ ...f, voiceGate: code })), log);
  check("the filter off (\"novoice\") or no decision: everything counts, as before", [free("novoice"), free()].every((x) => x.voicedDurationSeconds === 28 && x.avgF0 < 161));
  check("creak that is drawn, a frame only the earlier detector's paint gate left out: they count", isCounted(at(55, 0, { voiceGate: "voice" })) && isCounted(at(200, 0, { voiceGate: "voice", painted: false })) && isCounted(at(200, 0, { painted: false })));
  const held = Array.from({ length: 400 }, (_, i) => at(230, 400 + i, { voiceGate: "held", detector: "net", f1: 300, f2: 900, f3: 2000, hnr: 30, spectralTilt: 20 })), withHeld = computeSummaryStats([...voice, ...held], log);
  check("a long note that stood though the filter heard no voice (\"held\") counts: pitch, target and duration", held.every(isCounted) && withHeld.voicedDurationSeconds === 20 && withHeld.avgF0 > alone.avgF0 + 10 && withHeld.pitchRangeHigh === 230 && withHeld.pctTimeInPitchTarget === 100 && withHeld.detectorPct === 100);
  check("...its resonance, tilt and HNR do not", ["avgF1", "avgF2", "medianF2", "avgF3", "avgSpectralTilt", "avgHnr"].every((k) => withHeld[k] === alone[k]), JSON.stringify(withHeld));
  check("somebody else's voice, no pitch: they don't", !isCounted(at(200, 0, { voiced: false, own: false, voiceGate: "voice" })) && !isCounted(at(null, 0)));
  check("the level History colours by leaves them out too", JSON.stringify(levelsByDetector(all).slice(0, 400)) === JSON.stringify(levelsByDetector(voice)) && levelsByDetector(all).slice(400).every((v) => v === null));
  check("the row says so, the frames stay as they were", s.figuresFrom === "shown" && JSON.stringify(all) === before);
  const nobody = computeSummaryStats(room, log); check("a session of nothing but a fan: no figures", nobody.avgF0 === null && nobody.pctTimeInPitchTarget === null && nobody.voicedDurationSeconds === 0 && nobody.detectorPct === null);
  const src = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), "utf8");
  check("the repair of a session that was cut off counts with the same function, on the frames as saved", /\.\.\.computeSummaryStats\(frames, \{ directionLog/.test(src("utils/sessionRepair.js")) && /computeSummaryStats\(allFrames, \{ directionLog \}\)/.test(src("components/CombinedDashboard.jsx")));
}

console.log(failures === 0 ? "\nAll session-stats checks passed." : `\n${failures} check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
