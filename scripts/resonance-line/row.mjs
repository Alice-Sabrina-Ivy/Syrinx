// row.mjs — the marker and the words beside the resonance line: the rules of measurements/resonance-row-prereg-2026-12-22.md on the network's answers, with
// the page's own modules (standing.js, rowState.js, resonanceTraceModel.js, startMark.js). Women and men apart. In this order, each with the choices before it
// in the modules (again.sh runs them all; "NOT in the page": put it there and run the ones after it again):
//   node scripts/resonance-line/row.mjs --rule=return|dim|unread|step|start|words|talk --out=<dir of sets.py> --row=<dir of readers.py> --raws=<answers for both> --steady=<dir of steady.mjs>
//   ... --rule=confirm --row=<dir of readers.py> --name=<its --name> --raws=<dir>    the fixed rules on readers nobody has used
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { args, CHUNK_S, interval, mean, median, quantile, replay, RETURN, hintsOf, hopLine, SEXES, sound, STEP_S, streams, U_PERCENT, WIDE } from "./lib.mjs";
import { createOwnVoice } from "../../src/audio/ownVoice.js";
import { isOfNow } from "../../src/resonance-net/asOfNow.js";
import { PLAIN } from "../../src/resonance-net/standing.js";
import { NET_ROW, netRowState } from "../../src/resonance-net/rowState.js";
import { createStartMark, createStartWords, NET_START, NET_WORDS, voiceStretch } from "../../src/components/startMark.js";
import { APART, setApart } from "../../src/components/resonanceTraceModel.js";

const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "-"), f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "-"), sum = (a) => a.reduce((x, y) => x + y, 0), pct = (a, b) => (100 * a) / b;
const POST_S = 2 * STEP_S, AS_BUILT = PLAIN, both = (fn, g = f1) => SEXES.map(([, x]) => g(fn(x))).join(" / "), group = (r) => (r.group === "made creak" ? "made creak" : r.set);
/** --nopitch: as if the pitch line never had a pitch, the widest bound for other pitch weights */
export const mute = (p) => ("nopitch" in args ? { ...p, net: p.net.map(() => [0, 0]) } : p);
export const own = (sets) => streams(args.out, sets).map((r) => ({ ...r, posts: mute(r.posts), raw: sound(path.join(args.raws, `${r.id}.f32`)) }));
export const made = (set) => JSON.parse(readFileSync(path.join(args.row, `${set}.0.json`), "utf8")).map((r) => ({ ...r, set, posts: mute(JSON.parse(readFileSync(path.join(args.row, "posts", `${r.id}.json`), "utf8"))), raw: sound(path.join(args.raws, `${r.id}.f32`)) }));
const chosen = (rule, words, page) => console.log(`chosen: ${words ?? "none"}${!rule ? "" : Object.keys(page).every((k) => rule[k] === undefined || rule[k] === page[k]) ? ", as in the page" : ` - NOT in the page, which has ${JSON.stringify(page)}`}`);
export const steady = () => readdirSync(args.steady).filter((f) => f.endsWith(".posts.json")).map((f) => { const { row, ...posts } = JSON.parse(readFileSync(path.join(args.steady, f), "utf8")); return { id: row.id, row, sex: row.sex, speaker: row.voice, posts: mute(posts), raw: sound(path.join(args.steady, f.replace(".posts.json", ".f32"))) }; });
const join = (a, b) => { const n = a.posts.net.length, raw = new Float32Array(a.raw.length + b.raw.length), P = {}; raw.set(a.raw); for (let i = 0; i < b.raw.length; i += WIDE) { raw.set(b.raw.subarray(i, i + WIDE), a.raw.length + i); raw[a.raw.length + i] += n; } for (const k of ["level", "vad", "p", "net"]) if (a.posts[k] && b.posts[k]) P[k] = [...a.posts[k], ...b.posts[k]]; return { raw, posts: P, at: n * CHUNK_S }; };
const cut = (r, from, to) => { const a = Math.round(from / CHUNK_S), z = Math.round(to / CHUNK_S), raw = r.raw.slice().filter((_, i) => { const c = r.raw[i - (i % WIDE)]; return c >= a && c < z; }); for (let i = 0; i < raw.length; i += WIDE) raw[i] -= a; const P = {}; for (const k of ["level", "vad", "p", "net"]) if (r.posts[k]) P[k] = r.posts[k].slice(a, z); return { raw, posts: P }; };

