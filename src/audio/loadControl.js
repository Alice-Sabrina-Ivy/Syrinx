// loadControl.js — what happens when the computer is full (2026-12-21, measurements/load-control-prereg-2026-12-21.md).
//
// Every worker says once a second how far it is behind (createBehind). The pitch line comes first: while the pitch or the DSP worker is behind,
// the hook stops the readers the line can do without, one after the other in a fixed order, and starts them again after a pause that doubles
// (createLoadControl; the pauses as in resonance/overloadGuard.js). The voice detector is not one of them: it works in the pitch worker and looks
// after itself (dsp/pitch-worker.js).
// Pure: times come in, orders go out.

/**
 * How far a worker is behind, in s: how long a chunk has waited when its turn comes. The capture writes into every chunk when it was sent
 * (`sentAt`, Date.now(): the page, the audio worklet and the workers share that clock), so whatever holds the worker up counts, and a stuck page or
 * a sleeping computer, which send nothing, do not. A chunk without it (tools, tests) has not waited.
 * report(s): once a second, the smallest value since the last report, that one's included: more than x = behind by more than x all that time.
 * One stop, however long, is not.
 */
export function createBehind(report = () => {}) {
  let least = 0, saidAt = null;
  return {
    /** A chunk's turn has come. -> s */
    turn(sentAt, now = Date.now()) {
      const s = typeof sentAt === "number" ? Math.max(0, now - sentAt) / 1000 : 0;
      least = Math.min(least, s); saidAt ??= now;
      if (Math.abs(now - saidAt) >= 1000) { report(least); least = s; saidAt = now; }
      return s;
    },
  };
}

export const LOAD = Object.freeze({ behindS: 0.25, spaceS: 3, backoffS: 20, maxBackoffS: 160, calmS: 300 }); // calmS: then the pauses start at backoffS again

/** order: the readers that can be stopped, first the first to go. needed: the workers the pitch line comes from. runs(name): is that reader at work? One that is not is no help: the next goes at once, and it waits like the others if it is switched on meanwhile. */
export function createLoadControl({ order, needed = ["pitch", "dsp"], runs = () => true }) {
  const readers = order.map((name) => ({ name, backoff: LOAD.backoffS, until: 0, back: Infinity })), stopped = [];
  let changed = -Infinity, late = -Infinity;
  return {
    /** Worker `name` says how far it is behind; now in s. -> { name, run } = stop or start that reader, or null. */
    report(name, behindS, now) {
      const free = now - changed >= LOAD.spaceS;
      if (needed.includes(name) && behindS > LOAD.behindS) {
        late = now;
        if (!free) return null;
        for (const r of readers.filter((x) => !stopped.includes(x))) {
          stopped.push(r); changed = now;
          if (now - r.back >= LOAD.calmS) r.backoff = LOAD.backoffS;
          r.until = now + r.backoff; r.backoff = Math.min(LOAD.maxBackoffS, 2 * r.backoff);
          if (runs(r.name)) return { name: r.name, run: false };
        }
        return null;
      }
      const r = stopped.at(-1);
      if (!r || !free || now < r.until || now - late < LOAD.spaceS) return null;
      stopped.pop(); changed = r.back = now;
      return { name: r.name, run: true };
    },
    stopped: () => stopped.map((r) => r.name),
  };
}
