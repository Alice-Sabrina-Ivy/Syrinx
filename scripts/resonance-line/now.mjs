// now.mjs — does the row say only what is true of the sound now? The rules of measurements/resonance-now-prereg-2026-12-23.md, B to D, with the page's own modules. Women and men apart.
//   node scripts/resonance-line/now.mjs --rule=says|held --sets=<dir of now_sets.py> --name=choice --raws=<its answers> --out=<dir of sets.py> --row=<dir of readers.py> --own=<answers for both> --steady=<dir of steady.mjs>
//   ... --one     the page's rules alone (the last look: without --out). --nopitch: as if the pitch line never had a pitch
// "NOT in the page" as in row.mjs. What the plan had beside it and nothing came of (B as a share of all the value rests on; C, C2: after a pause) is in commit 57afe25.
import { readFileSync } from "node:fs";
import path from "node:path";
import { args, mean, median, quantile, RETURN, SEXES, sound, U_PERCENT } from "./lib.mjs";
import { blinks, mute, posts, stateOf, steady } from "./row.mjs";
import { createHeld, NET_HELD, NET_ROW } from "../../src/resonance-net/rowState.js";

const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "-"), f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "-"), pct = (a, b) => (100 * a) / b, pair = (v, f = f1) => v.map((q) => f(q)).join(" / "), sum = (a) => a.reduce((x, y) => x + y, 0), POST_S = 0.04, one = "one" in args;
const json = (f) => JSON.parse(readFileSync(f, "utf8"));
const rowsOf = (dir, raws, set, parts = [0]) => parts.flatMap((i) => { try { return json(path.join(dir, `${set}.${i}.json`)); } catch { return []; } }).map((r) => ({ ...r, set, posts: mute(json(path.join(dir, "posts", `${r.id}.json`))), raw: sound(path.join(raws, `${r.id}.f32`)) }));
const W = rowsOf(args.sets, args.raws, `${args.name}-words`), V = rowsOf(args.sets, args.raws, `${args.name}-vowels`), by = (fn) => SEXES.map(([, x]) => fn(x));
const G = args.out ? ["reading", "styles", "creak", "quiet"].flatMap((s) => rowsOf(args.out, args.own, s, [0, 1])).map((r) => ({ ...r, group: r.group === "made creak" ? "made creak" : r.set === "quiet" ? `quiet ${r.down}` : r.set })) : [], T = args.row ? rowsOf(args.row, args.own, "turns") : [];
const truth = new Map(); // the reader's own middle over 90 s, for the turns
if (args.row) for (const r of steady()) if (r.row.kind === "L") truth.set(r.speaker, median(posts(r, PAGE_BEFORE()).filter((p) => p.now && p.t > 8).map((p) => p.u)));
function PAGE_BEFORE() { return { ...RETURN, says: null }; }
const cut = (P, a, z) => P.filter((p) => p.t > a && p.t <= z), CANNOT = new Set(["unclear", "unread"]);
const usual = new Map(W.filter((r) => r.kind === "count").map((r) => [r.speaker, median(posts(r, PAGE_BEFORE()).filter((p) => p.now).map((p) => p.u))]));

