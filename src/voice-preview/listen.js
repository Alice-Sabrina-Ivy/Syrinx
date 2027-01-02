// listen.js — one sentence of the user's, from the press on "Say a sentence" to its end. A smaller sister of training/mic.js: the same rules for
// when a sentence is over, where a line to read is known; here anything may be said, so it is over REST_S after the last voice, whatever it was.
//
// It takes the microphone's sound as one more consumer of the capture and beside it what the page's pitch line says of it (both bridge.js): only
// values the line draws. There is a voice while the voice detector hears one, or while the line has a pitch.
//
// A noise before the sentence, a cough, one short word: what is over with less voice than BEGUN_S has not begun yet. It is let go once and the page asks for a
// whole sentence, the next one is answered. With a new line somebody may read it half aloud first: while the time for that lasts (waitS) such murmurs are let go
// as often as they come, and a rest before HALF_S of voice, less than any of the lines takes, may last HALT_S.
// Known: a steady hum that the voice detector itself takes for a voice is one here, too (a made-up one of 120 Hz with many partials was): alone it becomes a
// "sentence", and a sentence in it ends only at MAX_S or by Done. To ask for the detector's word beside the line's did not help there, and lost a very soft voice.
// Somebody who has pressed a key, or uses a screen reader, says when it is over: nothing ends it but Done and MAX_S, and the first SKIP_S are not
// used, because the screen reader says the button's name into the open microphone (there is no echo cancellation).
// For the same reason the end of a sound that the page has just played must be over (skipS), or it would be the sentence's beginning.
import { addVoicePreviewPitchTap, getVoicePreviewCapture, onVoicePreviewCapture } from "./bridge.js";

export const REST_S = 2, MAX_S = 12, BEGUN_S = 0.86, SKIP_S = 1;
/** With a new line to read: see above. */
export const HALF_S = 2, HALT_S = 3.5;
/** Less voice than this: nobody was heard; than that: not enough to work with (and if it had no pitch at all, it may have been whispered). */
export const HEARD_S = 0.2, ENOUGH_S = 1;
/** After so long without a voice, or so long before nobody is waited for any more, the page says that it hears nobody; in the last seconds it says how many are left. */
export const QUIET_S = 8, CALM_S = 10, LAST_S = 3;
const HOP_S = 0.025; // from one message of the pitch worker to the next
const EDGE_S = 0.5; // sound kept before the first voice and after the last: an "s" before it has none
const LATE_S = 0.4; // the pitch comes a little behind its sound: so long the end waits for it
const GONE_MS = 3000; // no sound for so long: the microphone is lost
const SILENT_S = 2; // the pitch line says nothing at all: the turn ends so long after its time all the same

const dB = (power) => 10 * Math.log10(power + 1e-12);
const newEar = () => ({ began: null, last: null, voicedS: 0, values: [], chunks: [] });

/** What has been heard -> { pcm, rate, pts [{ t, hz }], seconds, voicedS }, from EDGE_S before the first voice to EDGE_S after the last; null: no voice. */
export function takeOf({ began, last, voicedS, values, chunks }, rate) {
  if (began === null) return null;
  const own = values.filter((v) => v.t <= last + HOP_S), first = Math.min(began, ...own.map((v) => v.t)), end = Math.max(last, ...own.map((v) => v.t));
  const kept = chunks.filter((c) => c.to > first - EDGE_S && c.from < end + EDGE_S);
  if (!kept.length) return null;
  const pcm = new Float32Array(kept.reduce((n, c) => n + c.x.length, 0)), start = kept[0].from, seconds = pcm.length / rate;
  let at = 0;
  for (const c of kept) { pcm.set(c.x, at); at += c.x.length; }
  return { pcm, rate, seconds, voicedS, pts: own.map((v) => ({ t: v.t - start, hz: v.hz })).filter((p) => p.t >= 0 && p.t <= seconds) };
}

/**
 * Begins at once. byKey: see above; skipS: nothing is used before that; waitS: so long nothing may be said; longer than MAX_S: there is a new line to read first.
 * -> { subscribe, getState, result, done(), cancel() }
 *   state   { phase: "soon" (what is skipped) | "turn" | "moment" (over, waiting for the last of the pitch) | "over", level: 0..1, quiet, short: something too
 *           short was let go, and nothing has come since, stopsIn: s left or 0 }
 *   result  Promise<{ why, take }>. why: null (take is good), "first" (Done before a word), "unheard", "little" (too short), "whisper" (no pitch in it), "lost"; null when it was cancelled
 */
