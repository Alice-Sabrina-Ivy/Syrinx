// held-line-1.mjs — the rule of measurements/held-notes-prereg-2026-12-25.md, which the page had for a day, as it was in src/audio/heldLine.js (c538ed5d): held-test.mjs and
// held-test-2.mjs beside it measure against it. The page's rule now is the second round's.

export const HELD_LINE = Object.freeze({ need: 0.5, drop: 10, talk: 0.5, memory: 600, start: 0.3, pause: 0.7, gapS: 0.05, leapSt: 1, breath: 12, near: 5, fall: 10, blink: 0.5, soft: 8, above: 14, alive: 0.8, most: 20 });

const VALUE_S = 0.0125, EPS = 1e-6;
const MOVES_ST = 0.5, MOVES_VALUES = 4; // speech: half a semitone within 50 ms
const SECOND = 80, HALF = 40, TALK = 400; // values
const apart = (a, b) => 12 * Math.abs(Math.log2(a / b)), median = (v) => v.toSorted((a, b) => a - b)[v.length >> 1];

export function createHeldLine(rule = HELD_LINE) {
  const r = { ...HELD_LINE, ...rule }, enough = Math.round(r.talk / VALUE_S);
  let line, last, talk, own; // the line, its newest value, when a voice that talks was heard ({ t, db }, the last few seconds of it), and how loud it is
  let before, quiet; // the newest line that was heard for long enough, and the softest moment since
  const reset = () => { line = last = before = null; quiet = Infinity; talk = []; own = null; };
  reset();
  /** a new line: what it takes over from the one before */
  const begin = (v, db) => {
    const since = before && v.t - before.t, on = before !== null && since <= r.breath + EPS && db >= before.db - r.drop && apart(v.hz, before.hz) <= (quiet <= before.db - r.fall ? r.near : since <= r.blink + EPS ? r.leapSt : -1);
    const heard = on ? { heardS: before.heardS, heardT: before.heardT, db: before.db, note: true } : { heardS: 0, heardT: -Infinity, db: -Infinity, note: false }; // db: its loudest moment that was heard
    return { ...heard, from: v.t, rested: last === null || v.t - last.t >= r.pause - EPS, pitches: [], steps: [] }; // steps: from value to value, cents
  };
  return {
    /** One message. heard: does the detector hear a voice in this very message (null: no decision)? db, over: the level around its values, and over the room (roomMemory.js
     *  sound()); values: [{ t, hz }] in time order, hz null: no pitch. -> for each value: does it stand? */
    push({ heard, db, over, values }) {
      quiet = Math.min(quiet, db);
      return values.map((v) => {
        if (!(v.hz > 0)) return false;
        if (last !== null && v.t < last.t) reset(); // the audio clock was set back
        if (last === null || v.t - last.t > r.gapS + EPS || apart(v.hz, last.hz) > r.leapSt) line = begin(v, db);
        else if (v.t - last.t < 1.5 * VALUE_S) { line.steps.push(100 * apart(v.hz, last.hz)); if (line.steps.length > SECOND) line.steps.shift(); }
        else line.pitches = [];
        line.pitches.push(v.hz); if (line.pitches.length > MOVES_VALUES + 1) line.pitches.shift();
        last = v;
        if (heard) {
          line.heardS += VALUE_S; line.heardT = v.t; line.db = Math.max(line.db, db); line.note ||= line.rested && v.t - line.from <= r.start + EPS;
          if (line.pitches.length > MOVES_VALUES && apart(v.hz, line.pitches[0]) >= MOVES_ST) { talk.push({ t: v.t, db }); own = null; if (talk.length > TALK) talk.shift(); }
        }
        if (!line.note || line.heardS < r.need - EPS) return false;
        before = { ...line, t: v.t, hz: v.hz }; quiet = Infinity;
        if (heard === null || talk.length < enough || (enough > 0 && v.t - talk.at(-enough).t > r.memory)) return false;
        if (talk.length > 0 && line.db < (own ??= median(talk.map((x) => x.db))) - r.soft) return false;
        return db >= line.db - r.drop && over >= r.above && v.t - line.heardT <= r.most && line.steps.length >= HALF && median(line.steps) >= r.alive;
      });
    },
    reset,
  };
}
