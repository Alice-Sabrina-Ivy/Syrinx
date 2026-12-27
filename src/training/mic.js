// mic.js — the user's turn: a live level and a live pitch, and at the end a take (contract.js). STAND-IN: a made-up voice, whatever the microphone hears.
// The real one: record.js for the sound (Voice Shaper's capture handle, voice-preview/bridge.js), the posted pitch from the same bridge's pitch tap. A post
// that describes sound of the page's own playing does not count: pageSpoke(clock + 1000 * triggerTime) of bridge.js.
import { fakeTurn } from "./standIn.js";

export const STAND_IN = true;

let turn = null;
function begin(options) {
  turn?.cancel();
  turn = fakeTurn(options);
  return turn;
}

/** @returns {import("./contract.js").Turn} */
export const talk = ({ voicedS, maxS = 3 * voicedS }) => begin({ voicedS, maxS });
/** @returns {import("./contract.js").Turn} */
export const sentence = ({ maxS = 12 } = {}) => begin({ voicedS: 2.5, maxS });
export function cancel() { turn?.cancel(); turn = null; }
