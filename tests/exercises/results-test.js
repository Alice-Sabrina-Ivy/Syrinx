// results-test.js — what the guided exercises measure and save (src/exercises/results.js,
// src/exercises/store.js). docs/guided-exercises-design.md §8.
//   - "Count on your target": the median pitch LEVEL and the in-band share follow the
//     session statistics' own rule (computeSummaryStats on the same frames); no band for
//     "Just exploring" or no goal; under 3 s of voice nothing is reported; what a session
//     leaves out (hidden by the page, somebody else's voice, the other pitch detector) is
//     left out here, a held note counts, and below a masculine band is neither in nor out.
//   - The frame log keeps the frames in the session-statistics shape.
//   - Saved rows are sanitised (direction, feel, sessionId); store helpers against a fake
//     Dexie table: save, update, last done per lesson, recent rows; a blocked table never throws.
//   - The open lesson's row (createRunSaver): what the card says of it is what the table has.
//
//   node tests/exercises/results-test.js
import { countResult, createFrameLog, resultRow, MIN_VOICED_S, isImportableResult, resultKey } from "../../src/exercises/results.js";
import { createLessonSession } from "../../src/exercises/session.js";
import { createRunSaver, saveResult, updateResult, lastDoneByLesson, recentResults } from "../../src/exercises/store.js";
import { computeSummaryStats } from "../../src/utils/sessionStats.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}

// frames at 25 ms: `spec` = [[seconds, hz | null], …] in order
function frames(spec) {
  const out = [];
  let t = 0;
  for (const [s, hz] of spec) {
    for (let i = 0; i < Math.round(s / 0.025); i++) {
      out.push({ timestampMs: t, voiced: hz != null, f0: hz });
      t += 25;
    }
  }
  return out;
}

console.log("count result");
{
  const f = frames([[3, 180], [1, null], [2, 140]]);
  const r = countResult(f, "feminine");
  const stats = computeSummaryStats(f, { directionLog: [{ atMs: 0, direction: "feminine" }] });
  check("in-band share = the session statistics' figure on the same frames", r.inBandPct === stats.pctTimeInPitchTarget, `${r.inBandPct} vs ${stats.pctTimeInPitchTarget}`);
  check("…3 s at 180 Hz in the 165–255 band, 2 s at 140 below it: about 65 % (the level takes ~0.75 s to follow)", r.inBandPct >= 60 && r.inBandPct <= 68, String(r.inBandPct));
  check("median level is the level (180 Hz, the larger part)", r.levelHz === 180, String(r.levelHz));
  check("voiced time from voiced frames only", r.voicedS === 5, String(r.voicedS));
}
{
  const f = frames([[4, 120]]);
  check("masculine band 85–155: all in", countResult(f, "masculine").inBandPct === 100);
  check("androgynous band 145–175: none in", countResult(f, "androgynous").inBandPct === 0);
  check("exploring: a level, no band share", countResult(f, "exploring").inBandPct === null && countResult(f, "exploring").levelHz === 120);
  check("no goal: a level, no band share", countResult(f, null).inBandPct === null);
}
check(`under ${MIN_VOICED_S} s of voice: nothing reported`, countResult(frames([[2.9, 200], [5, null]]), "feminine") === null);
check("no frames: nothing reported", countResult([], "feminine") === null);
{
  // the level is a 1.5 s running median: a short excursion doesn't move it
  const f = frames([[2, 200], [0.3, 400], [2, 200]]);
  check("a 0.3 s excursion does not change the level", countResult(f, "feminine").levelHz === 200);
}

