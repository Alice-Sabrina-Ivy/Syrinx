// restart.mjs — the restart-removal study (measurements/resonance-restart-
// removal-prereg-2026-12-14.md): S0 = the cue with the restart rule, R = without.
// S0 needs the rule in src/resonance/resonanceCue.js: check out 7860d44.
//   node scripts/resonance/edge/restart.mjs list --root=<study dir>       sc2.json + ls/readers-fresh.json -> streams.json
//   node scripts/resonance/edge/pitch.mjs --root=<study dir> --list=streams --shard=i/n
//   node scripts/resonance/edge/restart.mjs run  --root=<study dir> --shard=i/n
//   node scripts/resonance/edge/restart.mjs eval --root=<study dir>
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const imp = (p) => import(pathToFileURL(path.join(repo, p)).href);
const root = path.resolve(arg("root", "build/resonance-restart")), mode = process.argv[2];
const SR = 48000, CH = 1200;
const json = (f) => JSON.parse(readFileSync(path.join(root, f), "utf8"));
const rd = (p) => { const b = readFileSync(p); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice(); };

if (mode === "list") {
  const X = Math.round(0.005 * SR), rows = json("sc2.json").map((r) => ({ ...r, speaker: r.id }));
  for (const r of json("ls/readers-fresh.json").readers) {
    const add = (cond, file) => rows.push({ id: `ls${r.id}~${cond}`, speaker: r.id, set: "ls", split: "conf", sex: r.sex.toUpperCase(), cond, file });
    add("L", r.variants.L);
    for (const v of ["U10", "D10", "U05", "D05"]) { // N-v-N, 18 s segments, 10 ms crossfades (as ls.mjs)
      const p = path.join(root, "ls", "v", `${r.id}__N-${v}-N.f32`);
      if (!existsSync(p)) {
        const a = rd(r.variants.N), b = rd(r.variants[v]), y = new Float32Array(Math.min(a.length, b.length));
        for (let i = 0; i < y.length; i++) {
          const w = Math.min(1, Math.max(0, (i - (18 * SR - X)) / (2 * X))) - Math.min(1, Math.max(0, (i - (36 * SR - X)) / (2 * X)));
          y[i] = a[i] * (1 - w) + b[i] * w;
        }
        writeFileSync(p, Buffer.from(y.buffer));
      }
      add(`S${v}`, p);
    }
  }
  writeFileSync(path.join(root, "streams.json"), JSON.stringify(rows));
  console.log(rows.length, "streams");
} else if (mode === "run") {
  const [si, sn] = arg("shard", "0/1").split("/").map(Number);
  const RC = await imp("src/resonance/resonanceCue.js");
  if (!RC.RESTART) throw new Error("no restart rule in this tree: check out 7860d44");
  const { createLabEngine } = await imp("src/resonance-lab/lab-engine.js");
  const { createNarrowbandDetector } = await imp("src/resonance/narrowband.js");
  const { createPostClock } = await imp("src/resonance/postClock.js");
  const asset = (f) => JSON.parse(readFileSync(path.join(repo, "public/resonance-lab", f), "utf8"));
  const VTLN = asset("vtln_warp.json"), reference = asset("reference.json"), out = [];
  for (const it of json("streams.json").filter((_, i) => i % sn === si)) {
    const meta = json(`pitch/${it.id}.json`), y = rd(it.file), nb = createNarrowbandDetector(), clock = createPostClock(SR);
    const cues = [RC.createResonanceCue({ reference }), RC.createResonanceCue({ reference, restart: null, halfLifeS: RC.SHOWN_HALF_LIFE_S })], P = [[], []];
    const engine = createLabEngine({
      sampleRate: SR, models: { vtln: VTLN }, reference, pitchSource: "frames",
      onStamped: (n, te, st, v) => { for (const c of cues) c.onStamped(te, st, v); },
      onGridFrame: (j, f0, ring) => { if (f0 > 0) { const { on } = nb.frame((i) => ring.at(i), Math.round((0.005 + 0.01 * j) * 16000)); for (const c of cues) c.noteNarrowband(on); } },
    });
    for (let k = 0; k < meta.byChunk.length; k++) {
      const end = Math.min(y.length, (k + 1) * CH), x = y.slice(k * CH, end), ct = end / SR;
      for (const c of cues) c.noteChunk(ct);
      engine.pushChunk(x, null, ct);
      if (clock.add(x.length)) cues.forEach((c, i) => { const s = c.snapshot(), p = nb.state.decided; P[i].push([+ct.toFixed(3), p ? s.u : null, p ? s.clamp : 0, s.fill, s.shownStartU, s.uPlain, s.voicedS, s.n, s.startU]); });
      for (const m of meta.byChunk[k]) {
        const h = { voiced: m[3] === 0 ? false : !!m[0], pitch: m[1], contextTime: m[2] };
        for (const c of cues) c.notePitchHint(h);
        engine.pushPitchFrame(h.contextTime, h.voiced ? h.pitch : 0);
      }
    }
    const { file, ...info } = it;
    out.push(JSON.stringify({ ...info, S0: P[0], R: P[1] }));
  }
  mkdirSync(path.join(root, "posts"), { recursive: true });
  writeFileSync(path.join(root, "posts", `restart-${si}of${sn}.jsonl`), out.join("\n") + "\n");
} else if (mode === "eval") {
  const R = readdirSync(path.join(root, "posts")).flatMap((f) => readFileSync(path.join(root, "posts", f), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)));
  const med = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
  const q = (a, p) => { const s = [...a].sort((x, y) => x - y), i = p * (s.length - 1), f = Math.floor(i); return s[f] + (s[Math.min(s.length - 1, f + 1)] - s[f]) * (i - f); };
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
  const sel = (set, sex, cond) => R.filter((r) => r.set === set && r.sex === sex && (!cond || r.cond === cond));
  const live = (r, a) => r[a].filter((p) => p[1] !== null && p[3] >= 1);
  let ok = true;
  const line = (name, s0, r, pass, bar) => { ok &&= pass; console.log(`| ${name} | ${s0} | ${r} | ${bar} | ${pass ? "pass" : "**miss**"} |`); };
  const jumps = (X, a) => X.reduce((n, r) => n + live(r, a).filter((p, i, v) => i && Math.abs(p[1] - v[i - 1][1]) >= 0.8).length, 0);
  const far = (X, a, d) => { let k = 0, n = 0; for (const r of X) { const u = live(r, a).map((p) => p[1]); if (!u.length) continue; const m = med(u); n += u.length; k += u.filter((x) => Math.abs(x - m) >= d).length; } return (100 * k) / n; };
  const falls = (X, a) => X.reduce((n, r) => { // drops.mjs's definition
    const v = live(r, a); let down = false;
    v.forEach((p, i) => { if (p[1] > -1) down = false; if (p[2] < 0 && !down) { down = true; for (let j = i - 1; j >= 0 && p[0] - v[j][0] <= 2; j--) if (v[j][1] > -0.6) { n++; break; } } });
    return n;
  }, 0);
  console.log(`${R.length} streams\n\n| check | S0 | R | bar | |\n|---|---|---|---|---|`);
  const H = sel("sc2", "F"), Lo = sel("sc2", "M");
  const j = ["S0", "R"].map((a) => [jumps(H, a), jumps(Lo, a)]);
  line("R1 jumps ≥ 0.8 u, digits, higher / lower", j[0].join(" / "), j[1].join(" / "), j[1][0] + j[1][1] <= 0.5 * (j[0][0] + j[0][1]) && j[1][0] <= j[0][0] && j[1][1] <= j[0][1], "pooled ≤ 0.5 ×, each ≤ S0");
  for (const [X, n] of [[H, "higher"], [Lo, "lower"]]) line(`R2 time ≥ 0.8 u off, digits, ${n}`, `${far(X, "S0", 0.8).toFixed(2)} %`, `${far(X, "R", 0.8).toFixed(2)} %`, far(X, "R", 0.8) <= far(X, "S0", 0.8), "≤ S0");
  for (const [s, n] of [["F", "women"], ["M", "men"]]) {
    const L = sel("ls", s, "L"), S = (a) => med(L.map((r) => sd(live(r, a).map((p) => p[1]))));
    line(`R2 SD, readers, ${n}`, S("S0").toFixed(3), S("R").toFixed(3), S("R") <= 1.02 * S("S0"), "≤ 1.02 ×");
    line(`R2 time ≥ 0.5 u off, readers, ${n}`, `${far(L, "S0", 0.5).toFixed(2)} %`, `${far(L, "R", 0.5).toFixed(2)} %`, far(L, "R", 0.5) <= far(L, "S0", 0.5), "≤ S0");
    console.log(`| (no bar) jumps ≥ 0.8 u, readers, ${n} | ${jumps(L, "S0")} | ${jumps(L, "R")} | | |`);
    const d = L.map((r) => med(live(r, "R").map((p) => p[1])) - med(live(r, "S0").map((p) => p[1])));
    line(`R3 level, ${n}: mean, q90 of the change`, "0", `${mean(d).toFixed(3)}, ${q(d.map(Math.abs), 0.9).toFixed(3)}`, Math.abs(mean(d)) <= 0.05 && q(d.map(Math.abs), 0.9) <= 0.1, "≤ 0.05, ≤ 0.10");
    const w = (a) => { const v = L.flatMap((r) => live(r, a)).filter((p) => p[4] !== null); return (100 * v.filter((p) => Math.abs(p[1] - p[4]) > 0.3).length) / v.length; };
    line(`R4 false start words, ${n}`, `${w("S0").toFixed(1)} %`, `${w("R").toFixed(1)} %`, w("R") <= w("S0") + 1, "≤ S0 + 1 pt");
  }
  for (const [pct, U, D] of [[12, "SU10", "SD10"], [6, "SU05", "SD05"]]) for (const dir of ["up", "down"]) for (const [s, n] of [["F", "women"], ["M", "men"]]) {
    const T = {};
    for (const a of ["S0", "R"]) {
      const t5 = [], t9 = [];
      for (const r of [...sel("ls", s, U), ...sel("ls", s, D)]) {
        const at = (r.cond === U) === (dir === "up") ? 18 : 36, sg = dir === "up" ? 1 : -1;
        const u = (x, y) => r[a].filter((p) => p[1] !== null && p[0] > x && p[0] <= y);
        const A = med(u(at - 6, at).map((p) => p[1])), B = med(u(at + 12, at + 18).map((p) => p[1]));
        if ((B - A) * sg < (pct === 12 ? 0.3 : 0.15)) { t5.push(Infinity); t9.push(Infinity); continue; }
        const hit = (f) => { const h = u(at, at + 18).find((p) => (p[1] - (A + f * (B - A))) * sg >= 0); return h ? h[0] - at : Infinity; };
        t5.push(hit(0.5)); t9.push(hit(0.9));
      }
      T[a] = [med(t5), med(t9), t5.filter((t) => t === Infinity).length];
    }
    const f = (t) => `${t[0].toFixed(1)} / ${t[1].toFixed(1)} s (${t[2]} unclear)`;
    line(`R5 ${pct} % ${dir}, ${n}: T50 / T90`, f(T.S0), f(T.R), T.R[0] <= T.S0[0] + (pct === 12 ? 1.2 : 0.5) + 1e-9 && (pct === 6 || T.R[1] <= T.S0[1] + 4 + 1e-9), pct === 12 ? "+ 1.2, + 4.0 s" : "T50 + 0.5 s");
  }
  let posts = 0, diff = 0;
  for (const r of R) r.S0.forEach((p, i) => { posts++; const o = r.R[i]; if (p[0] !== o[0] || [3, 4, 5, 6, 7, 8].some((k) => p[k] !== o[k]) || (p[1] === null) !== (o[1] === null)) diff++; });
  line("R6 untouched fields, posts that differ", `${posts} posts`, String(diff), diff === 0, "0");
  for (const [X, n] of [[H, "higher"], [Lo, "lower"]]) line(`R7 sudden falls, digits, ${n}`, String(falls(X, "S0")), String(falls(X, "R")), falls(X, "R") <= falls(X, "S0"), "≤ S0");
  console.log(`\n${ok ? "ALL HOLD" : "MISS"}`);
}
