// startMark.js — the voice the resonance row compares with, and what its words say of the voice now: "brighter", "darker" or about the same.
// measurements/resonance-row-prereg-2026-12-22.md, 5 and 6. Pure (tests/audio/start-mark-test.js).
//
// It is the reading at which the user pressed the button, until the microphone goes off. The earlier worker's own startU, the middle of the first half
// minute, is not used (2026-12-22): whoever was heard then was the start, a video, or the one of two voices the session happened to begin with. The
// pitch-only warning keeps it. One keeper for the whole page: App.jsx.

/**
 * The network's start: the mean of the last windowMs of its values of now, but of one voice only: from the newest back to where they leave the mean by
 * more than percent (for outMs). While that stretch is shorter than wholeMs (a voice that has just begun), the start goes on taking values in, at most
 * windowMs after the press.
 */
export const NET_START = Object.freeze({ windowMs: 5000, percent: 3, outMs: 200, wholeMs: 3000 });
/**
 * Its words, in percent of formant change from the start (so that they hold for the scale of any weights): said from sayPercent on after sayMs, from
 * farPercent on after farMs; taken back at once on the other side of the start, and under backPercent after backMs.
 */
export const NET_WORDS = Object.freeze({ sayPercent: 4.5, sayMs: 1000, farPercent: 10, farMs: 300, backPercent: 3, backMs: 0 });
const STEP_MS = 200; // between two values the clock of the words runs no longer: a pause makes no word true

/** take(d, now): d = percent from the start -> 1 brighter, -1 darker, 0 about the same */
export function createStartWords({ sayPercent, sayMs, farPercent, farMs, backPercent, backMs } = NET_WORDS) {
  let said = 0, last = null, side = 0, sideMs = 0, farMsNow = 0, nearMs = 0;
  return {
    take(d, now) {
      const dt = last === null ? 0 : Math.min(STEP_MS, Math.max(0, now - last)), far = Math.abs(d), way = Math.sign(d); last = now;
      if (way !== side) { side = way; sideMs = farMsNow = 0; } // (a time runs from the first value it is true for)
      else { sideMs = far >= sayPercent ? sideMs + dt : 0; farMsNow = far >= farPercent ? farMsNow + dt : 0; }
      nearMs = far < backPercent ? nearMs + dt : 0;
      if (said && (way !== said || (far < backPercent && nearMs >= backMs))) said = 0;
      if (way && way !== said && ((far >= sayPercent && sideMs >= sayMs) || (far >= farPercent && farMsNow >= farMs))) said = way;
      return said;
    },
    said: () => said,
  };
}

/** values: [{ d (percent), now (ms) }], the newest last -> { mean, ms (from the first of them to the newest) } of the voice they end with */
export function voiceStretch(values, { windowMs, percent, outMs } = NET_START) {
  const end = values.at(-1).now; let sum = 0, n = 0, first = end, out = null;
  for (let i = values.length - 1; i >= 0 && values[i].now > end - windowMs; i--) {
    const { d, now } = values[i];
    if (n && Math.abs(d - sum / n) > percent) { out ??= now; if (out - now >= outMs) break; continue; }
    out = null; sum += d; n++; first = now;
  }
  return { mean: sum / n, ms: end - first };
}

export function createStartMark(rule = NET_START, wordRule = NET_WORDS) {
  let marks = {}, recent = [], words = null, openUntil = null, step = 1; // marks by reader: each has its own scale; step: percent per step of the network's
  const take = () => { const { mean, ms } = voiceStretch(recent, rule); marks.net = mean / step; return ms; };
  return {
    value: (reader = "earlier") => marks[reader] ?? null,
    set(u, reader = "earlier", now = 0) {
      if (reader !== "net") { marks[reader] = u; return; }
      words = createStartWords(wordRule); openUntil = null; marks.net = u;
      if (this.ready(now) && take() < rule.wholeMs) openUntil = now + rule.windowMs;
    },
    /** A value of the network's that is of now, at full strength; ref: its scale; now: ms. */
    hear(u, ref, now) {
      step = 100 * (ref.womenMedian - ref.menMedian);
      if (recent.length && now < recent.at(-1).now) recent = []; // another clock
      recent.push({ d: step * u, now }); while (recent[0].now <= now - rule.windowMs) recent.shift();
      if (!words) return;
      if (openUntil !== null) { if (take() >= rule.wholeMs || now >= openUntil) openUntil = null; else return; }
      words.take(step * (u - marks.net), now);
    },
    /** What the words say of it: 1 brighter, -1 darker, 0 about the same. */
    said: () => words?.said() ?? 0,
    /** Has the network heard the user lately enough to set the start? */
    ready: (now) => recent.length > 0 && now - recent.at(-1).now <= rule.windowMs,
    reset() { marks = {}; recent = []; words = openUntil = null; },
  };
}
