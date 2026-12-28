// run.mjs — when is ONE short thing over? A person says what stands there, the page answers, the next one stands there: rules over what ../first-visit/log.mjs
// wrote of the streams of make.py. Plan and limits: measurements/training-one-at-a-time-plan-2026-12-28.md.
//   node scripts/training/one-at-a-time/run.mjs --set=<dir> --log=<dir> [--half=look|score|all] [--rules=<name,..>|grid] [--reads=.1,.3] [--again] [--ahead] [--taps] [--softer] [--check] [--list=20] [--out=<rows.json>] [--starts=<file>] [--as-is --same=<rows.json>]
// a rule's name: P.7 V.15 with its additions, joined by "_": L (count moments with a pitch, not with a voice), A.3 (tail), D12 (too soft), S.4 Q1.2 (as much as expected), M (the person's pace), G.15 (after a tap), T (a tap on something too soft ends D for the run);
// "page" = src/training/oneAtATime.js as it is. --as-is: the stream as it stands, no rest taken out (what was made with the rests of --starts); --reads: everybody begins so soon after the answer; --same: are the answers those of the other run?
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { hopsOf, read } from "../first-visit/takes.mjs";

const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.slice(2).split(/=(.*)/s); return [k, v ?? "1"]; })), half = arg.half ?? "look";
const HOP = 0.025, WAITS = 2.5, KEEP = 0.5, SLOP = 0.02, eps = 1e-6; // the person taps after so long; sound kept around a word
const crc = (s) => { let c = ~0; for (const x of Buffer.from(s)) { c ^= x; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
const random = (s) => { let a = crc(s); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const median = (l) => { const s = l.toSorted((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

/** A candidate. hear(message, expected voice) -> null, or { from, to }: first and last voice of what was said. next(): the person tapped */
function ruleOf(name) {
  const o = Object.fromEntries(name.split("_").map((x) => [x[0], x.length > 1 ? Number(x.slice(1)) : true])), { P, V, A = 0, D = 0, S = 0, Q = P, G = 0 } = o, louds = [], paces = [];
  let word = null, passed = null, stepped = -Infinity, tail = false, held = false, last = -Infinity, lately = [], strict = true;
  const over = (t, said) => { const w = word ?? passed; if (w) louds.push(w.loud); if (said) paces.push([w.voiceS, w.want]); word = passed = null; stepped = t; tail = false; return { from: w?.from ?? t, to: w?.last ?? t }; };
  return {
    hear({ t, voice, db, values }, want) {
      lately = [...lately.slice(-3), 10 ** (db / 10)]; if (held && t - last >= G - eps) held = false; if (voice) last = t; if (held) return null;
      if (A && !word && voice && !tail && t - HOP - stepped <= A + eps) tail = true;
      if (tail) { if (t - last >= (G || P) - eps) tail = false; return null; }
      if (voice) { word ??= { from: t - HOP, voiceS: 0, loud: -Infinity, want }; word.last = t; if (values.length) word.from = Math.min(word.from, values[0].t); if (!o.L || values.length) word.voiceS += HOP; word.loud = Math.max(word.loud, 10 * Math.log10(lately.reduce((a, b) => a + b, 0) / lately.length)); }
      if (!word || t - word.last < P - eps) return null;
      if (word.voiceS < V - eps || (D && strict && louds.length >= 2 && word.loud < median(louds) - D)) { passed = word; word = null; return null; }
      const pace = o.M && paces.length >= 2 ? Math.min(1.6, Math.max(0.6, median(paces.map(([v, w]) => v / w)))) : 1;
      if (S && word.voiceS < S * want * pace && t - word.last < Q - eps) return null;
      return over(t, true);
    },
    next(t) { if (o.T && !word && passed?.voiceS >= V - eps) strict = false; const m = over(t, false); held = G > 0 && t - last < G - eps; stepped = -Infinity; return m; }, // what comes after a tap: held
  };
}
const page = arg.rules?.includes("page") ? await import("../../../src/training/oneAtATime.js") : null;
const make = (name) => (name === "page" ? pageRule() : ruleOf(name));
function pageRule() { const r = page.createOneAtATime(); return { hear: (h) => r.hear(h), next: (t) => r.next(t) }; }

/** How long somebody looks at the next one before they begin (s): a guess, see the plan */
function reads(id) { const next = random(`reads ${id}`); const [lo, hi] = (arg.reads ?? "").split(",").map(Number); return () => { const c = next(), u = next(); return arg.reads ? lo + (hi - lo) * u : c < 0.25 ? 0.3 + 0.2 * u : c < 0.75 ? 0.5 + 0.7 * u : 1.2 + 1.3 * u; }; }

/** One run with one rule. The streams have more room between two things than anybody waits: how long it really is depends on when the rule answers. */
function play(r, hops, rule, { ahead = null, tap = null, wants }) {
  const look = reads(r.id), P = r.parts, begins = (p) => (p.noise && p.noise[0] < p.a ? p.noise[0] : p.a), ends = (p) => (p.noise && p.noise[0] >= p.a ? Math.max(p.b, p.noise[1]) : p.b);
  let k = 0, shift = 0, i = 0, base = null; const out = P.map(() => ({ steps: [], missed: false })), marks = [];
  const go = (to) => { while (i < hops.length && hops[i].t < to - eps) { i++; shift += HOP; } }; // takes room out up to there
  const first = look(); if (!arg["as-is"]) { go(begins(P[0]) - first); shift = 0; }
  let after = 0;
  for (; i < hops.length; i++) {
    if (k === P.length) { const t = hops[i].t - shift; if (after++ * HOP > WAITS) break; if (rule.hear({ ...hops[i], t, values: hops[i].values.map((v) => ({ ...v, t: v.t - shift })) }, wants?.[k - 1])) out[k - 1].late = (out[k - 1].late ?? 0) + 1; continue; } // nothing more is said: does it still answer?
    const h = hops[i], p = P[k], o = out[k], t = h.t - shift; o.va ??= p.a - shift; o.vb ??= p.b - shift; o.begins ??= begins(p) - shift;
    const said = rule.hear({ ...h, t, values: h.values.map((v) => ({ ...v, t: v.t - shift })) }, wants?.[k]);
    if (said) { o.steps.push({ at: h.t, v: t, mark: marks.length }); marks.push(said); if (h.t >= p.a && base === null) base = h.t; }
    const end = ahead ? p.b : ends(p);
    if (tap && base === null && h.t >= p.b + (o.tap ??= tap()) - eps) { o.tapped = marks.length; marks.push(rule.next(t) ?? { from: t, to: t }); base = h.t; o.taps = true; }
    if (base === null && !ahead && h.t >= end + WAITS - eps) { o.missed = true; rule.next(t); base = h.t; }
    if (arg["as-is"]) { if (k + 1 < P.length && h.t >= begins(P[k + 1]) - 2 * HOP) { k++; base = null; } continue; }
    const from = ahead ? end : Math.max(base ?? Infinity, end); if (h.t < Math.max(from, Math.min(from, end) + 0.3) - eps) continue;
    if (k + 1 < P.length) { const rest = ahead ? ahead() : look(); i++; const at = begins(P[k + 1]) - rest + (h.t - from); go(at); i--; } k++; base = null;
  }
  // each word's own piece: its voice and KEEP s around it, never over the middle between two
  const cut = marks.map((m, j) => ({ from: Math.max(m.from - KEEP, j ? (marks[j - 1].to + m.from) / 2 : -Infinity), to: Math.min(m.to + KEEP, j + 1 < marks.length ? (m.to + marks[j + 1].from) / 2 : Infinity) }));
  return P.map((p, j) => {
    const o = out[j], after = o.steps.filter((s) => s.at >= p.a), early = after[0]?.at < p.b, own = o.taps ? cut[o.tapped] : after.length && !early ? cut[after[0].mark] : null;
    return { person: r.person, sex: r.sex, room: r.room, half: r.half, run: r.id, k: j, kind: p.cell ?? p.kind, thing: p.kind, rest: p.rest ?? null, syl: p.syl, va: o.va, begins: o.begins, early, missed: o.missed, taps: o.taps ?? false, skips: p.noise && p.noise[0] >= p.a ? 0 : o.steps.length - after.length, more: Math.max(0, after.length - 1) + (o.late ?? 0) + (p.noise && p.noise[0] >= p.a && out[j + 1] ? out[j + 1].steps.filter((s) => s.at < P[j + 1].a).length : 0), lag: after.length && !early ? +(after[0].at - p.b).toFixed(3) : null, noiseLag: after.length && p.noise ? +(after[0].at - p.noise[1]).toFixed(3) : null,
      at: after[0] ? +after[0].v.toFixed(3) : null, answers: o.steps.map((s) => +s.v.toFixed(3)), front: own ? +(own.from - o.va).toFixed(3) : null, back: own ? +(own.to - o.vb).toFixed(3) : null, other: own ? out.some((q, m) => m !== j && q.va !== undefined && Math.min(own.to, q.vb) - Math.max(own.from, q.va) > SLOP) : null };
  });
}

/** the voice a thing should have: a line through the syllables, laid on the look half; where there is no text the true amount times the scatter of the others */
function wanted(rows) {
  const pts = [], amount = new Map();
  for (const { r, hops } of rows) r.parts.forEach((p, k) => { const v = hops.filter((h) => h.voice && h.t > p.a && h.t <= p.b + 0.1).length * HOP; amount.set(`${r.id}|${k}`, v); if (r.half === "look" && p.syl && !p.cell) pts.push([p.syl, v]); });
  const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length, slope = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0), at0 = my - slope * mx, line = (n) => Math.max(0.1, at0 + slope * n), ratio = pts.filter((p) => p[1] > 0).map(([n, v]) => Math.log(v / line(n))), off = ratio.reduce((a, b) => a + b, 0) / ratio.length, sd = Math.sqrt(ratio.reduce((a, b) => a + (b - off) ** 2, 0) / ratio.length);
  console.log(`voice expected: ${at0.toFixed(2)} + ${slope.toFixed(3)} s a syllable (${pts.length} things of the look half), scatter x/${Math.exp(sd).toFixed(2)}`);
  return (r) => r.parts.map((p, k) => { if (p.syl) return line(p.syl); const g = random(`scatter ${r.id} ${k}`), z = Math.sqrt(-2 * Math.log(g() + 1e-12)) * Math.cos(2 * Math.PI * g()); return Math.max(0.1, amount.get(`${r.id}|${k}`) * Math.exp(sd * z)); });
}

const q = (l, p) => { const s = l.toSorted((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; }, share = (rows, f) => (rows.length ? (100 * rows.filter(f).length) / rows.length : 0), group = (rows, key) => { const m = new Map(); for (const r of rows) (m.get(key(r)) ?? m.set(key(r), []).get(key(r))).push(r); return m; };
/** the limits of the plan, cell by cell */
function judge(rows, noise) {
  const cells = new Map(), put = (name, l) => l.length && cells.set(name, l), run = rows.filter((r) => r.set === "run");
  for (const [k, l] of group(run, (r) => `${r.sex} ${r.room}`)) put(k, l);
  for (const [k, l] of group(run, (r) => (r.kind === "own rests" ? "own rests" : `${r.sex} ${r.kind}`))) put(k, l);
  put("soft", rows.filter((r) => r.set === "soft"));
  const table = [], missed = [];
  for (const [name, l] of cells) {
    const lags = l.filter((r) => r.lag !== null).map((r) => r.lag), own = l.filter((r) => r.front !== null), v = { name, n: l.length, people: new Set(l.map((r) => r.person)).size, o1: share(l, (r) => r.early), mid: q(lags, 0.5), late: q(lags, 0.95), soon: q(lags, 0.05), o3: share(l, (r) => r.missed), front: share(own, (r) => r.front > SLOP), back: share(own, (r) => r.back < -SLOP), other: share(own, (r) => r.other) }; table.push(v);
    const bad = []; if (v.o1 > 2) bad.push("O1"); if (v.mid < 0.6 || v.mid > 1 || v.late > 1.2) bad.push("O2"); if (v.o3 > (name.endsWith("quiet") ? 5 : 2)) bad.push("O3"); if (v.front > 2 || v.back > 2 || v.other > 1) bad.push("O5"); v.bad = bad; for (const b of bad) missed.push(`${b} ${name}`);
  }
  const O4 = []; for (const [k, l] of group(noise.filter((r) => r.kind !== r.thing), (r) => `${r.set} ${r.kind}`)) O4.push({ name: k, n: l.length, step: share(l, (r) => (r.set === "before" ? r.skips : r.more) > 0), lag: l[0].set === "after" ? [q(l.filter((r) => r.lag !== null).map((r) => r.lag), 0.5), q(l.filter((r) => r.lag !== null).map((r) => r.lag), 0.95)] : null, early: share(l, (r) => r.early), miss: share(l, (r) => r.missed) });
  const O6 = ["F", "M"].map((sex) => { const runs = [...group(run.filter((r) => r.sex === sex && r.room !== "quiet"), (r) => r.run).values()]; return { sex, n: runs.length, whole: share(runs, (l) => l.every((r) => !r.early && !r.missed && !r.skips && !r.more)) }; });
  return { table, missed, O4, O6, o1: share(run, (r) => r.early), o3: share(run, (r) => r.missed), o4: O4.length ? O4.reduce((a, c) => a + c.step, 0) / O4.length : 0, lags: [0.05, 0.5, 0.95].map((p) => q(run.filter((r) => r.lag !== null).map((r) => r.lag), p)) };
}

const SETS = (arg.sets ?? "run,soft,before,after").split(",").filter((s) => existsSync(`${arg.set}/${s}.json`)), rows = SETS.flatMap((set) => { const all = read(`${arg.set}/${set}.json`).filter((r) => half === "all" || r.half === half || (arg.rules ?? "").includes("S")), have = all.filter((r) => existsSync(`${arg.log}/${r.id}.json`)); if (have.length < all.length) console.log(`ONLY ${have.length} of ${all.length} streams of ${set} have a log`); return have.map((r) => ({ set, r, hops: hopsOf({ log: arg.log }, r.id) })); });
const wants = (arg.rules ?? "").includes("S") ? wanted(rows) : null, mine = rows.filter(({ r }) => half === "all" || r.half === half);
if (arg.check) checks();
const RULES = arg.rules === "grid" || !arg.rules ? [0.6, 0.7, 0.8, 0.9].flatMap((P) => [0.1, 0.15, 0.2, 0.3].flatMap((V) => ["", "_L"].map((l) => `P${P}_V${V}${l}`))) : arg.rules.split(","), all = {};
const f1 = (v) => v.toFixed(1).padStart(5), f2 = (v) => (v === null ? "  - " : v.toFixed(2));
for (const name of RULES) {
  const R = mine.flatMap(({ set, r, hops }) => play(r, hops, make(name), { wants: wants?.(r) }).map((x) => ({ set, ...x }))); all[name] = R;
  if (arg.starts) { const S = {}; for (const r of R) (S[r.run] ??= []).push(+r.va.toFixed(3)); writeFileSync(arg.starts, JSON.stringify(S)); }
  const J = judge(R.filter((r) => r.set === "run" || r.set === "soft"), R.filter((r) => r.set === "before" || r.set === "after"));
  console.log(`${name.padEnd(18)} O1 ${f1(J.o1)} O3 ${f1(J.o3)} O4 ${f1(J.o4)} sum ${f1(J.o1 + J.o3 + J.o4)} | lag ${J.lags.map(f2).join(" ")} | O6 ${J.O6.map((o) => f1(o.whole)).join(" ")} | ${J.missed.length} missed: ${J.missed.join(", ")}`);
  if (RULES.length > 3 && !arg.table) continue;
  console.log(`  ${"cell".padEnd(16)}    n (people)  O1 early   O2 5, 50, 95 of 100   O3 not     O5 front  back  other`);
  for (const c of J.table) console.log(`  ${c.name.padEnd(16)} ${String(c.n).padStart(4)} (${String(c.people).padStart(2)})   ${f1(c.o1)}      ${f2(c.soon)} ${f2(c.mid)} ${f2(c.late)}       ${f1(c.o3)}     ${f1(c.front)} ${f1(c.back)} ${f1(c.other)}   ${c.bad.join(" ")}`);
  for (const c of J.O4) console.log(`  ${c.name.padEnd(28)} n ${String(c.n).padStart(3)}  a step that nobody asked for ${f1(c.step)} %${c.step > 10 ? " O4" : "   "}${c.lag ? `  the word's own after ${c.lag.map(f2).join(", ")} s, not at all ${f1(c.miss)} %` : `  the word after it cut ${f1(c.early)} %, not heard ${f1(c.miss)} %`}`);
  console.log(`  O6 whole runs, women / men ${J.O6.map((o) => `${o.whole.toFixed(1)} % of ${o.n}`).join(" / ")}`);
  if (arg.list) for (const r of R.filter((r) => (r.set === "run" || r.set === "soft") && (r.early || r.missed || r.skips || r.more || r.front > SLOP || r.back < -SLOP || r.lag > 1.3)).slice(0, Number(arg.list))) console.log("   ", JSON.stringify(r));
}
if (arg.taps) for (const name of RULES) { const R = mine.filter((x) => x.set === "run").flatMap(({ r, hops }) => { const g = random(`tap ${r.id}`); return play(r, hops, make(name), { tap: () => -0.1 + 0.6 * g(), wants: wants?.(r) }); }), L = (s) => R.filter((x) => x.sex === s && x.taps), next = new Map(R.map((x) => [`${x.run}|${x.k}`, x])), twice = (x) => x.more > 0 || x.at !== null || (next.get(`${x.run}|${x.k + 1}`)?.skips ?? 0) > 0, wrong = (x) => x.front === null || x.front > SLOP || x.other; console.log(`${name} taps -.1 to .5 s after the last sound: women / men ${["F", "M"].map((s) => `${share(L(s), twice).toFixed(1)} % of ${L(s).length}`).join(" / ")} have an answer besides; ${["F", "M"].map((s) => `${share(L(s), wrong).toFixed(1)} %`).join(" / ")} lose their beginning or have some of another word in their piece`); }
if (arg.again) again(RULES);
if (arg.softer) softer(RULES);
if (arg.ahead) for (const name of RULES) for (const [lo, hi] of [[0.2, 0.4], [0.4, 0.6], [0.6, 0.8], [0.8, 1]]) { const R = mine.filter((x) => x.set === "run").flatMap(({ r, hops }) => { const g = random(`ahead ${r.id}`); return play(r, hops, make(name), { ahead: () => lo + (hi - lo) * g(), wants: wants?.(r) }); }); console.log(`${name} does not wait, ${lo}-${hi} s after the last sound: women / men ${["F", "M"].map((s) => share(R.filter((r) => r.sex === s && r.k < 7), (r) => r.at === null).toFixed(0)).join(" / ")} % of the things have no answer of their own`); }
if (arg.out) writeFileSync(arg.out, JSON.stringify(all));
if (arg.same) for (const name of RULES) { // every answer of a run, at whichever thing it was counted
  const was = group(read(arg.same)[name], (r) => r.run.replace("run-", "played-")), times = (l) => l.flatMap((r) => r.answers), no = []; let n = 0; const by = [];
  for (const [id, l] of group(all[name], (r) => r.run)) { const A = times(l), B = times(was.get(id)); n += Math.max(A.length, B.length); for (const t of A) { const d = Math.min(...B.map((u) => Math.abs(u - t))); by.push(d); if (d > 0.05 + eps) no.push([id, t, d]); } for (const t of B) if (!A.some((u) => Math.abs(u - t) <= 0.05 + eps)) no.push([id, "only as counted", t]); }
  console.log(`P1 ${name}: ${n} answers in ${new Set(all[name].map((r) => r.run)).size} runs played for real, ${no.filter((x) => x[1] !== "only as counted").length} more than .05 s from the counted ones, ${no.filter((x) => x[1] === "only as counted").length} of those not there; the same to the message ${by.filter((d) => d < eps).length}`); for (const x of no) console.log("   ", ...x);
}

/** twice, corrects, hesitates: how many answers one gets, by the length of the rest */
function again(names) {
  const rows = read(`${arg.set}/again.json`).filter((r) => (half === "all" || r.half === half) && existsSync(`${arg.log}/${r.id}.json`)).map((r) => ({ r, hops: hopsOf({ log: arg.log }, r.id) }));
  for (const name of names) { const R = rows.flatMap(({ r, hops }) => play(r, hops, make(name), { wants: wants ? r.parts.map((p) => (p.syl ? 0.1 + 0.2 * p.syl : 1)) : null }));
    for (const kind of ["twice", "corrects", "hesitates"]) console.log(`${name} ${kind}: ${[[0.15, 0.5], [0.5, 0.7], [0.7, 0.9], [0.9, 1.1], [1.1, 1.5]].map(([lo, hi]) => [lo, hi, R.filter((r) => r.kind === kind && r.rest >= lo && r.rest < hi)]).filter(([, , l]) => l.length).map(([lo, hi, l]) => `${lo}-${hi} s ${["F", "M"].map((s) => { const m = l.filter((r) => r.sex === s); return `${m.filter((r) => r.early || r.more).length} of ${m.length}`; }).join(" / ")}`).join("; ")} have a step inside (women / men)`); }
}

/** Somebody gets softer in the middle of a run: the first three things of a person's usual run, then their quiet one, `more` dB added to the loudness the rule sees */
function softer(names) {
  const run = new Map(mine.filter((x) => x.set === "run").map((x) => [`${x.r.person} ${x.r.room}`, x])), joined = [...run].filter(([k]) => k.endsWith(" still") && run.has(k.replace("still", "quiet"))).map(([k, a]) => {
    const b = run.get(k.replace("still", "quiet")), first = a.r.parts.slice(0, 3), until = (a.r.parts[3] ?? { a: Infinity }).a - 0.3, A = a.hops.filter((h) => h.t < until), by = A.at(-1).t + HOP - b.hops[0].t, on = (p) => ({ ...p, a: p.a + by, b: p.b + by });
    const B = b.hops.map((h) => ({ ...h, t: h.t + by, soft: true, values: h.values.map((v) => ({ ...v, t: v.t + by })) })), parts = [...first, ...b.r.parts.map(on)];
    return { r: { ...a.r, id: `softer-${a.r.person}`, parts }, hops: [...A, ...B], pitch: parts.map((p) => B.filter((h) => h.values.length && h.t > p.a && h.t <= p.b + 0.1).length * HOP) };
  });
  for (const name of names) for (const more of [5, 3, 0]) {
    const R = joined.map(({ r, hops, pitch }) => ({ sex: r.sex, l: play(r, hops.map((h) => (h.soft ? { ...h, db: h.db + more } : h)), make(name), {}).map((x, k) => ({ ...x, soft: k > 2, heard: pitch[k] >= 0.1 - eps })) })), tapped = (x) => x.l.filter((t) => t.soft && t.heard && t.missed).length, two = (f) => ["F", "M"].map((s) => f(R.filter((x) => x.sex === s))).join(" / ");
    console.log(`${name.padEnd(24)} ${15 - more} dB softer from the 4th on: ${two((l) => { const t = l.flatMap((x) => x.l.filter((y) => y.soft && y.heard)); return `${t.filter((y) => y.missed).length} of ${t.length}`; })} things without an answer; runs with such a tap ${two((l) => `${l.filter((x) => tapped(x) > 0).length} of ${l.length}`)}, S1 with two or more ${two((l) => `${share(l, (x) => tapped(x) > 1).toFixed(1)} %`)}; early ${two((l) => share(l.flatMap((x) => x.l), (y) => y.early).toFixed(1))} %`);
  }
}

/** Is the scorer right? */
function checks() {
  const run = mine.filter((x) => x.set === "run").slice(0, 60), J = (l, rule, change = (h) => h) => l.flatMap(({ set, r, hops }) => play(r, change(hops, r), make(rule), {}).map((x) => ({ set, ...x }))), say = (name, ok, more) => { console.log(`${ok ? "ok  " : "FAIL"} ${name} ${more ?? ""}`); if (!ok) process.exitCode = 1; };
  const short = judge(J(run, "P0.2_V0.1"), []); say("a rest of .2 s misses O1", short.missed.some((m) => m.startsWith("O1")), `${short.o1.toFixed(0)} % early`);
  const plain = J(run, "P0.7_V0.1"), gone = (hops, r) => hops.map((h) => (r.parts.some((p, k) => k % 10 === 3 && h.t > p.a - 0.2 && h.t < p.b + 0.7) ? { ...h, voice: false, values: [] } : h)), empty = J(run, "P0.7_V0.1", gone), good = new Set(plain.filter((r) => !r.missed && !r.early && !r.skips && !r.more).map((r) => `${r.run}|${r.k}`)), E = empty.filter((r) => good.has(`${r.run}|${r.k}`));
  say("words without a voice are found, and only these", E.filter((r) => r.k === 3).every((r) => r.missed) && E.filter((r) => r.k !== 3).every((r) => !r.missed), `${E.filter((r) => r.k === 3).length} emptied, ${E.filter((r) => r.k === 3 && r.missed).length} found, ${E.filter((r) => r.k !== 3 && r.missed).length} others`);
  const moved = plain.filter((r) => r.front !== null); say("edges .6 s further out miss O5", share(moved, (r) => r.front + 0.6 > SLOP) > 2 && share(moved, (r) => r.back - 0.6 < -SLOP) > 2, `${share(moved, (r) => r.front + 0.6 > SLOP).toFixed(0)} / ${share(moved, (r) => r.back - 0.6 < -SLOP).toFixed(0)} %, as it is ${share(moved, (r) => r.front > SLOP).toFixed(1)} / ${share(moved, (r) => r.back < -SLOP).toFixed(1)} %`);
  const N = mine.filter((x) => x.set === "before"); if (N.length) { const quiet = J(N, "P0.7_V0.1", (hops, r) => hops.map((h) => (r.parts.some((p) => p.noise && h.t > p.noise[0] - 0.1 && h.t < p.a - 0.02) ? { ...h, voice: false, values: [] } : h))), was = J(N, "P0.7_V0.1"); say("noises without a voice give no step", quiet.every((r) => !r.skips), `${was.filter((r) => r.skips).length} with it`); }
}
