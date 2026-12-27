// room-memory-test.js — the memory of the room's own tones behind "Only show pitch while I'm speaking" (src/audio/roomMemory.js): what it hides, and
// everything it must not hide: a voice on the tone's pitch, a room that has changed, a detector without a decision.
//
//   node tests/audio/room-memory-test.js
import { createRoomMemory, RULE, SETTINGS } from "../../src/audio/roomMemory.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") { if (cond) { passed++; console.log(`  PASS  ${name}`); } else { failed++; console.log(`  FAIL  ${name}${detail === "" ? "" : `  (${detail})`}`); } }

/** pieces: [{ s, hz (number, (seconds in the piece) -> Hz, 0: none), db, p, open, jump (s) }] -> per piece the verdicts of its values, as 0 / 1 */
function run(pieces, rule, memory = createRoomMemory(rule), from = 0) {
  let t = from;
  return pieces.map(({ s, hz = 0, db = -60, p = 0.02, open = false, jump = 0 }) => {
    t += jump;
    return Array.from({ length: Math.round(s / 0.025) }, (_, j) => {
      t += 0.025; const at = (q) => (typeof hz === "function" ? hz(q) : hz) || null;
      return memory.push({ t, p: open === null ? null : p, open, levelDb: db, values: [{ t: t - 0.0125, hz: at(j * 0.025) }, { t, hz: at(j * 0.025 + 0.0125) }] }).map(Number);
    }).flat();
  });
}
const share = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const TONE = { hz: 235, db: -60 }, room = (s, more) => ({ ...TONE, s, ...more }), hang = (s, more) => ({ ...TONE, s, open: true, ...more }), voice = (s, more) => ({ s, hz: 180, db: -35, p: 0.95, open: true, ...more });