/** the pitch row's flags per chunk, as the hook (400 ms of hold) and useShownVoice.js make them of the posts */
function flags(posts) {
  const { level, vad, p } = posts, voice = createOwnVoice(); let on = -9, quieterAt = -9, from = null, noneAt = -9;
  return hopLine(posts).map((hz, k) => {
    const t = (k + 1) * CHUNK_S, pitch = hz > 0 && vad[k] !== 0, mine = level ? voice.push(t - 0.0775, level[Math.max(0, k - 3)], pitch) : null;
    if (pitch && mine === false) quieterAt = t; else if (pitch) on = t;
    const voiced = t - on <= 0.4, quieter = !voiced && t - quieterAt < 0.8, heard = p[k] >= 0.55;
    if (!heard || voiced || quieter) from = null; else from ??= t;
    if (from !== null && t - from > 0.4) noneAt = t;
    const noPitch = !voiced && (quieter ? "quieter" : t - noneAt < 0.8);
    return { voiced, holding: t - on <= 5, noPitch, quiet: t - on > 1.05 || !!noPitch };
  });
}
/** the worker's posts, 25 a second, with those flags: [{ t, heard, u (% of formant change), now, flags, snap }] */
export function posts(r, back = RETURN) {
  const F = flags(r.posts), out = [];
  replay(r.raw, hintsOf(r.posts), { back, each: (k, t, snap, heard) => { if (k % 2) out.push({ t, heard, u: snap.u === null ? null : snap.u * U_PERCENT, now: isOfNow(snap), flags: F[Math.min(F.length - 1, r.raw[WIDE * k])], snap }); } });
  return out;
}
export const stateOf = (rule) => (p) => netRowState({ snap: p.snap, ...p.flags }, rule), minutes = (P) => (P.length * POST_S) / 60;
/** how often is it dim for less than 1 s between two stretches at full strength? */
export const blinks = (S) => { let n = 0, from = null; S.forEach((s, i) => { if (s === "live") { if (from !== null && (i - from) * POST_S < 1) n++; from = null; } else if (from === null && i && S[i - 1] === "live") from = i; }); return n; };
const changes = (S) => S.filter((s, i) => i && (s === "live") !== (S[i - 1] === "live")).length;

