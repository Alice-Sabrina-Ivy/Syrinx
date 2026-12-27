// findings.mjs — what does the page say after one try to people whose truth is known? (measurements/training-first-visit-plan-2026-12-27.md, sections 3 to 5 and
// amendment 7.) The page's own takes (takes.mjs) and its own judge (src/training/judge.js). How "it came along" and "it stayed" were tried over three tries, and
// missed: this file at commit 6887e5d7.
//   node scripts/training/first-visit/findings.mjs --set=<dir> --log=<dir> [--half=look|score]
import { createJudge, middle } from "../../../src/training/judge.js";
import { read, streams, takesOf } from "./takes.mjs";

if (process.argv.slice(2).some((a) => !/^--\w+(=.*)?$/.test(a))) { console.error("what is that? --name=value only"); process.exit(2); }
const dirs = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("="))), HALF = dirs.half ?? "score", SEXES = ["F", "M"], DRAWS = 60, USUAL = 2, judge = createJudge();
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
function dice(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; h = (h + 0x6d2b79f5) | 0; return ((h ^ (h >>> 14)) >>> 0) / 4294967296; }; }
const pick = (l, n, rnd) => { const s = l.slice(); for (let i = 0; i < n; i++) { const j = i + Math.floor(rnd() * (s.length - i)); [s[i], s[j]] = [s[j], s[i]]; } return s.slice(0, n); };
const by = (l, key) => { const m = new Map(); for (const v of l) { const k = key(v); if (!m.has(k)) m.set(k, []); m.get(k).push(v); } return m; };

// ---- the takes, and what the words themselves do to them taken out
const all = (name) => { const n = read(`${dirs.set}/${name}.json`).filter((r) => r.room === 0).length, l = streams(dirs, name, (r) => r.room === 0); if (l.length !== n) { console.log(`STOP: ${name} has a log of ${l.length} of ${n} streams only`); process.exit(2); } return l.flatMap((r) => takesOf(dirs, r)); };
const moved = (t, st, db = 0) => ({ ...t, take: { ...t.take, pts: st ? t.take.pts.map((p) => ({ ...p, hz: p.hz * 2 ** (st / 12) })) : t.take.pts, levelDb: t.take.levelDb + db } });
const said = (t) => t.take.pts.length >= 20 && middle(t.take) !== null, mids = (l) => mean(l.map((t) => middle(t.take)));
/** ears: the words' part of a piece = what it does in the other people of the same sex, in the usual voice */
function withoutWordsEars(takes) {
  const off = [...by(takes.filter((t) => t.way === "regular" && said(t)), (t) => t.stream).values()].flatMap((l) => { const m = mids(l), d = mean(l.map((t) => t.take.levelDb)); return l.map((t) => ({ person: t.person, key: `${t.sex} ${t.text}`, st: middle(t.take) - m, db: t.take.levelDb - d })); }), words = by(off, (o) => o.key);
  return takes.filter(said).flatMap((t) => { const o = (words.get(`${t.sex} ${t.text}`) ?? []).filter((v) => v.person !== t.person); return o.length ? [moved(t, -mean(o.map((v) => v.st)), -mean(o.map((v) => v.db)))] : []; });
}
/** avid: the same words in the same person's other loudnesses, each against its own middle */
function withoutWordsAvid(takes) {
  return [...by(takes.filter(said), (t) => t.stream).values()].flatMap((l) => {
    const base = new Map([...by(l, (t) => t.way)].map(([w, v]) => [w, { st: mids(v), db: mean(v.map((t) => t.take.levelDb)) }]));
    return l.flatMap((t) => { const o = l.filter((v) => v.text === t.text && v.way !== t.way); return o.length >= 2 ? [moved(t, -mean(o.map((v) => middle(v.take) - base.get(v.way).st)), -mean(o.map((v) => v.take.levelDb - base.get(v.way).db)))] : []; });
  });
}
const people = [["ears", withoutWordsEars(all("ears")), "regular"], ["avid", withoutWordsAvid(all("avid")), "normal"]].flatMap(([set, l, way]) => [...by(l.filter((t) => t.half === HALF), (t) => t.stream)].map(([id, v]) => ({ id, set, person: v[0].person, sex: v[0].sex, usual: v.filter((t) => t.way === way), loud: v.filter((t) => t.way === "loud") })));
console.log(`${HALF}: ${["ears", "avid"].map((s) => `${s} ${SEXES.map((x) => people.filter((p) => p.set === s && p.sex === x).length).join(" women, ")} men`).join("; ")}. ${USUAL} usual sentences, one try with other words, ${DRAWS} draws a person`);

