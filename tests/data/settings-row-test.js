// settings-row-test.js — two settings saved at the same instant are both kept (src/utils/settingsRow.js), also on a first visit, when there is no row yet:
// the goal of the welcome sheet and a switch in Settings right after it. With a table that answers in order; with a real IndexedDB: scripts/settings-smoke.mjs.
//
//   node tests/data/settings-row-test.js

import { readdirSync, readFileSync } from "node:fs";
import { saveTrainingDirection } from "../../src/utils/trainingDirection.js";
import { saveHeardAsEnabled } from "../../src/utils/heardAsSetting.js";
import { saveVoiceGateEnabled } from "../../src/utils/voiceGateSetting.js";
import { saveLabEnabled } from "../../src/utils/labSetting.js";
import { saveExtendedPitchRange } from "../../src/utils/pitchRangeSetting.js";
import { blockedTable, settingsTable } from "./settings-table.mjs";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}`); } else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}

const SAVES = {
  trainingDirection: (t) => saveTrainingDirection(t, "feminine"),
  heardAsEnabled: (t) => saveHeardAsEnabled(t, false),
  voiceGateEnabled: (t) => saveVoiceGateEnabled(t, false),
  labEnabled: (t) => saveLabEnabled(t, true),
  extendedPitchRange: (t) => saveExtendedPitchRange(t, true),
};
const names = Object.keys(SAVES);
for (const a of names) {
  const lost = [];
  for (const b of names) {
    if (a === b) continue;
    const t = settingsTable();
    await Promise.all([SAVES[a](t), SAVES[b](t)]);
    if (!(a in (t.rows.default ?? {})) || !(b in t.rows.default)) lost.push(b);
  }
  check(`first visit: ${a} and at once any other setting are both kept`, lost.length === 0, `not with ${lost.join(", ")}`);
}
{
  const t = settingsTable();
  await Promise.all(names.map((k) => SAVES[k](t)));
  check("all five at once", names.every((k) => k in t.rows.default), JSON.stringify(t.rows));
}
{
  const t = settingsTable({ default: { id: "default", createdAt: 5, recordAudio: true, updatedAt: 5 } });
  await SAVES.labEnabled(t); await Promise.all([SAVES.labEnabled(t), SAVES.trainingDirection(t)]);
  const r = t.rows.default;
  check("a row that is there keeps the rest and the time it was made", r.createdAt === 5 && r.recordAudio === true && r.labEnabled === true && r.trainingDirection === "feminine" && r.updatedAt > 5, JSON.stringify(r));
}
{
  const answers = await Promise.all(names.map((k) => SAVES[k](blockedTable())));
  check("site data blocked: each answers false, no throw", answers.every((x) => x === false), JSON.stringify(answers));
}
{
  // Only settingsRow.js writes the row (an import has a transaction of its own over all tables).
  const root = new URL("../../src/", import.meta.url), code = (f) => readFileSync(new URL(f, root), "utf8"), writes = /\bsettings(Table)?\.(update|put|add|bulkPut|bulkAdd)\(/g;
  const writers = readdirSync(root, { recursive: true }).map((f) => f.replaceAll("\\", "/")).filter((f) => /\.jsx?$/.test(f)).flatMap((f) => (code(f).match(writes) ?? []).map(() => f));
  check("nothing else in src writes the settings", writers.join() === "components/DataManagement.jsx,utils/settingsRow.js", writers.join(", "));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
