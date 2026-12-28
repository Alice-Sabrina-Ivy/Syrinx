// count.mjs — when is a sentence said whole? (measurements/training-whole-sentence-plan-2026-12-28.md) The page's own ear (createEar of src/training/mic.js) over what
// ../first-visit/log.mjs wrote of make.py's sets, with other numbers for "whole" and "over".
//   node scripts/training/whole-sentence/count.mjs --set=<dir> --log=<dir> --numbers=<numbers.json> [--half=look|score] [--avid=<set>,<log> of first-visit/make.py] [--bank=<numbers of the phrase list's sentences: { text: { kind, voices } }>] <what> ..
// what: foretell (section 2 of the plan) | choose (section 4, look only) | limits --rule=<rule>  | right (is the scorer right?) | begun --cough=<set>,<log> [--b=0,.3,.4] [--times=<how often a turn may forget>] (additions 6 and 7) | lines [--cough=..] (measurements/training-lines-2026-12-28.md)
// rule: N,a,e,R,p,pe  e.g. D,.6,.7,2,.75,.75 (first saying: asked again under a x N, over after 1.1 s from e x N on, else after R; later: under p, over from pe of one's own); "page": as it is today
import { existsSync, readFileSync } from "node:fs";
import { createEar, LONG_PAUSE_S, PART, PAUSE_S, VOICE_S } from "../../../src/training/mic.js";

const args = process.argv.slice(2), dirs = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split(/=(.*)/s))), want = args.filter((a) => !a.startsWith("--")), HALF = dirs.half ?? "look", SEXES = ["F", "M"];
const read = (f) => JSON.parse(readFileSync(f, "utf8")), mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, q = (l, p) => { const s = l.toSorted((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; }, sd = (l) => { const m = mean(l); return Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, l.length - 1)); };
const NUM = read(dirs.numbers), LEAD = 0.6;

const hopsOf = (log, id) => read(`${log}/${id}.json`).hops.map(([t, heard, , db, , v]) => ({ t, db, values: v.map(([at, hz, bad]) => ({ t: at, hz, regular: !bad })), voice: heard === 1 || v.length > 0 }));
/** every sentence of a set with what the page heard: v: all its voice; steps: [voiced, pause, t] at every message from the first voice on, for any rule */
function sayings(name, { half = HALF, set = dirs.set, log = dirs.log } = {}) {
  const rows = read(`${set}/${name}.json`).filter((r) => half === "any" || r.half === half), out = []; let gone = 0;
  for (const r of rows) {
    if (!existsSync(`${log}/${r.id}.json`)) { gone++; continue; }
    const hops = hopsOf(log, r.id);
    r.parts.forEach((p, i) => {
      const until = r.parts[i + 1]?.a ?? Infinity, ear = createEar({ maxS: 60, over: () => false }), steps = []; for (const h of hops) { if (h.t <= p.a - LEAD) continue; if (h.t >= until) break; ear.hear(h); if (ear.began !== null) steps.push([ear.voicedS, h.t - ear.last, h.t]); }
      out.push({ ...p, person: r.person, sex: r.sex, room: r.room, set: name, steps, heard: ear.voicedS });
    });
  }
  if (gone) { console.log(`STOP: ${name} has no log of ${gone} of ${rows.length} streams`); process.exit(2); }
  return out;
}
/** a turn with a rule: voice in it, when it was over (s after the last voice; under 0: cut) */
function turn(s, E, R, hold = 0) {
  let voiced = 0;
  for (const [v, pause, t] of s.steps) { voiced = v; if (pause - hold + 1e-6 >= (v + 1e-6 >= E ? PAUSE_S : R)) return { voiced: v, after: t - s.v }; }
  return { voiced, after: Infinity };
}
const pc = (l, is) => (l.length ? (100 * l.filter(is).length) / l.length : NaN), show = (v) => (Number.isNaN(v) ? "-" : v.toFixed(1)).padStart(5), by = (l) => SEXES.map((x) => l.filter((s) => s.sex === x));
const groups = (l, key) => { const m = new Map(); for (const s of l) m.set(key(s), [...(m.get(key(s)) ?? []), s]); return m; };

