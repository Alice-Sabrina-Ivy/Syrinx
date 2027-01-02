// try.mjs — the candidates over the sounds of render.mjs: the same network's sound, joined into each candidate's surroundings.
//   node try.mjs <part>/<parts> --data=<folder> --names=C18,C9,C18a,C9a [--rate=44100]
// -> out/<id>.<step>.<name>.f32, .json { s: seconds moved behind ends, ms: what it took }
import { existsSync, writeFileSync } from "node:fs"; import os from "node:os"; import path from "node:path";
import { reshape } from "../../../src/voice-preview/engine/grains.js"; import { join } from "../../../src/voice-preview/engine/maker.js";
import { NAMES, over, repaired } from "./candidates.mjs"; import { arg, load, read, save } from "./lib.mjs";
os.setPriority(os.constants.priority.PRIORITY_LOW);
const DATA = arg("data"), RATE = Number(arg("rate", 48000)), [part, parts] = process.argv[2].split("/").map(Number), D = (f) => path.join(DATA, f), names = arg("names").split(","); let n = 0;
for (const s of load(D("list.json")).filter((_, i) => i % parts === part)) {
  if (!existsSync(D(`out/${s.id}.json`))) continue;
  const x = read(D(`in/${s.id}.f32`)), { marks, end } = load(D(`out/${s.id}.json`));
  for (const [step, st, pct] of s.steps) {
    const todo = names.filter((k) => !existsSync(D(`out/${s.id}.${step}.${k}.json`))); if (!todo.length) continue;
    const y24 = read(D(`out/${s.id}.${step}.y24.f32`)), g = reshape(x, RATE, marks, st, pct);
    for (const k of todo) {
      const t = performance.now(), made = repaired(x, RATE, marks, st, pct, NAMES[k], g), ms = performance.now() - t; save(D(`out/${s.id}.${step}.${k}.f32`), NAMES[k]?.after ? over(read(D(`out/${s.id}.${step}.now.f32`)), g, made.echo, RATE, marks) : join(made.pcm, RATE, y24, marks, pct, end).pcm); writeFileSync(D(`out/${s.id}.${step}.${k}.json`), JSON.stringify({ s: made.s, ms, ends: made.ends })); n++;
    }
  }
}
console.log("made", n); process.exit(0);
