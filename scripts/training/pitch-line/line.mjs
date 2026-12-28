// line.mjs — may the page say "higher", "lower" or "about as high as before" to somebody who was to leave the pitch alone, and when does it ask for the everyday sentence once more?
// (measurements/training-pitch-line-plan-2026-12-28.md, sections 1 and 2.) Counts with the page's own function (judge.js pitchFact, onceMore) over the takes of table.mjs.
//   node scripts/training/pitch-line/line.mjs --takes=<takes.json> choose            the limits, on the first half; then the scorer's own test
//   node scripts/training/pitch-line/line.mjs --takes=<takes.json> count [--half=count]     with the page's limits (or --moved= --spread= --movedOne= --alike= --twice=)
import { readFileSync } from "node:fs";
import { createJudge, LIMITS } from "../../../src/training/judge.js";

const args = process.argv.slice(2), arg = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("="))), T = JSON.parse(readFileSync(arg.takes, "utf8")), CHOOSE = args.includes("choose"), HALF = arg.half ?? (CHOOSE ? "choose" : "count"), SEXES = ["F", "M"];
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, pct = (v) => (100 * v).toFixed(1), can = (t) => t && t.m !== null && t.creak <= LIMITS.creak && t.voicedS >= LIMITS.leastS;
function dice(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; h = (h + 0x6d2b79f5) | 0; return ((h ^ (h >>> 14)) >>> 0) / 4294967296; }; }

// ---- second sayings: the same words in another way, without what that way does to this person's other takes
const USUAL = { avid: "normal", ears: "regular" }, SAID = { avid: ["soft", "normal", "loud"], ears: ["regular", "loud", "lowpitch"] };
const people = [];
for (const set of ["avid", "ears"]) for (const person of new Set(T.filter((t) => t.set === set).map((t) => t.person))) {
  const mine = T.filter((t) => t.person === person), { sex, half } = mine[0], p = { set, person, sex, half, rooms: [] };
  for (const room of [0, 1]) {
    const at = new Map(mine.filter((t) => t.set === set && t.room === room).map((t) => [`${t.text} ${t.way}`, t])), texts = [...new Set(mine.filter((t) => t.set === set).map((t) => t.text))];
    const away = (way, text) => { // that way against the usual one, over the other takes; null: too few of them
      if (way === USUAL[set]) return { m: 0, db: 0 };
      const l = texts.filter((x) => x !== text).map((x) => [at.get(`${x} ${way}`), at.get(`${x} ${USUAL[set]}`)]).filter(([a, b]) => can(a) && can(b)); return l.length < 3 ? null : { m: mean(l.map(([a, b]) => a.m - b.m)), db: mean(l.map(([a, b]) => a.db - b.db)) };
    };
    const without = (t, o) => (t && o ? { ...t, m: t.m === null ? null : t.m - o.m, db: t.db - o.db } : null);
    p.rooms[room] = { texts, raw: (text, way) => at.get(`${text} ${way}`), said: new Map(texts.flatMap((x) => ["soft", "normal", "loud", "veryloud", "regular", "lowpitch"].map((w) => [`${x} ${w}`, without(at.get(`${x} ${w}`), away(w, x))]).filter(([, t]) => t))) };
    if (room === 0) p.mouth = Object.fromEntries([10, -10].map((q) => [q, new Map(mine.filter((t) => t.set === `${set}mouth` && t.pct === q).map((t) => [`${t.text} ${t.way}`, without(t, away(t.way, t.text))]).filter(([, t]) => t))]));
  }
  people.push(p);
}
const ORDERS = (n, k) => (k === 0 ? [[]] : ORDERS(n, k - 1).flatMap((o) => Array.from({ length: n }, (_, i) => i).filter((i) => !o.includes(i)).map((i) => [...o, i])));
/** [[a, b, try]] of a person: every take, every order of three ways. tries: another map for the try (the mouth) */
const deals = (p, room = 0, tries = null) => { const { texts, said } = p.rooms[room]; return texts.flatMap((x) => ORDERS(3, 3).map((o) => o.map((i) => SAID[p.set][i])).map(([a, b, t]) => [said.get(`${x} ${a}`), said.get(`${x} ${b}`), (tries ?? said).get(`${x} ${t}`)]).filter((d) => d.every(Boolean))); };
const up = (t, st) => ({ ...t, m: t.m === null ? null : t.m + st });

