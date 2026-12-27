// voices.mjs — the three other things the page may say: her voice today, how far apart two voices are, where free talk went back (section 3 of
// measurements/training-first-visit-plan-2026-12-27.md, last three parts).
//   node scripts/training/first-visit/voices.mjs --set=<dir> --log=<dir> look | score
import { creakOf } from "../../../src/training/mic.js";
import { createJudge, LIMITS, middle } from "../../../src/training/judge.js";
import { hopsOf, read, streams, takesOf } from "./takes.mjs";

const args = process.argv.slice(2), dirs = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("="))), HALF = args.find((a) => !a.startsWith("--")) === "score" ? "score" : "look";
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, SEXES = ["F", "M"], st = (hz) => 12 * Math.log2(hz), median = (l) => { const s = l.toSorted((a, b) => a - b); return s[s.length >> 1]; };
function dice(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h = ((h ^ (h >>> 16)) + 0x6d2b79f5) | 0; return ((h ^ (h >>> 14)) >>> 0) / 4294967296; }; }
const show = (o) => SEXES.map((s) => (o[s]?.length ? `${(100 * mean(o[s])).toFixed(1)} (${o[s].length})` : "-")).join(" / ");
const shift = (t, d) => ({ ...t, pts: t.pts.map((p) => ({ t: p.t, hz: p.hz * 2 ** (d / 12) })) });
/** a stretch of a recording as a take, without its sound */
function stretch(hops, a, b) { const h = hops.filter((q) => q.t > a && q.t <= b), pts = h.flatMap((q) => q.values).map((v) => ({ t: v.t - a, hz: v.hz })); return { pts, from: pts[0]?.t ?? 0, to: pts.at(-1)?.t ?? 0, seconds: b - a, voicedS: h.filter((q) => q.voice).length * 0.025, levelDb: -34, creak: creakOf(h) }; }

const long = streams(dirs, "long", (r) => r.half === HALF).map((r) => ({ ...r, hops: hopsOf(dirs, r.id) })), talk = HALF === "score" ? streams(dirs, "talk").map((r) => ({ ...r, hops: hopsOf(dirs, r.id) })) : [];
const single = new Map(); for (const r of streams(dirs, "ears", (q) => q.room === 0 && q.half === HALF)) single.set(r.person, takesOf(dirs, r).filter((t) => t.way === "regular" && t.take.pts.length > 40));

console.log(`== her voice today (${HALF})`);
for (const [name, list] of [["reading", long], ["free talk", talk]]) {
  if (!list.length) continue;
  for (const X of [1, 2, 3, 5, 8]) {
    const o = { F: [], M: [] }, off = [];
    for (const r of list) { const v = r.hops.flatMap((h) => h.values).filter((q) => q.regular).map((q) => q.hz), n = Math.round(X / 0.0125), d = Math.abs(st(median(v.slice(0, n))) - st(median(v.slice(n)))); o[r.sex].push(d <= 1.5 ? 1 : 0); off.push(d); }
    console.log(`${name}, first ${X} s: within 1.5 st of the rest ${show(o)} %, most ${Math.max(...off).toFixed(1)}`);
  }
  const p = { F: [], M: [] }, off = []; for (const r of list) { const d = st(median(r.hops.flatMap((h) => h.values).map((q) => q.hz)) / r.praatHz); p[r.sex].push(Math.abs(d) <= 0.5 ? 1 : 0); off.push(Math.abs(d)); } console.log(`${name}, against Praat within .5 st ${show(p)} %, most ${Math.max(...off).toFixed(2)}`);
}

