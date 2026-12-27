// training-direction-test.js — the training-direction setting and the
// targets computed from it (src/utils/trainingDirection.js: pitch bands;
// no clarity / weight zone since 2026-10-11), the pitch
// level they are judged on (src/utils/pitchLevel.js), and direction-aware
// session stats (src/utils/sessionStats.js).
//
//   node tests/data/training-direction-test.js

import {
  TRAINING_DIRECTIONS,
  PITCH_TARGETS,
  isTrainingDirection,
  directionLabel,
  pitchTargetFor,
  pitchStatus,
  isOnTarget,
  bandForDisplay,
  formatTarget,
  formatOnTarget,
  directionAt,
  appendDirection,
  directionSequence,
  loadTrainingDirection,
  saveTrainingDirection,
} from "../../src/utils/trainingDirection.js";
import * as TD from "../../src/utils/trainingDirection.js";
import { createPitchLevel, pitchLevels, pitchLevelAt, PITCH_LEVEL_WINDOW_MS } from "../../src/utils/pitchLevel.js";
import { computeSummaryStats } from "../../src/utils/sessionStats.js";
import { COLORS, PITCH_DISPLAY_RANGE, statusColor, statusTextClass } from "../../src/utils/constants.js";
import { blockedTable, settingsTable } from "./settings-table.mjs";

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

// 1. The four choices, in the order the question lists them.
{
  check("four directions", TRAINING_DIRECTIONS.length === 4);
  check("ids in order", TRAINING_DIRECTIONS.map((d) => d.id).join() === "feminine,masculine,androgynous,exploring");
  check("labels", directionLabel("feminine") === "More feminine" && directionLabel("masculine") === "More masculine"
    && directionLabel("androgynous") === "Androgynous or in between" && directionLabel("exploring") === "Just exploring");
  check("validation", isTrainingDirection("masculine") && !isTrainingDirection(null) && !isTrainingDirection("female")
    && !isTrainingDirection(undefined) && !isTrainingDirection(""));
  check("unknown direction has no label", directionLabel("x") === null);
}

// 2. Pitch targets: literature bands, every direction except exploring.
{
  const f = pitchTargetFor("feminine"), m = pitchTargetFor("masculine"), a = pitchTargetFor("androgynous");
  check("feminine 165–255 Hz, travelling up", f.low === 165 && f.high === 255 && f.toward === "up");
  check("masculine 85–155 Hz, travelling down", m.low === 85 && m.high === 155 && m.toward === "down");
  check("androgynous 145–175 Hz, a zone", a.low === 145 && a.high === 175 && a.toward === null);
  check("exploring: no target", pitchTargetFor("exploring") === null);
  check("not chosen: no target", pitchTargetFor(null) === null);
  check("androgynous zone overlaps both typical ranges", a.low < m.high && a.high > f.low);
  check("all bands inside the display range", Object.values(PITCH_TARGETS).every(
    (t) => t.low >= PITCH_DISPLAY_RANGE.low && t.high <= PITCH_DISPLAY_RANGE.high));
  check("150 Hz: masculine in, feminine out, androgynous in",
    pitchStatus(150, m) === "in" && pitchStatus(150, f) === "out" && pitchStatus(150, a) === "in");
  check("200 Hz: feminine in, masculine out, androgynous out",
    pitchStatus(200, f) === "in" && pitchStatus(200, m) === "out" && pitchStatus(200, a) === "out");
  check("band edges inclusive", pitchStatus(165, f) === "in" && pitchStatus(255, f) === "in"
    && pitchStatus(85, m) === "in" && pitchStatus(155, m) === "in");
  // User decision 2026-10-19: only the band is on target. Fails on the
  // old rule, where these were "beyond" and counted as on target.
  check("above the feminine band = off target", pitchStatus(300, f) === "out" && !isOnTarget(pitchStatus(300, f)));
  // User decision 2026-12-21: under the masculine band is neither on nor off target.
  check("below the masculine band = \"deep\": not on target, not off it, no colour",
    [84.4, 78, 50].every((hz) => pitchStatus(hz, m) === "deep" && !isOnTarget(pitchStatus(hz, m)))
    && statusColor("deep") === COLORS.neutralTrace && !/green|red/.test(statusTextClass("deep")));
  check("... below the other bands stays off target", pitchStatus(78, f) === "out" && pitchStatus(78, a) === "out");
  check("androgynous: both sides are off target", pitchStatus(120, a) === "out" && pitchStatus(220, a) === "out");
  check("on target = in the band only", isOnTarget("in") && !isOnTarget("out") && !isOnTarget(null));
  check("no target -> null (neutral), whatever the value", pitchStatus(200, null) === null);
  check("no value -> null", pitchStatus(null, f) === null && pitchStatus(NaN, f) === null);
  check("band clipped to the axis", bandForDisplay({ low: 40, high: 120 }, PITCH_DISPLAY_RANGE).low === 50);
  check("no target -> no band", bandForDisplay(null, PITCH_DISPLAY_RANGE) === null);
  check("formatTarget", formatTarget(PITCH_TARGETS.feminine) === "165–255 Hz" && formatTarget(null) === null);
  check("formatOnTarget (label of sessions saved before 2026-10-19): open in the direction of travel", formatOnTarget(PITCH_TARGETS.feminine) === "≥ 165 Hz"
    && formatOnTarget(PITCH_TARGETS.masculine) === "≤ 155 Hz" && formatOnTarget(PITCH_TARGETS.androgynous) === "145–175 Hz");
}

