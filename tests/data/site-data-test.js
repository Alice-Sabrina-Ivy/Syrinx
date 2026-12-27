// site-data-test.js — a browser that keeps the page from storing anything (src/utils/siteData.js, channelGuard.js): it is named as the reason only when it is
// one, and Dexie loads where every BroadcastChannel throws (Firefox with all cookies blocked). In the built page: scripts/settings-smoke.mjs, parts
// blocked and failing.
//
//   node tests/data/site-data-test.js

import { readFileSync } from "node:fs";
import { exportedWords, exportFirstWords, notDeleted, notDrawn, notExported, notImported, notListed, notSaved, notStarted, savedWords, SESSION_NOT_DELETED, siteDataBlocked } from "../../src/utils/siteData.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}`); } else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}
const code = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

check("blocked = reading localStorage throws; an empty or a missing one is not", siteDataBlocked(() => { throw new Error("SecurityError"); }) && !siteDataBlocked(() => ({})) && !siteDataBlocked(() => null));
{
  const raw = new Error("UnknownError Internal error.\n UnknownError Internal error."), blocked = [notSaved(true), notDeleted(true), notExported(raw, true), notImported(raw, true)], not = [notSaved(false), notDeleted(false)];
  check("blocked: one plain sentence each, with the reason, without the browser's own words", blocked.every((t) => /^That couldn't be \w+(, so nothing has changed)?: the browser doesn't let this page (store anything|use its storage)\.$/.test(t)), blocked.join(" | "));
  check("not blocked: no reason that is not known, but what to do", not.every((t) => /^That couldn't be \w+, so nothing has changed\. Please try again\.$/.test(t)), not.join(" | "));
  const said = (b) => [notStarted(b), Object.values(notListed(b)).join(". "), notDrawn(b)], names = /storage|browser/;
  check("Record, History's list and a card's graphs: the same", said(true).every((t) => names.test(t)) && said(false).every((t) => !names.test(t) && /^Couldn't [\w ]+\. Please try again\.$/.test(t)), said(false).join(" | "));
  const others = ["CombinedDashboard", "SessionHistory", "DataManagement", "PracticeDock"].filter((f) => /["'`>][^"'`<\n]*(storage (is )?unavailable|blocking site storage)/.test(code(`components/${f}.jsx`))); check("... nobody says it in words of their own", others.length === 0, others.join());
  check("... a file that is no export says so as before", notImported(new Error("Invalid export file format"), false) === "Import failed: Invalid export file format" && notExported(new Error("x"), false) === "Export failed: x");
}
{
  check("a session whose last frames could not be written: the message says that its end is lost", savedWords() === "Session saved" && savedWords({ endLost: true }) === "Session saved without its end");
  check("... one whose sound should have been kept and is not there: that; both: both", savedWords({ soundLost: true }) === "Session saved without its sound" && savedWords({ endLost: true, soundLost: true }) === "Session saved without its end and sound");
  const dash = code("components/CombinedDashboard.jsx"), given = ["saving.endLost = true;", "endLost: saving.endLost, soundLost: "].map((t) => dash.indexOf(t)), shown = ["endLost", "soundLost"].every((k) => code("App.jsx").includes(`${k}={savedToast.${k}}`)) && code("components/PracticeDock.jsx").includes("savedWords({ endLost, soundLost })");
  check("... from the write that fails to the words", given[0] > 0 && given[1] > given[0] && shown, `${given} ${shown}`);
  const asked = ["soundWantedRef.current = recordAudio;", "if (recordAudio && streamRef?.current)", "soundLost: soundWantedRef.current && !audioBlob"].map((t) => dash.indexOf(t));
  check("... the sound: what was asked for before the recorder is tried, against what there is at the end", asked[0] > 0 && asked[1] > asked[0] && asked[2] > asked[1], asked.join());
}
{
  const settings = code("components/DataManagement.jsx"), history = code("components/SessionHistory.jsx");
  check("the export says that its file leaves out the kept sound, only where there is some", exportedWords(false) === "Export complete!" && exportedWords(true) === "Export complete, without the sound recordings" && exportFirstWords(false) === "Export first" && exportFirstWords(true) === "Export first (without the sound)"
    && settings.includes("sound = sessions.some((s) => s.audioBlob);") && settings.includes("exportedWords(sound)") && settings.includes("{exportFirstWords(soundKept)}") && !/["'`>\n] *Export (first|complete)/.test(settings));
  check("a session that cannot be deleted in History: its card says so and what to do", SESSION_NOT_DELETED === "Couldn't delete this session. Please try again." && /if \(!gone\) setNotDeletedId\(id\);/.test(history) && /notDeleted=\{notDeletedId === session\.id\}/.test(history) && /\{notDeleted && <p role="alert"[^>]*>\{SESSION_NOT_DELETED\}<\/p>\}/.test(history));
}
{
  class Refuses { constructor() { throw new Error("SecurityError: The operation is insecure."); } }
  globalThis.BroadcastChannel = Refuses; await import("../../src/utils/channelGuard.js");
  let threw = null; try { await import("dexie"); } catch (e) { threw = e; }
  check("every BroadcastChannel throws: Dexie loads all the same, without one", threw === null && typeof BroadcastChannel === "undefined", String(threw));
  const at = [...code("db.js").matchAll(/^import .*"([^"]+)";$/gm)].map((m) => m[1]); check("... the guard is imported right before Dexie", at.join() === "./utils/channelGuard,dexie", at.join());
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
