// session-db.mjs — a stand-in for the page's Dexie database, as far as src/utils/sessionFrames.js uses it: transactions one after the other, each undone
// whole when it throws; a call outside of one is a transaction of its own. fail: names of calls that throw; read(): how many rows or keys were looked at since the last time.
import { AsyncLocalStorage } from "node:async_hooks";

export function sessionDb({ sessions = [], frames = [], settings = [], exerciseResults = [] } = {}) {
  let last = Promise.resolve(), log = [], looked = 0, next = 1;
  const numbered = (list) => list.map((r) => ({ id: next++, ...r })); // frames get their keys from the database
  const rows = { sessions, frames: numbered(frames), settings, exerciseResults }, fail = new Set();
  const later = () => new Promise((r) => { setImmediate(r); });
  const inside = new AsyncLocalStorage();
  const call = (name, fn) => (...a) => { const go = async () => { await later(); log.push(name); if (fail.has(name)) throw new Error(`${name} fails`); return fn(...a); }; return inside.getStore() ? go() : db.transaction("rw", go); };
  const some = (list) => { looked += list.length; return list; };
  const table = (t) => ({
    get: call(`${t}.get`, (id) => rows[t].find((r) => r.id === id)),
    delete: call(`${t}.delete`, (id) => { rows[t] = rows[t].filter((r) => r.id !== id); }),
    clear: call(`${t}.clear`, () => { rows[t] = []; }),
    bulkDelete: call(`${t}.bulkDelete`, (gone) => { const those = new Set(gone); rows[t] = rows[t].filter((r) => !those.has(r.id)); }),
    bulkAdd: call(`${t}.bulkAdd`, (more) => { rows[t] = [...rows[t], ...numbered(more)]; }),
    where: (k) => ({
      equals: (v) => {
        const own = (order) => ({ limit: (most) => ({ primaryKeys: call(`${t}.keysWhere`, () => some(order(rows[t].filter((r) => r[k] === v)).slice(0, most)).map((r) => r.id)) }) });
        return { ...own((l) => l), reverse: () => own((l) => l.toReversed()) };
      },
      // The browser finds the first key through the index: one is read.
      between: (a, b) => ({ toArray: call(`${t}.between`, () => some(rows[t].filter((r) => r[k] >= a && r[k] < b))), firstKey: call(`${t}.firstKey`, () => { const ks = rows[t].map((r) => r[k]).filter((x) => x > a && x < b); return ks.length ? some([ks.reduce((x, y) => Math.min(x, y))])[0] : undefined; }) }),
    }),
    orderBy: (k) => ({ uniqueKeys: call(`${t}.uniqueKeys`, () => [...new Set(some(rows[t]).map((r) => r[k]))].sort((a, b) => a - b)) }),
    toCollection: () => ({ primaryKeys: call(`${t}.primaryKeys`, () => some(rows[t]).map((r) => r.id).sort((a, b) => a - b)) }),
  });
  const db = {
    rows, fail, log: () => log.splice(0), read: () => { const n = looked; looked = 0; return n; },
    transaction: (mode, ...rest) => {
      const fn = rest.pop(), run = async () => { const before = { ...rows }; try { return await inside.run(true, fn); } catch (e) { Object.assign(rows, before); throw e; } };
      const mine = last.then(run); last = mine.catch(() => {}); return mine;
    },
  };
  for (const t of Object.keys(rows)) db[t] = table(t);
  db.tables = Object.keys(rows).map((t) => db[t]);
  return db;
}
