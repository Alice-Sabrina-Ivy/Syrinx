// playback.js — Voice Shaper's two sounds, "same" (the sentence as it was said) and "changed": one at a time, both equally loud, without a click at
// their ends. The two have the same timing, so the other one goes on at the same place.
//
// "changed" may begin before all of it is made: then it is set down part by part, each behind the one before while that still plays (lay()). When the next one is not there in time it runs dry: it has
// faded out by then, and says so.
//
// One AudioContext, made at the first press (a browser lets a page make sound only from one: unlock()) and suspended IDLE_MS after the last sound.
// close() lets go of it and of every sample: Chrome keeps a stopped sound's samples for as long as its context lives.
import { gainFor, loudness } from "./loudness.js";

const IN_S = 0.008, OUT_S = 0.02, OVER_S = 0.01; // the ways in and out, and from one sound to the other
const EVEN_S = 0.01, SOON_S = 0.01, LEAST_S = 0.05; // from one part to the next, the sum of the two as loud as the sound itself; the browser is told so long before (soon()); and no part is shorter
const LATE_MS = 1500; // a sound that has not come to its end so long after it should have was never let out (a call on the phone)
const IDLE_MS = 10000;

const levels = new WeakMap(); // by the samples
/** { loud (LUFS), top (its highest sample) } of a sound: what it says itself (a changed one does, before all of it is there), else counted, once. */
function levelOf(s) {
  if (s.loud !== undefined) return s;
  let l = levels.get(s.pcm);
  if (!l) { let top = 0; for (const v of s.pcm) top = Math.max(top, Math.abs(v)); levels.set(s.pcm, l = { loud: loudness(s), top }); }
  return l;
}
/** What brings a sound to the loudness of all of them. */
export const gainOf = (sound) => gainFor(levelOf(sound));
/** Both equally loud: where one has to stay softer because of its peaks, so does the other. */
function gainIn(sounds, which) {
  const all = Object.values(sounds).filter(Boolean), reached = (s) => Math.max(-200, levelOf(s).loud) + 20 * Math.log10(gainOf(s) || 1e-9);
  const least = Math.min(...all.map(reached)), mine = sounds[which];
  return gainOf(mine) * 10 ** (Math.min(0, least - reached(mine)) / 20);
}
/** So many samples of a sound are there. */
const thereOf = (s) => s.there ?? s.pcm.length;
/** So long before something is to be heard the browser is told: what the sound card has taken already, a block at a time and .1 s on some, can no longer be changed. */
const soon = (c) => SOON_S + (c.baseLatency || 0);

const QUIET = Object.freeze({ playing: null, from: 0, seconds: 0, n: 0, silent: false, dry: false });

