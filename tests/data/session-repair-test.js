// session-repair-test.js — the repair at the page's start (src/utils/sessionRepair.js) gives a session that was cut off its end and its figures, and never
// touches one that is still being recorded: neither this tab's (it began after the page) nor another tab's (which holds a Web Lock).
//
//   node tests/data/session-repair-test.js

import { registerHooks } from "node:module";

const frames = (sessionId, n) => Array.from({ length: n }, (_, i) => ({ sessionId, timestampMs: 25 * i, voiced: true, f0: 200, pitchLevel: 200 })), now = Date.now();
const rows = [
  { id: 1, startedAt: now - 60000, endedAt: null }, { id: 2, startedAt: now - 60000, endedAt: null }, // cut off; recorded in another tab
  { id: 3, startedAt: now + 5000, endedAt: null }, { id: 4, startedAt: now - 90000, endedAt: now - 80000, durationSeconds: 7 }, { id: 5, startedAt: "yesterday", endedAt: null },
];
globalThis.repairDb = { sessions: { filter: (f) => ({ toArray: async () => rows.filter(f) }), update: async (id, x) => { Object.assign(rows.find((r) => r.id === id), x); } } };
globalThis.repairFrames = async (_, id) => frames(id, 201);
const stand = { "../db": "export default globalThis.repairDb;", "./sessionFrames": "export const readFrames = globalThis.repairFrames, removeLostFrames = async () => {};" };
registerHooks({
  resolve: (what, from, next) => from.parentURL?.endsWith("/sessionRepair.js") && stand[what] ? { url: `data:text/javascript,${encodeURIComponent(stand[what])}`, shortCircuit: true } : next(/^\.{1,2}\//.test(what) && !/\.\w+$/.test(what) ? `${what}.js` : what, from),
});
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { locks: { query: async () => ({ held: [{ name: "syrinx-recording-2" }] }) } } });
const { repairInterruptedSessions } = await import("../../src/utils/sessionRepair.js");

let failed = 0;
const check = (name, ok, more = "") => { if (!ok) failed++; console.log(`  ${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `  (${more})`}`); };
const before = JSON.stringify(rows.slice(1)), n = await repairInterruptedSessions(), first = rows[0];
check("a session that was cut off gets its end, its length and its figures from its frames", n === 1 && first.endedAt === first.startedAt + 5000 && first.durationSeconds === 5 && Object.keys(first).length > 6, JSON.stringify(first));
check("one that another tab records, one that began after the page, a finished one and one without a start stay as they are", JSON.stringify(rows.slice(1)) === before, JSON.stringify(rows.slice(1)));
process.exit(failed ? 1 : 0);
