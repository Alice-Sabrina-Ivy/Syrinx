// player.js — the page's voice in Training: one sound at a time, from any place in it, every one equally loud, without a click at its ends. While it can be
// heard, and TAIL_MS after, the page counts as speaking (bridge.js). One AudioContext, made at the first press and closed by close(), which also lets go of
// the last buffer. It is not suspended between two sounds: an iPhone lets a page start sound only from a press, and "listen, then your turn" goes on without.
import { setPageSpeaking } from "./speaking.js";
import { loudness } from "./loudness.js";

const QUIET = Object.freeze({ playing: null, from: 0, startedAt: 0, silent: false }), SILENT = Object.freeze({ ...QUIET, silent: true });
/** A sound that has not come to its end this long after it should have was never let out (no press yet, a call on the phone). */
const LATE_MS = 1500;
const LOUD = -24, PEAK = 0.9, MOST = 100; // LUFS: as loud as a creaky voice, all peaks, can be without clipping; the highest sample; a gain never above it: a sound with next to nothing in it is not made a noise
const IN_S = 0.008, OUT_S = 0.02;
/** Where to begin (s) to hear all of a voice whose first pitch lies at `from`: a "s" or a creak before it has none (measurements/training-short-words-2026-12-28.md, 6). */
export const startOf = (from) => Math.max(0, from - 0.4);

const gains = new WeakMap(); // by the samples: a sound is played again and again
export function gainFor(sound) {
  let g = gains.get(sound.pcm);
  if (g === undefined) {
    let top = 0; for (const v of sound.pcm) top = Math.max(top, Math.abs(v));
    g = top > 0 ? Math.min(10 ** ((LOUD - loudness(sound)) / 20), PEAK / top, MOST) : 0;
    gains.set(sound.pcm, g);
  }
  return g;
}

/** @returns {import("./contract.js").Player} */
export function createPlayer({ createContext = () => new AudioContext(), speaking = setPageSpeaking } = {}) {
  let ctx = null, on = null, state = QUIET; // on: { node, fade, timer, tell }: what plays
  const listeners = new Set();
  const emit = (next) => { state = next; for (const fn of listeners) fn(state); };
  const context = () => {
    if (ctx?.state === "closed") ctx = null;
    ctx ??= createContext();
    if (ctx.state !== "running") Promise.resolve(ctx.resume()).catch(() => {}); // "interrupted" on an iPhone, too
    return ctx;
  };
  /** ms from the page's clock to the ear: a Bluetooth loudspeaker is late */
  const late = () => 1000 * Math.min(1, ctx?.outputLatency || ctx?.baseLatency || 0);

  /** how: "end" | "stopped" | "silent" */
  function finish(how) {
    if (!on) return;
    const { node, fade, timer, tell } = on;
    on = null; clearTimeout(timer);
    try {
      if (how === "end") { node.disconnect(); fade.disconnect(); } else {
        const t = ctx.currentTime; // cut off: down to nothing first
        fade.gain.cancelScheduledValues(t); fade.gain.setTargetAtTime(0, t, OUT_S / 4);
        node.onended = () => { node.disconnect(); fade.disconnect(); }; node.stop(t + 2 * OUT_S);
      }
    } catch { /* the context has gone already */ }
    speaking(false, late());
    emit(how === "silent" ? SILENT : QUIET);
    tell(how);
  }

  return {
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    getState: () => state,
    unlock() { try { context(); } catch { /* no sound on this device: play() answers "silent" */ } },
    play(sound, { name = "sound", from = 0 } = {}) {
      finish("stopped");
      const seconds = sound?.pcm?.length ? sound.pcm.length / sound.rate - from : 0;
      if (!(seconds > 0)) return Promise.resolve("stopped");
      try {
        const c = context(), buffer = c.createBuffer(1, sound.pcm.length, sound.rate), node = c.createBufferSource(), fade = c.createGain(), t = c.currentTime, g = gainFor(sound);
        buffer.copyToChannel(sound.pcm, 0);
        node.buffer = buffer;
        fade.gain.setValueAtTime(0, t); fade.gain.linearRampToValueAtTime(g, t + IN_S);
        fade.gain.setValueAtTime(g, t + Math.max(IN_S, seconds - OUT_S)); fade.gain.linearRampToValueAtTime(0, t + Math.max(IN_S, seconds));
        node.connect(fade); fade.connect(c.destination);
        node.start(t, from);
        node.onended = () => { if (on?.node === node) finish("end"); };
        const over = new Promise((tell) => { on = { node, fade, tell, timer: setTimeout(() => { if (on?.node === node) finish("silent"); }, 1000 * seconds + LATE_MS) }; });
        speaking(true);
        emit({ playing: name, from, startedAt: performance.now() + late(), silent: false });
        return over;
      } catch (err) {
        console.warn("Training could not play a sound", err);
        finish("stopped"); emit(SILENT);
        return Promise.resolve("silent");
      }
    },
    stop() { finish("stopped"); },
    close() {
      finish("stopped");
      const c = ctx; ctx = null;
      if (c) Promise.resolve(c.close()).catch(() => {});
    },
  };
}

/** The one of the page. */
export const player = createPlayer();
