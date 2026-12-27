// letgo.mjs — "brighter / darker than your start" that lets go sooner: measurements/resonance-p1-prereg-2026-12-22.md, B. Women and men apart.
//   node scripts/resonance-line/letgo.mjs --bench=<dir of p1_sets.py> --name=choice --raws=<steady.mjs's --raws for <name>-readers>     every candidate, the choice (--list=<file>: all scores)
//   ... --one [--name=last] [--before=<JSON of the rule it is compared with>]     only the page's rule beside another (the last look)
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { args, mean, median, RETURN, SEXES, sound, U_PERCENT } from "./lib.mjs";
import { posts, PRESS, pressed } from "./row.mjs";
import { createStartWords, NET_WORDS } from "../../src/components/startMark.js";

const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "-"), f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "-"), pct = (a, b) => (100 * a) / b, pair = (v, f = f1) => v.map((q) => f(q)).join(" / "), POST_S = 0.04, AT = 16;
const rows = JSON.parse(readFileSync(path.join(args.bench, `${args.name}-readers.json`), "utf8")).filter((r) => r.kind !== "starts").map((r) => { const { row, ...p } = JSON.parse(readFileSync(path.join(args.raws, `${r.id}.posts.json`), "utf8")); return { ...r, P: posts({ raw: sound(path.join(args.raws, `${r.id}.f32`)), posts: p }, RETURN) }; });

/** the page's words, and H: taken back at once when the value has fallen to such a share of the farthest since the word was said; then as if nothing had been said */
function words({ backShare = 0, ...rule }) {
  let w = createStartWords(rule), said = 0, most = 0;
  return { take(d, t) { const v = w.take(d, t), far = Math.abs(d); most = v && v === said ? Math.max(most, far) : far; said = v; if (v && far <= backShare * most) { w = createStartWords(rule); w.take(d, t); said = 0; } return said; } };
}
/** a press -> the times and distances of its values, and to which part of the stream each belongs: the voice there (want: -1, 0, 1), since when, the voice before */
function track(r, at, to = Infinity) {
  const P = pressed(r.P, at).P.filter((p) => p.t <= to), n = P.length, o = { sex: r.sex, n, t: Float64Array.from(P, (p) => 1000 * p.t), d: Float64Array.from(P, (p) => p.d), want: new Int8Array(n), since: new Float64Array(n), before: new Int8Array(n), left: new Float64Array(n), turn: new Uint8Array(n) };
  P.forEach((p, i) => { let j = r.parts.length - 1; while (j > 0 && p.t <= r.parts[j][1]) j--; const [, a, , percent] = r.parts[j]; o.want[i] = Math.sign(percent); o.since[i] = p.t - a; o.before[i] = j ? Math.sign(r.parts[j - 1][3]) : 0; o.left[i] = (r.parts[j + 1]?.[1] ?? r.parts[j][2]) - p.t; o.turn[i] = j; });
  return o;
}
const T = { still: rows.filter((r) => r.kind === "still").flatMap((r) => PRESS.map((p) => track(r, p, p + 40))), ...Object.fromEntries(["steps-6", "steps-12", "turns-0", "turns-6", "turns-12"].map((k) => [k, rows.filter((r) => r.kind === k).map((r) => track(r, AT))])) };
for (const k in T) T[k] = SEXES.map(([, x]) => T[k].filter((q) => q.sex === x));

