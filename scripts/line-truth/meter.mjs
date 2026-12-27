// meter.mjs — counts what a line did wrong and what it kept: false jumps and drops a minute, stray pieces by length, place and cause, and apart from them the true short pieces, true changes
// of register, right / wrong / nothing drawn, the Hz number and steadiness. Women and men apart, 90 % intervals over people.
//
//   node scripts/line-truth/meter.mjs --list=<rows.json,..> --lines=<name>:<dir of session.mjs>[:new|live] [--lines=...] [--out=<json>] [--strays=<json>] [--group]
//        [--against=<name>: the difference of every other line to this one, the same people drawn]
// rows: { id, file, sex, speaker, group } with <file without .f32>.truth.npy, .kind.npy (float32, one per 10 ms) and, with a laryngograph, .closures.npy; sure: the voice was made to do what the truth says; what: "voice" (default) or "none"
// (nobody speaks: only the seconds with a line count). The truth's index i = i * 10 ms of the sound; a line is read LATE ms later (its own delay, measured on glides).
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createSteadinessTracker } from "../../src/audio/steadiness.js";
import { readNpy } from "../net-kernel/npy.mjs";
import { judge, offChart } from "../live-check/score.mjs";
import { lineOf, median, quantile, st, STYLES } from "./lib.mjs";
import { judgePiece, judgeTrack, LEAP, NEAR_MS, trueChanges, trueShort } from "./truth.mjs";

export const LATE = { new: 80, live: 115 }; // ms, --late=<name>:<ms> for another; the page's own figures (scripts/live-check, "the line lies late by") are 5 ms more: its canvas is a frame behind
const CHART = STYLES.new; // 50-400 Hz: what a voice does under 75 Hz counts against a line that cannot show it, too
const npy = (f) => { const a = readNpy(readFileSync(f)); if (!a) throw new Error(`${f}: not a plain float array`); return a; };

/** A row's truth and, for the strays, its sound at 16 kHz (every third sample is enough to ask whether it repeats: the voice lies under 4 kHz after the mean of three) */
export function readRow(r) {
  const b = r.file.replace(/\.f32$/, ""), T = npy(`${b}.truth.npy`).data, K = npy(`${b}.kind.npy`).data, c = existsSync(`${b}.closures.npy`) ? npy(`${b}.closures.npy`) : null;
  let x = null; return { ...r, T, K, closures: c && Array.from({ length: c.shape[0] }, (_, i) => [c.data[2 * i], c.data[2 * i + 1]]), get x() { if (x) return x; const f = readFileSync(r.file), y = new Float32Array(f.buffer.slice(f.byteOffset, f.byteOffset + f.length)); x = new Float32Array(Math.floor(y.length / 3)); for (let i = 0; i < x.length; i++) x[i] = (y[3 * i] + y[3 * i + 1] + y[3 * i + 2]) / 3; return x; } };
}

const zero = () => ({ n: 0, right: 0, half: 0, double: 0, other: 0, none: 0, near: 0, creakN: 0, creakRight: 0, undecided: 0, undecidedDrawn: 0, silentN: 0, silentDrawn: 0, jumps: 0, falseJumps: 0, trueJumps: 0, unsureJumps: 0, doubledJumps: 0, drops: 0, shorts: 0, shortsKept: 0, ends: 0, endsKept: 0, insides: 0, insidesKept: 0, leaps: 0, leapsKept: 0, numberN: 0, numberRight: 0, numberNone: 0, steadyN: 0 });

