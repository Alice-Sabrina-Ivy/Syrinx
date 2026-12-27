// rough.mjs — a second, looser reading beside the resonance line's: how far off are the values it adds, what do they give and what do they cost? The page's own modules on the answers
// of rough_sets.py's (and rough_more.py's) streams. measurements/resonance-rough-prereg-2026-12-26.md, and with --plan=2 resonance-rough-2-prereg-2026-12-26.md
//   node scripts/resonance-line/rough.mjs --raws=<dir of steady.mjs --level> --sets=<rows.json,..> [--pages=<out of closed-check/replay.mjs>] [--only=0.1] [--stay=0.3] [--live] [--proof] [--json=<file>]
//                                       [--plan=2] [--marker=<dirs of the live version's rows, closed-check/page.mjs>] [--plant=flicker|swap]
// --only: these limits alone; --stay: shortest stay (s); --live: only readers who gave no error constants; --proof: is every moment at full strength as it is without the looser reading?
// --marker: how far off the live version's marker is on the same streams; --plant: a fault that the second plan's conditions must see (a rough value that comes and goes every .3 s; +10 and +20 % exchanged)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { deserialize } from "node:v8";
import { args, constants, interval as spread, median, quantile, scale, SEXES, sound, STEP_S, U_PERCENT, WIDE } from "./lib.mjs";
import { posts as postsOf, stateOf } from "./row.mjs";
import { dotOpacity } from "../../src/components/cueStripModel.js";
import { NET_ROW, voiceThere } from "../../src/resonance-net/rowState.js";
import { RETURN } from "../../src/resonance-net/standing.js";

const POST_S = 2 * STEP_S, HIDE = constants.hide, state = stateOf(NET_ROW), rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length), share = (a, f) => (100 * a.filter(f).length) / a.length;
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "-"), f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "-"), pair = (fn, g = f1) => SEXES.map(([, x]) => g(fn(x))).join(" / ");
/** 90 % over the people who have any */
const interval = (g, ...a) => spread(Object.fromEntries(Object.entries(g).filter(([, v]) => v.length)), ...a);
const rows = args.sets.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8"))).filter((r) => !("live" in args) || r.live || r.set === "nobody");

/** what the network says of a reader's whole recording, by its information: the true place, in percent from the typical man's */
function placeOf(raw) { let A = 0, K = 0; const { ranges: [v, a], gain } = constants; for (let i = 0; i < raw.length; i += WIDE) { const w = Math.exp(Math.min(a[1], Math.max(a[0], raw[i + 2]))); K += w; A += w * gain * Math.min(v[1], Math.max(v[0], raw[i + 1])); } return 100 * (A / K - scale.menMedian); }
const file = (r, ext) => path.join(args.raws, `${r.id}.${ext}`), place = new Map(rows.filter((r) => r.set === "clean").map((r) => [r.speaker, placeOf(sound(file(r, "f32")))]));
/** the live version's marker: [[s, % on its own scale or null]], every one it shows, a dimmed one too */
function markerOf(id) { const f = (args.marker ?? "").split(",").filter(Boolean).map((d) => path.join(d, `${id}.row.json`)).find(existsSync); if (!f) return null; const { per, t, u, a } = JSON.parse(readFileSync(f, "utf8")); return t.map((v, i) => [v / 1000, a[i] > 0 && u[i] !== null ? u[i] * per : null]); }
const S = rows.filter((r) => r.set !== "clean").map((r) => {
  const { level, vad, p, net } = JSON.parse(readFileSync(file(r, "posts.json"), "utf8")), page = args.pages && path.join(args.pages, `${r.id}.page`);
  return { ...r, posts: { level, vad, p, net }, raw: sound(file(r, "f32")), home: place.get(r.speaker) ?? null, marker: markerOf(r.id), held: page && existsSync(page) ? deserialize(readFileSync(page)).shown.filter(([, s]) => s?.reader === "net").map(([, s]) => [s.t, s.verdict, s.heldAt]) : null };
});

