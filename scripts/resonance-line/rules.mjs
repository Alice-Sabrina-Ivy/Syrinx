// rules.mjs — the rules of measurements/resonance-line-prereg-2026-12-22.md on the network's answers (raws.mjs, steady.mjs). Women and men apart.
//   node scripts/resonance-line/rules.mjs --rule=old|broken|whisper|held|catching --out=<dir of sets.py> --raws=<dir>
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { answers, args, median, SEXES, shown, sound, STEP_S, streams, U_PERCENT, WIDE, withAnswers } from "./lib.mjs";

const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "-"), f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "-"), sum = (a) => a.reduce((x, y) => x + y, 0), pct = (a, b) => (100 * a) / b;
const group = (r) => (r.group === "made creak" ? "made creak" : r.set), SETS = ["reading", "styles", "creak", "made creak"];

const join = (a, b) => { const n = a.posts.net.length, raw = new Float32Array(a.raw.length + b.raw.length); raw.set(a.raw); for (let i = 0; i < b.raw.length; i += WIDE) { raw.set(b.raw.subarray(i, i + WIDE), a.raw.length + i); raw[a.raw.length + i] += n; } return { raw, posts: { vad: [...a.posts.vad, ...b.posts.vad], p: [...a.posts.p, ...b.posts.p], net: [...a.posts.net, ...b.posts.net] }, at: a.raw.length / WIDE }; };
const own = () => withAnswers(args.out, "reading,styles,creak"), sexOf = (r) => r.sex;

function old() {
  const R = own(), Q = withAnswers(args.out, "quiet"), cand = [Infinity, 0.5, 1, 1.5, 2, 3];
  for (const r of R) r.s = shown(r.raw, r.posts);
  const after = [14, 18].flatMap((d) => R.filter((r) => r.set === "reading").map((r) => { const q = Q.find((x) => x.speaker === r.speaker && x.down === d), j = join(r, q); return { d, sex: r.sex, s: shown(j.raw, j.posts), at: j.at }; }));
  for (const X of cand) {
    const lost = SETS.map((g) => SEXES.map(([, x]) => { const S = R.filter((r) => group(r) === g && r.sex === x).flatMap((r) => r.s); return pct(S.filter((s) => s.fresh && s.missed >= X).length, S.filter((s) => s.fresh).length); }));
    // from the softer voice's first sound until the value no longer stands as of now; and by the study's rule alone, whose evidence only fades
    const stands = (is) => [14, 18].map((d) => SEXES.map(([, x]) => after.filter((a) => a.d === d && a.sex === x).map((a) => { const T = a.s.slice(a.at), first = T.findIndex((s) => s.heard), end = T.findIndex((s, i) => i >= first && !is(s)); return STEP_S * ((end < 0 ? T.length : end) - first); })));
    const say = (v) => [14, 18].map((d, i) => `-${d} dB ${v[i].map((q) => `${f2(median(q))} (longest ${f2(Math.max(...q))})`).join(" / ")}`).join(", ");
    console.log(`${X === Infinity ? "no rule" : `X = ${X} s`} | time as of now lost, ${SETS.map((g, i) => `${g} ${lost[i].map(f2).join(" / ")}`).join(", ")} % | the value stands as of now after the voice became softer: ${say(stands((s) => s.fresh && s.missed < X))} s${X === Infinity ? ` (without the 0.65 s: ${say(stands((s) => s.sure))} s)` : ""}`);
  }
}

