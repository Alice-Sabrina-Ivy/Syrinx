// delete-all-test.js — "Delete all data on this device" (src/utils/deleteAll.js): the one event that empties what is in memory, the choices kept in
// localStorage, and that every part that holds something of the user's answers it. In the built page: scripts/settings-smoke.mjs.
//
//   node tests/data/delete-all-test.js

import { readdirSync, readFileSync } from "node:fs";
import { deleteFromMemory, deleteKeptChoices, exporting, exportsComplete, joinOtherTabs, onDeleteAll, tellOtherTabs } from "../../src/utils/deleteAll.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}`); } else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}

check("no page (a unit test, a worker): nothing to listen to", typeof onDeleteAll(() => {}) === "function");
{
  globalThis.window = new EventTarget(); const heard = [];
  const off = onDeleteAll((how) => heard.push(how.elsewhere)); deleteFromMemory(); off(); deleteFromMemory();
  check("everybody who asked is told, until they stop", heard.join() === "false", heard.join());
}
{
  // Two tabs: here and there, each with a window of its own.
  const lines = [], line = () => { const me = { onmessage: null, postMessage: (data) => { for (const x of lines) if (x !== me) x.onmessage?.({ data }); }, close: () => { lines.splice(lines.indexOf(me), 1); } }; lines.push(me); return me; }, heard = [], there = line(); let told = 0; there.onmessage = () => { told++; };
  const off = onDeleteAll((how) => heard.push(how.elsewhere)); tellOtherTabs(); const leave = joinOtherTabs(line); tellOtherTabs();
  check("the other tabs are told once the page has joined them, this one not by itself", told === 1 && heard.length === 0, `${told} ${heard}`);
  there.postMessage("deleted"); check("what is deleted in another tab is forgotten here, and told as that", heard.join() === "true", heard.join());
  leave(); there.postMessage("deleted"); tellOtherTabs(); check("... no more after leaving", heard.length === 1 && told === 1); off();
  let threw = false; try { joinOtherTabs(() => { throw new Error("SecurityError"); })(); tellOtherTabs(); } catch { threw = true; } check("a browser that lets no page speak to another: no throw", !threw);
}
{
  const run = () => { let end; const done = new Promise((r) => { end = r; }); exporting(done); return end; };
  check("no export under way: everything can be deleted at once", await exportsComplete());
  const first = run(), second = run(), said = []; const wait = exportsComplete().then((x) => said.push(x)); first(true); await new Promise((r) => { setTimeout(r, 5); }); const early = said.length; second(true); await wait;
  check("exports under way: a deletion waits for the last of them", early === 0 && said.join() === "true", `${early} ${said}`);
  const third = run(), told = exportsComplete(); third(false); check("one that fails: nothing is to be deleted", await told === false); check("... and the next deletion goes on", await exportsComplete());
}
{
  const kept = { syrinx_layout: "meters", syrinx_graphs: "pitch", another_page: "1" };
  deleteKeptChoices(() => Object.defineProperty(kept, "removeItem", { value: (k) => { delete kept[k]; }, enumerable: false }));
  check("this page's choices go, another page's of the same address stay", Object.keys(kept).join() === "another_page", Object.keys(kept).join());
  let threw = false; try { deleteKeptChoices(() => { throw new Error("blocked"); }); } catch { threw = true; }
  check("site data blocked: no throw", !threw);
}
{
  const root = new URL("../../src/", import.meta.url), code = (f) => readFileSync(new URL(f, root), "utf8").replace(/\r\n/g, "\n");
  const files = readdirSync(root, { recursive: true }).map((f) => f.replaceAll("\\", "/")).filter((f) => /\.jsx?$/.test(f));
  const keys = files.flatMap((f) => [...code(f).matchAll(/(?:_KEY|\bKEY) = "([^"]+)"/g)].map((m) => m[1])).filter((k) => !k.includes(":"));
  check("everything in localStorage has the page's name in front", keys.length === 5 && keys.every((k) => k.startsWith("syrinx_")), keys.join());
  const answers = files.filter((f) => /\bonDeleteAll\(/.test(code(f)) && f !== "utils/deleteAll.js").sort().join();
  check("who answers: the lines, the last minute and the choices, the recording, Settings' own switch, \"Likely heard as\", History, the meters' trails, the exercises, the lab, the Voice Shaper",
    answers === "App.jsx,components/CombinedDashboard.jsx,components/DataManagement.jsx,components/HeardAsPanel.jsx,components/SessionHistory.jsx,components/useCueRows.js,exercises/ExercisesView.jsx,resonance-lab/labPipeline.js,voice-preview/VoicePreviewCard.jsx", answers);
  const app = code("App.jsx"), back = /const readChoices = useCallback\(async \(\) => \{([\s\S]*?)\n {2}\}, \[/.exec(app)?.[1] ?? "", choices = [...app.matchAll(/const \[(\w+), (set\w+)\] = useState\((?:load\w+|\w+_DEFAULT|false|null)\);/g)].map((m) => m[2])
    .filter((s) => /^set(Direction|SavedDirection|HeardAsEnabledState|VoiceGateEnabledState|LabEnabledState|ExtendedPitchState|Layout|PitchReaderState|ResonanceReaderState)$/.test(s));
  const missing = choices.filter((s) => !back.includes(`${s}(`) && !(s === "setLabEnabledState" && back.includes("showLab(lab)")));
  check("every choice App holds is what is stored then, and none is saved again", choices.length === 9 && missing.length === 0 && !/\bsave\w*\(|\bchange\w*\(/.test(back), `${choices.length}: ${missing.join()}`);
  const kept = [...app.matchAll(/ {2}function (change\w+|confirmDirection)\([^]*?\n {2}\}/g)].filter((m) => m[0].includes("db.settings")), uncounted = kept.filter((m) => !m[0].includes("choicesRef.current++")).map((m) => m[1]);
  check("... and each choice that goes to the database counts, so that one made while they are read is not lost", kept.length === 6 && uncounted.length === 0, `${kept.length}: ${uncounted}`);
  const sheet = code("components/DataManagement.jsx"), at = []; for (const t of ["async function deleteAllData", "if (!(await exportsComplete())) return;", "emptyDatabase(db)", "return;", "deleteKeptChoices();", "deleteFromMemory();", "tellOtherTabs();"]) at.push(sheet.indexOf(t, at.at(-1) ?? 0));
  check("an export under way first, then the database; only when that is done the choices, the memory and the other tabs", at.every((x, i) => x > 0 && (i === 0 || x > at[i - 1])), at.join());
  check("both export buttons can be waited for", (sheet.match(/onClick=\{exportAll\}/g) ?? []).length === 2 && !sheet.includes("onClick={exportData}"));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