/** every post with its state and the value on the screen (% from the typical man), the verdict of the whole page put in */
function shown(r, rough) {
  let j = -1; const P = postsOf(r, { ...RETURN, rough });
  for (const p of P) {
    if (r.held) { while (j + 1 < r.held.length && r.held[j + 1][0] <= p.t + 1e-6) j++; if (j >= 0) { p.snap.verdict = r.held[j][1]; p.snap.heldAt = r.held[j][2]; } }
    p.state = state(p); p.voice = p.heard && voiceThere(p.flags); p.full = p.state === "live"; p.rough = p.state === "rough"; p.has = p.full || p.rough;
    if (rough && args.plant === "flicker" && p.rough && Math.floor(p.t / 0.3) % 2) { p.rough = p.has = false; p.state = "unread"; }
    p.value = p.full ? p.u : p.rough ? p.snap.rough.u * U_PERCENT : null; if (p.rough) { p.limit = 100 * p.snap.limit; p.stated = 100 * p.snap.stated; }
  }
  return P;
}
const within = (P, [a, b], after = 0) => P.filter((p) => p.t > a && p.t <= b + after), minutes = (P) => (P.length * POST_S) / 60;
/** stretches of posts one after the other for which f holds, s each */
function stretches(P, f) { const out = []; let n = 0; for (const p of P) if (f(p)) n++; else if (n) { out.push(n * POST_S); n = 0; } if (n) out.push(n * POST_S); return out; }

function measure(r, rough) {
  const P = shown(r, rough), o = { r }; o.all = P;
  if (r.b) {
    const [b0, b1] = r.b, B = within(P, [b0, b1], 0.5), V = B.filter((p) => p.voice), start = r.a ? P.findLast((p) => p.full && p.t <= b0)?.u ?? null : null, truth = r.home === null ? null : r.home + r.percent;
    Object.assign(o, { B, V, start, truth });
    o.gapS = Math.max(0, ...stretches(V, (p) => !p.has)); o.firstS = (B.find((p) => p.has && p.snap.quietS <= 0.65 && p.t > b0 + 0.6)?.t ?? b1) - b0;
    const kind = (p) => (p.full ? "f" : p.rough ? "r" : "n"); o.turns = B.filter((p, i) => i && kind(p) !== kind(B[i - 1])).length; o.shorts = stretches(B, (p) => p.rough).filter((s) => s < 1).length; o.cut = B.at(-1)?.rough && B.slice(-Math.round(1 / POST_S)).some((p) => !p.rough) ? 1 : 0; // cut: it goes on when the recording ends
    const strength = B.map((p) => dotOpacity(p.state) ?? 0); o.dims = strength.filter((v, i) => i && v !== strength[i - 1]).length; o.pale = stretches(strength, (v) => v > 0 && v < 1).filter((s) => s < 1).length;
    if (truth !== null) { for (const p of B) if (p.has) p.off = p.value - truth; if (start !== null && r.percent) for (const p of B) if (p.has) p.right = (p.value - start) * r.percent > 0; }
    const moved = (what) => { const d = []; for (let i = 25; i < B.length; i++) if (B.slice(i - 25, i + 1).every((p) => p[what])) d.push(B[i].value - B[i - 25].value); return d; };
    if (!r.percent) { o.movedRough = moved("rough"); o.movedFull = moved("full"); }
  }
  return o;
}