export function listen({ byKey = false, skipS = 0, waitS = MAX_S } = {}) {
  const handle = getVoicePreviewCapture(), listeners = new Set(), skip = Math.max(byKey ? SKIP_S : 0, skipS), longest = () => (ear.began === null ? waitS : MAX_S);
  let state = { phase: skip > 0 ? "soon" : "turn", level: 0, quiet: false, short: false, stopsIn: 0 }, ear = newEar(), letGo = null, pitched = false; // letGo: s of voice in the noise that was let go, the longest one; pitched: has anything had a pitch yet?
  const reads = waitS > MAX_S, restOf = () => (reads && ear.voicedS >= BEGUN_S - 1e-6 && ear.voicedS < HALF_S ? HALT_S : REST_S); // (a noise is let go after REST_S, or it would be in the sentence that comes after it)
  let opened = null, start = null, newest = -Infinity, low = Infinity, high = -Infinity, count = 0, heardAt = performance.now();
  let port = null, tapOff = null, captureOff = null, watch = null, late = null, tell;
  const result = new Promise((ok) => { tell = ok; });
  const say = (patch) => { state = { ...state, ...patch }; for (const fn of listeners) fn(); };

  function close(answer) {
    if (state.phase === "over") return;
    clearInterval(watch); clearTimeout(late); tapOff?.(); captureOff?.();
    if (port) { port.onmessage = null; try { handle.disconnect(port); port.close(); } catch { /* the capture has gone already */ } port = null; }
    say({ phase: "over", level: 0 });
    tell(answer); ear = newEar();
  }
  const answer = () => {
    const take = takeOf(ear, handle.sampleRate), voicedS = ear.voicedS + 1e-6;
    if (Math.max(voicedS, letGo) < HEARD_S) return { why: "unheard", take: null };
    if (voicedS < ENOUGH_S && pitched) return { why: "little", take: null };
    return take?.pts.length && voicedS >= ENOUGH_S ? { why: null, take } : { why: "whisper", take: null }; // (a voice without any pitch)
  };
  /** how: "rest" | "done" | "limit" */
  function end(how) {
    if (state.phase === "moment" || state.phase === "over") return;
    if (how === "done" && ear.began === null && letGo === null) { close({ why: "first", take: null }); return; }
    say({ phase: "moment", level: 0, stopsIn: 0 });
    if (port) port.onmessage = null; // the sound ends here, but not its pitch
    if (how === "rest" || ear.began === null) { close(answer()); return; }
    late = setTimeout(() => close(answer()), 1000 * LATE_S);
  }

  function sound({ data }) {
    if (!data?.buffer) return;
    heardAt = performance.now();
    const x = new Float32Array(data.buffer), to = data.contextTime, from = to - x.length / handle.sampleRate;
    if (state.phase === "soon") {
      start ??= from + skip;
      if (from < start) return;
      say({ phase: "turn" });
    }
    start ??= from; opened ??= start; newest = to;
    let power = 0; for (const v of x) power += v * v;
    ear.chunks.push({ x, from, to });
    if (ear.began === null) while (ear.chunks[0].to < to - EDGE_S - 1) ear.chunks.shift();
    const since = to - (ear.began ?? start);
    if (since >= longest() + SILENT_S) { end("limit"); return; }
    // the bars: from the room's own level to the loudest of the last while
    const db = dB(power / x.length);
    low = Math.min(low + 0.05, db); high = Math.max(high - 0.02, db, low + 25);
    if (++count % 2) return;
    const left = longest() - since;
    say({ level: Math.min(1, Math.max(0, (db - low - 3) / (high - low - 3))), quiet: ear.began === null && since >= Math.max(QUIET_S, waitS - CALM_S), short: ear.began === null && letGo >= HEARD_S, stopsIn: left <= LAST_S ? Math.max(1, Math.ceil(left)) : 0 });
  }

  function pitch(posted, values = [], heard = false) {
    const t = posted.triggerTime ?? posted.contextTime;
    if (start === null || !(t > start) || state.phase === "over") return;
    const mine = values.filter((v) => v.t >= start && v.t <= newest);
    ear.values.push(...mine); if (mine.length) pitched = true;
    if (state.phase === "moment") { if (mine.length) ear.last = Math.max(ear.last ?? 0, mine.at(-1).t); return; }
    if (heard || mine.length) { ear.began ??= t; ear.last = t; ear.voicedS += HOP_S; }
    if (ear.began !== null && !byKey && t - ear.last >= restOf() - 1e-6) {
      if (ear.voicedS >= BEGUN_S || (letGo !== null && !(reads && t - opened < waitS))) { end("rest"); return; }
      letGo = Math.max(letGo, ear.voicedS); start = t; ear = { ...newEar(), chunks: ear.chunks.slice(-Math.ceil(EDGE_S / HOP_S)) };
    }
    if (t - (ear.began ?? start) >= longest()) end("limit");
  }

  const turn = {
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; }, getState: () => state, result,
    done: () => end("done"),
    cancel: () => close(null),
  };
  if (!handle) { close({ why: "lost", take: null }); return turn; }
  port = handle.connect(); port.onmessage = sound;
  tapOff = addVoicePreviewPitchTap(pitch);
  captureOff = onVoicePreviewCapture((h) => { if (h !== handle) close({ why: "lost", take: null }); });
  watch = setInterval(() => { if (performance.now() - heardAt > GONE_MS && state.phase !== "moment") close({ why: "lost", take: null }); }, 500);
  return turn;
}
