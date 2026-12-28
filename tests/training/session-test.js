// session-test.js — where a visit stands (src/training/session.js): the way through both doors, what a change of the goal leaves, and that everything ends.
//
//   node tests/training/session-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";

const heard = new Map(); globalThis.window = { addEventListener: (n, fn) => heard.set(n, fn), removeEventListener() {} }; globalThis.document = { hidden: false, addEventListener: (n, fn) => heard.set(n, fn) };
const { createVisit, DOORS, NEEDS_MIC, visit } = await import("../../src/training/session.js");
const { player } = await import("../../src/training/player.js"), { deleteFromMemory } = await import("../../src/utils/deleteAll.js");
const { check, done } = makeChecker();

const log = [], make = () => createVisit({ quiet: () => log.push("quiet"), letGo: () => log.push("let go") });
const walk = (v, on = () => {}) => { const seen = []; while (v.getState().door) { const { part } = v.getState(); seen.push(part); on(part); v.next(); } return seen.join(); };
{
  const v = make(); v.open("first", "feminine", { soft: true });
  check("opened: its first screen, the goal, what was said beforehand", v.getState().part === "talk" && v.getState().goal === "feminine" && v.getState().kept.soft && !v.canGoBack());
  check("the whole way, then closed", walk(v, (p) => p === "which" && v.keep({ step: { st: 2, pct: 8 } })) === DOORS.first.join() && v.getState().part === "start" && log.at(-1) === "let go");
  v.open("first", "androgynous"); check("a step without resonance: no mouth", !walk(v, (p) => p === "which" && v.keep({ step: { st: 2, pct: 0 } })).includes("mouth"));
  v.open("first", "exploring"); check("nothing to copy: on to one's own words", walk(v, (p) => p === "which" && v.keep({ step: null })) === "talk,sentence,which,own,end");
  v.open("second", null); check("the second door", walk(v) === DOORS.second.join());
}
{
  const v = make(); v.open("first", "feminine"); const bar = []; walk(v, () => { const { at, of, share } = v.progress(); bar.push([at, of, share]); });
  check("the bar: four pieces, always further, full at the end", bar.every(([at, of, s], i) => of === 4 && at >= 0 && s > 0 && (i === bar.length - 1 ? s === 1 : s < 1)) && bar.every(([at,, s], i) => !i || at + s > bar[i - 1][0] + bar[i - 1][2]) && bar.at(-1)[0] === 3, bar.map((b) => b.join("/")).join(" "));
  v.open("first", "feminine"); v.next(); v.next(); v.back(); check("back", v.getState().part === "sentence" && v.canGoBack());
}
{
  const v = make(), states = []; v.open("first", "feminine"); const off = v.subscribe(() => states.push(v.getState())); log.length = 0;
  v.keep({ talk: 1 }); v.keep({ usual: [2] }); check("collected, and told", v.getState().kept.talk === 1 && v.getState().kept.usual[0] === 2 && states.length === 2 && states[0] !== states[1] && log.length === 0);
  v.hold("rest"); check("\"Tight or stuck?\": what sounds or listens ends, the place stays", v.getState().held === "rest" && log.join() === "quiet" && v.getState().part === "talk"); v.hold(null);
  const { moves } = v.getState(); v.next(); check("every screen is a move, and quiet", v.getState().moves === moves + 1 && log.length === 2); off(); v.next(); check("off is off", states.length === 5, states.length);
}
{ // X
  const v = make(); v.open("first", "feminine"); v.leave(); check("X with nothing recorded: closed", v.getState().door === null);
  for (const kept of [{ talk: 1 }, { usual: [1] }, { a: [1] }]) { v.open("first", "feminine"); v.keep(kept); v.leave(); check(`...with a recording (${Object.keys(kept)}): asked first, and quiet`, v.getState().held === "leave" && v.getState().part === "talk" && log.at(-1) === "quiet"); v.close(); }
  v.open("first", "feminine"); v.keep({ talk: 1 }); v.go("end"); v.leave(); check("...on the last screen, which says so: closed", v.getState().door === null && log.at(-1) === "let go");
}
{
  const v = make(); v.open("first", "feminine", { soft: true }); v.keep({ talk: 1, usual: [2], apart: "asked", made: 3, chosen: 5, step: { st: 2, pct: 8 }, tries: [[4]] }); v.go("tries");
  v.setGoal("feminine"); check("the same goal: nothing", v.getState().part === "tries" && v.getState().kept.tries);
  v.setGoal("masculine"); check("another goal: back to choosing, the usual voice stays, and what was made of it", v.getState().part === "which" && Object.keys(v.getState().kept).sort().join() === "apart,made,soft,talk,usual" && v.getState().goal === "masculine");
  v.back(); v.setGoal("exploring"); check("...before that it changes nothing else", v.getState().part === "sentence" && v.getState().goal === "exploring");
  v.open("second", "feminine"); v.keep({ a: [1] }); v.next(); v.setGoal(null); check("...and in the second door neither", v.getState().part === "apart" && v.getState().kept.a && v.getState().goal === null);
  v.close(); v.setGoal("feminine"); check("no visit: nothing to change", v.getState().goal === null && v.getState().part === "start");
}
{ // the page's own
  let closed = 0; const was = player.close; player.close = () => { closed++; was(); };
  visit.open("first", "feminine"); visit.keep({ talk: 1 }); heard.get("pagehide")();
  check("the page closes: everything goes", visit.getState().door === null && !visit.getState().kept.talk && closed === 1);
  visit.open("first", "feminine"); visit.keep({ talk: 1 });
  globalThis.CustomEvent = class { constructor(type, o) { this.type = type; this.detail = o.detail; } }; window.dispatchEvent = (e) => heard.get(e.type)(e); deleteFromMemory();
  check("\"Delete all data\": the same", visit.getState().door === null && !visit.getState().kept.talk && closed === 2);
}
check("every screen that needs a microphone is a screen", NEEDS_MIC.every((p) => Object.values(DOORS).flat().includes(p)));
done();
