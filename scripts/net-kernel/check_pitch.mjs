// check_pitch.mjs — a packed pitch network against the study's own export (scripts/pitch/net/export.py: <name>.vec.npz, public recordings with
// what the float network and the Python decoder made of them), every step of every recording, through the app's own code.
//
//   node scripts/net-kernel/check_pitch.mjs --file=<weights.bin> --export=<dir>/<name> [--wasm=<other pitch.wasm>]
//
// export.py says when a port passes: features within 1e-3, scores within .03, posts the same within 1 cent. Whole-number weights of 8 bits keep only the first
// one, and the study's own run_net.py (16-bit arithmetic) does not keep the other two either: they are shown, but decide nothing. What 8 bits may cost is said
// by the plan in points of score: run_pitch.mjs and run_net32.py, then the study's bench.
// Exit 1 when a feature is off by over 1e-3, or when more than 0.3 % of the posted values differ (a pitch on one side only, or over 10 cents). The second is no
// measure of quality, only an alarm: a file packed wrongly is far over it.
import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { createPitchNet, instantiatePitch, readPitchNet } from "../../src/pitch-net/pitch-net.js";
import { readNpy } from "./npy.mjs";

const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s)));
/** numpy's .npz -> { name: { shape, data } } */
function npz(path) {
  const b = readFileSync(path), out = {};
  let end = b.length - 22; while (b.readUInt32LE(end) !== 0x06054b50) end--;
  for (let n = b.readUInt16LE(end + 10), p = b.readUInt32LE(end + 16); n--;) {
    const size = b.readUInt32LE(p + 20), names = b.readUInt16LE(p + 28), at = b.readUInt32LE(p + 42), name = b.toString("latin1", p + 46, p + 46 + names).replace(/\.npy$/, "");
    const from = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), raw = b.subarray(from, from + size), v = b.readUInt16LE(p + 10) ? inflateRawSync(raw) : raw;
    const a = readNpy(v); if (a) out[name] = a;
    p += 46 + names + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}
const E = npz(`${arg.export}.vec.npz`), [clips, steps] = E.X.shape, module = await WebAssembly.compile(readFileSync(arg.wasm ?? new URL("../../src/net-kernel/pitch.wasm", import.meta.url))), net = readPitchNet(readFileSync(arg.file));
const worst = (a, b, at = 0) => { let m = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[at + i]); if (!(d <= m)) m = d; } return m; };
const quantile = (v, q) => [...v].sort((a, b) => a - b)[Math.floor(q * (v.length - 1))];
let ok = true;
const say = (name, value, limit, more = "", counts = true) => { const good = value <= limit; if (counts) ok &&= good; console.log(`${good ? "within" : counts ? "MISSED" : "over  "}  ${name}: ${value.toExponential(2)} (${limit})${more}`); };
const x = instantiatePitch(module, net), mem = x.memory.buffer, sound = new Float32Array(mem, x.sound(), 400), X = new Float32Array(mem, x.inputs(0), 180 * 44), side = new Float32Array(mem, x.inputs(1), 60);
for (let c = 0; c < clips; c++) {
  const x16 = E.x16.data.subarray(c * 160000, (c + 1) * 160000), dX = [], dE = [], dS = [], dV = []; let peaks = 0;
  x.reset();
  for (let k = 0; k < steps; k++) {
    sound.set(x16.subarray(400 * k, 400 * (k + 1))); x.features();
    dX.push(worst(X, E.X.data, (c * steps + k) * 180 * 44)); dE.push(worst(side, E.ex.data, (c * steps + k) * 60));
    const s = (x.step(), new Float32Array(mem, x.scores(), 910)), want = E.scores.data.subarray((c * steps + k) * 906, (c * steps + k + 1) * 906); let m = 0;
    for (let h = 0; h < 5; h++) {
      const a = s.subarray(182 * h, 182 * h + 180), b = want.subarray(180 * h, 180 * h + 180); m = Math.max(m, worst(a, b)); dV.push(Math.abs(s[182 * h + 180] - want[900 + h]), Math.abs(s[182 * h + 181] - want[905]));
      if (Math.abs(a.indexOf(Math.max(...a)) - b.indexOf(Math.max(...b))) > 1) peaks++;
    }
    dS.push(m);
  }
  console.log(`recording ${c + 1}, ${steps} steps`);
  say("features, map, largest difference", Math.max(...dX), 1e-3, `; 99 % of the steps ${quantile(dX, 0.99).toExponential(1)}`); say("features, side inputs", Math.max(...dE), 1e-3);
  say("pitch scores", Math.max(...dS), 0.03, `; median step ${quantile(dS, 0.5).toExponential(1)}; largest score more than one place away: ${peaks} of ${5 * steps}`, false); say("voice scores and roughness", Math.max(...dV), 0.03, "", false);
  if (!E.posts) continue;
  const p = createPitchNet(module, net, 16000).push(x16), n = E.posts.shape[1]; let cents = 0, conf = 0, other = 0, far = 0, over = 0, voiced = 0, early = 0, sums = 0;
  p.forEach((s, k) => s.line.forEach((q, i) => {
    const w = E.posts.data.subarray((c * n + 2 * k + i) * 5, (c * n + 2 * k + i + 1) * 5); conf = Math.max(conf, Math.abs(q.conf - w[3]));
    if ((q.hz ?? 0) > 0 !== w[2] > 0) other++; else if (q.hz) { const e = Math.abs(1200 * Math.log2(q.hz / w[2])); cents = Math.max(cents, e); sums += e; voiced++; if (e > 1) over++; if (e > 10) far++; }
    if (i === 0 && (s.early?.hz ?? 0) > 0 !== w[4] > 0) early++;
  }));
  if (2 * p.length !== n) { ok = false; console.log(`MISSED  ${p.length} steps with posts, the study has ${n / 2}`); }
  say("share of the posts that differ", (other + far) / n, 0.003, `; ${other} with a pitch on one side only, ${far} over 10 cents, of ${n}`); say("posts, largest difference in cents", cents, 1, `; over 1 cent: ${over} of ${voiced}`, false);
  console.log(`        posts: mean difference ${(sums / voiced).toExponential(1)} cents, certainty at most ${conf.toExponential(1)}; early answers on one side only: ${early}`);
}
process.exit(ok ? 0 : 1);