// ---- the page's own functions, over numbers: a take with one value of pitch, its middle
const known = new Map(), takeOf = (t) => { if (!known.has(t)) known.set(t, { pts: t.m === null ? [] : [{ t: 1, hz: 2 ** (t.m / 12) }], voicedS: t.voicedS, creak: t.creak, levelDb: t.db }); return known.get(t); };
const says = (J, usual, t) => J.pitchFact(usual.map(takeOf), takeOf(t)).key;

/** shares over people, women and men: list(p) -> [true or false]; null: this person has none */
function share(list, who = people.filter((p) => p.half === HALF)) { const o = { F: [], M: [] }; for (const p of who) { const l = list(p); if (l.length) o[p.sex].push(mean(l.map(Number))); } return o; }
function wide(l) { if (!l.length) return "   -"; const rnd = dice("again"), m = []; for (let i = 0; i < 2000; i++) { let a = 0; for (let k = 0; k < l.length; k++) a += l[Math.floor(rnd() * l.length)]; m.push(a / l.length); } m.sort((a, b) => a - b); return `${pct(mean(l)).padStart(5)} [${pct(m[100])}, ${pct(m[1899])}]`; }
let missed = 0;
function row(name, o, limit = null, least = false) { const bad = limit !== null && SEXES.some((s) => o[s].length && (least ? mean(o[s]) < limit : mean(o[s]) > limit)); missed += bad; console.log(`${limit === null ? "    " : bad ? "MISS" : "  ok"} ${name.padEnd(74)} ${SEXES.map((s) => `${wide(o[s])} n ${o[s].length}`).join("  /  ")}${limit === null ? "" : `   (${least ? "at least" : "at most"} ${100 * limit})`}`); return bad; }

/** all limits of section 1 with a judge; fact(usual, try) -> key; tell: false: only count the misses */
function limits(fact, { change = (t) => t, turn = 1, who, show = true, side = null } = {}) {
  const said = (l) => l.map(([a, b, t]) => fact([a, b], t)).filter((k) => k !== "louder" && k !== "unread"), wrong = (k) => (side ? k === side : k === "higher" || k === "lower"), log = console.log, before = missed; if (!show) console.log = () => {};
  const NAMES = ["still", "desk"]; for (const room of [0, 1]) row(`L1 unchanged, told ${side ?? "higher or lower"}, ${NAMES[room]}`, share((p) => said(deals(p, room).map(([a, b, t]) => [a, b, change(t)])).map(wrong), who), 0.05);
  for (const q of [10, -10]) row(`L2 only the mouth, ${q} %, the same`, share((p) => said(deals(p, 0, p.mouth[q]).map(([a, b, t]) => [a, b, change(t)])).map(wrong), who), 0.05);
  for (const k of [2, -2, 3, -3, 4, -4]) row(`L3 moved by ${k}, told the other side (the worse room)`, [0, 1].map((room) => share((p) => said(deals(p, room).map(([a, b, t]) => [a, b, up(change(t), turn * k)])).map((v) => v === (k > 0 ? "lower" : "higher")), who)).toSorted((a, b) => mean([...b.F, ...b.M]) - mean([...a.F, ...a.M]))[0], 0.01);
  for (const k of [3, -3]) if (!side || side === (k > 0 ? "higher" : "lower")) for (const room of [0, 1]) row(`L4 moved by ${k}, told so, ${NAMES[room]}`, share((p) => said(deals(p, room).map(([a, b, t]) => [a, b, up(change(t), turn * k)])).map((v) => v === (k > 0 ? "higher" : "lower")), who), 0.9, true);
  for (const [k, most] of [[2, 0.05], [-2, 0.05], [3, 0.01], [-3, 0.01]]) row(`L5 moved by ${k}, told "about as high" (the worse room)`, [0, 1].map((room) => share((p) => said(deals(p, room).map(([a, b, t]) => [a, b, up(change(t), turn * k)])).map((v) => v === "same"), who)).toSorted((a, b) => mean([...b.F, ...b.M]) - mean([...a.F, ...a.M]))[0], most);
  console.log = log; return missed - before;
}

