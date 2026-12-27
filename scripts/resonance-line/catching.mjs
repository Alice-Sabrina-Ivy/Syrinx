// catching.mjs — rule F of the plan (rules.mjs --rule=catching): how long the reading still describes the voice before: from the new voice's first sound until
// half of the way from the median of the last 1.5 s before it to the median of the last 1.5 s of the new turn, where that way is 0.6 steps or more.
import { readFileSync } from "node:fs";
import path from "node:path";
import { args, median, quantile, SEXES, shown, withAnswers } from "./lib.mjs";
const n2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : "-");
export default function catching() {
  const all = [];
  for (const r of withAnswers(args.out, "same,two,teacher")) {
    const line = { network: shown(r.raw, r.posts, { X: 0.5 }).map((s) => ({ t: s.t, u: s.now ? s.u : null })), shipped: JSON.parse(readFileSync(path.join(args.raws, `${r.id}.shipped.json`), "utf8")) };
    for (const [name, u] of Object.entries(line)) {
      const at = (a, z) => { const v = u.filter((p) => p.t > a && p.t <= z && p.u !== null).map((p) => p.u); return v.length ? median(v) : null; };
      r.turns.slice(1).forEach((n) => { const was = at(n.start - 1.5, n.start), now = at(n.end - 1.5, n.end); if (was === null || now === null || Math.abs(now - was) < 0.6) return; const half = u.find((p) => p.t > n.start && p.u !== null && (p.u - was) / (now - was) >= 0.5); all.push({ name, set: r.set, sex: r.sex, s: half.t - n.start }); });
    }
  }
  for (const name of ["network", "shipped"]) for (const set of ["same", "two", "teacher"]) for (const [who, x] of SEXES) { const v = all.filter((q) => q.name === name && q.set === set && q.sex === x).map((q) => q.s); if (v.length) console.log(`${name} ${set.padEnd(8)} ${who.padEnd(6)} n ${String(v.length).padStart(3)}  median ${n2(median(v))} s, upper quartile ${n2(quantile(v, 0.75))}, longest ${n2(Math.max(...v))}`); }
  const ok = SEXES.every(([, x]) => { const v = all.filter((q) => q.name === "network" && q.set === "same" && q.sex === x).map((q) => q.s); return median(v) <= 1 && quantile(v, 0.75) <= 2; });
  console.log(ok ? "no rule needed" : "a window of its own has to be scored");
}