function back() { // 3. after a pause
  const T = made("turns"), truth = new Map(steady().filter((r) => r.row.kind === "L").map((r) => [r.speaker, median(posts(r, AS_BUILT).filter((p) => p.now && p.t > 8).map((p) => p.u))])), read = own("reading"), video = made("video");
  const cand = [["as built", AS_BUILT]]; for (const awayS of [1, 1.5, 2, 3]) for (const afresh of [false, true]) for (const backS of afresh ? [0, 0.3, 0.5] : [0.3, 0.5]) cand.push([`P ${awayS} s, ${afresh ? "afresh" : "keeps "}, N ${backS}`, { awayS, afresh, backS }]);
  const all = [];
  for (const [name, rule] of cand) {
    const by = { same: [], other: [] };
    for (const r of T) { const P = posts(r, rule); r.turns.forEach((u, j) => { if (!j || u.pause < 1) return; const V = P.filter((p) => p.t > u.start && p.t <= u.end), t0 = V.find((p) => p.heard)?.t; if (t0 === undefined) return; const W = V.filter((p) => p.t <= t0 + 2), shown = W.filter((p) => p.now), want = truth.get(r.speaker) + u.change; by[u.change === r.turns[j - 1].change ? "same" : "other"].push({ sex: r.sex, off: shown.length ? mean(shown.map((p) => Math.abs(p.u - want))) : NaN, first: (V.find((p) => p.now)?.t ?? u.end) - t0, wrong: shown.filter((p) => Math.abs(p.u - want) > 6).length * POST_S }); }); }
    const off = (g, x) => mean(by[g].filter((q) => q.sex === x && Number.isFinite(q.off)).map((q) => q.off)), first = (q, x) => quantile([...by.same, ...by.other].filter((o) => o.sex === x).map((o) => o.first), q);
    const live = (x) => { const P = read.filter((r) => r.sex === x).flatMap((r) => posts(r, rule)); return pct(P.filter((p) => p.now).length, P.filter((p) => p.heard).length); };
    const V = SEXES.map(([, x]) => { let n = 0, min = 0; for (const r of video.filter((q) => q.sex === x)) { const [, a, z] = r.turns[1], P = posts(r, rule).filter((p) => p.t > a && p.t <= z).map(stateOf(NET_ROW)); n += changes(P); min += minutes(P); } return n / min; });
    const row = { name, rule, same: SEXES.map(([, x]) => off("same", x)), other: SEXES.map(([, x]) => off("other", x)), mid: SEXES.map(([, x]) => first(0.5, x)), late: SEXES.map(([, x]) => first(0.9, x)), live: SEXES.map(([, x]) => live(x)), video: V }; all.push(row);
    const w = SEXES.map(([, x]) => mean(by.other.filter((q) => q.sex === x).map((q) => q.wrong))); const base = all[0];
    row.ok = [Math.max(...row.mid) <= 0.7 && Math.max(...row.late) <= 1.5, row.same.every((v, i) => v <= base.same[i] + 0.3), row.live.every((v, i) => v >= base.live[i] - 1)];
    console.log(`${row.ok.map((q) => (q ? "+" : "-")).join("")} ${name.padEnd(26)} off in another voice ${row.other.map(f2).join(" / ")} %, in the same ${row.same.map(f2).join(" / ")} % | over 6 % off for ${w.map(f2).join(" / ")} s after the change | first value ${row.mid.map(f2).join(" / ")} s, slowest tenth ${row.late.map(f2).join(" / ")} | of now in reading ${row.live.map(f1).join(" / ")} % of the voice | video: ${V.map(f1).join(" / ")} changes a minute`);
  }
  const able = all.filter((q) => q.ok.every(Boolean)), worst = (q) => Math.max(...q.other), least = Math.min(...able.map(worst)), size = (q) => (q.rule.afresh ? 100 : 0) - q.rule.awayS + q.rule.backS;
  const c = able.filter((q) => worst(q) <= least + 0.2).sort((a, b) => Math.max(...a.video) - Math.max(...b.video) || size(a) - size(b)); console.log("within 0.2 points of the best:", c.map((q) => q.name).join("; ")); chosen(c[0]?.rule, c[0]?.name, RETURN);
}