// 3. No resonance (F2) target in any direction (a neutral readout —
//    measurements/training-direction-targets-2026-10-07.md).
{
  check("no F2 target helpers exported", !("f2TargetFor" in TD) && !("F2_TARGETS" in TD));
}

// 3b. No vocal-weight / clarity zone in any direction (2026-10-11: the CPP
//     row measures clarity, clear <-> breathy, not weight, and has no
//     target — measurements/clarity-cue-2026-10-08.md). The 2026-10-07
//     weight zones (feminine lighter >= +0.5 σ, masculine heavier <= -0.5 σ)
//     and their pitch note are gone.
{
  const gone = ["WEIGHT_TARGETS", "WEIGHT_TARGET_SIGMA", "WEIGHT_PITCH_NOTE", "weightTargetFor", "weightStatus",
    "weightZoneForDisplay", "weightRangeFor"].filter((k) => k in TD);
  check("no weight-zone helpers exported", gone.length === 0, gone.join(", "));
  check("no clarity target helpers either", !Object.keys(TD).some((k) => /clarity/i.test(k)));
}

// 4. Pitch level: running median of the last 1.5 s of voiced pitch.
{
  check("window 1.5 s", PITCH_LEVEL_WINDOW_MS === 1500);
  const lv = createPitchLevel();
  check("first voiced frame = its own value", lv.push(0, 200) === 200);
  check("unvoiced frame -> null", lv.push(25, null) === null);
  check("median of the window", lv.push(50, 100) === 150 && lv.push(75, 300) === 200);
  check("values older than the window drop out", lv.push(1600, 120) === 120, "only 120 is within 1.5 s");
  const pts = [{ time: 0, pitch: 100 }, { time: 500, pitch: null }, { time: 1000, pitch: 200 }, { time: 1200, pitch: 210 }];
  check("pitchLevelAt: median of voiced points in (t - 1.5 s, t]", pitchLevelAt(pts, 1200) === 200);
  check("pitchLevelAt ignores later points", pitchLevelAt(pts, 1000) === 150);
  check("pitchLevelAt: nothing voiced -> null", pitchLevelAt(pts, 9000) === null);
  check("pitchLevels: one per point", pitchLevels(pts, (p) => p.time, (p) => p.pitch).join() === "100,,150,200");
  // Intonation: a voice whose average is the androgynous zone's centre,
  // moving +-3 semitones once a second. Per frame it is in the 3.3 st zone
  // well under half the time; its level stays in the zone.
  const a = pitchTargetFor("androgynous");
  const fr = [];
  for (let t = 0; t < 6000; t += 25) fr.push({ time: t, pitch: 159 * 2 ** ((3 * Math.sin(2 * Math.PI * t / 1000)) / 12) });
  const perFrame = fr.filter((p) => pitchStatus(p.pitch, a) === "in").length / fr.length;
  const levels = pitchLevels(fr, (p) => p.time, (p) => p.pitch);
  const byLevel = levels.filter((l) => pitchStatus(l, a) === "in").length / levels.length;
  check("intonation around the zone centre: per frame mostly out, level in", perFrame < 0.6 && byLevel > 0.9,
    `per frame ${(100 * perFrame).toFixed(0)} %, level ${(100 * byLevel).toFixed(0)} %`);
}

// 5. Direction log.
{
  let log = appendDirection([], 0, "feminine");
  log = appendDirection(log, 5000, "feminine");          // repeat: ignored
  check("repeat direction not logged", log.length === 1);
  log = appendDirection(log, 12000.4, "exploring");
  log = appendDirection(log, 20000, "bogus");            // invalid: ignored
  check("change logged, invalid ignored", log.length === 2 && log[1].atMs === 12000);
  check("directionAt before/at/after the change", directionAt(log, 0) === "feminine"
    && directionAt(log, 11999) === "feminine" && directionAt(log, 12000) === "exploring" && directionAt(log, 99999) === "exploring");
  check("directionAt with no log -> null", directionAt(null, 10) === null && directionAt([], 10) === null);
  check("directionSequence keeps returns to an earlier direction",
    directionSequence(appendDirection(appendDirection(log, 30000, "feminine"), 40000, "masculine")).join()
      === "feminine,exploring,feminine,masculine");
  check("starting with no direction -> empty log", appendDirection([], 0, null).length === 0);
}

