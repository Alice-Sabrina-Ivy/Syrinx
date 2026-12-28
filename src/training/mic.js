// mic.js — the user's turn: a live level and a live pitch, and at the end a take (contract.js).
//
// It takes the microphone's sound as one more consumer of the capture (Voice Shaper's handle) and beside it what the page's own pitch line says of it (the
// pitch tap; both voice-preview/bridge.js): only values the line draws, and nothing of what the page itself has just played (bridge.js). There is a voice
// while the voice detector hears one, or while the line has a pitch: consonants are part of it, rests are not.
//
// Lines are read one after the other in one recording (read()): what is decided there is only which one stands on the screen (measurements/training-lines-2026-12-28.md).
//
// A turn begins with the first sound that is not the page's. Until a voice comes only the last moments of sound are kept; maxS counts from there, so nobody
// loses time by thinking first. When a sentence is over: measurements/training-first-visit-2026-12-27.md.
import { addVoicePreviewPitchTap, getVoicePreviewCapture, onVoicePreviewCapture } from "../voice-preview/bridge.js";
import { pageSpoke } from "./bridge.js";
import { stepOf } from "./pitchStep.js";
import { pieces, SPECK_S } from "./ui/lines.js";

/** The sentence is over PAUSE_S after its last voice, once there were VOICE_S of it, which is a whole one; a part of it after LONG_PAUSE_S; several things said
 * one after the other after SEVERAL_PAUSE_S: measurements/training-short-words-2026-12-28.md. */
export const PAUSE_S = 1.1, VOICE_S = 1.9, LONG_PAUSE_S = 2, SEVERAL_PAUSE_S = 2.5;
/** A noise before the sentence, a cough: what is over with less voice than this has not begun yet. Once a turn it is let go and the page listens on; the next one is answered
 * (somebody who is hardly heard has to be told). measurements/training-whole-sentence-2026-12-28.md, section 5. */
export const BEGUN_S = 0.86;
/** A try with less than this share of the usual sentence's voice was only a part of it. */
export const PART = 0.75;
/** Under so much voice nothing was heard. */
const LEAST_S = 0.5;
/** What is so much softer (dB) than the loud part of the turn is somebody else, a television in another room. SOFTER_DB, that it keeps no sentence open, is left out: it cut
 * sentences short. NUMBER_DB: it does not go into the number beside a take. */
export const SOFTER_DB = Infinity, NUMBER_DB = 12;
const LOUD = 0.2; // the loud part: what this share of the voiced moments exceeds
const HOP_S = 0.025; // from one message of the pitch worker to the next
const HOLE_S = 0.1;
const EDGE_S = 0.5; // sound kept before the first voice and after the last: an "s" before it has none
const LATE_S = 0.4; // the pitch comes a little behind its sound: how long "Done" waits for it
const GONE_MS = 3000; // no sound for so long: the microphone is lost
const SILENT_S = 2;

const dB = (power) => 10 * Math.log10(power + 1e-12);

/** Is it over? { voicedS, pauseS }: how much voice there was, how long ago the last. */
const whole = (voiceS, restS = LONG_PAUSE_S) => ({ voicedS, pauseS }) => pauseS >= (voicedS >= voiceS ? PAUSE_S : restS);
export const sentenceOver = whole(VOICE_S);
/** How to listen for a sentence. why: what the last try was, missing()'s; least: seconds of voice in a whole one. A noise is let go only while the page has not asked again yet. */
export const listening = (why, { voiceS = VOICE_S, least = VOICE_S } = {}) => ({ voiceS, begunS: why ? 0 : noiseUnder(voiceS, least) });
const noiseUnder = (voiceS, least) => Math.min(BEGUN_S * (voiceS / VOICE_S), least);
/** What a turn for a sentence has brought: "unheard", "part" (asked for once: somebody may be that fast; but so little that it may be a noise is never one), or null, that was it.
 * Who presses Done has said that it was all. */