function dim() { // 1. when the marker turns dim
  const R = own("reading,creak"), Q = own("quiet"); for (const r of R) r.P = posts(r);
  const after = [14, 18].flatMap((d) => R.filter((r) => r.set === "reading").map((r) => { const q = Q.find((x) => x.speaker === r.speaker && x.down === d), j = join(r, q); return { d, sex: r.sex, P: posts(j), at: j.at }; })), all = [];
  for (const dimS of [0, 0.3, 0.5, 0.8, 1.1]) {
    const say = stateOf({ ...NET_ROW, dimS }), of = (g, x) => R.filter((r) => group(r) === g && r.sex === x);
    const blink = SEXES.map(([, x]) => sum(of("reading", x).map((r) => blinks(r.P.map(say)))) / sum(of("reading", x).map((r) => minutes(r.P))));
    const stands = [14, 18].map((d) => SEXES.map(([, x]) => after.filter((a) => a.d === d && a.sex === x).map((a) => { const T = a.P.filter((p) => p.t > a.at), i = T.findIndex((p) => p.heard), z = T.findIndex((p, k) => k >= i && say(p) !== "live"); return POST_S * ((z < 0 ? T.length : z) - i); })));
    const lost = ["creak", "made creak", "reading"].map((g) => SEXES.map(([, x]) => { const P = of(g, x).flatMap((r) => r.P).filter((p) => p.now); return pct(P.filter((p) => say(p) !== "live").length, P.length); }));
    const ok = [Math.max(...blink) <= 3, Math.max(...stands.flat().map(median)) <= 2, Math.max(...lost[0], ...lost[1]) <= 1]; all.push({ dimS, ok, blink: Math.max(...blink) });
    console.log(`${ok.map((q) => (q ? "+" : "-")).join("")} G ${dimS} s: dim for a moment ${blink.map(f1).join(" / ")} times a minute | after a voice 14 dB softer it stands ${stands[0].map((v) => `${f2(median(v))} (${f1(quantile(v, 0.9))})`).join(" / ")} s, 18 dB ${stands[1].map((v) => `${f2(median(v))} (${f1(quantile(v, 0.9))})`).join(" / ")} (slowest tenth) | of now but dim: real creak ${lost[0].map(f2).join(" / ")}, made ${lost[1].map(f2).join(" / ")}, reading ${lost[2].map(f2).join(" / ")} %`);
  }
  const c = all.find((q) => q.ok.every(Boolean)) ?? all.filter((q) => q.ok[1] && q.ok[2]).sort((a, b) => a.blink - b.blink)[0]; if (c && !c.ok[0]) console.log("limit 1 is missed"); chosen(c && { dimS: c.dimS }, c?.dimS, NET_ROW);
}

function unread() { // 2. "cannot read"
  const R = [...own("reading,styles,creak,quiet"), ...made("turns")]; for (const r of R) r.P = posts(r); const all = [];
  for (const unreadS of [1, 1.5, 2, 3]) {
    const say = stateOf({ ...NET_ROW, unreadS }), bad = (s) => s === "unclear" || s === "unread", times = (g, x) => { const Q = R.filter((r) => group(r) === g && r.sex === x); return sum(Q.map((r) => { const S = r.P.map(say); return S.filter((s, i) => bad(s) && !bad(S[i - 1])).length; })) / sum(Q.map((r) => minutes(r.P))); };
    const soon = SEXES.map(([, x]) => R.filter((r) => r.set === "reading" && r.sex === x).flatMap((r) => { const q = R.find((o) => o.set === "quiet" && o.speaker === r.speaker && o.down === 18), j = join(r, q), P = posts(j).filter((p) => p.t > j.at), i = P.findIndex((p) => p.heard), z = P.findIndex((p, k) => k >= i && bad(say(p))); return z < 0 ? [] : [POST_S * (z - i)]; }));
    const n = ["reading", "turns", "styles", "creak", "made creak"].map((g) => SEXES.map(([, x]) => times(g, x))), ok = Math.max(...n[0], ...n[1]) <= 0.5; all.push({ unreadS, ok });
    console.log(`${ok ? "+" : "-"} U ${unreadS} s: said, times a minute: reading ${n[0].map(f2).join(" / ")}, turns ${n[1].map(f2).join(" / ")}, styles ${n[2].map(f2).join(" / ")}, creak ${n[3].map(f2).join(" / ")}, made creak ${n[4].map(f2).join(" / ")} | in a voice 18 dB softer after ${soon.map((v) => `${f1(median(v))} s (n ${v.length})`).join(" / ")}`);
  }
  const c = all.find((q) => q.ok); chosen(c && { unreadS: c.unreadS }, c?.unreadS, NET_ROW);
}

