// limits.mjs — does a calmer line keep what the plan asks (measurements/calm-line-choice-prereg-2026-12-24.md, section 4)? Every limit for women and for men, by the counts of meter.mjs;
// then the plan's choice: the first line of --lines, the strongest first, that holds all of them.
//
//   node scripts/line-truth/limits.mjs --list=<rows.json,..> --page=<dir of session.mjs> [--live=<dir>] --lines=A:<dir>,B:<dir>,... [--out=<json>]
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { computeSummaryStats } from "../../src/utils/sessionStats.js";
import { pitchStatus, PITCH_TARGETS } from "../../src/utils/trainingDirection.js";
import { median, quantile, st } from "./lib.mjs";
import { interval, LATE, readRow, score } from "./meter.mjs";
import { judgePiece, judgeTrack, LEAP, NEAR_MS } from "./truth.mjs";

const ENOUGH = 12000, FEW = 20; // moments of 10 ms: a kind of voice has "more than 2 min"; true pieces the page draws: under that a share says nothing
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), rows = arg.list.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8")));
const lines = [["page", arg.page], ...(arg.live ? [["live", arg.live]] : []), ...arg.lines.split(",").map((l) => l.split(/:(.*)/s).slice(0, 2))], tried = lines.filter(([n]) => n !== "page" && n !== "live").map(([n]) => n);
const near = (a, b) => Math.abs(st(a, b));

/** The number's colour: is the level on the same side of each target as the truth's? -> [looks x targets, the same] */
function colour(row, looks, late) {
  let q = 0, n = 0, same = 0; const T = row.T;
  for (let t = 1500; t < 10 * T.length; t += 50) {
    while (q + 1 < looks.length && looks[q + 1][0] <= t) q++;
    const l = looks[q], now = Math.floor(t / 10) - Math.round(late / 10); if (!l || !(T[now] > 0) || !(l[1] > 0) || !l[3]) continue;
    const W = []; for (let k = Math.max(0, now - 150); k <= now; k++) if (T[k] > 0) W.push(T[k]); if (W.length < 20) continue; const m = median(W);
    for (const target of Object.values(PITCH_TARGETS)) { n++; if (pitchStatus(l[1], target) === pitchStatus(m, target)) same++; }
  }
  return [n, same];
}
/** What a recording would save (sessionStats.js), a frame every 25 ms: from the line's own readings, or from the truth */
const saved = (frames) => Object.keys(PITCH_TARGETS).map((direction) => computeSummaryStats(frames.map(([ms, hz]) => ({ timestampMs: ms, voiced: true, f0: hz, f1: null, f2: null, f3: null, spectralTilt: null, hnr: null })), { directionLog: [{ atMs: 0, direction }] }));
/** -> semitones the saved median and range ends lie from the truth's (mean of the three), points the time on target does (mean of the targets) */
function savedOff(row, points, truth) {
  const own = points.filter((p) => p[1] > 0 && p[2] === 1).filter((_, i) => i % 2); if (own.length < 80 || !truth) return null;
  const a = saved(own.map((p) => [p[0], p[1]])), hz = ["medianF0", "pitchRangeLow", "pitchRangeHigh"].map((k) => near(a[0][k], truth[0][k]));
  return [hz.reduce((x, y) => x + y) / 3, a.reduce((x, s, i) => x + Math.abs(s.pctTimeInPitchTarget - truth[i].pctTimeInPitchTarget), 0) / 3];
}
/**
 * The short pieces the page draws beside a jump (40 ms to .3 s) that the voice did: by its folds, or by the truth track. trueShort() (truth.mjs) does not count all of them: a phrase that
 * glides down into creak has no step in its truth, the line often has one. -> [[point, ...], ...]
 */
