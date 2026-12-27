// settings-table.mjs — a stand-in for Dexie's `settings` table that keeps IndexedDB's order: every call is answered later, one after the other, and while
// a read-write transaction runs, calls from outside it wait. rows: what is in it.
import { AsyncLocalStorage } from "node:async_hooks";

export function settingsTable(rows = {}) {
  const inside = new AsyncLocalStorage(), later = () => new Promise((r) => { setImmediate(r); });
  let last = Promise.resolve();
  const turn = (fn) => { const mine = last.then(fn); last = mine.catch(() => {}); return mine; };
  const call = (fn) => async (...a) => { const run = async () => { await later(); return fn(...a); }; return inside.getStore() ? run() : turn(run); };
  return {
    rows,
    get: call((id) => (rows[id] ? { ...rows[id] } : undefined)),
    update: call((id, change) => { if (!rows[id]) return 0; rows[id] = { ...rows[id], ...change }; return 1; }),
    put: call((row) => { rows[row.id] = { ...row }; return row.id; }),
    db: { transaction: (mode, table, fn) => turn(() => inside.run(true, fn)) },
  };
}

const no = async () => { throw new Error("SecurityError: site data blocked"); };
/** Site data blocked: every call fails. */
export const blockedTable = () => ({ get: no, update: no, put: no, db: { transaction: no } });
