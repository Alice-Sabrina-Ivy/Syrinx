// store.js — rows in Dexie's `exerciseResults` (src/db.js). The lessons of October 2026 wrote them; export, import and "Delete all data" go on working with them
// (utils/exportFormat.js, components/DataManagement.jsx). Training itself saves none yet. No call throws: when the browser refuses (site data blocked,
// a full disk) the answer says that nothing was saved. table: db.exerciseResults, or anything with Dexie's table API. No audio is ever saved.
import { isTrainingDirection } from "../utils/trainingDirection.js";

export const FEELS = Object.freeze(["easy", "effort", "strained"]);

/** { exerciseId, startedAt, endedAt, direction, sessionId (the session recording at the time, or null), feel, results ({} or numbers) } */
export function resultRow({ exerciseId, startedAt, endedAt, direction = null, sessionId = null, feel = null, results = {} }) {
  return {
    exerciseId, startedAt, endedAt,
    direction: isTrainingDirection(direction) ? direction : null,
    sessionId: Number.isFinite(sessionId) ? sessionId : null,
    feel: FEELS.includes(feel) ? feel : null,
    results: results ?? {},
  };
}

/** Add a row; resolves to its id, or null. */
export async function saveResult(table, fields) {
  try {
    return await table.add(resultRow(fields));
  } catch (err) {
    console.error("Training: could not save the result", err);
    return null;
  }
}

/** Change a saved row -> is it saved now? */
export async function updateResult(table, id, patch) {
  if (id == null) return false;
  try {
    // Dexie answers 0 for a row that already says so, too
    return (await table.update(id, patch)) > 0 || (await table.get(id)) !== undefined;
  } catch (err) {
    console.error("Training: could not update the result", err);
    return false;
  }
}

/** The newest n rows of one exercise, newest first, other than exceptId. */
export async function recentResults(table, exerciseId, n = 5, exceptId = null) {
  try {
    const rows = await table.where("exerciseId").equals(exerciseId).toArray();
    return rows.filter((r) => r.id !== exceptId).sort((a, b) => b.startedAt - a.startedAt).slice(0, n);
  } catch {
    return [];
  }
}