/** the second plan, instead of 6: how often a marker's strength changes and how often it is pale for under 1 s, beside the same streams without the rule (M0); and 8: does one word again and again rise with the formants? */
function second(M, M0) {
  const out = {}, before = new Map(M0.map((o) => [o.r.id, o])), sum = (L, f) => L.reduce((s, o) => s + f(o), 0), of = (set, x) => M.filter((o) => o.r.set === set && o.r.sex === x), rate = (L, what) => sum(L, (o) => o[what]) / sum(L, (o) => minutes(o.V));
  const people = (L, f) => { const g = {}; for (const o of L) (g[o.r.speaker] ??= []).push(o); return interval(g, f); };
  for (const [k, what, times] of [["6a strength changes a minute", "dims", 1], ["6b pale for under 1 s, a minute", "pale", 1.1]]) for (const set of ["voices", "meow"]) {
    const with_ = (L) => rate(L, what), without = (L) => rate(L.map((o) => before.get(o.r.id)), what), q = SEXES.map(([, x]) => [with_(of(set, x)), without(of(set, x))]);
    out[`${k}, ${set}`] = q.map(([a, b]) => `${f2(a)} (now ${f2(b)})`); out[`${k}, ${set} ok`] = q.every(([a, b]) => a <= times * b + 1e-9); out[`${k}, ${set} over people`] = SEXES.map(([, x]) => people(of(set, x), (L) => with_(L) / without(L)));
  }
  const swap = (d) => (args.plant === "swap" && d ? 30 - d : d), rises = (kinds, x) => { const by = {}; for (const o of of("meow", x).filter((q) => kinds.includes(q.r.kind))) { const v = o.B.filter((p) => p.has).map((p) => p.value); if (v.length) (by[`${o.r.speaker} ${o.r.kind}`] ??= { speaker: o.r.speaker })[swap(o.r.percent)] = median(v); } return Object.values(by); };
  const up = (L, a, b) => { const q = L.filter((v) => a in v && b in v); return [share(q, (v) => v[b] > v[a]), q.length]; };
  for (const [name, kinds, judged] of [["one word, or two in turn", ["meow1", "meow2"], true], ["one word alone", ["meow1"]], ["two in turn alone", ["meow2"]]]) for (const [a, b] of [[0, 10], [10, 20]]) {
    const q = SEXES.map(([, x]) => up(rises(kinds, x), a, b)), k = `8 rises from ${a} to +${b} %, % of readers, ${name}`; out[k] = q.map(([v, n]) => `${f1(v)} (n ${n})`); if (judged) out[`${k} ok`] = q.every(([v]) => v >= 80);
    out[`${k} over people`] = SEXES.map(([, x]) => { const g = {}; for (const v of rises(kinds, x)) (g[v.speaker] ??= []).push(v); return interval(g, (L) => up(L, a, b)[0]); });
  }
  return out;
}

const conditionsOf = (M) => {
  const pick = (set, x, f = () => true) => M.filter((o) => o.r.set === set && (x === null || o.r.sex === x) && f(o.r)), rough = (L) => L.flatMap((o) => o.B.filter((p) => p.rough)), sum = (L, f) => L.reduce((s, o) => s + f(o), 0);
  const out = {}; const say = (k, fn, ok) => { out[k] = SEXES.map(([, x]) => fn(x)); out[`${k} ok`] = out[k].every(ok); };
  say("1 real / stated", (x) => { const R = rough(pick("voices", x)); return R.length ? rms(R.map((p) => p.off)) / rms(R.map((p) => p.stated)) : 0; }, (v) => v <= 1.3);
  say("2 more than 15 % off, %", (x) => { const R = rough(pick("voices", x)); return R.length ? share(R, (p) => Math.abs(p.off) > 15) : 0; }, (v) => v <= 10);
  say("3 right side at 12 %, %", (x) => share(rough(pick("voices", x, (r) => Math.abs(r.percent) === 12)).filter((p) => "right" in p), (p) => p.right), (v) => v >= 90);
  const quiet = (alone) => { const L = pick("nobody", null, (r) => !r.a === alone); return (100 * sum(L, (o) => o.B.filter((p) => p.rough).length)) / sum(L, (o) => o.B.length); };
  out["4 nobody, alone / after a reader, %"] = [quiet(true), quiet(false)]; out["4 nobody, alone / after a reader, % ok"] = out["4 nobody, alone / after a reader, %"].every((v) => !(v > 1));
  say("5 meow +20 above 0, % of readers", (x) => { const by = {}; for (const o of pick("meow", x)) { const v = o.B.filter((p) => p.has).map((p) => p.value); if (v.length) (by[o.r.speaker + o.r.kind] ??= {})[o.r.percent] = median(v); } const L = Object.values(by).filter((q) => 0 in q && 20 in q); return share(L, (q) => q[20] > q[0]); }, (v) => v >= 90);
  for (const s of ["voices", "meow"]) say(`6 rough under 1 s, a minute of voice, ${s}`, (x) => { const L = pick(s, x); return sum(L, (o) => o.shorts) / sum(L, (o) => minutes(o.V)); }, (v) => v <= 3);
  say("7 change over 1 s, rough / full", (x) => { const L = pick("voices", x, (r) => !r.percent); return rms(L.flatMap((o) => o.movedRough)) / rms(L.flatMap((o) => o.movedFull)); }, (v) => !(v > 2));
  return out;
};

