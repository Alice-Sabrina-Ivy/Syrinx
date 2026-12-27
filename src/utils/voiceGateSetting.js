// voiceGateSetting.js — persistence of the "Only show pitch while I'm speaking"
// setting (the voice gate: noise-detector try-out 2026-10-20,
// merged into cue-strip 2026-10-21; measurements/noise-detector-tryout-
// 2026-10-20.md), and the plain-words status line Settings shows for it. ON
// by default: missing, unreadable or blocked storage all mean on. The Dexie
// `settings` row "default", field `voiceGateEnabled` (non-indexed; no schema
// bump). Never imported from an export file (exportFormat.js
// mergeImportedSettings). Pure (pass db.settings); Node-testable.

import { SETTINGS_ROW_ID, saveSettings } from "./settingsRow.js";

export const VOICE_GATE_SETTING = "voiceGateEnabled";
export const VOICE_GATE_DEFAULT = true;

export async function loadVoiceGateEnabled(settingsTable) {
  try {
    const row = await settingsTable.get(SETTINGS_ROW_ID);
    const v = row?.[VOICE_GATE_SETTING];
    return typeof v === "boolean" ? v : VOICE_GATE_DEFAULT;
  } catch {
    return VOICE_GATE_DEFAULT;
  }
}

export const saveVoiceGateEnabled = (settingsTable, on) => saveSettings(settingsTable, { [VOICE_GATE_SETTING]: !!on });

const VOICE_GATE_UNAVAILABLE = "Off: the voice detector could not load, so pitch is shown as before.";

// Settings' status line for the voice gate. status: the detector's state
// while listening (useAudioPipeline voiceGateStatus: idle | loading | ready |
// unavailable | error | slow). probe (before the first listening session):
// "ok" / "unavailable" (the app's own model files checked), "mirror" (the
// Hugging Face mirror: fetched when listening starts), null (checking).
// Plain words only — no developer command; the technical reason is in the
// diag overlay (?diag=1).
export function voiceGateStatusText(status, probe = null) {
  switch (status) {
    case "ready": return "Voice detector running.";
    case "loading": return "Loading the voice detector…";
    case "unavailable": return VOICE_GATE_UNAVAILABLE;
    case "error": return "Off: the voice detector stopped with an error, so pitch is shown as before.";
    case "slow": return "Paused: this device is too busy for the voice detector at the moment, so pitch is shown as before. It tries again by itself.";
    default:
      if (probe === "ok" || probe === "mirror") return "The voice detector starts when you start listening.";
      if (probe === "unavailable") return VOICE_GATE_UNAVAILABLE;
      return "Checking the voice detector…";
  }
}
