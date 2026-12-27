// pitchReaderSetting.js — who reads the pitch (Settings > Experimental): "net" = the pitch network (pitch-net/), "ac" = the earlier
// autocorrelation detector (dsp/boersma-ac.js) alone. To compare the two on this device, so it is kept in localStorage as the layout is
// (site data blocked: for the page visit only). The default is the network.

export const READERS = Object.freeze([
  { id: "net", label: "New network" },
  { id: "ac", label: "Earlier detector" },
]);
export const READER_DEFAULT = "net";
export const READER_KEY = "syrinx_pitch_reader";

/** A choice between options ({ id }) kept in this browser. */
export const keptChoice = (key, options, fallback) => ({
  load(storage = () => localStorage) {
    try {
      const v = storage().getItem(key);
      return options.some((r) => r.id === v) ? v : fallback;
    } catch {
      return fallback;
    }
  },
  save(id, storage = () => localStorage) {
    try { storage().setItem(key, id); } catch { /* site data blocked */ }
  },
});
export const { load: loadReader, save: saveReader } = keptChoice(READER_KEY, READERS, READER_DEFAULT);

const EARLIER = "The earlier detector draws the line";
const WORDS = {
  idle: "The new network starts with the microphone.",
  loading: `${EARLIER} while the new network loads.`,
  ready: "The new network draws the line.",
  slow: `${EARLIER}: the computer is too busy for the new network. It tries again by itself.`,
  browser: `${EARLIER}: this browser or computer cannot run the new network.`,
  load: `${EARLIER}: the new network could not be loaded. Turn the microphone off and on to try again.`,
  reload: `${EARLIER}: the new network could not be loaded. Reload the page to try again.`,
  run: `${EARLIER}: the new network stopped after several errors. Turn the microphone off and on to try again.`,
};
/** Under a session's figures that are from one reader's part only, both having read some of it; else null (sessionStats.js detectorPct). */
export function sessionReadersNote({ detector, detectorPct }) {
  if (detectorPct == null || detectorPct >= 100) return null;
  const whose = READERS.find((r) => r.id === detector)?.label.toLowerCase();
  return `Both pitch readers took part. The figures are from the ${whose}'s part, ${detectorPct} % of the voiced time; the voiced duration and the graph are of both.`;
}
/** Who draws the line now, and why, under the choice. status, reason: pitch-net/netReader.js, "idle" while the microphone is off. */
export const readerText = (reader, status, reason) => (reader === "ac" ? `${EARLIER}.` : WORDS[reason ?? status] ?? WORDS.idle);