/** One recording and one line -> { sums, strays, delays, number, steady } */
export function score(row, session, styleName, late = LATE[styleName]) {
  const style = STYLES[styleName], { T, K } = row, line = lineOf(session.points, style), o = zero(), F = T.length, at = (i) => line.at(10 * i + late), solid = (i) => { const v = at(i); return v && !v.grey ? v : null; };
  const lastTrue = (i) => { for (let k = 0; k < 30; k++) for (const j of [i - k, i + k]) if (T[j] > 0) return T[j]; return null; };
  if (row.what === "none") { for (let i = 0; i < F; i++) { o.silentN++; if (solid(i)) o.silentDrawn++; } return { sums: o, strays: [], delays: [], steady: [], shorts: [] }; }
  const wide = new Uint8Array(F); let far = 99; for (let i = 0; i < F; i++) { far = T[i] === 0 ? far + 1 : 0; wide[i] = far > 20; } far = 99; for (let i = F - 1; i >= 0; i--) { far = T[i] === 0 ? far + 1 : 0; if (far <= 5) wide[i] = 0; } // .2 s after the voice, .05 s before it: there the line may still be right
  for (let i = 0; i < F; i++) {
    const v = solid(i);
    if (T[i] === 0) { if (wide[i]) { o.silentN++; if (v) o.silentDrawn++; } continue; }
    if (!(T[i] > 0)) { o.undecided++; if (v) o.undecidedDrawn++; continue; }
    if (T[i] > CHART.high || (!v && offChart(T[i], CHART))) continue;
    const w = judge(v ? v.hz : null, T[i], K[i]), creak = K[i] >= 1 && K[i] <= 3; o.n++; o[w]++; if (v && Math.abs(st(v.hz, T[i])) <= 1) o.near++; if (creak) { o.creakN++; if (w === "right") o.creakRight++; }
  }
  // ---- jumps, and the stray piece behind each
  const N = line.nodes.filter((p) => p[2] >= 0.9).filter((p, k, A) => !k || p[0] !== A[k - 1][0] || p[1] !== A[k - 1][1]), idx = (t) => Math.round((t - late) / 10), P = []; let down = null;
  N.forEach((p, k) => { if (!k || p[0] - N[k - 1][0] > NEAR_MS || Math.abs(st(p[1], N[k - 1][1])) >= LEAP) P.push([]); P.at(-1).push(p); });
  const info = P.map((v) => ({ v, ms: Math.round(v.at(-1)[0] - v[0][0] + (styleName === "new" ? 12.5 : 25)), hz: median(v.map((p) => p[1])) })), strays = new Map(), said = new Map();
  const WRONG = ["half", "double", "multiple", "other", "silent"];
  // a piece beside a jump: all of it up to .3 s, of a longer one the .1 s next to the jump
  const say = (p, end) => {
    const v = p.ms <= NEAR_MS ? p.v : p.v.filter((q) => (end ? p.v.at(-1)[0] - q[0] : q[0] - p.v[0][0]) <= 100), key = `${p.v[0][0]} ${p.ms <= NEAR_MS || end}`; if (said.has(key)) return said.get(key);
    const s = v.map((q) => [(q[0] - late) / 1000, q[1]]), j = row.closures ? judgePiece(s, row) : judgeTrack(s, row);
    if (j.what === "silent" && v.filter((q) => { const t = lastTrue(idx(q[0])); return t && Math.abs(st(q[1], t)) <= 2; }).length > v.length / 2) j.what = "true"; // held on, or a little before or after the voice, at the voice's own pitch
    said.set(key, j); return j;
  };
  for (let k = 1; k < P.length; k++) {
    const A = info[k - 1], B = info[k], step = st(B.v[0][1], A.v.at(-1)[1]); if (B.v[0][0] - A.v.at(-1)[0] > NEAR_MS) continue; o.jumps++;
    const ja = say(A, true), jb = say(B, false), fa = WRONG.includes(ja.what), fb = WRONG.includes(jb.what), rank = { true: 0, doubled: 1, unsure: 2, undecided: 2 }, most = Math.max(rank[ja.what] ?? 3, rank[jb.what] ?? 3), really = ["trueJumps", "doubledJumps", "unsureJumps", "falseJumps"][most]; o[really]++;
    const bad = (rank[ja.what] ?? 3) !== (rank[jb.what] ?? 3) ? ((rank[ja.what] ?? 3) > (rank[jb.what] ?? 3) ? A : B) : A.ms <= B.ms ? A : B, j = bad === A ? ja : jb; // the false one, or the unsure one, or the shorter
    if (!strays.has(bad)) {
      const x0 = idx(bad.v[0][0]), x1 = idx(bad.v.at(-1)[0]), S = Array.from(T.slice(Math.max(0, x0), x1 + 1)), voice = S.filter((t) => !(t === 0)).length / Math.max(1, S.length), on = (i) => { for (let q = -3; q <= 3; q++) if (T[i + q] > 0 || Number.isNaN(T[i + q])) return true; return false; }, ref = lastTrue(idx(bad.v[bad.v.length >> 1][0]));
      let head = 0, tail = 0; while (head < 40 && on(x0 - head)) head++; while (tail < 40 && on(x1 + tail)) tail++;
      strays.set(bad, { id: row.id, speaker: row.speaker, sex: row.sex, group: row.group, s: +((bad.v[0][0] - late) / 1000).toFixed(3), at: +((B.v[0][0] - late) / 1000).toFixed(3), ms: bad.ms, hz: Math.round(bad.hz), ref: ref && Math.round(ref), beside: Math.round((bad === A ? B : A).hz), what: j.what, share: +j.share.toFixed(2), rate: j.rate && Math.round(j.rate), all: j.all, place: voice < 0.5 ? "outside the voice" : head < 10 && tail < 10 ? "whole short word" : head < 10 ? "word start" : tail < 10 ? "word end" : "inside", jumps: 0, exam: 0 });
    }
    const ta = lastTrue(idx(A.v.at(-1)[0])), tb = lastTrue(idx(B.v[0][0])), z = strays.get(bad); z.jumps++; if (!(ta && tb && Math.abs(st(tb, ta)) >= 4)) z.exam++; // exam: jumps that scripts/live-check/score.mjs calls false
    if (really === "falseJumps") { if (step < 0 && fb) down = B.v[0][0]; else if (step > 0 && fa && down !== null && B.v[0][0] - down < 1000) { o.drops++; down = null; } }
  }
  // ---- true short pieces, where the truth is sure of them (a laryngograph, or a voice made to do it): kept when half of their moments are right
  const shorts = (row.closures || row.sure ? trueShort(row) : []).map((q) => { let r = 0, n = 0; for (let i = q.a; i <= q.b; i++) if (T[i] > 0) { const v = solid(i); if (!v && offChart(T[i], CHART)) continue; n++; if (judge(v ? v.hz : null, T[i], K[i]) === "right") r++; } return { ...q, id: row.id, n, kept: n ? r / n : null }; }).filter((q) => q.n >= 3);
  for (const q of shorts) { const k = { "creak at the end": "ends", "creak inside": "insides", leap: "leaps" }[q.what], yes = q.kept >= 0.5; o.shorts++; o[k]++; if (yes) { o.shortsKept++; o[`${k}Kept`]++; } }
  // ---- after a true change of register: when is a right point of the new voice on the screen, and how old was the sound then
  const seen = session.points.filter((p) => p[1] > 0 && (p[2] === 1 || (!style.links && p[2] === 2))), delays = trueChanges(row).map((c) => {
    for (const p of seen) { const i = idx(p[0]); if (i < c.i - 1 || i > c.i + 200) continue; if (Math.abs(st(p[1], c.to)) < 5 && (() => { for (let q = -2; q <= 2; q++) if (T[i + q] > 0 && judge(p[1], T[i + q], K[i + q]) === "right") return true; return false; })()) return { ...c, id: row.id, sex: row.sex, after: (p[3] - 10 * c.i) / 1000 }; }
    return { ...c, id: row.id, sex: row.sex, after: Infinity };
  });
  // ---- the number and steadiness as they stand, 20 looks a second, against the same readouts of the truth
  let q = 0; const S = createSteadinessTracker(), true1 = [], steady = []; for (let k = 0; k < F / 2.5; k++) { const i = Math.round(2.5 * k), v = T[i] > 0 ? T[i] : null; S.push(v, k * 0.025); const r = S.read(); true1.push(r.held ? null : r.value); }
  for (let t = 1500; t < 10 * F; t += 50) {
    while (q + 1 < session.looks.length && session.looks[q + 1][0] <= t) q++;
    const l = session.looks[q], i = Math.floor(t / 10), now = i - Math.round(late / 10); if (!l || !(T[now] > 0)) continue;
    const W = []; for (let k = Math.max(0, now - 150); k <= now; k++) if (T[k] > 0) W.push(T[k]); if (W.length < 20) continue; o.numberN++;
    if (!(l[1] > 0) || !l[3]) o.numberNone++; else if (Math.abs(st(l[1], median(W))) <= 1) o.numberRight++;
    const s = true1[Math.floor((t - late) / 25)]; if (s !== null && s !== undefined && l[2] >= 0) { o.steadyN++; steady.push(Math.abs(l[2] - s)); }
  }
  return { sums: o, strays: [...strays.values()], delays, steady, shorts };
}

