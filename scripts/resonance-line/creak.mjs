// creak.mjs — does the resonance line stay live and right in creak? And how calm is it? (measurements/resonance-line-prereg-2026-12-22.md, last two sections)
//   node scripts/resonance-line/creak.mjs --out=<dir of sets.py> --raws=<dir>
// made creak: creak<reader>-<kind> is second 5 to 35 of the reader's own recording (dev<reader>-L) with other pulses: the ordinary voice at the same moment is the truth.
// real creak (AVID): against the same person's ordinary sentences, other words.
import { readFileSync } from "node:fs";
import path from "node:path";
import { args, median, SEXES, shown, STEP_S, U_PERCENT, WIDE, withAnswers } from "./lib.mjs";
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "-"), f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "-"), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const W = args.W ? Number(args.W) : Infinity, R = withAnswers(args.out, "reading,styles,creak"), by = new Map(R.map((r) => [r.id, r])), HELD_S = 0.4; // PITCH_HOLD_MAX_MS: longer without a pitch for it the shipped line is dim ("heard")

/** per step { t, heard, u: null where it is not as of now } */
function line(r, which) {
  const S = shown(r.raw, r.posts, { W, X: 0.5 }); if (which === "network") return S.map((s) => ({ t: s.t, heard: s.heard, u: s.now ? s.u : null }));
  const P = JSON.parse(readFileSync(path.join(args.raws, `${r.id}.shipped.json`), "utf8")); let i = -1, fed = -Infinity;
  return S.map((s, k) => { const c = r.raw[WIDE * k]; if (r.posts.ac[c] > 0 && r.posts.vad[c] !== 0) fed = s.t; while (i + 1 < P.length && P[i + 1].t <= s.t) i++; return { t: s.t, heard: s.heard, u: s.t - fed <= HELD_S ? P[i]?.u ?? null : null }; });
}
const PCT = { network: U_PERCENT, shipped: 14.6 }, share = (L) => (100 * L.filter((s) => s.heard && s.u !== null).length) / L.filter((s) => s.heard).length;
for (const which of ["network", "shipped"]) {
  const L = new Map(R.map((r) => [r.id, line(r, which)])), k = PCT[which]; console.log(`\n${which}: one step = ${f1(k)} %`);
  const made = R.filter((r) => r.group === "made creak").flatMap((r) => { const o = by.get(`dev${r.speaker}-L`); if (!o) return []; const c = L.get(r.id), all = L.get(o.id), n = Math.round(5 / STEP_S), w = all.slice(n, n + c.length), d = c.map((s, i) => (s.t > 3 && s.u !== null && w[i]?.u != null ? s.u - w[i].u : null)).filter((v) => v !== null); return [{ id: r.id, sex: r.sex, kind: r.id.split("-")[1], live: share(c.filter((s) => s.t > 3)), plain: share(w.filter((s) => s.t > 8)), d: d.length ? k * mean(d) : NaN, off: d.length ? k * mean(d.map(Math.abs)) : NaN }]; });
  const real = R.filter((r) => r.group === "creak").flatMap((r) => { const o = by.get(r.id.replace("-creak", "-modal")); if (!o) return []; const v = (id) => L.get(id).filter((s) => s.t > 3 && s.u !== null).map((s) => s.u), a = v(r.id), b = v(o.id); return [{ id: r.id, sex: r.sex, live: share(L.get(r.id).filter((s) => s.t > 3)), plain: share(L.get(o.id).filter((s) => s.t > 3)), d: a.length && b.length ? k * (mean(a) - mean(b)) : NaN }]; });
  for (const [name, P] of [["made creak", made], ["real creak", real]]) for (const [who, x] of SEXES) {
    const Q = P.filter((p) => p.sex === x), d = Q.map((p) => p.d).filter(Number.isFinite), a = d.map(Math.abs);
    console.log(`${name} ${who.padEnd(6)} n ${String(Q.length).padStart(2)} | as of now ${f1(mean(Q.map((p) => p.live)))} % of the heard voice, ordinary ${f1(mean(Q.map((p) => p.plain)))} % (ratio ${f2(mean(Q.map((p) => p.live)) / mean(Q.map((p) => p.plain)))}, worst person ${f1(Math.min(...Q.map((p) => p.live)))} %) | creak - ordinary: mean ${f1(mean(d))} %, median person's size ${f1(median(a))}, largest ${f1(Math.max(...a))} (${Q.find((p) => Math.abs(p.d) === Math.max(...a))?.id})${name === "made creak" ? ` | moment for moment off by ${f1(mean(Q.map((p) => p.off).filter(Number.isFinite)))} %` : ""}`);
  }
  if ("each" in args) for (const p of [...made, ...real]) console.log(`    ${p.id.padEnd(20)} live ${f1(p.live)} (ordinary ${f1(p.plain)}), ${f1(p.d)} %`);
  for (const [name, pick] of [["reading", (r) => r.set === "reading"], ["usual voice", (r) => r.voice === "R"], ["real creak", (r) => r.group === "creak"], ["made creak", (r) => r.group === "made creak"]]) console.log(`calm, ${name.padEnd(11)} ${SEXES.map(([who, x]) => {
    const Q = R.filter((r) => pick(r) && r.sex === x).map((r) => {
      const P = L.get(r.id).filter((s, i) => i % 5 === 4 && s.t > 8), v = P.filter((s) => s.u !== null).map((s) => s.u); if (v.length < 30) return null; let way = 0, n = 0, turns = 0, from = null, dir = 0;
      for (let i = 1; i < P.length; i++) { if (P[i].u === null || P[i - 1].u === null) continue; n++; way += Math.abs(P[i].u - P[i - 1].u); }
      let hi = v[0], lo = v[0]; for (const u of v) { hi = Math.max(hi, u); lo = Math.min(lo, u); if (dir >= 0 && hi - u >= 0.1) { if (dir > 0) turns++; dir = -1; lo = u; } else if (dir <= 0 && u - lo >= 0.1) { if (dir < 0) turns++; dir = 1; hi = u; } }
      return { sd: sd(v), way: way / (n / 600), turns: turns / (v.length / 600) }; }).filter(Boolean);
    return `${who} (n ${Q.length}) SD ${f2(median(Q.map((q) => q.sd)))} steps = ${f1(k * median(Q.map((q) => q.sd)))} %, way ${f1(median(Q.map((q) => q.way)))} steps a minute, turns of 0.1 ${f1(median(Q.map((q) => q.turns)))} a minute`; }).join(" | ")}`);
}
