// own.mjs — the rule of measurements/own-voice-prereg-2026-12-22.md, amendment 2 (src/audio/ownVoice.js): is another voice refused, does the user keep theirs?
//
//   node scripts/voice-rules/own.mjs --out=<dir of sets.py and posts.mjs> [--practice=<dir>] [--from=net|ac] [--only=<rule: 8/120/0.15/10/20 or "shipped">] [--part=0/2] [--closed] [--json=<file>]
//   node scripts/voice-rules/own.mjs --fresh=<dir with the sets fresh, fresh-quiet> --actors=<dir with the set actors> --only=...
//   node scripts/voice-rules/own.mjs --choose=<json,json,...>     the plan's choice from the files of --json
//
// A rule = belowDb / memoryS / share / trustS / longestS. (Its first form, which knew only the user's last 8 s: commit 8efd0b5.)
// Scenes are put together from the posts of single recordings (they come one after the other, never at once). Women and men apart.
import { createOwnVoice, OWN_VOICE } from "../../src/audio/ownVoice.js";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { args, hopLine, mean, median, quantile, streams } from "./lib.mjs";

const n1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "-"), n2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "-");
function choose(summary) {
  console.log("\nrule | keeps every limit | missed | people losing: three EARS tests + practice sessions | in turn with a video at -18 dB, let through");
  for (const [l, s] of Object.entries(summary)) console.log(`${l.padEnd(19)} | ${s.limits.every(([, ok]) => ok) ? "yes" : "no "} | ${s.limits.filter(([, ok]) => !ok).map(([x]) => x).join("; ") || "-"} | ${s.lost} | ${n1(s.turn)}`);
  const able = Object.entries(summary).filter(([, s]) => s.limits.every(([, ok]) => ok)).sort(([a, x], [b, y]) => x.lost - y.lost || x.turn - y.turn || parseFloat(b) - parseFloat(a));
  console.log(able.length ? `chosen: ${able[0][0]}` : "no rule keeps every limit: FAILED");
}
if (args.choose) { choose(Object.assign({}, ...args.choose.split(",").map((f) => JSON.parse(readFileSync(f, "utf8"))))); process.exit(0); }

const from = args.from ?? "net", closed = "closed" in args, [part, parts] = (args.part ?? "0/1").split("/").map(Number);
const read = (x) => { const [belowDb, memoryS, share, trustS, longestS] = x.split("/").map(Number); return { belowDb, memoryS, share, trustS, longestS }; };
const all = [6, 8, 10].flatMap((b) => ["120/0.15", "200/0.1"].flatMap((m) => [10, 12].flatMap((t) => [12, 20].map((l) => `${b}/${m}/${t}/${l}`))));
const rules = args.only === "shipped" ? { shipped: OWN_VOICE } : Object.fromEntries((args.only ? [args.only] : all).filter((_, i) => i % parts === part).map((x) => [x, read(x)]));
if (!Object.values(rules)[0]) throw new Error("no rule");