// ---------------------------------------------------------------- choosing
const steps = (from, to, by) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => Math.round(1000 * (from + i * by)) / 1000);
if (CHOOSE) {
  const mine = people.filter((p) => p.half === "choose"), cells = {};
  console.log(`choosing on ${["avid", "ears"].map((s) => `${s} ${SEXES.map((x) => mine.filter((p) => p.set === s && p.sex === x).length).join(" / ")}`).join(", ")} people (women / men)`);
  /** per person: [try less the middle of both, how far apart these are, try less the first] of the deals in which everything is readable and nobody louder */
  const D = (p, room, tries) => deals(p, room, tries).filter((d) => d.every(can) && d[2].db - (d[0].db + d[1].db) / 2 < LIMITS.loudDb).map(([a, b, t]) => [t.m - (a.m + b.m) / 2, Math.abs(a.m - b.m), t.m - a.m]);
  cells.still = mine.map((p) => D(p, 0)); cells.desk = mine.map((p) => D(p, 1)); cells["mouth 10"] = mine.map((p) => D(p, 0, p.mouth[10])); cells["mouth -10"] = mine.map((p) => D(p, 0, p.mouth[-10]));
  const over = (cell, sex, is) => { const l = cell.map((d, i) => (mine[i].sex === sex && d.length ? mean(d.map((v) => Number(is(v)))) : null)).filter((v) => v !== null); return mean(l); }, worst = (names, is) => Math.max(...names.flatMap((c) => SEXES.map((s) => over(cells[c], s, is)))), least = (names, is) => Math.min(...names.flatMap((c) => SEXES.map((s) => over(cells[c], s, is))));
  for (const [set, pick] of [["avid", (p) => p.set === "avid"], ["ears", (p) => p.set === "ears"]]) for (const c of Object.keys(cells)) console.log(`${set} ${c}: scatter of a second saying (half the variance of the difference of two), ${SEXES.map((s) => Math.sqrt(mean(cells[c].flatMap((d, i) => (pick(mine[i]) && mine[i].sex === s && d.length ? [mean(d.map((v) => v[2] ** 2)) / 2] : [])))).toFixed(2)).join(" / ")} semitones`);
  const all = Object.keys(cells), rooms = ["still", "desk"];
  for (const side of [0, 1, -1]) { // both sides; one side only
    const wrong = (T1, c) => ([d, a]) => (side ? d * side : Math.abs(d)) >= T1 + c * a;
    for (const c of [0, 0.25, 0.5]) {
      const T1 = steps(1, 4, 0.1).find((x) => worst(all, wrong(x, c)) <= 0.04) ?? null, found = (x, k) => (side ? [side * k] : [k, -k]).map((m) => least(rooms, ([d, a]) => (d + m) * Math.sign(m) >= x + c * a));
      console.log(`${side ? (side > 0 ? "higher only" : "lower only") : "both sides"}, c ${c}: T ${T1}${T1 ? `; wrong ${pct(worst(all, wrong(T1, c)))} %; found, the worst cell, at 2 ${found(T1, 2).map(pct)}, 3 ${found(T1, 3).map(pct)}, 3.5 ${found(T1, 3.5).map(pct)}, 4 ${found(T1, 4).map(pct)}, 4.5 ${found(T1, 4.5).map(pct)}, 5 ${found(T1, 5).map(pct)} %` : ""}`);
    }
    const one = (x) => ([, , d]) => (side ? d * side : Math.abs(d)) >= x, x = steps(1, 5, 0.1).find((v) => worst(all, one(v)) <= 0.04); console.log(`   against one sentence: T1 ${x}; found at 3 ${(side ? [side * 3] : [3, -3]).map((m) => pct(least(rooms, ([, , d]) => (d + m) * Math.sign(m) >= x)))} %`);
  }
  for (const S of steps(0.3, 2, 0.1)) { const f = (k) => Math.max(...[k, -k].map((m) => worst(rooms, ([d]) => Math.abs(d + m) <= S))); console.log(`S ${S}: moved by 2 told "about as high" ${pct(f(2))} %, by 3 ${pct(f(3))} %; unchanged told so, the worst cell ${pct(least(rooms, ([d]) => Math.abs(d) <= S))} %`); }
  for (const X of steps(2, 6, 0.5)) { const asked = (is) => [Math.max(...rooms.flatMap((c) => SEXES.map((s) => over(cells[c], s, is))))]; const n = (k) => Math.min(...[k, -k].map((m) => least(rooms, ([, , d]) => Math.abs(d + m) >= X))); console.log(`X ${X}: asked for nothing, the worst cell ${pct(asked(([, , d]) => Math.abs(d) >= X)[0])} %; another voice noticed at 4 ${pct(n(4))}, 5 ${pct(n(5))}, 6 ${pct(n(6))}, 7 ${pct(n(7))}, 8 ${pct(n(8))} %`); }
}

