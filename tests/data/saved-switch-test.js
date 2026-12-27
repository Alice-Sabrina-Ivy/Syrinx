// saved-switch-test.js — "Keep audio of my sessions" always ends at what is really saved (src/utils/savedSwitch.js), whatever the presses and however late
// the database answers. In the built page: scripts/settings-smoke.mjs, part blocked.
//
//   node tests/data/saved-switch-test.js

import { createSavedSwitch } from "../../src/utils/savedSwitch.js";
import { saveSettings, SETTINGS_ROW_ID } from "../../src/utils/settingsRow.js";
import { blockedTable, settingsTable } from "./settings-table.mjs";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}`); } else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}
const make = (table) => {
  const shown = [], s = createSavedSwitch({ read: async () => (await table.get(SETTINGS_ROW_ID))?.recordAudio === true, save: (on) => saveSettings(table, { recordAudio: on }), show: (on) => shown.push(on) });
  return { ...s, shown, on: () => shown.at(-1) ?? false };
};

{
  const s = make(blockedTable()); await s.load(); check("site data blocked: off", s.on() === false);
  check("... a press moves it at once, says that nothing is saved, and it goes back", await s.press(true) === false && s.shown.slice(-2).join() === "true,false");
  const two = [s.press(true), s.press(false)]; await Promise.all(two); check("... two quick presses end off", s.on() === false, s.shown.join());
  await Promise.all([s.press(true), s.press(false), s.press(true)]); check("... three too", s.on() === false, s.shown.join());
}
{
  const t = settingsTable({ default: { id: "default", recordAudio: true } }), s = make(t); await s.load(); check("what is saved is shown", s.on() === true);
  await Promise.all([s.press(false), s.press(true), s.press(false)]); check("three quick presses that are saved: the last one", s.on() === false && t.rows.default.recordAudio === false);
}
for (const [ok, end] of [[[true, false], true], [[false, true], false]]) {
  const answers = [], shown = [], s = createSavedSwitch({ read: async () => false, save: () => new Promise((r) => { answers.push(r); }), show: (on) => shown.push(on) });
  const both = [s.press(true), s.press(false)]; answers[0](ok[0]); await both[0]; const between = shown.at(-1); answers[1](ok[1]); await both[1];
  check(`on, then off; saved: ${ok.join(", ")}: it stands at ${end}, and moves no more than that`, between === false && shown.at(-1) === end, shown.join());
}
{
  let answer = null; const shown = [], s = createSavedSwitch({ read: () => new Promise((r) => { answer = r; }), save: async () => false, show: (on) => shown.push(on) });
  const loading = s.load(), press = s.press(true); answer(true); await loading; await press; check("a press before the saved value has come: that value counts when the press is not saved", shown.at(-1) === true, shown.join());
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
