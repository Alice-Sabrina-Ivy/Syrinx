// parity.mjs — is the line of the page the line the network was judged with? Four comparisons, each with its own arguments:
//   --ref=<.ref of net/export.py>        the kernel against the float network, on the input columns in that file
//   --readout=<file of readout_ref.py>   src/resonance-net/readout.js against the study's class Readout, value by value
//   --out=<dir of sets.py> --raws=<dir> --sets=... [--n=6]    the REAL net-worker.js against lib.mjs's replay: bit by bit
//   --bench=<bench dir> --raw=<raw dir>/<net>-int8 --set=live [--rows=0,40,...]    the bench's own streams through the page's chain (real pitch worker with the voice
//        detector, real net-worker.js at 48 kHz) against the bench's answers, gate and readout.py's rule (the reading as it was judged: standing.js PLAIN): what is shown, in % of formant change
import { createHash } from "node:crypto";
import { closeSync, openSync, readFileSync, readSync } from "node:fs";
import path from "node:path";
import { answers, args, CHUNK, CHUNK_S, constants, hintsOf, net, quantile, REPO, replay, scale, SR, sound, STEP_S, toU, U_PERCENT, up3, withAnswers } from "./lib.mjs";
import { RESONANCE_NET } from "../../src/resonance-net/model.js";
import { createReadout } from "../../src/resonance-net/readout.js";
import { PLAIN } from "../../src/resonance-net/standing.js";
import { createNet } from "../../src/net-kernel/net-kernel.js";
import { readNpy } from "../net-kernel/npy.mjs";

const f = (v, d = 3) => (Number.isFinite(v) ? v.toFixed(d) : String(v)); let bad = 0; const says = (ok, text) => { console.log(`${ok ? "PASS" : "FAIL"}  ${text}`); if (!ok) bad++; };
const boxed = (b) => { const n = b.readUInt32LE(8); return { head: JSON.parse(b.subarray(12, 12 + n)), body: b.buffer.slice(b.byteOffset + 12 + n, b.byteOffset + b.length) }; };
console.log(`${net.head.name}: one u = ${f(U_PERCENT, 1)} % of formant change`);

if (args.ref) {
  const { head, body } = boxed(readFileSync(args.ref)), F = new Float32Array(body), k = createNet(await WebAssembly.compile(readFileSync(path.join(REPO, "src/net-kernel/net.wasm"))), net), D = [[], [], []]; let at = 0, all = 0, steps = 0;
  for (const T of head.steps) {
    const col = head.columns, C = F.subarray(at, at + 2 * T * col), O = F.subarray(at + 2 * T * col, (at += T * (2 * col + 3))), half = quantile(Array.from({ length: T }, (_, t) => O[3 * t + 1]), 0.5); k.reset(); steps += T;
    for (let t = 0; t < T; t++) { const y = k.step(C.subarray(2 * t * col, (2 * t + 1) * col), C.subarray((2 * t + 1) * col, (2 * t + 2) * col)); all = Math.max(all, 100 * Math.abs(y[0] - O[3 * t])); if (O[3 * t + 1] >= half) for (let q = 0; q < 3; q++) D[q].push(Math.abs(y[q] - O[3 * t + q])); }
  }
  says(100 * quantile(D[0], 0.5) < 0.1 && 100 * Math.max(...D[0]) < 0.5, `kernel against the float network, ${steps} steps: value, the surer half: median ${f(100 * quantile(D[0], 0.5))} %, worst ${f(100 * Math.max(...D[0]))} % (worst anywhere ${f(all)} %); ln information worst ${f(Math.max(...D[1]))}, ln lasting variance worst ${f(Math.max(...D[2]))}`);
}

