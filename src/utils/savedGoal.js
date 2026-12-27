// savedGoal.js — last time's goal for the goal question (DirectionPrompt.jsx), when the browser's storage answers late: on a busy PC, right after the
// browser's start, it can take seconds. The sheet waits `wait` ms, then comes without the goal, as on a first visit. An answer after that still counts while
// nobody has touched the sheet. Once somebody has, nothing changes under their hands, and it is kept for the next time the question comes.
export const GOAL_WAIT_MS = 1500;

/** One for a page. ask(read, show): read = the promise of the goal (null = none is saved); show(goal, late) puts the sheet up, or changes it. It returns
 *  the way to stop. touched(): a press, a key or a choice in the sheet; closed(chosen): the sheet went away, chosen = with a goal (also one chosen in Settings). */
export function createSavedGoal(wait = GOAL_WAIT_MS) {
  let hands = false, chosen = false, kept = null;
  return {
    ask(read, show) {
      let live = true, up = false;
      const timer = setTimeout(() => { up = true; show(null, false); }, wait);
      read.then((goal) => {
        clearTimeout(timer);
        if (!live) return;
        if (!up) show(goal, false);
        else if (goal == null || chosen) return;
        else if (hands) kept = () => show(goal, true);
        else show(goal, true);
      });
      return () => { live = false; clearTimeout(timer); };
    },
    touched() { hands = true; },
    closed(withGoal) {
      hands = false;
      if (withGoal) chosen = true;
      else kept?.();
      kept = null;
    },
  };
}