console.log("\nthe frames a session leaves out");
{
  // through the log, as a card collects them; the same frames as a session's rows
  const session = (spec) => {
    const log = createFrameLog(), rows = [];
    let t = 0;
    for (const [s, frame] of spec) for (let i = 0; i < Math.round(s / 0.025); i++) { log.push(frame, t); rows.push({ ...frame, timestampMs: t, f1: null, f2: null, f3: null, spectralTilt: null, hnr: null }); t += 25; }
    return { log, rows };
  };
  const voice = { voiced: true, f0: 200, voiceGate: "voice", detector: "net" };
  const all = session([
    [4, voice], [3, { ...voice, f0: 120, voiceGate: "hidden" }], [2, { ...voice, voiced: false, own: false, f0: 110 }],
    [1, { ...voice, f0: 210, voiceGate: "held" }], [2, { voiced: true, f0: 130, voiceGate: "voice" }], [1, { voiced: false, f0: null, voiceGate: "novoice", detector: "net" }],
  ]);
  const r = countResult(all.log.frames(), "feminine"), stats = computeSummaryStats(all.rows, { directionLog: [{ atMs: 0, direction: "feminine" }] });
  check("hidden moments, somebody else's voice and the earlier detector's few frames are in no figure", r.levelHz === 200 && r.inBandPct === 100, JSON.stringify(r));
  check("... as in the session's own", stats.pctTimeInPitchTarget === r.inBandPct && stats.detector === "net" && Math.round(r.voicedS) === stats.voicedDurationSeconds, JSON.stringify([stats.pctTimeInPitchTarget, stats.voicedDurationSeconds]));
  check("the voice so far: what counts, the held note and both detectors' frames too", all.log.voicedSeconds() === 7 && r.voicedS === 7, String(all.log.voicedSeconds()));
  const deep = countResult(frames([[6, 78], [2, 120]]), "masculine");
  check("masculine, below the band: said as its own share, not as out", deep.inBandPct + deep.deepPct === 100 && deep.deepPct > 70 && deep.levelHz === 78, JSON.stringify(deep));
  check("the other goals have no such share", ["feminine", "androgynous", "exploring", null].every((d) => countResult(frames([[6, 78]]), d).deepPct === 0));
}

console.log("\nframe log");
{
  const log = createFrameLog();
  log.push({ voiced: true, f0: 200 }, 10);
  log.push({ voiced: true, f0: null }, 35);   // voiced flag without a pitch: not counted
  log.push({ voiced: false, f0: null }, 60);
  log.push({ voiced: true, f0: 210, voiceGate: "voice", detector: "net", hnr: 12 }, 85);
  check("voiced seconds count frames with a pitch", Math.abs(log.voicedSeconds() - 0.05) < 1e-9);
  check("frames() in the statistics shape", JSON.stringify(log.frames()) === JSON.stringify([
    { timestampMs: 10, voiced: true, f0: 200 }, { timestampMs: 35, voiced: true, f0: null },
    { timestampMs: 60, voiced: false, f0: null }, { timestampMs: 85, voiced: true, f0: 210, voiceGate: "voice", detector: "net" }]));
  log.clear();
  check("clear()", log.length === 0 && log.voicedSeconds() === 0);
}

console.log("\nsaved rows");
{
  const r = resultRow({ exerciseId: "P6", startedAt: 1, endedAt: 2, direction: "sideways", sessionId: "x", feel: "great", results: { levelHz: 180 } });
  check("unknown direction / feel / non-numeric sessionId become null", r.direction === null && r.feel === null && r.sessionId === null && r.results.levelHz === 180);
  const r2 = resultRow({ exerciseId: "R3", startedAt: 1, endedAt: 2, direction: "masculine", sessionId: 7, feel: "strained" });
  check("valid fields kept, no results = {}", r2.direction === "masculine" && r2.sessionId === 7 && r2.feel === "strained" && JSON.stringify(r2.results) === "{}");
  check("no audio fields", !Object.keys(r2).some((k) => /audio|pcm|blob/i.test(k)));
  check("importable: string id + numeric startedAt", isImportableResult(r2) && !isImportableResult({ exerciseId: "P6" }) && !isImportableResult({ startedAt: 1 }));
  check("key", resultKey(r2) === "R3@1");
}