export function missing(take, why, { voiceS = VOICE_S, least = VOICE_S } = {}) {
  if (take.ended === "lost" || take.voicedS < LEAST_S) return "unheard";
  if (take.ended === "done") return null;
  return take.voicedS < noiseUnder(voiceS, least) || (take.ended === "pause" && take.voicedS < least && why !== "part") ? "part" : null;
}
/** Which of the lines is up. voices: how much voice each needs (s). One is over PAUSE_S after its last voice once there was WHOLE of that, a part of it after LONG_PAUSE_S (somebody
 * breathes, or stumbled); what has less than LINE is a cough and ends nothing. After the last one the turn is over. */
export const LINE = 0.4, WHOLE = 0.775;
export function createLines(voices) {
  let from = 0; const at = { line: 0, next(voicedS) { at.line++; from = voicedS; return at.line >= voices.length; }, over({ voicedS, pauseS }) { const said = (voicedS - from) / voices[at.line]; return at.line >= voices.length || (said >= LINE && pauseS >= (said >= WHOLE ? PAUSE_S : LONG_PAUSE_S) && at.next(voicedS)); } };
  return at;
}

/**
 * What has been heard, message by message. hear({ t, voice, db, values }): t the end of 25 ms of sound (s, the audio clock), voice: was one heard, db: how loud they
 * were, values: the line's [{ t, hz, regular }]. It answers with how the turn has ended, or null. voicedS, last: of the user's own voice.
 */
export function createEar({ maxS, over, softer = SOFTER_DB }) {
  const hops = [], levels = [], ear = { hops, began: null, last: null, voicedS: 0, loud: -Infinity };
  let start = null;
  ear.hear = ({ db = 0, ...hop }) => {
    start ??= hop.t;
    if (hop.voice) ear.began ??= hop.t;
    if (ear.began !== null) {
      // a consonant is softer than the vowel before it: the loudest of the last .1 s
      const near = Math.max(db, ...hops.slice(-3).map((h) => h.db)); hops.push({ ...hop, db, near });
      if (hop.voice) { const k = levels.findIndex((v) => v > near); levels.splice(k < 0 ? levels.length : k, 0, near); }
      ear.loud = levels[Math.floor((1 - LOUD) * levels.length)]; const least = ear.loud - softer, k = levels.findIndex((v) => v >= least);
      ear.voicedS = (levels.length - k) * HOP_S; ear.last = hops.findLast((h) => h.voice && h.near >= least).t;
      if (over({ voicedS: ear.voicedS + 1e-6, pauseS: hop.t - ear.last + 1e-6 })) return "pause";
    }
    return hop.t - (ear.began ?? start) >= maxS ? "limit" : null;
  };
  /** is this message the user's own voice? */
  ear.own = (h) => h.voice && h.near >= ear.loud - softer;
  return ear;
}

/** The values that make the number beside a take: of the stretches that are drawn, and not of somebody softer. */
function counted(pts, hops, loud, { softer = NUMBER_DB, drawn = false, even = false }) {
  const kept = new Set((drawn ? pieces(pts, { least: SPECK_S / stepOf(pts) }) : [pts]).flat()); let k = 0;
  for (const p of pts) { while (k < hops.length - 1 && hops[k].t < p.t) k++; if (hops[k].near < loud - softer || (even && p.regular === false)) kept.delete(p); }
  return kept;
}