// 6. Persistence through a Dexie-like settings table.
{
  const table = settingsTable(), rows = table.rows;
  check("nothing saved -> null", (await loadTrainingDirection(table)) === null);
  check("save creates the row", (await saveTrainingDirection(table, "androgynous")) === true
    && rows.default.trainingDirection === "androgynous");
  rows.default = { ...rows.default, recordAudio: true };
  await saveTrainingDirection(table, "masculine");
  check("save updates in place, keeps other settings",
    rows.default.trainingDirection === "masculine" && rows.default.recordAudio === true);
  check("load returns the last choice", (await loadTrainingDirection(table)) === "masculine");
  check("invalid choice not saved", (await saveTrainingDirection(table, "female")) === false
    && rows.default.trainingDirection === "masculine");
  rows.default = { id: "default", trainingDirection: "something-old" };
  check("unknown stored value -> null (asks without preselection)", (await loadTrainingDirection(table)) === null);
  const broken = blockedTable();
  check("storage blocked: load -> null", (await loadTrainingDirection(broken)) === null);
  check("storage blocked: save -> false, no throw", (await saveTrainingDirection(broken, "feminine")) === false);
}

// 7. Session stats against the direction(s) in effect, on the pitch level.
{
  // Frames 2 s apart: each frame's level is its own value.
  const fr = (f0, timestampMs) => ({ voiced: true, f0, f2: 1500, f1: 500, f3: 2700, intensity: -30, spectralTilt: 5, hnr: 15, timestampMs });
  const f0s = [120, 150, 170, 200, 240, 300, 80];
  const frames = f0s.map((f0, i) => fr(f0, i * 2000));
  const pct = (dir) => computeSummaryStats(frames, { directionLog: [{ atMs: 0, direction: dir }] });
  const f = pct("feminine"), m = pct("masculine"), a = pct("androgynous"), x = pct("exploring");
  check("feminine: 170/200/240 in = 3 of 7 (300, past the band, is off target)", f.pctTimeInPitchTarget === 43, `${f.pctTimeInPitchTarget}`);
  check("masculine: 120/150 in = 2 of 7 (80, below the band, does not count as on target)", m.pctTimeInPitchTarget === 29, `${m.pctTimeInPitchTarget}`);
  check("new rows are marked band-only", f.pitchTargetRule === "band" && x.pitchTargetRule === "band");
  check("androgynous: 150/170 = 2 of 7", a.pctTimeInPitchTarget === 29, `${a.pctTimeInPitchTarget}`);
  check("single direction: the figure covers all voiced time", f.pctVoicedWithPitchTarget === 100);
  check("exploring: no on-target figure, 0 % of voiced time had a target",
    x.pctTimeInPitchTarget === null && x.pctVoicedWithPitchTarget === 0);
  check("no resonance figure for new sessions", f.pctTimeInResonanceTarget === null && m.pctTimeInResonanceTarget === null);
  const mixed = computeSummaryStats(frames, { directionLog: [{ atMs: 0, direction: "masculine" }, { atMs: 5000, direction: "feminine" }] });
  // 120,150 -> masculine in; 170 (t=4000) -> masculine out; 200,240 -> feminine in; 300, 80 -> feminine out = 4/7
  check("changed mid-session: each frame vs its own target", mixed.pctTimeInPitchTarget === 57, `${mixed.pctTimeInPitchTarget}`);
  const partly = computeSummaryStats(frames, { directionLog: [{ atMs: 0, direction: "exploring" }, { atMs: 5000, direction: "feminine" }] });
  check("exploring frames don't count either way", partly.pctTimeInPitchTarget === 50, `${partly.pctTimeInPitchTarget}`);
  check("...and the share of voiced time with a target says so", partly.pctVoicedWithPitchTarget === 57, `${partly.pctVoicedWithPitchTarget}`);
  const legacy = computeSummaryStats(frames);
  check("no direction log -> no assumed target", legacy.pctTimeInPitchTarget === null
    && legacy.pctVoicedWithPitchTarget === null && legacy.pctTimeInResonanceTarget === null
    && legacy.pitchTargetRule === null);
  check("other stats unaffected by direction", legacy.medianF0 === f.medianF0 && legacy.avgF2 === m.avgF2);
  // Intonation, 25 ms frames: a feminine-target voice averaging 200 Hz with
  // peaks above 255 Hz and dips under 165 Hz is on target throughout.
  const tone = [];
  for (let t = 0; t < 8000; t += 25) tone.push(fr(200 * 2 ** ((5 * Math.sin(2 * Math.PI * t / 1300)) / 12), t));
  const s = computeSummaryStats(tone, { directionLog: [{ atMs: 0, direction: "feminine" }] });
  check("intonation peaks and dips don't count against the level", s.pctTimeInPitchTarget >= 95, `${s.pctTimeInPitchTarget}`);
  const shuffled = computeSummaryStats([...frames].reverse(), { directionLog: [{ atMs: 0, direction: "feminine" }] });
  check("frame order doesn't matter (sorted by time)", shuffled.pctTimeInPitchTarget === f.pctTimeInPitchTarget);
}

