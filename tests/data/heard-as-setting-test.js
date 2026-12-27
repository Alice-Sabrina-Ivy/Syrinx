// heard-as-setting-test.js — src/utils/heardAsSetting.js: the experimental
// "Likely heard as" switch is ON by default (since 2026-10-25), keeps an
// explicit off, and survives blocked storage.
//
//   node tests/data/heard-as-setting-test.js

import { loadHeardAsEnabled, saveHeardAsEnabled, HEARD_AS_DEFAULT } from "../../src/utils/heardAsSetting.js";
import { blockedTable, settingsTable } from "./settings-table.mjs";

let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log(`  PASS ${name}`); } else { failed++; console.log(`  FAIL ${name}`); }
}

const blocked = blockedTable(), hung = { get: () => new Promise(() => {}) };

check("the default is on", HEARD_AS_DEFAULT === true);
const t = settingsTable();
check("missing row -> on", (await loadHeardAsEnabled(t)) === true);
t.rows.default = { id: "default", trainingDirection: "feminine" };
check("an existing row without the field -> on (users who never touched it get the new default)", (await loadHeardAsEnabled(t)) === true);
check("save off keeps the other settings", (await saveHeardAsEnabled(t, false)) === true
  && t.rows.default.heardAsEnabled === false && t.rows.default.trainingDirection === "feminine");
check("load -> off (an explicit off persists across a reload)", (await loadHeardAsEnabled(t)) === false);
check("save on", (await saveHeardAsEnabled(t, true)) === true && t.rows.default.heardAsEnabled === true);
check("load -> on", (await loadHeardAsEnabled(t)) === true);
const fresh = settingsTable();
check("save off with no row creates the row", (await saveHeardAsEnabled(fresh, false)) === true && fresh.rows.default.heardAsEnabled === false);
t.rows.default = { id: "default", heardAsEnabled: "no" };
check("a non-boolean value is the default (on)", (await loadHeardAsEnabled(t)) === true);
check("blocked storage: load -> on (the default), no throw", (await loadHeardAsEnabled(blocked)) === true);
check("blocked storage: save -> false, no throw", (await saveHeardAsEnabled(blocked, false)) === false);
// A hung IndexedDB must not keep the app waiting: App races it against a timeout.
const raced = await Promise.race([loadHeardAsEnabled(hung), new Promise((r) => setTimeout(() => r("timeout"), 50))]);
check("hung storage: the caller's timeout wins (App keeps the default, on)", raced === "timeout");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