// ---- the sentence's number and the person's k
const KINDS = { F: () => 1, Y: (s) => NUM[s.text].syl, D: (s) => NUM[s.text].dict, V: (s) => Math.round(10 * NUM[s.text].voices) / 10 };      // (V as a line of the phrase list will carry it: tenths of a second)
/** the middle of v / N on the look half, and what the numbers are brought to seconds with */
const MIDDLE = { F: 2.675, Y: 0.223, D: 1.008, V: 1.105 };
/** the share of a person's deviation that is taken over from the one or two sentences before: what "foretell" says of the look half */
const TRUST = { F: [0.37, 0.53], Y: [0.48, 0.65], D: [0.42, 0.59], V: [0.54, 0.7] };
function number(kind, reads) {
  const N = KINDS[kind[0]], c = MIDDLE[kind[0]];
  const mine = groups(reads, (s) => s.person);
  return (s) => {
    const n = c * N(s); if (kind.length === 1) return n;
    const L = mine.get(s.person) ?? []; if (L.length < 2) return n; const i = L.findIndex((x) => x.text === s.text), before = Array.from({ length: Number(kind[1]) }, (_, j) => L[(i + 1 + j) % L.length]).filter((x) => x.text !== s.text); if (!before.length) return n;
    return n * Math.exp(TRUST[kind[0]][before.length - 1] * mean(before.map((x) => Math.log(x.heard / (c * N(x))))));
  };
}
const parse = (text) => { if (text === "page") return { page: true, kind: "F", p: PART }; const [kind, ...n] = text.split(","), [a, e, R, p = PART, pe = p] = n.map(Number); return { kind, a, e, R, p, pe }; };

if (want.includes("foretell")) {
  const L = sayings("reads"); console.log(`== how well does a number foretell the voice, ${HALF}: ${SEXES.map((x, i) => `${by(L)[i].length} sentences of ${new Set(by(L)[i].map((s) => s.person)).size}`).join(" / ")}`);
  console.log(`voice of a sentence ${by(L).map((l) => [0.05, 0.25, 0.5, 0.75, 0.95].map((p) => q(l.map((s) => s.heard), p).toFixed(2)).join(" ")).join(" / ")} s (5, 25, 50, 75, 95 %); a syllable ${by(L).map((l) => q(l.map((s) => s.heard / NUM[s.text].syl), 0.5).toFixed(3)).join(" / ")}`);
  for (const [k, N] of Object.entries(KINDS)) {
    const line = by(L).concat([L]).map((l) => {
      const d = l.map((s) => ({ ...s, d: Math.log(s.heard / N(s)) })), P = [...groups(d, (s) => s.person).values()].filter((x) => x.length > 1), within = Math.sqrt(P.reduce((a, x) => a + (x.length - 1) * sd(x.map((s) => s.d)) ** 2, 0) / P.reduce((a, x) => a + x.length - 1, 0)), all = sd(d.map((s) => s.d)), between = Math.sqrt(Math.max(0, all ** 2 - within ** 2));
      return { all, within, between, one: between ** 2 / (between ** 2 + within ** 2), two: between ** 2 / (between ** 2 + within ** 2 / 2), middle: Math.exp(q(d.map((s) => s.d), 0.5)) };
    });
    console.log(`${k}: spread of ln(v / N) in all ${line.map((v) => v.all.toFixed(3)).join(" / ")}, between people ${line.map((v) => v.between.toFixed(3)).join(" / ")}, within one ${line.map((v) => v.within.toFixed(3)).join(" / ")} (women / men / both); middle of v / N ${line.map((v) => v.middle.toFixed(3)).join(" / ")}; trust in one sentence before ${line[2].one.toFixed(2)}, in two ${line[2].two.toFixed(2)}`);
  }
}

