// start-mark-test.js — the voice the resonance row compares with and the words beside it (src/components/startMark.js): which voice a press takes, when
// "brighter" / "darker" is said and taken back, and that a word never stands on the other side of the marker. Distances in percent; the constants are the module's.
//
//   node tests/audio/start-mark-test.js
import { NET_UNCLEAR_WORDS, resonanceHeader } from "../../src/components/cueStripModel.js";
import { createStartMark, createStartWords, NET_START, NET_WORDS, voiceStretch } from "../../src/components/startMark.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";
const { check, done } = makeChecker(), near = (a, b, e = 1e-9) => Math.abs(a - b) < e, STEP = 40;
const REF = { menMedian: -0.08, womenMedian: 0.12 }, PER = 20; // one step of the scale = 20 %
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A mark that hears values given in percent, one every 40 ms. */
function listener() {
  const m = createStartMark(); let now = 0;
  const hear = (percent, seconds, wobble = 0) => { for (let i = 0; i < Math.round((1000 * seconds) / STEP); i++) m.hear((percent + (i % 2 ? wobble : -wobble)) / PER, REF, (now += STEP)); };
  return { m, hear, press: (percent) => m.set(percent / PER, "net", now), start: () => m.value("net") * PER, now: () => now, wait: (s) => { now += 1000 * s; } };
}
const { sayPercent, sayMs, farPercent, farMs, backPercent, backMs } = NET_WORDS;

console.log("\nthe start");
{
  const l = listener(); check("nothing heard: no start can be set", !l.m.ready(0) && l.m.value("net") === null && l.m.said() === 0);
  l.hear(3, 8, 1); check("one voice: the middle of its last seconds, not one moment", l.m.ready(l.now()) && (l.press(4), near(l.start(), 3, 0.05)), l.start());
  l.wait(NET_START.windowMs / 1000 - 0.1); check("in the pause after it the button still works, and takes the voice before the pause", l.m.ready(l.now()) && (l.press(99), near(l.start(), 3, 0.3)), l.start());
  l.wait(0.2); check("...for five seconds", !l.m.ready(l.now()));
}
for (const change of [12, -12]) {
  const l = listener(); l.hear(0, 20, 1); l.hear(change, 2.5, 1); l.press(change); check(`2.5 s after a change of voice (${change} %): the new voice, no mix of both`, near(l.start(), change, 0.3), l.start());
  l.hear(change, 6, 1); check("...and its words are quiet", l.m.said() === 0);
}
{
  const l = listener(); l.hear(0, 20, 1); l.hear(4, 0.2); l.hear(8, 0.2); l.press(8); const at = l.start(); // on the way to the new voice
  l.hear(12, 1); check("pressed on the way to another voice: the start goes along until that voice has stood for a while, and nothing is said meanwhile", l.start() > at && l.m.said() === 0, `${at.toFixed(1)} -> ${l.start().toFixed(1)}`);
  l.hear(12, 3); const there = l.start(); check("...then it stands", near(there, 12, 1), there); l.hear(0, 4); check("...and the words count from it", near(l.start(), there) && l.m.said() === -1, `${l.start()} ${l.m.said()}`);
}
{
  const l = listener(); l.hear(0, 10); l.hear(-30, 0.5); l.press(-30); let still = null; for (let i = 0; i < 200; i++) { l.hear(rnd() * 60 - 30, STEP / 1000); if (i * STEP > NET_START.windowMs) { still ??= l.start(); if (l.start() !== still) still = NaN; } }
  check("a voice that never stands: five seconds after the press the start is fixed all the same", Number.isFinite(still));
  check("a stretch ends where the voice was another one, not at one stray moment", (() => { const v = Array.from({ length: 50 }, (_, i) => ({ d: i < 20 ? 10 : i === 35 ? 12 : 0, now: i * STEP })), s = voiceStretch(v); return near(s.mean, 0) && s.ms === 29 * STEP; })());
}
{
  const l = listener(); l.hear(5, 6); l.press(5); l.m.set(1.2); check("the earlier reading's start is its own: the value at the press", l.m.value() === 1.2 && near(l.start(), 5));
  l.m.hear(9, REF, 40); check("another clock (a new session): what was heard before does not count", l.m.ready(40) && (l.m.set(9, "net", 40), near(l.m.value("net"), 9)));
  l.m.reset(); check("Mic off: none", l.m.value("net") === null && l.m.value() === null && l.m.said() === 0 && !l.m.ready(40));
}

console.log("\nthe words");
/** [percent, seconds] in turn -> what is said after each */
const words = (...turns) => { const w = createStartWords(); let now = 0; return turns.map(([d, s]) => { let v = w.said(); for (let i = 0; i < Math.round((1000 * s) / STEP); i++) v = w.take(d, (now += STEP)); return v; }); }, s = (ms, more = 0) => (ms + more) / 1000;
check("a small distance is never said", words([sayPercent - 0.1, 60], [0.1 - sayPercent, 60]).join() === "0,0");
check("a change is said once it has stood for a while, either way", words([sayPercent + 0.1, s(sayMs, -80)], [sayPercent + 0.1, s(160)]).join() === "0,1" && words([-sayPercent - 0.1, s(sayMs, -80)], [-sayPercent - 0.1, s(160)]).join() === "0,-1");
check("a large one much sooner", farMs < sayMs / 2 && words([farPercent + 1, s(farMs, 80)]).join() === "1");
check("a moment does not change them", words([sayPercent + 1, 3], [0.1, s(backMs, -120)], [sayPercent + 1, 1]).join() === "1,1,1");
check("back near the start: taken back", words([sayPercent + 1, 3], [backPercent - 0.1, s(backMs, 120)]).join() === "1,0");
check("in between it stands", words([sayPercent + 1, 3], [backPercent + 0.1, 20]).join() === "1,1");
check("on the other side of the start: at once", words([sayPercent + 1, 3], [-0.1, s(STEP)]).join() === "1,0" && words([-20, 3], [sayPercent + 1, s(STEP)]).join() === "-1,0");
{ const w = createStartWords(); w.take(sayPercent + 1, 0); check("a pause makes no word true", w.take(sayPercent + 1, 60000) === 0); }
{
  let bad = 0, said = 0, n = 0;
  for (let run = 0; run < 60; run++) {
    const l = listener(); let d = 0, aim = 0; l.hear(0, 6, 1);
    l.press(0);
    for (let i = 0; i < 1500; i++) {
      if (rnd() < 0.01) aim = 40 * (rnd() - 0.5); if (rnd() < 0.01) l.wait(8 * rnd()); if (rnd() < 0.002) l.press(d);
      d += 0.1 * (aim - d) + 2 * (rnd() - 0.5); l.hear(d, STEP / 1000); n++;
      const u = d / PER, start = l.m.value("net"), text = resonanceHeader(rnd() < 0.5 ? "live" : "holding", { reader: "net", u }, start, 0, l.m.said());
      if (/brighter|darker/.test(text)) { said++; if ((u > start) !== /brighter/.test(text)) bad++; }
      if (l.m.said() && Math.sign(l.m.said()) !== Math.sign(u - start)) bad++;
    }
  }
  check("no moment with the word on one side of the start and the marker on the other", bad === 0 && said > n / 10, `${bad} of ${said} words, ${n} moments`);
  check("...not even when the words are older than the marker", resonanceHeader("live", { reader: "net", u: 0.4 }, 0.5, 0, 1) === "about where you started" && resonanceHeader("live", { reader: "net", u: 0.6 }, 0.5, 0, 1) === "brighter than your start" && NET_UNCLEAR_WORDS !== "");
}
done();