function drawnTrue(row, points) {
  const N = points.filter((p) => p[1] > 0 && p[2] === 1), P = []; N.forEach((p, k) => { if (!k || p[0] - N[k - 1][0] > NEAR_MS || near(p[1], N[k - 1][1]) >= LEAP) P.push([]); P.at(-1).push(p); });
  return P.filter((p, k) => {
    const ms = p.at(-1)[0] - p[0][0] + 12.5, beside = (k > 0 && p[0][0] - P[k - 1].at(-1)[0] <= NEAR_MS) || (k + 1 < P.length && P[k + 1][0][0] - p.at(-1)[0] <= NEAR_MS); if (!beside || ms < 37 || ms > NEAR_MS) return false;
    const s = p.map((q) => [(q[0] - LATE.new) / 1000, q[1]]); return ["true", "doubled"].includes((row.closures ? judgePiece(s, row) : judgeTrack(s, row)).what);
  });
}
/** ...and how many of them another line still draws, at least half of each */
const stillDrawn = (pieces, points) => { const have = new Set(points.filter((p) => p[1] > 0).map((p) => `${p[0]} ${p[1]}`)); return pieces.filter((p) => 2 * p.filter((q) => have.has(`${q[0]} ${q[1]}`)).length >= p.length).length; };
/** How much later than on the page the same readings are seen: away from a leap (`after` .3 s of one), and all */
function later(points, page) {
  const at = new Map(page.filter((p) => p[1] > 0 && p[2] === 1).map((p) => [`${p[0]} ${p[1]}`, p[3]])), P = points.filter((p) => p[1] > 0 && p[2] === 1), leaps = [], calm = [], all = []; const L = page.filter((p) => p[1] > 0 && p[2] === 1);
  for (let i = 1; i < L.length; i++) if (L[i][0] - L[i - 1][0] <= 306 && near(L[i][1], L[i - 1][1]) >= 8) leaps.push(L[i][0]);
  let j = 0; for (const p of P) { const s = at.get(`${p[0]} ${p[1]}`); if (s === undefined) continue; while (j + 1 < leaps.length && leaps[j + 1] <= p[0]) j++; all.push(p[3] - s); if (!(leaps[j] <= p[0] && p[0] - leaps[j] <= 300)) calm.push(p[3] - s); }
  return { calm, all };
}

