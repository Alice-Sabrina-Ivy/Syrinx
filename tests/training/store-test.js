// store-test.js — rows of finished exercises (src/training/store.js): what goes into Dexie's `exerciseResults`, and that a browser which refuses never throws.
// Export, import and deletion of such rows: tests/data/export-import-test.js, tests/data/session-frames-test.js.
//
//   node tests/training/store-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { FEELS, readRow, recentResults, resultRow, saveResult, updateResult } from "../../src/training/store.js";
import { classifyImportResult } from "../../src/utils/exportFormat.js";

const { check, done } = makeChecker();

{
  const odd = resultRow({ exerciseId: "P6", startedAt: 1, endedAt: 2, direction: "sideways", sessionId: "x", feel: "great", results: { levelHz: 180 } });
  check("what it does not know becomes null", odd.direction === null && odd.feel === null && odd.sessionId === null && odd.results.levelHz === 180);
  const rows = FEELS.map((feel, i) => resultRow({ exerciseId: "R3", startedAt: i, endedAt: 9, direction: "masculine", sessionId: 7, feel }));
  check("the rest stays, no results = {}", rows.every((r, i) => r.feel === FEELS[i] && r.sessionId === 7 && r.direction === "masculine" && JSON.stringify(r.results) === "{}"));
  check("a row comes back from a file as it was", rows.every((r) => classifyImportResult(r, new Set()) === "accepted" && JSON.stringify(readRow({ id: 3, ...r })) === JSON.stringify({ id: 3, ...r })));
  const file = readRow({ id: 4, exerciseId: "P6", startedAt: 7, endedAt: "later", direction: "sideways", sessionId: null, feel: "great", extra: 1, results: { levelHz: "abc", inBandPct: 50, nested: { a: 1 } } });
  check("what a file brought malformed is dropped when it is read", JSON.stringify(file) === JSON.stringify({ id: 4, exerciseId: "P6", startedAt: 7, endedAt: null, direction: null, sessionId: null, feel: null, results: { inBandPct: 50 } }));
  check("no sound in it", !Object.keys(rows[0]).some((k) => /audio|pcm|blob/i.test(k)));
}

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
    where() { return { equals: (v) => ({ toArray: async () => [...rows.values()].filter((r) => r.exerciseId === v) }) }; },
  };
}
{
  const t = fakeTable(), row = (exerciseId, startedAt) => ({ exerciseId, startedAt, endedAt: startedAt + 9, direction: "feminine" });
  const a = await saveResult(t, row("P6", 100)), b = await saveResult(t, row("P6", 300)); await saveResult(t, row("R1", 250));
  check("saved: the row's id", a === 1 && b === 2);
  check("changed", await updateResult(t, b, { feel: "easy" }) && t.rows.get(b).feel === "easy");
  check("the same again is saved; a row that is gone is not", await updateResult(t, b, { feel: "easy" }) && !(await updateResult(t, 99, { feel: "easy" })) && !(await updateResult(t, null, {})) && !t.rows.has(99));
  check("the newest of one exercise, without the present one", (await recentResults(t, "P6", 5, b)).map((r) => r.id).join() === String(a) && (await recentResults(t, "P6", 1)).map((r) => r.id).join() === String(b));
}
{
  const no = async () => { throw new Error("blocked"); }, blocked = { add: no, update: no, get: no, where: () => { throw new Error("blocked"); } }, say = console.error;
  console.error = () => {};
  const quiet = await saveResult(blocked, { exerciseId: "P6", startedAt: 1 }) === null && await updateResult(blocked, 1, {}) === false && (await recentResults(blocked, "P6")).length === 0;
  console.error = say;
  check("a browser that refuses: nothing is thrown", quiet);
}
done();