export function createPlayback({ createContext = () => new AudioContext(), setTimer = (f, ms) => setTimeout(f, ms), clearTimer = (t) => clearTimeout(t) } = {}) {
  let ctx = null, on = null, idle = null, begun = 0, state = QUIET;
  const sounds = { same: null, changed: null }; // { pcm, rate, there, loud, top }; there: so many samples have come, the others are on their way (undefined: all have). loud, top: levelOf()
  const listeners = new Set();
  const emit = (next) => { state = next; for (const f of listeners) f(); };

  function context() {
    clearTimer(idle); idle = null;
    if (ctx?.state === "closed") ctx = null;
    ctx ??= createContext();
    if (ctx.state !== "running") Promise.resolve(ctx.resume()).catch(() => {}); // "interrupted" on an iPhone, too
    return ctx;
  }
  const rest = () => { clearTimer(idle); idle = setTimer(() => { if (!on && ctx?.state === "running") Promise.resolve(ctx.suspend()).catch(() => {}); }, IDLE_MS); };

  /** Where in a sound s it goes on at the time t: where `old`, the other one, is by then, or from the beginning. */
  const placeAt = (s, t, old) => { const at = old ? Math.max(0, t - old.t0) : 0; return at < s.pcm.length / s.rate - 0.05 ? at : 0; };
  /** One sound, faded in; old: what plays now and goes over into it. What takes long is done before the clock is asked: else its first part would be late, and those behind it would not. */
  function start(which, old) {
    const c = ctx, s = sounds[which], g = gainIn(sounds, which), fade = c.createGain();
    const now = { parts: [], fade, sound: s, from: 0, t0: 0, upTo: 0 }; // from: where in it it began, s; t0: when its beginning was, or would have been, on the context's clock; upTo: so many samples of it are set down
    fade.gain.value = 0; fade.connect(c.destination);
    lay(now, old);
    const t = now.t0 + now.from, long = s.pcm.length / s.rate - now.from;
    fade.gain.setValueAtTime(0, t); fade.gain.linearRampToValueAtTime(g, t + IN_S);
    fade.gain.setValueAtTime(g, t + Math.max(IN_S, long - OUT_S)); fade.gain.linearRampToValueAtTime(0, t + Math.max(IN_S, long));
    return now;
  }
  /**
   * What is there of a sound and not set down yet comes behind what plays. A part that is not the last one fades out at its end by itself, so it never breaks off, whatever happens; when the next one is
   * there, that begins later, and the two go over into each other: the last samples of the one are the first of the other, so the sum is the sound. Too late for that: it runs dry.
   */
  function lay(now, old = null) {
    const { sound: s, fade, parts, upTo } = now, c = ctx, there = thereOf(s), all = there === s.pcm.length, last = parts.at(-1);
    if (there === upTo || (!all && there - upTo < LEAST_S * s.rate)) return;
    const from = last ? upTo - Math.round(EVEN_S * s.rate) : 0, buffer = c.createBuffer(1, there - from, s.rate);
    buffer.copyToChannel(s.pcm.subarray(from, there), 0);
    if (last && last.end - OUT_S - soon(c) < c.currentTime) return;
    const node = c.createBufferSource();
    let edge = null;
    node.buffer = buffer;
    if (last || !all) { edge = c.createGain(); node.connect(edge); edge.connect(fade); } else node.connect(fade);
    if (last) {
      const a = now.t0 + from / s.rate;
      last.edge.gain.setValueAtTime(1, a); // its way out begins only here now
      edge.gain.value = 0; edge.gain.setValueAtTime(0, a); edge.gain.linearRampToValueAtTime(1, last.end); // (shut until then: the last digit of a may lie behind the first sample)
      node.start(a);
    } else {
      const t = c.currentTime + soon(c);
      node.start(t, now.from = placeAt(s, t, old));
      now.t0 = Math.max(t, c.currentTime) - now.from; // (held up here for so long, it begins now, all of it)
    }
    const end = now.t0 + there / s.rate;
    if (!all) { edge.gain.setValueAtTime(1, end - OUT_S); edge.gain.linearRampToValueAtTime(0, end); }
    parts.push({ node, edge, end }); now.upTo = there;
    node.onended = () => { if (on?.now === now && parts.at(-1).node === node) { on.now = null; over(now.upTo < s.pcm.length ? { ...QUIET, dry: true } : QUIET); } };
  }
  /** Out within `over` from the time t on, then gone. */
  function end({ parts, fade }, over = OUT_S, t = ctx?.currentTime) {
    try {
      fade.gain.cancelScheduledValues(t); fade.gain.setTargetAtTime(0, t, over / 4);
      for (const { node, edge } of parts) { node.onended = () => { node.disconnect(); edge?.disconnect(); if (node === parts.at(-1).node) fade.disconnect(); }; node.stop(t + 2 * over); }
    } catch { /* the context has gone already */ }
  }
  const place = () => (on && ctx ? Math.max(0, ctx.currentTime - on.now.t0) : 0);

  function over(next = QUIET) {
    if (!on) return;
    const { now, timer } = on;
    on = null; clearTimer(timer);
    if (now) end(now);
    rest(); emit(next);
  }
  function watch(now) {
    on.timer = setTimer(() => { if (on?.now === now) over({ ...QUIET, silent: true }); }, 1000 * Math.max(0, now.sound.pcm.length / now.sound.rate - place()) + LATE_MS);
  }

  const it = {
    subscribe(f) { listeners.add(f); return () => { listeners.delete(f); }; },
    /** { playing: "same" | "changed" | null, from, seconds: where it began and how long it is, n: another number whenever one begins, silent: no sound came out, dry: the next part was not there in time } */
    getState: () => state,
    /** Is all of it there? */
    has: (which) => sounds[which] !== null && thereOf(sounds[which]) === sounds[which].pcm.length,
    /** Is there enough of it to begin with, where it would begin now? */
    ready(which) { const s = sounds[which]; return s !== null && (it.has(which) || thereOf(s) / s.rate - (on ? placeAt(s, ctx.currentTime + soon(ctx), on.now) : 0) >= LEAST_S); },
    sound: (which) => sounds[which],
    /** The same as it is heard: at the loudness it is played with. For a file. */
    heard(which) { const { pcm, rate } = sounds[which], g = gainIn(sounds, which); return { pcm: pcm.map((v) => g * v), rate }; },
    place,
    /** In a press: the browser lets later sounds out. */
    unlock() { try { context(); if (!on) rest(); } catch { /* no sound on this device: play() says so */ } },
    /** From the beginning; while the other one plays, from its place. */
    play(which) {
      if (!it.ready(which)) return false;
      const s = sounds[which], old = on;
      try {
        context();
        const now = start(which, old?.now ?? null);
        if (old) { clearTimer(old.timer); end(old.now, OVER_S, now.t0 + now.from); }
        on = { which, now, timer: null };
        watch(now);
        emit({ ...QUIET, playing: which, from: now.from, seconds: s.pcm.length / s.rate, n: ++begun });
        return true;
      } catch (err) {
        console.warn("Voice Shaper could not play a sound", err);
        if (old) { clearTimer(old.timer); end(old.now); }
        on = null; emit({ ...QUIET, silent: true });
        return false;
      }
    },
    stop() { over(); },
    /** One of the two, or null. If it plays, it stops; the same one once more: more of it has come, and it goes on. */
    set(which, sound) {
      const more = sound !== null && sounds[which] === sound; sounds[which] = sound;
      if (on?.which !== which) return;
      if (more) lay(on.now); else over();
    },
    /** The sentence is gone: nothing of it stays. */
    close() {
      const c = ctx;
      over(); clearTimer(idle);
      sounds.same = sounds.changed = null; ctx = null;
      if (c) Promise.resolve(c.close()).catch(() => {});
    },
  };
  return it;
}