/** chunks: [{ x, from, to }], the sound in order, with its times on the same clock; number: which values count (above). @returns {import("./contract.js").Take} */
export function takeOf(chunks, ear, rate, ended, number = {}) {
  const own = ear.hops.filter(ear.own), hops = own.length ? ear.hops.filter((h) => h.t >= own[0].t && h.t <= ear.last + LATE_S) : [], values = hops.flatMap((h) => h.values).filter((v) => v.t <= ear.last), all = [...values.map((v) => v.t), ...own.map((h) => h.t)];
  const first = Math.min(...all), last = Math.max(...all), kept = all.length ? chunks.filter((c) => c.to > first - EDGE_S && c.from < last + EDGE_S) : [];
  if (!kept.length) return { pts: [], from: 0, to: 0, seconds: 0.5, voicedS: 0, levelDb: -Infinity, creak: 0, audio: { pcm: new Float32Array(rate / 2), rate }, ended, source: null };
  const start = kept[0].from, pcm = new Float32Array(kept.reduce((n, c) => n + c.x.length, 0)), seconds = pcm.length / rate, inside = (t) => Math.min(seconds, Math.max(0, t - start));
  let at = 0, power = 0, n = 0;
  for (const c of kept) { pcm.set(c.x, at); at += c.x.length; }
  const inIt = values.filter((v) => inside(v.t) === v.t - start), counts = counted(inIt, hops, ear.loud, number), wide = inIt.length ? stepOf(inIt) : HOP_S;
  const pts = inIt.map((v) => ({ t: v.t - start, hz: v.hz, ...(counts.has(v) ? {} : { out: true }) }));
  for (const t of pts.length ? pts.map((p) => p.t) : own.map((h) => h.t - start - HOP_S / 2)) {
    for (let i = Math.max(0, Math.round((t - wide / 2) * rate)); i < Math.min(pcm.length, Math.round((t + wide / 2) * rate)); i++, n++) power += pcm[i] * pcm[i];
  }
  return {
    pts, from: pts[0]?.t ?? inside(first), to: pts.at(-1)?.t ?? inside(last), seconds, voicedS: Math.min(ear.voicedS, seconds), levelDb: dB(power / Math.max(1, n)),
    creak: creakOf(hops), audio: { pcm, rate }, ended, source: null,
  };
}

/** 0 to 1: how much of the voice cannot be read: values where the vocal folds beat unevenly, and places over `hole` seconds where a voice is heard but has no pitch. */
export function creakOf(hops, hole = HOLE_S) {
  const values = hops.flatMap((h) => h.values), voiced = hops.filter((h) => h.voice), step = stepOf(values);
  if (!values.length) return voiced.length ? 1 : 0;
  let holes = 0, at = voiced[0].t - HOP_S;
  for (const t of [...values.map((v) => v.t), voiced.at(-1).t]) {
    const between = t - at - step;
    if (between > hole && hops.every((h) => h.voice || h.t <= at + HOP_S || h.t > t)) holes += between;
    at = t;
  }
  const uneven = values.filter((v) => v.regular === false).length * step;
  return (uneven + holes) / (values.length * step + holes);
}

let current = null;
const WAITING = Object.freeze({ phase: "waiting", level: 0, point: null, pts: Object.freeze([]), voicedS: 0, seconds: 0, forgot: false, line: 0, quietS: 0 });

