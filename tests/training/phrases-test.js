// phrases-test.js — the lines to read (src/training/phrases.js): their form, and how they are drawn.
//
//   node tests/training/phrases-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { drawLines, LINES } from "../../src/training/phrases.js";
import { SENTENCE } from "../../src/training/text.js";

const { check, done } = makeChecker(), bare = (s) => s.toLowerCase().replace(/[^\p{L}\d ]/gu, ""), twice = (l) => l.filter((x, i) => l.indexOf(x) !== i);
check("some hundred lines, none twice, none the sentence of the visit", LINES.length > 500 && !twice(LINES.map((l) => bare(l.words))).length && !LINES.some((l) => bare(l.words) === bare(SENTENCE)), `${LINES.length} ${twice(LINES.map((l) => bare(l.words)))}`);
const odd = LINES.filter((l) => !/^[A-Z][\p{L}’, \d-]+[.?!]$/u.test(l.words) || l.words.length > 62 || l.words.split(" ").length < 6 || l.words.split(" ").length > 14 || !/^[a-zA-Z]{0,2}$/.test(l.about) || !/^[eaohrwbs]*$/.test(l.good) || !(l.voiceS >= 1.8 && l.voiceS <= 3.5));
check("each is one sentence of 6 to 14 words, with what it is about, what it is good for and how much voice it needs", !odd.length, odd.map((l) => l.words).join(" | "));
{
  let k = 12345; const random = () => { k = (Math.imul(k, 48271) >>> 0) % 2147483647; return k / 2147483647; }, seen = [], alike = [];
  for (let n = 0; n < 60; n++) { const l = drawLines(5, { random }); seen.push(...l.map((x) => x.words)); if (new Set(l).size < 5 || twice(l.flatMap((x) => [...x.about])).length) alike.push(l.map((x) => x.words).join(" / ")); }
  check("five at a time, no two about the same thing", !alike.length, alike[0]); check("sixty times: no line comes back before the others were up", !twice(seen).length, twice(seen).join(" | "));
  const first = new Set(seen.filter((_, i) => i % 5 === 0)); check("...by chance", first.size === 60 && LINES.findIndex((l) => l.words === seen[0]) !== 0);
  for (const good of ["e", "o"]) { const l = Array.from({ length: 30 }, () => drawLines(5, { good, random })); check(`lines with enough "${good}" for more than one visit, and still five things when they begin again`, l.every((x) => new Set(x).size === 5 && x.every((y) => y.good.includes(good))) && LINES.filter((x) => x.good.includes(good)).length >= 100); }
}
done("phrases");
