// constants.js — Display ranges, colors, and configuration.
// Target ranges depend on the user's training direction and live in
// utils/trainingDirection.js (no direction is assumed).

// The range the autocorrelation pitch detector REPORTS (Hz; the pitch network's
// line goes from 30 to 700, net-kernel/path.h CEILING); the charts' own ends are
// PITCH_AXIS_RANGE. The floor matches the detector's search floor (boersma-ac.js
// minPitchHz 50, 75 until 2026-12-16, measurements/pitch-floor-2026-12-16.md;
// a detector floor below this paints valid low detections
// under the chart — 2026-06-10 report), and the pitch worker posts any
// decode above `high` as unvoiced. The detector itself searches to 2x
// `high` (maxPitchHz 800) so above-range phonation is recognized as such
// instead of aliasing to a half-pitch value inside the plot
// (measurements/pitch-ceiling-2026-10-03.md). Raising `high` means
// raising maxPitchHz to keep the 2x relationship.
export const PITCH_DISPLAY_RANGE = { low: 50, high: 400 };

// Ends of the pitch charts' and meters' axis (Hz; its scale is
// utils/pitchAxis.js). 35, tried on 2026-12-22 for the pitch network's creak
// down to 30 Hz, was far too low: a seventh of the chart for about 1 % of the
// line (measurements/last-fixes-2026-12-22.md). Do not lower it again to fit
// what the network finds. A pitch outside is not drawn where it is not: its line
// leaves the chart (components/pitchLine.js; user decision 2026-12-23), and the
// number beside it says the true value.
// squeeze: the rare pitches from `low` to `below` share this part of the height
// (user, 2026-12-23: a fifth of the chart, as on an even scale, was too much for
// them); above it every octave is the same height.
export const PITCH_AXIS_RANGE = Object.freeze({ low: 50, high: 400, squeeze: Object.freeze({ below: 75, height: 0.08 }) });

// The highest pitch of the pitch line: CEILING in scripts/net-kernel/path.h
// (tests/audio/pitch-axis-test.js holds the two together).
export const PITCH_LINE_CEILING_HZ = 700;
// The same charts and meters with Settings' "Extended pitch range" on
// (utils/pitchRangeSetting.js; off by default): every pitch the line can have,
// from the lowest the network names. Its strip under 75 Hz holds more than
// twice as many octaves, so it is a little taller.
export const PITCH_AXIS_RANGE_EXTENDED = Object.freeze({ low: 30, high: PITCH_LINE_CEILING_HZ, squeeze: Object.freeze({ below: 75, height: 0.12 }) });

// Y-axis display range for resonance trace (Hz)
export const F2_DISPLAY_RANGE = { low: 800, high: 3500 };

// Time windows
export const PITCH_TRACE_SECONDS = 15;
export const RESONANCE_TRACE_SECONDS = 15;
export const SILENCE_HOLD_MS = 5000;

// Dashboard cue strip axes (components/cueStripModel.js). Pitch and
// resonance put the typically-men end on the LEFT. Pitch: log Hz;
// resonance: the spectral warp cue's u units (0 = typical LibriSpeech man,
// 1 = typical woman; the resonance lab's U_MIN / U_MAX). The clarity axis
// (CPP σ −3…+3) went with the hidden clarity row on 2026-10-11
// (measurements/clarity-cue-2026-10-08.md).
export const CUE_AXES = Object.freeze({
  pitch: Object.freeze({ min: PITCH_AXIS_RANGE.low, max: 320, log: true, squeeze: PITCH_AXIS_RANGE.squeeze, ticks: Object.freeze([50, 100, 150, 200, 250, 300]) }),
  resonance: Object.freeze({ min: -1.0, max: 2.2 }),
});

// The axes where a cue's meter stands at the end of its 15 s line
// (LineMeterRows.jsx): the line's own, so a value sits at one height in both
// (utils/pitchAxis.js; ResonanceTrace.jsx draws on the resonance axis above).
export const LINE_AXES = Object.freeze({
  pitch: Object.freeze({ min: PITCH_AXIS_RANGE.low, max: PITCH_AXIS_RANGE.high, log: true, squeeze: PITCH_AXIS_RANGE.squeeze }),
  resonance: CUE_AXES.resonance,
});
// The meters' axes in both layouts with the extended pitch range.
export const EXTENDED_AXES = Object.freeze({
  pitch: Object.freeze({ min: PITCH_AXIS_RANGE_EXTENDED.low, max: PITCH_AXIS_RANGE_EXTENDED.high, log: true, squeeze: PITCH_AXIS_RANGE_EXTENDED.squeeze }),
  resonance: CUE_AXES.resonance,
});

// Colors. Target colouring is the same for every training direction and
// judges the pitch LEVEL (utils/pitchLevel.js; the drawn lines the moment
// too, and they are never red, trainingDirection.js pitchLineStatus): green
// on target (inside the band), red off target (outside it, above the feminine
// band included, since 2026-10-19), neutral below the masculine band (since 2026-12-21) and
// with no target ("Just exploring", or sessions recorded before
// directions existed — no band drawn then either).
export const COLORS = {
  inTarget: "#4ade80",
  outOfTarget: "#f87171",
  targetBand: "rgba(74, 222, 128, 0.08)",
  // Outline ≥ 3:1 against the dark strip / trace background (0.25 was
  // ~2:1 — 2026-10-19 review N-6).
  targetBandBorder: "rgba(74, 222, 128, 0.5)",
  // Neutral trace / cue-strip dot colour (no colour implies a gender).
  neutralTrace: "#c4b5fd",
  // A voice that is not taken for the user's (audio/ownVoice.js): no colour, 5.6:1.
  otherVoice: "#8a8a8a",
  // Shared
  grid: "rgba(255, 255, 255, 0.06)",
  // 6.3:1 on the charts (0.3 until 2026-12-21: 2.6:1). A label on a band's
  // fill keeps 4.5:1 too (tests/audio/pitch-axis-test.js).
  gridLabel: "rgba(255, 255, 255, 0.55)",
  silenceLine: "rgba(255, 255, 255, 0.05)",
};

// Trace colour / readout class for a pitchStatus() result
// (utils/trainingDirection.js): "in" | "out" | "deep" | null.
export function statusColor(status) {
  return status === "in" ? COLORS.inTarget : status === "out" ? COLORS.outOfTarget : COLORS.neutralTrace;
}
export function statusTextClass(status) {
  return status === "in" ? "text-green-400" : status === "out" ? "text-red-400" : "text-neutral-200";
}
