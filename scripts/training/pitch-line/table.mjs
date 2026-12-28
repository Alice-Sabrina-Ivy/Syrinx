// table.mjs — every take of make.py's sets as the page would have kept it, in numbers: its middle pitch (semitones over 1 Hz), level, share that cannot be read. Everything
// line.mjs counts comes from this small file; the sounds and the logs are not needed afterwards.
//   node scripts/training/pitch-line/table.mjs --set=<dir> --log=<dir of ../first-visit/log.mjs> --out=<takes.json> [--sets=avid,ears,..]
import { writeFileSync } from "node:fs";
import { middle } from "../../../src/training/judge.js";
import { read, streams, takesOf } from "../first-visit/takes.mjs";

const dirs = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split("="))), out = [], r3 = (v) => (v === null ? null : Math.round(1000 * v) / 1000);
for (const set of (dirs.sets ?? "avid,avidmouth,ears,earsmouth,ends,teachers,creaky").split(",")) {
  const n = read(`${dirs.set}/${set}.json`).length, there = streams(dirs, set); if (there.length !== n) { console.log(`STOP: ${set} has a log of ${there.length} of ${n} streams only`); process.exit(2); }
  for (const r of there) for (const { take, person, sex, half, room, text, way, pct = 0, st = null, res, share } of takesOf(dirs, r)) out.push({ set, person, sex, half, room, text, way, pct, m: r3(middle(take)), db: r3(take.levelDb), creak: r3(take.creak), voicedS: r3(take.voicedS), praat: st, ...(res && { res }), ...(share && { share }) });
  console.log(set, there.length, "streams,", out.filter((t) => t.set === set).length, "takes");
}
writeFileSync(dirs.out, `[\n${out.map((t) => JSON.stringify(t)).join(",\n")}\n]\n`); process.exit(0);
