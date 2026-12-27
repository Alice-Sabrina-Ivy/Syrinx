// eval.mjs — faint-voice study: the bars of measurements/resonance-faint-voice-prereg-2026-12-15.md.
//   node scripts/resonance/faint/eval.mjs run  --root=<dir> --split=dev [--cands=S0,...] [--shard=i/n]   -> posts/<split>-<i>.jsonl
//   node scripts/resonance/faint/eval.mjs eval --root=<dir> --split=dev
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import { load, bins, replay, toU, fromU, clampEdge, SCORERS, ROUND3 } from "./replay.mjs";
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const root = path.resolve(arg("root", "build/resonance-faint")), split = arg("split", "dev"), [si, sn] = arg("shard", "0/1").split("/").map(Number);
// T1 / T2 in u: the frozen line through dev's clean medians ("fit" below prints it)
const CAL = { T1: [-0.254, 1.04], T2: [-0.389, 0.903], "M0-8m": [0.036, 0.994], "M0-12": [-0.220, 1.003], "M0-12m": [-0.216, 1.007], "M1-8": [-0.210, 1.054], "M1-8m": [-0.199, 1.054], "M1-12": [-0.403, 0.810], "M1-12m": [-0.391, 0.820], "M2-8": [-0.310, 0.932], "M2-8m": [-0.263, 0.929], "M2-12": [-0.506, 0.557], "M2-12m": [-0.460, 0.552], "M1": [-0.199, 1.054], "M1s": [-0.206, 1.050], "M1t": [-0.197, 1.052], "M1ts": [-0.197, 1.052] };
const ramp = (x, w) => Math.min(1, Math.max(0, x / w));
const atEnd = (v) => Math.abs(v) >= clampEdge, ok = (v) => v !== null && !atEnd(v), U = (b) => (b.leS === null ? null : toU("le", b.leS));
// blended values stay just inside vtln's range, so the cue's edge rule only ever judges vtln's own
const inside = (u) => (u === null ? null : Math.max(-0.239, Math.min(0.239, fromU(u))));
const T = (b, k) => (ok(b.v[k]) ? CAL[k][0] + CAL[k][1] * toU("vtln", b.v[k]) : null), avg = (x, y) => (x === null ? y : y === null ? x : (x + y) / 2);
const ROBUST = { LEs: U, T1: (b) => T(b, "T1"), T2: (b) => T(b, "T2"), T1e: (b) => avg(T(b, "T1"), U(b)), T2e: (b) => avg(T(b, "T2"), U(b)) };
const blend = (v, x, w) => (w >= 1 || x === null ? v : !ok(v) || w <= 0 ? inside(x) : inside(w * toU("vtln", v) + (1 - w) * x));
const R1 = {
  FUSE: (b) => blend(b.v[0], b.le === null ? null : toU("le", b.le), 0.5), LE: (b) => (b.le === null ? null : inside(toU("le", b.le))),
  ...Object.fromEntries(Object.entries(ROBUST).map(([k, f]) => [k, (b) => inside(f(b))])),
  ...Object.fromEntries([["K", 14, 20], ["Kb", 17, 23]].flatMap(([n, lo, hi]) => Object.entries(ROBUST).map(([k, f]) => [`${n}-${k}`, (b) => (b.steep === null ? b.v[0] : blend(b.v[0], f(b), ramp(hi - b.steep, hi - lo)))]))),
};
// round 2. A blend whose robust part is empty or at an end is empty too: vtln alone is what went wrong there.
const NS = Object.keys(SCORERS), wK = (b) => (b.steep === null ? 1 : ramp(20 - b.steep, 6)), wN = (b) => Math.min(wK(b), b.snr === null ? 1 : ramp(b.snr - 10, 10));
const strict = (v, x, w) => (w >= 1 ? v : x === null ? null : blend(v, x, w));
const R2 = Object.fromEntries(NS.flatMap((k) => [[k, (b) => inside(T(b, k))], [`K-${k}`, (b) => strict(b.v[0], T(b, k), wK(b))], [`N-${k}`, (b) => strict(b.v[0], T(b, k), wN(b))]]));
const R3 = Object.fromEntries(ROUND3.flatMap((k) => [["A", 10], ["B", 14]].flatMap(([n, lo]) => [0, 1, 2].map((q) => [`${n}${q}-${k}`, (b) => {
  const w = Math.min(b.steep === null ? 1 : ramp(lo + 6 - b.steep, 6), b.snr === null || q === 0 ? 1 : ramp(b.snr - 5 * q, 10)); return strict(b.v[0], T(b, k), w); }]))));
