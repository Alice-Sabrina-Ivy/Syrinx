// held-line-test.js — which long held notes stand though the voice detector no longer hears them (audio/heldLine.js; measurements/held-notes-prereg-2026-12-25.md, held-notes-2-prereg-2026-12-25.md).
//
//   node tests/audio/held-line-test.js
import { createHeldLine, HELD_LINE } from "../../src/audio/heldLine.js";
import { createRoomMemory } from "../../src/audio/roomMemory.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";

const { check, done } = makeChecker();
const live = (hz, cents = 3) => (n) => hz * 2 ** ((n % 2 ? cents : 0) / 1200), slide = (n) => 150 * 2 ** (Math.sin(n / 6) / 4);
/** parts: [seconds, { hz: a number, a function of the value's index, or null; heard; p: the detector's score; db; over }], two values a message -> per part: per value, does it stand? */
function play(parts, rule, { from = 0, line = createHeldLine(rule) } = {}) {
  let n = from;
  return parts.map(([s, { hz = null, heard = false, p = heard ? 0.7 : 0, db = -30, over = 40 }]) => Array.from({ length: Math.round(s * 40) }, () => line.push({ heard, p, db, over,
    values: [++n, ++n].map((i) => ({ t: 0.0125 * i, hz: typeof hz === "function" ? hz(i) : hz })) })).flat());
}
const talk = [2, { hz: slide, heard: true }], pause = (s = 1) => [s, { db: -70, over: 0 }], hum = (s, more) => [s, { hz: live(150), ...more }], heard = (s, more) => hum(s, { heard: true, ...more });
const count = (values) => values.filter(Boolean).length, all = (values) => values.length > 0 && values.every(Boolean);

