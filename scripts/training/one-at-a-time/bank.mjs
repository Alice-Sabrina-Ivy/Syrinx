// bank.mjs — the phrases of the bank, read by two Windows voices into files, through the page's real chain: which hold little voice, which have a rest inside that the
// rule could take for the end. Two machine voices compare the phrases with each other; they say nothing about people.
//   node scripts/training/one-at-a-time/bank.mjs --set=<streams.json: rows with parts [{ sid, text, a, b }]> --log=<dir> --bank=<json: [{ sid, id, kind, words, syl }]> --out=<folder>
import { existsSync, writeFileSync } from "node:fs";
import { createOneAtATime, LEAST_S, REST_S } from "../../../src/training/oneAtATime.js";
import { hopsOf, read } from "../first-visit/takes.mjs";

const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s).slice(0, 2))), HOP = 0.025, bank = new Map(read(arg.bank).map((c) => [c.sid, c])), by = new Map();
for (const r of read(arg.set)) {
  if (!existsSync(`${arg.log}/${r.id}.json`)) { console.log(`no log of ${r.id}`); continue; }
  const hops = hopsOf({ log: arg.log }, r.id);
  r.parts.forEach((p, i) => {
    const mine = hops.filter((h) => h.t > p.a - 0.4 && h.t < (r.parts[i + 1]?.a ?? p.b + 2.2) - 0.4), rule = createOneAtATime(), voiced = mine.filter((h) => h.voice && h.t <= p.b + 0.3); let rest = 0, restAt = 0, at = null, steps = 0;
    for (let k = 1; k < voiced.length; k++) if (voiced[k].t - voiced[k - 1].t > rest) { rest = voiced[k].t - voiced[k - 1].t; restAt = voiced[k - 1].t - p.a; }
    for (const h of mine) if (rule.hear(h)) { steps++; at ??= h.t; }
    const x = { voiceS: +(voiced.length * HOP).toFixed(3), pitchS: +(voiced.filter((h) => h.values.length).length * HOP).toFixed(3), rest: +rest.toFixed(3), restAt: +restAt.toFixed(2), steps, lag: at === null ? null : +(at - p.b).toFixed(2), early: at !== null && at < p.b }; (by.get(p.sid) ?? by.set(p.sid, {}).get(p.sid))[r.person] = x;
  });
}
const L = [...by].map(([sid, v]) => ({ ...bank.get(sid), ...v })), who = ["woman", "man"], q = (l, p) => l.toSorted((a, b) => a - b)[Math.floor(p * l.length)], both = L.filter((c) => c.woman && c.man), low = (c) => Math.min(c.woman.pitchS, c.man.pitchS), high = (c) => Math.max(c.woman.rest, c.man.rest);
console.log(`${both.length} phrases, both voices; the rule: ${REST_S} s of rest once there were ${LEAST_S} s with a pitch`);
for (const w of who) console.log(`${w}: voice ${[0.02, 0.1, 0.5, 0.9].map((p) => q(both.map((c) => c[w].voiceS), p).toFixed(2)).join(" / ")} s (2, 10, 50, 90 of 100); answered ${[0.05, 0.5, 0.95].map((p) => q(both.filter((c) => c[w].lag !== null).map((c) => c[w].lag), p).toFixed(2)).join(" / ")} s after the end; not at all ${both.filter((c) => c[w].lag === null).length}, inside ${both.filter((c) => c[w].early).length}, twice ${both.filter((c) => c[w].steps > 1).length}`);
for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) { const m = both.filter((c) => c.syl === n); if (m.length) console.log(`  ${n} syllables: ${m.length}, voice in the middle ${who.map((w) => q(m.map((c) => c[w].voiceS), 0.5).toFixed(2)).join(" / ")} s, with a pitch at least ${Math.min(...m.map(low)).toFixed(2)}`); }
const FEW = 40, little = both.toSorted((a, b) => low(a) - low(b)), rests = both.toSorted((a, b) => high(b) - high(a)), none = little.filter((c) => low(c) < LEAST_S || who.some((w) => c[w].lag === null)).length, inside = rests.filter((c) => who.some((w) => c[w].early || c[w].steps > 1)).length;
const line = (c, f) => `${c.sid}\t${c.id}\t${who.map((w) => f(c[w])).join("\t")}\t${c.syl}\t${c.words}`;
writeFileSync(`${arg.out}/little-voice.txt`, [`too little voice for an answer (under ${LEAST_S} s with a pitch): ${none} of ${both.length}. The ${FEW} with the least. place, id, seconds with a pitch of Zira and David, syllables, words`, ...little.slice(0, FEW).map((c) => line(c, (x) => x.pitchS.toFixed(2)))].join("\n") + "\n");
writeFileSync(`${arg.out}/rest-inside.txt`, [`over for the page before the end (a rest of ${REST_S} s as it hears it): ${inside} of ${both.length}. The ${FEW} with the longest rest inside. place, id, that rest of Zira and David (s), syllables, words`, ...rests.slice(0, FEW).map((c) => line(c, (x) => x.rest.toFixed(2)))].join("\n") + "\n");
writeFileSync(`${arg.out}/bank.json`, JSON.stringify(L)); console.log(`too little voice ${none}, over inside ${inside}; rests inside of .5 s or more ${both.filter((c) => high(c) >= 0.5).length}, of .7 ${both.filter((c) => high(c) >= 0.7).length}`);
