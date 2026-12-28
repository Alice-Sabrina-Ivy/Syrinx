// session.js — where a visit stands and what it has collected. Outside React: a tab switch, or the microphone going on (which builds the tab anew), loses
// nothing. Only in memory: closing the visit, leaving the page or "Delete all data" lets go of every sound, and of Voice Shaper's worker.
import { onDeleteAll } from "../utils/deleteAll.js";
import { cancel } from "./mic.js";
import { player } from "./player.js";
import { dispose } from "./shaper.js";

/** The screens of each door, in order; every one is a file of that name in parts/. "start" is no part of a visit. */
export const DOORS = Object.freeze({
  first: Object.freeze(["talk", "sentence", "which", "mouth", "tries", "feel", "came", "own", "end"]),
  second: Object.freeze(["voices", "apart", "own", "end"]),
});
/** The bar at the top: a piece for each group. */
const GROUPS = { first: [["talk"], ["sentence", "which"], ["mouth", "tries", "feel", "came"], ["own", "end"]], second: [["voices"], ["apart"], ["own", "end"]] };
/** Nothing to do there without a microphone. */
export const NEEDS_MIC = Object.freeze(["talk", "sentence", "tries", "voices", "own"]);
/** What a change of the goal leaves standing: the voice as it is, and the versions made of it. */
const ANY_GOAL = ["talk", "usual", "apart", "soft", "made", "line"];

/**
 * kept, as the screens fill it: soft (somebody could hear: nothing plays by itself), talk: Take, usual: Take[] and apart (usual.js), made and line (ui/useVersions.js), chosen: Step |
 * null with chosenName, step: Step | null (null: nothing to copy), tries: Take[][] (a group each), short (only the first words, it felt tight), gaps (it was said that a creaky voice leaves gaps), feel: ("easy" |
 * "tight")[], came: "yes" | "not" | "cant", a, b: Take[] (second door), own: Take, throat: "easy" | "tired" | "hurts"
 */
const EMPTY = Object.freeze({ door: null, part: "start", goal: null, kept: Object.freeze({}), held: null, moves: 0 });

export function createVisit({ quiet = () => {}, letGo = () => {} } = {}) {
  let state = EMPTY;
  const listeners = new Set();
  function set(patch) {
    state = { ...state, ...patch };
    for (const fn of listeners) fn();
  }
  const has = (part) => {
    const { step } = state.kept;
    if (state.door !== "first" || step === undefined) return true;
    return step === null ? !["mouth", "tries", "feel", "came"].includes(part) : part !== "mouth" || step.pct !== 0;
  };
  const path = () => (DOORS[state.door] ?? []).filter(has);
  /** Another screen: whatever sounds or listens ends. */
  const go = (part) => { quiet(); set({ part, held: null, moves: state.moves + 1 }); };
  const beside = (by) => { const all = path(), i = all.indexOf(state.part) + by; return i < 0 ? null : all[i] ?? null; };

  const visit = {
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    getState: () => state,
    /** door: "first" | "second"; goal: the training direction, or null */
    open(door, goal, kept = {}) { state = { ...EMPTY, door, goal, kept, moves: state.moves }; go(DOORS[door][0]); },
    /** Collect something: visit.keep({ usual: [take] }). */
    keep(patch) { set({ kept: { ...state.kept, ...patch } }); },
    go,
    /** The next screen of this visit; after the last one it is closed. */
    next() { const part = beside(1); if (part) go(part); else visit.close(); },
    back() { const part = beside(-1); if (part) go(part); },
    canGoBack: () => beside(-1) !== null,
    /** A page lies over the screen, which stops. why: "rest" ("Tight or stuck?"), "leave" (X, with something recorded), null: it is gone again */
    hold(why) { if (why) quiet(); set({ held: why }); },
    /** X: asks once where it would drop a recording; the last screen has said so already. */
    leave() { const { talk, usual, a, own } = state.kept; if (state.part !== "end" && (talk || usual?.length || a || own)) visit.hold("leave"); else visit.close(); },
    /** The goal was changed (Settings, or on the first screen). What was made for the old one goes, and the visit is back where it is chosen for. */
    setGoal(goal) {
      if (state.door === null || goal === state.goal) return;
      const late = state.door === "first" && DOORS.first.indexOf(state.part) >= DOORS.first.indexOf("which");
      set({ goal, kept: state.door === "first" ? Object.fromEntries(Object.entries(state.kept).filter(([k]) => ANY_GOAL.includes(k))) : state.kept });
      if (late) go("which");
    },
    /** { at, of, share }: which piece of the bar, of how many, and how far through it (0 to 1) */
    progress() {
      const groups = (GROUPS[state.door] ?? []).map((g) => g.filter(has)).filter((g) => g.length), at = groups.findIndex((g) => g.includes(state.part));
      return { at, of: groups.length, share: at < 0 ? 0 : state.part === "end" ? 1 : (groups[at].indexOf(state.part) + 0.5) / groups[at].length };
    },
    close() { quiet(); letGo(); state = { ...EMPTY, moves: state.moves + 1 }; set({}); },
  };
  return visit;
}

/** The page's. */
export const visit = createVisit({ quiet: () => { cancel(); player.stop(); }, letGo: () => { player.close(); dispose(); } });
onDeleteAll(() => visit.close());
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => visit.close());
  document.addEventListener("visibilitychange", () => { if (document.hidden) player.stop(); }); // nobody hears their own voice from a page they have left
}
