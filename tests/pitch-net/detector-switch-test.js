// detector-switch-test.js — the pitch line changes detector in a pause, or breaks (src/pitch-net/detectorSwitch.js), with two fake detectors.
//
//   node tests/pitch-net/detector-switch-test.js
import { createDetectorSwitch, PAUSE_S, WAIT_S } from "../../src/pitch-net/detectorSwitch.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";
const { check, done } = makeChecker();

// Two detectors on 25 ms messages: "old" one value at 100 Hz, "new" two at 200 Hz; each says where it hears a voice.
const lines = (t, a, b) => ({ old: [{ t: t - 0.09, hz: a ? 100 : null, conf: a ? 0.9 : 0.1, regular: null }], new: [0.06, 0.0475].map((d) => ({ t: t - d, hz: b ? 200 : null, conf: b ? 0.9 : 0.1, regular: true })) });
/** plan: { at (s): name to want }; a, b: t -> voice; dead: t -> the detector that says nothing at all. */
function play(seconds, { plan = {}, a = () => true, b = a, dead = () => null, clock = (t) => t } = {}) {
  const s = createDetectorSwitch("old"), out = [];
  for (let k = 0; k < seconds * 40; k++) {
    const t = k / 40, all = lines(clock(t), a(t), b(t)); if (plan[t]) s.want(plan[t]); delete all[dead(t)];
    out.push({ at: t, ...s.next(clock(t), all) });
  }
  return { out, changes: out.filter((x, i) => i && x.detector !== out[i - 1].detector) };
}
const words = (t) => t % 2 < 1.6; // 0.4 s of pause every 2 s

{
  const { out, changes } = play(4); check("nobody asks: nothing changes", changes.length === 0 && out.every((x) => x.detector === "old" && x.line.length === 1 && x.line[0].hz === 100));
}
{
  const { out, changes: [c, ...more] } = play(8, { plan: { 3: "new" }, a: words });
  check("asked for 0.6 s before a pause: it waits for 0.3 s of it", more.length === 0 && Math.abs(c.at - (3.6 + PAUSE_S - 0.025)) < 0.026 && !c.broken, c.at);
  check("...then all of the new one's values, none of the old one's", out.filter((x) => x.at >= c.at).every((x) => x.line.length === 2) && out.filter((x) => x.at < c.at).every((x) => x.line.length === 1));
}
{
  const { changes: [c] } = play(6, { plan: { 2: "new" }, a: () => true }); check("no pause for 1 s: it changes in the voice and says so", c.at === 2 + WAIT_S && c.broken, c.at);
  const short = play(6, { plan: { 2: "new" }, a: (t) => t % 0.5 > 0.2 }).changes[0]; check("pauses that are too short are none", short.at === 2 + WAIT_S && short.broken, short.at);
}
{
  const { changes } = play(6, { plan: { 2: "new" }, a: (t) => t < 1, b: () => true }); check("asked for during a pause: at once, though the new one hears a voice", changes[0].at === 2 && !changes[0].broken, changes[0].at);
  check("a wish taken back before the change", play(6, { plan: { 2: "new", 2.5: "old" } }).changes.length === 0);
  const again = play(9, { plan: { 2: "new", 2.5: "old", 4: "new" } }).changes; check("...and made again: the second counts from its own start", again.length === 1 && again[0].at === 4 + WAIT_S, again[0]?.at);
}
{
  const { out, changes } = play(8, { plan: { 3: "new", 5: "old" }, a: words }); check("there and back, both in pauses", changes.map((c) => c.detector).join() === "new,old" && changes.every((c) => !c.broken));
  const drawn = out.filter((x) => x.line.some((v) => v.hz !== null)); check("never two detectors less than 0.3 s apart on the line without a break", drawn.every((x, i) => !i || x.detector === drawn[i - 1].detector || x.at - drawn[i - 1].at >= PAUSE_S));
}
{
  const died = play(6, { plan: { 2: "old" }, dead: (t) => (t >= 3 ? "old" : null) }); check("the drawing one falls silent and nobody asks: an empty line", died.changes.length === 0 && died.out.at(-1).line.length === 0);
  const left = play(6, { plan: { 3.1: "new" }, dead: (t) => (t >= 3 ? "old" : null) }).changes[0]; check("...the other is asked for: at once, with a break", left.at === 3.1 && left.broken, left.at);
  const gone = play(6, { plan: { 3: "new" }, a: words, b: () => true, dead: (t) => (t >= 3 && t < 5 ? "old" : null) }).changes; check("...in the middle of a voice as well", gone.length === 1 && gone[0].at === 3, gone[0]?.at);
  const none = play(6, { plan: { 2: "new" }, a: () => false, dead: (t) => (t < 4 ? "new" : null) }).changes[0]; check("never to one that has nothing yet", none.at === 4, none.at);
}
{
  const { changes } = play(6, { plan: { 4: "new" }, a: () => true, clock: (t) => (t < 3 ? 100 + t : t) }); check("an audio clock that was set back", changes.length === 1 && changes[0].at === 4 + WAIT_S, changes[0]?.at);
}
done();
