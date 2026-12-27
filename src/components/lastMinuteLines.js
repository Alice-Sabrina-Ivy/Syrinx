// lastMinuteLines.js — the pitch and resonance lines of the last minute, kept
// in memory beside its sound (dsp/lastMinute.js) for listening back after Mic
// off (LastMinute.jsx). The graphs themselves keep 15 s.

const KEEP_MS = 60000; // as long as the sound

function createKeeper() {
  const list = [];
  let newest = -Infinity;
  return {
    list,
    /** Takes over what is new in a graph's points (in time order). */
    take(data) {
      let i = data.length;
      while (i > 0 && data[i - 1].time > newest) i--;
      if (i === data.length) return false;
      for (; i < data.length; i++) list.push(data[i]);
      newest = list.at(-1).time;
      while (list[0].time < newest - KEEP_MS) list.shift();
      return true;
    },
    clear() { list.length = 0; newest = -Infinity; },
  };
}

const END = 0.1; // s
/** Where Play begins: here, or at the start once the end is reached. */
export const fromHere = (at, seconds) => (at > seconds - END ? 0 : at);
/** Where the sound is moved to for a place: never to its very end, from which Firefox does not play again. */
export const soundAt = (at, seconds) => Math.max(0, Math.min(at, seconds - END));
/** Where an arrow key leads: to whole seconds, which are read aloud. null = no such key. */
export function stepped(key, at, seconds) {
  const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[key];
  if (!by) return null;
  return Math.max(0, Math.min(seconds, (by > 0 ? Math.floor(at + 0.01) : Math.ceil(at - 0.01)) + by));
}

export function createLastMinuteLines(clock = () => performance.now()) {
  const pitch = createKeeper(), resonance = createKeeper();
  let place = 0; // where the listening has got to, s
  let endedAt = null, cameAt = null; // on the resonance points' clock: when the pitch graph last went on, and when its newest point came
  let reader = null, bands = null; // whose the resonance points are, and the bands of its scale
  return {
    addPitch(data) {
      if (!data.length) return;
      endedAt = clock();
      if (pitch.take(data)) cameAt = endedAt;
    },
    /** meta: the resonance trace's. Another reader has another scale: its line begins anew. */
    addResonance(data, meta = {}) {
      if (!data.length) return;
      if (meta.reader !== reader) { resonance.clear(); reader = meta.reader; }
      if (resonance.take(data)) bands = meta.bands ?? null;
    },
    bands: () => bands,
    clear() { pitch.clear(); resonance.clear(); endedAt = cameAt = reader = bands = null; place = 0; },
    place: () => place,
    setPlace(s) { place = s; },
    /** Both lines with their times in ms before the end (0 = the end) -> { pitch, resonance, spanMs } */
    lines() {
      const end = (pitch.list.at(-1)?.time ?? 0) + endedAt - cameAt, before = (list, from) => list.map((p) => ({ ...p, time: p.time - from }));
      const p = before(pitch.list, end);
      return { pitch: p, resonance: before(resonance.list, endedAt ?? 0), spanMs: p.length ? -p[0].time : 0 };
    },
  };
}