function step() { // 4. a step in the line
  const R = [...own("reading,styles,creak,same,teacher"), ...made("turns")]; for (const r of R) r.P = posts(r).filter((p) => p.now && p.heard);
  const S = U_PERCENT, moves = (P, J) => { let n = 0, last = -9; P.forEach((p, i) => { for (let j = i - 1; j >= 0 && p.t - P[j].t <= APART.withinMs / 1000 + 1e-9; j--) if (Math.abs(p.u - P[j].u) >= J * S) { if (p.t - last > 0.3) n++; last = p.t; break; } }); return n; };
  /** strokes of 0.4 steps that are drawn although the line parts at J */
  const left = (P, J) => { const Q = [], D = []; let n = 0, last = -1e9; for (const p of P) { Q.push({ time: Math.round(1000 * p.t), x: 0, value: p.u / S }); setApart(Q, { steps: J, withinMs: APART.withinMs }); } Q.forEach((p, i) => { if (!i || p.apart || p.time - Q[i - 1].time > 600) D.length = 0; D.push(p); if (D.some((q) => p.time - q.time <= 120 && Math.abs(p.value - q.value) >= 0.4)) { if (p.time - last > 300) n++; last = p.time; } }); return n; };
  const all = []; for (const J of [0.25, 0.3, 0.4, 0.5, Infinity]) {
    const rate = (fn) => (g, x) => { const Q = R.filter((r) => group(r) === g && r.sex === x); return sum(Q.map((r) => fn(r.P, J))) / sum(Q.map((r) => minutes(r.P))); }, n = ["reading", "styles", "creak"].map((g) => SEXES.map(([, x]) => rate(moves)(g, x))), ok = Math.max(...n.flat()) <= 0.3; all.push({ J, ok });
    console.log(`${ok ? "+" : "-"} J ${J}: parts a minute of line: ${["reading", "styles", "real creak"].map((g, i) => `${g} ${n[i].map(f2).join(" / ")}`).join(", ")} | strokes of 0.4 steps left: ${["same", "teacher", "turns"].map((g) => `${g} ${both((x) => rate(left)(g, x), f2)}`).join(", ")}`);
  }
  const { J } = all.find((q) => q.ok); chosen({ steps: J }, J, APART);
}

export const PRESS = [8, 16, 24, 32, 40];
/** the page's start mark over posts, pressed at `at` -> { start (%), P: the posts after it with d } */
export function pressed(P, at, rule = NET_START, wordRule = NET_WORDS) {
  const m = createStartMark(rule, wordRule), ref = { menMedian: 0, womenMedian: 0.01 }; let set = false, last = null; const out = []; // (one step = 1 %)
  for (const p of P) { if (!set && p.t > at) { m.set(last, "net", 1000 * at); set = true; } if (!p.now) continue; m.hear(p.u, ref, 1000 * p.t); last = p.u; if (set) out.push({ t: p.t, d: p.u - m.value("net"), said: m.said() }); }
  return { start: m.value("net"), P: out };
}
function start() { // 5. the start
  const R = steady(); for (const r of R) r.P = posts(r); const L = R.filter((r) => r.row.kind === "L"), C = R.filter((r) => r.row.kind !== "L"), near = (P, a, z) => mean(P.filter((p) => p.now && p.t > a && p.t <= z).map((p) => p.u)); const all = [];
  const cand = [["mean of 5 s", { ...NET_START, percent: Infinity, wholeMs: 0 }], ["value at the press", { ...NET_START, windowMs: 1, percent: Infinity, wholeMs: 0 }]]; for (const percent of [3, 4, 5, 6]) for (const L of [0, 1, 2, 3]) cand.push([`C ${percent} %, L ${L} s`, { ...NET_START, percent, wholeMs: 1000 * L }]);
  for (const [name, rule] of cand) {
    const off = (Q, at, a, z) => SEXES.map(([, x]) => mean(Q.filter((r) => r.sex === x).map((r) => Math.abs(pressed(r.P, at, rule).start - near(r.P, a, z))).filter(Number.isFinite)));
    const after = [1, 2, 3, 4, 6].map((s) => off(C, 24 + s, 29, 48)), before = [21, 22, 23].map((s) => off(C, s, 4, 24)), still = PRESS.map((s) => off(L, s, s, s + 40)), avg = (A) => [0, 1].map((i) => mean(A.map((q) => q[i])));
    const q = { name, rule, after: avg(after), before: avg(before), still: avg(still) }; all.push(q); q.ok = [q.still.every((v, i) => v <= all[0].still[i] + 0.2), q.before.every((v, i) => v <= all[0].before[i] + 0.5)];
    console.log(`${q.ok.map((o) => (o ? "+" : "-")).join("")} ${name.padEnd(19)} off by ${q.after.map(f2).join(" / ")} % after a change (pressed ${[1, 2, 3, 4, 6].map((s, i) => `${s} s: ${after[i].map(f1).join(" / ")}`).join(", ")}) | in one voice ${q.still.map(f2).join(" / ")} | just before a change ${q.before.map(f2).join(" / ")}`);
  }
  const able = all.filter((q) => q.ok.every(Boolean)), least = Math.min(...able.map((q) => Math.max(...q.after))), c = able.filter((q) => Math.max(...q.after) <= least + 0.2).sort((a, b) => a.rule.wholeMs - b.rule.wholeMs || b.rule.percent - a.rule.percent); chosen(c[0]?.rule, c[0]?.name, NET_START);
}