const L = { ...LIMITS, ...Object.fromEntries(["moved", "spread", "movedOne", "alike", "twice"].filter((k) => k in arg).map((k) => [k, Number(arg[k])])) }, J = createJudge(L), page = (usual, t) => says(J, usual, t), side = arg.side ?? null;
if (args.includes("test")) { // is the scorer right? with the limits given
  const mine = people.filter((p) => p.half === "choose"), o = { show: true, who: mine, side };
  console.log("== tries moved by 2 without telling: L1 has to be missed"); limits(page, { ...o, change: (t) => up(t, 2) }); console.log("== moves with their sign turned: L3 and L4 have to be missed"); limits(page, { ...o, turn: -1 });
  const flat = mine.map((p) => { const same = (m) => new Map([...m].map(([k, t]) => [k, { ...t, m: 85, db: -34, creak: 0.1 }])); return { ...p, rooms: p.rooms.map((r) => ({ ...r, said: same(r.said) })), mouth: Object.fromEntries(Object.entries(p.mouth).map(([q, m]) => [q, same(m)])) }; });
  console.log("== people without scatter: everything has to hold"); limits(page, { ...o, who: flat }); process.exit(0);
}
if (args.includes("count")) {
  const mine = people.filter((p) => p.half === HALF), only = (set) => mine.filter((p) => p.set === set), S = (list, who = mine) => share(list, who);
  console.log(`== ${HALF}: ${["avid", "ears"].map((s) => `${s} ${SEXES.map((x) => only(s).filter((p) => p.sex === x).length).join(" / ")}`).join(", ")} people (women / men); limits ${JSON.stringify(Object.fromEntries(["moved", "spread", "movedOne", "alike", "twice"].map((k) => [k, L[k]])))}${side ? `, only "${side}"` : ""}\nwomen / men, mean over people [90 %]`);
  limits(page, { who: mine, side });
  console.log("-- without a limit"); const read = (l) => l.filter((k) => k !== "louder" && k !== "unread"), facts = (l) => read(l.map(([a, b, t]) => page([a, b], t)));
  for (const room of [0, 1]) for (const k of ["higher", "lower", "same", "unsure"]) row(`unchanged, ${["still", "desk"][room]}: ${k}`, S((p) => facts(deals(p, room)).map((v) => v === k)));
  for (const k of ["louder", "unread"]) row(`unchanged, still: ${k}, of all`, S((p) => deals(p).map(([a, b, t]) => page([a, b], t) === k)));
  for (const k of [2, 4, -2, -4]) row(`moved by ${k}, told so (the worse room)`, [0, 1].map((room) => S((p) => facts(deals(p, room).map(([a, b, t]) => [a, b, up(t, k)])).map((v) => v === (k > 0 ? "higher" : "lower")))).toSorted((a, b) => mean([...a.F, ...a.M]) - mean([...b.F, ...b.M]))[0]);
  for (const set of ["avid", "ears"]) { row(`${set} alone: unchanged, told higher or lower, still`, S((p) => facts(deals(p)).map((v) => v === "higher" || v === "lower"), only(set))); for (const k of [3, -3]) row(`${set} alone: moved by ${k}, told so, still`, S((p) => facts(deals(p).map(([a, b, t]) => [a, b, up(t, k)])).map((v) => v === (k > 0 ? "higher" : "lower")), only(set))); }
  row("only one everyday sentence can be read: unchanged, told higher or lower", S((p) => read(deals(p).map(([a, , t]) => page([a], t))).map((v) => v === "higher" || v === "lower"))); for (const k of [3, -3]) row(`... moved by ${k}, told so`, S((p) => read(deals(p).map(([a, , t]) => page([a], up(t, k)))).map((v) => v === (k > 0 ? "higher" : "lower"))));
  // the rule of the first visit's last screen: against the sentence that stands there, from a semitone and a half on, rounded to halves
  const today = (l) => l.filter((d) => d.every(can)).map(([, b, t]) => Math.round(2 * (t.m - b.m)) / 2); for (const room of [0, 1]) { row(`the rule of the first visit, ${["still", "desk"][room]}: unchanged, told higher`, S((p) => today(deals(p, room)).map((d) => d >= 1.5))); row(`... told lower`, S((p) => today(deals(p, room)).map((d) => d <= -1.5))); }
  row("... only the mouth, 10 % brighter: told higher", S((p) => today(deals(p, 0, p.mouth[10])).map((d) => d >= 1.5))); row("... moved by 3, told so", S((p) => today(deals(p).map(([a, b, t]) => [a, b, up(t, 3)])).map((d) => d >= 1.5))); row("... moved by 2, told the other side", S((p) => today(deals(p).map(([a, b, t]) => [a, b, up(t, 2)])).map((d) => d <= -1.5)));
  // other words
  const other = (l, id) => { const rnd = dice(id), o = []; for (let i = 0; i < 200 && l.length > 2; i++) { const s = l.slice(); for (let k = 0; k < 3; k++) { const j = k + Math.floor(rnd() * (s.length - k)); [s[k], s[j]] = [s[j], s[k]]; } o.push(s.slice(0, 3)); } return o; };
  const home = [...new Set(T.filter((t) => t.set === "ends").map((t) => t.person))].map((person) => { const l = T.filter((t) => t.person === person); return { person, sex: l[0].sex, l }; });
  for (const [name, who, get] of [["other words, one after the other (ears)", only("ears"), (p) => p.rooms[0].texts.map((x) => p.rooms[0].raw(x, "regular")).filter(Boolean)], ["other words, home readers", home, (p) => p.l]]) { for (const k of ["higher", "lower", "same"]) row(`${name}: ${k}`, S((p) => facts(other(get(p), p.person)).map((v) => v === k), who)); row(`... moved by 3, told so`, S((p) => facts(other(get(p), p.person).map(([a, b, t]) => [a, b, up(t, 3)])).map((v) => v === "higher"), who)); }
  // loud speech as it was said
  for (const k of ["louder", "higher", "unsure"]) row(`the try said loudly: ${k}, of all`, S((p) => { const { texts, said, raw } = p.rooms[0], w = USUAL[p.set], o = p.set === "avid" ? "soft" : "lowpitch"; return texts.map((x) => [said.get(`${x} ${o}`), said.get(`${x} ${w}`), raw(x, "loud")]).filter((d) => d.every(Boolean)).map(([a, b, t]) => page([a, b], t) === k); }));
  // people who went high or low themselves; Praat says how far
  for (const way of ["highpitch", "lowpitch"]) {
    const l = only("ears").flatMap((p) => { const { texts, raw, said } = p.rooms[0]; return texts.flatMap((x) => { const b = raw(x, "regular"), t = raw(x, way), a = said.get(`${x} loud`); return a && b && t && b.praat !== null && t.praat !== null ? [{ p, by: t.praat - b.praat, key: page([a, b], t) }] : []; }); }), s = way === "highpitch" ? 1 : -1, told = l.filter((v) => v.key === "higher" || v.key === "lower");
    console.log(`     real people, ${way}: ${l.length} takes, by Praat ${SEXES.map((x) => { const m = l.filter((v) => v.p.sex === x).map((v) => v.by).sort((a, b) => a - b); return `${m[m.length >> 1].toFixed(1)} (${m[Math.floor(0.05 * m.length)].toFixed(1)} .. ${m[Math.floor(0.95 * m.length)].toFixed(1)})`; }).join(" / ")}; answers ${JSON.stringify(Object.fromEntries(["higher", "lower", "same", "unsure", "louder", "unread"].map((k) => [k, l.filter((v) => v.key === k).length])))}`);
    const by = (is, of) => SEXES.map((x) => { const m = l.filter((v) => v.p.sex === x && of(v)); return `${m.length ? pct(m.filter(is).length / m.length) : "-"} (${m.length})`; }).join(" / ");
    console.log(`        told a side Praat has the opposite of, or under .3: ${by((v) => (v.key === "higher" ? v.by : -v.by) < 0.3, (v) => told.includes(v))} %; moved by 3 or more by Praat and read: told so ${by((v) => v.key === (s > 0 ? "higher" : "lower"), (v) => v.by * s >= 3 && v.key !== "louder" && v.key !== "unread")} %; "about as high" though 2 or more: ${by((v) => Math.abs(v.by) >= 2, (v) => v.key === "same")} %`);
  }
  // three teachers: another mouth at the same pitch, as they meant it
  const teachers = T.filter((t) => t.set === "teachers"), pairs = teachers.filter((t) => t.res !== "low").flatMap((t) => { const at = (w) => teachers.find((v) => v.person === t.person && v.res === "low" && v.way === w), [pitch, weight] = t.way.split("-"), b = at(t.way), a = ["med", "low", "high"].filter((w) => w !== weight).map((w) => at(`${pitch}-${w}`)).find((v) => v && can(v)); return a && b && b.praat !== null && t.praat !== null ? [{ t, by: t.praat - b.praat, both: page([a, b], t), one: page([b], t) }] : []; });
  for (const how of ["both", "one"]) { const told = pairs.filter((v) => ["higher", "lower"].includes(v[how])); console.log(`     teachers, ${pairs.length} brighter mouths at the same pitch, against ${how}: ${JSON.stringify(Object.fromEntries(["higher", "lower", "same", "unsure", "louder", "unread"].map((k) => [k, pairs.filter((v) => v[how] === k).length])))}; of the ${told.length} told a side Praat has the opposite or under .3 for ${told.filter((v) => (v[how] === "higher" ? v.by : -v.by) < 0.3).length}`); }
  console.log(`        by Praat they moved ${["med", "high"].map((r) => { const l = pairs.filter((v) => v.t.res === r).map((v) => v.by).sort((a, b) => a - b); return `${r} ${l[l.length >> 1].toFixed(1)} (${l[0].toFixed(1)} .. ${l.at(-1).toFixed(1)})`; }).join(", ")} semitones`);

  // ---- once more
  console.log(`== once more, from ${L.twice} semitones on`); const ask = (l) => J.onceMore(l.map(takeOf)), firstTwo = (p, room) => { const { texts, said } = p.rooms[room]; return texts.flatMap((x) => ORDERS(3, 2).map((o) => o.map((i) => said.get(`${x} ${SAID[p.set][i]}`))).filter((d) => d.every((t) => t && can(t)))); };
  for (const room of [0, 1]) row(`O1 asked for nothing, ${["still", "desk"][room]}`, S((p) => firstTwo(p, room).map(ask)), 0.05);
  for (const k of [5, -5]) row(`O2 one of the two ${k} semitones off: asked (the worse room)`, [0, 1].map((room) => S((p) => firstTwo(p, room).map(([a, b]) => ask([a, up(b, k)])))).toSorted((a, b) => mean([...a.F, ...a.M]) - mean([...b.F, ...b.M]))[0], 0.9, true);
  for (const k of [4, 6, 7, 8]) row(`... ${k} off (the worse of up and down)`, [k, -k].map((m) => S((p) => firstTwo(p, 0).map(([a, b]) => ask([a, up(b, m)])))).toSorted((a, b) => mean([...a.F, ...a.M]) - mean([...b.F, ...b.M]))[0]);
  row("other words, home readers: asked", S((p) => p.l.flatMap((a, i) => p.l.flatMap((b, j) => (i !== j && can(a) && can(b) ? [ask([a, b])] : []))), home));
  // the third sentence: four sayings of the same words, avid
  const four = (p) => { const { texts, said } = p.rooms[0]; return texts.flatMap((x) => ORDERS(4, 4).map((o) => o.map((i) => said.get(`${x} ${["soft", "normal", "loud", "veryloud"][i]}`))).filter((d) => d.every((t) => t && can(t)))); }, wrong = (k) => k === "higher" || k === "lower";
  const cases = { "nothing was wrong": (d) => [d], "the first 5 off": ([a, b, c, t]) => [[up(a, 5), b, c, t], [up(a, -5), b, c, t]], "the second 5 off": ([a, b, c, t]) => [[a, up(b, 5), c, t], [a, up(b, -5), c, t]] };
  for (const [name, make] of Object.entries(cases)) for (const [what, is, by] of [["unchanged, told higher or lower", wrong, 0], ["moved by 3, told so", (k) => k === "higher", 3]]) for (const [how, use] of [["the first two", ([a, b]) => [a, b]], ["with the third", ([a, b, c]) => [a, b, c]]]) // (everyday() takes the nearest two)
    row(`${name}, asked: ${what}, ${how}`, S((p) => read(four(p).flatMap(make).filter(([a, b]) => ask([a, b])).map((d) => page(use(d), up(d[3], by)))).map(is), only("avid")));
  console.log(missed ? `${missed} missed` : "all limits hold");
}
process.exit(0);
