// findings.mjs — what does the page say to people whose truth is known? (measurements/training-first-visit-plan-2026-12-27.md, sections 3 to 5.) The page's own takes
// (takes.mjs) and its own judge (src/training/judge.js).
//   node scripts/training/first-visit/findings.mjs --set=<dir> --log=<dir> look      chooses the limits on the "look" people, prints them
//   node scripts/training/first-visit/findings.mjs --set=<dir> --log=<dir> score     the limits of judge.js on the "score" people
//   ... wrong                                                                       is the scorer right? (section 4)
import { createJudge, LIMITS, middle } from "../../../src/training/judge.js";
import { read, streams, takesOf } from "./takes.mjs";

const args = process.argv.slice(2), dirs = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("="))), mode = args.find((a) => !a.startsWith("--"));
const HALF = mode === "score" ? "score" : "look", SEXES = ["F", "M"], HOLES = [0.1, 0.15, 0.2, Infinity], DRAWS = +(dirs.draws ?? 60), K = [1, 2, 3];
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, sorted = (l) => l.toSorted((a, b) => a - b), median = (l) => { const s = sorted(l), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
function dice(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; h = (h + 0x6d2b79f5) | 0; return ((h ^ (h >>> 14)) >>> 0) / 4294967296; }; }
const pick = (l, n, rnd) => { const s = l.slice(); for (let i = 0; i < n; i++) { const j = i + Math.floor(rnd() * (s.length - i)); [s[i], s[j]] = [s[j], s[i]]; } return s.slice(0, n); };
const pct = (v) => (v === null ? "   -  " : `${(100 * v).toFixed(1)}`.padStart(5) + " ");

// ---- the takes, and what the words themselves do to them
const all = (name, keep) => streams(dirs, name, keep).flatMap((r) => takesOf(dirs, r, { holes: HOLES }));
const moved = (t, st, db = 0) => ({ ...t, regular: t.regular.map((v) => v * 2 ** (st / 12)), take: { ...t.take, pts: st ? t.take.pts.map((p) => ({ t: p.t, hz: p.hz * 2 ** (st / 12) })) : t.take.pts, levelDb: t.take.levelDb + db } });
const mids = (l) => l.map((t) => middle(t.take));
const by = (l, key) => { const m = new Map(); for (const v of l) { const k = key(v); if (!m.has(k)) m.set(k, []); m.get(k).push(v); } return m; };
const said = (t) => t.take.pts.length >= 20;

/** ears: the words' part of a piece = what it does in the other people of the same sex, in the usual voice. Everybody's takes are needed for it, whichever half. */
function withoutWordsEars(takes) {
  const usual = takes.filter((t) => ["regular", "arm"].includes(t.way) && said(t)), per = by(usual, (t) => `${t.stream} ${t.way}`), off = [];
  for (const l of per.values()) { const m = mean(mids(l)), d = mean(l.map((t) => t.take.levelDb)); for (const t of l) off.push({ person: t.person, sex: t.sex, text: t.text, st: middle(t.take) - m, db: t.take.levelDb - d }); }
  const words = by(off, (o) => `${o.sex} ${o.text}`);
  return takes.filter(said).map((t) => { const o = (words.get(`${t.sex} ${t.text}`) ?? []).filter((v) => v.person !== t.person); return o.length ? moved(t, -mean(o.map((v) => v.st)), -mean(o.map((v) => v.db))) : null; }).filter(Boolean);
}
/** avid: the same words in the same person's three other loudnesses, each against its own middle */
function withoutWordsAvid(takes) {
  const out = [];
  for (const l of by(takes.filter(said), (t) => t.stream).values()) {
    const ways = by(l, (t) => t.way), base = new Map([...ways].map(([w, v]) => [w, { st: mean(mids(v)), db: mean(v.map((t) => t.take.levelDb)) }]));
    for (const t of l) { const o = l.filter((v) => v.text === t.text && v.way !== t.way); if (o.length >= 2) out.push(moved(t, -mean(o.map((v) => middle(v.take) - base.get(v.way).st)), -mean(o.map((v) => v.take.levelDb - base.get(v.way).db)))); }
  }
  return out;
}
console.error("reading");
const earsRaw = all("ears"), ears = withoutWordsEars(earsRaw), avid = withoutWordsAvid(all("avid")), creak = all("creak"), inHalf = (l) => l.filter((t) => t.half === HALF);
const E = inHalf(ears), A = inHalf(avid), WAY = { ears: { usual: "regular", loud: "loud" }, avid: { usual: "normal", loud: "loud", soft: "soft" } };
/** one a person and room: { id, person, sex, ways: { way: takes } } */
const people = [["ears", E], ["avid", A]].flatMap(([set, l]) => [...by(l, (t) => t.stream)].map(([id, v]) => ({ id, set, person: v[0].person, sex: v[0].sex, room: v[0].room, ways: Object.fromEntries(by(v, (t) => t.way)) })));
const usualOf = (p) => p.ways[WAY[p.set].usual] ?? [];
const count = (l) => SEXES.map((s) => new Set(l.filter((p) => p.sex === s).map((p) => p.person)).size).join(" women, ") + " men";
console.log(`${HALF}: ears ${count(people.filter((p) => p.set === "ears"))}; avid ${count(people.filter((p) => p.set === "avid"))}; usual takes ${people.reduce((n, p) => n + usualOf(p).length, 0)}`);