/** every press as the distances from its start: [{ sex, speaker, t: [], d: [] }], fast to run a word rule over */
const track = (r, at, from, to) => { const { P } = pressed(r.P, at), Q = P.filter((p) => p.t <= to); return { sex: r.sex, speaker: r.speaker, at, from, up: r.up, t: Q.map((p) => p.t), d: Q.map((p) => p.d) }; };
const run = ({ t, d }, rule) => { const w = createStartWords(rule); return t.map((s, i) => w.take(d[i], 1000 * s)); };
function wordScore(rule, { still, said, home }) {
  const out = { still: {}, said: {} };
  for (const [k, T] of Object.entries(still)) out.still[k] = SEXES.map(([, x]) => { let n = 0, bad = 0, turns = 0; const by = {}; for (const q of T.filter((o) => o.sex === x)) { const w = run(q, rule); let b = 0, c = 0; w.forEach((v, i) => { if (v) b++; if (i && v !== w[i - 1]) c++; }); n += w.length; bad += b; turns += c; (by[q.speaker] ??= []).push([b, w.length]); } return { wrong: pct(bad, n), changes: turns / ((n * POST_S) / 60), by }; });
  for (const [k, T] of Object.entries(said)) out.said[k] = SEXES.map(([, x]) => { let n = 0, right = 0, far = 0, all = 0; const first = []; for (const q of T.filter((o) => o.sex === x)) { const w = run(q, rule), want = q.up ? 1 : -1; let f = Infinity; w.forEach((v, i) => { const t = q.t[i]; if (t <= q.from) return; if (v === want && f === Infinity) f = t - q.from; if (t > q.from + 1) { all++; if (Math.abs(q.d[i]) >= 7 && v !== Math.sign(q.d[i])) far++; } if (t > q.from + 3) { n++; if (v === want) right++; } }); first.push(f); } return { right: pct(right, n), far: pct(far, all), first: median(first) }; });
  out.home = SEXES.map(([, x]) => { let n = 0, right = 0; const first = []; for (const q of home.filter((o) => o.sex === x)) { const w = run(q, rule); let f = Infinity; w.forEach((v, i) => { const t = q.t[i]; if (t <= q.from) return; if (v === 0 && f === Infinity) f = t - q.from; if (t > q.from + 3) { n++; if (v === 0) right++; } }); first.push(f); } return { right: pct(right, n), first: median(first) }; });
  return out;
}
const sayWords = (s) => `${Object.entries(s.still).map(([k, v]) => `${k}: wrong words ${v.map((q) => f1(q.wrong)).join(" / ")} %, ${v.map((q) => f1(q.changes)).join(" / ")} changes a minute`).join(" | ")}${Object.entries(s.said).map(([k, v]) => ` | after ${k} %: right ${v.map((q) => f1(q.right)).join(" / ")} %, first ${v.map((q) => f1(q.first)).join(" / ")} s, 7 % off without it ${v.map((q) => f1(q.far)).join(" / ")} %`).join("")} | back: right ${s.home.map((q) => f1(q.right)).join(" / ")} %, first ${s.home.map((q) => f1(q.first)).join(" / ")} s`;
function words() { // 6.
  const R = steady(), N = made("fresh"), L = R.filter((r) => r.row.kind === "L"), C = R.filter((r) => r.row.kind !== "L"), by = new Map(L.map((r) => [r.speaker, r])); for (const r of [...R, ...N]) r.P = posts(r); for (const r of C) r.up = r.row.steps[1][1] > 0;
  const size = (r) => (Math.abs(r.row.steps[1][1]) > 8 ? 12 : 6), stills = (Q) => Q.flatMap((r) => PRESS.map((p) => track(r, p, p, p + 40)));
  const T = { still: { steady: stills(L), fresh: stills(N) }, said: Object.fromEntries([6, 12].map((z) => [z, C.filter((r) => size(r) === z).map((r) => track(r, 20, 24, 1e9))])), home: C.filter((r) => size(r) === 12).map((r) => { const j = join(r, cut(by.get(r.speaker), 2, 24)); return track({ ...r, P: posts(j) }, 20, j.at, 1e9); }) };
  console.log(`n ${both((x) => L.filter((r) => r.sex === x).length, String)} and ${both((x) => N.filter((r) => r.sex === x).length, String)} readers`);
  const show = (name, rule) => { const s = wordScore(rule, T); console.log(`${name}: ${sayWords(s)}`); return s; }; show("as built", { sayPercent: 3.5, sayMs: 2000, farPercent: Infinity, farMs: 0, backPercent: 3.5, backMs: 2000 }); if ("one" in args) return show("in the page", NET_WORDS);
  const all = []; for (const sayPercent of [4, 4.5, 5, 5.5, 6]) for (const sayMs of [1000, 1500, 2000]) for (const farPercent of [7, 8, 10]) for (const farMs of [300, 500]) for (const backPercent of [2, 3, sayPercent]) for (const backMs of [0, 500, 1000]) {
    const rule = { sayPercent, sayMs, farPercent, farMs, backPercent, backMs }, s = wordScore(rule, T), S = Object.values(s.still).flat();
    all.push({ rule, s, six: Math.min(...s.said[6].map((q) => q.right)), ok: [S.every((q) => q.wrong <= 10), S.every((q) => q.changes <= 3), s.said[12].every((q) => q.right >= 90), s.said[12].every((q) => q.far <= 5), s.home.every((q) => q.first <= 3 && q.right >= 75)] });
  }
  const names = "wrong words,changes,right after 12 %,far without a word,back".split(","); names.forEach((n, i) => console.log(`limit ${i + 1} (${n}): kept by ${all.filter((q) => q.ok[i]).length} of ${all.length}`));
  let able = all.filter((q) => q.ok.every(Boolean)); console.log(`all five: ${able.length}`); if (!able.length) { able = all.filter((q) => q.ok[0] && q.ok[1] && q.ok[2]); const miss = (q) => Math.max(...q.s.said[12].map((v) => v.far / 5), ...q.s.home.map((v) => Math.max(v.first / 3, 75 / v.right))), least = Math.min(...able.map(miss)); able = able.filter((q) => miss(q) <= least + 0.01); }
  const best = Math.max(...able.map((q) => q.six)), c = able.filter((q) => q.six >= best - 2).sort((a, b) => b.rule.sayPercent - a.rule.sayPercent || a.rule.sayMs - b.rule.sayMs || a.rule.backPercent - b.rule.backPercent || b.rule.farPercent - a.rule.farPercent || a.rule.farMs - b.rule.farMs || a.rule.backMs - b.rule.backMs);
  for (const q of c.slice(0, 5)) console.log(JSON.stringify(q.rule), q.ok.map((o) => (o ? "+" : "-")).join(""), sayWords(q.s)); chosen(c[0]?.rule, JSON.stringify(c[0]?.rule), NET_WORDS);
}