console.log("\nstore");
function fakeTable() {
  const rows = new Map();
  let next = 1;
  return {
    rows,
    async add(row) { const id = next++; rows.set(id, { ...row, id }); return id; },
    // as Dexie: 0 for a row that is not there, and for one that already says so
    async update(id, patch) {
      const was = rows.get(id);
      if (!was || Object.entries(patch).every(([k, v]) => was[k] === v)) return 0;
      rows.set(id, { ...was, ...patch });
      return 1;
    },
    async get(id) { return rows.get(id); },
    orderBy() { return { each: async (fn) => { [...rows.values()].sort((a, b) => a.startedAt - b.startedAt).forEach(fn); } }; },
    where() { return { equals: (v) => ({ toArray: async () => [...rows.values()].filter((r) => r.exerciseId === v) }) }; },
  };
}
{
  const t = fakeTable();
  const a = await saveResult(t, { exerciseId: "P6", startedAt: 100, endedAt: 200, direction: "feminine", results: { levelHz: 170 } });
  const b = await saveResult(t, { exerciseId: "P6", startedAt: 300, endedAt: 400, direction: "feminine", results: { levelHz: 175 } });
  await saveResult(t, { exerciseId: "R1", startedAt: 250, endedAt: 260 });
  check("save returns ids", a === 1 && b === 2);
  check("update the feel", (await updateResult(t, b, { feel: "easy" })) === true && t.rows.get(b).feel === "easy");
  check("the same answer again is saved; a row that is gone is not", (await updateResult(t, b, { feel: "easy" })) === true && (await updateResult(t, 99, { feel: "easy" })) === false && !t.rows.has(99));
  const last = await lastDoneByLesson(t);
  check("last done per lesson = the newest startedAt", last.P6 === 300 && last.R1 === 250);
  const recent = await recentResults(t, "P6", 5, b);
  check("recent rows, newest first, the current run left out", recent.length === 1 && recent[0].id === a);
}
{
  const broken = { add: async () => { throw new Error("blocked"); }, update: async () => { throw new Error("blocked"); },
    orderBy: () => { throw new Error("blocked"); }, where: () => { throw new Error("blocked"); } };
  const origError = console.error;
  console.error = () => {};
  const ok = (await saveResult(broken, { exerciseId: "P6", startedAt: 1 })) === null && (await updateResult(broken, 1, {})) === false
    && JSON.stringify(await lastDoneByLesson(broken)) === "{}" && (await recentResults(broken, "P6")).length === 0;
  console.error = origError;
  check("blocked storage: nothing throws (the lesson still runs)", ok);
}

console.log("\nthe open lesson's row");
{
  const player = () => ({ subscribe: () => () => {}, getState: () => ({ playing: null }), play() {}, stop() {}, close() {} });
  const origError = console.error;
  const run = (id = "P6") => {
    const table = fakeTable(), session = createLessonSession({ createPlayer: player });
    session.open(id, { now: 1000 });
    session.setSaved({ result: { levelHz: 180, inBandPct: 60, deepPct: 0, voicedS: 5 }, measuredFrames: 200 });
    return { table, session, saver: createRunSaver(session, table), row: () => [...table.rows.values()] };
  };
  {
    const { session, saver, row } = run();
    await saver.save("feminine", 7);
    check("the result card is reached: one row, with its numbers and the session of that time", row().length === 1 && row()[0].results.levelHz === 180 && !("deepPct" in row()[0].results) && row()[0].sessionId === 7 && row()[0].feel === null && session.getState().saved === true);
    const answered = saver.answer("easy", "feminine", 7);
    check("an answer is not called saved before it is", session.getState().feel === "easy" && session.getState().saved === null);
    await answered;
    check("... then it is, in the same row", session.getState().saved === true && row().length === 1 && row()[0].feel === "easy");
    session.setSaved({ result: null }); await saver.follow();
    check("the numbers changed (the step started over): the row follows and keeps the answer", JSON.stringify(row()[0].results) === "{}" && row()[0].feel === "easy");
  }
  {
    const { table, session, saver, row } = run();
    let go; const add = table.add; table.add = async (r) => { await new Promise((f) => { go = f; }); return add(r); };
    const writing = saver.save("feminine", null);
    check("being written: the card does not write it again", saver.isWriting(1000));
    await saver.answer("effort", "feminine", null); session.close(); go(); await writing;
    check("answered before the row was there, and the lesson closed: the answer is in it", row().length === 1 && row()[0].feel === "effort" && session.getState().saved === null && session.getState().rowId === null);
  }
  {
    const { table, session, saver, row } = run();
    const add = table.add; table.add = async () => { throw new Error("QuotaExceededError"); };
    console.error = () => {};
    await saver.save("feminine", null); await saver.answer("easy", "feminine", null);
    console.error = origError;
    check("a full disk: said, nothing is in the table", session.getState().saved === false && row().length === 0);
    table.add = add; await saver.answer("easy", "feminine", null);
    check("room again: the next press on an answer saves the run", session.getState().saved === true && row().length === 1 && row()[0].feel === "easy" && row()[0].results.levelHz === 180);
    table.rows.clear(); await saver.answer("strained", "feminine", null);
    check("the row was deleted elsewhere: not called saved, and it does not come back", session.getState().saved === false && row().length === 0);
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
