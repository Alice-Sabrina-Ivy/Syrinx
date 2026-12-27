// heldLine.js — long held notes and hums that the voice detector stops hearing: which values of the network's line stand although its decision hides them.
//
// The detector does not hear about half of a long hum, and parts of long sung notes; the line itself says that it is still the same sound. An unbroken line stands on once it is known
// for a voice's:
//   - somebody has talked (`talk` s of a pitch that moves as in speech in the last `memory` s; an instrument or a machine alone hardly gets there), it began as a held note begins (`pause` s without a pitch, heard within `start` s) and the
//     detector has heard `need` s of it; or
//   - its mouth has closed: `close` dB less within about .2 s, no later than `closeS` after it began or opened, without a break and without the pitch moving as in speech; heard for
//     `closed` s. What follows is measured by the new, softer level; or
//   - the detector was sure of it (`sure`) for `sureS` s, or `sureTalk` s once somebody has talked.
// It stands
//   - until it breaks: `gapS` s without a pitch, or a step of more than `leapSt` semitones. What was heard of it counts on in a line that begins within `breath` s, no more than `near`
//     semitones away, if the sound had fallen by `fall` dB in between (hums in a row, with breaths), or on the same pitch within `blink` s;
//   - until something else goes on in its place: `step` dB less for good, no closing mouth, and the detector does not hear a voice all through the next `stepS`;
//   - while it is no more than `drop` dB softer than at its loudest moment that was heard (or than after the closing) and `above` dB over the room, `ease` less after the closing;
//   - while it lives: from value to value a voice moves by a cent and more, clean tones, beeps and organs by less than `alive` cents (the last second's median);
//   - for at most `most` s after the detector last heard a voice in it;
//   - not if it is `soft` dB softer than the talk, or `less` dB softer than the note before; `bit` dB softer than that note
//     (`doubt` dB, if the detector was never sure of it): for `bitMost` s only. It may be somebody else's.
// Once it stands the levels may be `ease` dB worse and the cents `aliveOn`; once it was ended by one of them it needs `again` s within the first limits.
// It only gives: what the page shows stays. Over 400 Hz it sees what highPitch.js leaves. Without a decision nothing is hidden, and it says nothing.
// The price: instruments, a singing television and engines on one pitch get a longer line than the detector alone gives them, also when nobody has talked, and so does somebody else's
// hum, with nobody else there or right after the user's own.
//
// Only the pitch line and what belongs to it (number, word, note, steadiness, HNR, the dock's words, recorded frames) goes by it: a hum has no resonance that means
// anything.
// Pure. Plans and results: measurements/held-notes-prereg-2026-12-25.md, held-notes-2-prereg-2026-12-25.md, held-notes-2026-12-25.md.

export const HELD_LINE = Object.freeze({
  need: 0.4, talk: 0.5, memory: 600, start: 0.3, pause: 0.7, close: 10, closeS: 2, closed: 0.3, evenS: 0.2, evenSt: 0.8, sure: 0.9, sureS: 0.5, sureTalk: 0.8,
  gapS: 0.05, leapSt: 1, breath: 12, near: 5, fall: 10, blink: 0.5, step: 4, stepS: 1, drop: 10, above: 14, ease: 4, alive: 0.8, aliveOn: 0.5, most: 20, again: 0.5, soft: 6, less: 5, bit: 5, bitMost: 6, doubt: 2,
});

const VALUE_S = 0.0125, EPS = 1e-6;
const MOVES_ST = 0.5, MOVES_VALUES = 4; // speech: half a semitone within 50 ms
const SECOND = 80, HALF = 40, TALK = 400; // values
const LEVELS = 20, CALM = 5; // messages of 25 ms
const NOTE_S = 1; // only what lasted that long is a note before this one
const apart = (a, b) => 12 * Math.abs(Math.log2(a / b)), median = (v) => v.toSorted((a, b) => a - b)[v.length >> 1];