/** every limit of section 3 for one rule. first: only what the first saying needs */
function limits(rule, S, { first = false, hold = 0, wholes = null } = {}) {
  const { reads, room, half, breath, pairs, again, avid } = S, N = rule.page ? () => VOICE_S : S.numbers[rule.kind], A = rule.page ? N : (s) => rule.a * N(s), E = rule.page ? N : (s) => rule.e * N(s), R = rule.page ? LONG_PAUSE_S : rule.R, out = [], add = (id, what, limit, values, n) => out.push({ id, what, limit, values, n, worst: Math.max(...values.map((v) => (Number.isNaN(v) ? 0 : v / limit))) });
  const asked = (s) => s.heard < A(s) - 1e-9, all = [...reads, ...room], two = (id, what, limit, l, is) => add(id, what, limit, by(l).map((x) => pc(x, is)), by(l).map((x) => x.length)), one = (id, what, limit, l, is) => add(id, what, limit, [pc(l, is)], [l.length]);
  two("H1", "whole, asked again", 5, all, asked);
  // the groups. speed: a person's other sentences against the machine voices' number
  const V = S.numbers.V, fifth = (l, f, top) => { const at = q(l.map(f), top ? 0.8 : 0.2); return l.filter((s) => (top ? f(s) >= at : f(s) <= at)); }, others = groups(reads, (s) => s.person), speed = (s) => mean((others.get(s.person) ?? []).filter((x) => x.text !== s.text).map((x) => Math.log(x.heard / V(x)))), rated = (l) => l.filter((s) => Number.isFinite(speed(s)));
  one("H2", "  the fastest fifth", 10, fifth(rated(all), speed, false), asked); one("H2", "  15 dB softer", 5, all.filter((s) => s.room === "quiet"), asked); one("H2", "  creaky ends", 5, pairs.filter((s) => s.cell === "whole" && s.creak >= 0.33), asked);
  one("H2", "  least voice", 5, fifth(all, V, false), asked); one("H2", "  most voice", 5, fifth(all, V, true), asked);
  const people = [...groups(reads, (s) => s.person).values()].filter((l) => l.length > 2); one("H3", "people asked in over 1 of 4", 5, people, (l) => l.filter(asked).length > l.length / 4);
  const passes = (s) => s.heard >= A(s) - 1e-9, halves = wholes ?? half.filter((s) => s.cell === "half"); two("P1", "half, passes", 10, halves, passes);
  one("P2", "  the slowest fifth", 20, fifth(rated(halves), speed, true), passes); one("P2", "  most voice", 10, fifth(halves, V, true), passes);
  if (first) return out;
  const run = (s) => turn(s, E(s), R, hold), T = new Map([...all, ...breath, ...pairs].map((s) => [s, run(s)])), at = (s) => T.get(s).after;
  for (const r of ["still", "desk", "loud", "quiet"]) two("C1", `cut as read, ${r}`, 1, all.filter((s) => s.room === r), (s) => at(s) < 0);
  const comma = [...breath, ...pairs.filter((s) => s.cell !== "whole")]; two("C2", "cut, rest .7-1.1", 1, comma.filter((s) => s.cell === "rest1"), (s) => at(s) < 0); two("C2", "cut, rest 1.1-1.8", 5, comma.filter((s) => s.cell === "rest2"), (s) => at(s) < 0);
  const ended = all.filter((s) => at(s) >= 0); two("W1", "answer later than 2 s", 5, ended, (s) => at(s) > 2); two("W2", "answer later than 1.5 s", 5, ended, (s) => at(s) > 1.5);
  out.info = `answer after ${by(ended).map((l) => [0.05, 0.5, 0.95].map((p) => q(l.map(at), p).toFixed(2)).join(" ")).join(" / ")} s; comma passes ${by(half.filter((s) => s.cell === "comma")).map((l) => `${show(pc(l, passes))} (${l.length})`).join(" / ")}, with .5-.7 of the voice before it ${by(half.filter((s) => s.cell === "comma" && s.share >= 0.5)).map((l) => `${show(pc(l, passes))} (${l.length})`).join(" / ")}; two thirds pass ${by(reads).map((l) => show(pc(l, (s) => (2 / 3) * s.heard >= A(s)))).join(" / ")}; creaky pairs cut ${show(pc(pairs.filter((s) => s.cell === "whole" && s.creak >= 0.33), (s) => at(s) < 0))}`;
  if (dirs.bank) { // the same, as if the sentences had the machine voices' numbers of the phrase list: a fifth of it each, women / men
    const kinds = Object.values(read(dirs.bank)).filter((x) => x.kind === "say").map((x) => x.voices), edge = [0, 0.2, 0.4, 0.6, 0.8].map((p) => q(kinds, p)).concat(Infinity); edge[0] = 0;
    const as = (l, is) => by(l).map((x) => { const r = edge.slice(0, 5).map((e, i) => pc(x.filter((s) => NUM[s.text].voices >= e && NUM[s.text].voices < edge[i + 1]), is)).filter((v) => !Number.isNaN(v)); return show(mean(r)); }).join(" / ");
    out.info += `\n  spread as the phrase list's: whole asked again ${as(all, asked)}, half passes ${as(halves, passes)}, answer later than 2 s ${as(ended, (s) => at(s) > 2)}, than 1.5 s ${as(ended, (s) => at(s) > 1.5)}`;
  }
  const later = (l, name) => { two("L1", `later, called a part, ${name}`, 5, l, (s) => s.heard < rule.p * s.own); two("L2", `half of a later one passes, ${name}`, 10, l, (s) => s.heard / 2 >= rule.p * s.own); }; later(again, "ears"); if (avid.length) later(avid, "avid");
  return out;
}
/** pairs of the same words by one person: { heard, own: the usual one's } */
function same(l, usual, key) { return [...groups(l, key).values()].flatMap((g) => { const u = g.find((s) => s.cell === usual || s.way === usual); return u ? g.filter((s) => s !== u).map((s) => ({ ...s, own: u.heard })) : []; }); }
function load() {
  const [a, b] = (dirs.avid ?? "").split(","), S = { reads: sayings("reads"), room: sayings("room"), half: sayings("half"), breath: sayings("breath"), pairs: sayings("pairs"), again: same(sayings("again"), "regular", (s) => s.text), avid: a ? same(sayings("avid", { set: a, log: b }).filter((s) => s.room === 0 && ["soft", "normal", "loud"].includes(s.way)), "normal", (s) => `${s.person} ${s.text}`) : [] };
  S.numbers = Object.fromEntries(["F", "Y", "D", "V", "F1", "Y1", "D1", "V1", "F2", "Y2", "D2", "V2"].map((k) => [k, number(k, S.reads)])); return S;
}
const print = (name, out) => { console.log(`\n${name}`); for (const o of out) console.log(`  ${o.id} ${o.what.padEnd(38)} at most ${String(o.limit).padStart(2)} %: ${o.values.map((v, i) => `${show(v)} (${o.n[i]})`).join(" / ")}${o.worst > 1 ? "   MISSED" : ""}`); if (out.info) console.log(`  ${out.info}`); };