console.log("== two voices"); const J = createJudge();
{
  const same = { F: [], M: [] }, far = { F: [], M: [] }, three = { F: [], M: [] };
  for (const [person, l] of single) { const s = [], f = [], c = []; for (const a of l) for (const b of l) if (a !== b) { s.push(J.compareVoices(a.take, b.take).key === "apart" ? 1 : 0); f.push(J.compareVoices(a.take, shift(b.take, 5)).key === "apart" ? 1 : 0); c.push(J.compareVoices(shift(a.take, -4), b.take).key === "apart" ? 1 : 0); } if (s.length) for (const [o, v] of [[same, s], [far, f], [three, c]]) o[l[0].sex].push(mean(v)); void person; }
  console.log(`the same voice, other words, told "apart" ${show(same)} %; 5 st apart told so ${show(far)} %; 4 st ${show(three)} %`);
  const truth = read(`${dirs.set}/creak-truth.json`), pieces = streams(dirs, "creak", (r) => r.half === HALF).flatMap((r) => takesOf(dirs, r)), odd = (t) => { const T = truth[t.stream], a = Math.round(100 * t.a), b = Math.round(100 * t.b); let v = 0, k = 0; for (let i = a; i < b; i++) if (T.hz[i] === null || T.hz[i] > 0) { v++; if (T.kind[i] > 0) k++; } return v > 30 ? k / v : 0; };
  const o = { F: [], M: [] }, n = { F: [], M: [] }, un = { F: [], M: [] };
  for (const person of new Set(pieces.map((t) => t.person))) {
    const mine = pieces.filter((t) => t.person === person), low = mine.filter((t) => t.way === "creak" && odd(t) >= 0.35), plain = mine.filter((t) => t.way === "modal"), a = [], b = [], c = [];
    for (const x of low) for (const y of plain) { const f = J.compareVoices(x.take, shift(y.take, 6)); c.push(f.key === "unread" ? 1 : 0); if (f.key !== "unread") { a.push(f.key === "apart" ? 1 : 0); const T = truth[x.stream].hz.slice(Math.round(100 * x.a), Math.round(100 * x.b)).filter((v) => v > 0), P = truth[y.stream].hz.slice(Math.round(100 * y.a), Math.round(100 * y.b)).filter((v) => v > 0); b.push(Math.abs(f.numbers.st - Math.abs(st(median(P)) + 6 - st(median(T)))) <= 1.5 ? 1 : 0); } }
    if (c.length) un[mine[0].sex].push(mean(c)); if (a.length) { o[mine[0].sex].push(mean(a)); n[mine[0].sex].push(mean(b)); }
  }
  console.log(`creaky pieces (a third or more of the voice) against ordinary ones + 6: "apart" ${show(o)} %, the number within 1.5 st ${show(n)} %, unread ${show(un)} %`);
}

console.log("== own words in the trained voice");
const own = (B, d, what, list) => { // what: "stays" | "goes back" | "never came"
  const J2 = createJudge({ ...LIMITS, back: B, voices: 0 }), out = {};
  for (const r of list) {
    const rnd = dice(`${r.id} ${what}`), end = r.n / 16000, hit = [], found = [], words = (single.get(r.person) ?? r.parts.map((p) => ({ take: stretch(r.hops, p.a - 0.2, p.b + 0.2), a: p.a, b: p.b })).filter((t) => t.take.pts.length > 100 && t.take.seconds < 8)), pieces = r.parts;
    for (let i = 0; i < 20; i++) {
      const a = rnd() * Math.max(0, end - 26), take = stretch(r.hops, a, a + 25), free = words.filter((w) => (w.text === undefined || w.text === 0 ? w.b < a || w.a > a + 25 : pieces.every((p) => p.text !== w.text || p.b < a || p.a > a + 25))); if (free.length < 2 || take.pts.length < 400) continue;
      const u = free[Math.floor(rnd() * free.length)], t = free.filter((w) => w !== u)[Math.floor(rnd() * (free.length - 1))], from = 3 + rnd() * 13, back = (p) => p.t >= from && p.t < from + 6;
      const said = what === "never came" ? take : { ...take, pts: take.pts.map((p) => (what === "goes back" && back(p) ? p : { t: p.t, hz: p.hz * 2 ** (d / 12) })) };
      if (what === "goes back" && take.pts.filter(back).length < 160) continue; // 2 s of pitch in it
      const f = J2.ownWords(said, u.take, shift(t.take, d)); if (f.key === "unread") continue;
      hit.push(f.key === "back" ? 1 : 0); found.push((f.places ?? []).reduce((s, p) => s + Math.max(0, Math.min(p.to, from + 6) - Math.max(p.from, from)), 0) >= 3 ? 1 : 0);
    }
    if (hit.length) ((out[r.sex] ??= []).push(what === "goes back" ? mean(found) : mean(hit)));
  }
  return out;
};
for (const [name, list] of [["reading", long], ["free talk", talk]]) if (list.length) for (const [B, d] of HALF === "score" ? [LIMITS.voices, LIMITS.voices + 2, LIMITS.voices + 4].map((d) => [LIMITS.back, d]) : (dirs.back ?? "2.5,3,3.5,4,4.5,5,5.5,6").split(",").flatMap((b) => (dirs.apart ?? "5,7,9").split(",").map((d) => [+b, +d]))) if (d >= B + 1) {
  const never = own(B, d, "never came", list), no = Object.fromEntries(SEXES.map((s) => [s, (never[s] ?? []).map((v) => 1 - v)]));
  console.log(`${name}, back from ${B} st, voices ${d} apart: stays, told "back" ${show(own(B, d, "stays", list))} %; 6 s back, found ${show(own(B, d, "goes back", list))} %; never came, told "stayed" ${show(no)} %`);
}
