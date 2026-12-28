// voices.mjs — the machine voices' number of a sentence: how much voice the page counts when the two voices of Windows say it.
//   node scripts/training/whole-sentence/voices.mjs list --texts=<a.json,b.json> --out=<spoken>                        -> <spoken>/list.tsv for speak.ps1
//   node scripts/training/whole-sentence/voices.mjs take --spoken=<spoken> --set=<dir> --log=<dir> --numbers=<numbers.json>  (after make.py machine and log.mjs) adds { voices, each: [woman, man] } to numbers.json
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createEar } from "../../../src/training/mic.js";
const arg = Object.fromEntries(process.argv.slice(3).map((a) => a.slice(2).split(/=(.*)/s))), read = (f) => JSON.parse(readFileSync(f, "utf8"));
if (process.argv[2] === "list") {
  const texts = [...new Set(arg.texts.split(",").flatMap(read))]; mkdirSync(arg.out, { recursive: true });
  writeFileSync(`${arg.out}/list.tsv`, texts.map((t, i) => `t${String(i).padStart(4, "0")}\t${t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[[\]\t]/g, "")}`).join("\r\n") + "\r\n"); writeFileSync(`${arg.out}/texts.json`, JSON.stringify(texts)); console.log(texts.length, "texts");
} else {
  const texts = read(`${arg.spoken}/texts.json`), N = read(arg.numbers), got = {}; let gone = 0;
  for (const r of read(`${arg.set}/machine.json`)) {
    const hops = read(`${arg.log}/${r.id}.json`).hops;
    r.parts.forEach((p, i) => { const ear = createEar({ maxS: 60, over: () => false }), until = r.parts[i + 1]?.a ?? Infinity; for (const [t, heard, , db, , v] of hops) if (t > p.a - 0.6 && t < until) ear.hear({ t, db, values: v.map(([at, hz]) => ({ t: at, hz })), voice: heard === 1 || v.length > 0 }); (got[p.text] ??= {})[r.sex] = ear.voicedS; });
  }
  texts.forEach((t, i) => { const g = got[`t${String(i).padStart(4, "0")}`]; if (!g?.F || !g?.M) { gone++; return; } N[t] = { ...N[t], voices: Math.round(500 * (g.F + g.M)) / 1000, each: [g.F, g.M].map((v) => Math.round(1000 * v) / 1000) }; });
  writeFileSync(arg.numbers, JSON.stringify(N)); console.log(texts.length - gone, "with both voices,", gone, "without");
}
