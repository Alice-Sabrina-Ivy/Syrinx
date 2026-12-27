// deciding.mjs — three rules of the resonance readout on people nobody has heard (rules_sets.py, heard by steady.mjs --level): measurements/resonance-rules-prereg-2026-12-23.md.
// Women and men apart. The page's own modules; each rule with the choices before it in them.
//   node scripts/resonance-line/deciding.mjs --rule=own|start|words --bench=<dir of rules_sets.py> --name=decide --raws=<steady.mjs's --raws> [--take=<JSON: the choice, on the second lot of people: half the help and twice the harm are allowed>]
import { readFileSync } from "node:fs";
import path from "node:path";
import { args, CHUNK_S, hintsOf, interval, mean, median, OWN_VOICE, quantile, replay, SEXES, sound, STEP_S, U_PERCENT, WIDE } from "./lib.mjs";
import { createStartMark, NET_START, NET_WORDS } from "../../src/components/startMark.js";
import { isOfNow } from "../../src/resonance-net/asOfNow.js";

const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "-"), f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "-"), pct = (a, b) => (100 * a) / b, pair = (v, f = f1) => v.map((q) => f(q)).join(" / "), sum = (a) => a.reduce((x, y) => x + y, 0), POST_S = 2 * STEP_S, KEYS = ["level", "vad", "p", "net"];
export const list = (set) => JSON.parse(readFileSync(path.join(args.bench, `${args.name}-${set}.json`), "utf8")), hear = (r) => ({ raw: sound(path.join(args.raws, `${r.id}.f32`)), posts: JSON.parse(readFileSync(path.join(args.raws, `${r.id}.posts.json`), "utf8")) });
const REF = { menMedian: 0, womenMedian: 0.01 }; // (one step = 1 %)

/** the worker's posts, 25 a second: [{ t, heard, u (%), now, error (%), entered: how much of the last 40 ms counted }] */
export function posts({ raw, posts: p }, { hints = hintsOf(p) } = {}) {
  const out = [], R = replay(raw, hints, { each: (k, t, snap, heard) => { if (k % 2) out.push({ k, t, heard, u: snap.u === null ? null : snap.u * U_PERCENT, now: isOfNow(snap), error: 100 * (snap.error ?? NaN) }); } });
  for (const q of out) q.entered = !!R[q.k]?.counts;
  return out;
}
/** pieces [stream, from s, to s] behind one another, as one recording */
function splice(pieces) {
  const raws = [], P = Object.fromEntries(KEYS.map((k) => [k, []])); let n = 0;
  for (const [s, from, to] of pieces) { const a = Math.round(from / CHUNK_S), z = Math.min(s.posts.net.length, Math.round(to / CHUNK_S)), raw = s.raw.filter((_, i) => { const c = s.raw[i - (i % WIDE)]; return c >= a && c < z; }); for (let i = 0; i < raw.length; i += WIDE) raw[i] += n - a; raws.push(raw); for (const k of KEYS) P[k].push(...s.posts[k].slice(a, z)); n += z - a; }
  const raw = new Float32Array(sum(raws.map((x) => x.length))); let at = 0; for (const x of raws) { raw.set(x, at); at += x.length; } return { raw, posts: P };
}
const chosen = (rule, words, page) => console.log(`chosen: ${words}${!rule || JSON.stringify(rule) === JSON.stringify(page) ? "" : ` - NOT in the page, which has ${JSON.stringify(page)}`}`);
const W = "take" in args ? 2 : 1, HELP = 1 - 0.25 / W, taken = (L) => (W === 2 ? [JSON.parse(args.take)] : L);
const marks = (ok) => ok.map((q) => (q ? "+" : "-")).join("");