const CANDIDATES = [["now", null]]; for (const L of [0.07, 0.08, 0.1, 0.12]) for (const slower of [1, 2]) CANDIDATES.push([`${L} ${slower === 1 ? "plain" : "slower"}`, { times: L / HIDE, slower, stayS: Number(args.stay ?? 0) }]);
const chosen = CANDIDATES.filter(([n]) => n === "now" || !args.only || args.only.split(",").some((v) => n === v || n.startsWith(`${v} `)));

if ("proof" in args) {
  let posts = 0, full = 0; const bad = {}; for (const [name, c] of chosen.slice(1)) { bad[name] = 0; for (const r of S) { const A = shown(r, null), B = shown(r, c); A.forEach((a, i) => { const b = B[i]; if (name === chosen[1][0]) { posts++; full += a.full; } if (a.full !== b.full || (a.full && a.snap.u !== b.snap.u) || a.snap.goneS !== b.snap.goneS || a.now !== b.now || a.snap.u !== b.snap.u || a.snap.heardS !== b.snap.heardS || a.snap.softS !== b.snap.softS) bad[name]++; }); } }
  console.log(`full strength with and without the looser reading: ${posts} posts, ${full} of them full; that differ: ${JSON.stringify(bad)}`); process.exit(0);
}
let M0 = null; const keep = {}, KINDS = [...new Set(S.map((r) => `${r.set}|${r.kind}`))];
for (const [name, c] of chosen) {
  const M = S.map((r) => measure(r, c)); M0 ??= M; const of = (set, kind, x) => M.filter((o) => o.r.set === set && (!kind || o.r.kind === kind) && (!x || o.r.sex === x)), R = (L) => L.flatMap((o) => o.B.filter((p) => p.rough)); keep[name] = {};
  console.log(`\n=== ${name}${c?.stayS ? `, shortest stay ${c.stayS} s` : ""}  (women / men)`);
  if (c) {
    const K = conditionsOf(M), two = args.plan === "2"; if (two) { for (const k of Object.keys(K)) if (/^6.* ok$/.test(k)) delete K[k]; Object.assign(K, second(M, M0)); } keep[name].conditions = K;
    for (const [k, v] of Object.entries(K)) if (!/ ok$| over people$/.test(k)) console.log(`  ${!(`${k} ok` in K) ? "    " : K[`${k} ok`] ? "ok  " : "MISS"} ${k}: ${v.map((q) => (typeof q === "string" ? q : f2(q))).join(" / ")}${K[`${k} over people`] ? `; 90 % over people${k[0] === "6" ? ", times now" : ""} ${K[`${k} over people`].map((q) => q.map(k[0] === "6" ? f2 : f1).join("-")).join(" / ")}` : ""}`);
    if (two) { const missed = Object.entries(K).filter(([k, v]) => k.endsWith(" ok") && !v).map(([k]) => k.slice(0, 2).trim()); console.log(`  ${missed.length ? `misses ${[...new Set(missed)].join(", ")}` : "HOLDS ALL"}`); }
    const ci = (set, f, stat) => pair((x) => { const g = {}; for (const o of of(set, null, x)) (g[o.r.speaker] ??= []).push(...R([o]).filter(f)); return interval(g, stat); }, (v) => v.map(f2).join("-"));
    if (S.some((r) => r.set === "voices")) console.log(`  90 % over people: real / stated ${ci("voices", () => true, (L) => rms(L.map((p) => p.off)) / rms(L.map((p) => p.stated)))}; more than 15 % off ${ci("voices", () => true, (L) => share(L, (p) => Math.abs(p.off) > 15))}; right side at 12 % ${pair((x) => { const g = {}; for (const o of of("voices", null, x)) if (Math.abs(o.r.percent) === 12) (g[o.r.speaker] ??= []).push(...R([o]).filter((p) => "right" in p)); return interval(g, (L) => share(L, (p) => p.right)); }, (v) => v.map(f1).join("-"))}`);
    if (S.some((r) => r.set === "meow")) for (const w of ["meow1", "meow2"]) { const L = SEXES.map(([, x]) => R(of("meow", w, x))), over = (x) => { const g = {}; for (const o of of("meow", w, x)) (g[o.r.speaker] ??= []).push(...R([o])); return interval(g, (q) => share(q, (p) => Math.abs(p.off) > 15)); }; console.log(`  ${w}, rough: ${L.map((q) => f1(minutes(q))).join(" / ")} min, more than 15 % off ${L.map((q) => f1(share(q, (p) => Math.abs(p.off) > 15))).join(" / ")} % (90 % over people ${pair(over, (v) => v.map(f1).join("-"))}), more than 8 % off ${L.map((q) => f1(share(q, (p) => Math.abs(p.off) > 8))).join(" / ")} %`); }
    if (S.some((r) => r.set === "voices") && args.plan === "2") { const g = (set, f, take) => (x) => { const q = {}; for (const o of of(set, null, x)) if (f(o)) (q[o.r.speaker] ??= []).push(take(o)); return q; }; console.log(`  90 % over people: 7 ${pair((x) => interval(g("voices", (o) => !o.r.percent, (o) => o)(x), (L) => rms(L.flatMap((o) => o.movedRough)) / rms(L.flatMap((o) => o.movedFull)), 1, 300), (v) => v.map(f2).join("-"))} (300 draws); 5 ${pair((x) => { const by = {}; for (const o of of("meow", null, x)) { const v = o.B.filter((p) => p.has).map((p) => p.value); if (v.length) ((by[o.r.speaker] ??= {})[o.r.kind] ??= {})[o.r.percent] = median(v); } const q = {}; for (const [s, w] of Object.entries(by)) q[s] = Object.values(w).filter((v) => 0 in v && 20 in v); return interval(q, (L) => share(L, (v) => v[20] > v[0])); }, (v) => v.map(f1).join("-"))}`); }
    console.log("  a. by the limit quantity: minutes | real error (rms) beside the stated | more than 8 / 15 % off");
    for (const [a, b] of [[0, 5], [5, 7], [7, 8], [8, 10], [10, 12.01]]) { const Q = SEXES.map(([, x]) => R(of("voices", null, x)).filter((p) => p.limit > a && p.limit <= b)); if (Q.some((q) => q.length)) console.log(`     ${a}-${Math.round(b)} %: ${Q.map((q) => f1(minutes(q))).join(" / ")} | ${Q.map((q) => `${f1(rms(q.map((p) => p.off)))} (${f1(rms(q.map((p) => p.stated)))})`).join(" / ")} | ${Q.map((q) => f1(share(q, (p) => Math.abs(p.off) > 8))).join(" / ")} | ${Q.map((q) => f1(share(q, (p) => Math.abs(p.off) > 15))).join(" / ")}`); }
  }
  if (S.some((r) => r.set === "voices")) {
    console.log("  kind: value of any strength (full), % of voice | longest stretch without, s, median and slowest tenth | first value, s, the same | rough: real (stated), mean off | full: real, mean off | right side at 6, 12 %, rough | all | first 2 s nearer the old place, % of moments with a value");
    for (const k of KINDS.filter((q) => /^(voices|meow)/.test(q))) {
      const [set, kind] = k.split("|"), G = (x) => of(set, kind, x), V = (x) => G(x).flatMap((o) => o.V), side = (d, what) => (x) => share(G(x).filter((o) => Math.abs(o.r.percent) === d).flatMap((o) => o.B.filter((p) => p[what] && "right" in p)), (p) => p.right);
      const q = (f) => `${pair((x) => median(G(x).map(f)))}, ${pair((x) => quantile(G(x).map(f), 0.9))}`, early = (x) => { const L = G(x).filter((o) => Math.abs(o.r.percent) >= 10).flatMap((o) => o.B.filter((p) => p.has && p.t <= o.r.b[0] + 2).map((p) => Math.abs(p.off) > Math.abs(p.off + o.r.percent))); return share(L, (v) => v); };
      const far = SEXES.map(([, x]) => R(G(x)));
      console.log(`     ${kind.padEnd(9)} ${pair((x) => share(V(x), (p) => p.has))} (${pair((x) => share(V(x), (p) => p.full))}) | ${q((o) => o.gapS)} | ${q((o) => o.firstS)} | ${far.map((L) => (L.length > 25 ? `${f1(rms(L.map((p) => p.off)))} (${f1(rms(L.map((p) => p.stated)))}) ${f1(L.reduce((s, p) => s + p.off, 0) / L.length)}` : "-")).join(" / ")} | ${SEXES.map(([, x]) => { const L = G(x).flatMap((o) => o.B.filter((p) => p.full)); return L.length ? `${f1(rms(L.map((p) => p.off)))} ${f1(L.reduce((s, p) => s + p.off, 0) / L.length)}` : "-"; }).join(" / ")} | ${pair(side(6, "rough"))}, ${pair(side(set === "meow" ? 10 : 12, "rough"))} | ${pair(side(6, "has"))}, ${pair(side(set === "meow" ? 10 : 12, "has"))} | ${pair(early)}`);
    }
    if (!c) console.log(`  no value at full strength in the first 10 s of the other voice, so none to set as the start, % of streams: ${KINDS.filter((q) => /^(voices|meow)/.test(q)).map((k) => { const [set, kind] = k.split("|"); return `${kind} ${pair((x) => share(of(set, kind, x), (o) => o.firstS > 10))}`; }).join(", ")}`);
    const u = (x, f) => { const L = of("voices", null, x).concat(of("meow", null, x)); return L.reduce((s, o) => s + f(o), 0) / L.reduce((s, o) => s + minutes(o.V), 0); };
    console.log(`  changes between full, rough and none a minute of voice ${pair((x) => u(x, (o) => o.turns))}; movement over 1 s on an unchanged voice: full ${pair((x) => rms(of("voices", null, x).flatMap((o) => o.movedFull ?? [])), f2)} %, rough ${pair((x) => rms(of("voices", null, x).flatMap((o) => o.movedRough ?? [])), f2)} %; the marker changes its strength ${pair((x) => u(x, (o) => o.dims))} times a minute, is pale for under 1 s ${pair((x) => u(x, (o) => o.pale))} times; of the rough stretches under 1 s the recording's end cut off ${pair((x) => u(x, (o) => o.cut), f2)}`);
    if (S.some((r) => r.set === "meow")) for (const w of ["meow1", "meow2"]) { const mid = (x, d) => { const L = of("meow", w, x).filter((o) => o.r.percent === d).map((o) => { const v = o.B.filter((p) => p.has).map((p) => p.value); return v.length ? median(v) - o.r.home : null; }); return `${f1(median(L.filter((v) => v !== null)))} (${L.filter((v) => v === null).length} of ${L.length} none)`; }; console.log(`  b. ${w}, middle value from the reader's own place at 0, +10, +20 %: women ${[0, 10, 20].map((d) => mid("F", d)).join(", ")}; men ${[0, 10, 20].map((d) => mid("M", d)).join(", ")}`); }
  }
  if (args.marker) {
    const place8 = (list) => { const v = list.filter(([t, u]) => t > 8 && u !== null).map(([, u]) => u); return v.length ? median(v) : null; }, homes = new Map(), at = (m, t) => { let a = 0, b = m.length - 1; while (a < b) { const c = (a + b + 1) >> 1; if (m[c][0] <= t) a = c; else b = c - 1; } return m[a][0] <= t ? m[a][1] : null; };
    for (const r of rows.filter((q) => q.set === "clean")) { const { level, vad, p, net } = JSON.parse(readFileSync(file(r, "posts.json"), "utf8")), P = shown({ ...r, posts: { level, vad, p, net }, raw: sound(file(r, "f32")), held: null }, null), m = markerOf(r.id) ?? (() => { throw new Error(`no row of the live version for ${r.id}`); })(), all = P.map((q) => [q.t, at(m, q.t)]); homes.set(r.speaker, { page: place8(P.map((q) => [q.t, q.full ? q.value : null])), live: place8(all) }); }
    console.log(`  the live version's marker on the same streams (error from each version's own place, rms %): kind: full | rough | full and rough | live || the same from 5 s after the change on || a value in % of the voice: page | live || off by more than 15 %, % of the values: rough | live; no place: ${[...homes].filter(([, h]) => h.page === null || h.live === null).map(([s]) => s).join(" ") || "none"}`);
    const without = S.filter((r) => /^(voices|meow)$/.test(r.set) && !r.marker).length; if (without) console.log(`     (${without} streams have no row of the live version: left out)`);
    keep[name].live = {}; for (const k of KINDS.filter((q) => /^(voices|meow)/.test(q)).concat("voices|")) {
      const [set, kind] = k.split("|"), cell = (x) => { const o = { full: [], rough: [], has: [], live: [], voice: 0, page: 0, mark: 0 }, late = { full: [], rough: [], has: [], live: [] };
        for (const m of of(set, kind, x)) { const h = homes.get(m.r.speaker); if (h.page === null || h.live === null || !m.r.marker) continue; for (const p of m.B) { const u = at(m.r.marker, p.t), e = p.has ? p.value - h.page - m.r.percent : null, l = u === null ? null : u - h.live - m.r.percent, L = p.t > m.r.b[0] + 5; for (const q of L ? [o, late] : [o]) { if (e !== null) { q.has.push(e); q[p.full ? "full" : "rough"].push(e); } if (l !== null) q.live.push(l); } if (p.voice) { o.voice++; o.page += p.has; o.mark += u !== null; } } } return { ...o, late }; };
      const C = SEXES.map(([, x]) => cell(x)), err = (q, w) => (q[w].length > 25 ? f1(rms(q[w])) : "-"), four = (g) => ["full", "rough", "has", "live"].map((w) => C.map((q) => err(g(q), w)).join(" / ")).join(" | "), far = (w) => C.map((q) => (q[w].length > 25 ? f1(share(q[w], (v) => Math.abs(v) > 15)) : "-")).join(" / ");
      console.log(`     ${(kind || "all voices").padEnd(10)} ${four((q) => q)} || ${four((q) => q.late)} || ${C.map((q) => f1((100 * q.page) / q.voice)).join(" / ")} | ${C.map((q) => f1((100 * q.mark) / q.voice)).join(" / ")} || ${far("rough")} | ${far("live")}`); keep[name].live[kind || "all voices"] = C.map((q) => Object.fromEntries(["full", "rough", "has", "live"].map((w) => [w, [q[w].length ? rms(q[w]) : null, q[w].length]])));
    }
    if (S.some((r) => r.set === "meow")) { const mid = (w, x, d) => median(of("meow", w, x).filter((o) => o.r.percent === d && o.r.marker).map((o) => { const v = o.B.map((p) => at(o.r.marker, p.t)).filter((u) => u !== null); return v.length ? median(v) - homes.get(o.r.speaker).live : NaN; }).filter(Number.isFinite)); console.log(`     live, middle value in one word again and again from the reader's place at 0, +10, +20 %: ${["meow1", "meow2"].map((w) => `${w} women ${[0, 10, 20].map((d) => f1(mid(w, "F", d))).join(", ")}; men ${[0, 10, 20].map((d) => f1(mid(w, "M", d))).join(", ")}`).join(" | ")}`); }
  }
  if (S.some((r) => r.set === "ears")) { const L = (x) => of("ears", null, x), way = (x) => L(x).map((o) => { const v = (f) => { const q = o.all.filter(f).map((p) => p.value); return q.length ? median(q) : null; }, a = v((p) => p.full && p.t > o.r.a[0] + 1 && p.t <= o.r.a[1]), b = v((p) => p.has && p.t > o.r.b[0] + 1 && p.t <= o.r.b[1]); return a === null || b === null ? null : b - a; }).filter((v) => v !== null); console.log(`  EARS, the high voice after the usual one: a value of any strength ${pair((x) => share(L(x).flatMap((o) => o.V), (p) => p.has))} % of voice (full ${pair((x) => share(L(x).flatMap((o) => o.V), (p) => p.full))}); longest stretch without, slowest tenth ${pair((x) => quantile(L(x).map((o) => o.gapS), 0.9))} s; its middle value lies over the usual one's by ${pair((x) => median(way(x)))} %, in ${SEXES.map(([, x]) => `${way(x).filter((v) => v > 0).length} of ${way(x).length}`).join(" / ")} people`); }
  if (S.some((r) => r.set === "esc")) { const L = of("esc"), B = L.flatMap((o) => o.B), q = L.map((o) => [o.r.kind, share(o.B, (p) => p.rough), share(o.B, (p) => p.full)]).sort((a, b) => b[1] - a[1]); console.log(`  ESC-50, ${L.length} kinds of sound, ${f1(minutes(B))} min: full ${f2(share(B, (p) => p.full))} %, rough ${f2(share(B, (p) => p.rough))} % of the time; most rough: ${q.slice(0, 5).map(([k, r, u]) => `${k} ${f1(r)} (full ${f1(u)})`).join(", ")}`); }
  if (S.some((r) => r.set === "healthy")) { const part = (f) => `full ${pair((x) => share(of("healthy", null, x).flatMap((o) => o.all.filter((p) => f(o, p) && p.voice)), (p) => p.full))} %, rough ${pair((x) => share(of("healthy", null, x).flatMap((o) => o.all.filter((p) => f(o, p) && p.voice)), (p) => p.rough))} % of voice`; console.log(`  Saarbruecken, ${SEXES.map(([, x]) => of("healthy", null, x).length).join(" / ")} people: sentence ${part((o, p) => p.t > o.r.b[0] && p.t <= o.r.vowels[0])}; held vowels ${part((o, p) => p.t > o.r.vowels[0] && p.t <= o.r.vowels[1])}`); }
  for (const k of KINDS.filter((q) => !/^(voices|meow|esc|ears|healthy)/.test(q))) { const [set, kind] = k.split("|"), on = (L, f) => { const B = L.flatMap((o) => o.B); return B.length ? share(B, f) : NaN; }; const parts = set === "nobody" ? [["alone", (o) => !o.r.a], ["after a reader", (o) => o.r.a]] : set === "others" && kind === "other" ? [6, 14, 22].map((d) => [`${d} dB softer`, (o) => o.r.under === d]) : [["", () => true]]; for (const [w, f] of parts) { const L = of(set, kind).filter(f); if (L.length) console.log(`  d. ${set} ${kind} ${w}: full ${f1(on(L, (p) => p.full))} %, rough ${f1(on(L, (p) => p.rough))} % of ${f1(minutes(L.flatMap((o) => o.B)))} min${set === "held" ? `; rough values off ${f1(rms(R(L).map((p) => p.off)))} %` : ""}`); } }
}
if (args.json) writeFileSync(args.json, JSON.stringify(keep));