function score(rule) {
  const S = {}; for (const k in T) S[k] = T[k].map((Q) => {
    const c = { n: 0, wrong: 0, turns: 0, late: 0, right: 0, all1: 0, far: 0, home: 0, old: 0, end: 0, endRight: 0, stands: [] };
    for (const q of Q) { const w = words(rule); let was = 0, turn = -1, stood = 0; for (let i = 0; i < q.n; i++) {
      const v = w.take(q.d[i], q.t[i]), want = q.want[i], s = q.since[i]; c.n++; if (i && v !== was) c.turns++; was = v; if (!want && v) c.wrong++;
      if (want) { if (s > 3) { c.late++; if (v === want) c.right++; } if (s > 1) { c.all1++; if (Math.abs(q.d[i]) >= 7 && v !== Math.sign(q.d[i])) c.far++; } if (q.left[i] <= 1.2) { c.end++; if (v === want) c.endRight++; } }
      else if (q.before[i] && s <= 5) { if (q.turn[i] !== turn) { if (turn >= 0) c.stands.push(stood); turn = q.turn[i]; stood = 0; } c.home++; if (v === q.before[i]) { c.old++; stood += POST_S; } }
    } if (turn >= 0) c.stands.push(stood); }
    return c;
  });
  const of = (k, a, b) => S[k].map((c) => pct(c[a], c[b])), two = (a, b) => [0, 1].map((i) => pct(S["steps-12"][i][a] + S["turns-12"][i][a], S["steps-12"][i][b] + S["turns-12"][i][b]));
  return { still: of("still", "wrong", "n"), changes: S.still.map((c) => c.turns / ((c.n * POST_S) / 60)), pitch: of("turns-0", "wrong", "n"), right6: of("steps-6", "right", "late"), right12: of("steps-12", "right", "late"), far: of("steps-12", "far", "all1"), old: two("old", "home"), oldSteps: of("steps-12", "old", "home"), oldTurns: of("turns-12", "old", "home"), stands: [0, 1].map((i) => median([...S["steps-12"][i].stands, ...S["turns-12"][i].stands])), mid: [0, 1].map((i) => mean([...S["steps-12"][i].stands, ...S["turns-12"][i].stands])), end6: of("turns-6", "endRight", "end"), end12: of("turns-12", "endRight", "end") };
}
const says = (s) => `wrong in an unchanged voice ${pair(s.still)} %, ${pair(s.changes)} changes a minute; in turns of pitch alone ${pair(s.pitch)} % | right after 6 % ${pair(s.right6)}, 12 % ${pair(s.right12)} %; 7 % off without it ${pair(s.far)} % | back after 12 %: the old word stands ${pair(s.old)} % of the first 5 s (steps ${pair(s.oldSteps)}, turns ${pair(s.oldTurns)}), median ${pair(s.stands, f2)} s, mean ${pair(s.mid, f2)} | end of a 5 s turn: right after 6 % ${pair(s.end6)}, 12 % ${pair(s.end12)} %`;
const before = "before" in args ? JSON.parse(args.before) : NET_WORDS, base = score(before); console.log(`one step = ${f1(U_PERCENT)} %; readers ${SEXES.map(([, x]) => new Set(rows.filter((r) => r.sex === x).map((r) => r.voice)).size).join(" / ")}\n${"before" in args ? "before" : "the page now"} ${JSON.stringify(before)}: ${says(base)}`);
if ("one" in args) { console.log(`the page's rule ${JSON.stringify(NET_WORDS)}: ${says(score(NET_WORDS))}`); process.exit(0); }
const E = 1e-9, all = []; for (const sayPercent of [3, 3.5, 4, 4.5, 5]) for (const sayMs of [1000, 1500, 2000]) for (const farPercent of [7, 8, 10]) for (const farMs of [300, 500]) for (const backPercent of [2, 3, sayPercent]) for (const backMs of [0, 500, 1000]) for (const backShare of [0, 0.4, 0.5, 0.6, 0.7]) {
  const rule = { sayPercent, sayMs, farPercent, farMs, backPercent, backMs, backShare }, s = score(rule);
  all.push({ rule, s, ok: [s.still.every((v, i) => v <= base.still[i] + E), s.pitch.every((v, i) => v <= base.pitch[i] + 1 + E), s.right6.every((v, i) => v >= base.right6[i] - E) && s.right12.every((v, i) => v >= base.right12[i] - E), s.changes.every((v) => v <= 3), s.far.every((v, i) => v <= Math.max(5, base.far[i]) + E)] });
}
["wrong words", "wrong words with the pitch", "right words", "changes", "far without a word"].forEach((n, i) => console.log(`limit ${i + 1} (${n}): kept by ${all.filter((q) => q.ok[i]).length} of ${all.length}`));
if ("list" in args) writeFileSync(args.list, JSON.stringify({ base, all }));
const able = all.filter((q) => q.ok.every(Boolean)), old = (q) => Math.max(...q.s.old), six = (q) => Math.min(...q.s.right6), least = Math.min(...able.map(old)); let c = able.filter((q) => old(q) <= least + 2); const best = Math.max(...c.map(six));
c = c.filter((q) => six(q) >= best - 1).sort((a, b) => b.rule.sayPercent - a.rule.sayPercent || a.rule.sayMs - b.rule.sayMs || b.rule.farPercent - a.rule.farPercent || a.rule.backShare - b.rule.backShare || old(a) - old(b));
console.log(`all five: ${able.length}; the old word stands ${f1(Math.max(...base.old))} % now, ${f1(least)} % at best`); const line = (q) => console.log(`${q.ok.map((o) => (o ? "+" : "-")).join("")} ${JSON.stringify(q.rule)}: ${says(q.s)}`); c.slice(0, 6).forEach(line);
console.log("the attack's candidates:"); all.filter((q) => q.rule.sayPercent === 3.5 && q.rule.backPercent === 2 && !q.rule.backShare && q.rule.sayMs === 1500 && q.rule.farPercent === 10 && q.rule.farMs === 300).forEach(line);
const gain = Math.max(...base.old) - (c[0] ? old(c[0]) : Infinity); console.log(`chosen: ${gain >= 5 ? JSON.stringify(c[0].rule) : `none is better by 5 points (${f1(gain)}): the page keeps its rule`}`);