/** 90 % interval of a figure over people: rows of sums by person. With `less`, of figure(people) - figure(less), the same people drawn for both */
export function interval(people, figure, less = null, times = 1000) {
  const P = [...people.keys()]; if (P.length < 4) return [NaN, NaN]; let s = 7; const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296, out = [];
  const add = (t, p) => { for (const q in t) t[q] += p[q]; };
  for (let k = 0; k < times; k++) { const t = zero(), u = zero(); for (let i = 0; i < P.length; i++) { const p = P[Math.floor(rnd() * P.length)]; add(t, people.get(p)); if (less) add(u, less.get(p)); } out.push(figure(t) - (less ? figure(u) : 0)); }
  const v = out.filter(Number.isFinite); return [quantile(v, 0.05), quantile(v, 0.95)];
}
export const FIGURES = {
  "false jumps a minute": (t) => (6000 * t.falseJumps) / t.n, "of that sudden drops and back": (t) => (6000 * t.drops) / t.n, "jumps to or from the strong pulses of a doubled voice, a minute": (t) => (6000 * t.doubledJumps) / t.n, "jumps that may be true, a minute": (t) => (6000 * t.unsureJumps) / t.n, "true jumps a minute": (t) => (6000 * t.trueJumps) / t.n,
  "right %": (t) => (100 * t.right) / t.n, "within 1 semitone %": (t) => (100 * t.near) / t.n, "half %": (t) => (100 * t.half) / t.n, "double %": (t) => (100 * t.double) / t.n, "elsewhere %": (t) => (100 * t.other) / t.n, "nothing drawn %": (t) => (100 * t.none) / t.n, "creak right %": (t) => (100 * t.creakRight) / t.creakN,
  "true short pieces kept %": (t) => (100 * t.shortsKept) / t.shorts, "- creak at a phrase's end %": (t) => (100 * t.endsKept) / t.ends, "- creak inside %": (t) => (100 * t.insidesKept) / t.insides, "- leaps %": (t) => (100 * t.leapsKept) / t.leaps,
  "drawn where nobody speaks, s a minute": (t) => (60 * t.silentDrawn) / t.silentN, "drawn where the truth is undecided %": (t) => (100 * t.undecidedDrawn) / t.undecided,
  "number within 1 semitone %": (t) => (100 * t.numberRight) / t.numberN, "no number %": (t) => (100 * t.numberNone) / t.numberN,
};
export const COUNT = { "true short pieces kept %": "shorts", "- creak at a phrase's end %": "ends", "- creak inside %": "insides", "- leaps %": "leaps", "creak right %": "creakN" };

