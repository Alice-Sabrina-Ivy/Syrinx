// again.mjs — the additions 8 and 9 of measurements/training-pitch-line-plan-2026-12-28.md, counted from kept readings, with the page's own functions.
//   node scripts/training/pitch-line/again.mjs --takes=<takes.json of table.mjs> hint       "Your pitch moved too" after a softer try (judge.js afterTry, LIMITS.softDb)
//   node scripts/training/pitch-line/again.mjs --came=<dir of take-reading/heard.mjs> others    3, 3.5 and 3.5 semitones on the home readers of the came-along notes
import { readFileSync } from "node:fs";
import path from "node:path";
import { createJudge, LIMITS, onceMore } from "../../../src/training/judge.js";
import { pitchFact } from "../../../src/training/mouthVisit.js";

const args = process.argv.slice(2), arg = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("="))), J = (f) => JSON.parse(readFileSync(f, "utf8")), SEXES = ["F", "M"];
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, pct = (v) => (100 * v).toFixed(1);
let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
/** shares of people -> "mean [90 %]" */
function wide(l) { if (!l.length) return "-"; const m = Array.from({ length: 2000 }, () => { let a = 0; for (let k = 0; k < l.length; k++) a += l[Math.floor(rnd() * l.length)]; return a / l.length; }).sort((a, b) => a - b); return `${pct(mean(l))} [${pct(m[100])}, ${pct(m[1899])}] n ${l.length}`; }
let missed = 0;
function row(name, o, limit = null, least = false) { const bad = limit !== null && SEXES.some((s) => (least ? mean(o[s]) < limit : mean(o[s]) > limit)); missed += bad; console.log(`${limit === null ? "    " : bad ? "MISS" : "  ok"} ${name.padEnd(66)} ${SEXES.map((s) => wide(o[s])).join("  /  ")}${limit === null ? "" : `   (${least ? "at least" : "at most"} ${100 * limit})`}`); }
const known = new Map(), takeOf = (t) => { if (!known.has(t)) known.set(t, { pts: t.m === null ? [] : [{ t: 1, hz: 2 ** (t.m / 12) }], voicedS: t.voicedS, creak: t.creak, levelDb: t.db }); return known.get(t); };

if (args.includes("hint")) {
  const T = J(arg.takes).filter((t) => t.room === 0 && !t.pct && ["avid", "ears"].includes(t.set)), WAYS = { avid: ["normal", "loud"], ears: ["regular", "loud"] }, people = [...new Set(T.map((t) => t.person))].map((person) => { const l = T.filter((t) => t.person === person); return { person, set: l[0].set, sex: l[0].sex, l, at: new Map(l.map((t) => [`${t.text} ${t.way}`, t])) }; });
  /** [everyday, everyday, try] -> the hint with this limit; null: louder, unread or not heard */
  const RULES = [["today", Infinity], ["6 dB", 6], ["4.5 dB", 4.5], ["3 dB", 3]].map(([name, softDb]) => [name, createJudge({ ...LIMITS, softDb }).afterTry]), told = (afterTry, [a, b, t]) => { const f = afterTry([takeOf(a), takeOf(b)], { st: 0 }, takeOf(t)); return ["fine", "far"].includes(f.key) ? f.key === "far" : null; };
  const share = (list, is) => { const o = { F: [], M: [] }; for (const p of people) { const l = list(p).map(is).filter((v) => v !== null); if (l.length) o[p.sex].push(mean(l.map(Number))); } return o; };
  const pairs = (l) => l.flatMap((a, i) => l.filter((_, j) => j !== i).map((b) => [a, b])), softer = ([a, b, t]) => (a.db + b.db) / 2 - t.db, by = ([a, b, t]) => t.m - (a.m + b.m) / 2;
  // the everyday sentences in one way, any two; the try in another, with other words or the same
  const start = (p, u, t) => pairs(p.l.filter((x) => x.way === u && x.m !== null)).flatMap((d) => p.l.filter((x) => x.way === t && x.m !== null && !d.includes(x)).map((x) => [...d, x]));
  for (const [set, [plain, loud]] of Object.entries(WAYS)) for (const [name, u] of [["loud everyday sentences, then an ordinary try", loud], ["both ordinary", plain]]) for (const [rule, fn] of RULES) row(`${set}, ${name}: told "moved too", ${rule}`, share((p) => (p.set === set ? start(p, u, plain) : []), (d) => told(fn, d)));
  // by how much softer the try is: every way of a person against every other
  const all = new Map(people.map((p) => [p, [...new Set(p.l.map((t) => t.way))].filter((w) => p.set === "avid" || ["regular", "loud"].includes(w)).flatMap((u) => [...new Set(p.l.map((t) => t.way))].filter((w) => p.set === "avid" || ["regular", "loud"].includes(w)).flatMap((t) => start(p, u, t)))]));
  for (const [lo, hi] of [[-3, 3], [3, 4.5], [4.5, 6], [6, 9], [9, 99]]) row(`a try ${lo} to ${hi} dB softer than both: told so today`, share((p) => { const l = all.get(p).filter((d) => softer(d) >= lo && softer(d) < hi); return l.length < 10 ? [] : l; }, (d) => told(RULES[0][1], d)));
  // H1: who really goes down. The low voice against the same words in the everyday one; the other everyday sentence is another piece of it
  const down = (p) => (p.set !== "ears" ? [] : p.l.filter((t) => t.way === "lowpitch" && t.praat !== null && t.m !== null).flatMap((t) => { const b = p.at.get(`${t.text} regular`); if (!b || b.praat === null || b.m === null || t.praat - b.praat > -3) return []; return p.l.filter((a) => a.way === "regular" && a !== b && a.m !== null).map((a) => [a, b, t]); }));
  const reached = (d) => told(RULES[0][1], d) === true && by(d) < 0;
  for (const s of SEXES) { const l = people.filter((p) => p.sex === s).map(down).filter((x) => x.length), t = l.flat(); console.log(`     ${s}: ${new Set(t.map((d) => d[2])).size} low takes of ${l.length} people lie 3 semitones or more below by Praat; ${pct(mean(t.map((d) => Number(reached(d)))))} % of their comparisons get the hint today; the try is softer by ${t.map(softer).sort((a, b) => a - b)[t.length >> 1].toFixed(1)} dB (middle)`); }
  for (const [rule, fn] of RULES.slice(1)) { row(`${rule === "6 dB" ? "H1 " : ""}went down, hinted today, still hinted, ${rule}`, share((p) => down(p).filter(reached), (d) => told(fn, d) === true), rule === "6 dB" ? 0.9 : null, true); const l = people.flatMap(down).filter(reached); console.log(`     all comparisons together: ${pct(mean(l.map((d) => Number(told(fn, d) === true))))} % of ${l.length}, ${new Set(l.map((d) => d[2])).size} takes`); }
}

