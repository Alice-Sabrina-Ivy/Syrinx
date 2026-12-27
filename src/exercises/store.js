// store.js — the lessons' saved results in Dexie (`exerciseResults`, src/db.js). No call
// throws: when the browser refuses (site data blocked, a full disk) a lesson still runs, and
// the answer says that nothing was saved (the result card tells the user). Pass db.exerciseResults (or anything with Dexie's table API) as `table`.

import { resultRow } from "./results.js";

/** Add a row; resolves to its id, or null. */
export async function saveResult(table, fields) {
  try {
    return await table.add(resultRow(fields));
  } catch (err) {
    console.error("Exercises: could not save the result", err);
    return null;
  }
}

/** Change a saved row (the feel answer, the numbers, the end time) -> is it saved now? */
export async function updateResult(table, id, patch) {
  if (id == null) return false;
  try {
    // Dexie answers 0 for a row that already says so, too
    return (await table.update(id, patch)) > 0 || (await table.get(id)) !== undefined;
  } catch (err) {
    console.error("Exercises: could not update the result", err);
    return false;
  }
}

const savedNumbers = (r) => (r ? { levelHz: r.levelHz, inBandPct: r.inBandPct, voicedS: r.voicedS } : {});

/**
 * Keeps the open lesson's row (session.js: rowId, result, feel) in the table, and says in the session's
 * `saved` whether it is there: null while it is being written, false when the browser refused. The next
 * answer then tries again.
 */
export function createRunSaver(session, table) {
  let writing = null; // the run (startedAt) whose row is being added
  let late = null; // { startedAt, feel }: answered meanwhile; it counts though the lesson closes before the row is there
  const note = (startedAt, patch) => { if (session.getState().startedAt === startedAt) session.setSaved(patch); };

  async function change() {
    const { rowId, startedAt, feel, result } = session.getState();
    note(startedAt, { saved: await updateResult(table, rowId, { feel, results: savedNumbers(result), endedAt: Date.now() }) });
  }

  /** Add the run's row: when its result card is reached. */
  async function save(direction, sessionId) {
    const { lessonId, startedAt, feel, result } = session.getState();
    writing = startedAt;
    const rowId = await saveResult(table, {
      exerciseId: lessonId, startedAt, endedAt: Date.now(), direction, sessionId, feel, results: savedNumbers(result),
    });
    if (writing === startedAt) writing = null;
    const answer = late?.startedAt === startedAt ? late.feel : null;
    if (answer !== null) late = null;
    note(startedAt, { rowId, saved: answer !== null && rowId !== null ? null : rowId !== null });
    if (answer !== null && rowId !== null) note(startedAt, { saved: await updateResult(table, rowId, { feel: answer, endedAt: Date.now() }) });
  }

  return {
    save,
    isWriting: (startedAt) => writing === startedAt,
    /** The measured numbers have changed: the row follows. */
    follow: change,
    /** The answer to "How did that feel?" */
    async answer(feel, direction, sessionId) {
      const { rowId, startedAt } = session.getState();
      session.setSaved({ feel, saved: null });
      if (rowId !== null) await change();
      else if (writing === startedAt) late = { startedAt, feel };
      else await save(direction, sessionId);
    },
  };
}

/** { [exerciseId]: the newest row's startedAt } over every saved row. */
export async function lastDoneByLesson(table) {
  try {
    const out = {};
    await table.orderBy("startedAt").each((row) => {
      if (typeof row.exerciseId === "string") out[row.exerciseId] = row.startedAt;
    });
    return out;
  } catch {
    return {};
  }
}

/** The newest `n` rows of one lesson, newest first, other than `exceptId`. */
export async function recentResults(table, exerciseId, n = 5, exceptId = null) {
  try {
    const rows = await table.where("exerciseId").equals(exerciseId).toArray();
    return rows
      .filter((r) => r.id !== exceptId)
      .sort((a, b) => b.startedAt - a.startedAt)
      .slice(0, n);
  } catch {
    return [];
  }
}
