// drops.mjs — edge-drop study, exploratory (after the dev results, not a
// pre-registered measure): falls from an ordinary reading to the bottom edge.
//   node scripts/resonance/edge/drops.mjs --root=<study dir> [--split=dev|conf] [--cands=a,b]
// fall = a post at the bottom clamp with a post at u > -0.6 in the 2 s before
// it, the first such post since the line was last above -1.0.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const root = path.resolve(arg("root", "build/resonance-edge")), names = arg("cands", "S0,E80,Z3.5,Z2.5,Z3.5+E80,F45,F40+E80,F40+Z3.5+E80").split(",");
const split = arg("split", "dev"), A = {};
for (const f of readdirSync(path.join(root, "posts")).filter((f) => new RegExp(`^(sc|mns)-${split}-`).test(f)))
  for (const l of readFileSync(path.join(root, "posts", f), "utf8").split("\n").filter(Boolean)) {
    const r = JSON.parse(l); if (!names.includes(r.cand)) continue;
    const v = r.posts.filter((p) => p[1] !== null && p[4] >= 1);
    let falls = 0, down = false, floor = 0;
    v.forEach((p, i) => {
      if (p[1] > -1) down = false;
      if (p[3] < 0) { floor++; if (!down) { down = true; for (let j = i - 1; j >= 0 && p[0] - v[j][0] <= 2; j--) if (v[j][1] > -0.6) { falls++; break; } } }
    });
    const b = ((A[r.cand] ??= {})[r.set + r.sex] ??= { n: 0, falls: 0, fell: 0, any: 0, min: 0, over: new Set() });
    b.n++; b.falls += falls; b.fell += falls > 0; b.any += floor > 0; b.min += (v.length * 0.2) / 60;
    const s = v.map((p) => p[1]).sort((x, y) => x - y), m = s[s.length >> 1], e = v.filter((p) => Math.abs(p[1] - m) >= 0.8).length;
    if (e / v.length > 0.05) b.over.add(`${r.id}:${((100 * e) / v.length).toFixed(0)}`);
  }
for (const c of names) for (const g of ["scF", "scM", "mnsF", "mnsM"]) { const b = A[c][g]; console.log(c.padEnd(14), g.padEnd(5), `falls ${String(b.falls).padStart(3)} (${(b.falls / b.min).toFixed(3)}/min) in ${b.fell}/${b.n} streams; any bottom post ${b.any}/${b.n}`, g === "scF" ? `exc>5%: ${[...b.over].join(" ")}` : ""); }