/** everything the limits and choices of B and C ask for, with one rule after a pause */
function score(rule) {
  const o = {}, say = stateOf(NET_ROW), kinds = (K, fn) => Object.fromEntries(K.map((k) => [k, fn(k)]));
  const vowels = V.map((r) => { const [, a, z] = r.parts[1], P = cut(posts(r, rule), a + 1, z), home = usual.get(r.speaker), now = P.filter((p) => p.now), e = now.map((p) => (r.percent ? (p.u - home) / r.percent : (p.u - home))); return { sex: r.sex, kind: r.kind, n: P.length, now: now.length, old: r.percent ? e.filter((q) => q < 0.5).length : 0, off: r.percent ? 0 : e.filter((q) => Math.abs(q) > 5).length }; });
  const vowel = (k, x, what) => { const Q = vowels.filter((q) => q.kind === k && q.sex === x); return pct(sum(Q.map((q) => q[what])), sum(Q.map((q) => q.n))); };
  o.old = kinds(["hold-12", "slide-12"], (k) => by((x) => vowel(k, x, "old"))); o.vowelNow = kinds(["hold-0", "slide-0", "hold-12", "slide-12"], (k) => by((x) => vowel(k, x, "now"))); o.vowelOff = kinds(["hold-0", "slide-0"], (k) => by((x) => vowel(k, x, "off")));
  const words = W.filter((r) => r.kind !== "count").map((r) => { const P = posts(r, rule), w = r.parts.filter((p) => p[0] === "word"), Y = cut(P, w[0][1], w.at(-1)[2] + 0.4), IN = Y.filter((p) => w.some(([, a, z]) => p.t > a + 0.15 && p.t <= z + 0.15)), now = IN.filter((p) => p.now), home = usual.get(r.speaker), S = Y.map(say), first = w.findIndex(([, a], i) => Y.some((p) => p.now && p.t > a && p.t <= (w[i + 1]?.[1] ?? 1e9)));
    return { sex: r.sex, kind: r.kind, n: IN.length, now: now.length, none: !now.length, first: first < 0 ? 99 : first + 1, cannot: S.filter((s) => CANNOT.has(s)).length, all: S.length, old: r.percent ? now.filter((p) => (p.u - home) / r.percent < 0.5).length : 0, off: now.filter((p) => Math.abs(p.u - home - r.percent) > 5).length }; });
  const word = (k, fn) => by((x) => fn(words.filter((q) => q.kind === k && q.sex === x))), WK = ["start", "then", "other"], share = (a, b) => (Q) => pct(sum(Q.map((q) => q[a])), sum(Q.map((q) => q[b])));
  o.words = kinds(WK, (k) => ({ n: word(k, (Q) => Q.length), live: word(k, share("now", "n")), none: word(k, (Q) => Q.filter((q) => q.none).length), first: word(k, (Q) => median(Q.map((q) => q.first))), cannot: word(k, share("cannot", "all")), off: word(k, share("off", "now")), old: word(k, share("old", "now")) }));
  if (!G.length) return o;
  const P = new Map(G.map((r) => [r, posts(r, rule)])), group = (g, x) => G.filter((r) => r.group === g && r.sex === x).map((r) => P.get(r)), GK = [...new Set(G.map((r) => r.group))];
  o.live = kinds(GK, (g) => by((x) => { const Q = group(g, x).flat().filter((p) => p.heard); return pct(Q.filter((p) => p.now).length, Q.length); }));
  const rate = (fn, Q) => sum(Q.map((q) => fn(q.map(say)))) / (sum(Q.map((q) => q.length)) * POST_S / 60), times = (S) => S.filter((s, i) => CANNOT.has(s) && !CANNOT.has(S[i - 1])).length;
  o.blink = by((x) => rate(blinks, group("reading", x))); o.cannot = { reading: by((x) => rate(times, group("reading", x))) };
  const TP = T.map((r) => ({ r, P: posts(r, rule) })); o.cannot.turns = by((x) => rate(times, TP.filter((q) => q.r.sex === x).map((q) => q.P)));
  const Q = TP.flatMap(({ r, P }) => r.turns.flatMap((u, j) => { if (!j || u.pause < 1) return []; const Y = cut(P, u.start, u.end), t0 = Y.find((p) => p.heard)?.t; if (t0 === undefined) return []; const now = Y.filter((p) => p.now && p.t <= t0 + 2), want = truth.get(r.speaker) + u.change; return [{ sex: r.sex, same: u.change === r.turns[j - 1].change, off: now.length ? mean(now.map((p) => Math.abs(p.u - want))) : NaN, first: (Y.find((p) => p.now)?.t ?? u.end) - t0 }]; }));
  const off = (same) => by((x) => mean(Q.filter((q) => q.sex === x && q.same === same && Number.isFinite(q.off)).map((q) => q.off))), first = (p) => by((x) => quantile(Q.filter((q) => q.sex === x).map((q) => q.first), p)); o.turns = { other: off(false), same: off(true), mid: first(0.5), late: first(0.9) };
  return o;
}
const says = (o) => [`at the old place ${Object.entries(o.old).map(([k, v]) => `${k} ${pair(v)}`).join(", ")} % | of now in the vowels ${Object.entries(o.vowelNow).map(([k, v]) => `${k} ${pair(v)}`).join(", ")} % (unchanged ones over 5 % off ${Object.values(o.vowelOff).map((v) => pair(v)).join(", ")})`,
  Object.entries(o.words).map(([k, v]) => `words ${k}: n ${pair(v.n, String)}, live inside them ${pair(v.live)} %, first value in word ${pair(v.first, String)}, nobody's ${pair(v.none, String)}, cannot read ${pair(v.cannot)} % of the time, over 5 % off ${pair(v.off)} %${k === "other" ? `, at the old place ${pair(v.old)} %` : ""}`).join(" | "),
  ...(o.live ? [`of now: ${Object.entries(o.live).map(([k, v]) => `${k} ${pair(v)}`).join(", ")} | dim for a moment ${pair(o.blink)} a minute, cannot read ${pair(o.cannot.reading, f2)}, turns ${pair(o.cannot.turns, f2)} | turns: off in another voice ${pair(o.turns.other, f2)}, in the same ${pair(o.turns.same, f2)} %, first value ${pair(o.turns.mid, f2)} s, slowest tenth ${pair(o.turns.late, f2)}`] : [])].join("\n      ");