function talk() { // 8. "keep talking…" before a first value
  const R = [...own("reading,styles,creak"), ...made("turns")]; for (const r of R) r.P = posts(r); const all = [];
  for (const talkS of [0.5, 0.75, 1, 1.5]) {
    const n = SEXES.map(([, x]) => { let first = 0, said = 0, flash = 0; const long = []; for (const r of R.filter((q) => q.sex === x)) { let from = null, none = true; for (const p of r.P) { const s = netRowState({ snap: p.snap, ...p.flags }, { ...NET_ROW, talkS });
      if (s === "warming") from ??= p.t; else { if (s === "live" && none) { first++; if (from !== null) { said++; long.push(p.t - from); if (p.t - from < 0.5) flash++; } } from = null; } none = s === "live" ? false : none || p.snap.u === null || p.snap.goneS > 5; } } return { first, said: pct(said, first), flash: pct(flash, first), long: median(long) }; });
    all.push({ talkS, ok: n.every((q) => q.flash <= 10) }); console.log(`${all.at(-1).ok ? "+" : "-"} W ${talkS} s: ${n.map((q) => q.first).join(" / ")} first values, the words before ${n.map((q) => f1(q.said)).join(" / ")} % of them (middle ${n.map((q) => f2(q.long)).join(" / ")} s), a flash ${n.map((q) => f1(q.flash)).join(" / ")} %`);
  }
  const { talkS } = all.find((q) => q.ok) ?? all.at(-1); chosen({ talkS }, `${talkS} s`, NET_ROW);
}

