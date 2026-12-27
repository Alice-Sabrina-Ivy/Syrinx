// session-frames-test.js — a session and its frames go together (src/utils/sessionFrames.js): none is written for a session that is gone, "Delete all
// data" empties every table or none, and frames without a session go once a recording has begun. The database is a stand-in (session-db.mjs); with the browser's own:
// scripts/settings-smoke.mjs, parts failing, saving, tabs, start and large.
//
//   node tests/data/session-frames-test.js

import { readFileSync } from "node:fs";
import { addFrames, databaseFirst, emptyDatabase, readFrames, removeLostFrames, removeSession } from "../../src/utils/sessionFrames.js";
import { sessionDb } from "./session-db.mjs";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}`); } else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}
const of = (sessionId, n) => Array.from({ length: n }, (_, i) => ({ sessionId, timestampMs: 25 * i })), size = (db) => Object.values(db.rows).map((r) => r.length).join();
const full = () => sessionDb({ sessions: [{ id: 1 }, { id: 2 }], frames: [...of(1, 3), ...of(2, 4)], settings: [{ id: "default" }], exerciseResults: [{ id: 1 }] });

{
  const db = full();
  check("frames of a session that is there are written", await addFrames(db, 2, of(2, 5)) === true && db.rows.frames.length === 12);
  check("... of one that is gone: none", await addFrames(db, 3, of(3, 5)) === false && db.rows.frames.length === 12);
  const [there] = await Promise.all([addFrames(db, 2, of(2, 5)), removeSession(db, 2), addFrames(db, 2, of(2, 5))]);
  check("a session deleted between two writes leaves no frames", there === true && size(db) === "1,3,1,1", size(db));
  db.fail.add("frames.bulkAdd"); let threw = false; try { await addFrames(db, 1, of(1, 2)); } catch { threw = true; }
  check("a database error throws, and nothing is written", threw && size(db) === "1,3,1,1", size(db));
}
{
  const db = full(), late = []; await Promise.all([addFrames(db, 1, of(1, 2)), emptyDatabase(db), addFrames(db, 1, of(1, 2)).then((x) => late.push(x))]);
  check("Delete all data: every table is empty, and what a recording writes after it is refused", size(db) === "0,0,0,0" && late[0] === false, size(db));
  for (const t of ["sessions", "frames", "settings", "exerciseResults"]) {
    const half = full(); half.fail.add(`${t}.clear`); let threw = false; try { await emptyDatabase(half); } catch { threw = true; }
    check(`... ${t} cannot be emptied: it throws, and none is`, threw && size(half) === "2,7,1,1", size(half));
  }
}
{
  const db = sessionDb({ sessions: [{ id: 5, endedAt: 1 }, { id: 6 }], frames: [...of(3, 9), ...of(4, 1), ...of(5, 2), ...of(6, 2), ...of(9, 4)] });
  const gone = await removeLostFrames(db, (id) => id === 9), left = [...new Set(db.rows.frames.map((f) => f.sessionId))].join();
  check("frames without a session go, also of an unfinished one's neighbours; those of a recording in another tab stay", gone.join() === "3,4" && left === "5,6,9" && db.rows.frames.length === 8, `${gone} | ${left}`);
  check("... and go once that tab is closed", (await removeLostFrames(db, () => false)).join() === "9" && (await removeLostFrames(db, () => false)).length === 0);
  db.log(); await removeLostFrames(db, () => false); check("nothing lost: nothing is written", db.log().every((c) => /firstKey|primaryKeys/.test(c)));
}
{
  // 40 sessions of 2,000 frames, four of them deleted (the first, two neighbours, the last), and a stray one far above.
  const gone = [1, 17, 18, 40], ids = Array.from({ length: 40 }, (_, i) => i + 1), frames = [...ids, 90].flatMap((id) => of(id, 2000));
  const db = sessionDb({ sessions: ids.filter((id) => !gone.includes(id)).map((id) => ({ id })), frames }); db.read(); db.log();
  const lost = await removeLostFrames(db, () => true), looks = db.log(), read = db.read(); // a recording in every one of them: only the search
  check("the search looks at the sessions and at one frame in each stretch without one, not at every frame", lost.length === 0 && read <= 36 + 5 && looks.length <= 1 + 5 + 4, `${read} looked at, ${looks.length} calls`);
  const all = await removeLostFrames(db, () => false); check("... and finds them all", all.join() === "1,17,18,40,90" && db.rows.frames.length === 36 * 2000, all.join());
}
{
  // A long one goes in steps, and a recording that starts meanwhile gets in between them.
  const db = sessionDb({ sessions: [{ id: 9 }], frames: of(4, 45100) }), at = []; const going = removeLostFrames(db, () => false);
  while (db.rows.frames.length === 45100) await new Promise((r) => { setImmediate(r); });
  for (let i = 0; i < 3; i++) at.push(await addFrames(db, 9, of(9, 1)) && db.rows.frames.filter((f) => f.sessionId === 4).length);
  await going; const calls = db.log(); check("a long lost stretch goes in steps, others get to the database in between", at.every((n) => n > 30000) && db.rows.frames.length === 3, `left when a frame was written: ${at}`);
  const steps = calls.filter((c) => /^frames\.(keysWhere|bulkDelete)/.test(c)); check("... each looks for its frames where it deletes them, and the last finds none", steps.length === 2 * 92 && steps.every((c, i) => c === ["frames.keysWhere", "frames.bulkDelete"][i % 2]), steps.length);
}
{
  // Seven sessions deleted in History, one right after the other: a step of one of them is all that a recording has to wait for.
  const ids = [1, 2, 3, 4, 5, 6, 7], db = sessionDb({ sessions: [...ids, 9].map((id) => ({ id })), frames: ids.flatMap((id) => of(id, 3000)) }), n = () => db.rows.frames.filter((f) => f.sessionId !== 9).length, waits = [];
  const going = ids.map((id) => removeSession(db, id)); while (n() > 20000) await new Promise((r) => { setImmediate(r); });
  for (let i = 0; i < 5; i++) { const at = n(); await databaseFirst(() => addFrames(db, 9, of(9, 1))); waits.push(at - n()); await new Promise((r) => { setImmediate(r); }); }
  await Promise.all(going); check("sessions deleted one after the other: one removal at a time", Math.max(...waits) <= 500 && size(db) === "1,5,0,0", `${waits} | ${size(db)}`);
  const bad = sessionDb({ sessions: [{ id: 1 }, { id: 2 }], frames: [...of(1, 3), ...of(2, 3)] }); bad.fail.add("frames.bulkDelete"); const first = removeSession(bad, 1).catch((e) => e.message); await first; bad.fail.clear(); await removeSession(bad, 2);
  check("... one that fails says so and does not hold up the next", (await first) === "frames.bulkDelete fails" && size(bad) === "0,3,0,0", `${await first} | ${size(bad)}`);
}
{
  // The removal stands still while somebody waits for the database, whoever is done first, and also when that fails; then it goes on.
  const tick = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => { setImmediate(r); }); };
  const db = sessionDb({ sessions: [{ id: 9 }], frames: of(4, 9000) }), n = () => db.rows.frames.length, going = removeLostFrames(db, () => false); while (n() === 9000) await tick(1);
  let saved, opened; const one = databaseFirst(() => new Promise((r) => { saved = r; })), two = databaseFirst(() => new Promise((_, no) => { opened = no; })).catch((e) => e); await tick(5); const at = n(); await tick(60); const still = n() === at; saved("kept"); await tick(60); const stillOne = n() === at;
  opened(new Error("no")); const answers = [await one, (await two).message]; await going; check("the removal waits while a recording is saved or a session is read, and goes on afterwards", at > 0 && still && stillOne && n() === 0 && answers.join() === "kept,no", `${at} left, ${still}, ${stillOne}, ${n()}, ${answers}`);
}
{
  // A recording starts, here or in another tab, while the search is under way: it is above every session the search knows of.
  const db = sessionDb({ sessions: [{ id: 5 }], frames: [...of(2, 3), ...of(5, 3)] }), searching = removeLostFrames(db, () => false);
  db.rows.sessions = [...db.rows.sessions]; await new Promise((r) => { setImmediate(r); }); await new Promise((r) => { setImmediate(r); }); db.rows.sessions.push({ id: 6 }); await addFrames(db, 6, of(6, 4));
  check("a recording that starts during the search keeps its frames", (await searching).join() === "2" && size(db) === "2,7,0,0", size(db));
}
{
  const db = sessionDb({ sessions: [{ id: 1 }, { id: 2 }], frames: [...of(1, 15000), ...of(2, 3), ...of(1, 15000), ...of(2, 7)] }), all = await readFrames(db, 1), few = await readFrames(db, 2);
  check("a session's frames are read in steps, in order, none of another's among them", all.length === 30000 && all.every((f, i) => f.sessionId === 1 && (i === 0 || f.id > all[i - 1].id)) && few.length === 10 && (await readFrames(db, 3)).length === 0 && db.log().filter((c) => c === "frames.between").length >= 4);
  let at = null; await removeSession(db, 1, () => { at = size(db); }); check("a deleted session is gone at once, its frames follow", at === "1,30010,0,0" && size(db) === "1,10,0,0", `${at} | ${size(db)}`);
}
{
  const db = sessionDb({ sessions: [], frames: [...of(2, 3), ...of(7, 1000)] }); check("no session at all: every frame goes", (await removeLostFrames(db, () => false)).join() === "2,7" && db.rows.frames.length === 0);
}
{
  const src = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n"), all = ["components/CombinedDashboard.jsx", "components/SessionHistory.jsx", "components/DataManagement.jsx", "utils/sessionRepair.js"].map(src);
  check("nobody writes or deletes frames in another way (an import has a transaction of its own)", all.every((c) => !/frames\.(clear|add|put|bulkPut)\(|frames\.where\([^)]*\)\.equals\([^)]*\)\.delete/.test(c)) && all.map((c) => (c.match(/frames\.bulkAdd\(/g) ?? []).length).join() === "0,0,1,0");
  check("Record, Stop & save and a card in History go before a removal", /databaseFirst\(async \(\) => \{/.test(all[0]) && all[0].includes("databaseFirst(() => saveRecording(saving))") && all[1].includes('databaseFirst(() => db.frames.where("sessionId")'));
  check("the search asks the Web Locks first", /return \(id\) => heldLocks\.has\(LOCK_PREFIX \+ id\);/.test(all[3]) && all[3].includes("removeLostFrames(db, await recordingNow())"));
  const run = /async function run\(\) \{[^]*?\n\}/.exec(all[3])?.[0] ?? ""; check("... and is not made at the page's start, when somebody may be about to record, but once a recording has begun", run.length > 0 && !run.includes("removeLost") && /setRecording\(true\);\n +removeLostFramesOnce\(\);/.test(all[0]));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
