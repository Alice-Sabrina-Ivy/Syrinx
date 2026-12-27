// mic.js — the user's turn: a live level and a live pitch, and at the end a take (contract.js).
//
// It takes the microphone's sound as one more consumer of the capture (Voice Shaper's handle) and beside it what the page's own pitch line says of it (the
// pitch tap; both voice-preview/bridge.js): only values the line draws, and nothing of what the page itself has just played (bridge.js). There is a voice
// while the voice detector hears one, or while the line has a pitch: consonants are part of it, rests are not.
//
// A turn begins with the first sound that is not the page's. Until a voice comes only the last moments of sound are kept; maxS counts from there, so nobody
// loses time by thinking first. When a sentence is over: measurements/training-first-visit-2026-12-27.md.
import { addVoicePreviewPitchTap, getVoicePreviewCapture, onVoicePreviewCapture } from "../voice-preview/bridge.js";
import { pageSpoke } from "./bridge.js";
import { stepOf } from "./pitchStep.js";

/** A sentence is over PAUSE_S after its last voice, once there were VOICE_S of it; a very short one after LONG_PAUSE_S. */
export const PAUSE_S = 1.1, VOICE_S = 1.2, LONG_PAUSE_S = 2;
const HOP_S = 0.025; // from one message of the pitch worker to the next
const HOLE_S = 0.1;
const EDGE_S = 0.4; // sound kept before the first voice and after the last
const LATE_S = 0.4; // the pitch comes a little behind its sound: how long "Done" waits for it
const GONE_MS = 3000; // no sound for so long: the microphone is lost

const dB = (power) => 10 * Math.log10(power + 1e-12);

/** Is it over? { voicedS, pauseS }: how much voice there was, how long ago the last. */
export const sentenceOver = ({ voicedS, pauseS }) => pauseS >= (voicedS >= VOICE_S ? PAUSE_S : LONG_PAUSE_S);
const talkOver = (wanted) => ({ voicedS }) => voicedS >= wanted;

/**
 * What has been heard, message by message. hear({ t, voice, values }): t the end of 25 ms of sound (s, the audio clock), voice: was one heard, values: the line's
 * [{ t, hz, regular }]. It answers with how the turn has ended, or null.
 */
export function createEar({ maxS, over }) {
  const hops = [], ear = { hops, began: null, last: null, voicedS: 0 };
  let start = null;
  ear.hear = (hop) => {
    start ??= hop.t;
    if (hop.voice) { ear.began ??= hop.t; ear.last = hop.t; ear.voicedS += HOP_S; }
    if (ear.began !== null) { hops.push(hop); if (over({ voicedS: ear.voicedS + 1e-6, pauseS: hop.t - ear.last + 1e-6 })) return "pause"; }
    return hop.t - (ear.began ?? start) >= maxS ? "limit" : null;
  };
  return ear;
}

