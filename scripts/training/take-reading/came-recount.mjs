// came-recount.mjs — the main cells of came-sides.py once more: from the network's own steps (<set>.steps.f32), with the rule as the page has it (src/resonance-net/takeSums.js), every deal written out.
// (The confirming run of 2026-12-27, before the additions: this file at e840bc9a.)
//   node scripts/training/take-reading/came-recount.mjs --dir=<heard sets> --sets=sides.check,sides.used.0,.. --rule=<rule.json> --rows=<json of came-sides.py --rows>
import { readFileSync } from "node:fs";
import path from "node:path";
import { args, constants } from "../../resonance-line/lib.mjs";
import { CAME, cameAlong } from "../../../src/resonance-net/takeSums.js";

const read = (f) => JSON.parse(readFileSync(f, "utf8")), rule = read(args.rule), want = read(args.rows), P = new Map();
if (rule.pitch !== CAME.semitones || rule.up !== CAME.breathDb || rule.down !== CAME.breathDb || rule.floor?.[0] !== "b" || rule.floor[1] !== CAME.poorDb) throw new Error("another rule than the page's");
for (const set of args.sets.split(",")) {
  const rows = read(path.join(args.dir, `${set}.read.json`)), b = readFileSync(path.join(args.dir, `${set}.steps.f32`));
  for (const r of rows) {
    const [at, n] = r.steps, take = (q) => {
      let top = 0, bottom = 0;
      for (let k = at; k < at + n; k++) { const t = b.readFloatLE(16 * k); if (t <= q.a + 1e-6 || t > q.b + 0.06 + 1e-6) continue; const w = Math.exp(Math.max(-12, Math.min(12, b.readFloatLE(16 * k + 8)))); top += w * constants.gain * Math.max(-0.6, Math.min(0.6, b.readFloatLE(16 * k + 4))); bottom += w; }
      return { value: top / bottom, levelDb: q.dB, clear: q.clear[1], pitch: q.pitch };
    };
    const p = P.get(r.person) ?? P.set(r.person, { sex: r.sex }).get(r.person); p[r.cond] = r.takes.filter((q) => q.k === "ten").map(take);
  }
}
let worst = 0;
for (const c of Object.keys(want)) {
  const o = [], [from, to] = c.split(">");
  for (const x of ["F", "M"]) {
    const up = [], down = [];
    for (const p of P.values()) {
      if (p.sex !== x) continue;
      let a = 0, d = 0, all = 0;
      for (let m = 0; m < 1024; m++) {
        const usual = [], tries = []; for (let i = 0; i < 10; i++) (m >> i) & 1 ? usual.push(p[from][i]) : tries.push(p[to][i]);
        if (usual.length !== 5) continue;
        const s = cameAlong(usual, tries); all++; a += s > 0; d += s < 0;
      }
      if (all !== 252) throw new Error("deals"); up.push((100 * a) / all); down.push((100 * d) / all);
    }
    const mean = (v) => v.reduce((q, w) => q + w, 0) / v.length, here = [mean(up), mean(down)]; here.forEach((v, i) => { worst = Math.max(worst, Math.abs(v - want[c][x][i])); }); o.push(`${x} ${here.map((v) => v.toFixed(2)).join(" / ")} (score ${want[c][x].map((v) => v.toFixed(2)).join(" / ")})`);
  }
  console.log(`${c.padEnd(28)} brighter / darker: ${o.join("   ")}`);
}
console.log(`${P.size} people; largest difference ${worst.toFixed(3)} points`); process.exit(worst > 0.5 ? 1 : 0);