// ---- cases: { usual: takes to draw from, tries, want, move }
const none = { st: 0 };
const cases = {
  unchanged: (p, want) => ({ usual: usualOf(p), tries: usualOf(p), want, move: 0 }),
  copy: (p, want) => ({ usual: usualOf(p), tries: usualOf(p), want, move: want }),
  "too far": (p, want) => ({ usual: usualOf(p), tries: usualOf(p), want, move: want + 5 * Math.sign(want) }),
  "only louder": (p, want) => (p.ways.loud ? { usual: usualOf(p), tries: p.ways.loud, want, move: 0 } : null),
  "from soft": (p, want) => (p.ways.soft ? { usual: p.ways.soft, tries: usualOf(p), want, move: 0 } : null),
  "only softer": (p, want) => (p.ways.loud ? { usual: p.ways.loud, tries: usualOf(p), want, move: 0 } : null),
  "only nearer": (p, want) => (p.ways.near && p.room === 0 ? { usual: p.ways.arm, tries: p.ways.near, want, move: 0 } : null),
};
const shifted = new Map(), shift = (t, st) => { if (!st) return t.take; const k = `${t.stream} ${t.a} ${st}`; if (!shifted.has(k)) shifted.set(k, moved(t, st).take); return shifted.get(k); };
const drawn = new Map();
/** 60 draws a person: [{ usual, tries }], the same for every candidate; no piece twice. */
function drawsOf(name, p, want, k, n = 3) {
  const key = `${name} ${p.id} ${want} ${k} ${n}`; if (drawn.has(key)) return drawn.get(key);
  const c = cases[name](p, want), rnd = dice(`${name} ${p.id} ${k}`), out = [];
  if (c && c.usual.length && new Set([...c.usual, ...c.tries].map((t) => t.text)).size >= n + k) {
    for (let i = 0; i < DRAWS; i++) {
      const texts = pick([...new Set(c.tries.map((t) => t.text))], n, rnd), rest = c.usual.filter((t) => !texts.includes(t.text)); if (texts.length < n || rest.length < k) continue;
      out.push({ usual: pick(rest, k, rnd).map((t) => t.take), tries: texts.map((x) => shift(c.tries.find((t) => t.text === x), c.move)) });
    }
  }
  drawn.set(key, out); return out;
}
/** share of draws a person that `is` true, then the mean over people: { F, M, n, worst } */
function share(name, want, k, judge, is, { n = 3, keep = () => true } = {}) {
  const per = by(people.filter(keep), (p) => p.person), out = { F: [], M: [] };
  for (const [, ps] of per) { const v = ps.flatMap((p) => { const d = drawsOf(name, p, want, k, n); return d.length ? [mean(d.map((x) => (is(judge, x, { st: want }) ? 1 : 0)))] : []; }); if (v.length) out[ps[0].sex].push(mean(v)); }
  return out;
}
const told = (...keys) => (j, d, example) => keys.includes(j.compareSentence(d.usual, example, d.tries).key), hint = (...keys) => (j, d, example) => keys.includes(j.afterTry(d.usual, example, d.tries[0]).key);
const worst = (o) => Math.max(...SEXES.map((s) => (o[s].length ? mean(o[s]) : 0))), least = (o) => Math.min(...SEXES.map((s) => (o[s].length ? mean(o[s]) : 1)));

// ---- creak: which share cannot be read, and from where on
const truth = read(`${dirs.set}/creak-truth.json`);
function creakyPart(t) { // of the voice in this piece, how much beats unevenly or slowly (laryngograph)
  const T = truth[t.stream], a = Math.round(t.a * 100), b = Math.round(t.b * 100), k = T.kind.slice(a, b), h = T.hz.slice(a, b); let voice = 0, odd = 0; h.forEach((v, i) => { if (v === null || v > 0) { voice++; if (k[i] > 0) odd++; } }); return voice > 30 ? odd / voice : 0;
}
const creaky = creak.filter((t) => t.half === HALF && t.way === "creak").map((t) => ({ ...t, part: creakyPart(t) })), mostly = creaky.filter((t) => t.part >= 0.5);
const SHARES = { uneven: (t) => t.shares[Infinity], "uneven + holes over .1 s": (t) => t.shares[0.1], "uneven + holes over .15 s": (t) => t.shares[0.15], "uneven + holes over .2 s": (t) => t.shares[0.2] };
const ordinary = () => people.flatMap((p) => usualOf(p));
const shareOver = (l, f, U) => { const o = { F: [], M: [] }; for (const v of by(l, (t) => t.person).values()) o[v[0].sex].push(mean(v.map((t) => (f(t) > U ? 1 : 0)))); return o; };