if (args.readout) {
  const { head, body } = boxed(readFileSync(args.readout)), F = new Float64Array(body); let at = 0, value = 0, error = 0, shown = 0, n = 0, none = 0, never = 0;
  for (const r of head.rows) {
    const q = createReadout(constants);
    for (let k = 0; k < r.steps; k++, at += 7) {
      q.step(F[at], F[at + 1], F[at + 2], F[at + 3] > 0); n++;
      const v = F[at + 4]; if (Number.isNaN(v)) { if (q.value !== null) none++; else never++; } else value = Math.max(value, Math.abs(q.value - v));
      if (!Number.isNaN(F[at + 5])) error = Math.max(error, Math.abs(q.error - F[at + 5]));
      if (q.sure !== F[at + 6] > 0) shown++;
    }
  }
  says(value < 1e-9 && error < 1e-9 && !shown && !none, `readout.js against readout.py, ${head.rows.length} streams, ${n} steps (gate ${head.gate}): largest difference value ${value.toExponential(1)}, stated error ${error.toExponential(1)}; shown differs in ${shown}, a value where the other has none in ${none} (neither has one yet in ${never})`);
}

// The page's workers, in Node
const turn = () => new Promise((r) => setImmediate(r)); let sink = [];
/** --net: other weights than the page's, for the worker too */
const other = args.net && readFileSync(args.net), model = other ? { ...RESONANCE_NET, name: path.basename(args.net), bytes: other.length, sha256: createHash("sha256").update(other).digest("hex") } : RESONANCE_NET;
async function worker() {
  globalThis.self = { postMessage: (m) => sink.push(m) };
  globalThis.fetch = async (url) => { const name = String(url).split("/").pop(), b = other && name === model.name ? other : readFileSync(path.join(REPO, name.endsWith(".wasm") ? "src/net-kernel" : "public/resonance-net", name)); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
  await import("../../src/resonance-net/net-worker.js"); return globalThis.self.onmessage;
}
async function line(on, x, hints, back) {
  const was = globalThis.self; globalThis.self = { postMessage: (m) => sink.push(m) }; sink = [];
  await on({ data: { type: "init", sampleRate: SR, assetBase: "/", model, back } }); const port = {}; on({ data: { type: "audioPort", port } });
  if (sink.at(-1).status !== "ready") throw new Error(`net-worker: ${JSON.stringify(sink.at(-1))}`);
  for (let k = 0; (k + 1) * CHUNK <= x.length; k++) { port.onmessage({ data: { buffer: x.slice(k * CHUNK, (k + 1) * CHUNK).buffer, contextTime: (k + 1) * CHUNK_S } }); for (let i = 0; i < 2; i++) await turn(); for (const h of [hints[k]].flat()) if (h) on({ data: { type: "pitch-hint", own: null, ...h } }); }
  for (let i = 0; i < 6; i++) await turn();
  globalThis.self = was; return sink.filter((m) => m.type === "net");
}

if (args.sets) {
  const on = await worker(), R = withAnswers(args.out, args.sets), some = R.filter((_, i) => i % Math.ceil(R.length / Number(args.n ?? 6)) === 0); let n = 0, off = 0, worst = 0;
  for (const r of some) {
    const h = hintsOf(r.posts), a = []; replay(r.raw, h, { each: (k, t, s, heard) => { if (k % 2) a.push({ ...s, voice: heard }); } }); const b = await line(on, sound(r.file), h); n += b.length; if (a.length !== b.length) off += Math.abs(a.length - b.length);
    const same = (p, q) => p === q || Math.abs(p - q) < 1e-9;
    b.forEach((m, i) => { const s = a[i]; if (!s) return; if ((s.u === null) !== (m.u === null) || Object.keys(s).some((k) => k !== "u" && !same(s[k], m[k]))) off++; else if (m.u !== null) worst = Math.max(worst, Math.abs(s.u - m.u)); });
  }
  says(off === 0 && worst === 0, `net-worker.js against the replay, ${some.length} recordings (${args.sets}), ${n} posts: anything but the value differs in ${off}, largest difference ${worst.toExponential(1)} u`);
}

if (args.bench) {
  const { loadSrc } = await import("../session-oracle/lib/chain.mjs"), { loadVoiceGate } = await import("../session-oracle/lib/voice-gate.mjs"); process.env.SO_TAP = "0";
  const S = await loadSrc(path.join(REPO, "src")), VG = await loadVoiceGate(S); globalThis.performance = { now: () => 0, timeOrigin: 0, mark() {}, measure() {} };
  const set = args.set ?? "live", rows = JSON.parse(readFileSync(path.join(args.bench, `${set}.json`))), pick = (args.rows ?? "0,60,120,180,240,300,360,420,480,540,600,660").split(",").map(Number), raw = readNpy(readFileSync(path.join(args.raw, `${set}.npy`))), T = raw.shape[1], gate = readFileSync(path.join(args.bench, `${set}.app.u8`));
  const g0 = [0]; for (const r of rows) g0.push(g0.at(-1) + Math.floor(r.n / 320)); if (T !== g0.at(-1) || T !== gate.length) throw new Error("the bench's answers do not belong to this set");
  async function voice(y) { // the real pitch worker with the real detector -> hints as the page sends them, per chunk
    VG.PW.setVadModelLoaderForTests(async () => ({ runner: VG.FV.createFireRedRunner(VG.ort, VG.session), cmvn: VG.cmvn })); globalThis.self = S.P; S.P.posts = []; S.P.onmessage({ data: { type: "init", inputSampleRate: SR, vad: { modelBase: "test:" } } });
    for (let i = 0; i < 500 && !S.P.posts.some((m) => m.type === "vad-status" && m.status === "ready"); i++) await turn();
    const port = {}, by = []; S.P.onmessage({ data: { type: "audioPort", port } }); let seen = S.P.posts.length;
    for (let k = 0; (k + 1) * CHUNK <= y.length; k++) { port.onmessage({ data: { buffer: y.slice(k * CHUNK, (k + 1) * CHUNK).buffer, contextTime: (k + 1) * CHUNK_S } }); await turn(); by.push(S.P.posts.slice(seen).filter((m) => m.type === "pitch").map((m) => ({ voice: m.vad?.voice ?? null, voiced: m.voiced, contextTime: m.contextTime }))); seen = S.P.posts.length; }
    return by;
  }
  const on = await worker(), fd = openSync(path.join(args.bench, `${set}.i16`), "r"), D = [], per = []; let steps = 0, gates = 0, shown = 0, posts = 0;
  for (const i of pick) {
    const r = rows[i], b = Buffer.alloc(2 * r.n); readSync(fd, b, 0, b.length, 2 * r.start); const y = up3(Float32Array.from(new Int16Array(b.buffer, b.byteOffset, r.n), (v) => v / 32767)), hints = await voice(y), got = await line(on, y, hints, PLAIN);
    const q = createReadout(constants), want = []; for (let k = 0; k < g0[i + 1] - g0[i]; k++) { const at = g0[i] + k; q.step(raw.data[at], raw.data[T + at], raw.data[2 * T + at], gate[at] > 0); want.push({ u: q.value === null ? null : toU(q.value), sure: q.sure }); }
    const mine = replay(answers(y), hints.map((v) => v[0] && { ...v[0], own: null })), d = []; mine.forEach((s, k) => { steps++; if (s.counts !== gate[g0[i] + k] > 0) gates++; });
    for (const m of got) { const w = want[Math.round(m.t / STEP_S) - 1]; if (!w) continue; posts++; if (w.sure !== m.sure) shown++; else if (w.sure) d.push(Math.abs(w.u - m.u) * U_PERCENT); }
    D.push(...d); per.push(`${r.id} ${f(quantile(d, 0.5), 2)}`);
  }
  closeSync(fd); says(quantile(D, 0.5) < 0.2 && quantile(D, 0.95) < 1, `the bench's set ${set} through the page's chain, ${pick.length} streams, ${posts} posts: difference where both show a value: median ${f(quantile(D, 0.5), 2)} %, 95 in 100 under ${f(quantile(D, 0.95), 2)} %, worst ${f(Math.max(...D), 2)} %; shown differs in ${f((100 * shown) / posts, 1)} % of posts, the gate in ${f((100 * gates) / steps, 1)} % of steps`);
  console.log(`      medians: ${per.join(", ")}`);
}
process.exit(bad ? 1 : 0);