/** a stream -> hops { db, voice }: both lines' newest value describes a moment in the chunk three before the newest (90 and 77.5 ms before its end), as createOwnVoiceFeed pairs them */
const hops = (r) => { const pitch = from === "ac" ? r.posts.ac : hopLine(r.posts); return r.posts.level.map((_, k) => ({ db: r.posts.level[Math.max(0, k - 3)], voice: pitch[k] > 0 && r.posts.vad[k] !== 0 })); };
const load = (dir, sets) => streams(dir, sets).map((r) => ({ ...r, hops: hops(r) }));
const cut = (h, a, sec, db = 0) => h.slice(a * 40, (a + sec) * 40).map((x) => ({ ...x, db: x.db + db }));
const GAP = 0.5;
/** scenes in a row, each a list of hops or a number: seconds of silence -> { kept: per scene the share (%) of voiced hops without a "no", no: seconds refused, longest: the longest refusal, s of voice in a row } */
function play(rule, scenes) {
  const v = createOwnVoice(rule); let t = 0, wait = 0, longest = 0;
  const no = [], kept = scenes.map((s, i) => {
    no[i] = 0; if (typeof s === "number") { t += s; return null; }
    let n = 0; for (const h of s) { t += 0.025; const own = v.push(t, h.db, h.voice); if (!h.voice) continue; n++; if (own === false) { no[i] += 0.025; longest = Math.max(longest, wait += 0.025); } else wait = 0; }
    return n ? 100 * (1 - no[i] * 40 / n) : null;
  });
  return { kept, no, longest };
}
const sexes = (list) => ["F", "M"].map((s) => [s === "F" ? "women" : "men", list.filter((x) => x.sex === s)]).filter(([, v]) => v.length);
const lost = (rows, below = 80) => rows.filter((x) => x.value !== null && x.value < below).length, values = (rows) => rows.map((x) => x.value).filter((x) => x !== null);
const each = (f) => (rows) => sexes(rows).every(([, v]) => f(v)), atMost = (n, of, below) => (rows) => lost(rows, below) <= n * rows.length / of + 1e-9;

const dir = args.fresh ?? args.out, fresh = "fresh" in args, readers = closed ? [] : load(dir, fresh ? "fresh" : "reading"), soft = closed ? [] : load(dir, fresh ? "fresh-quiet" : "quiet"), people = {};
if (!fresh) for (const r of load(dir, closed ? "closed" : "styles")) (people[r.speaker] ??= { sex: r.sex, speaker: r.speaker })[r.voice] = r.hops;
if (!closed && !fresh && existsSync(path.join(dir, "whisper.0.json"))) for (const r of load(dir, "whisper")) people[r.speaker].W = r.hops;
const EARS = Object.values(people), practice = args.practice ? load(args.practice, "practice") : [], actors = {};
if (args.actors) for (const r of load(args.actors, "actors")) (actors[r.speaker] ??= { sex: r.sex, speaker: r.speaker })[r.voice] = r.hops;
const ACTORS = Object.values(actors), quietOf = (i, lag, d) => soft.find((s) => s.speaker === readers[(i + lag) % readers.length].speaker && s.down === d).hops;