const line = (o) => SEXES.map((s) => `${pct(o[s].length ? mean(o[s]) : null)} (${o[s].length})`).join(" / ");
if (mode === "look") {
  console.log(`mostly creaky pieces: ${mostly.length} (${count(mostly)}); creaky ones ${creaky.length}`);
  for (const [name, f] of Object.entries({ "median of all": (t) => middle(t.take), "median of the even ones": (t) => (t.regular.length ? 12 * Math.log2(median(t.regular)) : middle(t.take)), "middle 60 %": (t) => { const s = sorted(t.take.pts.map((p) => 12 * Math.log2(p.hz))), c = Math.floor(s.length * 0.2); return mean(s.slice(c, s.length - c)); } })) {
    const sd = { F: [], M: [] }; for (const p of people) { const l = usualOf(p), v = l.map(f); if (v.length > 3) { const m = mean(v); sd[p.sex].push(v.reduce((a, x) => a + (x - m) ** 2, 0) / (v.length - 1)); } }
    console.log(`scatter of a second saying, ${name}:`, SEXES.map((s) => Math.sqrt(mean(sd[s])).toFixed(3)).join(" / "), "st");
  }
  const best = [];
  for (const [name, f] of Object.entries(SHARES)) for (let U = 0.1; U < 0.61; U += 0.05) { const wrong = worst(shareOver(ordinary(), f, U)), found = mostly.length ? mostly.filter((t) => f(t) > U).length / mostly.length : 0; if (wrong <= 0.04) { best.push([found, name, U, wrong]); break; } }
  best.sort((a, b) => b[0] - a[0]); for (const [found, name, U, wrong] of best) console.log(`unread above ${U.toFixed(2)} (${name}): mostly creaky ${pct(found)} of ${mostly.length}, ordinary at most ${pct(wrong)}`);
  const L0 = { ...LIMITS, stayed: [0, 0, 0] }, pairs = [];
  for (const k of K) {
    const ok = [];
    for (const perDb of [0, 0.1, 0.2, 0.3, 0.4, 0.5]) for (let T = 0.8; T < 2.05; T += 0.1) {
      const j = createJudge({ ...L0, perDb, came: [T, T, T] }); let bad = 0;
      for (const name of ["unchanged", "only louder", "from soft"]) for (const want of [2, -2]) for (const set of ["ears", "avid"]) for (const room of [0, 1]) { bad = Math.max(bad, worst(share(name, want, k, j, told("came", "beyond"), { keep: (p) => p.set === set && p.room === room })), worst(share(name, want, k, j, told("other"), { keep: (p) => p.set === set && p.room === room }))); if (bad > 0.04) break; }
      if (bad > 0.04) continue;
      const good = Math.min(least(share("copy", 2, k, j, told("came"))), least(share("copy", -2, k, j, told("came")))); ok.push({ perDb, T, good, bad }); break; // a larger T finds fewer
    }
    const top = Math.max(...ok.map((o) => o.good)), win = ok.find((o) => o.good >= top - 0.01); pairs.push(win);
    console.log(`${k} usual:`, ok.map((o) => `c ${o.perDb} T ${o.T.toFixed(1)}: copies ${pct(o.good)}`).join(" | "), win ? `-> c ${win.perDb}, T ${win.T.toFixed(1)}` : "-> none");
    if (!win) continue;
    let S = 0; for (let v = 0.2; v < Math.min(1.25, win.T); v += 0.1) { const j = createJudge({ ...LIMITS, perDb: win.perDb, came: [win.T, win.T, win.T], stayed: [v, v, v] }); if (Math.max(worst(share("copy", 2, k, j, told("stayed"))), worst(share("copy", -2, k, j, told("stayed")))) <= 0.02) S = v; } console.log(`   stayed up to ${S.toFixed(1)}`);
  }
}
export { all, by, cases, count, creaky, dirs, dice, E, HALF, hint, least, line, mean, median, mode, moved, mostly, ordinary, pct, people, pick, SEXES, share, shareOver, SHARES, sorted, told, usualOf, worst };
