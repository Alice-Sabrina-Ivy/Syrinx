// findings.mjs — what does the page say to people whose truth is known? (measurements/training-first-visit-plan-2026-12-27.md, sections 3 to 5.) The page's own takes
// (takes.mjs) and its own judge (src/training/judge.js).
//   node scripts/training/first-visit/findings.mjs --set=<dir> --log=<dir> look      chooses the limits on the "look" people, prints them
//   node scripts/training/first-visit/findings.mjs --set=<dir> --log=<dir> score     the limits of judge.js on the "score" people
//   ... wrong                                                                       is the scorer right? (section 4)
import { createJudge, LIMITS, middle } from "../../../src/training/judge.js";
import { read, streams, takesOf } from "./takes.mjs";

/** What was scored: also what missed and is Infinity in judge.js since. */
const SMALL = [Infinity, 4.5, 4.5], SCORED = { ...LIMITS, sayCame: SMALL, sayStayed: SMALL };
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
const creaky = creak.filter((t) => t.half === HALF && t.way === "creak").map((t) => ({ ...t, part: creakyPart(t) })), mostly = all("fry").filter((t) => t.half === HALF), much = creaky.filter((t) => t.part >= 0.25);
const SHARES = { uneven: (t) => t.shares[Infinity], "uneven + holes over .1 s": (t) => t.shares[0.1], "uneven + holes over .15 s": (t) => t.shares[0.15], "uneven + holes over .2 s": (t) => t.shares[0.2] };
const ordinary = () => people.flatMap((p) => usualOf(p));
const shareOver = (l, f, U) => { const o = { F: [], M: [] }; for (const v of by(l, (t) => t.person).values()) o[v[0].sex].push(mean(v.map((t) => (f(t) > U ? 1 : 0)))); return o; };

const line = (o) => SEXES.map((s) => `${pct(o[s].length ? mean(o[s]) : null)} (${o[s].length})`).join(" / ");
if (mode === "look") {
  console.log(`takes that are nearly all creak: ${mostly.length} (${count(mostly)}); real pieces with a quarter or more: ${much.length} (${count(much)})`);
  for (const [name, f] of Object.entries({ "median of all": (t) => 12 * Math.log2(median(t.take.pts.map((p) => p.hz))), "median of the even ones": (t) => (t.regular.length ? 12 * Math.log2(median(t.regular)) : middle(t.take)), "middle 60 %": (t) => middle(t.take) })) {
    const sd = { F: [], M: [] }; for (const p of people) { const l = usualOf(p), v = l.map(f); if (v.length > 3) { const m = mean(v); sd[p.sex].push(v.reduce((a, x) => a + (x - m) ** 2, 0) / (v.length - 1)); } }
    console.log(`scatter of a second saying, ${name}:`, SEXES.map((s) => Math.sqrt(mean(sd[s])).toFixed(3)).join(" / "), "st");
  }
  const best = [];
  for (const [name, f] of Object.entries(SHARES)) for (let U = 0.1; U < 0.61; U += 0.05) { const wrong = worst(shareOver(ordinary(), f, U)), found = mostly.length ? mostly.filter((t) => f(t) > U).length / mostly.length : 0; if (wrong <= 0.04) { best.push([found, name, U, wrong]); break; } }
  best.sort((a, b) => b[0] - a[0]); for (const [found, name, U, wrong] of best) console.log(`unread above ${U.toFixed(2)} (${name}): mostly creaky ${pct(found)} of ${mostly.length}, ordinary at most ${pct(wrong)}`);
  const L0 = { ...LIMITS, stayed: [0, 0, 0], sayCame: [0, 0, 0], sayStayed: [0, 0, 0] }, three = (v) => [v, v, v];
  for (const k of K) {
    const ok = [];
    for (const perDb of [0, 0.1, 0.2, 0.3, 0.4, 0.5]) for (let T = 0.8; T < 3.05; T += 0.1) {
      const j = createJudge({ ...L0, perDb: three(perDb), came: three(T) }); let bad = 0;
      for (const name of ["unchanged", "only louder", "from soft"]) for (const want of [2, -2]) for (const set of ["ears", "avid"]) for (const room of [0, 1]) { bad = Math.max(bad, worst(share(name, want, k, j, told("came", "beyond"), { keep: (p) => p.set === set && p.room === room })), worst(share(name, want, k, j, told("other"), { keep: (p) => p.set === set && p.room === room }))); if (bad > 0.04) break; }
      if (bad > 0.04) continue;
      let W = 2; const found = (w, key) => [w, -w].flatMap((x) => ["ears", "avid"].flatMap((set) => [0, 1].map((room) => share("copy", x, k, j, told(key), { keep: (p) => p.set === set && p.room === room }))));
      while (W < 6.1 && Math.min(...found(W, "came").map(least)) < 0.92) W += 0.5;
      ok.push({ perDb, T, W, found, bad }); break; // a larger T finds fewer
    }
    const win = ok.toSorted((x, y) => x.W - y.W || x.perDb - y.perDb)[0];
    console.log(`${k} usual:`, ok.map((o) => `c ${o.perDb} T ${o.T.toFixed(1)} W ${o.W}`).join(" | "), win && win.W <= 6 ? `-> c ${win.perDb}, T ${win.T.toFixed(1)}, W ${win.W}` : "-> none");
    if (!win || win.W > 6) continue;
    let S = 0; for (let v = 0.2; v < win.T - 0.05; v += 0.1) { const j = createJudge({ ...L0, perDb: three(win.perDb), came: three(win.T), stayed: three(v) }); if (Math.max(...[win.W, -win.W].flatMap((x) => ["ears", "avid"].flatMap((set) => [0, 1].map((room) => worst(share("copy", x, k, j, told("stayed"), { keep: (p) => p.set === set && p.room === room })))))) <= 0.02) S = v; } console.log(`   stayed up to ${S.toFixed(1)}`);
  }
}

