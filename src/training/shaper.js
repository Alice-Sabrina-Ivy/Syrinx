// shaper.js — the user's own voice, one step further (contract.js). STAND-IN: a buzz with formants along the take's line.
// The real one: Voice Shaper's controller through hear.js / hearShaper.js (imported when first wanted), no noise reduction on a first visit.
import { fakeVersion } from "./standIn.js";

export const STAND_IN = true;

const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
let visit = 0; // dispose(): what is still being made is dropped

export function prepare() {}

/** @returns {Promise<import("./contract.js").Made>} */
export async function versions(take, steps, onVersion = () => {}) {
  const mine = visit, made = [];
  if (!take?.pts.length) return { versions: made, loud: false, problem: "voice" };
  for (const step of steps) {
    await wait(made.length ? 250 : 500);
    if (mine !== visit) break;
    if (made.some((v) => v.st === step.st && v.pct === step.pct)) continue;
    made.push(fakeVersion(take, step));
    onVersion(made.at(-1));
  }
  return { versions: made, loud: false, problem: null };
}

export function dispose() { visit++; }
