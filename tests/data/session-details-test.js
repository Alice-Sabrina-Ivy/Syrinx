// session-details-test.js — small things about a kept session: how long it is, the time labels under its graphs, and the length of its sound.
//
//   node tests/data/session-details-test.js
import { timeStep } from "../../src/utils/timeStep.js";
import { findLength } from "../../src/utils/audioLength.js";
import { withLength } from "../../src/utils/webmLength.js";
import { framesEndMs } from "../../src/utils/sessionStats.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";
const { check, done } = makeChecker();

// the graphs are 294 px wide on a 360 px phone, 582 on a desktop
for (const px of [250, 294, 336, 582]) {
  const near = []; let last = 0, rises = true;
  for (let s = 1; s <= 5400; s++) { const step = timeStep(s, px), apart = (step / s) * px; if (apart < 40) near.push(s); if (step < last) rises = false; last = step; }
  check(`${px} px: never less than 40 px a label, up to an hour and a half`, near.length === 0 && rises, near.slice(0, 5));
}
const steps = (px) => [10, 30, 60, 120, 300, 600, 1800, 3600].map((s) => timeStep(s, px)).join();
check("desktop: 5 s in the shortest, 2 min in half an hour, 5 min in an hour", steps(582) === "5,5,5,15,30,60,300,300", steps(582));
check("phone: 15 s in a minute, 5 min in half an hour", steps(294) === "5,5,15,30,60,120,300,600", steps(294));
check("longer than the list goes", timeStep(1e6, 300) === 3600);

check("a session is as long as its frames, however late it ends", framesEndMs([{ timestampMs: 0 }, { timestampMs: 13600 }, { timestampMs: 13575 }]) === 13600 && framesEndMs([]) === 0);

const player = (duration) => { const a = { duration, currentTime: 0, went: [], on: new Set(), addEventListener: (_, f) => a.on.add(f), removeEventListener: (_, f) => a.on.delete(f), say(d) { a.duration = d; for (const f of [...a.on]) f(); } }; return a; };
{
  const a = player(Infinity); findLength(a); const far = a.currentTime; a.say(Infinity); const still = a.currentTime; a.say(30.02);
  check("a sound without a length: to its end and back to the start, once", far > 86400 && still === far && a.currentTime === 0 && a.on.size === 0, `${far} ${still} ${a.currentTime}`);
  const b = player(30); b.currentTime = 7; findLength(b); check("one that has a length is left alone", b.currentTime === 7 && b.on.size === 0);
}

// what a browser's recorder writes: all sizes open, no length, no table of places
const el = (id, data, open = false) => [...id, ...(open ? [1, 255, 255, 255, 255, 255, 255, 255] : [0x40 | (data.length >> 8), data.length & 255]), ...data];
const block = (t, n) => el([0xa3], [0x81, (t >> 8) & 255, t & 255, 0x80, ...Array(n).fill(t & 0x7f)]), cluster = (t, open, times) => el([0x1f, 0x43, 0xb6, 0x75], [...el([0xe7], [t >> 8, t & 255]), ...times.flatMap((x, i) => block(x, 20 + i))], open);
const HEAD = el([0x1a, 0x45, 0xdf, 0xa3], [1, 2, 3]), INFO = el([0x15, 0x49, 0xa9, 0x66], el([0x2a, 0xd7, 0xb1], [15, 66, 64])), TRACKS = el([0x16, 0x54, 0xae, 0x6b], [9, 9, 9, 9]);
const file = (open, ...more) => Uint8Array.from([...HEAD, ...el([0x18, 0x53, 0x80, 0x67], [...INFO, ...TRACKS, ...cluster(0, open, [0, 60, 120]), ...cluster(10000, open, [-5, 55, 115]), ...more], true)]);
const joined = (parts) => Uint8Array.from(parts.flatMap((p) => [...p])), find = (b, id, from = 0) => { for (let i = from; i < b.length; i++) if (id.every((x, j) => b[i + j] === x)) return i; return -1; };
for (const open of [true, false]) {
  const was = file(open), b = joined(withLength(was.buffer)), v = new DataView(b.buffer), from = find(b, [0x18, 0x53, 0x80, 0x67]) + 12, places = [];
  for (let at = find(b, [0xbb, 0x99]); at >= 0; at = find(b, [0xbb, 0x99], at + 1)) places.push([v.getUint32(at + 8), v.getUint32(at + 23), find(b, [0x1f, 0x43, 0xb6, 0x75], from + v.getUint32(at + 23)) - from]);
  check(`${open ? "open" : "closed"} clusters: the length is the last piece's end`, v.getFloat64(find(b, [0x44, 0x89, 0x88]) + 3) === 10175, v.getFloat64(find(b, [0x44, 0x89, 0x88]) + 3));
  check("... each place leads to its cluster", places.length === 2 && places[0][0] === 0 && places[1][0] === 10000 && places.every(([, at, there]) => at === there), JSON.stringify(places));
  const sound = (x) => [...x.subarray(find(x, [0x1f, 0x43, 0xb6, 0x75]))].join(); check("... the sound itself is as it was, and so is the track", sound(b) === sound(was) && find(b, TRACKS) > 0);
  check("... and it is not done twice", withLength(b.buffer) === null);
}
const cut = (n) => { const b = joined(withLength(file(true).slice(0, -n).buffer)); return new DataView(b.buffer).getFloat64(find(b, [0x44, 0x89, 0x88]) + 3); };
check("cut off in the middle of a piece: as far as it goes, a gap before the last one not counted twice", cut(5) === 10115 && cut(30) === 10095, `${cut(5)} ${cut(30)}`);
check("another kind of file, an empty one, one without sound: left alone", withLength(Uint8Array.from([0, 0, 0, 24, 102, 116, 121, 112]).buffer) === null && withLength(new ArrayBuffer(0)) === null && withLength(Uint8Array.from([...HEAD, ...el([0x18, 0x53, 0x80, 0x67], [...INFO, ...TRACKS], true)]).buffer) === null);
done();
