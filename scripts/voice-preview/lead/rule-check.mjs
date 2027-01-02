// rule-check.mjs — the rule that was counted and not taken: where a sentence could begin to play (lead.js): made-up sentences in made-up rooms, with what listen.js keeps before the first voice. How often a real beginning is cut is counted in
// measurements/voice-shaper-lead-2027-01-01.md.
//
// Run: node scripts/voice-preview/lead/rule-check.mjs
import { leadOf } from "./lead.js";

let failed = 0, passed = 0;
const check = (name, ok, detail = "") => { if (ok) passed++; else failed++; console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${detail !== "" ? ` (${detail})` : ""}`); };
const near = (a, b, d) => Math.abs(a - b) <= d, db = (v) => 10 ** (v / 20);
const chance = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 31 - 1; };

/** pieces: [{ kind: "room" | "voice" | "s" | "f" | "h", s, level (dB under the voice) }] in a room of hiss `room` dB under the voice -> a sentence as listen.js gives it, its pitch from the first "voice" on. */
function said(pieces, { room = 70, rate = 48000 } = {}) {
  const r = chance(5), n = Math.round(pieces.reduce((a, p) => a + p.s, 0) * rate), pcm = new Float32Array(n), pts = []; let at = 0, b = 0;
  for (const { kind, s, level = 0 } of pieces) {
    const to = at + Math.round(s * rate), g = 0.1 * db(-level); let was = 0, low = 0;
    for (let i = at; i < to; i++) { const t = i / rate, x = r(); low += 0.2 * (x - low); pcm[i] = kind === "voice" ? g * [1, 2, 3, 4, 5].reduce((a, h) => a + Math.sin(2 * Math.PI * 150 * h * t) / h, 0) : kind === "room" ? 0 : kind === "h" ? 4 * g * low : g * (x - was); was = x; } // an "s" or an "f": the high ones; an "h": the low ones, too
    if (kind === "voice") for (let t = at / rate + 0.0125; t < to / rate; t += 0.0125) pts.push({ t, hz: 150 });
    at = to;
  }
  for (let i = 0; i < n; i++) { b = 0.9 * b + r() * 0.5; pcm[i] += 0.1 * db(-room) * 1.5 * b; }
  return { pcm, rate, pts };
}
const voice = { kind: "voice", s: 2 }, quiet = (s) => ({ kind: "room", s });

console.log("a still room");
{
  const at = (pieces, more) => leadOf(said(pieces, more)); let l = at([quiet(0.5), voice]); check("nothing before the voice: a tenth of a second before it", near(l, 0.4, 0.021), l);
  for (const [kind, name, level] of [["s", "an s", 15], ["s", "a soft s", 30], ["f", "an f", 38], ["h", "an h", 32]]) { l = at([quiet(0.4), { kind, s: 0.15, level }, voice]); check(`it begins with ${name}: all of that is there, and little more`, l <= 0.4 && l >= 0.3, l); }
  l = at([quiet(0.4), { kind: "s", s: 0.12, level: 15 }, quiet(0.05), voice]); check("an s and then the stillness before a p or a t: that, too", l <= 0.4 && l >= 0.3, l);
  l = at([quiet(0.3), { kind: "h", s: 0.3, level: 30 }, voice]); check("a breath that goes over into the voice: all of it", l <= 0.3 && l >= 0.2, l);
  l = at([quiet(0.1), { kind: "h", s: 0.15, level: 30 }, quiet(0.25), voice]); check("a breath that had ended before: none of it", near(l, 0.4, 0.021), l);
  l = at([quiet(1.2), { kind: "s", s: 0.3, level: 20 }, voice]); check("much more before the voice (the voice detector heard it sooner than the pitch): none of that", l <= 1.2 && l >= 1.1, l);
  { const x = said([quiet(0.45), { kind: "h", s: 0.25, level: 20 }, quiet(0.15), voice]), d = leadOf({ ...x, from: 0.5 }); check("a first word without a pitch, which only the voice detector hears, and a rest behind it: that word is there, too", d <= 0.45 && d >= 0.35 && leadOf(x) > 0.5, d); }
}
console.log("a loud room");
{ for (const room of [30, 20, 10]) { const l = leadOf(said([quiet(0.35), { kind: "f", s: 0.15, level: 30 }, voice], { room })); check(`${room} dB under the voice, where an f is lost in it: three tenths before the pitch`, near(l, 0.21, 0.011), l); } }
console.log("somebody who began at once");
{
  check("a voice from the first sample: from the first sample", leadOf(said([voice])) === 0); check("an s from the first sample: all of it", leadOf(said([{ kind: "s", s: 0.2, level: 25 }, voice])) === 0); check("a little before it: all of that", leadOf(said([quiet(0.2), voice])) === 0);
  check("no pitch, or a pitch where there is no sound: from the beginning", leadOf({ pcm: new Float32Array(4800), rate: 48000, pts: [] }) === 0 && leadOf({ pcm: new Float32Array(100), rate: 16000, pts: [{ t: 0.9, hz: 150 }] }) === 0);
}
console.log("whatever the microphone's rate");
{ const all = [16000, 44100, 48000].map((rate) => [rate, leadOf(said([quiet(0.4), { kind: "s", s: 0.15, level: 20 }, voice], { rate }))]); check("the same place, and a whole number of samples", all.every(([rate, l]) => near(l, all[0][1], 0.011) && near(l * rate, Math.round(l * rate), 1e-6) && l > 0.3), all.map(([, l]) => l).join(" ")); }

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