export function createHeldLine(rule = HELD_LINE) {
  const r = { ...HELD_LINE, ...rule }, enough = Math.round(r.talk / VALUE_S);
  let line, last, talk, own; // the line, its newest value, when a voice that talks was heard ({ t, db }, the last few seconds of it), and how loud it is
  let before, quiet; // the newest line that was known for a voice's, and the softest moment since
  let on, shut, good; // does it stand; was it ended by a limit; since when is it within the first limits again
  let levels, overs; // of the last messages
  const reset = () => { line = last = before = null; quiet = Infinity; talk = []; own = null; on = shut = false; good = null; levels = []; overs = []; };
  reset();

  /** a new line: what it takes over from the one before */
  const begin = (v, db) => {
    const since = before && v.t - before.t, row = before !== null && quiet <= before.db - r.fall, blink = before !== null && !row && !before.gone && since <= r.blink + EPS;
    const known = before !== null && since <= r.breath + EPS && db >= before.db - r.drop && apart(v.hz, before.hz) <= (row ? r.near : blink ? r.leapSt : -1);
    const rested = last === null || v.t - last.t >= r.pause - EPS;
    if (known && blink) return { ...before, rested, from: v.t, movedT: -Infinity, pitches: [], steps: before.steps.slice(), levels: before.levels.slice() };
    on = shut = false; good = null;
    return {
      heardS: 0, sureS: 0, heardT: -Infinity, db: -Infinity, loud: -Infinity, note: false, voice: false, // db: its loudest moment that was heard, or its level after the closing; loud: without the closing
      ...(known && { heardS: before.heardS, sureS: before.sureS, heardT: before.heardT, db: before.db, loud: before.loud, note: before.note, voice: before.voice }),
      rested, from: v.t, began: v.t, opened: v.t, closedT: -Infinity, movedT: -Infinity, own: -Infinity, ownSureS: 0, top: -Infinity, fell: null, gone: false, pitches: [], steps: [], levels: [], // steps: from value to value, cents
      than: blink ? before.than : before && since <= r.breath + EPS && before.t - before.began >= NOTE_S ? { db: before.db, loud: before.top } : null, // the note before
    };
  };

  /** the level of a message: has the mouth closed or opened, has something else taken over? */
  const listen = (t, db, heard) => {
    const l = line.levels; l.push(db); if (l.length > LEVELS) l.shift();
    if (l.length >= 8) {
      const now = median(l.slice(-3)), was = median(l.slice(-12, -7));
      if (now >= was + 6) line.opened = t;
      if (now <= was - r.close && t - line.opened <= r.closeS + EPS && t - line.movedT >= r.evenS) { if (t - line.closedT >= 0.3) line.openDb = line.db; line.db = now; line.closedT = t; line.fell = null; }
    }
    if (l.length < LEVELS || t - line.closedT < 0.4) return;
    const now = median(l.slice(-8)), was = median(l.slice(0, 8));
    if (now < was - r.step) line.fell = !line.fell || t - line.fell.t > r.stepS || was > line.fell.from ? { t, from: was } : { t, from: line.fell.from };
    if (line.fell && !heard && t - line.fell.t <= r.stepS + EPS && now < line.fell.from - r.step) line.gone = true;
  };

  return {
    /** One message. heard: does the detector hear a voice in this very message (null: no decision)? p: its score. db, over: the level around its values, and over the room (roomMemory.js
     *  sound()); values: [{ t, hz }] in time order, hz null: no pitch. -> for each value: does it stand? */
    push({ heard, p, db, over, values }) {
      quiet = Math.min(quiet, db);
      levels.push(db); overs.push(over); if (levels.length > CALM) { levels.shift(); overs.shift(); }
      const level = median(levels), room = median(overs); let first = true;
      return values.map((v) => {
        if (!(v.hz > 0)) return false;
        if (last !== null && v.t < last.t) reset(); // the audio clock was set back
        if (last === null || v.t - last.t > r.gapS + EPS || apart(v.hz, last.hz) > r.leapSt) line = begin(v, db);
        else if (v.t - last.t < 1.5 * VALUE_S) { line.steps.push(100 * apart(v.hz, last.hz)); if (line.steps.length > SECOND) line.steps.shift(); }
        else line.pitches = [];
        line.pitches.push(v.hz); if (line.pitches.length > MOVES_VALUES + 1) line.pitches.shift();
        last = v;
        const moved = line.pitches.length > MOVES_VALUES ? apart(v.hz, line.pitches[0]) : 0;
        if (moved >= r.evenSt) { line.movedT = v.t; if (v.t - line.closedT <= r.evenS) { line.closedT = -Infinity; line.db = Math.max(line.db, line.openDb); } } // talk, no closing
        if (heard) {
          line.heardS += VALUE_S; line.heardT = v.t; line.db = Math.max(line.db, db); line.loud = Math.max(line.loud, db); line.own = Math.max(line.own, db); shut = false;
          if (p >= r.sure) { line.sureS += VALUE_S; line.ownSureS += VALUE_S; }
          line.note ||= line.rested && v.t - line.from <= r.start + EPS;
          if (moved >= MOVES_ST) { talk.push({ t: v.t, db }); own = null; if (talk.length > TALK) talk.shift(); }
        }
        if (first) { first = false; listen(v.t, db, heard); }
        const talked = talk.length >= enough && !(enough > 0 && v.t - talk.at(-enough).t > r.memory);
        line.voice ||= (line.closedT > -Infinity && line.heardS >= r.closed - EPS) || line.sureS >= (talked ? r.sureTalk : r.sureS) - EPS;
        if (line.gone) { if (before) before.gone = true; return false; }
        const note = line.note && line.heardS >= r.need - EPS;
        if (!note && !line.voice) return false;
        before = { ...line, t: v.t, hz: v.hz }; quiet = Infinity;
        if (heard === null || !(line.voice || talked)) return false;
        if (talk.length > 0 && line.loud < (own ??= median(talk.map((x) => x.db))) - r.soft) return false;
        line.top = Math.max(line.top, line.own, level);
        const ease = on ? r.ease : 0, softer = (d) => line.than !== null && level < line.than.db - d && (line.own === -Infinity || line.own < line.than.loud - d);
        const stands = !(v.t - line.from >= 0.2 && softer(r.less + ease)) && level >= line.db - r.drop - ease && room >= r.above - ease - (line.closedT > -Infinity ? r.ease : 0)
          && v.t - line.heardT <= (softer(line.ownSureS < 0.05 ? Math.min(r.bit, r.doubt) : r.bit) ? r.bitMost : r.most) && line.steps.length >= HALF && median(line.steps) >= (on ? r.aliveOn : r.alive);
        if (!stands) { shut ||= on; on = false; good = null; return false; }
        good ??= v.t;
        if (shut && v.t - good < r.again) return false;
        shut = false; on = true;
        return true;
      });
    },
    reset,
  };
}
