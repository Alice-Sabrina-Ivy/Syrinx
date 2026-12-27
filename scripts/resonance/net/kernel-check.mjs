// kernel-check.mjs -- the exported network in the app's kernel against the float network: the same input columns (export.py --ref) through the int8 weights.
//   node kernel-check.mjs --net=<file.bin> --ref=<file> --kernel=<folder with net-kernel.js and net.wasm>
// Prints the difference of the value in % of formant change where the network is sure (plan: median 0.1, worst 0.5), of the two information outputs, and the CPU time per second of sound.
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s)));
const { createNet, readNet } = await import(pathToFileURL(path.resolve(arg.kernel, "net-kernel.js")));
const net = createNet(await WebAssembly.compile(readFileSync(path.join(arg.kernel, "net.wasm"))), readNet(readFileSync(arg.net)));
const b = readFileSync(arg.ref), n = b.readUInt32LE(8), head = JSON.parse(b.subarray(12, 12 + n)), F = new Float32Array(b.buffer.slice(b.byteOffset + 12 + n, b.byteOffset + b.length));
const q = (v, p) => [...v].sort((x, y) => x - y)[Math.min(v.length - 1, Math.floor(p * v.length))] ?? NaN;
let at = 0, ms = 0, steps = 0;
const D = [[], [], []], all = [];
for (const T of head.steps) {
  const col = head.columns, C = F.subarray(at, at + T * 2 * col), O = F.subarray(at + T * 2 * col, (at += T * (2 * col + head.outputs)));
  const la = Array.from({ length: T }, (_, t) => O[3 * t + 1]), sure = q(la, 0.5); // "sure": the better half of the clip
  net.reset();
  const t0 = performance.now(), got = Array.from({ length: T }, (_, t) => net.step(C.subarray(2 * t * col, (2 * t + 1) * col), C.subarray((2 * t + 1) * col, (2 * t + 2) * col)).slice());
  ms += performance.now() - t0; steps += T;
  got.forEach((g, t) => { const e = Math.abs(g[0] - O[3 * t]) * 100; all.push(e); if (la[t] >= sure) for (let k = 0; k < 3; k++) D[k].push(k ? Math.abs(g[k] - O[3 * t + k]) : e); });
}
const f = (v, d = 3) => v.toFixed(d);
console.log(`${head.net}: ${steps} steps | value, % of formant change: median ${f(q(D[0], 0.5))}, 99 in 100 ${f(q(D[0], 0.99))}, worst ${f(Math.max(...D[0]))} where sure; worst anywhere ${f(Math.max(...all))} | ln information worst ${f(Math.max(...D[1]))}, ln lasting variance worst ${f(Math.max(...D[2]))} | ${f(ms / (steps * 0.02), 1)} ms per second of sound (Node, one thread)`);
