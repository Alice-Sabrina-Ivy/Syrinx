// resonanceReaderSetting.js — who reads the resonance (Settings > Experimental), as pitchReaderSetting.js does it for the pitch: "net" = the trained network
// (resonance-net/), "earlier" = the reading before it (resonance/) alone. Kept in this browser only.
import { keptChoice } from "./pitchReaderSetting.js";

export const RESONANCE_READERS = Object.freeze([
  { id: "net", label: "New network" },
  { id: "earlier", label: "Earlier reading" },
]);
export const RESONANCE_READER_DEFAULT = "net";
export const RESONANCE_READER_KEY = "syrinx_resonance_reader";
export const { load: loadResonanceReader, save: saveResonanceReader } = keptChoice(RESONANCE_READER_KEY, RESONANCE_READERS, RESONANCE_READER_DEFAULT);

const EARLIER = "The earlier reading draws the line";
const WORDS = {
  idle: "The new network starts with the microphone.",
  loading: `${EARLIER} while the new network loads.`,
  waiting: `${EARLIER} until the new network has heard enough of your voice.`,
  ready: "The new network draws the line.",
  slow: `${EARLIER}: the computer is too busy for the new network. It tries again by itself.`,
  browser: `${EARLIER}: this browser or computer cannot run the new network.`,
  load: `${EARLIER}: the new network could not be loaded. Turn the microphone off and on to try again.`,
  reload: `${EARLIER}: the new network could not be loaded. Reload the page to try again.`,
  run: `${EARLIER}: the new network stopped after several errors. Turn the microphone off and on to try again.`,
};
/** Who draws the line now, and why, under the choice. draws, status, reason: audio/resonanceReader.js. */
export const resonanceReaderText = (reader, draws, status, reason) =>
  (reader === "earlier" ? `${EARLIER}.` : WORDS[reason ?? (status === "ready" && draws !== "net" ? "waiting" : status)] ?? WORDS.idle);
