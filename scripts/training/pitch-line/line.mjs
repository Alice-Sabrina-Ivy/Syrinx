// line.mjs — may the page say "higher", "lower" or "about as high as before" to somebody who was to leave the pitch alone, and when does it ask for the everyday sentence once more?
// (measurements/training-pitch-line-plan-2026-12-28.md, sections 1 and 2.) Counts with the page's own functions (mouthVisit.js pitchFact, judge.js onceMore) over the takes of table.mjs.
//   node scripts/training/pitch-line/line.mjs --takes=<takes.json> choose            the limits, on the first half; test: is the scorer right?
//   node scripts/training/pitch-line/line.mjs --takes=<takes.json> test|count|after|scatter|made [--half=count]     with the page's limits (or --far= --alone= --twice=); --half=all: everybody
import { readFileSync } from "node:fs";
import { createJudge, LIMITS } from "../../../src/training/judge.js";
import { ALONE, createPitchFact } from "../../../src/training/mouthVisit.js";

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
const says = (fact, usual, t) => fact(usual.map(takeOf), takeOf(t)).key;

/** shares over people, women and men: list(p) -> [true or false]; null: this person has none */
function share(list, who = people.filter((p) => p.half === HALF)) { const o = { F: [], M: [] }; for (const p of who) { const l = list(p); if (l.length) o[p.sex].push(mean(l.map(Number))); } return o; }
function wide(l) { if (!l.length) return "   -"; const rnd = dice("again"), m = []; for (let i = 0; i < 2000; i++) { let a = 0; for (let k = 0; k < l.length; k++) a += l[Math.floor(rnd() * l.length)]; m.push(a / l.length); } m.sort((a, b) => a - b); return `${pct(mean(l)).padStart(5)} [${pct(m[100])}, ${pct(m[1899])}]`; }
let missed = 0;
function row(name, o, limit = null, least = false) { const bad = limit !== null && SEXES.some((s) => o[s].length && (least ? mean(o[s]) < limit : mean(o[s]) > limit)); missed += bad; console.log(`${limit === null ? "    " : bad ? "MISS" : "  ok"} ${name.padEnd(74)} ${SEXES.map((s) => `${wide(o[s])} n ${o[s].length}`).join("  /  ")}${limit === null ? "" : `   (${least ? "at least" : "at most"} ${100 * limit})`}`); return bad; }

/** the limits of section 1 with the page's judge. least: the change that has to be found. (The rule chosen on the first half, one side only from 1.9 and 2.1 semitones, missed: this file at commit c2549a04.) */
function limits(fact, { change = (t) => t, turn = 1, who, least = 5 }) {
  const said = (l) => l.map(([a, b, t]) => fact([a, b], t)).filter((k) => k !== "louder" && k !== "unread"), NAMES = ["still", "desk"], wrong = (k) => k === "higher" || k === "lower", side = (k) => (k > 0 ? "higher" : "lower");
  const moved = (p, room, k) => said(deals(p, room).map(([a, b, t]) => [a, b, up(change(t), turn * k)])), worse = (l, d = 1) => l.toSorted((a, b) => d * (mean([...b.F, ...b.M]) - mean([...a.F, ...a.M])))[0];
  for (const room of [0, 1]) row(`L1 unchanged, told higher or lower, ${NAMES[room]}`, share((p) => said(deals(p, room).map(([a, b, t]) => [a, b, change(t)])).map(wrong), who), 0.05);
  for (const q of [10, -10]) row(`L2 only the mouth, ${q} %, the same`, share((p) => said(deals(p, 0, p.mouth[q]).map(([a, b, t]) => [a, b, change(t)])).map(wrong), who), 0.05);
  for (const k of [2, 3, 4]) row(`L3 moved by ${k}, told the other side (the worst room and side)`, worse([0, 1].flatMap((room) => [k, -k].map((m) => share((p) => moved(p, room, m).map((v) => v === side(-m)), who)))), 0.01);
  for (const k of [least, 4, 3, 2]) for (const m of [k, -k]) row(`${k === least ? "L4" : "  "} moved by ${m}, told so (the worse room)`, worse([0, 1].map((room) => share((p) => moved(p, room, m).map((v) => v === side(m)), who)), -1), k === least ? 0.9 : null, true);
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
  console.log(`-> the smallest X in tenths with 4 % or less: ${steps(2, 6, 0.1).find((X) => Math.max(...rooms.flatMap((c) => SEXES.map((s) => over(cells[c], s, ([, , d]) => Math.abs(d) >= X)))) <= 0.04)}`);
  for (const X of [...steps(2, 4, 0.1), ...steps(4.5, 6, 0.5)]) { const asked = (is) => [Math.max(...rooms.flatMap((c) => SEXES.map((s) => over(cells[c], s, is))))]; const n = (k) => Math.min(...[k, -k].map((m) => least(rooms, ([, , d]) => Math.abs(d + m) >= X))); console.log(`X ${X}: asked for nothing, the worst cell ${pct(asked(([, , d]) => Math.abs(d) >= X)[0])} %; another voice noticed at 4 ${pct(n(4))}, 5 ${pct(n(5))}, 6 ${pct(n(6))}, 7 ${pct(n(7))}, 8 ${pct(n(8))} %`); }
}