const round = +arg("round", 3), SC = round === 3 ? ROUND3 : NS;
export const CANDS = { S0: (b) => b.v[0], ...(round === 1 ? R1 : round === 2 ? R2 : R3) };
// the bins of a stream, kept in <root>/bins-<round>/
function cached(j, id) {
  const f = path.join(root, `bins-${round}`, `${id}.json`); if (existsSync(f)) return JSON.parse(readFileSync(f, "utf8"));
  const B = round === 1 ? bins(j, [], ["T1", "T2"]) : bins(j, [], [], SC); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(B)); return B;
}
const pick = arg("cands", Object.keys(CANDS).join(",")).split(",");
if (process.argv[2] === "run") {
  mkdirSync(path.join(root, "posts"), { recursive: true }); const out = [];
  const list = ["ls", "dig"].flatMap((s) => JSON.parse(readFileSync(path.join(root, `${s}-${split}.json`), "utf8")));
  for (const { file, ...it } of list.filter((_, i) => i % sn === si)) {
    const j = load(root, it.id), B = cached(j, it.id), snr = B.filter((b) => b.snr !== null && b.v[0] !== null).map((b) => b.snr).sort((a, b) => a - b);
    for (const c of pick) out.push(JSON.stringify({ ...it, cand: c, snr: snr.length ? +snr[snr.length >> 1].toFixed(1) : null, posts: replay(j, B, CANDS[c]).posts.map((p) => [+p[0].toFixed(2), p[1] === null ? null : +p[1].toFixed(4), p[3]]) }));
  }
  writeFileSync(path.join(root, "posts", `${split}-${arg("tag", "a")}-${si}.jsonl`), out.join("\n") + "\n");
} else if (process.argv[2] === "fit") { // each estimator against S0: medians of the clean N, U, D streams
  const med = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; }, P = Object.fromEntries((round === 1 ? ["T1", "T2"] : SC).map((k) => [k, []]));
  for (const it of JSON.parse(readFileSync(path.join(root, `ls-${split}.json`), "utf8")).filter((r) => r.cond === "clean" && "NUD".includes(r.var))) {
    const B = cached(load(root, it.id), it.id), m = (k) => med(B.map((b) => b.v[k]).filter((v) => v !== null).map((v) => toU("vtln", v)));
    for (const k in P) P[k].push([m(k), m(0), it.sex, it.var]);
  }
  for (const [k, p] of Object.entries(P)) { const n = p.length, mx = p.reduce((a, v) => a + v[0], 0) / n, my = p.reduce((a, v) => a + v[1], 0) / n, b = p.reduce((a, v) => a + (v[0] - mx) * (v[1] - my), 0) / p.reduce((a, v) => a + (v[0] - mx) ** 2, 0); console.log(k, `[${(my - b * mx).toFixed(3)}, ${b.toFixed(3)}]`, "residual SD", Math.sqrt(p.reduce((a, v) => a + (v[1] - my - b * (v[0] - mx)) ** 2, 0) / n).toFixed(3), "n", n); }
} else if (process.argv[2] === "eval") {
  const med = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return !s.length ? NaN : s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
  const R = {}, FAINT = ["r12", "r6", "soft", "soft12", "soft6", "tap12", "steep", "steep12", "steep6", "alt"], DF = ["r12", "soft6", "steep", "steep6", "alt"], RC = ["r12", "soft12", "steep", "steep6"];
  for (const f of readdirSync(path.join(root, "posts")).filter((f) => f.startsWith(`${split}-`))) for (const l of readFileSync(path.join(root, "posts", f), "utf8").split("\n").filter(Boolean)) {
    const r = JSON.parse(l); if (!pick.includes(r.cand)) continue; r.v = r.posts.filter((p) => p[1] !== null && p[2]); r.m = med(r.v.map((p) => p[1])); ((R[r.cand] ??= {})[`${r.speaker}|${r.var}|${r.cond}`] = r);
  }
  const all = Object.values(R.S0), spk = (set, s) => [...new Set(all.filter((r) => r.set === set && r.sex === s).map((r) => r.speaker))];
  const f = (x, n = 2) => (Number.isFinite(x) ? x.toFixed(n) : "—");
  const measure = (C) => {
    const o = { per: {} };
    for (const s of "FM") {
      const L = spk("ls", s), G = spk("dig", s), g = (k) => C[k], ref = (k) => R.S0[`${k}|N|clean`].m, q = (o[s] = {});
      const err = (c) => L.map((k) => Math.abs(g(`${k}|N|${c}`).m - ref(k))), far = (K, c) => { let a = 0, n = 0; for (const k of K) for (const p of g(`${k}|N|${c}`).v) { n++; if (Math.abs(p[1] - ref(k)) >= 1) a++; } return [a, n]; };
      q.E = mean(FAINT.flatMap(err)); const tot = (x) => (100 * x.reduce((a, v) => a + v[0], 0)) / x.reduce((a, v) => a + v[1], 0);
      q.X = tot(FAINT.map((c) => far(L, c))); q.Xd = tot(DF.map((c) => far(G, c)));
      const st = (c) => L.map((k) => (g(`${k}|U|${c}`).m - g(`${k}|D|${c}`).m) / 2); q.resp = mean(RC.flatMap(st)); q.lost = RC.flatMap(st).filter((x) => !(x > 0)).length; q.respC = mean(st("clean"));
      q.dC = mean(err("clean")); q.sdC = med(L.map((k) => sd(g(`${k}|N|clean`).v.map((p) => p[1])))); q.sdD = med(G.map((k) => sd(g(`${k}|N|clean`).v.map((p) => p[1]))));
      { let a = 0, n = 0; for (const k of G) { const r = g(`${k}|N|clean`); for (const p of r.v) { n++; if (Math.abs(p[1] - r.m) >= 1) a++; } } q.XdC = (100 * a) / n; }
      q.cov = 100 * mean(L.map((k) => g(`${k}|N|clean`).v.length / g(`${k}|N|clean`).posts.length)); q.covN = 100 * mean(FAINT.flatMap((c) => L.map((k) => g(`${k}|N|${c}`).v.length / g(`${k}|N|${c}`).posts.length)));
      q.t50 = med(L.flatMap((k) => ["SU", "SD"].map((v) => { const P = g(`${k}|${v}|clean`).posts.filter((p) => p[1] !== null), at = 22, sg = v === "SU" ? 1 : -1, a = med(P.filter((p) => p[0] > at - 6 && p[0] <= at).map((p) => p[1])), b = med(P.filter((p) => p[0] > at + 12).map((p) => p[1])); if (!((b - a) * sg > 0.3)) return Infinity; const h = P.find((p) => p[0] > at && (p[1] - (a + b) / 2) * sg >= 0); return h ? h[0] - at : Infinity; })));
      for (const c of ["clean", "r20", ...FAINT]) (o.per[c] ??= {})[s] = `${f(mean(err(c)))} ${f(tot([far(L, c)]), 0)}%`;
    }
    const post = (s) => spk("ls", s).flatMap((k) => FAINT.flatMap((c) => C[`${k}|N|${c}`].v.map((p) => p[1]))), M = post("M").sort((a, b) => a - b), W = post("F"); let t = 0;
    for (const w of W) { let lo = 0, hi = M.length; while (lo < hi) { const h = (lo + hi) >> 1; if (M[h] < w) lo = h + 1; else hi = h; } t += lo; } o.auc = t / (W.length * M.length); return o;
  };
  const S = measure(R.S0), rows = [], p2 = (o, k, n = 2) => `${f(o.F[k], n)} / ${f(o.M[k], n)}`;
  console.log("| | 1 level error w / m | 2 ≥1 u off %, readers | 2 digits h / l | 3 response, faint (lost) | 4 AUC | 5 clean: change | response | SD | T50 | live % | 6 digits SD | off % | (live %, faint) | misses |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const c of pick.filter((c) => R[c])) {
    const o = measure(R[c]), bad = [];
    for (const s of "FM") {
      const a = o[s], b = S[s], g = s === "F" ? "w" : "m";
      if (!(a.E <= 0.5 * b.E)) bad.push(`1${g}`); if (!(a.X <= 0.5 * b.X)) bad.push(`2${g}`); if (!(a.Xd <= 0.5 * b.Xd)) bad.push(`2d${g}`); if (!(a.resp >= 0.4 && a.lost <= b.lost + 1)) bad.push(`3${g}`);
      if (!(a.dC <= 0.1)) bad.push(`5change-${g}`); if (!(a.respC >= 0.9 * b.respC)) bad.push(`5resp-${g}`); if (!(a.sdC <= 1.1 * b.sdC)) bad.push(`5sd-${g}`); if (!(a.t50 <= b.t50 + 0.3 + 1e-9)) bad.push(`5t50-${g}`); if (!(a.cov >= b.cov - 1)) bad.push(`5live-${g}`);
      if (!(a.sdD <= 1.1 * b.sdD)) bad.push(`6sd-${g}`); if (!(a.XdC <= b.XdC + 0.5)) bad.push(`6off-${g}`); if (!(a.covN >= 0.6 * b.covN)) bad.push(`8${g}`);
    }
    if (!(o.auc >= S.auc)) bad.push("4");
    rows.push({ c, o, bad, T: mean([o.F.E / S.F.E, o.M.E / S.M.E, o.F.X / S.F.X, o.M.X / S.M.X]), d: (o.F.dC + o.M.dC) / 2 });
    console.log(`| ${c} | ${p2(o, "E")} | ${p2(o, "X", 1)} | ${p2(o, "Xd", 1)} | ${p2(o, "resp")} (${o.F.lost} / ${o.M.lost}) | ${f(o.auc, 3)} | ${p2(o, "dC")} | ${p2(o, "respC")} | ${p2(o, "sdC", 3)} | ${p2(o, "t50", 1)} | ${p2(o, "cov", 1)} | ${p2(o, "sdD", 3)} | ${p2(o, "XdC", 1)} | ${p2(o, "covN", 1)} | ${c === "S0" ? "" : bad.join(", ") || "none"} |`);
  }
  const cs = Object.keys(S.per); console.log(`\nLevel error (u) and posts ≥ 1 u off, women · men:\n\n| | ${cs.join(" | ")} |\n|---|${cs.map(() => "---|").join("")}`);
  for (const { c, o } of rows) console.log(`| ${c} | ${cs.map((k) => `${o.per[k].F} · ${o.per[k].M}`).join(" | ")} |`);
  const ok = rows.filter((r) => r.c !== "S0" && !r.bad.length).sort((a, b) => a.T - b.T), best = ok.filter((r) => r.T <= ok[0].T + 0.03).sort((a, b) => a.d - b.d)[0];
  console.log(ok.length ? `\npasses: ${ok.map((r) => `${r.c} (${f(r.T)})`).join(", ")}; pick: ${best.c}` : `\nno candidate passes; closest by ratio: ${rows.filter((r) => r.c !== "S0").sort((a, b) => a.bad.length - b.bad.length || a.T - b.T).slice(0, 4).map((r) => `${r.c} (${f(r.T)}; ${r.bad.join(", ")})`).join("; ")}`);
  const q = {}; for (const r of all) if (r.set === "ls" && r.var === "N") (q[r.cond] ??= []).push(r.snr); console.log("measured level over the noise, median dB:", Object.entries(q).map(([k, v]) => `${k} ${f(med(v), 0)}`).join(", "));
}
