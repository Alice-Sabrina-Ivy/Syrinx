// roomMemory.js — what "Only show pitch while I'm speaking" knows beside the voice detector's decision: the room's own tones.
//
// The decision (dsp/firered-vad.js, voiceOpening.js) goes on for 2 s after a voice, and in a room with the steady tone of a computer or a fan the pitch
// network's line went on along that tone, and stood around phrases. So a tone that the room has had while nobody spoke stays hidden, value by value:
//
//   - The room's level: the quietest 0.2 s of the last `room` s, but no more than `rise` dB over the quietest of the last `long` s: after 10 s of one long note the
//     quietest is the note. A moment without any sound (a microphone that starts, a hole) is no room.
//   - Learned is a pitch at that level (less than `learn` dB over it) that is hidden, or while the detector has heard next to nothing (a score under `deaf`)
//     for `deafFor` s - this only once the decision has been "no voice" for `quiet` s in all: before that nothing tells a room from a note that began with
//     the sound.
//   - Where `known` s of the last `memory` s lie within `width` semitones, a value less than `above` dB over the room is drawn only while the detector hears
//     a voice at that very moment (a score of `sure`), or within `tail` s after a louder value of the same unbroken line: a voice's own end.
//   - An unbroken line in which the detector has heard a voice is that voice's as long as it is no more than `same` dB softer than there: a note that is held
//     or hummed on along with the fan. It is not hidden, and not learned.
//
// It only takes away: what the decision hides stays hidden. Without a decision (the detector loads, pauses or is off) nothing is hidden, and nothing learned.
// Pure: times on the audio clock (s) come in, verdicts go out. Plan and result: measurements/room-noise-4-prereg-2026-12-24.md,
// room-noise-4-2026-12-24.md; `rise` and `long`: long-notes-high-tones-2026-12-24.md.

export const RULE = { room: 10, learn: 4, deaf: 0.3, deafFor: 0.3, quiet: 0.5, same: 6, known: 0.5, width: 0.6, memory: 60, above: 5, sure: 0.4, tail: 0.2, rise: 6, long: 30 };
/** The two settings of the plan; the page has A. B hides a little less, and loses less of a voice that is hardly louder than the room. */
export const SETTINGS = { A: RULE, B: { ...RULE, above: 4, sure: 0.3 } };

const HOP_S = 0.025, VALUE_S = 0.0125;
const ROOM_CHUNKS = 8, SOUND_CHUNKS = 3; // 0.2 s; the 75 ms around a message's values
const BREAK_S = 0.05; // from one pitch to the next, no longer: one line
const HEARD = 0.55; // the detector's own threshold
const NO_SOUND = 10 ** -11.5; // the power of digital silence (the worker says -120 dB), with room to spare
const EPS = 1e-6;
const db = (powers) => 10 * Math.log10(powers.reduce((a, b) => a + b, 0) / powers.length + 1e-9);

export function createRoomMemory(rule = RULE) {
  const r = { ...RULE, ...rule };
  let sound; // { db, over }: level()'s, of the newest message
  let powers, room, tones, deafS, closedS, heardT, pitchT, loudT, voiceDb; // of this line: its newest value that was louder than the room's tones, its level (dB) where a voice was heard in it
  const lineBegins = () => { loudT = -Infinity; voiceDb = Infinity; };
  const reset = () => { powers = []; room = []; tones = []; deafS = closedS = 0; heardT = pitchT = -Infinity; sound = { db: -Infinity, over: -Infinity }; lineBegins(); };
  reset();

  /** The sound around the message's values, dB, and dB over the room */
  function level(t, levelDb) {
    powers.push(10 ** (levelDb / 10));
    if (powers.length > ROOM_CHUNKS) powers.shift();
    if (powers.length === ROOM_CHUNKS && Math.min(...powers) > NO_SOUND) {
      const s = Math.floor(t), now = db(powers), last = room.at(-1);
      if (last?.s === s) last.db = Math.min(last.db, now); else room.push({ s, db: now });
      while (s - room[0].s > Math.max(r.room, r.long)) room.shift();
    }
    const now = db(powers.slice(-SOUND_CHUNKS)); let near = Infinity, far = Infinity;
    for (const q of room) { far = Math.min(far, q.db); if (t - q.s < r.room + 1) near = Math.min(near, q.db); }
    return [now, now - Math.min(near, far + r.rise)];
  }
  const isTone = (semi) => VALUE_S * tones.reduce((n, x) => n + (Math.abs(x.semi - semi) < r.width), 0) >= r.known - EPS;

  return {
    /**
     * One message. t: the end of its sound; p: the detector's score; open: its decision for the line (voiceOpening.js), null without one; levelDb: of the
     * 25 ms chunk that ends 0.05 s before t; values: [{ t, hz }] in time order, hz null: no pitch.
     * -> for each value: may it be shown?
     */
    push({ t, p, open, levelDb, values }) {
      if (t < heardT) reset(); // the audio clock was set back: another room, for all that is known
      heardT = t;
      const [now, over] = level(t, levelDb ?? -Infinity); sound = { db: now, over };
      while (tones.length && t - tones[0].t > r.memory) tones.shift();
      if (open === false) closedS += HOP_S;
      deafS = open !== null && p < r.deaf && closedS >= r.quiet - EPS ? deafS + HOP_S : 0;
      return values.map((v) => {
        if (!(v.hz > 0)) return true; // nothing to hide
        if (v.t - pitchT > BREAK_S + EPS) lineBegins();
        pitchT = v.t;
        if (open === null) return true;
        if (p >= HEARD) voiceDb = voiceDb === Infinity ? now : Math.max(voiceDb, now);
        const semi = 12 * Math.log2(v.hz);
        if (open && over >= r.above) loudT = v.t;
        const voice = now >= voiceDb - r.same, shown = open && (voice || over >= r.above || p >= r.sure || v.t - loudT <= r.tail + EPS || !isTone(semi));
        if (over < r.learn && !voice && (!shown || deafS >= r.deafFor - EPS)) tones.push({ t, semi });
        return shown;
      });
    },
    /** Around the newest message's values: how loud it is, dB, and how far over the room */
    sound: () => sound,
    reset,
  };
}
