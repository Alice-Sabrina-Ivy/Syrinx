// judge.js — what came along? Pure: takes go in, a key and numbers come out (contract.js KEYS), never words. STAND-IN: the same answer whatever was said.
// The real one takes its limits from a plan that is committed before anything is scored (CLAUDE.md, hard rule 3), and holds for made-up people: a perfect
// copy is told so; an unchanged voice, one that is only louder, or one nearer to the microphone is not; a creaky one is "unread".
// usual, tries: Take[] in order of time; example: Version.
import { example as answer } from "./standIn.js";

export const STAND_IN = true;

/* eslint-disable no-unused-vars -- the stand-in looks at nothing */
/** @returns {import("./contract.js").Finding} */
export const usualVoice = (take) => answer("usualVoice", "heard");
/** @returns {import("./contract.js").Finding} */
export const afterTry = (usual, example, take) => answer("afterTry", "fine");
/** @returns {import("./contract.js").Finding} */
export const compareSentence = (usual, example, tries) => answer("compareSentence", example?.st === 0 ? "nopitch" : "came");
/** @returns {import("./contract.js").Finding} */
export const compareVoices = (a, b) => answer("compareVoices", "apart");
/** @returns {import("./contract.js").Finding} */
export const ownWords = (take, usual, trained) => ({ ...answer("ownWords", "back"), places: [{ from: take.from + 1, to: take.from + 2.5 }] });