function main() {
  const A = process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s)), arg = Object.fromEntries(A), rows = arg.list.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8"))), lates = Object.fromEntries(A.filter((a) => a[0] === "late").map((a) => a[1].split(":")));
  const lines = A.filter((a) => a[0] === "lines").map((a) => { const m = /^([^:]+):(.*?)(?::(new|live))?$/.exec(a[1]); return { name: m[1], dir: m[2], style: m[3] ?? (m[1] === "live" ? "live" : "new") }; });
  const all = { strays: {}, delays: {}, figures: {}, shorts: {} }, sums = {}, put = (k, who, s) => { const m = (sums[k] ??= new Map()), t = m.get(who) ?? zero(); for (const q in t) t[q] += s[q]; m.set(who, t); }, steady = {};
  for (const r of rows) { const row = readRow(r); for (const l of lines) {
    const f = path.join(l.dir, `${r.id}.json`); if (!existsSync(f)) throw new Error(`no line for ${r.id} in ${l.dir}`);
    const s = score(row, JSON.parse(readFileSync(f, "utf8")), l.style, lates[l.name] ? Number(lates[l.name]) : undefined);
    for (const g of ["all", ...("group" in arg ? [r.group] : [])]) { put(`${g}|${r.sex}|${l.name}`, r.speaker, s.sums); (steady[`${g}|${r.sex}|${l.name}`] ??= []).push(...s.steady); }
    (all.strays[l.name] ??= []).push(...s.strays); (all.delays[l.name] ??= []).push(...s.delays); (all.shorts[l.name] ??= []).push(...s.shorts);
  } }
  const groups = [...new Set(Object.keys(sums).map((k) => k.split("|").slice(0, 2).join("|")))];
  for (const g of groups) {
    const [group, sex] = g.split("|"), T = lines.map((l) => { const t = zero(); for (const s of sums[`${g}|${l.name}`].values()) for (const q in t) t[q] += s[q]; return t; });
    console.log(`\n## ${group}, ${{ F: "women", M: "men" }[sex] ?? sex}: ${sums[`${g}|${lines[0].name}`].size} people, ${(T[0].n / 6000).toFixed(1)} min of voice with a known pitch`); console.log(["", ...lines.map((l) => l.name), ...lines.filter((l) => arg.against && l.name !== arg.against).map((l) => `${l.name} - ${arg.against}`)].join(" | "));
    for (const [name, fig] of Object.entries(FIGURES)) { const v = lines.map((l, i) => { const x = fig(T[i]), c = interval(sums[`${g}|${l.name}`], fig); ((all.figures[g] ??= {})[name] ??= {})[l.name] = [x, ...c]; return Number.isFinite(x) ? `${x.toFixed(1)} (${c[0].toFixed(1)}-${c[1].toFixed(1)})` : "–"; }); const base = lines.findIndex((l) => l.name === arg.against), more = base < 0 ? [] : lines.filter((l, i) => i !== base).map((l) => { const c = interval(sums[`${g}|${l.name}`], fig, sums[`${g}|${arg.against}`]), d = fig(T[lines.indexOf(l)]) - fig(T[base]); return `${d > 0 ? "+" : ""}${d.toFixed(1)} (${c[0].toFixed(1)} to ${c[1].toFixed(1)})`; });
      if (v.some((x) => x !== "–")) console.log(`${name}${COUNT[name] ? ` (n ${T[0][COUNT[name]]})` : ""} | ${[...v, ...more].join(" | ")}`); }
    console.log(`steadiness off by, middle (st) | ${lines.map((l) => median(steady[`${g}|${l.name}`]).toFixed(2)).join(" | ")}`);
    if (group === "all") { const D = lines.map((l) => all.delays[l.name].filter((d) => d.sex === sex).map((d) => d.after)); if (D[0].length) console.log(`after a true change of register (n ${D[0].length}): right line on the screen after s, middle / 90 of 100 / never | ${D.map((d) => `${median(d).toFixed(2)} / ${quantile(d, 0.9).toFixed(2)} / ${d.filter((q) => q === Infinity).length}`).join(" | ")}`); }
  }
  for (const l of lines) for (const sex of ["F", "M"]) { const Z = all.strays[l.name].filter((z) => z.sex === sex), tab = (f, X = Z) => { const c = {}; for (const z of X) c[f(z)] = (c[f(z)] ?? 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", "); }, bad = Z.filter((z) => !["true", "doubled", "unsure", "undecided"].includes(z.what)); if (Z.length) console.log(`\n${l.name}, ${sex}: ${Z.length} stray pieces. What was there: ${tab((z) => z.what)}\n  the false ones by length: ${tab((z) => (z.ms <= 50 ? "a to 50 ms" : z.ms <= 100 ? "b to 100" : z.ms <= 200 ? "c to 200" : z.ms <= 400 ? "d to 400" : "e longer"), bad)}; by place: ${tab((z) => z.place, bad)}; they lie ${tab((z) => (z.hz < z.beside ? "under" : "over"), bad)} the line`); }
  if (arg.out) writeFileSync(arg.out, JSON.stringify({ figures: all.figures, delays: all.delays, shorts: all.shorts })); if (arg.strays) writeFileSync(arg.strays, JSON.stringify(all.strays));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