// ---- A. whose voice?
function own() {
  if (!("belowDb" in OWN_VOICE)) throw new Error("the second loudness rule is not in the page: score it at commit c39d2d0");
  const middle = new Map(list("voices").filter((r) => r.kind === "own").map((r) => [r.voice, median(posts(hear(r)).filter((p) => p.now && p.t > 3).map((p) => p.u))]));
  const rows = list("loudness").map((r) => ({ ...r, s: hear(r) })), RULES = { "both rules (the page before)": { belowDb: 12 }, "the pitch line's alone": { belowDb: Infinity } }, all = [];
  for (const r of rows) r.any = posts(r.s, { own: { belowDb: Infinity }, hints: hintsOf(r.s.posts) }); // nobody is refused
  for (const [name, rule] of Object.entries(RULES)) {
    const S = SEXES.map(([, x]) => {
      const Q = rows.filter((r) => r.sex === x).map((r) => ({ ...r, P: posts(r.s, { own: rule }) })), of = (k) => Q.filter((r) => r.kind === k), part = (r, j) => r.P.map((p, i) => ({ ...p, any: r.any[i] })).filter((p) => p.t > r.parts[j][1] && p.t <= r.parts[j][2]);
      const mine = ["acted", "start"].map((kind) => { let could = 0, no = 0, heard = 0, now = 0, off = 0; const parts = [], fresh = { n: 0, off: 0 }; for (const r of of(kind)) r.parts.forEach((_, j) => { const V = part(r, j), H = V.filter((p) => p.heard), m = middle.get(r.voice); could += V.filter((p) => p.any.entered).length; no += V.filter((p) => p.any.entered && !p.entered).length; heard += H.length; const N = H.filter((p) => p.now); now += N.length; off += N.filter((p) => Math.abs(p.u - m) > 5).length; if (H.length * POST_S >= 3) parts.push(N.length / H.length); }); return { refused: pct(no, could), live: pct(now, heard), off: pct(off, now), parts: pct(parts.filter((q) => q < 0.3).length, parts.length), n: parts.length }; });
      const video = [-10, -14, -18].map((db) => { const V = of(`video${db}`), O = V.flatMap((r) => part(r, 1)).filter((p) => p.heard), after = V.flatMap((r) => part(r, 2).filter((p) => p.t <= r.parts[2][1] + 6 && p.heard).map((p) => ({ now: p.now, d: Math.abs(p.u - middle.get(r.voice)) }))); return { shown: pct(O.filter((p) => p.now).length, O.length), back: pct(after.filter((p) => p.now).length, after.length), off: mean(after.filter((p) => p.now).map((p) => p.d)) }; });
      const turns = [-14, -18].map((db) => { const V = of(`turns${db}`), get = (odd) => V.flatMap((r) => r.parts.flatMap((_, j) => (j % 2 === odd && j > 1 ? part(r, j).filter((p) => p.heard).map((p) => ({ now: p.now, d: Math.abs(p.u - middle.get(r.voice)) })) : []))), U = get(0), O = get(1); return { shown: pct(O.filter((p) => p.now).length, O.length), user: pct(U.filter((p) => p.now).length, U.length), off: mean(U.filter((p) => p.now).map((p) => p.d)) }; });
      return { mine, video, turns };
    });
    all.push({ name, S }); const g = (fn, f) => pair(S.map(fn), f);
    console.log(`${name}\n  own voice refused: acted ${g((s) => s.mine[0].refused)} %, after a loud start ${g((s) => s.mine[1].refused)} % | with a value ${g((s) => s.mine[0].live)}, ${g((s) => s.mine[1].live)} % of the heard time | parts with one under 30 % of the time ${g((s) => s.mine[0].parts)}, ${g((s) => s.mine[1].parts)} % (n ${g((s) => s.mine[0].n, String)}; ${g((s) => s.mine[1].n, String)}) | shown over 5 % off ${g((s) => s.mine[0].off)}, ${g((s) => s.mine[1].off)} %\n  another voice shown as the user's, 10, 14, 18 dB softer: ${[0, 1, 2].map((i) => g((s) => s.video[i].shown)).join(", ")} % | the user in the 6 s after: with a value ${[0, 1, 2].map((i) => g((s) => s.video[i].back)).join(", ")} %, off by ${[0, 1, 2].map((i) => g((s) => s.video[i].off, f2)).join(", ")} %\n  in turns of 6 s, 14 and 18 dB softer: the other shown ${[0, 1].map((i) => g((s) => s.turns[i].shown)).join(", ")} %, the user ${[0, 1].map((i) => g((s) => s.turns[i].user)).join(", ")} %, off by ${[0, 1].map((i) => g((s) => s.turns[i].off, f2)).join(", ")} %`);
  }
  const avg = (L, k) => mean(L.map((v) => v[k])), [b, c] = all, each = (fn) => SEXES.every((_, i) => fn(b.S[i], c.S[i])), R = {
    "own voice refused at most half as much, and at most 2 % (acted)": each((p, q) => q.mine[0].refused <= Math.min(2, p.mine[0].refused / 2)),
    "... after a loud start at most half as much": each((p, q) => q.mine[1].refused <= p.mine[1].refused / 2),
    "parts almost without a value: at most half as many (acted)": each((p, q) => q.mine[0].parts <= p.mine[0].parts / 2),
    "what is shown of the user's voice is not more often over 5 % off, + 3 points": each((p, q) => q.mine.every((m, i) => m.off <= p.mine[i].off + 3)),
    "another voice shown, mean of the three: + 20 points at most": each((p, q) => avg(q.video, "shown") <= avg(p.video, "shown") + 20),
    "the user after it: a value at most 2 points less, off by at most 1.5 more": each((p, q) => avg(q.video, "back") >= avg(p.video, "back") - 2 && avg(q.video, "off") <= avg(p.video, "off") + 1.5),
    "the user's own turns: a value at most 2 points less, off by at most 1.5 more": each((p, q) => avg(q.turns, "user") >= avg(p.turns, "user") - 2 && avg(q.turns, "off") <= avg(p.turns, "off") + 1.5),
  };
  for (const [k, ok] of Object.entries(R)) console.log(`${ok ? "+" : "-"} ${k}`); console.log(`chosen: ${Object.values(R).every(Boolean) ? c.name : "nothing changes"}`);
}

