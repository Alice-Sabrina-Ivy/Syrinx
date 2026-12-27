// pitch-range-setting-test.js — "Extended pitch range" (Settings > Practice
// display; src/utils/pitchRangeSetting.js): off by default (missing, unreadable
// or blocked storage = off), saved values come back, an export carries it and an
// imported file never sets it, like the voice gate beside it; and every chart
// and meter of pitch takes its scale from the one choice
// (src/components/pitchScale.js). What they draw with it: pitch-line-test.js,
// pitch-axis-test.js, line-meter-test.js, and scripts/cue-strip-smoke.mjs.
//
//   node tests/data/pitch-range-setting-test.js

import { readdirSync, readFileSync } from "node:fs";
import { loadExtendedPitchRange, PITCH_RANGE_SETTING, PITCH_RANGE_TEXT, rangeText, saveExtendedPitchRange } from "../../src/utils/pitchRangeSetting.js";
import { PITCH_AXIS_RANGE_EXTENDED } from "../../src/utils/constants.js";
import { mergeImportedSettings, serializeExport } from "../../src/utils/exportFormat.js";
import { blockedTable, settingsTable } from "./settings-table.mjs";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}

const table = settingsTable, broken = blockedTable();
const row = (extra) => ({ id: "default", ...extra });

console.log("the setting");
check("no settings row: off", (await loadExtendedPitchRange(table())) === false);
check("the row of somebody who had the app before: off", (await loadExtendedPitchRange(table({ default: row({ trainingDirection: "feminine", voiceGateEnabled: true }) }))) === false);
check("a value that is no yes or no: off", (await loadExtendedPitchRange(table({ default: row({ [PITCH_RANGE_SETTING]: "yes" }) }))) === false);
check("blocked storage: off, and saving says so", (await loadExtendedPitchRange(broken)) === false && (await saveExtendedPitchRange(broken, true)) === false);
{
  const t = table({ default: row({ trainingDirection: "masculine" }) }), e = table();
  check("on is remembered, the other fields stay", (await saveExtendedPitchRange(t, true)) && (await loadExtendedPitchRange(t)) === true && t.rows.default.trainingDirection === "masculine");
  check("... and off again", (await saveExtendedPitchRange(t, false)) && (await loadExtendedPitchRange(t)) === false);
  check("saving on an empty table makes the row", (await saveExtendedPitchRange(e, true)) && e.rows.default[PITCH_RANGE_SETTING] === true && "createdAt" in e.rows.default);
}
{
  const on = row({ [PITCH_RANGE_SETTING]: true, trainingDirection: "feminine" }), merged = mergeImportedSettings(row(), on);
  check("an export carries it", JSON.parse(serializeExport({ exportedAt: "x", settings: [on], sessions: [], frames: [] }).join("")).settings[0][PITCH_RANGE_SETTING] === true);
  check("an imported file never switches it on, nor off", merged && !(PITCH_RANGE_SETTING in merged) && merged.trainingDirection === "feminine" && !(PITCH_RANGE_SETTING in mergeImportedSettings(undefined, on))
    && mergeImportedSettings(row({ [PITCH_RANGE_SETTING]: true, trainingDirection: "feminine" }), { ...on, [PITCH_RANGE_SETTING]: false }) === null, JSON.stringify(merged));
}
const { low, high } = PITCH_AXIS_RANGE_EXTENDED;
check("the line under the switch names both ranges", PITCH_RANGE_TEXT.includes(`${low}–${high} Hz`) && PITCH_RANGE_TEXT.includes("50–400 Hz"), PITCH_RANGE_TEXT);
{
  const text = (l, h) => rangeText({ low: 50, high: 400 }, { low: l, high: h }).split(":")[0];
  check("... and promises only what it gives", text(30, 700) === "For very low or very high pitches" && text(30, 400) === "For very low pitches", [text(30, 700), text(30, 400)].join(" / "));
}

console.log("one choice for every chart");
const code = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n").replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "");
{
  const app = code("App.jsx"), sheet = code("components/DataManagement.jsx");
  check("App loads it, saves it and hands it to the whole page", /loadExtendedPitchRange\(db\.settings\)/.test(app) && /saveExtendedPitchRange\(db\.settings, on\)/.test(app)
    && /return \(\s*<PitchScale value=\{extendedPitch \? PITCH_SCALES\.extended : PITCH_SCALES\.normal\}>/.test(app) && /<\/PitchScale>\s*\);\s*\}\s*export default App;/.test(app));
  check("Settings has the switch, and \"Delete all data\" puts it back", /<Switch on=\{extendedPitch\} onChange=\{onExtendedPitchChange\} label="Extended pitch range"/.test(sheet) && /setExtendedPitchState\(range\)/.test(app)
    && /extendedPitch=\{extendedPitch\}\s+onExtendedPitchChange=\{changeExtendedPitch\}/.test(app));
}
const uses = {
  "PitchTrace.jsx": [/const \{ axis \} = usePitchScale\(\)/, /axisRef\.current = axis;[^}]*\}, \[target, axis\]/, /drawPitchGrid\(c, \{ axis,/, /bandForDisplay\(target, axis\)/],
  "SessionHistory.jsx": [/const \{ axis \} = usePitchScale\(\)/, /drawStaticPitchTrace\([^)]*, axis\);\s*\}, \[[^\]]*\baxis\]/, /drawPitchGrid\(ctx, \{ axis,/, /drawTargetBands\(ctx, log, pitchTargetFor, axis,/],
  "LastMinute.jsx": [/const \{ axis \} = usePitchScale\(\)/, /drawLastMinute\([^;]*, axis\)\)/, /\[[^\]]*\baxis\]/],
  "LineMeterRows.jsx": [/axes = usePitchScale\(\)\.line/, /axisPos\(cue, value, \{ clamp: beyond, axes \}\)/, /useCueRows\(\{[^}]*axes: usePitchScale\(\)\.line/],
  "CueStrip.jsx": [/axes = usePitchScale\(\)\.meters/, /axisPos\(cue, value, \{ clamp: beyond, axes \}\)/, /axisPos\(cue, v, \{ axes \}\)/, /useCueRows\(\{[^}]*axes: usePitchScale\(\)\.meters/],
};
for (const [file, all] of Object.entries(uses)) {
  const src = code(`components/${file}`), missing = all.filter((r) => !r.test(src));
  check(`${file} draws on it and follows a change`, missing.length === 0, missing.join(" "));
}
{
  // A chart with an axis of its own would not follow the switch. (The defaults of three functions are for calls without a page around them.)
  const own = [];
  for (const f of readdirSync(new URL("../../src/components", import.meta.url)).filter((n) => /\.jsx?$/.test(n))) {
    const src = code(`components/${f}`).replace(/\baxis = PITCH_AXIS\b/g, "").replace(/^import .*$/gm, "");
    for (const m of src.match(/\b(PITCH_AXIS\w*|LINE_AXES|EXTENDED_AXES|CUE_AXES\.pitch)\b/g) ?? []) own.push(`${f}: ${m}`);
  }
  check("no component names an axis of pitch itself", own.length === 0, own.join(", "));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