{
  const [, , first, deaf] = play([talk, pause(), heard(0.6), hum(25)]);
  check("a hum the detector hears for 0.6 s and no longer: it stands from half a second on", !first.slice(0, 39).some(Boolean) && all(first.slice(41)) && all(deaf.slice(0, 1500)));
  check("...for 20 s and no longer", all(deaf.slice(0, 1599)) && !deaf.slice(1601).some(Boolean), count(deaf));
  check("...heard once more, for 20 s from there", all(play([talk, pause(), heard(0.6), hum(15), heard(0.1), hum(15)])[5]));
}
const last = (parts, rule) => { const said = play(parts, rule).at(-1); return count(said) / said.length; };
check("nobody has talked yet, no mouth closes, the detector is never sure: nothing stands", last([pause(3), heard(0.6), hum(5)]) === 0 && last([heard(30), pause(), heard(0.6), hum(5)]) === 0);
check("...nor over ten minutes after the last talk", last([talk, pause(610), heard(0.6), hum(5)]) === 0 && last([talk, pause(590), heard(0.6), hum(5)]) === 1);
// far from the talk's own pitch, whose line it would go on from
const far = { hz: live(90) }, note = (more = {}) => [heard(0.6, { ...far, ...more }), hum(5, { ...far, ...more })];
check("a line that begins as a phrase ends is no note", last([talk, ...note()]) === 0 && last([talk, pause(0.6), ...note()]) === 0 && last([talk, pause(0.725), ...note()]) === 1);
check("one whose beginning the detector does not hear is none either", last([talk, pause(), hum(0.35, far), ...note()]) === 0 && last([talk, pause(), hum(0.25, far), ...note()]) === 1);
check("one near the talk's own pitch goes on from it: it stands at once", all(play([talk, pause(), hum(1)])[2].slice(40)));
check("a tone does not live: from value to value it moves by nothing", last([talk, pause(), [0.6, { hz: 150, heard: true }], [5, { hz: 150 }]]) === 0 && last([talk, pause(), [0.6, { hz: live(150, 0.7), heard: true }], [5, { hz: live(150, 0.7) }]]) === 0);
check("much softer than the talk, or near the room's level: no", last([talk, pause(), ...note({ db: -37 })]) === 0 && last([talk, pause(), ...note({ db: -35 })]) === 1 && last([talk, pause(), ...note({ over: 13.9 })]) === 0);
{ // levels, and no to and fro
  const loss = (db, more = []) => play([talk, pause(), heard(0.6), hum(2), ...more, hum(2, { db })]).at(-1);
  // Slowly: 1 dB in .3 s is no takeover.
  const down = (to) => Array.from({ length: -30 - to }, (_, i) => hum(0.3, { db: -31 - i }));
  check("it ends where it has slowly fallen by more than 14 dB, not at 10", all(loss(-43, down(-43))) && count(loss(-46, down(-46)).slice(8)) === 0);
  const [back] = play([talk, pause(), heard(0.6), hum(2), ...down(-46), hum(1, { db: -46 }), hum(2, { db: -39 })]).slice(-1);
  check("...and comes back half a second after it is within 10 dB again", !back.slice(0, 40).some(Boolean) && all(back.slice(50)), back.findIndex(Boolean));
  const swing = play([talk, pause(), heard(0.6), hum(1), ...Array.from({ length: 12 }, (_, i) => hum(0.4, { db: i % 2 ? -38 : -41, over: i % 2 ? 15 : 12 }))]).slice(4).flat();
  check("a level that swings around the limits does not make it come and go", swing.filter((v, i) => i && v !== swing[i - 1]).length <= 1);
}
{ // breaks
  const after = (gap, hz, more = {}) => last([talk, pause(), heard(0.6), hum(1), [gap, more], [2, { hz: live(hz) }]]);
  check("a gap of one message does not break it, nor one of half a second at the same pitch", last([talk, pause(), heard(0.6), hum(1), [0.025, {}], hum(0.5)]) === 1 && after(0.4, 150) > 0.7);
  check("...at another pitch, or after a longer gap, it is another line", after(0.4, 170) === 0 && after(0.6, 150) === 0);
  const breath = { db: -60, over: 5 };
  check("hums in a row with breaths: the next one stands without being heard, up to 5 semitones away and within 12 s", after(1, 190, breath) > 0.7 && after(1, 210, breath) === 0 && after(11, 150, breath) > 0.7 && after(12.5, 150, breath) === 0);
  check("a jump of over a semitone without a gap breaks it too", last([talk, pause(), heard(0.6), hum(1), [1, { hz: live(160) }]]) === 0);
}
check("without a decision of the detector it says nothing, and forgets nothing", (() => { const [, , , none, again] = play([talk, pause(), heard(0.6), hum(1, { heard: null }), hum(1)]); return count(none) === 0 && all(again); })());
{ const line = createHeldLine(); play([talk, pause(), heard(0.6), hum(1)], undefined, { line }); const [first, deaf] = play([heard(0.6), hum(1)], undefined, { line });
  check("an audio clock that is set back begins afresh", count(first) + count(deaf) === 0); }
{ // people who hum without having talked, and begin with an open mouth: the vowel is heard, the closed mouth is not
  const open = (s, more) => heard(s, { p: 0.98, ...more }), shut = (s, more) => hum(s, { db: -44, over: 26, ...more }), said = (parts) => play(parts).at(-1), share = (parts) => { const v = said(parts); return count(v) / v.length; };
  check("the mouth closes after half a second: the line goes on, 14 dB softer, to the hum's end", share([pause(), open(0.5), shut(0.3, { heard: true }), shut(6)]) === 1);
  check("...one the detector is not sure of, too", share([pause(), heard(0.5), shut(0.3, { heard: true }), shut(6)]) === 1);
  check("...11 dB over the room is enough then, 5 are not", share([pause(), open(0.5), shut(0.3, { heard: true, over: 11 }), shut(6, { over: 11 })]) === 1 && share([pause(), open(0.5), shut(0.3, { heard: true, over: 5 }), shut(6, { over: 5 })]) === 0);
  check("in a row with breaths", share([pause(), open(0.5), shut(6), pause(2), open(0.5), shut(6)]) === 1);
  check("a voice the detector was sure of for half a second and that stays as loud", share([pause(), open(0.6), hum(5)]) === 1 && share([pause(), open(0.4), hum(5)]) === 0);
  check("...once somebody has talked it takes .8 s, if it does not begin as a note does", share([talk, open(0.6, far), hum(5, far)]) === 0 && share([talk, open(0.9, far), hum(5, far)]) === 1);
  const glide = (n) => 200 * 2 ** (-Math.max(0, Math.min(1, (n - 120) / 8)) / 8);
  check("a fall while the pitch moves as in speech is no closing mouth", share([pause(), heard(0.5), [0.1, { hz: glide, heard: true }], [3, { hz: (n) => live(200 * 2 ** (-1 / 8))(n), db: -44, over: 26 }]]) === 0);
}
{ // something else goes on in its place
  const over = (parts) => play([talk, pause(), heard(0.6), hum(3), ...parts]);
  check("5 dB less at once, for good, and not heard: it is something else, and the line ends within a second", count(over([hum(3, { db: -35 })]).at(-1).slice(80)) === 0);
  check("...heard all through that second it is still the voice", all(over([heard(1.5, { db: -35 }), hum(3, { db: -35 })]).at(-1)) && count(over([heard(0.6, { db: -35 }), hum(3, { db: -35 })]).at(-1).slice(8)) === 0);
  check("3 dB less it goes on", all(over([hum(3, { db: -33 })]).at(-1)));
  const next = (db, s = 9, more = {}) => { const v = play([talk, pause(), heard(0.6), hum(3), pause(), heard(0.6, { db, ...more }), hum(s, { db })]).at(-1); return count(v) / 80; };
  check("the next hum, 6 dB softer: it may be somebody else's and does not stand", next(-36) === 0);
  const unsure = next(-33), sure = next(-33, 9, { p: 0.95 }), asLoud = next(-30);
  check("...3 dB softer: for 6 s if the detector was never sure of it, else to its end, as one that is as loud", unsure > 5 && unsure < 6.5 && sure === 9 && asLoud === 9, `${unsure} ${sure} ${asLoud}`);
}
check("the setting the plan chose", HELD_LINE.need === 0.4 && HELD_LINE.soft === 6 && HELD_LINE.less === 5 && HELD_LINE.doubt === 2 && HELD_LINE.bitMost === 6 && Object.isFrozen(HELD_LINE));

{ // what it measures by
  const m = createRoomMemory(); let t = 0; const hear = (s, levelDb) => { for (let i = 0; i < s * 40; i++) m.push({ t: (t += 0.025), p: 0, open: false, levelDb, values: [] }); return m.sound(); };
  const before = m.sound(); hear(3, -70); const loud = hear(1, -30);
  check("the room memory says how loud it is, and how far over the room", before.over === -Infinity && Math.abs(loud.db + 30) < 0.01 && Math.abs(loud.over - 40) < 0.1, JSON.stringify(loud));
}
done();