const name = (r) => `${r.says ? `last ${r.says.lastS} s alone ${r.says.alone} x the limit` : "no rule B"}`;
const line = (q) => console.log(`${(q.ok ?? []).map((v) => (v ? "+" : "-")).join("")} ${name(q.rule)}: ${says(q.o)}`), marked = (q, i) => q.ok[i], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const oldest = (o) => Math.max(...[0, 1].map((i) => mean(Object.values(o.old).map((v) => v[i])))), quietEnough = (o) => o.blink.every((v) => v <= 3), rarely = (o) => [...o.cannot.reading, ...o.cannot.turns].every((v) => v <= 0.5);

function choose(what, cand, limits, order) {
  const base = score(PAGE_BEFORE()); console.log(`one step = ${f1(U_PERCENT)} %; people ${by((x) => usual.size && [...new Set(W.filter((r) => r.sex === x).map((r) => r.speaker))].length).join(" / ")}\nbefore: ${says(base)}`);
  const all = cand.map((rule) => { const o = score(rule); return { rule, o, ok: limits(o, base) }; }); for (const q of all) line(q);
  all[0].ok.forEach((_, i) => console.log(`limit ${i + 1}: kept by ${all.filter((q) => marked(q, i)).length} of ${all.length}`));
  const able = all.filter((q) => q.ok.every(Boolean)); console.log(`all: ${able.length}`); const c = order(able, base); console.log(`chosen: ${c ? name(c.rule) : "none"}${c && what.every((k) => same(c.rule[k], RETURN[k])) ? ", as in the page" : ` - NOT in the page, which has ${name(RETURN)}`}`);
}
function saysRule() {
  const cand = [null]; for (const lastS of [2, 1.5, 1, 3]) for (const alone of [6, 3, 2, 1.5, 1]) cand.push({ lastS, alone });
  const LOST = ["reading", "styles", "creak", "made creak"], lost = (o, b, K) => Math.max(...K.flatMap((k) => b.live[k].map((v, i) => v - o.live[k][i])));
  let page = null; const all = cand.map((r) => ({ ...RETURN, says: r })); page = score({ ...RETURN, says: null });
  choose(["says"], all, (o) => [lost(o, page, LOST) <= 1 && lost(o, page, ["quiet 10", "quiet 14"]) <= 2, quietEnough(o), rarely(o)], (able) => {
    const least = Math.min(...able.map((q) => oldest(q.o))); console.log(`at the old place: without ${f1(oldest(page))} %, at best ${f1(least)} %`); if (least > (2 / 3) * oldest(page)) return able.find((q) => !q.rule.says);
    const near = able.filter((q) => oldest(q.o) <= least + 2), cost = (q) => Math.round(10 * lost(q.o, page, LOST)) / 10, r = (q) => q.rule.says ?? {}; return near.sort((a, b) => cost(a) - cost(b) || (r(b).alone ?? 0) - (r(a).alone ?? 0) || Math.abs(r(a).lastS - 2) - Math.abs(r(b).lastS - 2))[0];
  });
}
/** the row's words during and after the vowels, with the earlier reader's verdict */
function heldScore(rule) {
  const say = stateOf(NET_ROW), R = V.map((r) => { const verdicts = json(path.join(args.raws, `${r.id}.shipped.json`)), held = createHeld(rule), P = posts(r); let i = 0; const S = P.map((p) => { for (; i < verdicts.length && verdicts[i].t <= p.t; i++) held.take(verdicts[i].verdict === "sustained", verdicts[i].t); return say({ ...p, snap: { ...p.snap, verdict: held.is(p.t) ? "sustained" : null, heldAt: held.lastAt() } }); });
    const [, a, z] = r.parts[1], [, b, e] = r.parts[2], M = S.filter((_, k) => P[k].t > a + 0.5 && P[k].t <= z); let short = 0, from = 0; M.forEach((s, k) => { if (k && s !== M[k - 1]) { if (from > 0 && (k - from) * POST_S < 1) short++; from = k; } }); const f = P.findIndex((p, k) => p.t > b && S[k] === "live");
    return { sex: r.sex, kind: r.kind, short, held: M.filter((s) => s === "sustained").length, full: M.filter((s) => s === "live").length, n: M.length, first: f < 0 ? 99 : P[f].t - b, after: S.filter((s, k) => P[k].t > e && P[k].t <= e + 1.5 && s === "live").length }; });
  const of = (k, fn) => by((x) => fn(R.filter((q) => q.kind === k && q.sex === x))), K = ["hold-0", "slide-0", "hold-12", "slide-12"]; return { short: Object.fromEntries(K.map((k) => [k, of(k, (Q) => mean(Q.map((q) => q.short)))])), held: Object.fromEntries(K.map((k) => [k, of(k, (Q) => pct(sum(Q.map((q) => q.held)), sum(Q.map((q) => q.n))))])), full: Object.fromEntries(K.map((k) => [k, of(k, (Q) => pct(sum(Q.map((q) => q.full)), sum(Q.map((q) => q.n))))])), first: by((x) => median(R.filter((q) => q.sex === x && /-0$/.test(q.kind)).map((q) => q.first))) };
}
const heldSays = (o) => `stays under 1 s, per vowel: ${Object.entries(o.short).map(([k, v]) => `${k} ${pair(v, f2)}`).join(", ")} | "needs running speech" ${Object.values(o.held).map((v) => pair(v)).join(", ")} % of the vowel, full strength ${Object.values(o.full).map((v) => pair(v)).join(", ")} % | the counting after it at full strength after ${pair(o.first, f2)} s`;
function held() {
  const inRest = (rule) => ["reading", "styles"].map((g) => by((x) => { let n = 0, is = 0; for (const r of G.filter((q) => q.group === g && q.sex === x)) { const h = createHeld(rule); for (const v of json(path.join(args.own, `${r.id}.shipped.json`))) { h.take(v.verdict === "sustained", v.t); n++; is += h.is(v.t); } } return pct(is, n); }));
  const base = heldScore({ inS: 0, outS: 0 }), all = []; for (const inS of [0, 0.2, 0.4, 0.6]) for (const outS of [0, 0.4, 0.8, 1.2]) { const rule = { inS, outS }, o = heldScore(rule), rest = inRest(rule); all.push({ rule, o, ok: [rest.flat().every((v) => v <= 0.5), o.first.every((v, i) => v <= base.first[i] + 0.3)] }); console.log(`${all.at(-1).ok.map((q) => (q ? "+" : "-")).join("")} in ${inS} s, out ${outS} s: ${heldSays(o)} | in reading ${pair(rest[0], f2)}, styles ${pair(rest[1], f2)} %`); }
  const worst = (q) => Math.max(...[0, 1].map((i) => mean([q.o.short["hold-0"][i], q.o.short["slide-0"][i]]))), able = all.filter((q) => q.ok.every(Boolean)), least = Math.min(...able.map(worst)), c = able.filter((q) => worst(q) <= least + 0.1).sort((a, b) => a.rule.inS + a.rule.outS - b.rule.inS - b.rule.outS || a.rule.outS - b.rule.outS)[0];
  console.log(`fewest ${f2(least)}\nchosen: in ${c.rule.inS} s, out ${c.rule.outS} s${same(c.rule, { ...NET_HELD }) ? ", as in the page" : ` - NOT in the page, which has ${JSON.stringify(NET_HELD)}`}`);
}
if (one) { for (const rule of [PAGE_BEFORE(), RETURN]) line({ rule, o: score(rule) }); console.log(`held: with 0 and 0 ${heldSays(heldScore({ inS: 0, outS: 0 }))}\nthe page ${JSON.stringify(NET_HELD)} ${heldSays(heldScore(NET_HELD))}`); } else ({ says: saysRule, held })[args.rule]();
