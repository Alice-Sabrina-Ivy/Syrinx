// usual.js — the sentence in the usual voice: twice, for one alone wanders too much to compare with. Where the two came out far apart one of them was perhaps not
// the usual voice (somebody plays, or already uses the trained one): it is asked for once more, once in a visit, and the two that lie nearest to each other
// count. Two of one person's lie that far apart in 4 of 100 visits; a voice 5 semitones off is noticed 84 to 88 times in 100, not the 90 that were wanted
// (measurements/training-pitch-line-2026-12-28.md, 2). Pure.
import { everyday, onceMore } from "./judge.js";

export const TIMES = 2;

/** What a visit keeps once another one was said. apart: "asks" (a third is wanted), "asked" (never again in this visit) */
export function saidUsual({ usual = [], apart }, take) {
  const all = [...usual, take];
  if (apart === "asks") return { usual: everyday(all), apart: "asked" };
  return !apart && all.length === TIMES && onceMore(all) ? { usual: all, apart: "asks" } : { usual: all };
}