// History's chart colours each saved session under its own stored rule:
// rows without pitchTargetRule "band" (saved before 2026-10-19) counted a
// level past the band in the direction of travel as on target.
{
  const f = TD.pitchTargetFor("feminine"), m = TD.pitchTargetFor("masculine"), a = TD.pitchTargetFor("androgynous");
  const st = TD.pitchStatusForRule ?? (() => undefined);
  check("legacy row: past the band in the direction of travel is on target",
    st(300, f, null) === "in" && st(300, f, undefined) === "in" && st(78, m, null) === "in");
  check("legacy row: the wrong side and a zone stay off target",
    st(120, f, null) === "out" && st(200, m, null) === "out"
    && st(120, a, null) === "out" && st(220, a, null) === "out");
  check("new row: band only", st(300, f, "band") === "out" && st(78, m, "band") === "deep"
    && st(200, f, "band") === "in");
  check("no target / no level -> null under either rule", st(200, null, null) === null && st(null, f, null) === null);
}

// The colour of one moment of a drawn line (live and History): the level AND the moment.
{
  const m = TD.pitchTargetFor("masculine"), f = TD.pitchTargetFor("feminine"), a = TD.pitchTargetFor("androgynous"), line = TD.pitchLineStatus, says = TD.pitchReadoutStatus;
  check("line: green only where the level and the moment are in the band", line(120, 120, m, "band") === "in" && line(120, 85, m, "band") === "in");
  check("line: neutral, never red, where one of them or both are out", [[240, 240, m], [120, 300, f], [70, 70, f], [70, 70, m], [120, 70, m], [240, 70, m], [70, 170, m], [70, 120, m]].every(([l, hz, t]) => line(l, hz, t, "band") === null)
    && statusColor(null) === COLORS.neutralTrace);
  check("line: neutral where they differ, after a switch either way or on a peak", line(120, 240, m, "band") === null && line(240, 120, m, "band") === null && line(150, 160, m, "band") === null);
  check("line: neutral without a target, a level or a moment", line(120, 120, null, "band") === null && line(null, 120, m, "band") === null && line(120, null, m, "band") === null);
  check("line: a session saved before 2026-10-19 keeps its rule (past the band counted)", line(300, 300, f, undefined) === "in" && line(200, 300, f, null) === "in" && line(300, 300, f, "band") === null && line(200, 120, f, null) === null);
  // The number, the meter and the words: the level as it is shown, in whole Hz ...
  const edges = [[m, 84.6, "in"], [m, 155.3, "in"], [m, 155.6, "out"], [m, 84.4, "deep"], [f, 164.6, "in"], [f, 255.4, "in"], [f, 255.6, "out"], [a, 144.6, "in"], [a, 175.4, "in"]];
  check("a number on the band's edge is judged as it reads: 155.3 shows 155, on target", edges.every(([t, hz, want]) => says(hz, hz, t) === want && says(hz, null, t) === want && line(hz, hz, t, "band") === (want === "in" ? "in" : null)),
    edges.map(([t, hz]) => says(hz, hz, t)).join());
  check("... while a saved figure judges the level itself", pitchStatus(155.3, m) === "out" && pitchStatus(84.6, m) === "deep");
  // ... and silent while the moment is past the band on the other side: after a change of voice "higher" would advise a voice that is too high.
  check("no verdict of the old voice against the new one", says(144, 322, f) === null && says(276, 130, f) === null && says(72, 200, m) === null && says(200, 72, m) === null);
  check("... only then: a moment in the band, on the level's side or missing changes nothing", says(144, 200, f) === "out" && says(144, 120, f) === "out" && says(144, null, f) === "out" && says(200, 322, f) === "in" && says(72, 120, m) === "deep");
  // A switch from 120 to 240 Hz with the masculine goal: no green above the band at any moment.
  const pts = Array.from({ length: 320 }, (_, i) => ({ time: 25 * i, pitch: i < 160 ? 120 : 240 })), colours = pts.map((p, i) => line(pitchLevelAt(pts, p.time, undefined, i), p.pitch, m, "band"));
  check("line: a switch out of the band is green, then neutral: one change", colours.slice(0, 160).every((c) => c === "in") && colours.slice(160).every((c) => c === null));
}

console.log(failures === 0 ? "\nAll training-direction checks passed." : `\n${failures} check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