// ---- B and C. the start and the words
/** the page's start and words over posts, pressed at `at` -> { sex, speaker, P: [{ t, d (from the start), said, start }] } */
export function press(P, at, to, rule = NET_START, wordRule = NET_WORDS) {
  const m = createStartMark(rule, wordRule), out = []; let set = false, last = null;
  for (const p of P) { if (p.t > to) break; if (!set && p.t > at && last !== null) { m.set(last, "net", 1000 * at); set = true; } if (!p.now) continue; m.hear(p.u, REF, 1000 * p.t); last = p.u; if (set) out.push({ t: p.t, d: p.u - m.value("net"), said: m.said(), start: m.value("net") }); }
  return out;
}
/** own: 62 s of one voice. change(kind, before): `before` s of it, 20 s with the formants 6 (near) or 12 % (far) away, then 15 s of it again */
export function voices() {
  const V = {}; for (const r of list("voices")) (V[r.voice] ??= { voice: r.voice, sex: r.sex })[r.kind] = { ...hear(r), row: r };
  return Object.values(V).map((v) => ({ voice: v.voice, sex: v.sex, own: posts(v.own), change: Object.fromEntries(["near", "far"].map((k) => { const percent = v[k].row.parts[1][3], at = k === "near" ? 18 : 38, back = k === "near" ? 40 : 0; return [k, (before) => ({ percent, at: before, end: before + 20, P: posts(splice([[v.own, at - before, at], [v[k], 3, 23], [v.own, back, back + 15]])) })]; })) }));
}
const NEVER = 20; // s: a change is there for so long
const memo = (fn) => { const m = new Map(); return (k) => { if (!m.has(k)) m.set(k, fn(k)); return m.get(k); }; };
const wrong = (P, from, to) => { const Q = P.filter((p) => p.t > from && p.t <= to); return [Q.filter((p) => p.said).length, Q.length]; }, share = (L) => pct(sum(L.map((q) => q[0])), sum(L.map((q) => q[1])));
/** what is said of a change by `percent` between at and end */
export const after = (P, { percent, at, end }) => { const want = Math.sign(percent), Q = P.filter((p) => p.t > at && p.t <= end), late = Q.filter((p) => p.t > at + 3), far = Q.filter((p) => p.t > at + 1); return { first: (Q.find((p) => p.said === want)?.t ?? at + NEVER) - at, right: [late.filter((p) => p.said === want).length, late.length], far: [far.filter((p) => Math.abs(p.d) >= 7 && p.said !== Math.sign(p.d)).length, far.length] }; };
const people = (L, x) => L.filter((v) => v.sex === x), bySex = (fn) => SEXES.map(([, x], i) => fn(x, i));