const D = {}; // D[line][sex]: { people: Map(speaker -> sums), groups: { group: sums }, delays: [[group, s]], steady, colour, saved, calm, all, fresh }
const plus = (t, s) => { for (const q in s) t[q] = (t[q] ?? 0) + s[q]; return t; };
for (const r of rows) {
  const row = readRow(r), page = JSON.parse(readFileSync(path.join(arg.page, `${r.id}.json`), "utf8")), T = Array.from(row.T), frames = T.map((hz, i) => [10 * i, hz]).filter((f) => f[1] > 0 && f[1] <= 400), truth = frames.length > 200 ? saved(frames) : null, real = drawnTrue(row, page.points);
  for (const [name, dir] of lines) {
    const S = name === "page" ? page : JSON.parse(readFileSync(path.join(dir, `${r.id}.json`), "utf8")), style = name === "live" ? "live" : "new", z = score(row, S, style);
    const d = ((D[name] ??= {})[r.sex] ??= { people: new Map(), groups: {}, delays: [], steady: [], colour: [0, 0], saved: [], calm: [], all: [], fresh: 0 });
    z.sums.exam = z.strays.reduce((q, v) => q + v.exam, 0); z.sums.real = stillDrawn(real, S.points); z.sums.folds = row.closures ? z.sums.real : 0; d.people.set(r.speaker, plus(d.people.get(r.speaker) ?? {}, z.sums)); plus(d.groups[r.group] ??= {}, z.sums); d.delays.push(...z.delays.map((q) => [r.group, q.after])); for (const x of z.steady) d.steady.push(x);
    const c = colour(row, S.looks, LATE[style]); d.colour[0] += c[0]; d.colour[1] += c[1]; const o = savedOff(row, S.points, truth); d.saved.push(o);
    if (name !== "live") { const l = later(S.points, page.points); for (const x of l.calm) d.calm.push(x); for (const x of l.all) d.all.push(x); const was = new Set(page.points.map((p) => `${p[0]} ${p[1]}`)); d.fresh += S.points.filter((p) => p[1] > 0 && !was.has(`${p[0]} ${p[1]}`)).length; }
  }
}
const total = (people, less) => [...people].filter(([p]) => p !== less).reduce((t, [, s]) => plus(t, s), {}), rate = (t, k) => (6000 * t[k]) / t.n, pc = (a, b) => (100 * a) / b, creak = (t) => t.endsKept + t.insidesKept, f = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : "–");
const after = (d, want = () => true) => d.delays.filter(([g]) => want(g)).map((q) => q[1]), out = {};
for (const name of tried) {
  out[name] = {};
  for (const sex of ["F", "M"]) {
    const d = D[name][sex], b = D.page[sex], l = D.live?.[sex], t = total(d.people), p = total(b.people), L = []; const limit = (what, was, is, ok, more = "") => L.push({ what, was, is, ok, more });
    const less = [...b.people.keys()].sort((x, y) => b.people.get(y).falseJumps - d.people.get(y).falseJumps - (b.people.get(x).falseJumps - d.people.get(x).falseJumps))[0], t1 = total(d.people, less), p1 = total(b.people, less), third = sex === "F" ? 2 / 3 : 1;
    const j = pc(t.falseJumps, p.falseJumps) - 100, j1 = pc(t1.falseJumps, p1.falseJumps) - 100, ci = interval(d.people, (q) => rate(q, "falseJumps"), b.people);
    limit("1 false jumps a minute", rate(p, "falseJumps"), rate(t, "falseJumps"), rate(t, "falseJumps") <= third * rate(p, "falseJumps") + 1e-9, `${f(j, 0)} %, difference ${f(ci[0], 1)} to ${f(ci[1], 1)}`);
    limit("1 ...without the person who gives most", rate(p1, "falseJumps"), rate(t1, "falseJumps"), rate(t1, "falseJumps") <= third * rate(p1, "falseJumps") + 1e-9, `${f(j1, 0)} %`);
    limit("2 sudden drops a minute", rate(p, "drops"), rate(t, "drops"), t.drops <= p.drops, `${p.drops} -> ${t.drops}`);
    limit("3 right %", pc(p.right, p.n), pc(t.right, t.n), pc(p.right, p.n) - pc(t.right, t.n) <= 0.5);
    for (const g of Object.keys(b.groups)) { const x = b.groups[g], y = d.groups[g], big = x.n > ENOUGH; if (x.n) limit(`3 ...${g} (${f(x.n / 6000, 1)} min)`, pc(x.right, x.n), pc(y.right, y.n), pc(x.right, x.n) - pc(y.right, y.n) <= (big ? 0.5 : 1)); }
    limit("4 true short pieces drawn", p.shortsKept, t.shortsKept, t.shortsKept >= 0.9 * p.shortsKept, `${f(pc(t.shortsKept, p.shortsKept), 0)} %`);
    for (const [what, a, c] of [["real creak", creak(p), creak(t)], ["creak at a phrase's end", p.endsKept, t.endsKept], ["creak inside", p.insidesKept, t.insidesKept], ["leaps", p.leapsKept, t.leapsKept]]) limit(`4 ...${what}`, a, c, a < FEW ? null : c >= 0.9 * a, `${f(pc(c, a), 0)} %`);
    for (const [what, k] of [["short pieces of the page's line that the voice did", "real"], ["...those its folds confirm", "folds"]]) limit(`4 ${what}`, p[k], t[k], p[k] < FEW ? null : t[k] >= 0.9 * p[k], `${f(pc(t[k], p[k]), 0)} %`);
    limit("4 creak right %", pc(p.creakRight, p.creakN), pc(t.creakRight, t.creakN), p.creakRight < 100 ? null : t.creakRight >= 0.9 * p.creakRight, `${f(pc(t.creakRight, p.creakRight), 0)} %`);
    const x = after(d), y = after(b), z = l && after(l), gone = (v) => v.filter((q) => q === Infinity).length;
    limit(`5 a true change of register (${y.length}): there after s, middle`, median(y), median(x), median(x) <= median(y) + 0.1 && (!z || median(x) <= median(z)), z ? `live ${f(median(z))}` : ""); limit("5 ...nine of ten", quantile(y, 0.9), quantile(x, 0.9), !z || quantile(x, 0.9) <= quantile(z, 0.9), z ? `live ${f(quantile(z, 0.9))}` : ""); limit("5 ...never", gone(y), gone(x), gone(x) <= gone(y) + 1);
    const deep = (g) => /deep/.test(g); limit(`5 ...between a deep and a light voice (${after(b, deep).length})`, median(after(b, deep)), median(after(d, deep)), !after(b, deep).length || median(after(d, deep)) <= median(after(b, deep)) + 0.1);
    limit("6 the ordinary line later by ms, middle", 0, median(d.calm), median(d.calm) <= 10); limit("6 ...99 of 100", 0, quantile(d.calm, 0.99), quantile(d.calm, 0.99) <= 10); limit("6 ...every reading, mean", 0, d.all.reduce((q, v) => q + v, 0) / d.all.length, null);
    limit("7 drawn where nobody speaks, s a minute", (60 * p.silentDrawn) / p.silentN, (60 * t.silentDrawn) / t.silentN, t.silentDrawn <= p.silentDrawn); limit("7 ...readings the page does not draw", 0, d.fresh, d.fresh === 0);
    limit("8 number within 1 semitone %", pc(p.numberRight, p.numberN), pc(t.numberRight, t.numberN), pc(p.numberRight, p.numberN) - pc(t.numberRight, t.numberN) <= 0.3); limit("8 ...no number %", pc(p.numberNone, p.numberN), pc(t.numberNone, t.numberN), pc(t.numberNone, t.numberN) - pc(p.numberNone, p.numberN) <= 0.3);
    limit("8 number's side of the target right %", pc(b.colour[1], b.colour[0]), pc(d.colour[1], d.colour[0]), pc(b.colour[1], b.colour[0]) - pc(d.colour[1], d.colour[0]) <= 0.3); limit("8 steadiness off by st, middle", median(b.steady), median(d.steady), median(d.steady) <= median(b.steady) + 0.01);
    const both = b.saved.map((q, i) => [q, d.saved[i]]).filter(([q, r]) => q && r), mean = (k, i) => both.reduce((q, v) => q + v[k][i], 0) / both.length;
    limit(`8 saved pitch and range off by st (${both.length} recordings)`, mean(0, 0), mean(1, 0), mean(1, 0) <= mean(0, 0) + 0.05); limit("8 saved time on target off by points", mean(0, 1), mean(1, 1), mean(1, 1) <= mean(0, 1) + 0.3);
    // reported, not judged
    for (const [what, k] of [["true jumps a minute", "trueJumps"], ["jumps nobody can decide, a minute", "unsureJumps"], ["jumps the exam's rule calls false, a minute", "exam"]]) limit(`- ${what}`, rate(p, k), rate(t, k), null);
    out[name][sex] = L;
  }
}
for (const sex of ["F", "M"]) { console.log(`\n## ${sex === "F" ? "women" : "men"} | page | ${tried.join(" | ")}`); out[tried[0]][sex].forEach((l, i) => console.log(`${l.what} | ${f(l.was)} | ${tried.map((n) => { const q = out[n][sex][i]; return `${f(q.is)}${q.more ? ` (${q.more})` : ""} ${q.ok === null ? "-" : q.ok ? "ok" : "FAILS"}`; }).join(" | ")}`)); }
const holds = (n) => ["F", "M"].every((s) => out[n][s].every((l) => l.ok !== false)); console.log(`\n${tried.map((n) => `${n}: ${holds(n) ? "holds all" : `fails ${["F", "M"].map((s) => `${s} ${out[n][s].filter((l) => l.ok === false).map((l) => l.what.replace(/ \(.*| a minute$/, "")).join("; ") || "nothing"}`).join(" / ")}`}`).join("\n")}\nchosen: ${tried.find(holds) ?? "NOTHING"}`);
if (arg.out) writeFileSync(arg.out, JSON.stringify(out));
