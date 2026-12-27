// pitchRangeSetting.js — persistence of "Extended pitch range" (Settings >
// Practice display, 2026-12-23): the pitch charts and meters then show every
// pitch the line can have (constants.js PITCH_AXIS_RANGE_EXTENDED) instead of
// the normal range. OFF by default, for everyone: missing, unreadable or
// blocked storage all mean off. It changes the drawing only, never what is
// measured or saved. The Dexie `settings` row "default", field
// `extendedPitchRange` (non-indexed; no schema bump). Exported with the
// settings row, never imported (exportFormat.js mergeImportedSettings), like
// the voice gate beside it. Pure (pass db.settings); Node-testable.

import { PITCH_AXIS_RANGE, PITCH_AXIS_RANGE_EXTENDED } from "./constants.js";
import { SETTINGS_ROW_ID, saveSettings } from "./settingsRow.js";

export const PITCH_RANGE_SETTING = "extendedPitchRange";

export async function loadExtendedPitchRange(settingsTable) {
  try {
    const row = await settingsTable.get(SETTINGS_ROW_ID);
    return row?.[PITCH_RANGE_SETTING] === true;
  } catch {
    return false;
  }
}

export const saveExtendedPitchRange = (settingsTable, on) => saveSettings(settingsTable, { [PITCH_RANGE_SETTING]: !!on });

const hz = ({ low, high }) => `${low}–${high} Hz`;
/** The line under the switch: what is gained, and both ranges. */
export function rangeText(normal, extended) {
  const gained = [extended.low < normal.low && "very low", extended.high > normal.high && "very high"].filter(Boolean).join(" or ");
  return `For ${gained} pitches: the graphs show ${hz(extended)} instead of ${hz(normal)}.`;
}
export const PITCH_RANGE_TEXT = rangeText(PITCH_AXIS_RANGE, PITCH_AXIS_RANGE_EXTENDED);
