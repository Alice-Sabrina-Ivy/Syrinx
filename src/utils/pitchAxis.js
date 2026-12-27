// pitchAxis.js — the vertical scale of the pitch charts: logarithmic, like the
// ear and like the pitch meter (2026-12-21, measurements/pitch-line-2026-12-21.md).
//
// On the linear axis before it, one semitone was 3 Hz tall at 50 Hz and 23 Hz
// at 400: a deep voice was squeezed into a fifth of the chart and its slides
// looked flat, while the same melody an octave up filled half of it. Here an
// octave is the same height everywhere, except in the squeezed strip at the
// bottom (PITCH_AXIS_RANGE.squeeze: 50-75 Hz, rarely used).
//
// Every pitch chart (live trace, last minute, History) draws on PITCH_AXIS, or
// on PITCH_AXIS_EXTENDED while Settings' "Extended pitch range" is on; which of
// the two, they and the meters learn from components/pitchScale.js. Any other
// scale of pitch (the cue strip's meter ends at 320 Hz) can use createPitchAxis
// with its own ends; tests/audio/pitch-axis-test.js holds the meters to the same
// numbers.
//
// The ends are PITCH_AXIS_RANGE and PITCH_AXIS_RANGE_EXTENDED (constants.js);
// this module only decides where a value is drawn.

import { CUE_AXES, EXTENDED_AXES, LINE_AXES, PITCH_AXIS_RANGE, PITCH_AXIS_RANGE_EXTENDED } from "./constants.js";

/** frac(hz): 0 at `low` … 1 at `high`, to the last bit; a pitch outside is below
 *  0 / above 1, so off the chart (offChart). hz(frac): back. */
export function createPitchAxis({ low, high, squeeze = { below: low, height: 0 } }) {
  const base = Math.log(low), knee = Math.log(squeeze.below), top = Math.log(high), at = squeeze.height;
  const frac = (hz) => { const v = Math.log(hz); return at > 0 && v < knee ? (at * (v - base)) / (knee - base) : at + (1 - at) * ((v - knee) / (top - knee)); };
  return Object.freeze({
    low,
    high,
    frac,
    hz: (frac) => Math.exp(at > 0 && frac < at ? base + (frac / at) * (knee - base) : knee + ((frac - at) / (1 - at)) * (top - knee)),
  });
}

/** Which edge a place on an axis lies past: -1 under the chart, 1 over it, 0 = on it. */
export const offChart = (frac) => (frac < 0 ? -1 : frac > 1 ? 1 : 0);

// An axis with its grid, and what is labelled where all the labels would touch;
// labelStep: how far apart two labels stand at least, in label sizes.
const charted = (range, labelStep, grid, ...fewer) => Object.freeze({ ...createPitchAxis(range), labelStep, grid: Object.freeze(grid), labels: [grid, ...fewer].map(Object.freeze) });

// Every octave from the bottom, and the fifth (x 1.5) between two of them;
// where the labels would touch, first 75 goes, then every fifth.
export const PITCH_AXIS = charted(PITCH_AXIS_RANGE, 1.1, [50, 75, 100, 150, 200, 300, 400], [50, 100, 150, 200, 300, 400], [50, 100, 200, 400]);
// The same lines between two wider ends, and over 400 Hz one at every hundred
// (user, 2026-12-23: 400 to 700 is too big a gap). Four labels stand close at
// the top, so they may come nearer to each other (digits are 0.7 of their size
// tall). Where they would still touch, first 50 goes, then the upper end, so
// that 500 and 600 keep theirs on every phone; on History's low graph every
// other hundred is named. The lines are always all there.
export function extendedAxis(range) {
  const inside = (list) => list.filter((hz) => hz > range.low && hz < range.high), ends = (list) => [range.low, ...inside(list), range.high];
  const all = [...PITCH_AXIS.grid, 500, 600], no50 = all.slice(1);
  return charted(range, 0.9, ends(all), ends(no50), [range.low, ...inside(no50)], ends([100, 200, 300, 500]), ends([100, 200, 400]), ends([100, 200]));
}
export const PITCH_AXIS_EXTENDED = extendedAxis(PITCH_AXIS_RANGE_EXTENDED);

/** The two scales of pitch: the charts' axis, the meter's at the end of its line
 *  and the meter's in "Two meters" (cueStripModel.js `axes`). */
export const PITCH_SCALES = Object.freeze({
  normal: Object.freeze({ axis: PITCH_AXIS, line: LINE_AXES, meters: CUE_AXES }),
  extended: Object.freeze({ axis: PITCH_AXIS_EXTENDED, line: EXTENDED_AXES, meters: EXTENDED_AXES }),
});

/** The grid values whose labels fit a plot this tall (both in the same unit). */
export function pitchGridLabels(plotHeight, fontSize, { frac, labels, labelStep } = PITCH_AXIS) {
  const fit = (list) => list.every((hz, i) => i === 0 || (frac(hz) - frac(list[i - 1])) * plotHeight >= fontSize * labelStep);
  return labels.find(fit) ?? labels.at(-1);
}