function confirm() { // once, with everything fixed
  const N = made(args.name), S = made(`${args.name}-swap`); for (const r of [...N, ...S]) r.P = posts(r); const stills = N.flatMap((r) => PRESS.map((p) => track(r, p, p, p + 40)));
  const part = (r, k) => r.turns[k], T = { still: { [args.name]: stills }, said: { 12: S.map((r) => ({ ...track(r, 20, part(r, 1)[1], part(r, 1)[2]), up: true })) }, home: S.map((r) => track(r, 20, part(r, 2)[1], part(r, 2)[2])) }, s = wordScore(NET_WORDS, T); console.log(`n ${both((x) => N.filter((r) => r.sex === x).length, String)}, in two voices ${both((x) => S.filter((r) => r.sex === x).length, String)}\n${sayWords(s)}`);
  for (const [i, [w]] of SEXES.entries()) { const g = s.still[args.name][i].by, c = interval(Object.fromEntries(Object.entries(g).map(([k, v]) => [k, [[sum(v.map((q) => q[0])), sum(v.map((q) => q[1]))]]])), (v) => pct(sum(v.map((q) => q[0])), sum(v.map((q) => q[1])))); console.log(`${w}: 90 % interval over people of the wrong words ${c.map(f1).join(" .. ")} %, over a quarter of the time ${Object.values(g).filter((v) => sum(v.map((q) => q[0])) > sum(v.map((q) => q[1])) / 4).length} people`); }
  const say = stateOf(NET_ROW); console.log(`dim for a moment ${both((x) => sum(N.filter((r) => r.sex === x).map((r) => blinks(r.P.map(say)))) / sum(N.filter((r) => r.sex === x).map((r) => minutes(r.P))))} times a minute`);
  for (const a of [1, 2, 4, 6]) console.log(`pressed ${a} s after the change: wrong words ${both((x) => { const V = S.filter((r) => r.sex === x).map((r) => { const [, from, to] = part(r, 1), P = pressed(r.P, from + a).P.filter((p) => p.t <= to); return [P.filter((p) => p.said).length, P.length]; }); return pct(sum(V.map((v) => v[0])), sum(V.map((v) => v[1]))); })} % of the rest of the turn`);
}

await { return: back, dim, unread, step, start, words, talk, confirm }[args.rule]?.(); // (none: imported)
