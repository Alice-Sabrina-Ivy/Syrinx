// timeStep.js — how far apart the time labels under a session's graphs stand, in seconds: the shortest step that leaves each at least MIN_PX (CSS
// pixels), so that a long session's do not run into one another.
const STEPS = [5, 15, 30, 60, 120, 300, 600, 1200, 1800, 3600], MIN_PX = 40;
export const timeStep = (totalSec, plotPx) => STEPS.find((s) => (s / totalSec) * plotPx >= MIN_PX) ?? STEPS.at(-1);