for (const [name, rule] of Object.entries(SETTINGS)) {
  console.log(`setting ${name}`);
  { const [, talk, after] = run([room(5), voice(2), hang(2)], rule); check("a voice is shown, the room's tone after it only for the voice's own end", share(talk) === 1 && share(after.slice(20)) === 0, share(after)); }
  { const [, , a, , b] = run([room(5), voice(2), hang(2), room(1), hang(0.25)], rule); check("nor before the next phrase, when the decision opens early", share(b) === 0 && a.length === 160); }
  { const [, talk] = run([room(5), voice(2, { hz: 235 })], rule); check("a voice on the very pitch of the tone is shown", share(talk) === 1); }
  { const [, , on, off] = run([room(5), voice(0.5, { hz: 235, db: -50 }), { s: 20, hz: 235, db: -50, p: 0.02, open: true }, room(1)], rule); check("a note held or hummed on it 10 dB louder stays, though the detector no longer hears it", share(on) === 1 && share(off) === 0, share(on)); }
  { const [, , on] = run([room(5), voice(0.5, { hz: 235, db: -50 }), { s: 1, hz: (t) => 235 * 2 ** (Math.max(0, 0.4 - t) / 0.4 / 3), db: -50, p: 0.02, open: true }], rule); check("and so does a voice that glides onto it", share(on) === 1); }
  { const [, soft] = run([room(5), voice(1, { hz: 235, db: -58, p: 0.8 })], rule); check("a voice as quiet as the room is shown while the detector hears it", share(soft) === 1); }
  { const [, , end] = run([room(5), voice(1, { hz: 235 }), voice(0.2, { hz: 235, db: -58, p: 0.1 })], rule); check("and so is a voice's own end, which sinks into the room", share(end) === 1, end); }
  { const [, other] = run([room(5), voice(1, { hz: 270, db: -58, p: 0.3 })], rule); check("another quiet pitch is none of the room's", share(other) === 1); }
  { const [a, b, c] = run([room(5, { open: null }), room(1, { open: null }), hang(0.4)], rule); check("while the detector has no decision everything is shown and nothing learned", share(a) === 1 && share(b) === 1 && share(c) === 1); }
  { const [, , quiet, after] = run([room(5), voice(1), room(3, { open: null }), hang(1)], rule); check("after a pause of the detector the tone it knew is still hidden", share(quiet) === 1 && share(after) === 0); }
  { const [, , a] = run([room(20), voice(1), voice(3, { hz: 235, db: -61, jump: 0 })], rule); check("nothing is hidden while the detector hears a voice", share(a) === 1); }
  { const [, , off] = run([room(20), { s: 1, db: -80 }, { s: 3, hz: 235, db: -61, p: 0.1, open: true }], rule); check("the fan is switched off: a voice as loud as it was, on its pitch, is shown", share(off) === 1, share(off)); }
  { const [, on] = run([{ s: 20, db: -80 }, { s: 3, hz: 235, db: -60, p: 0.1, open: true }], rule); check("it is switched on: what is louder than the room was is shown", share(on) === 1); }
  { const [, , again] = run([room(20), voice(1), hang(1, { jump: 61 })], rule); check("after a minute away the tone is forgotten", share(again.slice(0, 20)) === 1); }
  { const m = createRoomMemory(rule); run([room(20)], rule, m, 100); const [a] = run([hang(0.4)], rule, m, 0); check("the clock set back: forgotten", share(a) === 1); m.reset(); }
  { const m = createRoomMemory(rule); run([room(5)], rule, m); m.reset(); const [a] = run([hang(0.4)], rule, m, 6); check("a new start: forgotten", share(a) === 1); }
  { const [a, , b] = run([hang(2, { hz: 200, db: -40 }), room(3, { db: -40, hz: 0 }), voice(1, { hz: 200 })], rule); check("a note that begins with the sound is not taken for the room", share(a) === 1 && share(b) === 1, share(a)); }
  { const [, , c, d] = run([voice(1, { hz: 200, db: -40 }), { s: 1.5, hz: 200, db: -40, open: true }, { s: 3, hz: 200, db: -40 }, { s: 0.4, hz: 200, db: -40, p: 0.1, open: true }], rule); check("nor while it is hidden: a line in which a voice was heard is no tone", share(c) === 0 && share(d) === 1, share(d)); }
  { const [, , c] = run([{ s: 3 }, voice(1, { hz: 200, db: -40 }), hang(2, { hz: 200, db: -58 })], rule); check("but what a voice sinks into is", share(c.slice(80)) === 0, share(c)); }
  { const [, , a, b] = run([{ s: 3 }, voice(2), hang(1, { hz: 100 }), hang(1, { hz: 100 })], rule); check("a tone that begins under a voice is learned while the decision is still open", share(a) > 0.5 && share(b) === 0, `${share(a)} ${share(b)}`); }
  const quiet = { s: 3, db: -75 }, note = (s, more) => ({ s, hz: 248, db: -25, p: 0.02, open: true, ...more });
  { const [, , a, , b] = run([quiet, note(14, { p: 0.95 }), note(1), { s: 0.1, db: -50, open: true }, note(3, { db: -28 })], rule); check("a still room, a note of 15 s, a moment's break: the note goes on", share(a) === 1 && share(b) === 1, share(b)); }
  { const [, , , a, , b] = run([quiet, voice(1), room(25, { db: -50 }), hang(1, { db: -50 }), room(35, { db: -50 }), hang(1, { db: -50 })], rule); check("a fan that comes on for good, 25 dB over the still room: hidden, but only after the quiet is half a minute away", share(a) === 1 && share(b) === 0, `${share(a)} ${share(b)}`); }
  { const [, , a] = run([{ s: 1, db: -120 }, room(5), hang(1)], rule); check("a microphone that begins without a sound is no quiet room", share(a) === 0, share(a)); }
  { const [, , , a] = run([room(5), voice(1), { s: 0.5, db: -120, open: true }, hang(1)], rule); check("nor is a hole in the sound", share(a) === 0, share(a)); }
  for (const hz of [48, 520]) { const [, a, b] = run([{ s: 5, hz, db: -60 }, voice(2, { hz }), voice(1, { hz: hz * 1.1, db: -58, p: 0.35 })], rule); check(`${hz} Hz: a voice on the tone's pitch and a soft one beside it are shown`, share(a) === 1 && share(b) === 1); }
}
{ // it only takes away: whatever comes, a closed decision shows nothing, and no decision hides nothing
  let h = 1; const lot = () => (h = (h * 48271) % 2147483647) / 2147483647, m = createRoomMemory(); let shownClosed = 0, hiddenBlind = 0, t = 0;
  for (let k = 0; k < 40000; k++) {
    t += 0.025; const open = lot() < 0.05 ? null : lot() < 0.6, values = [0, 1].map((i) => ({ t: t - 0.0125 * (1 - i), hz: lot() < 0.7 ? 60 + 40 * Math.floor(4 * lot()) : null }));
    m.push({ t, p: open === null ? null : lot(), open, levelDb: -60 + 20 * lot(), values }).forEach((s, i) => { if (values[i].hz && s && open === false) shownClosed++; if (!s && open === null) hiddenBlind++; });
  }
  check("noise of every kind: a closed decision shows nothing, a missing one hides nothing", shownClosed === 0 && hiddenBlind === 0, `${shownClosed} ${hiddenBlind}`);
}
check("the settings are the plan's", JSON.stringify(RULE) === '{"room":10,"learn":4,"deaf":0.3,"deafFor":0.3,"quiet":0.5,"same":6,"known":0.5,"width":0.6,"memory":60,"above":5,"sure":0.4,"tail":0.2,"rise":6,"long":30}' && SETTINGS.A === RULE && JSON.stringify(SETTINGS.B) === JSON.stringify({ ...RULE, above: 4, sure: 0.3 }));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