/** chunks: [{ x, from, to }], the sound in order, with its times on the same clock. @returns {import("./contract.js").Take} */
export function takeOf(chunks, { hops, voicedS }, rate, ended) {
  const values = hops.flatMap((h) => h.values), voiced = hops.filter((h) => h.voice), all = [...values.map((v) => v.t), ...voiced.map((h) => h.t)];
  const first = Math.min(...all), last = Math.max(...all), kept = all.length ? chunks.filter((c) => c.to > first - EDGE_S && c.from < last + EDGE_S) : [];
  if (!kept.length) return { pts: [], from: 0, to: 0, seconds: 0.5, voicedS: 0, levelDb: -Infinity, creak: 0, audio: { pcm: new Float32Array(rate / 2), rate }, ended, source: null };
  const start = kept[0].from, pcm = new Float32Array(kept.reduce((n, c) => n + c.x.length, 0)), seconds = pcm.length / rate, inside = (t) => Math.min(seconds, Math.max(0, t - start));
  let at = 0, power = 0, n = 0;
  for (const c of kept) { pcm.set(c.x, at); at += c.x.length; }
  const pts = values.map((v) => ({ t: v.t - start, hz: v.hz })).filter((p) => p.t >= 0 && p.t <= seconds), wide = pts.length ? stepOf(pts) : HOP_S;
  for (const t of pts.length ? pts.map((p) => p.t) : voiced.map((h) => h.t - start - HOP_S / 2)) {
    for (let i = Math.max(0, Math.round((t - wide / 2) * rate)); i < Math.min(pcm.length, Math.round((t + wide / 2) * rate)); i++, n++) power += pcm[i] * pcm[i];
  }
  return {
    pts, from: pts[0]?.t ?? inside(first), to: pts.at(-1)?.t ?? inside(last), seconds, voicedS: Math.min(voicedS, seconds), levelDb: dB(power / Math.max(1, n)),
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
const WAITING = Object.freeze({ phase: "waiting", level: 0, point: null, pts: Object.freeze([]), voicedS: 0, seconds: 0 });

/** @returns {import("./contract.js").Turn} */
function begin(rule) {
  current?.cancel();
  const handle = getVoicePreviewCapture(), listeners = new Set(), ear = createEar(rule), points = [];
  let state = WAITING, tell, chunks = [], start = null, newest = null, heardAt = performance.now(), low = Infinity, high = -Infinity, count = 0;
  let port = null, tapOff, captureOff, watch, late;
  const result = new Promise((ok) => { tell = ok; });
  const say = (next) => { state = next; for (const fn of listeners) fn(); };

  function letGo(take) {
    clearInterval(watch); clearTimeout(late); tapOff?.(); captureOff?.(); tapOff = captureOff = null;
    if (port) { port.onmessage = null; try { handle.disconnect(port); port.close(); } catch { /* the capture has gone already */ } port = null; }
    if (current === turn) current = null;
    tell(take); chunks = [];
  }
  function end(how) {
    if (state.phase === "over") return;
    say({ ...state, phase: "over", level: 0, point: null, pts: points.slice(), voicedS: ear.voicedS });
    const close = () => letGo(takeOf(chunks, ear, handle.sampleRate, how));
    if (how !== "done" || ear.began === null) { close(); return; }
    port.onmessage = null; // "Done" cuts the sound here, but not its pitch
    late = setTimeout(close, 1000 * LATE_S);
  }

  function sound({ data }) {
    if (!data?.buffer) return;
    heardAt = performance.now();
    if (start === null && pageSpoke(data.sentAt)) return;
    const x = new Float32Array(data.buffer), to = data.contextTime, from = to - x.length / handle.sampleRate;
    start ??= from; newest = to; chunks.push({ x, from, to });
    if (ear.began === null) while (chunks[0].to < to - EDGE_S - 1) chunks.shift();
    let power = 0; for (const v of x) power += v * v;
    // the bars: from the room's own level to the loudest of the last while
    const db = dB(power / x.length); low = Math.min(low + 0.05, db); high = Math.max(high - 0.02, db, low + 25);
    if (++count % 2) return;
    const last = ear.hops.at(-1), pause = last ? last.t - ear.last : Infinity;
    say({ phase: ear.began === null ? "waiting" : pause < 0.15 ? "voice" : "pause", level: Math.min(1, Math.max(0, (db - low - 3) / (high - low - 3))), point: last?.values.length ? points.at(-1) : null,
      pts: points.length === state.pts.length ? state.pts : points.slice(), voicedS: ear.voicedS, seconds: to - start });
  }
  function pitch(posted, values, heard) {
    const t = posted.triggerTime;
    if (start === null || !(t > start)) return;
    if (state.phase === "over") { ear.hops.push({ t, voice: false, values: values.filter((v) => v.t <= newest) }); return; }
    const mine = values.filter((v) => v.t >= start), how = ear.hear({ t, voice: heard || mine.length > 0, values: mine });
    for (const v of mine) points.push({ t: v.t - start, hz: v.hz });
    if (how) end(how);
  }

  const turn = {
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; }, getState: () => state, result,
    done: () => end("done"),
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

/** Free talk: over when voicedS of voice were heard. */
export const talk = ({ voicedS = 20, maxS = 60 } = {}) => begin({ maxS, over: talkOver(voicedS) });
export const sentence = ({ maxS = 12 } = {}) => begin({ maxS, over: sentenceOver });
export const cancel = () => current?.cancel();
