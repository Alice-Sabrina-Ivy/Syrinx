// saved-goal-test.js — last time's goal that comes late from the browser's storage (src/utils/savedGoal.js), read as the page reads it, from a settings
// table that answers after a while; and that App and the sheet use it so.
//
//   node tests/site/saved-goal-test.js
import { readFileSync } from "node:fs";
import { createSavedGoal, GOAL_WAIT_MS } from "../../src/utils/savedGoal.js";
import { loadTrainingDirection } from "../../src/utils/trainingDirection.js";
import { loadLabEnabled } from "../../src/utils/labSetting.js";
import { loadVoiceGateEnabled } from "../../src/utils/voiceGateSetting.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";
const { check, done } = makeChecker();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const row = { id: "default", trainingDirection: "feminine", voiceGateEnabled: false, labEnabled: true };
/** A settings table that answers after `ms` (Infinity: never). */
const table = (ms, answer = row) => ({ get: () => new Promise((r) => { if (ms < Infinity) setTimeout(r, ms, answer); }) });
const WAIT = 40;
/** The page: the sheets it showed ("-" = without a goal, "+" = came late), with `during` at 60 ms, when a late sheet is up and the goal is not there yet. */
async function page(ms, { answer, during, after } = {}) {
  const goal = createSavedGoal(WAIT), shown = [];
  const stop = goal.ask(loadTrainingDirection(table(ms, answer)), (g, late) => shown.push((g ?? "-") + (late ? "+" : "")));
  await sleep(60); during?.(goal, stop); await sleep(80); after?.(goal, shown); await sleep(5);
  return shown.join(" ");
}
check("the page waits 1.5 s for it", GOAL_WAIT_MS === 1500);
check("in time: the returning user's sheet, once", await page(5) === "feminine");
check("in time, nothing saved: the first visit's", await page(5, { answer: null }) === "-" && await page(5, { answer: { id: "default" } }) === "-");
check("late: the first visit's sheet, then the returning user's", await page(100) === "- feminine+");
check("late, nothing saved: the sheet stays as it is", await page(100, { answer: { id: "default" } }) === "-");
check("never: the sheet comes all the same", await page(Infinity) === "-");
const shut = [];
createSavedGoal(WAIT).ask(loadTrainingDirection({ get: async () => { throw new Error("blocked"); } }), (g) => shut.push(g));
await sleep(60);
check("storage that is blocked: the same", shut.length === 1 && shut[0] === null);
check("somebody has pressed or typed something in the sheet: nothing changes under their hands", await page(100, { during: (g) => g.touched() }) === "-");
check("... it closes without a goal: kept for the next time", await page(100, { during: (g) => g.touched(), after: (g) => g.closed(false) }) === "- feminine+");
check("... closed before the answer came: the same", await page(100, { during: (g) => { g.touched(); g.closed(false); } }) === "- feminine+");
check("... a goal was chosen: that one stays", await page(100, { during: (g) => { g.touched(); g.closed(true); } }) === "-"
  && await page(100, { during: (g) => g.touched(), after: (g) => g.closed(true) }) === "-");
check("the page has gone: nothing is shown any more", await page(100, { during: (_, stop) => stop() }) === "-");
check("the other settings come late as they are saved", await loadLabEnabled(table(60)) === true && await loadVoiceGateEnabled(table(60)) === false);

const read = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const app = read("App.jsx"), sheet = read("components/DirectionPrompt.jsx");
const effectOf = (load) => app.slice(app.lastIndexOf("useEffect(", app.indexOf(`${load}(db.settings)`)), app.indexOf("}, [", app.indexOf(`${load}(db.settings)`)));
check("App: no setting gives up after a time", ["loadHeardAsEnabled", "loadVoiceGateEnabled", "loadLabEnabled", "loadExtendedPitchRange"].every((l) => effectOf(l).includes("live") && !effectOf(l).includes("setTimeout")));
check("App: the sheet is made anew for another goal, and says when it is touched", /<DirectionPrompt\n\s+key=\{savedDirection \?\? "none"\}\n\s+initial=\{savedDirection\}\n\s+late=\{goalCameLate\}\n\s+onTouch=\{savedGoal\.touched\}/.test(app)
  && ["pointerdown", "keydown", "click"].every((k) => sheet.includes(`"${k}"`)) && sheet.includes("window.addEventListener(k, touch, true)"));
check("App: every way out of the sheet, and Settings, says so", /function confirmDirection\([^\n]+\n\s+focusMover\.pressed\(\);\n\s+savedGoal\.closed\(true\);/.test(app)
  && /function dismissDirection\(\) \{\n\s+focusMover\.pressed\(\);\n\s+savedGoal\.closed\(false\);/.test(app) && /function changeDirection\(next\) \{\n\s+savedGoal\.closed\(true\);/.test(app));
done();