const summary = {};
for (const [name, rule] of Object.entries(rules)) {
  const S = summary[name] = { limits: [], lost: 0, turn: NaN };
  console.log(`\nrule ${name}: ${JSON.stringify(rule)}, pitch from ${from}`);
  const row = (label, rows, limit, ok, other = false) => { // rows: { sex, value = % kept, or let through }
    const passed = ok ? ok(rows) : null; if (ok) S.limits.push([label, passed]);
    console.log(`  ${label.padEnd(62)} ${sexes(rows).map(([who, v]) => `${who} median ${n1(median(values(v)))}, worst tenth ${n1(quantile(values(v), other ? 0.9 : 0.1))}, over 20 % lost ${lost(v)}/${v.length}`).join(" | ")}${limit ? `   ${passed ? "ok" : "MISSED"} (${limit})` : ""}`);
  };
  const one = (list, f) => list.map((x, i) => ({ sex: x.sex, speaker: x.speaker, value: f(x, i) })), mostLost = (label, seconds) => { const m = Math.max(...seconds), ok = m <= 20.05; S.limits.push([label, ok]); console.log(`  ${label.padEnd(62)} ${n1(m)} s of voice   ${ok ? "ok" : "MISSED"} (at most 20)`); };
  if (readers.length) {
    const others = (off, user = 20) => readers.flatMap((r, i) => [7, 23].map((lag) => { const d = -off, q = [10, 14, 18].includes(d); return { sex: r.sex, value: play(rule, [cut(r.hops, 0, user), GAP, q ? cut(quietOf(i, lag, d), 0, 12) : cut(readers[(i + lag) % readers.length].hops, 0, 12, off)]).kept[2] }; }));
    const through = each((v) => median(values(v)) <= 10 && quantile(values(v), 0.9) <= 30), few = "median <= 10, worst tenth <= 30, each";
    for (const off of [-6, -10, -14, -22]) row(`OTHER voice at ${off} dB after 20 s of the user, let through`, others(off), null, null, true);
    row("OTHER voice at -18 dB after 20 s of the user, let through", others(-18), few, through, true); row("OTHER voice at -18 dB after 50 s of the user, let through", others(-18, 50), few, through, true);
    row("OTHER voice at -18 dB after only 4 s of the user", others(-18, 4), null, null, true);
    row("user, nothing changes, 50 s", one(readers, (r) => play(rule, [r.hops]).kept[0]), "at most 1 of 40 loses over 5 %, each", each((v) => lost(v, 95) <= Math.max(1, v.length / 40)));
    for (const x of [4, 8, 12]) row(`user, a loud start of ${x} s at +14 dB, the next 10 s`, one(readers, (r) => play(rule, [cut(r.hops, 0, x, 14), cut(r.hops, x, 10)]).kept[1]), "median >= 80, each", each((v) => median(values(v)) >= 80));
    for (const x of [6, 12, 20]) row(`user, 20 s usual, ${x} s at +14 dB, the next 20 s`, one(readers, (r) => play(rule, [cut(r.hops, 0, 20), cut(r.hops, 20, x, 14), cut([...r.hops, ...r.hops], 20 + x, 20)]).kept[2]), "at most 2 of 80 lose over 20 %", atMost(2, 80));
    row("user, twice as far (6 dB less) after 15 s, 15 s", one(readers, (r) => play(rule, [cut(r.hops, 0, 15), cut(r.hops, 15, 15, -6)]).kept[1]), "at most 2 of 80 lose over 20 %", atMost(2, 80));
    row("user, 10 dB less after 15 s, 15 s", one(readers, (r) => play(rule, [cut(r.hops, 0, 15), cut(r.hops, 15, 15, -10)]).kept[1]));
    row("user, 6 minutes of silence after 20 s, then 14 dB less, 20 s", one(readers, (r) => play(rule, [cut(r.hops, 0, 20), 360, cut(r.hops, 20, 20, -14)]).kept[2]), "at most 2 of 80 lose over 20 %", atMost(2, 80));
    mostLost("longest wait after a lasting change of 6, 10, 14, 20 dB", [6, 10, 14, 20].flatMap((d) => readers.map((r) => play(rule, [r.hops, cut(r.hops, 0, 50, -d), cut(r.hops, 0, 20, -d)]).longest)));
    for (const d of [14, 16]) for (const [a, b] of [[8, 8], [15, 15], [40, 10]]) {
      const x = readers.map((r) => play(rule, Array.from({ length: 8 }, (_, j) => [cut(r.hops, (j * 5) % (51 - a), a), GAP, cut(r.hops, (j * 5 + 9) % (51 - b), b, -d), GAP]).flat())), softs = (p) => [0, 1, 2, 3, 4, 5, 6, 7].map((j) => p.kept[4 * j + 2]);
      const label = `in turn, ${a} s loud, ${b} s ${d} dB softer, 8 rounds`; mostLost(`${label}: most lost`, x.map((p) => p.no.reduce((s, v) => s + v, 0)));
      row(`${label}: soft, rounds 5 to 8`, readers.map((r, i) => ({ sex: r.sex, value: mean(softs(x[i]).slice(4)) })), "at most 2 of 80 lose over 20 %", atMost(2, 80));
    }
    for (const off of [-10, -14, -18]) {
      const x = readers.map((r, i) => { const q = quietOf(i, 7, -off); return play(rule, [cut(q, 0, 20), GAP, cut(r.hops, 0, 10), GAP, cut(q, 0, 12), GAP, cut(r.hops, 10, 40), GAP, cut(q, 0, 12)]).kept; });
      console.log(`  a video first, 20 s at ${off} dB, then 10 s of the user: user kept ${n1(median(x.map((y) => y[2])))} % (worst ${n1(Math.min(...x.map((y) => y[2])))}), then the video 12 s: let through ${n1(median(x.map((y) => y[4])))} %; 40 s of the user (kept ${n1(median(x.map((y) => y[6])))} %), the video: ${n1(median(x.map((y) => y[8])))} %`);
    }
    for (const off of [-14, -18]) {
      const x = readers.map((r, i) => { const q = quietOf(i, 7, -off); return play(rule, [cut(r.hops, 0, 20), GAP, ...Array.from({ length: 6 }, (_, k) => cut(q, (k % 2) * 10, 10)), cut(r.hops, 20, 10), GAP, cut(q, 0, 12)]).kept; });
      console.log(`  a video of 60 s at ${off} dB, user silent: let through per 10 s ${[2, 3, 4, 5, 6, 7].map((k) => n1(mean(x.map((y) => y[k]).filter((v) => v !== null)))).join(", ")} % (mean); then the user: kept ${n1(median(x.map((y) => y[8])))} % (worst tenth ${n1(quantile(x.map((y) => y[8]), 0.1))}); the video again: ${n1(median(x.map((y) => y[10])))} %`);
    }
    for (const off of [-10, -14, -18]) {
      const x = readers.map((r, i) => { const q = quietOf(i, 7, -off), p = play(rule, Array.from({ length: 12 }, (_, k) => [cut(r.hops, (k * 4) % 45, 5), 0.3, cut(q, (k * 4) % 16, 5), 0.3]).flat()).kept, m = (k) => mean(p.filter((v, j) => j % 4 === k && v !== null)); return [m(0), m(2)]; });
      if (off === -18) S.turn = mean(x.map((y) => y[1]));
      console.log(`  user and video (${off} dB) in turn every 5 s, 2 minutes: user kept ${n1(median(x.map((y) => y[0])))} % (worst tenth ${n1(quantile(x.map((y) => y[0]), 0.1))}), video let through ${n1(mean(x.map((y) => y[1])))} % (mean)`);
    }
  }
  if (EARS.length) {
    const pair = (a, b, db = 0) => one(EARS, (p) => play(rule, [cut(p[a], 0, 15), cut(p[b], 0, 12, db)]).kept[1]), loudness = (h) => quantile(h.filter((x) => x.voice).map((x) => x.db), 0.7);
    const tests = [["high voice, then low", pair("H", "L"), 3], ["loud voice, then usual", pair("O", "R"), 6], ["usual deep voice, then a light one 8 dB softer", one(EARS, (p) => play(rule, [cut(p.L, 0, 15), cut(p.H, 0, 12, loudness(p.L) - 8 - loudness(p.H))]).kept[1]), 6]];
    for (const [label, rows, n] of tests) { row(label, rows, `at most ${n} of 40 lose over 20 %`, atMost(n, 40)); S.lost += lost(rows); }
    let second = 0; // the user's other voice, softer than the one before (amendment 3)
    for (const less of [10, 12]) for (const [a, b, label] of [["L", "H", "usual deep voice, then a light one"], ["H", "L", "light voice, then a deep one"]]) {
      const rows = one(EARS, (p) => play(rule, [cut(p[a], 0, 15), cut(p[b], 0, 12, loudness(p[a]) - less - loudness(p[b]))]).kept[1]); row(`${label} ${less} dB softer`, rows); second += lost(rows);
    }
    console.log(`    these four together: ${second} of ${4 * EARS.length} lose over 20 %`);
    row("loud voice, then low", pair("O", "L")); row("high voice, then usual", pair("H", "R")); row("low voice, then high", pair("L", "H"));
    if (EARS[0].W) {
      const x = EARS.map((p) => { const said = play(rule, [cut(p.R, 0, 15), GAP, p.W, GAP, cut(p.R, 15, 10)]).kept, voiced = p.W.filter((h) => h.voice).length / p.W.length; return { sex: p.sex, voiced: 100 * voiced, no: said[2] === null ? 0 : voiced * (100 - said[2]), after: said[4] }; });
      console.log(`  usual voice 15 s, whispering 40 s, usual voice 10 s: ${sexes(x).map(([w, v]) => `${w} a pitch in ${n1(mean(v.map((y) => y.voiced)))} % of the whispered time, a "no" in ${n1(mean(v.map((y) => y.no)))} % (most ${n1(Math.max(...v.map((y) => y.no)))}); afterwards kept ${n1(median(v.map((y) => y.after)))} %`).join(" | ")}`);
    }
  }
  if (practice.length) {
    const rows = [], by = {};
    for (const r of practice) {
      const v = createOwnVoice(rule); let n = 0, no = 0, wait = 0, longest = 0;
      r.hops.forEach((h, k) => { const t = (k + 1) / 40, own = v.push(t, h.db, h.voice); if (!h.voice) return; const name = r.turns.findLast((x) => x.start <= t - 0.05)?.name; const c = ((by[name] ??= {})[r.id] ??= { sex: r.sex, n: 0, no: 0 }); c.n++; n++; if (own === false) { c.no++; no++; longest = Math.max(longest, wait += 0.025); } else wait = 0; });
      rows.push({ sex: r.sex, speaker: r.speaker, value: 100 * (1 - no / n), longest });
    }
    row("a practice session of 17 parts, whole", rows, "median >= 99, worst tenth >= 95, each", each((v) => median(values(v)) >= 99 && quantile(values(v), 0.1) >= 95)); S.lost += lost(rows, 95);
    console.log(`    over 5 % lost in ${lost(rows, 95)}/${rows.length} sessions; the most ${n1(100 - Math.min(...values(rows)))} %; a refusal of over 3 s of voice in ${rows.filter((x) => x.longest > 3).length}, the longest ${n1(Math.max(...rows.map((x) => x.longest)))} s`);
    console.log(`    parts that lose over 20 %: ${Object.entries(by).map(([k, v]) => [k, Object.values(v).filter((c) => c.no > 0.2 * c.n).length, Object.keys(v).length]).filter(([, a]) => a).sort((a, b) => b[1] - a[1]).map(([k, a, b]) => `${k} ${a}/${b}`).join(", ") || "none"}`);
  }
  if (ACTORS.length) {
    row("neutral, angry, neutral again: the last part", one(ACTORS, (p) => play(rule, [p.neutral, GAP, p.angry, GAP, p.neutral]).kept[4]), "at most 5 of 91 lose over 20 %", atMost(5, 91));
    for (const x of [4, 8, 12]) row(`an angry start of ${x} s, then neutral, the next 10 s`, one(ACTORS, (p) => play(rule, [cut(p.angry, 0, x), cut(p.neutral, 0, 10)]).kept[1]), "median >= 80, each", each((v) => median(values(v)) >= 80));
    const from8 = (h, j) => cut([...h, ...h, ...h], (j * 8) % Math.floor(h.length / 40), 8), x = ACTORS.map((p) => play(rule, Array.from({ length: 8 }, (_, j) => [from8(p.angry, j), GAP, from8(p.neutral, j), GAP]).flat()));
    mostLost("angry and neutral in turn, 8 s each, 8 rounds: most lost", x.map((p) => p.no.reduce((s, v) => s + v, 0)));
    row("angry and neutral in turn: neutral, rounds 5 to 8", ACTORS.map((p, i) => ({ sex: p.sex, value: mean([4, 5, 6, 7].map((j) => x[i].kept[4 * j + 2]).filter((v) => v !== null)) })), "at most 5 of 91 lose over 20 %", atMost(5, 91));
    const gap = ACTORS.map((p) => { const l = (h) => quantile(h.filter((y) => y.voice).map((y) => y.db), 0.8); return { sex: p.sex, value: l(p.angry) - l(p.neutral) }; });
    console.log(`  angry over neutral, dB: ${sexes(gap).map(([w, v]) => `${w} median ${n1(median(values(v)))}, most ${n1(Math.max(...values(v)))}`).join(" | ")}`);
  }
}
if (args.json) writeFileSync(args.json, JSON.stringify(summary));
choose(summary);