/** The amended round (the first one: commit febd22c): its scenes had no change while the start was still listening. */
function start() {
  if (!("grow" in NET_START)) throw new Error("a start that goes on listening is not in the page (nothing passed): score it at commit 672615d");
  const V = voices(), KINDS = ["near", "far"], LATER = [[6, 4], [4, 6], [2, 8]], SOON = [3, 4, 5].flatMap((before) => [1, 2, 3].map((gap) => [gap, before])); for (const v of V) for (const k of KINDS) v.change[k] = memo(v.change[k]);
  const score = (rule) => {
    const say = (scenes) => { const P = KINDS.map((k) => bySex((x) => scenes.flatMap(([gap, before]) => people(V, x).map((v) => { const s = v.change[k](before + gap); return { s, P: press(s.P, before, s.end, rule) }; })).map((q) => ({ ...q, ...after(q.P, q.s) })))), of = (fn) => P.map((v) => v.map(fn)); return { right: of((L) => share(L.map((q) => q.right))), first: of((L) => median(L.map((q) => q.first))), never: of((L) => pct(L.filter((q) => q.first === NEVER).length, L.length)), creep: of((L) => mean(L.flatMap(({ P: Q, s }) => { const a = Q.filter((p) => p.t <= s.at).at(-1), z = Q.at(-1); return a && z ? [(z.start - a.start) * Math.sign(s.percent)] : []; }))) }; };
    return {
      early: bySex((x) => share(people(V, x).flatMap((v) => [3, 4, 5, 6].map((at) => wrong(press(v.own, at, 62, rule), 30, 62))))), late: bySex((x) => share(people(V, x).map((v) => wrong(press(v.own, 20, 62, rule), 30, 62)))), soon: say(SOON), later: say(LATER),
      after: bySex((x) => mean([1, 2, 3, 4].flatMap((gap) => people(V, x).flatMap((v) => { const s = v.change.far(20), P = press(s.P, s.at + gap, s.end, rule), own = s.P.filter((p) => p.now && p.t > s.at + 5 && p.t <= s.end); return P.length && own.length ? [Math.abs(P.at(-1).start - mean(own.map((p) => p.u)))] : []; })))),
    };
  };
  const two = (L, f) => L.map((v) => pair(v, f)).join(", "), said = (q) => `right ${two(q.right)} %, first after ${two(q.first, f2)} s, never ${two(q.never)} %, the start went along by ${two(q.creep, f2)} %`;
  const line = (name, s, ok = []) => console.log(`${marks(ok)} ${name}: wrong words from 30 s on, pressed at 3 to 6 s ${pair(s.early)} %, at 20 s ${pair(s.late)} | a change of 6 and 12 %, 1 to 3 s after a press at 3 to 5 s: ${said(s.soon)} | 2 to 6 s after one at 8 to 4 s: ${said(s.later)} | pressed 1 to 4 s after a change: ${pair(s.after, f2)} % off`);
  console.log(`n ${pair(bySex((x) => people(V, x).length), String)}`); const base = score({ ...NET_START, grow: null }), all = [], no = (s, k, more) => ["soon", "later"].every((w) => s[w][k].every((v, i) => v.every((q, x) => more(q, base[w][k][i][x], i)))); line("the page before", base);
  for (const ms of [5000, 6000, 7000, 8000]) {
    const grow = { ms, percent: 4, outMs: 500 }, s = score({ ...NET_START, grow });
    const ok = [s.early.every((v, i) => v <= 0.8 * base.early[i]), s.late.every((v, i) => v <= base.late[i] + 0.5), no(s, "right", (a, b) => a >= b - 2), no(s, "first", (a, b, k) => a <= b + (k ? 0.2 : 0.5)), no(s, "never", (a, b) => a <= b + 3), no(s, "creep", (a, b) => a <= b + 0.5), s.after.every((v, i) => v <= base.after[i] + 0.2)];
    all.push({ grow, s, ok }); line(JSON.stringify(grow), s, ok);
  }
  const able = all.filter((q) => q.ok.every(Boolean)), worst = (q) => Math.max(...q.s.early.map((v, i) => v / (base.early[i] || 1))), least = Math.min(...able.map(worst)), c = able.filter((q) => worst(q) <= least + 0.03).sort((a, b) => a.grow.ms - b.grow.ms)[0];
  chosen(c?.grow, c ? JSON.stringify(c.grow) : "nothing changes", NET_START.grow);
}

