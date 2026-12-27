// trainingDirection.js — what the user is trying to sound like, and the
// target ranges that follow from it. Pure (no React, no Dexie import) so
// it runs in Node tests; persistence helpers take the settings table as
// an argument.
//
// No direction is ever assumed: the app asks on every load (preselecting
// the last answer), and until something is chosen — or when the answer
// is "Just exploring" — there are no target bands and every readout uses
// the neutral style. Feminine, masculine and androgynous targets all use
// the same look; only the ranges differ.
//
// Sources and derivations: measurements/training-direction-targets-2026-10-07.md
//   Pitch (speaking F0)
//     feminine     165-255 Hz  typical adult women's speaking F0
//     masculine     85-155 Hz  typical adult men's speaking F0
//                               (Baken & Orlikoff 2000, from Fitch & Holbrook 1970)
//     androgynous  145-175 Hz  the zone where listeners' gender judgements
//                               are ambiguous and resonance decides (Gelfer &
//                               Bennett 2013: formants decide at 145-165 Hz;
//                               Wolfe et al. 1990: lowest mean F0 heard as
//                               female 155 Hz). The 175 Hz upper bound is an
//                               extrapolation above the highest ambiguous
//                               value tested (165 Hz).
//   These are ranges of speakers' AVERAGE speaking pitch, so the app judges
//   the running pitch LEVEL (utils/pitchLevel.js: median of the last 1.5 s
//   of voiced pitch), never a single frame — per-frame judgement mostly
//   measured intonation. Only the band itself is on target (user decision
//   2026-10-19): a level above the feminine band is off target like any
//   other level outside a band. Below the masculine band (under 85 Hz) a
//   level is neither: "deeper than typical men", shown neutrally, not counted
//   as on target and never called wrong (user decision 2026-12-21; red and
//   "higher" until then). **Historical (superseded 2026-10-19):** past the
//   band in the direction of travel was a separate "beyond" status, shown
//   neutrally and counted as on target; sessions saved before then keep the
//   figures computed that way.
//   No resonance (F2) target: per-frame F2 is dominated by the vowel (the
//   bands held near-chance shares of men's and women's vowels), so it is a
//   neutral readout in every direction (2026-10-07 review); the F2 readout
//   left the Dashboard with the cue strip. The cue strip's resonance cue
//   (spectral warp) shows the direction as an outline only — never judged,
//   since its absolute position shifts with the microphone and room
//   (resonanceTargetFor below).
//   No vocal-weight target (2026-10-11): CPP measures clarity (clear <->
//   breathy), not weight; the clarity row had no zone in any direction and
//   is hidden from the cue strip since 2026-10-11 (user decision, the
//   clarity study failed — measurements/clarity-cue-2026-10-08.md).
//   **Historical (superseded 2026-10-11):** feminine = the lighter side
//   (σ ≥ +0.5), masculine = the heavier side (σ ≤ −0.5) of the CPP
//   baseline, with a pitch-confound note — based on a misread of Aaen et
//   al. 2025 ("higher CPP = lighter"); CPP measures periodicity and read
//   weight mostly backwards.

import { SETTINGS_ROW_ID, saveSettings } from "./settingsRow.js";

export const TRAINING_DIRECTIONS = Object.freeze([
  Object.freeze({ id: "feminine", label: "More feminine" }),
  Object.freeze({ id: "masculine", label: "More masculine" }),
  Object.freeze({ id: "androgynous", label: "Androgynous or in between" }),
  Object.freeze({ id: "exploring", label: "Just exploring" }),
]);

const IDS = new Set(TRAINING_DIRECTIONS.map((d) => d.id));

// toward: the direction of travel ("up" / "down"), or null for a zone. It
// decides whether below the band is "deep" (pitchStatus) and labels the
// sessions saved before 2026-10-19 (formatOnTarget).
export const PITCH_TARGETS = Object.freeze({
  feminine: Object.freeze({ low: 165, high: 255, toward: "up" }),
  masculine: Object.freeze({ low: 85, high: 155, toward: "down" }),
  androgynous: Object.freeze({ low: 145, high: 175, toward: null }),
});

export function isTrainingDirection(value) {
  return typeof value === "string" && IDS.has(value);
}

export function directionLabel(direction) {
  return TRAINING_DIRECTIONS.find((d) => d.id === direction)?.label ?? null;
}

export function pitchTargetFor(direction) {
  return PITCH_TARGETS[direction] ?? null;
}

// Where a pitch level sits relative to a target:
//   "in"    inside the band (on target)
//   "deep"  below the masculine band: neither on nor off target — rendered
//           neutrally, not counted as on target (user decision 2026-12-21)
//   "out"   anywhere else outside the band (off target), above the feminine
//           band included (user decision 2026-10-19)
//   null    no target or no level — rendered neutrally
export function pitchStatus(level, target) {
  if (target == null || level == null || !Number.isFinite(level)) return null;
  if (level >= target.low && level <= target.high) return "in";
  return target.toward === "down" && level < target.low ? "deep" : "out";
}

// pitchStatus under a saved session's own rule: rows without
// pitchTargetRule "band" (saved before 2026-10-19) counted a level past the
// band in the direction of travel as on target, and keep their stored
// figure, so their chart follows that rule too.
export function pitchStatusForRule(level, target, rule) {
  const status = pitchStatus(level, target);
  if (rule === "band") return status;
  if (status === "deep") return "in";
  if (status === "out" && target.toward === "up" && level > target.high) return "in";
  return status;
}

// Numbers are shown in whole Hz, and what is shown is judged: a level of
// 155.3 reads "155" and is on target. (Saved figures judge the level itself.)
const shownHz = (hz) => (hz == null ? null : Math.round(hz));