function whisper() {
  const R = own(), Q = withAnswers(args.out, "whisper"), cand = [Infinity, 0.25, 0.5, 1, 2];
  const info = (r, S) => sum(S.map((s, k) => (s.counts ? Math.exp(Math.min(12, r.raw[WIDE * k + 2])) : 0))), T = steady().filter((r) => r.row.kind !== "L");
  const base = new Map(R.map((r) => { const s = shown(r.raw, r.posts); return [r, { info: info(r, s), now: pct(s.filter((q) => q.now).length, s.filter((q) => q.heard).length) }]; }));
  for (const W of cand) {
    const wh = SEXES.map(([, x]) => { const S = Q.filter((r) => r.sex === x).map((r) => { const s = shown(r.raw, r.posts, { W }); return pct(s.filter((q) => q.now && q.heard).length, s.filter((q) => q.heard).length); }).filter(Number.isFinite); return { mean: sum(S) / S.length, worst: Math.max(...S), n: S.length }; }); // (a whisper the voice detector never hears is not one of them)
    const lost = SETS.map((g) => SEXES.map(([, x]) => { const P = R.filter((r) => group(r) === g && r.sex === x).map((r) => { const s = shown(r.raw, r.posts, { W }); return { info: info(r, s), now: pct(s.filter((q) => q.now).length, s.filter((q) => q.heard).length), base: base.get(r) }; }); return [100 - pct(sum(P.map((p) => p.info)), sum(P.map((p) => p.base.info))), sum(P.map((p) => p.base.now - p.now)) / P.length]; }));
    const err = SEXES.map(([, x]) => { const e = T.filter((r) => r.row.sex === x).map((r) => steadyError(r, W)); return sum(e) / e.length; });
    console.log(`${W === Infinity ? "no rule  " : `W = ${W} s`.padEnd(9)} | whisper as of now ${wh.map((w) => `${f1(w.mean)} (worst person ${f1(w.worst)}, n ${w.n})`).join(" / ")} % | information lost, % (time as of now lost, points): ${SETS.map((g, i) => `${g} ${lost[i].map(([a, b]) => `${f2(a)} (${f2(b)})`).join(" / ")}`).join(", ")} | error after an exact change ${err.map(f2).join(" / ")} %`);
  }
}
/** the bench's steady set: { row, posts, raw } */
function steady() { return readdirSync(args.steady).filter((f) => f.endsWith(".posts.json")).map((f) => { const { row, ...posts } = JSON.parse(readFileSync(path.join(args.steady, f), "utf8")); return { row, posts, raw: sound(path.join(args.steady, f.replace(".posts.json", ".f32"))) }; }); }
/** mean |shown change - true change| in the 20 s from 3 s after it, against the same voice's own mean before it (%) */
function steadyError(r, W) { const s = shown(r.raw, r.posts, { W }), now = (a, z) => { const v = s.filter((q) => q.now && q.t > a && q.t <= z).map((q) => q.u * U_PERCENT); return v; }, before = now(4, 24), m = sum(before) / before.length, d = now(27, 47).map((v) => Math.abs(v - m - r.row.steps[1][1])); return sum(d) / d.length; }

function held() { // what the shipped worker's "held note" verdict dims of the line
  for (const g of SETS) console.log(`${g.padEnd(10)} ${SEXES.map(([w, x]) => { let n = 0, dim = 0; for (const r of own().filter((q) => group(q) === g && q.sex === x)) { const P = JSON.parse(readFileSync(path.join(args.raws, `${r.id}.shipped.json`), "utf8")), s = shown(r.raw, r.posts); let i = -1; for (const q of s) { while (i + 1 < P.length && P[i + 1].t <= q.t) i++; if (q.now) { n++; dim += P[i]?.verdict === "sustained"; } } } return `${w} ${f1(pct(dim, n))} % of the time as of now`; }).join(", ")}`);
}

function broken() { // first = limited to full scale; B2 = beyond twice full scale: 0 (B1 of the plan was not needed)
  const R = streams(args.out, "reading").filter((_, i) => i % 7 === 0).slice(0, 12), at = [8.013, 14.4, 21.777], LIMIT = { first: Infinity, B2: 2 };
  for (const [form, beyond] of Object.entries(LIMIT)) {
    const T = {}, clean = (y) => { for (let i = 0; i < y.length; i++) if (!(Math.abs(y[i]) <= 1)) y[i] = !(Math.abs(y[i]) <= beyond) ? 0 : y[i] > 0 ? 1 : -1; return y; };
    for (const r of R) {
      const x = sound(r.file).subarray(0, 30 * 48000), plain = shown(answers(x), r.posts);
      for (const [name, v] of [["NaN", NaN], ["infinity", Infinity], ["30", 30], ["a million", 1e6]]) for (const n of [1, 100]) {
        const y = x.slice(); for (const a of at) y.fill(v, Math.round(a * 48000), Math.round(a * 48000) + n);
        const s = shown(answers(clean(y)), r.posts);
        for (const [i, a] of at.entries()) { let last = 0, other = 0; s.forEach((q, k) => { if (!(q.t > a && q.t < (at[i + 1] ?? 30) - 0.1)) return; if (q.now !== plain[k].now) other += STEP_S; else if (q.now && Math.abs(q.u - plain[k].u) * U_PERCENT > 1) last = q.t - a; }); (T[`${name}, ${n} in a row`] ??= []).push({ last, other }); }
      }
    }
    console.log(form); for (const [k, v] of Object.entries(T)) console.log(`  ${k.padEnd(24)} off by more than 1 %: over 1 s after it in ${v.filter((q) => q.last > 1).length} of ${v.length} (median ${f2(median(v.map((q) => q.last)))}, worst ${f2(Math.max(...v.map((q) => q.last)))} s); shown at other moments for ${f2(sum(v.map((q) => q.other)) / v.length)} s on average, at most ${f2(Math.max(...v.map((q) => q.other)))}`);
  }
}

const catching = async () => (await import("./catching.mjs")).default();
await { old, whisper, held, broken, catching }[args.rule]();