if (args.includes("others")) {
  const P = new Map(), T3 = []; for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) for (let c = 0; c < 10; c++) if (a !== b && a !== c && b !== c) T3.push([a, b, c]);
  for (const n of ["sides.choice", "sides.check", ...[0, 1, 2, 3].map((i) => `sides.used.${i}`)]) for (const r of J(path.join(arg.came, `${n}.read.json`))) { const id = `${n} ${r.person}`; if (!P.has(id)) P.set(id, { sex: r.sex, at: {} }); P.get(id).at[r.cond] = r.takes.filter((t) => t.k === "ten").map((t) => ({ m: t.pitch ?? null, db: -34, creak: 0, voicedS: 3 })); }
  const who = [...P.values()], share = (f) => { const o = { F: [], M: [] }; for (const p of who) { const l = f(p.at).filter((v) => v !== null); if (l.length) o[p.sex].push(mean(l.map(Number))); } return o; }, up = (t, k) => ({ ...t, m: t.m === null ? null : t.m + k });
  const says = (U, V, k = 0) => { const W = k ? V.map((t) => up(t, k)) : V; return T3.map(([a, b, c]) => pitchFact([takeOf(U[a]), takeOf(U[b])], takeOf(W[c])).key).filter((key) => key !== "unread"); }, wrong = (l) => l.map((key) => key !== "unsure");
  const both = (l) => l.flatMap((a, i) => l.flatMap((b, j) => (i !== j && a.m !== null && b.m !== null ? [[a, b]] : []))), ask = (l) => l.map((d) => onceMore(d.map(takeOf)));
  console.log(`${SEXES.map((s) => who.filter((p) => p.sex === s).length).join(" / ")} home readers, ten sentences each, other words; women / men, mean over people [90 %]`);
  row("L1 unchanged, told higher or lower", share((c) => wrong(says(c["0"], c["0"]))), 0.05); row("L1 the same with a webcam's sound", share((c) => wrong(says(c["web+0"], c["web+0"]))), 0.05);
  for (const q of ["+10", "-10", "+10w", "-10w"]) row(`L2 only the mouth, ${q.replace("w", "")} %${q.endsWith("w") ? ", the second maker" : ""}, the same`, share((c) => wrong(says(c["0"], c[q]))), 0.05);
  for (const [u, t] of [["0", "light"], ["light", "0"], ["0", "breathy2"], ["breathy2", "0"]]) row(`   ${u} > ${t}: told higher or lower`, share((c) => wrong(says(c[u], c[t]))));
  for (const k of [2, 3, 4]) row(`L3 moved by ${k}, told the other side (the worse one)`, [k, -k].map((m) => share((c) => says(c["0"], c["0"], m).map((key) => key === (m > 0 ? "lower" : "higher")))).sort((a, b) => mean([...b.F, ...b.M]) - mean([...a.F, ...a.M]))[0], 0.01);
  for (const k of [2, 3, 4, 5]) row(`   moved by ${k} up, told so`, share((c) => says(c["0"], c["0"], k).map((key) => key === "higher")));
  row("O1 once more, for nothing", share((c) => ask(both(c["0"]))), 0.05);
  for (const k of [5, 6]) row(`${k === 5 ? "O2" : "  "} one of the two ${k} semitones off: asked`, share((c) => both(c["0"]).flatMap(([a, b]) => ask([[a, up(b, k)], [a, up(b, -k)]]))), k === 5 ? 0.9 : null, true);
  const most = share((c) => ask(both(c["0"]))); console.log(`     the one who is asked for nothing most often: ${SEXES.map((s) => pct(Math.max(...most[s]))).join(" / ")} %; not once: ${SEXES.map((s) => `${most[s].filter((v) => v === 0).length} of ${most[s].length}`).join(" / ")}`);
}
console.log(missed ? `${missed} missed` : "all limits hold"); process.exit(0);
