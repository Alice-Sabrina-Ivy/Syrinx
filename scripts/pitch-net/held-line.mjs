// held-line.mjs — the settings that the two plans on held notes compare, for room-memory.mjs, held-test.mjs and held-test-2.mjs beside it.
//
// SETTINGS: measurements/held-notes-prereg-2026-12-25.md; the rule is held-line-1.mjs, which the page had with A.
// SECOND: measurements/held-notes-2-prereg-2026-12-25.md; `today` is the first plan's A, the others are the page's rule, src/audio/heldLine.js (built from the plan's own copy, commit
// 0b96940a, value for value the same); the page has C.
import { createHeldLine as page } from "../../src/audio/heldLine.js";
import { createHeldLine as first } from "./held-line-1.mjs";

export const createHeldLine = ({ plan, ...setting } = {}) => (plan === 2 ? page(setting) : first(setting));

/** From the one that helps most to the one that costs least. */
export const SETTINGS = { A: { need: 0.5, drop: 10 }, B: { need: 0.7, drop: 12 }, C: { need: 0.7, drop: 10 } };

export const SECOND = {
  today: {},
  A: { plan: 2, need: 0.5, soft: 7, less: 7, doubt: 0, bitMost: 7 },
  B: { plan: 2, need: 0.5, soft: 6, less: 6, doubt: 2, bitMost: 7 },
  C: { plan: 2, need: 0.4, soft: 6, less: 5, doubt: 2, bitMost: 6 },
};