if (want.includes("limits")) { const S = load(); for (const r of (dirs.rule ?? "page").split(";")) print(`== ${HALF}, rule ${r}`, limits(parse(r), S)); }
if (want.includes("right")) {
  const S = load(), page = parse("page"), g = (o, id) => o.filter((x) => x.id === id).map((x) => x.values.map((v) => v.toFixed(0)).join("/")).join(" ");
  console.log(`== is the scorer right? wholes given as halves: P1 ${g(limits(page, S, { wholes: S.reads }), "P1")}; a lower limit of 3 s: H1 ${g(limits({ kind: "F", a: 3 / S.numbers.F({}), e: 1, R: 2, p: 0.75 }, S), "H1")}; E 0: C2 ${g(limits({ kind: "F", a: 0.7, e: 0, R: 2, p: 0.75 }, S), "C2")}; voice held .5 s longer: W1 ${g(limits(page, S, { hold: 0.5 }), "W1")}`);
}
if (want.includes("choose")) {
  if (HALF !== "look") { console.log("only on the look half"); process.exit(2); } const S = load(), best = [];
  for (const kind of Object.keys(S.numbers)) {
    let top = null; const middle = S.numbers.F({}), step = kind[0] === "F" ? 0.1 / middle : 0.05;
    for (let a = kind[0] === "F" ? 1 / middle : 0.4; a <= 0.951; a += step) { const o = limits({ kind, a, e: a, R: 2, p: 0.75 }, S, { first: true }), w = Math.max(o.find((x) => x.id === "H1").worst, o.find((x) => x.id === "P1").worst); if (!top || w < top.w - 1e-9) top = { kind, a, w, o }; }
    best.push(top); console.log(`${kind.padEnd(2)} a ${top.a.toFixed(3)}${kind[0] === "F" ? ` = ${(top.a * middle).toFixed(1)} s` : ""}: worst of H1, P1 ${top.w.toFixed(2)}; missed ${top.o.filter((x) => x.worst > 1).length}, worst of all ${Math.max(...top.o.map((x) => x.worst)).toFixed(2)}: ${top.o.map((x) => `${x.id}${x.what.startsWith("  ") ? `(${x.what.trim()})` : ""} ${x.values.map((v) => v.toFixed(1)).join("/")}`).join(", ")}`);
  }
}
if (want.includes("ends")) { // --kind=D --a=.6 [--r=2,1.75]: E and R
  const S = load(), a = Number(dirs.a), rows = [];
  for (const R of (dirs.r ?? "2,1.75").split(",").map(Number)) for (let e = a; e <= 1.001; e += 0.05) { const o = limits({ kind: dirs.kind, a, e, R, p: 0.75 }, S), v = (id) => o.filter((x) => x.id === id); rows.push(o); console.log(`R ${R} e ${e.toFixed(2)}: C1 ${v("C1").map((x) => x.values.map((y) => y.toFixed(1)).join("/")).join(" ")}; C2 ${v("C2").map((x) => x.values.map((y) => y.toFixed(1)).join("/")).join(" ")}; later than 2 s ${v("W1")[0].values.map((y) => y.toFixed(1)).join("/")}, than 1.5 s ${v("W2")[0].values.map((y) => y.toFixed(1)).join("/")}; ${o.info.split(";")[0]}; missed ${o.filter((x) => /^[CW]/.test(x.id) && x.worst > 1).length}`); }
  print("the page's", limits(parse("page"), S).filter((x) => /^[CW]/.test(x.id)));
}
if (want.includes("later")) {
  const S = load(), spread = (l, f) => [0.05, 0.5, 0.95].map((p) => q(l.map(f), p).toFixed(2)).join(" ");
  for (let p = 0.5; p <= 0.851; p += 0.05) console.log(`p ${p.toFixed(2)}: ${[["ears", S.again], ["avid", S.avid]].map(([n, l]) => `${n} called a part ${by(l).map((x) => `${show(pc(x, (s) => s.heard < p * s.own))} (${x.length})`).join(" / ")}, half passes ${by(l).map((x) => show(pc(x, (s) => s.heard / 2 >= p * s.own))).join(" / ")}`).join("; ")}`);
  for (const cell of ["loud", "highpitch", "lowpitch"]) console.log(`${cell}, voice against the usual saying: ${by(S.again.filter((s) => s.cell === cell)).map((l) => `${spread(l, (s) => s.heard / s.own)} (${l.length})`).join(" / ")}`);
  // when a later saying is over. A breath at the comma: the sentences of "breath", as if one's own first saying had been so much longer or shorter as it is in "again"
  const all = new Map(S.reads.map((s) => [`${s.person} ${s.text}`, s.heard])), ratios = by(S.again).map((l) => l.map((s) => s.heard / s.own)), whole = by(S.again);
  for (const R of (dirs.r ?? "2,1.8").split(",").map(Number)) for (const pe of [0.75, 0.8, 0.85, 0.9, 0.95]) {
    const share = (is) => whole.map((l) => show(pc(l, (s) => is(turn(s, pe * s.own, R).after)))).join(" / "), cut = (cell) => by(S.breath.filter((s) => s.cell === cell)).map((l, i) => show(mean(l.map((s) => pc(ratios[i], (r) => turn(s, (pe * all.get(`${s.person} ${s.text}`)) / r, R).after < 0))))).join(" / ");
    console.log(`R ${R}, over from ${pe} of one's own: later than 2 s ${share((t) => t > 2)}, than 1.5 s ${share((t) => t > 1.5)}, cut ${share((t) => t < 0)}; at the comma (made up from two sets), rest .7-1.1 ${cut("rest1")}, 1.1-1.8 ${cut("rest2")}`);
  }
}
if (want.includes("sure")) { // people drawn anew 1000 times: 90 of 100 of what comes out, for the first rule, the second, and their difference
  const S = load(), rules = dirs.rule.split(";").map(parse), all = [...S.reads, ...S.room], halves = S.half.filter((s) => s.cell === "half"); let seed = 1; const dice = () => { seed = (Math.imul(seed, 48271) >>> 0) % 2147483647; return seed / 2147483647; };
  for (const [id, l, is] of [["whole, asked again", all, (r) => (s) => s.heard < (r.page ? VOICE_S : r.a * S.numbers[r.kind](s)) - 1e-9], ["half, passes", halves, (r) => (s) => s.heard >= (r.page ? VOICE_S : r.a * S.numbers[r.kind](s)) - 1e-9]]) by(l).forEach((x, i) => {
    const P = [...groups(x, (s) => s.person).values()].map((g) => [g.length, ...rules.map((r) => g.filter(is(r)).length)]), draws = Array.from({ length: 1000 }, () => { const t = [0, 0, 0]; for (let k = 0; k < P.length; k++) P[Math.floor(dice() * P.length)].forEach((v, j) => { t[j] += v; }); return [(100 * t[1]) / t[0], (100 * t[2]) / t[0], (100 * (t[2] - t[1])) / t[0]]; });
    console.log(`${id}, ${["women", "men"][i]} (${P.length} people): ${[0, 1, 2].map((j) => `${["first", "second", "second less first"][j]} ${q(draws.map((d) => d[j]), 0.05).toFixed(1)} to ${q(draws.map((d) => d[j]), 0.95).toFixed(1)}`).join("; ")}`);
  });
}
if (want.includes("begun")) { // what ends with less voice than b of the sentence's number was no turn: forgotten, and listening goes on
  const S = load(), [set, log] = dirs.cough.split(","), N = KINDS.V, FIRST = VOICE_S / 0.775, two = (l, is) => by(l).map((x) => `${show(pc(x, is))} (${x.length})`).join(" / ");
  /** from .6 s before the noise to the next one: when the turn was over, with how much voice, what was forgotten before */
  const hear = (hops, from, until, r) => {
    const fresh = () => createEar({ maxS: 60, over: ({ voicedS, pauseS }) => pauseS >= (voicedS >= r.voiceS ? PAUSE_S : r.restS) }), forgot = []; let ear = fresh();
    for (const h of hops) { if (h.t <= from) continue; if (h.t >= until) break; if (!ear.hear(h)) continue; if (ear.voicedS < r.begunS - 1e-9 && forgot.length < Number(dirs.times ?? Infinity)) { forgot.push(h.t); ear = fresh(); continue; } return { at: h.t, voiced: ear.voicedS, forgot }; }
    return { at: null, voiced: ear.voicedS, forgot };
  };
  const rows = read(`${set}/cough.json`).filter((r) => r.half === HALF), all = [...S.reads, ...S.room], halves = S.half.filter((s) => s.cell === "half"), later = [...S.again, ...S.avid], heard = new Map(rows.map((r) => [r, hopsOf(log, r.id)]));
  console.log(`== nobody has begun yet, ${HALF}, ${rows.length} people; the sentence's number, then the first visit's rule`);
  for (const first of [false, true]) for (const b of (dirs.b ?? "0,.3,.35,.4,.45,.5").split(",").map(Number)) {
    const rule = (s) => (first ? { least: VOICE_S, voiceS: VOICE_S, restS: LONG_PAUSE_S, begunS: b * FIRST } : { least: 0.775 * N(s), voiceS: 0.995 * N(s), restS: 1.8, begunS: b * N(s) });
    const T = rows.flatMap((r) => r.parts.map((p, i) => { const q = rule(p), t = hear(heard.get(r), p.noise[0] - LEAD, (r.parts[i + 1]?.noise[0] ?? Infinity) - LEAD, q); return { ...p, sex: r.sex, before: t.at !== null && t.at < p.a, none: t.at === null, part: t.at !== null && t.at >= p.a && t.voiced < q.least - 1e-9, lost: t.forgot.some((x) => x > p.v), after: t.at - p.v }; }));
    const of = (kind, is = () => true) => T.filter((t) => t.cell === kind && is(t)), late = (t) => t.rest >= 1.8, gone = (s) => s.heard < rule(s).begunS - 1e-9;
    console.log(`${first ? "1.9 s" : "number"}, b ${b.toFixed(2)}: B1 cough, over before they begin, rest from 1.8 s ${two(of("coughing", late), (t) => t.before)}, shorter ${two(of("coughing", (t) => !late(t)), (t) => t.before)}; laugh from 1.8 s ${two(of("laughing", late), (t) => t.before)}; B2 half forgotten ${two(halves, gone)}; B3 whole forgotten ${two(all, gone)}, later ones ${two(later, (s) => s.heard < b * s.own - 1e-9)}; B4 whole after a cough called a part ${show(pc(of("coughing", (t) => !t.before), (t) => t.part || t.none))} (${of("coughing", (t) => !t.before).length}), forgotten ${of("coughing", (t) => t.lost).length}, after a laugh ${show(pc(of("laughing", (t) => !t.before), (t) => t.part || t.none))}`);
  }
}
if (want.includes("lines")) { // lines read one after the other: when does the next one come?
  const S = load(), N = KINDS.V, SHARE = 0.4, two = (l, is) => by(l).map((x) => `${show(pc(x, is))} (${x.length})`).join(" / "), all = [...S.reads, ...S.room];
  const next = (s) => { const hit = s.steps.find(([v, pause]) => v + 1e-6 >= SHARE * N(s) && pause + 1e-6 >= PAUSE_S); return hit ? hit[2] - s.v : Infinity; }, T = all.map((s) => ({ ...s, after: next(s) }));
  console.log(`== lines, ${HALF}: L1 before its end ${two(T, (s) => s.after < 0)}; L2 never ${two(T, (s) => s.after === Infinity)}; L3 later than 1.5 s ${two(T, (s) => s.after > 1.5 && s.after < Infinity)}; in the middle after ${by(T).map((l) => q(l.map((s) => s.after), 0.5).toFixed(2)).join(" / ")} s, 95 % ${by(T).map((l) => q(l.map((s) => s.after), 0.95).toFixed(2)).join(" / ")} s`);
  const list = Number(dirs.middle ?? 2.4), P = [...groups(S.reads, (s) => s.person).values()].map((l) => ({ sex: l[0].sex, s: list * Math.exp(mean(l.map((x) => Math.log(x.heard / N(x))))) }));
  for (const n of [4, 5, 6]) console.log(`L4 ${n} lines of ${list} s hold 8 s of voice: ${two(P, (p) => n * p.s >= 8)}; the least ${by(P).map((l) => (n * Math.min(...l.map((p) => p.s))).toFixed(1)).join(" / ")} s`);
  const rests = [...new Set(S.breath.map((s) => s.cell))].sort(); for (const c of rests) console.log(`a breath inside (${c}: rest1 .7 to 1.1 s, rest2 1.1 to 1.8 s) brings the next one: ${two(S.breath.filter((s) => s.cell === c).map((s) => ({ ...s, after: next(s) })), (s) => s.after < 0)}`);
  // the last line (section 3): over after 1.1 s once there was .775 of its voice, else after 2 s; under .4 nothing ends it
  const WHOLE = 0.775, last = (s) => { const hit = s.steps.find(([v, pause]) => v + 1e-6 >= SHARE * N(s) && pause + 1e-6 >= (v + 1e-6 >= WHOLE * N(s) ? PAUSE_S : LONG_PAUSE_S)); return hit ? hit[2] - s.v : Infinity; }, E = all.map((s) => ({ ...s, after: last(s) }));
  console.log(`the last line: M1 over before its end ${two(E, (s) => s.after < 0)}; M3 later than 2.5 s ${two(E, (s) => s.after > 2.5 && s.after < Infinity)}, never ${two(E, (s) => s.after === Infinity)}; later than 1.5 s ${two(E, (s) => s.after > 1.5 && s.after < Infinity)}`);
  for (const c of rests) console.log(`M2 the last line, a breath inside (${c}) ends it: ${two(S.breath.filter((s) => s.cell === c).map((s) => ({ ...s, after: last(s) })), (s) => s.after < 0)}`);
  if (dirs.cough) { const [set, log] = dirs.cough.split(","), rows = read(`${set}/cough.json`).filter((r) => r.half === HALF), out = [];
    for (const r of rows) { const hops = hopsOf(log, r.id); r.parts.forEach((p, i) => { const until = r.parts[i + 1]?.noise[0] ?? Infinity, ear = createEar({ maxS: 60, over: ({ voicedS, pauseS }) => voicedS >= SHARE * N(p) && pauseS >= PAUSE_S }), hit = hops.find((h) => h.t > p.noise[0] - LEAD && h.t < until - LEAD && ear.hear(h)); const end = createEar({ maxS: 60, over: ({ voicedS, pauseS }) => voicedS >= SHARE * N(p) && pauseS >= (voicedS >= 0.775 * N(p) ? PAUSE_S : LONG_PAUSE_S) }), over = hops.find((h) => h.t > p.noise[0] - LEAD && h.t < until - LEAD && end.hear(h)); out.push({ sex: r.sex, cell: p.cell, early: Boolean(hit) && hit.t < p.a, over: Boolean(over) && over.t < p.a }); }); }
    for (const cell of ["coughing", "laughing"]) console.log(`${cell} before the first word brings the next one: ${two(out.filter((x) => x.cell === cell), (x) => x.early)}; before the last line, ends it: ${two(out.filter((x) => x.cell === cell), (x) => x.over)}`); }
}