/** DRAWS times two usual sentences and a try with other words, moved by so many semitones: the share of answers a person, then over people */
function share(key, want, move, { from = "usual", ask = "afterTry" } = {}) {
  const out = { F: [], M: [] };
  for (const p of people) {
    const rnd = dice(`${p.id} ${key} ${want} ${move} ${from}`), texts = [...new Set(p[from].map((t) => t.text))], got = [];
    for (let i = 0; i < DRAWS && texts.length; i++) {
      const [text] = pick(texts, 1, rnd), rest = p.usual.filter((t) => t.text !== text); if (rest.length < USUAL) continue;
      const usual = pick(rest, USUAL, rnd).map((t) => t.take), t = moved(p[from].find((v) => v.text === text), move).take, f = ask === "afterTry" ? judge.afterTry(usual, { st: want }, t) : judge.compareTry(judge.clearest(usual), { st: want }, t, usual);
      got.push(f.key === key ? 1 : 0);
    }
    if (got.length) out[p.sex].push(mean(got));
  }
  return out;
}
const pct = (v) => (100 * v).toFixed(1).padStart(5);
function wide(l) { if (!l.length) return "    -"; const rnd = dice("again"), m = []; for (let i = 0; i < 2000; i++) { let a = 0; for (let k = 0; k < l.length; k++) a += l[Math.floor(rnd() * l.length)]; m.push(a / l.length); } m.sort((a, b) => a - b); return `${pct(mean(l))} [${pct(m[100]).trim()}, ${pct(m[1899]).trim()}]`; }
let missed = 0;
/** the worse of several shares, for women and for men */
function row(name, list, limit, up = false) {
  const o = Object.fromEntries(SEXES.map((s) => [s, list.map((v) => v[s]).toSorted((a, b) => (up ? mean(a) - mean(b) : mean(b) - mean(a)))[0]])), bad = limit !== null && SEXES.some((s) => (up ? mean(o[s]) < limit : mean(o[s]) > limit)); missed += bad;
  console.log(`${limit === null ? "    " : bad ? "MISS" : "  ok"} ${name.padEnd(66)} ${SEXES.map((s) => `${wide(o[s])} n ${o[s].length}`).join("  /  ")}${limit === null ? "" : `   (${up ? "at least" : "at most"} ${100 * limit})`}`);
}
const beside = { ask: "compareTry" }, both = (...w) => w.flatMap((v) => [v, -v]);
console.log("women / men, mean over people [90 %]");
row('J8 an ordinary try, told "unread"', [share("unread", 2, 0)], 0.05); row('J8 ... "louder"', [share("louder", 2, 0)], 0.05);
row('J9 a perfect copy, told "far"', both(2, 3).map((w) => share("far", w, w)), 0.05); row('J9 ... "louder"', both(2).map((w) => share("louder", w, w)), 0.05); row('J9 ... "unread"', both(2).map((w) => share("unread", w, w)), 0.05);
row('J9 unchanged, the pitch to be left alone, told "far"', [share("far", 0, 0)], 0.05); row('J10 five semitones past the example, told "far"', both(2, 3).map((w) => share("far", w, w + 5 * Math.sign(w))), 0.9, true);
row('beside each other: a perfect copy, told "beyond"', both(2, 3).map((w) => share("beyond", w, w, beside)), 0.05); row('... "louder"', both(2).map((w) => share("louder", w, w, beside)), 0.05); row('... five semitones past it, told "beyond"', both(2, 3).map((w) => share("beyond", w, w + 5 * Math.sign(w), beside)), 0.9, true);
row('no limit: a loud try, told "louder"', [share("louder", 2, 0, { from: "loud" })], null); row('no limit: a perfect copy of 2, told "about as high as before"', both(2).map((w) => share("same", w, w, beside)), null); row('no limit: unchanged, told "about as high as before"', both(2).map((w) => share("same", w, 0, beside)), null);
console.log(missed ? `${missed} missed` : "all hold"); process.exit(0);
