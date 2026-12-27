import os from "node:os"; os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
// record.mjs — the REAL pitch worker, with the real FireRedVAD and the pitch network's weight file, over a list of streams: what parts A and B of
// measurements/pitch-network-live-prereg-2026-12-22.md are scored from. The commands, in order, are at the end of
// measurements/pitch-network-live-2026-12-22.md.
//   node scripts/pitch-net/live/record.mjs --list=<json: [{ id, file (48 kHz mono f32), truth (npy, Hz every 10 ms, 0 = no voice, NaN = not known), set, cell, sex, speaker }]>
//        --out=<folder> [--shard=0/2] [--set=real,held] [--net=0] [--vad=0] [--weights=<file>]        needs node scripts/fetch-firered-model.mjs and scripts/fetch-net-weights.mjs once
// Per stream <id>.f64, 16 columns a message: end of the newest chunk, contextTime, pitch|0, conf, vad (1/0/-1), vad p, detector net?, n line values, t0, hz0|0, conf0, t1, hz1|0, conf1, regular(1/0/-1), levelDb
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const REPO = join(import.meta.dirname, "../../.."), SR = 48000, HOP = 1200;
const imp = (p) => import(pathToFileURL(p).href), turn = () => new Promise((r) => { setImmediate(r); });
const [shard, shards] = (arg.shard ?? "0/1").split("/").map(Number);
const ORT = join(REPO, "node_modules/onnxruntime-web/dist"), ort = await imp(join(ORT, "ort.wasm.bundle.min.mjs"));
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(join(ORT, "ort-wasm-simd-threaded.wasm"));
const { LOCAL_MODEL_DIR } = await imp(join(REPO, "scripts/firered/local-model.mjs")), FV = await imp(join(REPO, "src/dsp/firered-vad.js"));
const file = (key) => readFileSync(join(LOCAL_MODEL_DIR, FV.FIRERED_MODEL.files.find((f) => f.key === key).name));
const session = await ort.InferenceSession.create(file("onnx"), { executionProviders: ["wasm"] }), cmvn = FV.parseKaldiCmvn(file("cmvn"));
const { readPitchNet } = await imp(join(REPO, "src/pitch-net/pitch-net.js")), { PITCH_NET } = await imp(join(REPO, "src/pitch-net/model.js"));
const module = await WebAssembly.compile(readFileSync(join(REPO, "src/net-kernel/pitch.wasm"))), net = readPitchNet(new Uint8Array(readFileSync(arg.weights ?? join(REPO, "public", PITCH_NET.dir, PITCH_NET.name))));
let busy = 0, posts = []; globalThis.self = { postMessage: (m) => posts.push(m) };
const W = await imp(join(REPO, "src/dsp/pitch-worker.js"));
W.setVadModelLoaderForTests(async () => { const r = FV.createFireRedRunner(ort, session); return { cmvn, runner: { reset: () => r.reset(), async run(f) { busy++; try { return await r.run(f); } finally { busy--; } } } }; });
W.setNetLoaderForTests(async () => ({ module, net }));
const rows = JSON.parse(readFileSync(arg.list, "utf8")).filter((r) => !arg.set || arg.set.split(",").includes(r.set)).filter((_, i) => i % shards === shard);
mkdirSync(arg.out, { recursive: true });
const COL = 16; let cpu0 = process.cpuUsage(), audio = 0;
for (const [i, r] of rows.entries()) {
  const out = join(arg.out, `${r.id}.f64`); if (existsSync(out) && !arg.force) continue;
  const b = readFileSync(r.file), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 4 * Math.floor(b.length / 4))), port = {}; posts = [];
  self.onmessage({ data: { type: "init", inputSampleRate: SR, ...(arg.vad === "0" ? {} : { vad: { modelBase: "test:" } }), ...(arg.net === "0" ? {} : { net: { assetBase: "/", on: true } }) } });
  self.onmessage({ data: { type: "audioPort", port } }); await turn(); await turn(); await turn();
  for (let k = 0; (k + 1) * HOP <= x.length; k++) { port.onmessage({ data: { buffer: x.slice(k * HOP, (k + 1) * HOP).buffer, contextTime: ((k + 1) * HOP) / SR } }); do await turn(); while (busy); }
  await turn(); await turn();
  const P = posts.filter((m) => m.type === "pitch"), a = new Float64Array(P.length * COL).fill(-1); audio += x.length / SR;
  P.forEach((m, k) => { const l = m.line ?? [], g = l[0], h = l[1]; a.set([m.triggerTime, m.contextTime, m.pitch ?? 0, m.confidence, m.vad ? +m.vad.voice : -1, m.vad ? m.vad.p : -1, m.detector === "net" ? 1 : 0, l.length, g?.t ?? -1, g?.hz ?? 0, g?.conf ?? 0, h?.t ?? -1, h?.hz ?? 0, h?.conf ?? 0, l.at(-1)?.regular === true ? 1 : l.at(-1)?.regular === false ? 0 : -1, m.levelDb], k * COL); });
  writeFileSync(out, new Uint8Array(a.buffer));
  if (i % 40 === 0) { const c = process.cpuUsage(cpu0); console.log(i, "/", rows.length, r.id, "ms CPU per s of sound", ((c.user + c.system) / 1000 / audio).toFixed(1), posts.filter((m) => m.type === "net-status" || m.type === "vad-status").map((m) => m.status + (m.message ?? "")).join()); }
}
process.exit(0);
