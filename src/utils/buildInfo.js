// buildInfo.js — what the version line at the end of Settings says on a test
// build: branch, commit, which readers are running, how far the test has come and
// what is known not to work, so a report or a screenshot names its build. Written into the build
// by vite.config.js; nothing is asked anywhere. A build of `main`, or one
// without git, shows no line.

/* global __BUILD__ */

/** { branch, commit } of a test build, else null. */
export function testBuild(build = typeof __BUILD__ === "undefined" ? null : __BUILD__) {
  return build?.branch && build.branch !== "main" ? build : null;
}

export const STAGE = "new pitch and resonance lines";
const PITCH_FAULTS = { ac: "creaky voice has holes and wrong pitches", net: "draws new hum and laughter, creak: holes, octave low" };
const RESONANCE_FAULTS = { earlier: "resonance stops in creaky voice", net: "resonance: shrinks small changes, may miss thin voices, hears others too" };
/** What is known not to work with what draws the two lines (pitch: "ac", the autocorrelation detector, or "net", the pitch network; resonance: audio/resonanceReader.js). */
export const knownFaults = ({ pitch = "ac", resonance = "earlier" } = {}) => `${PITCH_FAULTS[pitch] ?? PITCH_FAULTS.net}; ${RESONANCE_FAULTS[resonance]}`;

const NEW = "new network (test)";
/** What draws the two lines now. */
export const readerWords = ({ pitch = "ac", resonance = "earlier" } = {}) =>
  `Pitch: ${pitch === "ac" ? "earlier detector" : NEW} · Resonance: ${resonance === "net" ? NEW : "earlier reading"}`;
