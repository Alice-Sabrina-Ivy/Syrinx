// scripts/net-kernel/run_pitch.mjs, the runner whose posts the study's bench scores: they are the app's own line, and a decoder that leaves out known hum
// lines (veto) gets the lines that the bench would give it, or the run stops.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createPitchNet } from "../../src/pitch-net/pitch-net.js";
import { readNpy, writeNpy } from "../../scripts/net-kernel/npy.mjs";
import { DECODER, handNet, kernel, makeChecker, pitchFile, REPO, tone } from "./pitch-test-lib.js";

const T = makeChecker(), dir = mkdtempSync(path.join(tmpdir(), "syrinx-run-pitch-")), at = (f) => path.join(dir, f);
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
const start = (script, a) => { const r = spawnSync(process.execPath, [path.join(REPO, script), ...a], { encoding: "utf8" }); return { ok: r.status === 0, says: (r.stdout + r.stderr).trim() }; }, run = (...a) => start("scripts/net-kernel/run_pitch.mjs", a);
const posts = (out, id = "hum") => readNpy(readFileSync(at(`${out}/${id}.npy`))), rows = (n) => Array.from({ length: n }, (_, i) => i);

const SECONDS = 3, FROM = 50, hum = tone(48000, SECONDS, () => 120), hum16 = tone(16000, SECONDS, () => 120), veto = pitchFile(handNet(), { decoder: { ...DECODER, veto: true } }).file, list = (o) => writeFileSync(at("list.json"), JSON.stringify([{ id: "hum", file: at("hum.f32"), part: "dev", ...o }]));
mkdirSync(at("base/worker"), { recursive: true }); mkdirSync(at("base/x16")); list();
writeFileSync(at("hum.f32"), new Uint8Array(hum.buffer)); writeFileSync(at("base/x16/hum.f32"), new Uint8Array(hum16.buffer)); writeFileSync(at("plain.bin"), pitchFile(handNet()).file); writeFileSync(at("veto.bin"), veto);
// a worker file: 15 columns per 25 ms; from the 50th step on the noise filter knows a line at 120 Hz, second of four. It is shorter than the sound, the last row then holds, as in the bench
const W = new Float32Array(110 * 15); for (let k = FROM; k < 110; k++) { W[k * 15 + 9] = 120; W[k * 15 + 10] = 2.4; }
writeFileSync(at("base/worker/hum.npy"), writeNpy(W, 15));

const plain = run(`--file=${at("plain.bin")}`, `--list=${at("list.json")}`, `--out=${at("plain")}`), P = posts("plain");
const net = createPitchNet(await kernel(), readFileSync(at("plain.bin")), 48000), line = []; for (let i = 0; i < hum.length; i += 1200) for (const s of net.push(hum.subarray(i, i + 1200), (i + 1200) / 48000)) s.line.forEach((v, k) => line.push(s.t, v.t, v.hz ?? 0, v.conf, k ? 0 : s.early?.hz ?? 0));
T.check("no veto: the posts are the app's line, and nothing but the list is needed", plain.ok && P.shape.join() === `${2 * (40 * SECONDS - 3)},5` && line.every((v, i) => Math.fround(v) === P.data[i]) && rows(P.shape[0]).every((i) => P.data[5 * i + 2] > 0), plain.says);

const without = run(`--file=${at("veto.bin")}`, `--list=${at("list.json")}`, `--out=${at("none")}`);
T.check("veto without the hum lines: refused, no posts", !without.ok && /--base=/.test(without.says) && !existsSync(at("none/hum.npy")), without.says);
for (const [name, more] of [["the recordings", []], ["the study's 16 kHz copies", ["--x16"]]]) {
  const r = run(`--file=${at("veto.bin")}`, `--list=${at("list.json")}`, `--out=${at("veto")}`, `--base=${at("base")}`, "--redo", ...more), { shape, data } = posts("veto"), step = (i) => 3 + (i >> 1);
  T.check(`veto on ${name}: a pitch until the step at which the line is known, none from there on`, r.ok && shape[0] === P.shape[0] && rows(shape[0]).every((i) => data[5 * i + 2] > 0 === step(i) < FROM && data[5 * i + 2] > 0 === data[5 * i + 3] >= 0.5), r.says);
  if (more.length) T.check("... and its steps end every 25 ms from the start of the recording, as run_net.py's", rows(shape[0]).every((i) => Math.abs(data[5 * i] - 0.025 * (step(i) + 1)) < 1e-6), `the first ends at ${data[0].toFixed(3)} s; the app's at ${P.data[0].toFixed(3)}`);
}
list({ id: "other" }); const lost = run(`--file=${at("veto.bin")}`, `--list=${at("list.json")}`, `--out=${at("veto")}`, `--base=${at("base")}`);
T.check("veto and a recording without a worker file: refused", !lost.ok && /1 recordings without/.test(lost.says), lost.says);
list({ part: "conf" }); T.check("the closed confirmation sets stay closed", !run(`--file=${at("plain.bin")}`, `--list=${at("list.json")}`, `--out=${at("conf")}`).ok && !existsSync(at("conf/hum.npy")));
T.done();