// pitchStatus of the level for the number, the meter and the words. null also
// while the moment (hz) is past the band on the level's other side: after a
// change of voice the level is still the old voice's for up to 1.5 s, and
// "higher" would advise a voice that is already too high.
export function pitchReadoutStatus(level, hz, target) {
  const l = shownHz(level), now = shownHz(hz), status = pitchStatus(l, target);
  if (status === null || status === "in" || now === null) return status;
  return (l < target.low ? now > target.high : now < target.low) ? null : status;
}

// What colours one moment of a drawn pitch line: "in" (green) only where the
// level AND the moment are on target, else null (neutral). By the level alone
// (until 2026-12-21) a line right after a change of voice was green outside the
// band. Red where both were off it (until 2026-12-22) made one phrase change its
// colour up to four times a second
// (measurements/screens-2-2026-12-22.md); off target is said by the
// number, the meter and the words, which judge the level (pitchReadoutStatus).
// rule: "band", or a saved session's own (pitchStatusForRule).
export function pitchLineStatus(level, hz, target, rule) {
  return [level, hz].every((v) => pitchStatusForRule(shownHz(v), target, rule) === "in") ? "in" : null;
}

// Counts toward a session's "on target" time: the band only.
export function isOnTarget(status) {
  return status === "in";
}

// The band to draw for a target on an axis spanning displayRange
// ({ low, high }), clipped to the axis. null = draw nothing.
export function bandForDisplay(target, displayRange) {
  if (target == null) return null;
  const low = Math.max(target.low, displayRange.low);
  const high = Math.min(target.high, displayRange.high);
  return high > low ? { low, high } : null;
}

// ---------------------------------------------------------------------------
// Resonance (the Dashboard's spectral-warp cue, 2026-10-07): the cue strip's
// soft highlight, in the cue's u units (0 = the typical LibriSpeech man,
// 1 = the typical woman; reference.json "vtln" per-speaker medians).
// feminine = the women's band, masculine = the men's band — the bands the
// strip draws (cueStripModel cueResonanceRef: the 10th–90th percentile of
// individual 5 s readouts, cue-bands.json); androgynous = the gap between
// typical men's and women's readings (men's q90 → women's q10 of the
// per-speaker bands, ref.speakerBands — the readout bands nearly touch);
// exploring / none = no highlight. An outline only — the cue's absolute
// position across microphones is approximate, so it never judges on / off
// target. ref: reference.json's "vtln" entry, or cueResonanceRef(...).
export function resonanceU(ref, value) {
  return (value - ref.menMedian) / (ref.womenMedian - ref.menMedian);
}
export function resonanceTargetFor(direction, ref) {
  if (ref == null) return null;
  const u = (v) => resonanceU(ref, v);
  const sp = ref.speakerBands ?? ref;
  if (direction === "feminine") return { low: u(ref.women.q10), high: u(ref.women.q90) };
  if (direction === "masculine") return { low: u(ref.men.q10), high: u(ref.men.q90) };
  if (direction === "androgynous") return { low: u(sp.men.q90), high: u(sp.women.q10) };
  return null;
}

// The drawn band, e.g. "165–255 Hz".
export function formatTarget(target) {
  if (target == null) return null;
  return `${target.low}–${target.high} Hz`;
}

// What counted as on target before 2026-10-19, e.g. "≥ 165 Hz"
// (feminine), "≤ 155 Hz" (masculine), "145–175 Hz" (androgynous) — the
// label for sessions saved under that rule (SessionHistory). Since then
// on target is the band (formatTarget).
export function formatOnTarget(target) {
  if (target == null) return null;
  if (target.toward === "up") return `≥ ${target.low} Hz`;
  if (target.toward === "down") return `≤ ${target.high} Hz`;
  return formatTarget(target);
}

// ---------------------------------------------------------------------------
// Direction log for a recorded session: [{ atMs, direction }] in order,
// atMs relative to the recording start (the frames' timestampMs clock).
// The direction in effect for a frame is the last entry at or before it.

export function directionAt(log, atMs) {
  if (!Array.isArray(log) || log.length === 0) return null;
  let dir = log[0].direction;
  for (const e of log) {
    if (e.atMs <= atMs) dir = e.direction;
    else break;
  }
  return isTrainingDirection(dir) ? dir : null;
}

// Appends a change (ignores a repeat of the current direction).
export function appendDirection(log, atMs, direction) {
  const list = Array.isArray(log) ? log : [];
  if (!isTrainingDirection(direction)) return list;
  const last = list[list.length - 1];
  if (last && last.direction === direction) return list;
  return [...list, { atMs: Math.max(0, Math.round(atMs)), direction }];
}

// The directions a session went through, in order (a return to an earlier
// direction is listed again; consecutive repeats are never logged).
export function directionSequence(log) {
  if (!Array.isArray(log)) return [];
  const out = [];
  for (const e of log) {
    if (isTrainingDirection(e.direction) && out[out.length - 1] !== e.direction) out.push(e.direction);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Persistence: the Dexie `settings` table, row id "default", field
// `trainingDirection` (settingsRow.js). Pass db.settings. Failures (site data
// blocked) resolve to null / false: the app then just asks without a
// preselection.

export async function loadTrainingDirection(settingsTable) {
  try {
    const row = await settingsTable.get(SETTINGS_ROW_ID);
    return isTrainingDirection(row?.trainingDirection) ? row.trainingDirection : null;
  } catch {
    return null;
  }
}

export const saveTrainingDirection = async (settingsTable, direction) =>
  isTrainingDirection(direction) && saveSettings(settingsTable, { trainingDirection: direction });