const OWN = ["far", "alone", "twice"], L = { ...LIMITS, alone: ALONE, ...Object.fromEntries(OWN.filter((k) => k in arg).map((k) => [k, Number(arg[k])])) }, J = createJudge(L), fact = createPitchFact(L, L.alone), page = (usual, t) => says(fact, usual, t), SIDES = [["higher", 1], ["lower", -1]];
if (args.includes("made")) { // the voices of ear.mjs after table.mjs --sets=made: does a voice that was moved read as moved?
  const V = Map.groupBy(T, (t) => t.person); for (const way of new Set(T.map((t) => t.way))) { if (way === "0/0") continue; const st = Number(way.split("/")[0]), l = [...V.values()].flatMap((r) => { const a = r.find((t) => t.way === "0/0"), b = r.find((t) => t.way === way); return can(a) && can(b) ? [{ sex: a.sex, off: b.m - a.m - st }] : []; }), all = [...V.values()].filter((r) => r.some((t) => t.way === way)).length;
    console.log(`${way.padEnd(6)} read ${l.length} of ${all}; within .3 semitone of what was made ${SEXES.map((x) => { const m = l.filter((v) => v.sex === x); return `${pct(m.filter((v) => Math.abs(v.off) <= 0.3).length / m.length)} (n ${m.length})`; }).join(" / ")} %, within 1 ${SEXES.map((x) => { const m = l.filter((v) => v.sex === x); return pct(m.filter((v) => Math.abs(v.off) <= 1).length / m.length); }).join(" / ")} %, middle ${l.map((v) => v.off).sort((p, q) => p - q)[l.length >> 1].toFixed(2)}, farthest ${l.map((v) => v.off).sort((p, q) => Math.abs(q) - Math.abs(p))[0].toFixed(1)}`); }
  process.exit(0);
}
if (args.includes("test")) { // is the scorer right?
  const mine = people.filter((p) => p.half === "choose");
  const flat = mine.map((p) => { const same = (m) => new Map([...m].map(([k, t]) => [k, { ...t, m: 85, db: -34, creak: 0.1 }])); return { ...p, rooms: p.rooms.map((r) => ({ ...r, said: same(r.said) })), mouth: Object.fromEntries(Object.entries(p.mouth).map(([q, m]) => [q, same(m)])) }; });
  console.log("== tries moved by 3 without telling: L1 has to be missed"); limits(page, { who: mine, change: (t) => up(t, 3) }); console.log("== moves with their sign turned: L3 and L4 have to be missed"); limits(page, { who: mine, turn: -1 }); console.log("== people without scatter: everything has to hold"); limits(page, { who: flat });
  process.exit(0);
}
if (args.includes("after")) { // after the count, explains and decides nothing: other distances, on both halves
  const RULES = [["higher only", (d, a) => d >= 1.9 + a / 4, 1], ["higher only, 2.3 + a quarter", (d, a) => d >= 2.3 + a / 4, 1], ["higher only, 2.5 + a quarter", (d, a) => d >= 2.5 + a / 4, 1], ["higher only, 3", (d) => d >= 3, 1], ["lower only", (d, a) => -d >= 2.1 + a / 4, -1], ["lower only, 2.5 + a quarter", (d, a) => -d >= 2.5 + a / 4, -1], ["lower only, 3", (d) => -d >= 3, -1], ["either side, 3 (afterTry's \"far\")", (d) => Math.abs(d) >= 3, 0]];
  const all = (p, room, tries) => deals(p, room, tries).filter((d) => d.every(can) && d[2].db - (d[0].db + d[1].db) / 2 < LIMITS.loudDb).map(([a, b, t]) => [t.m - (a.m + b.m) / 2, Math.abs(a.m - b.m)]);
  for (const [name, is, d] of RULES) for (const half of ["choose", "count"]) { const who = people.filter((p) => p.half === half), at = (k, f) => share((p) => f(p).map(([v, a]) => (d || !k ? is(v + k, a) : is(v + k, a) && Math.sign(v + k) === Math.sign(k))), who), say = (o) => SEXES.map((x) => pct(mean(o[x]))).join(" / "), worst = (l, f) => SEXES.map((x) => pct(f(...l.map((o) => mean(o[x]))))).join(" / "), ups = d ? [d] : [1, -1];
    console.log(`${name.padEnd(42)} ${half.padEnd(6)} unchanged ${say(at(0, (p) => all(p, 0)))}, desk ${say(at(0, (p) => all(p, 1)))}, mouth ${worst([10, -10].map((q) => at(0, (p) => all(p, 0, p.mouth[q]))), Math.max)}; found at ${[3, 4, 5].map((k) => `${k}: ${worst(ups.flatMap((u) => [0, 1].map((r) => at(u * k, (p) => all(p, r)))), Math.min)}`).join(", ")}`); }
  const halves = ["choose", "count"].map((h) => people.filter((p) => p.half === h)), worst = (l) => SEXES.map((x) => pct(Math.max(...l.map((o) => mean(o[x]))))).join(" / "), least = (l) => SEXES.map((x) => pct(Math.min(...l.map((o) => mean(o[x]))))).join(" / ");
  for (const k of [2, 3, 4]) console.log(`either side, 3: moved by ${k}, told the other side: ${worst(halves.flatMap((who) => [0, 1].flatMap((r) => [k, -k].map((m) => share((p) => all(p, r).map(([v]) => (v + m) * -Math.sign(m) >= 3), who)))))} (the worst cell of both halves)`);
  const one = (p, room) => deals(p, room).filter((d) => can(d[0]) && can(d[2]) && d[2].db - d[0].db < LIMITS.loudDb).map(([a, , t]) => t.m - a.m), two = (p, room) => deals(p, room).filter((d) => can(d[0]) && can(d[1])).map(([a, b]) => a.m - b.m);
  for (const X of steps(3, 5, 0.5)) console.log(`one everyday sentence alone, either side, ${X}: unchanged ${worst(halves.flatMap((who) => [0, 1].map((r) => share((p) => one(p, r).map((v) => Math.abs(v) >= X), who))))}; found at 5 ${least(halves.flatMap((who) => [0, 1].flatMap((r) => [5, -5].map((m) => share((p) => one(p, r).map((v) => (v + m) * Math.sign(m) >= X), who)))))}, at 6 ${least(halves.flatMap((who) => [0, 1].flatMap((r) => [6, -6].map((m) => share((p) => one(p, r).map((v) => (v + m) * Math.sign(m) >= X), who)))))} (worst cells)`);
  for (const X of steps(3, 4, 0.1)) console.log(`once more from ${X}: for nothing ${halves.map((who) => worst([0, 1].map((r) => share((p) => two(p, r).map((v) => Math.abs(v) >= X), who)))).join("; ")}; noticed at 4 / 5 / 6 / 7: ${[4, 5, 6, 7].map((k) => least(halves.flatMap((who) => [0, 1].map((r) => share((p) => two(p, r).flatMap((v) => [k, -k].map((m) => Math.abs(v + m) >= X)), who))))).join(", ")}`);
  process.exit(0);
}
if (args.includes("scatter")) { // three ways of the same words: how much of the scatter is the usual way's own (amendment 4), and what the page's distances do to somebody who scatters only that much (normal scatter, 4000 draws a person)
  const v = (l) => { const m = mean(l); return l.reduce((q, b) => q + (b - m) ** 2, 0) / (l.length - 1); };
  for (const half of ["choose", "count"]) for (const [set, ways] of [["avid", ["normal", "soft", "loud"]], ["avid", ["normal", "loud", "veryloud"]], ["ears", ["regular", "loud", "lowpitch"]]]) console.log(`${half.padEnd(6)} ${set}: ${SEXES.map((sex) => {
    const own = people.filter((p) => p.half === half && p.set === set && p.sex === sex).flatMap((p) => { const { texts, raw } = p.rooms[0], X = texts.map((x) => ways.map((w) => raw(x, w))).filter((l) => l.every((t) => t && can(t))); if (X.length < 4) return []; const d = (i, j) => v(X.map((l) => l[i].m - l[j].m)); return [{ p, s: Math.sqrt(Math.max(0, (d(0, 1) + d(0, 2) - d(1, 2)) / 2)) }]; });
    const draw = (k, is) => mean(own.map(({ p, s }) => { const rnd = dice(`${p.person} ${k}`), z = () => s * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()); let n = 0; for (let i = 0; i < 4000; i++) { const [q, b, t] = [z(), z(), z()]; n += is(t + k - (q + b) / 2, q - b); } return n / 4000; }));
    return `${sex} n ${own.length}: ${Math.sqrt(mean(own.map((o) => o.s ** 2))).toFixed(2)} st (most ${Math.max(...own.map((o) => o.s)).toFixed(1)}); unchanged told ${pct(draw(0, (d) => Math.abs(d) >= L.far))} %, moved by 3 / 4 / 5 told so ${[3, 4, 5].map((k) => pct(draw(k, (d) => d >= L.far))).join(" / ")} %, once more for nothing ${pct(draw(0, (_, d) => Math.abs(d) >= L.twice))} %`; }).join("; ")}`);
  process.exit(0);
}
if (args.includes("count")) {
  const mine = people.filter((p) => HALF === "all" || p.half === HALF), only = (set) => mine.filter((p) => p.set === set), S = (list, who = mine) => share(list, who), read = (l) => l.filter((k) => k !== "louder" && k !== "unread");
  console.log(`== ${HALF}: ${["avid", "ears"].map((s) => `${s} ${SEXES.map((x) => only(s).filter((p) => p.sex === x).length).join(" / ")}`).join(", ")} people (women / men); limits ${JSON.stringify(Object.fromEntries(OWN.map((k) => [k, L[k]])))}\nwomen / men, mean over people [90 %]`);
  limits(page, { who: mine });
  console.log("-- without a limit");
  for (const k of ["louder", "unread"]) for (const room of [0, 1]) row(`unchanged, ${["still", "desk"][room]}: ${k}, of all`, S((p) => deals(p, room).map(([a, b, t]) => page([a, b], t) === k)));
  /** what is told for the side: unchanged, moved by 3 and by 4 */
  const story = (name, who, get) => { for (const [side, d] of SIDES) for (const k of [0, 3, 4, 5]) row(`${name}: ${k ? `moved by ${k * d}, told so` : `unchanged, told ${side}`}`, S((p) => read(get(p).map(([a, b, t]) => page(b ? [a, b] : [a], up(t, k * d)))).map((v) => v === side), who)); };
  for (const set of ["avid", "ears"]) story(`${set} alone`, only(set), (p) => deals(p)); story("only one everyday sentence can be read", mine, (p) => deals(p).map(([a, , t]) => [a, null, t]));
  // the rule of the first visit's last screen: against the sentence that stands there, from a semitone and a half on, rounded to halves
  const today = (l) => l.filter((d) => d.every(can)).map(([, b, t]) => Math.round(2 * (t.m - b.m)) / 2);
  for (const room of [0, 1]) for (const [side, d] of SIDES) row(`the rule of the first visit, ${["still", "desk"][room]}: unchanged, told ${side}`, S((p) => today(deals(p, room)).map((v) => v * d >= 1.5)));
  for (const k of [2, 3]) row(`... moved by ${k}, told so`, S((p) => today(deals(p).map(([a, b, t]) => [a, b, up(t, k)])).map((v) => v >= 1.5))); row("... moved by 2, told the other side", S((p) => today(deals(p).map(([a, b, t]) => [a, b, up(t, 2)])).map((v) => v <= -1.5)));
  // other words
  const three = (l, id) => { const rnd = dice(id), o = []; for (let i = 0; i < 200 && l.length > 2; i++) { const s = l.slice(); for (let k = 0; k < 3; k++) { const j = k + Math.floor(rnd() * (s.length - k)); [s[k], s[j]] = [s[j], s[k]]; } o.push(s.slice(0, 3)); } return o; };
  const home = [...new Set(T.filter((t) => t.set === "ends").map((t) => t.person))].map((person) => { const l = T.filter((t) => t.person === person); return { person, sex: l[0].sex, l }; });
  story("other words, one after the other (ears)", only("ears"), (p) => three(p.rooms[0].texts.map((x) => p.rooms[0].raw(x, "regular")).filter(Boolean), p.person)); story("other words, home readers", home, (p) => three(p.l, p.person));
  // loud speech as it was said
  for (const k of ["louder", "higher", "unsure"]) row(`the try said loudly: ${k}, of all`, S((p) => { const { texts, said, raw } = p.rooms[0], w = USUAL[p.set], o = p.set === "avid" ? "soft" : "lowpitch"; return texts.map((x) => [said.get(`${x} ${o}`), said.get(`${x} ${w}`), raw(x, "loud")]).filter((d) => d.every(Boolean)).map(([a, b, t]) => page([a, b], t) === k); }));
  // people who went high or low themselves; Praat says how far, between the two sounds that would stand there
  const KEYS = ["higher", "lower", "unsure", "louder", "unread"], count = (l, key) => JSON.stringify(Object.fromEntries(KEYS.map((k) => [k, l.filter((v) => v[key] === k).length]).filter(([, n]) => n)));
  for (const [way, side, d] of [["highpitch", "higher", 1], ["lowpitch", "lower", -1]]) {
    const l = only("ears").flatMap((p) => { const { texts, raw, said } = p.rooms[0]; return texts.flatMap((x) => { const b = raw(x, "regular"), t = raw(x, way), a = said.get(`${x} loud`); return a && b && t && b.praat !== null && t.praat !== null ? [{ p, by: (t.praat - b.praat) * d, key: page([a, b], t) }] : []; }); }), ok = (v) => v.key !== "louder" && v.key !== "unread";
    const by = (is, of) => SEXES.map((x) => { const m = l.filter((v) => v.p.sex === x && of(v)); return `${m.length ? pct(m.filter(is).length / m.length) : "-"} (${m.length} takes, ${new Set(m.map((v) => v.p.person)).size} people)`; }).join(" / ");
    console.log(`     real people, ${way}: ${l.length} takes, by Praat ${SEXES.map((x) => { const m = l.filter((v) => v.p.sex === x).map((v) => v.by * d).sort((a, b) => a - b); return `${m[m.length >> 1].toFixed(1)} (${m[Math.floor(0.05 * m.length)].toFixed(1)} .. ${m[Math.floor(0.95 * m.length)].toFixed(1)})`; }).join(" / ")}; ${count(l, "key")}`);
    console.log(`        told so, but by Praat the other way or under .3: ${by((v) => v.by < 0.3, (v) => v.key === side)} %; read, and moved by Praat 4 or more: told so ${by((v) => v.key === side, (v) => ok(v) && v.by >= 4)} %; 3 to 4: ${by((v) => v.key === side, (v) => ok(v) && v.by >= 3 && v.by < 4)} %; 1.5 to 3: ${by((v) => v.key === side, (v) => ok(v) && v.by >= 1.5 && v.by < 3)} %; under 1: ${by((v) => v.key === side, (v) => ok(v) && v.by < 1)} %`);
  }
  // three teachers: another mouth at the same pitch, as they meant it
  const teachers = T.filter((t) => t.set === "teachers"), at = (t, w) => teachers.find((v) => v.person === t.person && v.res === "low" && v.way === w), pairs = teachers.filter((t) => t.res !== "low").flatMap((t) => { const [pitch, weight] = t.way.split("-"), b = at(t, t.way), a = ["med", "low", "high"].filter((w) => w !== weight).map((w) => at(t, `${pitch}-${w}`)).find((v) => v && can(v)); return a && b && b.praat !== null && t.praat !== null ? [{ t, by: t.praat - b.praat, both: page([a, b], t), one: page([b], t) }] : []; });
  for (const how of ["both", "one"]) { const told = pairs.filter((v) => v[how] === "higher"); console.log(`     teachers, ${pairs.length} brighter mouths at the same pitch, against ${how}: ${count(pairs, how)}; the ${told.length} told "higher" moved by Praat by ${told.map((v) => v.by.toFixed(1)).join(", ") || "-"}`); }
  console.log(`        by Praat they moved ${["med", "high"].map((r) => { const l = pairs.filter((v) => v.t.res === r).map((v) => v.by).sort((a, b) => a - b); return `${r} ${l[l.length >> 1].toFixed(1)} (${l[0].toFixed(1)} .. ${l.at(-1).toFixed(1)})`; }).join(", ")} semitones`);

  // ---- once more
  console.log(`== once more, from ${L.twice} semitones on`); const ask = (l) => J.onceMore(l.map(takeOf)), firstTwo = (p, room) => { const { texts, said } = p.rooms[room]; return texts.flatMap((x) => ORDERS(3, 2).map((o) => o.map((i) => said.get(`${x} ${SAID[p.set][i]}`))).filter((d) => d.every((t) => t && can(t)))); };
  for (const room of [0, 1]) row(`O1 asked for nothing, ${["still", "desk"][room]}`, S((p) => firstTwo(p, room).map(ask)), 0.05);
  for (const k of [5, -5]) for (const room of [0, 1]) row(`O2 one of the two ${k} semitones off: asked, ${["still", "desk"][room]}`, S((p) => firstTwo(p, room).map(([a, b]) => ask([a, up(b, k)]))), 0.9, true);
  for (const k of [3, 4, 6, 7, 8]) row(`   ${k} off: asked`, S((p) => firstTwo(p, 0).flatMap(([a, b]) => [ask([a, up(b, k)]), ask([a, up(b, -k)])])));
  for (const set of ["avid", "ears"]) row(`   ${set} alone: asked for nothing`, S((p) => firstTwo(p, 0).map(ask), only(set)));
  row("   other words, home readers: asked", S((p) => p.l.flatMap((a, i) => p.l.flatMap((b, j) => (i !== j && can(a) && can(b) ? [ask([a, b])] : []))), home));
  // the third sentence: four sayings of the same words, avid
  const four = (p) => { const { texts, said } = p.rooms[0]; return texts.flatMap((x) => ORDERS(4, 4).map((o) => o.map((i) => said.get(`${x} ${["soft", "normal", "loud", "veryloud"][i]}`))).filter((d) => d.every((t) => t && can(t)))); };
  const cases = { "nothing was wrong": (d) => [d], "the first was 5 off": ([a, b, c, t]) => [[up(a, 5), b, c, t], [up(a, -5), b, c, t]], "the second was 5 off": ([a, b, c, t]) => [[a, up(b, 5), c, t], [a, up(b, -5), c, t]] };
  for (const [name, make] of Object.entries(cases)) for (const [what, by] of [["unchanged, told higher or lower", 0], ["moved by 5, told so", 5]]) for (const [how, use] of [["the first two", ([a, b]) => [a, b]], ["with the third", ([a, b, c]) => [a, b, c]]]) // (everyday() takes the nearest two)
    row(`   ${name}, asked: ${what}, ${how}`, S((p) => four(p).flatMap(make).filter(([a, b]) => ask([a, b])).flatMap((d) => (by ? SIDES : [[null, 0]]).flatMap(([side, to]) => read([page(use(d), up(d[3], by * to))]).map((v) => (side ? v === side : v !== "unsure")))), only("avid")));
  console.log(missed ? `${missed} missed` : "all limits hold");
}
process.exit(0);
