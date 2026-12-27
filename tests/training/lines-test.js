// lines-test.js — how a take becomes a drawing (src/training/ui/lines.js), and what is left of a sentence that was too much (ui/firstWords.js).
//
//   node tests/training/lines-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { fake, fakeTake, fakeVersion } from "../../src/training/standIn.js";
import { firstWords, firstWordsEnd } from "../../src/training/ui/firstWords.js";
import { ends, gridOf, loudness, median, middleHz, middleLine, pieces, secondsOf, spread } from "../../src/training/ui/lines.js";
import { wrongTake, wrongVersion } from "./contract-lib.js";

const { check, done } = makeChecker(), HOP = 0.0125, near = (a, b, by) => Math.abs(a - b) <= by, row = (from, to, hz) => Array.from({ length: Math.round((to - from) / HOP) }, (_, i) => ({ t: from + i * HOP, hz: typeof hz === "function" ? hz(from + i * HOP) : hz }));

check("the middle: of three, of four (in semitones), of nothing", median([300, 100, 200]) === 200 && near(median([100, 100, 200, 400]), Math.SQRT2 * 100, 1e-9) && median([]) === null && middleHz([]) === null);
{
  const p = pieces([...row(0, 0.5, 120), ...row(0.8, 1.2, 130), { t: 1.5, hz: 130 }, ...row(1.9, 2.3, 130), ...row(2.3, 2.6, 260)]);
  check("a line ends at a hole and at an octave jump; one value alone is no line", p.length === 4 && p.every((x) => x.every((v, i) => !i || v.t - x[i - 1].t < 0.09)) && p.at(-1)[0].hz === 260 && p.at(-2).at(-1).hz === 130, p.map((x) => x.length).join());
  check("...nor a speck, where one is not wanted", pieces([...row(0, 0.5, 120), ...row(1, 1.04, 95), ...row(2, 2.5, 120)], { least: 5 }).length === 2);
  check("seconds below: from 0, five at most", [3.2, 9, 20, 27, 61].map((s) => secondsOf(s).join()).join(" ") === "0,1,2,3 0,2,4,6,8 0,5,10,15,20 0,10,20 0,20,40,60", [3.2, 9, 20, 27, 61].map((s) => secondsOf(s).join()).join(" "));
}
{
  const long = [...row(0.4, 9, (t) => 120 * 2 ** ((3 * Math.sin(5 * t)) / 12)), ...row(14, 20, 180)], line = middleLine(long);
  check("the middle of a long talk is calm, and goes along with a change", line.filter((p) => p.t > 2 && p.t < 7).every((p) => near(12 * Math.log2(p.hz / 120), 0, 1)) && near(line.at(-1).hz, 180, 1) && line.every((p, i) => !i || p.t > line[i - 1].t));
  check("...with nothing where nobody spoke, and nothing of nothing", !line.some((p) => p.t > 11.1 && p.t < 11.9) && middleLine([]).length === 0 && middleLine(row(0, 0.1, 120)).length === 0, line.filter((p) => p.t > 10 && p.t < 13).map((p) => p.t).join());
}
{
  const all = [[118], [110, 118, 140], [52, 60, 70], [380, 395, 399], [55, 390], [390, 390], []].map((l) => [l, ends(l)]);
  check("a chart: at least an octave, all of it inside 50 to 400, what is shown inside the chart", all.every(([l, { low, high }]) => low >= 50 - 1e-9 && high <= 400 + 1e-9 && high / low >= 1.99 && l.every((v) => v >= low * 0.999 && v <= high * 1.001)), all.map(([, e]) => `${e.low.toFixed(0)}-${e.high.toFixed(0)}`).join(" "));
  const y = (hz) => 300 - 100 * Math.log2(hz / 75), g = gridOf({ low: 75, high: 400 }, y, 20); check("round values beside it, none on another", g.length >= 3 && g.every((v, i) => !i || y(g[i - 1]) - y(v) >= 20), g.join());
}
{
  const e = ends(row(0, 20, 180).map((p) => p.hz), [118, 186]); check("...and every mark in it, however long the line beside it is", e.low < 118 && e.high > 186, `${e.low.toFixed(0)} ${e.high.toFixed(0)}`);
}
{
  const s = spread([50, 52, 51, 200], 20, 0, 210); check("names that would cover each other stand apart, in their order, near their places", s[0] < s[2] && s[2] < s[1] && s[2] - s[0] >= 20 && s[1] - s[2] >= 20 && s[3] === 200 && spread([205, 208], 20, 0, 210).every((v) => v <= 210) && spread([100], 20, 0, 200)[0] === 100, s.join());
}
{
  const t = fakeTake(), loud = loudness(t.audio); check("how loud a sound is: nothing before the voice, something in it, never over 1; the same sound measured once", loud(0.1) < 0.05 && Math.max(...t.pts.map((p) => loud(p.t))) > 0.7 && t.pts.every((p) => loud(p.t) <= 1) && loud(99) === 0 && loudness(t.audio) === loud);
}
{
  const t = fakeTake(), end = firstWordsEnd(t), cut = firstWords(t), v = fakeVersion(t, { st: 2, pct: 8 }), w = firstWords(v);
  check("the first words end in a breath in the middle of the sentence", end > t.from + 0.25 * (t.to - t.from) && end < t.from + 0.7 * (t.to - t.from) && !t.pts.some((p) => Math.abs(p.t - end) < 0.05), end);
  check("...a shorter take and a shorter version, whole in themselves", !wrongTake(cut) && !wrongVersion(w, cut, v.want) && cut.to < t.to && cut.audio.pcm.length < t.audio.pcm.length && w.to === cut.to && w.sound.pcm.length === cut.audio.pcm.length, `${wrongTake(cut)} ${wrongVersion(w, cut, v.want)}`);
  check("...that ends softly", Math.abs(cut.audio.pcm.at(-1)) < 1e-3); check("...the same one every time", firstWords(t) === cut);
  const flat = { ...t, pts: row(0.4, 2.8, 120), from: 0.4, to: 2.7875 }; check("a sentence in one breath stays whole", firstWordsEnd(flat) === null && firstWords(flat) === flat);
  fake.heard = false; const none = fakeTake({ ended: "limit" }); fake.heard = true; check("nothing heard: nothing to cut", firstWords(none) === none);
}
done();
