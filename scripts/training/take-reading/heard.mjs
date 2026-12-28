// heard.mjs — what the network says of make.py's and came-make.py's takes, one reading a take (src/resonance-net/takeSums.js), the network running on from take to take as in the page.
//   node scripts/training/take-reading/heard.mjs --dir=<out of make.py> --sets=home.choice,ears [--shard=0/2] [--drop: delete the sounds afterwards]
// --pitch: also the take's middle pitch as the page has it, in semitones (pitch network, src/training/judge.js middle; null: none)
// -> <dir>/<set>.read.json: the rows, each take with r = { value, error, told, seconds } and first = the same for its first 1.5, 2, 2.5, 3 s and clear = [of all sound, above 1.5 kHz] by clearnessOf; a row with an example twice, flag "on" and "off"
//    <dir>/<set>.steps.f32: t, value, ln information, ln lasting variance of every step, for the second count (recount.py); row.steps = [from, how many]
import { closeSync, openSync, readFileSync, readSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { answers, args, CHUNK, CHUNK_S, constants, SR, STEP_S, up3, WIDE } from "../../resonance-line/lib.mjs";
import { clearnessOf, createTakeSums } from "../../../src/resonance-net/takeSums.js";
import { PITCH_NET } from "../../../src/pitch-net/model.js";
import { createPitchNet } from "../../../src/pitch-net/pitch-net.js";
import { middle } from "../../../src/training/judge.js";

const FIRST = [1.5, 2, 2.5, 3];
/** the flag, as net-worker.js obeys it: whole chunks of silence */
function silent(x, spans) {
  const y = x.slice();
  for (let c = 0; (c + 1) * CHUNK <= y.length; c++) { const t = (c + 1) * CHUNK_S; if (spans.some(([a, b]) => t >= a && t <= b)) y.fill(0, c * CHUNK, (c + 1) * CHUNK); }
  return y;
}
const inRepo = (f) => readFileSync(new URL(`../../../${f}`, import.meta.url)), pitchNet = "pitch" in args ? createPitchNet(await WebAssembly.compile(inRepo("src/net-kernel/pitch.wasm")), inRepo(`public/${PITCH_NET.dir}/${PITCH_NET.name}`), SR) : null;
/** the pitch line's values over the whole stream: [{ t, hz }] */
function pitches(x) { pitchNet.reset(); const L = []; for (let i = 0; i + CHUNK <= x.length; i += CHUNK) for (const s of pitchNet.push(x.subarray(i, i + CHUNK), (i + CHUNK) / SR)) for (const v of s.line) if (v.hz) L.push(v); return L; }
for (const set of args.sets.split(",")) {
  const rows = JSON.parse(readFileSync(path.join(args.dir, `${set}.json`), "utf8")), file = path.join(args.dir, `${set}.i16`), fd = openSync(file, "r"), out = [], all = [], began = performance.now(); let at = 0, seconds = 0;
  for (const r of rows) {
    const b = Buffer.alloc(2 * r.n); readSync(fd, b, 0, b.length, 2 * r.start); const x16 = Float32Array.from({ length: r.n }, (_, i) => b.readInt16LE(2 * i) / 32768), x = up3(x16), clear = r.takes.map((q) => { const y = x16.subarray(Math.round(q.a * 16000), Math.round(q.b * 16000)); return y.length < 1120 ? null : [clearnessOf(y, "all"), clearnessOf(y)]; });
    const line = pitchNet && pitches(x), pitch = r.takes.map((q) => (line ? { pitch: middle({ pts: line.filter((v) => v.t >= q.a && v.t <= q.b) }) } : {}));
    for (const flag of r.zero.length && r.dB !== null ? ["on", "off"] : [null]) {
      const A = answers(flag === "on" ? silent(x, r.zero) : x), T = A.length / WIDE, sums = createTakeSums(constants, { keepS: 400, lagS: 0.06 }), S = new Float32Array(4 * T); seconds += r.n / 16000;
      for (let k = 0; k < T; k++) { const c = A[WIDE * k], t = (c + 1) * CHUNK_S - (k + 1 < T && A[WIDE * (k + 1)] === c ? STEP_S : 0); sums.step(t, A.subarray(WIDE * k + 1, WIDE * k + 4)); S.set([t, A[WIDE * k + 1], A[WIDE * k + 2], A[WIDE * k + 3]], 4 * k); }
      all.push(S); out.push({ ...r, ...(flag && { flag }), steps: [at, T], takes: r.takes.map((q, i) => ({ ...q, ...pitch[i], clear: clear[i], r: sums.between(q.a, q.b), first: FIRST.map((s) => (q.b - q.a >= s ? sums.between(q.a, q.a + s) : null)) })) }); at += T;
    }
  }
  closeSync(fd); writeFileSync(path.join(args.dir, `${set}.steps.f32`), Buffer.concat(all.map((s) => Buffer.from(s.buffer)))); writeFileSync(path.join(args.dir, `${set}.read.json`), JSON.stringify(out));
  if ("drop" in args) rmSync(file);
  console.log(`${set}: ${out.length} streams, ${(seconds / 60).toFixed(1)} min in ${((performance.now() - began) / 1000).toFixed(0)} s (SR ${SR})`);
}
process.exit(0);
