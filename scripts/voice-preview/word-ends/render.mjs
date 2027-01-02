// render.mjs — the recordings of sets.py through the app's own way, once: what the network makes does not depend on what stands behind a word, so it is kept and every candidate is joined to the same sound.
//   node render.mjs <part>/<parts> --data=<folder of sets.py> [--rate=44100]
// -> out/<id>.json { pts, marks, end }, out/<id>.<step>.now.f32 (makeVoice(): the app's sound; of the first three orders of each part that is checked, sample for sample), .y24.f32 (the network's sound), .n.f32 (what else sounds in the room, its colour moved as the engine moves it: for the truth)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; import os from "node:os"; import path from "node:path";
import { newMarks, pitchMarks, reshape } from "../../../src/voice-preview/engine/grains.js";
import { join, makeVoice, readVoice } from "../../../src/voice-preview/engine/maker.js";
import { makerInputs, soundFrom } from "../../../src/voice-preview/engine/maker-inputs.js";
import { arg, kept, lineOf, load, network, read, save } from "./lib.mjs";

os.setPriority(os.constants.priority.PRIORITY_LOW);
const DATA = arg("data"), RATE = Number(arg("rate", 48000)), [part, parts] = process.argv[2].split("/").map(Number), D = (f) => path.join(DATA, f); mkdirSync(D("out"), { recursive: true });
const net = await network(), line = await lineOf(RATE); let checked = 0;
for (const s of load(D("list.json")).filter((_, i) => i % parts === part)) {
  if (existsSync(D(`out/${s.id}.json`))) continue;
  const x = read(D(`in/${s.id}.f32`)), pts = line(x), noise = s.noise ? read(D(`in/${s.id}.n.f32`)) : null;
  if (pts.length < 40) { console.log(s.id, "left out:", pts.length, "moments of pitch"); continue; }
  const voice = { x, rate: RATE, track: pts }, r = readVoice(voice), half = (M) => M.map((L) => L.map((m) => m * (24000 / RATE))), row = { ...s, pts, marks: r.marks, end: r.end, moved: {} };
  for (const [name, st, pct] of s.steps) {
    const ear = kept(net), made = await makeVoice({ ...voice, st, pct, net: ear.net, engine: { pitchMarks, newMarks, reshape } }), moved = newMarks(r.marks, st);
    const inputs = makerInputs(r.x24, r.marks24, half(moved), { st, pct, seed: 1, known: r.known, tell: net.tell ?? false, fall: net.fall ?? undefined }), y24 = soundFrom(ear.answer(), inputs, r.x24.length);
    if (made.by !== "maker") throw new Error(`${s.id}: ${made.by}`);
    if (checked++ < 3) {
      const app = (await makeVoice({ ...voice, st, pct, net })).pcm; if (!app.every((v, i) => v === made.pcm[i])) throw new Error(`${s.id}: that is not the app's sound`);
      const again = join(reshape(x, RATE, r.marks, st, pct), RATE, y24, r.marks, pct, r.end).pcm; if (!again.every((v, i) => v === made.pcm[i])) throw new Error(`${s.id}: joined by hand it is another sound`);
    }
    save(D(`out/${s.id}.${name}.now.f32`), made.pcm); save(D(`out/${s.id}.${name}.y24.f32`), y24); row.moved[name] = moved;
    if (noise) { const quiet = reshape(noise, RATE, [], st, pct); save(D(`out/${s.id}.${name}.n.f32`), quiet); }
  }
  writeFileSync(D(`out/${s.id}.json`), JSON.stringify(row)); console.log(s.id, `${(performance.now() / 1000).toFixed(0)} s`);
}
process.exit(0);