/** mean over people with its 90 % interval (people drawn again) and the worst person */
function wide(l) { if (!l.length) return "   -   "; const rnd = dice("again"), m = []; for (let i = 0; i < 2000; i++) { let a = 0; for (let k = 0; k < l.length; k++) a += l[Math.floor(rnd() * l.length)]; m.push(a / l.length); } m.sort((a, b) => a - b); return `${pct(mean(l))}[${pct(m[100]).trim()}, ${pct(m[1899]).trim()}]`; }
const row = (name, o, limit, up = false) => { const bad = SEXES.filter((x) => o[x].length && (up ? mean(o[x]) < limit : mean(o[x]) > limit)); console.log(`${bad.length ? "MISS" : "  ok"} ${name.padEnd(64)} ${SEXES.map((x) => `${wide(o[x])} n ${o[x].length}`).join("  /  ")}   (${up ? "at least" : "at most"} ${100 * limit})`); return !bad.length; };
const worse = (list, up) => ({ F: list.reduce((a, b) => (a && (up ? mean(a.F) <= mean(b.F) : mean(a.F) >= mean(b.F)) ? a : b), null).F, M: list.reduce((a, b) => (a && (up ? mean(a.M) <= mean(b.M) : mean(a.M) >= mean(b.M)) ? a : b), null).M });
/** every limit of the plan for k usual sentences, with this judge */
function table(judge, k, { list = people } = {}) {
  const W = SMALL[k - 1], claims = Number.isFinite(W), at = (...w) => w.filter(Number.isFinite).flatMap((v) => [v, -v]), keep = (p) => list.includes(p), over = (name, wants, is, o = {}) => worse(wants.map((w) => share(name, w, k, judge, is, { keep, ...o })), o.up); let ok = true; const say = (...a) => { ok = row(...a) && ok; };
  console.log(`-- ${k} usual sentence${k > 1 ? "s" : ""}: women / men, mean over people [90 %]`);
  say('J1 unchanged, told "came"', over("unchanged", at(2, W), told("came")), 0.05);
  say('J2 unchanged, told "other" or "beyond"', over("unchanged", at(2, W), told("other", "beyond")), 0.05);
  for (const n of ["only louder", "from soft"]) say(`J3 ${n === "from soft" ? "normal against soft" : "loud against usual"}, told "came"`, over(n, at(2, W), told("came", "beyond")), 0.05);
  say('J3 usual against loud (softer), told "came"', over("only softer", at(2, W), told("came", "beyond")), 0.05);
  say('J4 only nearer, told "came", "other" or "beyond"', over("only nearer", at(2, W), told("came", "other", "beyond")), 0.05);
  if (claims) for (const w of [W, W + 1]) say(`J5 a perfect copy of ${w}, told "came"`, over("copy", at(w), told("came"), { up: true }), 0.9, true); else { console.log("  -- J5: nothing is ever told \"came\" or \"stayed\""); ok = false; }
  if (claims) say('J6 a perfect copy, told "stayed"', over("copy", at(W, W + 1), told("stayed")), 0.05); say('J6 ... "other"', over("copy", at(2, 3, W, W + 1), told("other")), 0.01); say('J6 ... "beyond"', over("copy", at(2, 3, W, W + 1), told("beyond")), 0.05);
  if (claims) { const literal = { F: [], M: [] }; for (const p of list) { const d = drawsOf("copy", p, W, k); if (d.length) literal[p.sex].push(mean(d.map((x) => { const u = x.usual.at(-1), e = { ...u, pts: u.pts.map((q) => ({ t: q.t, hz: q.hz * 2 ** (W / 12) })) }; return judge.compareSentence(x.usual, { st: W }, [e, e, e]).key === "came" ? 1 : 0; }))); } say("J5 the example itself as the try", literal, 1, true); }
  const six = ok;
  say('J8 ordinary tries, told "unread"', over("unchanged", [2], told("unread")), 0.05); say('J8 ... "louder"', over("unchanged", [2], told("louder")), 0.05);
  say('J9 one try, a perfect copy, told "far"', over("copy", at(2, 3, W), hint("far")), 0.05); say('J9 ... "louder"', over("copy", [2, -2], hint("louder")), 0.05); say('J9 ... "unread"', over("copy", [2, -2], hint("unread")), 0.05); say('J9 unchanged, pitch to be left alone, told "far"', over("unchanged", [0], hint("far")), 0.05);
  say('J10 five semitones too far, told "beyond"', over("too far", at(2, W), told("beyond"), { up: true }), 0.9, true); say('J10 ... after one try "far"', over("too far", at(2, W), hint("far"), { up: true }), 0.9, true);
  const line = (n, o) => console.log(`     ${n.padEnd(64)} ${SEXES.map((x) => `${wide(o[x])} n ${o[x].length}`).join("  /  ")}`);
  if (claims) { line('unchanged, told "stayed"', over("unchanged", [W], told("stayed"))); line('unchanged, told "unsure"', over("unchanged", [W], told("unsure"))); line('a perfect copy, told "unsure"', over("copy", [W], told("unsure"))); } line('loud against usual, told "louder"', over("only louder", [2], told("louder"))); line('nearer, told "louder"', over("only nearer", [2], told("louder")));
  if (claims) for (const n of [1, 2]) { line(`${n} ${n > 1 ? "tries" : "try"}: unchanged, told "came"`, over("unchanged", at(W), told("came"), { n })); line(`${n} ${n > 1 ? "tries" : "try"}: a perfect copy of ${W}, told "came"`, over("copy", at(W), told("came"), { up: true, n })); }
  return six;
}
if (mode === "score") {
  const judge = createJudge(SCORED), held = K.filter((k) => table(judge, k)); console.log(`J1 to J6 hold with ${held.length ? held.join(", ") : "none of 1, 2, 3"} usual sentences`);
  for (const [name, list] of [["ears", people.filter((p) => p.set === "ears")], ["avid", people.filter((p) => p.set === "avid")]]) for (const w of [["unchanged", "came"], ["copy", "came"], ["only louder", "came"]]) console.log(`   ${name}: ${w[0]}, told "${w[1]}", 2 usual, want ${SMALL[1]} / -${SMALL[1]}:`, [SMALL[1], -SMALL[1]].map((v) => line(share(w[0], v, 2, judge, told(w[1]), { keep: (p) => list.includes(p) }))).join("   |   "));
  // creak
  for (const [what, pieces] of [["nearly all creak", mostly], ["a quarter creak or more", much]]) {
  const keys = {}, per = { F: new Map(), M: new Map() }; let n = 0;
  for (const t of pieces) { const plain = creak.filter((q) => q.person === t.person && q.way === "modal"); if (plain.length < 2) continue; const example = { st: SMALL[1] }, one = judge.compareSentence(plain.slice(0, 2).map((q) => q.take), example, [t.take, t.take, t.take]).key; keys[one] = (keys[one] ?? 0) + 1; n++; const m = per[t.sex]; if (!m.has(t.person)) m.set(t.person, []); m.get(t.person).push(["came", "stayed", "other", "beyond"].includes(one) ? 1 : 0); }
  row(`J7 tries, ${what} (${n} pieces), told anything about the pitch`, { F: [...per.F.values()].map(mean), M: [...per.M.values()].map(mean) }, 0.05); console.log("     they are told", JSON.stringify(keys));
  }
  // real people, asked for a high and a low voice, against their usual reading
  for (const way of ["highpitch", "lowpitch", "loud"]) for (const size of [2, SMALL[1]]) { const o = {}; const d = { F: [], M: [] }; for (const p of people.filter((q) => q.set === "ears" && q.room === 0)) { const tries = (p.ways[way] ?? []).slice(0, 3), usual = usualOf(p).filter((t) => !tries.some((q) => q.text === t.text)).slice(0, 2); if (tries.length < 3 || usual.length < 2) continue; const want = way === "lowpitch" ? -size : size, f = judge.compareSentence(usual.map((t) => t.take), { st: want }, tries.map((t) => t.take)); o[f.key] = (o[f.key] ?? 0) + 1; d[p.sex].push(mean(tries.map((t) => middle(t.take))) - mean(usual.map((t) => middle(t.take)))); } console.log(`   asked to speak ${way}, example of ${size}: moved ${SEXES.map((x) => `${median(d[x]).toFixed(1)} (${Math.min(...d[x]).toFixed(1)} to ${Math.max(...d[x]).toFixed(1)})`).join(" / ")} st; told`, JSON.stringify(o)); }
}
if (mode === "wrong") {
  const judge = createJudge(SCORED), k = 2, W = SMALL[k - 1], expect = (what, missed) => console.log(`${missed ? "  ok" : "FAIL"} ${what}`), over = (l) => worst(l), J1 = 0.05;
  const plus = (is) => (j, d, e) => is(j, { usual: d.usual, tries: d.tries.map((t) => ({ ...t, pts: t.pts.map((p) => ({ t: p.t, hz: p.hz * 2 ** (2 / 12) })) })) }, e);
  expect("unchanged tries moved by 2 behind the scorer's back miss J1", over(share("unchanged", W, k, judge, plus(told("came")))) > J1);
  expect("copies with the sign turned miss J5", least(share("copy", W, k, judge, (j, d) => told("came")(j, d, { st: -W }))) < 0.9);
  const others = by(people.filter((p) => p.room === 0), (p) => p.set + p.sex), odd = { F: [], M: [] }; for (const l of others.values()) l.forEach((p, i) => { const q = l[(i + 1) % l.length], u = usualOf(p), t = usualOf(q); if (q !== p && u.length > 2 && t.length > 2) odd[p.sex].push(["came", "other", "beyond"].includes(judge.compareSentence(u.slice(0, 2).map((x) => x.take), { st: W }, t.slice(0, 3).map((x) => x.take)).key) ? 1 : 0); }); expect(`another person's tries miss J1 or J2 (${line(odd)})`, worst(odd) > J1);
  const flat = people.map((p) => ({ ...p, ways: Object.fromEntries(Object.entries(p.ways).map(([w, l]) => { const m = mean(mids(l)), v = mean(l.map((t) => t.take.levelDb)); return [w, l.map((t) => moved(t, (["regular", "normal", "arm", "near"].includes(w) ? 0 : 0) + m - middle(t.take), v - t.take.levelDb))]; })) }));
  const real = people.splice(0, people.length, ...flat); drawn.clear(); shifted.clear();
  expect("a perfect reader passes J1, J2, J5, J6", worst(share("unchanged", W, k, judge, told("came", "other", "beyond"))) === 0 && least(share("copy", W, k, judge, told("came"))) > 0.99 && least(share("copy", -W, k, judge, told("came"))) > 0.99); people.splice(0, people.length, ...real);
}
