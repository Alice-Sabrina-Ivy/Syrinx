// rules.mjs — the rules of amendments 7 and 8 (measurements/training-first-visit-plan-2026-12-27.md): was that the whole sentence, which values make the number beside a
// take, somebody else talking beside the user, what is said about the last try, one's own words against the opening talk. With the page's own ear, takes and numbers.
//   node scripts/training/first-visit/rules.mjs --set=<dir> --log=<dir> [--half=look|score] A B C D E
import { creakOf, LONG_PAUSE_S, NUMBER_DB, PART, PAUSE_S, SOFTER_DB, VOICE_S } from "../../../src/training/mic.js";
import { createJudge, LIMITS, middle } from "../../../src/training/judge.js";
import { hopsOf, read, streams, takesOf } from "./takes.mjs";

const args = process.argv.slice(2), dirs = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("="))), HALF = dirs.half ?? "look", want = (k) => args.includes(k), SEXES = ["F", "M"];
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, q = (l, p) => { const s = l.toSorted((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; }, st = (hz) => 12 * Math.log2(hz);
const pc = (a, b) => (b ? `${((100 * a) / b).toFixed(1)}`.padStart(5) : "    -");
/** share of the list for which is() holds, women / men, with n */
const both = (l, is) => SEXES.map((s) => { const m = l.filter((v) => v.sex === s); return `${pc(m.filter(is).length, m.length)} (${m.length})`; }).join(" / "), share = (l, is) => l.filter(is).length / l.length;
const people = (l) => SEXES.map((s) => new Set(l.filter((v) => v.sex === s).map((v) => v.person)).size).join(" + ");
const mine = (r) => r.half === HALF, over = (X, P = PAUSE_S) => ({ voicedS, pauseS }) => pauseS >= (voicedS >= X ? P : LONG_PAUSE_S), never = () => false;
const missing = (name, keep) => { const n = read(`${dirs.set}/${name}.json`).filter(keep).length, there = streams(dirs, name, keep).length; if (n !== there) { console.log(`STOP: ${name} has a log of ${there} of ${n} streams only`); process.exit(2); } };

if (want("A")) {
  console.log(`== A, ${HALF}: was that the whole sentence?`); missing("ends", mine); missing("avid", (r) => mine(r) && r.room === 0);
  // syllables: groups of vowels, a silent e at the end left out
  const count = (text) => text.toLowerCase().replace(/[’']/g, "").split(/[^a-z]+/).filter(Boolean).reduce((n, w) => { const g = (w.replace(/(?:[^laeiouy]es|[^tdaeiouy]ed|[^laeiouy]e)$/, "").match(/[aeiouy]+/g) ?? []).length; return n + Math.max(1, g); }, 0);
  const texts = read(`${dirs.set}/texts.json`), L = [];
  for (const r of streams(dirs, "ends", (v) => mine(v) && v.room === 0 && texts[v.person])) { // (the pieces of ends: the reader's first eight of 2 to 11 s)
    const T = texts[r.person].filter(([, s]) => s >= 2 && s <= 11).slice(0, 8);
    takesOf(dirs, r, { over: never }).forEach((t, i) => { const words = T[i]?.[2], k = words && !/\d/.test(words) ? count(words) : 0; if (k >= 8 && k <= 18) L.push({ sex: r.sex, person: r.person, each: t.take.voicedS / k }); });
  }
  console.log(`${L.length} sentences of ${people(L)} readers; voice a syllable: ${SEXES.map((s) => { const l = L.filter((v) => v.sex === s).map((v) => v.each); return [0.02, 0.05, 0.5, 0.95].map((p) => q(l, p).toFixed(3)).join(" "); }).join(" / ")} s (2, 5, 50, 95 %)`);
  let best = null;
  for (let X = 1.2; X < 2.45; X += 0.1) {
    const whole = L.filter((v) => 12 * v.each < X).length, half = L.filter((v) => 6 * v.each >= X).length; if (!best || whole + half < best.wrong) best = { X, wrong: whole + half };
    console.log(`X ${X.toFixed(1)}: whole sentences under it ${both(L, (v) => 12 * v.each < X)} %, halves under it ${both(L, (v) => 6 * v.each < X)} %; wrong ones ${whole + half}`);
  }
  console.log(HALF === "look" ? `-> X ${best.X.toFixed(1)}` : `the page's: ${VOICE_S}`);
  const pairs = streams(dirs, "avid", (r) => mine(r) && r.room === 0).flatMap((r) => { const l = takesOf(dirs, r, { over: never }); return l.filter((t) => ["soft", "loud"].includes(t.way)).flatMap((t) => { const u = l.find((v) => v.text === t.text && v.way === "normal"); return u ? [{ sex: r.sex, person: r.person, ratio: t.take.voicedS / u.take.voicedS }, { sex: r.sex, person: r.person, ratio: u.take.voicedS / t.take.voicedS }] : []; }); });
  for (const Y of [0.5, 0.55, 0.6, 0.65, 0.7, 0.75]) console.log(`Y ${Y}: the same words called a part ${both(pairs, (v) => v.ratio < Y)} %, half of them ${both(pairs, (v) => v.ratio / 2 < Y)} % (${people(pairs)} people)${HALF === "score" && Y === PART ? "  <- the page's" : ""}`);
}

const WAYS = { N0: {}, N1: { drawn: true }, N2: { drawn: true, even: true } };
if (want("B")) {
  console.log(`== B, ${HALF}: the number beside a take`); missing("creak", mine); missing("ears", (r) => mine(r) && r.room === 0);
  for (const [name, number] of Object.entries(WAYS)) {
    const creaky = streams(dirs, "creak", mine) /* (its pieces lie side by side, without a rest) */.flatMap((r) => takesOf(dirs, r, { over: never, number, lead: () => -0.6 })).filter((t) => t.st !== null && t.take.voicedS >= 0.8), plain = streams(dirs, "ears", (r) => mine(r) && r.room === 0).flatMap((r) => takesOf(dirs, r, { number })).filter((t) => t.st !== null && ["regular", "loud"].includes(t.way));
    const off = (t) => { const m = middle(t.take), l = [t.st, t.ordinary ?? t.st], lo = Math.min(...l), hi = Math.max(...l); return m > hi ? m - hi : m < lo ? m - lo : 0; };
    for (const U of [0.4, 0.3, 0.2]) {
      const can = (t) => t.take.creak <= U && middle(t.take) !== null, said = creaky.filter(can), much = said.filter((t) => t.creaky >= 0.1);
      console.log(`${name} U ${U}: creaky people's sentences over 1 st off ${both(said, (t) => Math.abs(off(t)) > 1)} %, those with a tenth creak or more ${both(much, (t) => Math.abs(off(t)) > 1)} %, most ${Math.max(...said.map((t) => Math.abs(off(t)))).toFixed(1)}; without a number ${both(creaky, (t) => !can(t))} %; ordinary: without a number ${both(plain, (t) => !can(t))} %, over 1 st off ${both(plain.filter(can), (t) => Math.abs(off(t)) > 1)} %`);
    }
  }
}

if (want("C")) {
  console.log(`== C, ${HALF}: somebody else talks`); missing("beside", mine); missing("ends", mine);
  const X = Number(dirs.x ?? VOICE_S), ends = streams(dirs, "ends", mine), beside = streams(dirs, "beside", mine), lead = (p) => (p.how === "before" ? 2 : 0);
  for (const D of [Infinity, 21, 18, 15, 12, 10]) {
    const o = { over: over(X), softer: D }, alone = new Map(ends.filter((r) => r.room === 0).map((r) => [r.person, takesOf(dirs, r, o)])), end = (t) => t.at - (t.a + t.voiced);
    const cut = [0, 1, 2].map((room) => { const l = ends.filter((r) => r.room === room).flatMap((r) => (room ? takesOf(dirs, r, o) : alone.get(r.person))); return `${["still", "desk", "loud"][room]} ${both(l, (t) => end(t) < 0)} in time ${both(l.filter((t) => end(t) >= 0), (t) => t.take.ended === "pause" && end(t) <= 1.5)}`; });
    console.log(`D ${D}: cut % ${cut.join("; ")}`);
    const l = beside.flatMap((r) => takesOf(dirs, r, { ...o, lead }));
    for (const how of ["12", "20", "before"]) { const m = l.filter((t) => t.how === how); console.log(`   ${how.padEnd(6)} over within 2.5 s ${both(m, (t) => end(t) >= 0 && t.take.ended === "pause" && end(t) <= 2.5)} %, cut ${both(m, (t) => end(t) < 0)} %`); }
  }
  const D1 = dirs.d === undefined ? SOFTER_DB : Number(dirs.d), way = WAYS[dirs.n ?? "N0"];
  for (const D of [Infinity, 21, 18, 15, 12, 10]) { // the number, with the page's (or --d) ear
    const number = { ...way, softer: D }, plain = new Map(ends.filter((r) => r.room === 0).map((r) => [r.person, takesOf(dirs, r, { over: over(X), softer: D1, number: { ...way, softer: Infinity } })])), same = ends.filter((r) => r.room === 0).flatMap((r) => takesOf(dirs, r, { over: over(X), softer: D1, number }).map((t, i) => ({ sex: r.sex, d: middle(t.take) - middle(plain.get(r.person)[i].take) })));
    const l = beside.flatMap((r) => takesOf(dirs, r, { over: over(X), softer: D1, number, lead })).map((t) => ({ ...t, d: middle(t.take) - middle(plain.get(t.person)[t.alone].take) }));
    console.log(`number D ${D}: ${["12", "20", "before"].map((how) => `${how}: within 1 st ${both(l.filter((t) => t.how === how), (t) => Math.abs(t.d) <= 1)}`).join("; ")} %; both sexes, 20: ${pc(l.filter((t) => t.how === "20" && Math.abs(t.d) <= 1).length, l.filter((t) => t.how === "20").length)} %; nobody else: moved by over .5 st ${both(same, (t) => Math.abs(t.d) > 0.5)} %`);
  }
}

/** ears without what the words themselves do to the pitch (the other people of the same sex): a second saying of the same words */
function sayings(takes) {
  const usual = takes.filter((t) => t.way === "regular" && t.take.pts.length >= 20), own = new Map(); for (const p of new Set(usual.map((t) => t.person))) own.set(p, mean(usual.filter((t) => t.person === p).map((t) => middle(t.take))));
  return usual.map((t) => { const o = usual.filter((u) => u.text === t.text && u.sex === t.sex && u.person !== t.person).map((u) => middle(u.take) - own.get(u.person)); return { ...t, m: middle(t.take) - mean(o) }; });
}
if (want("D")) {
  console.log(`== D, ${HALF}: the last try`); missing("ears", (r) => r.room === 0);
  const all = streams(dirs, "ears", (r) => r.room === 0).flatMap((r) => takesOf(dirs, r)), can = all.filter((t) => t.half === HALF && t.st !== null && middle(t.take) !== null && t.take.creak <= LIMITS.creak), pairs = [];
  for (const u of can) if (u.way === "regular") for (const t of can) if (t.person === u.person && t.text !== u.text && ["regular", "highpitch", "lowpitch"].includes(t.way)) pairs.push({ sex: u.sex, person: u.person, page: Math.round(2 * (middle(t.take) - middle(u.take))) / 2, praat: t.st - u.st });
  const says = pairs.filter((p) => Math.abs(p.page) >= 1); console.log(`${pairs.length} pairs of ${people(pairs)}: within 1 st of Praat ${both(pairs, (p) => Math.abs(p.page - p.praat) <= 1)} %, within .5 ${both(pairs, (p) => Math.abs(p.page - p.praat) <= 0.5)} %; "higher" or "lower" where Praat has the opposite or under .3 ${both(says, (p) => p.praat * Math.sign(p.page) < 0.3)} %`);
  for (const T of [1, 1.5, 2, 2.5, 3]) { const l = pairs.filter((p) => Math.abs(p.page) >= T); console.log(`"higher" or "lower" from ${T} st on: wrong side or under .3 by Praat ${both(l, (p) => p.praat * Math.sign(p.page) < 0.3)} %, under 1 ${both(l, (p) => p.praat * Math.sign(p.page) < 1)} %`); }
  const s = sayings(all).filter((t) => t.half === HALF), two = []; for (const a of s) for (const b of s) if (a.person === b.person && a.text < b.text) two.push({ sex: a.sex, person: a.person, d: Math.abs(a.m - b.m) });
  console.log(`two sayings by one person (${people(two)}): 50 / 80 / 90 / 95 % stay under ${[0.5, 0.8, 0.9, 0.95].map((p) => q(two.map((v) => v.d), p).toFixed(2)).join(" / ")}; women ${q(two.filter((v) => v.sex === "F").map((v) => v.d), 0.8).toFixed(2)}, men ${q(two.filter((v) => v.sex === "M").map((v) => v.d), 0.8).toFixed(2)}; within 1 ${both(two, (v) => v.d <= 1)}, 2 ${both(two, (v) => v.d <= 2)}, 3 ${both(two, (v) => v.d <= 3)} %`);
}

if (want("E")) {
  console.log(`== E, ${HALF}: one's own words against the talk`); missing("long", mine); const out = [];
  const piece = (hops) => { const pts = hops.flatMap((h) => h.values).map((v) => ({ t: v.t - hops[0].t + 1, hz: v.hz })); return { pts, voicedS: hops.filter((h) => h.voice).length * 0.025, creak: creakOf(hops) }; };
  for (const r of streams(dirs, "long", mine)) {
    const hops = hopsOf(dirs, r.id), voiced = hops.filter((h) => h.voice), to = (n) => voiced[Math.min(voiced.length, n * 40) - 1].t, cut = (a, b) => hops.filter((h) => h.t > a && h.t <= b), S = voiced.length / 40;
    const talk = piece(cut(0, to(20))), later = []; for (let s = 25; s + 20 <= S; s += 5) later.push(piece(cut(to(s), to(s + 20))));
    const first = takesOf(dirs, r, { over: over(VOICE_S) }).map((t) => t.take).filter((t) => t.voicedS > 1), J = createJudge();
    for (const l of later) { const d = (u) => (J.pitchOf(u) && J.pitchOf(l) ? Math.abs(middle(l) - middle(u)) : null); out.push({ sex: r.sex, person: r.person, talk: d(talk), sentence: first.slice(0, 1).map(d)[0] }); }
  }
  for (const k of ["talk", "sentence"]) { const l = out.filter((v) => v[k] !== null && v[k] !== undefined); console.log(`own words over 2 st from the ${k}: ${both(l, (v) => v[k] > 2)} %; 95 % stay under ${q(l.map((v) => v[k]), 0.95).toFixed(2)}, most ${Math.max(...l.map((v) => v[k])).toFixed(2)} (${people(l)} people)`); }
}
console.log(`the page: VOICE_S ${VOICE_S}, SOFTER_DB ${SOFTER_DB}, NUMBER_DB ${NUMBER_DB}, creak ${LIMITS.creak}`); process.exit(0);