/** @returns {import("./contract.js").Turn} */
function begin(rule) {
  current?.cancel();
  const last = () => Math.max(0, (rule.voices?.length ?? 1) - 1), line = () => Math.min(rule.lines?.line ?? 0, last()); // (when the turn is over the last one still stands there)
  const handle = getVoicePreviewCapture(), listeners = new Set(), points = [];
  let ear = createEar(rule), forgot = null, state = WAITING, tell, chunks = [], start = null, newest = null, heardAt = performance.now(), low = Infinity, high = -Infinity, count = 0;
  let port = null, tapOff, captureOff, watch, late;
  const result = new Promise((ok) => { tell = ok; });
  const say = (next) => { state = next; for (const fn of listeners) fn(); };

  function letGo(take) {
    clearInterval(watch); clearTimeout(late); tapOff?.(); captureOff?.(); tapOff = captureOff = null;
    if (port) { port.onmessage = null; try { handle.disconnect(port); port.close(); } catch { /* the capture has gone already */ } port = null; }
    if (current === turn) current = null;
    tell(take); chunks = []; forgot = null;
  }
  function end(how) {
    if (state.phase === "over") return;
    if (how === "done" && forgot && ear.voicedS < LEAST_S && forgot.ear.voicedS > ear.voicedS) { ({ ear, chunks } = forgot); newest = chunks.at(-1).to; } // it was no noise, says who presses Done
    say({ ...state, phase: "over", level: 0, point: null, pts: points.slice(), voicedS: ear.voicedS });
    const close = () => letGo(takeOf(chunks, ear, handle.sampleRate, how));
    if (how !== "done" || ear.began === null) { close(); return; }
    port.onmessage = null; // "Done" cuts the sound here, but not its pitch
    late = setTimeout(close, 1000 * LATE_S);
  }

  function sound({ data }) {
    if (!data?.buffer) return;
    heardAt = performance.now();
    if (state.phase === "over" || (start === null && pageSpoke(data.sentAt))) return;
    const x = new Float32Array(data.buffer), to = data.contextTime, from = to - x.length / handle.sampleRate;
    let power = 0; for (const v of x) power += v * v;
    // the bars: from the room's own level to the loudest of the last while
    const db = dB(power / x.length);
    start ??= from; newest = to; chunks.push({ x, from, to, db });
    if (ear.began === null) while (chunks[0].to < to - EDGE_S - 1) chunks.shift();
    if (to - (ear.began ?? start) >= rule.maxS + SILENT_S) { end("limit"); return; } // the pitch line says nothing: a turn ends all the same
    low = Math.min(low + 0.05, db); high = Math.max(high - 0.02, db, low + 25);
    if (++count % 2) return;
    const last = ear.hops.at(-1), pause = last ? last.t - ear.last : Infinity;
    say({ phase: ear.began === null ? "waiting" : pause < 0.15 ? "voice" : "pause", level: Math.min(1, Math.max(0, (db - low - 3) / (high - low - 3))), point: last?.values.length ? points.at(-1) : null,
      pts: points.length === state.pts.length ? state.pts : points.slice(), voicedS: ear.voicedS, seconds: to - start, forgot: forgot !== null, line: line(), quietS: ear.began === null ? to - start : pause });
  }
  function pitch(posted, values, heard) {
    const t = posted.triggerTime;
    if (start === null || !(t > start)) return;
    if (state.phase === "over") { const late = values.filter((v) => v.t <= newest); ear.hops.push({ t, voice: false, values: late }); ear.last = Math.max(ear.last, ...late.map((v) => v.t)); return; }
    const mine = values.filter((v) => v.t >= start), { db } = chunks.findLast((c) => c.to < t + HOP_S / 2) ?? chunks[0], how = ear.hear({ t, voice: heard || mine.length > 0, db, values: mine });
    for (const v of mine) points.push({ t: v.t - start, hz: v.hz });
    if (how === "pause" && !forgot && ear.voicedS < (rule.begunS ?? 0)) { forgot = { ear, chunks: chunks.slice() }; ear = createEar(rule); points.length = 0; start = t; return; }
    if (how) end(how);
  }

  const turn = {
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; }, getState: () => state, result,
    done: () => end("done"),
    next() { if (state.phase !== "over" && rule.lines) { if (rule.lines.next(ear.voicedS)) end("done"); else say({ ...state, line: line() }); } },
    cancel() { if (state.phase !== "over") say({ ...state, phase: "over", level: 0, point: null }); letGo(null); },
  };
  current = turn;
  if (!handle) { state = { ...WAITING, phase: "over" }; letGo(null); return turn; }
  port = handle.connect(); port.onmessage = sound;
  tapOff = addVoicePreviewPitchTap(pitch);
  captureOff = onVoicePreviewCapture((h) => { if (h !== handle) end("lost"); });
  watch = setInterval(() => { if (performance.now() - heardAt > GONE_MS) end("lost"); }, 500);
  return turn;
}

/** Lines, one after the other; the state says which one is up (line), next() goes on by hand. voices: createLines */
export const read = ({ voices, maxS = 120 }) => { const lines = createLines(voices); return begin({ maxS, over: lines.over, lines, voices }); };
/** voiceS: of voice in a whole one, where less than the page's sentence is to be said (Infinity: nobody knows how much); restS: the rest that ends anything less; begunS: BEGUN_S */
export const sentence = ({ maxS = 12, voiceS = VOICE_S, restS, begunS = 0 } = {}) => begin({ maxS, over: whole(voiceS, restS), begunS });
export const cancel = () => current?.cancel();
