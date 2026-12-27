// pitch_ref.mjs — writes the fixtures of tests/pitch-net: the study's own Python code (features.py, net.py, decode.py) on the tests' public clips,
// weight sets and made-up scores. Needed again only when that code changes.
//
//   node scripts/net-kernel/pitch_ref.mjs --python=<python with torch and scipy> [--study=scripts/pitch/net]
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CLIPS, DECODER_STEPS, FIXTURES, HUM, HUM_FROM, madeUp, MAP_STEPS, NETS, pitchFile, randomNet, REPO, SCORE_STEPS, SETTINGS, wav16, weightFile } from "../../tests/pitch-net/pitch-test-lib.js";

const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), study = path.resolve(arg.study ?? path.join(REPO, "scripts/pitch/net")), work = path.join(REPO, "build/net-kernel/pitch-ref"), at = (f) => path.join(work, f);
const python = (...a) => { const r = spawnSync(arg.python, ["-I", "-W", "ignore", path.join(REPO, "scripts/net-kernel/pitch_ref.py"), ...a], { stdio: "inherit" }); if (r.status !== 0) throw new Error("pitch_ref.py failed"); };
rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true });

python("tables", study, path.join(REPO, FIXTURES, "tables.bin"));
CLIPS.forEach((c) => writeFileSync(at(c), wav16(c)));
NETS.forEach(([shape, seed], i) => writeFileSync(at(`net${i}`), pitchFile(randomNet(shape, seed)).file));
writeFileSync(at("decoder"), madeUp());
writeFileSync(at("job.json"), JSON.stringify({ clips: CLIPS, nets: NETS.map((_, i) => `net${i}`), mapSteps: MAP_STEPS, scoreSteps: SCORE_STEPS, settings: SETTINGS, hum: HUM, humFrom: HUM_FROM }));
python("run", study, work);

const arrays = [["map", "u2"], ["side", "u2"], ["scores", "f4"], ["others", "f4"], ["posts", "f4"]].map(([name, type]) => [name, type, readFileSync(at(name))]);
const data = Buffer.concat(arrays.flatMap(([, , b]) => [b, Buffer.alloc((4 - (b.length % 4)) % 4)]));
const head = { note: "what the study's Python code gives for the tests' clips, weight sets and made-up scores (scripts/net-kernel/pitch_ref.mjs)", clips: CLIPS, nets: NETS, mapSteps: MAP_STEPS, scoreSteps: SCORE_STEPS, settings: SETTINGS, decoderSteps: DECODER_STEPS, arrays: arrays.map(([n, t, b]) => [n, t, b.length / Number(t[1])]) };
writeFileSync(path.join(REPO, FIXTURES, "reference.bin"), weightFile(head, data));
console.log(`${FIXTURES}reference.bin: ${data.length} B`);
