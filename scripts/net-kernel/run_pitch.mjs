// run_pitch.mjs — a packed pitch network over a list of recordings, exactly as the app runs it: the posts for the study's bench
// (scripts/pitch/net/bench.py --posts=<name>=<dir>), which says what the browser's 8-bit weights cost in points of score.
//
//   node scripts/net-kernel/run_pitch.mjs --file=<weights.bin> --list=<rows.json> --out=<dir> [--base=<dir>] [--x16] [--rate=48000] [--part=0/2] [--redo]
//
// Rows: { id, file, part, ... }, file = 32-bit floats, one channel, at --rate. Out: <dir>/<id>.npy, float32 (values, 5) as decode.py returns them: time of the
// post, time of the sound, pitch (Hz, 0 = none), certainty, early answer (in a step's first row). --part=i/n: every n-th recording, to run n at once.
// --base   the bench's folder. A decoder with veto needs it: <base>/worker/<id>.npy has the hum lines the noise filter knew at every 25 ms, the same that bench.py
//          gives to decode.py. Without them the posts would be those of another decoder, so the run stops.
// --x16    hear <base>/x16/<id>.f32, the study's own 16 kHz copies, instead of the recordings: then the steps are those of run_net.py, and only the
//          weights differ. The app's steps begin 2 ms earlier, which alone changes about 1 % of the values.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createPitchNet, readPitchNet, STEP_S } from "../../src/pitch-net/pitch-net.js";
import { readNpy, writeNpy } from "./npy.mjs";

const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), rate = "x16" in arg ? 16000 : Number(arg.rate ?? 48000), [part, parts] = (arg.part ?? "0/1").split("/").map(Number), stop = (why) => { console.error(why); process.exit(1); };
const rows = JSON.parse(readFileSync(arg.list, "utf8")).filter((_, i) => i % parts === part), shut = rows.filter((r) => r.part === "conf").length, file = readPitchNet(readFileSync(arg.file)), { veto } = file.head.decoder;
if (shut) stop(`${shut} recordings belong to the closed confirmation sets`);
if ("x16" in arg && !arg.base) stop("--x16 needs --base");
if (veto && !arg.base) stop("this network's decoder leaves out known hum lines (veto): --base=<the bench's folder> is needed, its worker files have the lines");
const heard = (r) => ("x16" in arg ? path.join(arg.base, "x16", `${r.id}.f32`) : r.file), worker = (r) => path.join(arg.base, "worker", `${r.id}.npy`), missing = rows.filter((r) => !existsSync(heard(r)) || (veto && !existsSync(worker(r))));
if (missing.length) stop(`${missing.length} recordings without ${veto ? "their sound or their worker file" : "their sound"}: ${missing.slice(0, 3).map((r) => r.id).join(", ")} ...`);

/** a worker file (worker.mjs: 15 columns, from the 7th on four lines of Hz and tolerance, 0 = none) -> time -> the lines known then, as bench.py's lines_of() and fit() */
function humLines(name) {
  const { shape: [n, columns], data } = readNpy(readFileSync(name)) ?? { shape: [] };
  if (!n || columns !== 15) stop(`${name}: not a worker file`);
  return (end) => { const o = Math.min(n - 1, Math.max(0, Math.floor(end / STEP_S + 1e-6) - 1)) * columns + 7; return [0, 2, 4, 6].map((i) => [data[o + i], data[o + i + 1]]).filter(([hz]) => hz > 0); };
}
const module = await WebAssembly.compile(readFileSync(new URL("../../src/net-kernel/pitch.wasm", import.meta.url))), net = createPitchNet(module, file, rate), chunk = Math.floor(rate * STEP_S);
mkdirSync(arg.out, { recursive: true });
let sound = 0, done = 0, near = 0; const from = process.cpuUsage();
for (const r of rows) {
  const to = path.join(arg.out, `${r.id}.npy`); if (existsSync(to) && !("redo" in arg)) continue;
  const x = new Float32Array(new Uint8Array(readFileSync(heard(r))).buffer), lines = veto ? humLines(worker(r)) : null, out = []; net.reset(); sound += x.length / rate; done++;
  for (let i = 0; i < x.length; i += chunk) {
    const end = Math.min(i + chunk, x.length) / rate, hum = lines?.(end); if (hum?.length) near++;
    for (const s of net.push(x.subarray(i, i + chunk), end, hum)) s.line.forEach((v, k) => out.push(s.t, v.t, v.hz ?? 0, v.conf, k ? 0 : s.early?.hz ?? 0));
  }
  writeFileSync(to + ".part", writeNpy(Float32Array.from(out), 5)); renameSync(to + ".part", to);
}
const { user, system } = process.cpuUsage(from); console.log(`${done} of ${rows.length} recordings, ${(sound / 60).toFixed(1)} min of sound${veto ? `; ${(near * STEP_S).toFixed(1)} s of it with a hum line` : ""}; ${sound ? ((user + system) / 1000 / sound).toFixed(1) : "-"} ms of CPU per second, files included`);
