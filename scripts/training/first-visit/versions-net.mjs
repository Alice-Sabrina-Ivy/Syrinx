// versions-net.mjs — the second ruler for the changed voices: the released resonance network, each version against the 0/0 version of the same take
// (measurements/training-first-visit-plan-2026-12-27.md, section 2). One reading a version: every moment weighed by how much it told.
//   node scripts/training/first-visit/versions-net.mjs --out=<dir of versions.mjs>
import { closeSync, openSync, readFileSync, readSync } from "node:fs";
import { answers, args, constants, WIDE } from "../../resonance-line/lib.mjs";

const rows = JSON.parse(readFileSync(`${args.out}/versions.json`, "utf8")).filter((r) => r.n && r.rate === 48000 && !/original|posted/.test(r.name)), fd = openSync(`${args.out}/versions.i16`, "r");
const median = (l) => { const s = l.toSorted((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
function reading(r) {
  const b = Buffer.alloc(2 * r.n); readSync(fd, b, 0, b.length, 2 * r.start);
  const x = new Float32Array(r.n + 24000); for (let i = 0; i < r.n; i++) x[i + 12000] = b.readInt16LE(2 * i) / 32768; // half a second of nothing before and after
  const A = answers(x); let w = 0, s = 0; for (let k = 0; k < A.length; k += WIDE) { const e = Math.exp(A[k + 2]); w += e; s += e * A[k + 1]; } return (constants.gain * s) / w;
}
const base = new Map(), out = [];
for (const r of rows) { const v = reading(r); if (r.name === "0/0") base.set(r.voice, v); else if (base.has(r.voice)) out.push({ kind: r.kind, sex: r.sex, voice: r.voice, name: r.name, st: r.st, pct: r.pct, read: 100 * (Math.exp(v - base.get(r.voice)) - 1) }); }
closeSync(fd);
for (const kind of ["deep", "light", "thin", "creaky", "all"]) {
  const K = out.filter((r) => kind === "all" || r.kind === kind), c = K.filter((r) => r.pct), p = K.filter((r) => !r.pct), near = (l, d) => ((100 * l.filter((r) => Math.abs(r.read - r.pct) <= d).length) / l.length).toFixed(0);
  console.log(`${kind.padEnd(7)} made brighter or darker, ${c.length}: read within 4 points ${near(c, 4)} %, to the right side ${((100 * c.filter((r) => r.read * r.pct > 0).length) / c.length).toFixed(0)} %, read / made ${median(c.map((r) => r.read / r.pct)).toFixed(2)}; only the pitch moved by 3, ${p.length}: read ${median(p.map((r) => Math.abs(r.read))).toFixed(1)} % off (middle), most ${Math.max(...p.map((r) => Math.abs(r.read))).toFixed(1)}`);
}
for (const name of new Set(out.map((r) => r.name))) { const l = out.filter((r) => r.name === name), of = (s) => median(l.filter((r) => r.sex === s && r.pct === Number(name.split("/")[1])).map((r) => r.read)); console.log(`${name.padEnd(7)} read, women / men: ${of("F").toFixed(1)} / ${of("M").toFixed(1)} %`); }
