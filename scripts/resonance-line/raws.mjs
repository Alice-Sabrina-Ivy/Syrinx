// raws.mjs — the resonance network's answers on the streams of voice-rules/sets.py, once per recording: they do not depend on any rule of the page.
//   node scripts/resonance-line/raws.mjs --out=<dir of sets.py> --raws=<dir> --sets=reading,... [--part=0/2] [--net=<weights.bin>]
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { answers, args, sound, streams } from "./lib.mjs";
const [part, parts] = (args.part ?? "0/1").split("/").map(Number); mkdirSync(args.raws, { recursive: true }); let n = 0, s = 0, ms = 0;
for (const r of streams(args.out, args.sets).filter((_, i) => i % parts === part)) {
  const f = path.join(args.raws, `${r.id}.f32`); if (existsSync(f) && !("redo" in args)) continue;
  const x = sound(r.file), t0 = performance.now(), y = answers(x); ms += performance.now() - t0; s += x.length / 48000; n++;
  writeFileSync(f + ".part", Buffer.from(y.buffer)); renameSync(f + ".part", f);
}
console.log(`DONE ${n} recordings, ${(s / 60).toFixed(0)} min, ${(ms / Math.max(1, s)).toFixed(1)} ms per second of sound`);