/** startMark.js createStartWords() with a distance that grows with the stated error e (percent): sayPercent, but at least errors times e. Not in the page: no candidate passed. */
function createStartWords({ sayPercent: least, sayMs, farPercent, farMs, backPercent, errors }) {
  let said = 0, last = null, side = 0, sideMs = 0, farMsNow = 0;
  return { take(d, now, e) {
    const sayPercent = Math.max(least, errors * e), dt = last === null ? 0 : Math.min(200, Math.max(0, now - last)), far = Math.abs(d), way = Math.sign(d); last = now;
    if (way !== side) { side = way; sideMs = farMsNow = 0; } else { sideMs = far >= sayPercent ? sideMs + dt : 0; farMsNow = far >= farPercent ? farMsNow + dt : 0; }
    if (said && (way !== said || far < backPercent)) said = 0;
    if (way && way !== said && ((far >= sayPercent && sideMs >= sayMs) || (far >= farPercent && farMsNow >= farMs))) said = way;
    return said;
  } };
}
const BEFORE = { ...NET_WORDS, sayPercent: 4.5, sayMs: 1000, errors: 0 };
function words() {
  const V = voices(), T = { still: V.flatMap((v) => [8, 16, 24].map((at) => ({ sex: v.sex, speaker: v.voice, from: at, to: 62, Q: track(v.own, at, 62) }))), ...Object.fromEntries(["near", "far"].map((k) => [k, V.map((v) => { const s = v.change[k](18); return { sex: v.sex, speaker: v.voice, s, Q: track(s.P, 14, s.end) }; })])) };
  /** the distances of a press, once: the start does not depend on the words */
  function track(P, at, to) { const m = createStartMark(NET_START), out = []; let set = false, last = null; for (const p of P) { if (p.t > to) break; if (!set && p.t > at && last !== null) { m.set(last, "net", 1000 * at); set = true; } if (!p.now) continue; m.hear(p.u, REF, 1000 * p.t); last = p.u; if (set) out.push({ t: p.t, d: p.u - m.value("net"), e: p.error }); } return out; }
  const say = (Q, rule) => { const w = createStartWords(rule); return Q.map((p) => ({ t: p.t, d: p.d, said: w.take(p.d, 1000 * p.t, p.e) })); };
  const score = (rule) => {
    const still = T.still.map((q) => ({ sex: q.sex, speaker: q.speaker, P: say(q.Q, rule) })), of = (k) => T[k].map((q) => ({ sex: q.sex, ...after(say(q.Q, rule), q.s) })), N = of("near"), F = of("far"), both = [N, F];
    return { still: bySex((x) => share(people(still, x).map((q) => wrong(q.P, 0, 99)))), turns: bySex((x) => { const Q = people(still, x).map((q) => q.P); return sum(Q.map((P) => P.filter((p, i) => i && p.said !== P[i - 1].said).length)) / ((sum(Q.map((P) => P.length)) * POST_S) / 60); }), by: still,
      right: both.map((L) => bySex((x) => share(people(L, x).map((q) => q.right)))), first: both.map((L) => bySex((x) => median(people(L, x).map((q) => q.first)))), slow: both.map((L) => bySex((x) => quantile(people(L, x).map((q) => q.first), 0.9))), never: both.map((L) => bySex((x) => pct(people(L, x).filter((q) => q.first === NEVER).length, people(L, x).length))), far: bySex((x) => share(people(F, x).map((q) => q.far))) };
  };
  const line = (name, s, ok = []) => console.log(`${marks(ok)} ${name}: wrong words in one voice ${pair(s.still)} %, ${pair(s.turns)} changes a minute | after 6 and 12 %: right ${s.right.map((v) => pair(v)).join(", ")} %, first after ${s.first.map((v) => pair(v, f2)).join(", ")} s (slowest tenth ${s.slow.map((v) => pair(v)).join(", ")}), never ${s.never.map((v) => pair(v)).join(", ")} % | 7 % off without a word ${pair(s.far)} %`);
  console.log(`n ${pair(bySex((x) => people(V, x).length), String)}`); const base = score(BEFORE), all = []; line("the page before", base);
  for (const [errors, sayPercent, sayMs] of taken([[0, 5, 1000], [0, 4.5, 1500], ...[1.6, 1.7, 1.8, 1.9].flatMap((e) => [4, 4.5].flatMap((p) => [800, 1000].map((ms) => [e, p, ms])))])) {
    const rule = { ...BEFORE, sayPercent, sayMs, errors }, s = score(rule), two = (fn) => [0, 1].every(fn), each = (k, fn) => s[k].every((v, j) => v.every((q, i) => fn(q, base[k][j][i])));
    all.push({ rule, s, ok: [s.still[0] <= HELP * base.still[0] && s.still[1] <= base.still[1] + W - 1, each("right", (a, b) => a >= b - 2 * W), each("first", (a, b) => a <= b + 0.2 * W), each("slow", (a, b) => a <= b + 0.5 * W) && each("never", (a, b) => a <= b + 3 * W), two((i) => s.turns[i] <= Math.min(3, base.turns[i] + 0.2 * W)), two((i) => s.far[i] <= Math.max(5, base.far[i] + W - 1))] });
  }
  ["wrong words", "right words", "first word", "slowest, never", "changes", "far without a word"].forEach((n, i) => W === 1 && console.log(`limit ${i + 1} (${n}): kept by ${all.filter((q) => q.ok[i]).length} of ${all.length}`)); for (const q of all) line(JSON.stringify([q.rule.errors, q.rule.sayPercent, q.rule.sayMs]), q.s, q.ok);
  const able = all.filter((q) => q.ok.every(Boolean)), worst = (q) => q.s.still[0], least = Math.min(...able.map(worst)), c = able.filter((q) => worst(q) <= least + 0.3).sort((a, b) => Math.min(...b.s.right[0]) - Math.min(...a.s.right[0]))[0];
  if (c) for (const [i, [w, x]] of SEXES.entries()) { const g = (s) => { const o = {}; for (const q of people(s.by, x)) (o[q.speaker] ??= []).push(wrong(q.P, 0, 99)); return o; }, a = g(base), b = g(c.s), D = Object.fromEntries(Object.keys(a).map((k) => [k, [[a[k], b[k]]]])); console.log(`${w}: wrong words ${f1(base.still[i])} -> ${f1(c.s.still[i])} %, 90 % interval over people of the difference ${interval(D, (v) => share(v.flatMap((q) => q[1])) - share(v.flatMap((q) => q[0]))).map(f1).join(" .. ")}`); }
  chosen(c?.rule, c ? JSON.stringify(c.rule) : "nothing changes", { ...NET_WORDS, errors: 0 });
}
await { own, start, words }[args.rule]?.();
