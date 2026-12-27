// player.js — the page's voice in Training: one sound at a time, from any place in it. While it plays, and TAIL_MS after, the page counts as speaking
// (bridge.js). One AudioContext, made at the first press and closed by close(), which also lets go of the last buffer. It is not suspended between two
// sounds: an iPhone lets a page start sound only from a press, and "listen, then your turn" goes on without one.
import { setPageSpeaking } from "./bridge.js";

const QUIET = Object.freeze({ playing: null, from: 0, startedAt: 0 });
/** A sound that has not come to its end this long after it should have was never let out (no press yet, a call on the phone). */
const LATE_MS = 1500;

/** @returns {import("./contract.js").Player} */
export function createPlayer({ createContext = () => new AudioContext(), speaking = setPageSpeaking } = {}) {
  let ctx = null, node = null, timer = null, ended = null, state = QUIET;
  const listeners = new Set();
  const emit = (next) => { state = next; for (const fn of listeners) fn(state); };
  const context = () => {
    ctx ??= createContext();
    if (ctx.state !== "running") Promise.resolve(ctx.resume()).catch(() => {}); // "interrupted" on an iPhone, too
    return ctx;
  };

  /** how: "end" | "stopped" */
  function finish(how) {
    if (!node) return;
    const n = node, tell = ended;
    node = ended = null; clearTimeout(timer);
    n.onended = null;
    try { n.stop(); } catch { /* not started */ }
    n.disconnect();
    speaking(false);
    emit(QUIET);
    tell(how);
  }

  return {
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    getState: () => state,
    unlock() { context(); },
    play(sound, { name = "sound", from = 0 } = {}) {
      finish("stopped");
      const seconds = sound?.pcm?.length ? sound.pcm.length / sound.rate - from : 0;
      if (!(seconds > 0)) return Promise.resolve("stopped");
      const c = context(), buffer = c.createBuffer(1, sound.pcm.length, sound.rate), n = c.createBufferSource();
      buffer.copyToChannel(sound.pcm, 0);
      n.buffer = buffer;
      n.connect(c.destination);
      n.onended = () => { if (node === n) finish("end"); };
      node = n;
      speaking(true);
      n.start(0, from);
      timer = setTimeout(() => { if (node === n) finish("stopped"); }, 1000 * seconds + LATE_MS);
      const over = new Promise((ok) => { ended = ok; });
      emit({ playing: name, from, startedAt: performance.now() });
      return over;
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
