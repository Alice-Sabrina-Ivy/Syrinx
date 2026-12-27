// breaking.mjs — what the page's own modules make of the streams of breaking.py: which moments its rules let through, and the answers of one or more networks behind its own resampler, features and kernel.
//
//   node scripts/resonance/net-bench/breaking.mjs --set=<dir>/<set> --app=<checkout of the page with the resonance line> --nets=N3:<file.bin>,P3:<file.bin> --out=<dir> [--shard=i/n] [--rows=<regular expression>]
//        -> <out>/<set>/<row>.f32: per 20 ms step 2 + 3 n values: counts as the user's voice (1 / 0), a voice is heard (1 / 0), then per network value, ln information, ln lasting variance
//   node ... the same with --standing        the page's own standing.js on the files that are there -> <row>.page.f32: per network value (%), of now (1 / 0), for breaking_score.py --check
//   node ... --set=.. --app=.. --nets=P3:<file.bin> --out=.. --worker [--rows=..]      the page's REAL net-worker.js: its posts against a replay of the files above; the future (nothing may look ahead); absurd samples
//
// As the page does it: 25 ms chunks at 48 kHz -> voice detector (FireRedVAD), pitch network, the page's rule whose voice it is (src/audio/ownVoice.js) -> hints, one chunk late -> src/resonance-net/ownVoice.js.
import { createHash } from "node:crypto"; import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, writeFileSync } from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url";
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s))), app = arg.app, imp = (p) => import(pathToFileURL(path.join(app, p)).href), SR = 48000, C = 1200, HOP = 320, turn = () => new Promise((r) => setImmediate(r));
const { createNet, readNet } = await imp("src/net-kernel/net-kernel.js"), { createFeatures } = await imp("src/resonance-net/features.js"), { createOwnVoice } = await imp("src/resonance-net/ownVoice.js"), { createOwnVoiceFeed } = await imp("src/audio/ownVoice.js"), { createPitchNet, readPitchNet } = await imp("src/pitch-net/pitch-net.js"), { PITCH_NET } = await imp("src/pitch-net/model.js");
const F = await imp("src/dsp/firered-vad.js"), { createStreamingResampler } = await imp("src/ml/audio-utils.js"), { LOCAL_MODEL_DIR: MD } = await imp("scripts/firered/local-model.mjs"), D = path.join(app, "node_modules/onnxruntime-web/dist"), ort = await import(pathToFileURL(path.join(D, "ort.wasm.bundle.min.mjs")).href);
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(path.join(D, "ort-wasm-simd-threaded.wasm"));
const session = await ort.InferenceSession.create(readFileSync(path.join(MD, "fireredvad_stream_vad_with_cache.onnx")), { executionProviders: ["wasm"] }), cmvn = F.parseKaldiCmvn(readFileSync(path.join(MD, "cmvn.ark")));
const wasm = await WebAssembly.compile(readFileSync(path.join(app, "src/net-kernel/net.wasm"))), nets = arg.nets.split(",").map((q) => { const [name, file] = q.split(/:(.*)/s), W = readNet(readFileSync(file)); const k = createNet(wasm, W); return { name, file, W, k, down: k.resampler(SR, SR / 4) }; });
const pitch = createPitchNet(await WebAssembly.compile(readFileSync(path.join(app, "src/net-kernel/pitch.wasm"))), readPitchNet(readFileSync(path.join(app, "public", PITCH_NET.dir, PITCH_NET.name))), SR);
const set = path.basename(arg.set), rows = JSON.parse(readFileSync(`${arg.set}.json`, "utf8")), fd = openSync(`${arg.set}.i16`, "r"), only = new RegExp(arg.rows ?? ""), [si, sn] = (arg.shard ?? "0/1").split("/").map(Number), dir = path.join(arg.out, set); mkdirSync(dir, { recursive: true });

// 16 -> 48 kHz, zero phase (scipy.signal.resample_poly's filter)
const taps = (() => { const i0 = (x) => { let s = 1, t = 1; for (let k = 1; k < 40; k++) { t *= (x / (2 * k)) ** 2; s += t; } return s; }, h = Float64Array.from({ length: 61 }, (_, n) => { const m = n - 30, a = (Math.PI * m) / 3; return (m ? Math.sin(a) / a : 1) * i0(5 * Math.sqrt(1 - (m / 30) ** 2)); }), s = h.reduce((p, q) => p + q, 0); return h.map((v) => (3 * v) / s); })();
const up3 = (x) => { const y = new Float32Array(3 * x.length); for (let i = 0; i < y.length; i++) { let s = 0; for (let j = Math.max(0, Math.ceil((i - 30) / 3)); 3 * j <= i + 30 && j < x.length; j++) s += x[j] * taps[i - 3 * j + 30]; y[i] = s; } return y; };
export const sound = (r) => { const b = Buffer.alloc(2 * r.n); readSync(fd, b, 0, b.length, 2 * r.start); return up3(Float32Array.from(new Int16Array(b.buffer, b.byteOffset, r.n), (v) => v / 32767)); };

/** the page's hint after every chunk */
async function hints(x) {
  const d = F.createVoiceDetector(), down = createStreamingResampler(SR, 16000), own = createOwnVoiceFeed(), out = []; d.setModel({ runner: F.createFireRedRunner(ort, session), cmvn }); pitch.reset();
  for (let k = 0; (k + 1) * C <= x.length; k++) {
    const c = x.slice(k * C, (k + 1) * C), t = ((k + 1) * C) / SR; let e = 0; for (const v of c) e += v * v; d.pushAudio(down(c)); const a = await d.hop(t), line = pitch.push(c, t)[0]?.line ?? null, voice = a ? !!a.voice : null;
    out.push({ voice, heard: !!a && a.p >= F.FIRERED_GATE.threshold, voiced: !!line && line.at(-1).hz !== null, contextTime: t - 0.05, own: line ? own.message({ contextTime: t, levelDb: 10 * Math.log10(e / C + 1e-12), line, detector: "net" }, voice === false) : null });
  }
  return out;
}
/** -> per network: [chunk, value, ln information, ln lasting variance, level] per step */
const answers = (x) => nets.map(({ W, k, down }) => {
  k.reset(); const size = W.head.shape.bins * W.head.shape.channels, out = []; let f = [[new Float32Array(size), 0]]; const push = createFeatures((c, pw) => f.push([c.slice(), pw]), W.head.input);
  for (let c = 0; (c + 1) * C <= x.length; c++) { push(down(x.slice(c * C, (c + 1) * C))); while (f.length >= 2) { const [a] = f.shift(), [b, pw] = f.shift(), y = k.step(a, b); out.push([c, y[0], y[1], y[2], 10 * Math.log10(pw + 1e-12)]); } }
  return out;
});
/** which steps count, and is a voice heard */
function gate(steps, H) {
  const own = createOwnVoice(), counts = new Uint8Array(steps.length), heard = new Uint8Array(steps.length); let sent = 0;
  steps.forEach(([c, , , , level], k) => {
    for (; sent < c; sent++) { const h = H[sent]; own.hint({ voiced: h.own !== false && (h.voice ?? h.voiced), heard: h.heard || h.voiced, contextTime: h.contextTime }); }
    const t = ((c + 1) * C) / SR - (steps[k + 1]?.[0] === c ? 0.02 : 0); for (const m of own.decide(t, level, 0.02, k)) { counts[m.what] = m.counts ? 1 : 0; heard[m.what] = m.heard ? 1 : 0; }
  });
  return { counts, heard };
}

if ("standing" in arg) {
  const { createStanding } = await imp("src/resonance-net/standing.js"), { readoutOf } = await imp("src/resonance-net/readout.js"), { isOfNow } = await imp("src/resonance-net/asOfNow.js"), w = 2 + 3 * nets.length; let n = 0;
  for (let i = si; i < rows.length; i += sn) {
    const f = path.join(dir, `${i}.f32`); if (!only.test(rows[i].id) || !existsSync(f)) continue;
    const b = readFileSync(f), a = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), T = a.length / w, o = new Float32Array(T * 2 * nets.length); n++;
    nets.forEach(({ W }, j) => { const S = createStanding(readoutOf(W.head)); for (let t = 0; t < T; t++) { S.step((t + 1) * 0.02, a.slice(t * w + 2 + 3 * j, t * w + 5 + 3 * j), a[t * w] > 0, a[t * w + 1] > 0); const q = S.at(); o[(t * nets.length + j) * 2] = q.value === null ? NaN : 100 * q.value; o[(t * nets.length + j) * 2 + 1] = isOfNow(q) ? 1 : 0; } });
    writeFileSync(path.join(dir, `${i}.page.f32`), Buffer.from(o.buffer));
  }
  console.log("standing", set, n); process.exit(0);
}
if (!("worker" in arg)) {
  let n = 0, s = 0; const t0 = Date.now();
  for (let i = si; i < rows.length; i += sn) {
    const r = rows[i], f = path.join(dir, `${i}.f32`); if (!only.test(r.id) || existsSync(f)) continue;
    const x = sound(r), A = answers(x), g = gate(A[0], await hints(x)), T = Math.floor(r.n / HOP), w = 2 + 3 * nets.length, o = new Float32Array(T * w);
    for (let t = 0; t < T; t++) { const k = Math.min(t, A[0].length - 1); o[t * w] = g.counts[k]; o[t * w + 1] = g.heard[k]; A.forEach((a, j) => o.set(a[k].slice(1, 4), t * w + 2 + 3 * j)); }
    writeFileSync(f + ".part", Buffer.from(o.buffer)); renameSync(f + ".part", f); s += r.n / 16000; if (++n % 25 === 0) console.log(set, `${si}/${sn}`, n, `${(s / 60).toFixed(0)} min of sound in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  }
  console.log("DONE", set, `${si}/${sn}`, n, nets.map((q) => q.name).join(",")); closeSync(fd); process.exit(0);
}

// ---- the page's real worker ----------------------------------------------------------------------------------------------------------
const { RESONANCE_NET } = await imp("src/resonance-net/model.js"), [N] = nets, bytes = readFileSync(N.file), model = { ...RESONANCE_NET, name: path.basename(N.file), bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") }; let sink = [];
globalThis.self = { postMessage: (m) => sink.push(m) }; globalThis.fetch = async (url) => { const n = String(url).split("/").pop(), b = n === model.name ? bytes : readFileSync(path.join(app, "src/net-kernel", n)); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
await imp("src/resonance-net/net-worker.js"); const on = globalThis.self.onmessage;
/** posts of the worker on x (48 kHz), chunks of `size` samples; at = after which chunk each came */
async function live(x, H, size = C) {
  sink = []; await on({ data: { type: "init", sampleRate: SR, assetBase: "/", model } }); if (sink.at(-1).status !== "ready") throw new Error(JSON.stringify(sink.at(-1))); sink = []; const port = {}, out = []; on({ data: { type: "audioPort", port } }); let h = 0;
  for (let a = 0, k = 0; a + size <= x.length; a += size, k++) {
    port.onmessage({ data: { buffer: x.slice(a, a + size).buffer, contextTime: (a + size) / SR } }); for (let i = 0; i < 2; i++) await turn();
    for (; h < H.length && (h + 1) * C <= a + size; h++) on({ data: { type: "pitch-hint", ...H[h] } });
    for (const m of sink) out.push({ ...m, at: (a + size) / SR, ms: 0, clock: 0 }); sink = [];
  }
  for (let i = 0; i < 6; i++) await turn(); for (const m of sink) out.push({ ...m, at: x.length / SR, ms: 0, clock: 0 }); return out;
}
const pick = rows.filter((r) => only.test(r.id)), some = pick.filter((_, i) => i % Math.ceil(pick.length / Number(arg.n ?? 4)) === 0), posts = (o) => o.filter((m) => m.type === "net"), key = ({ at, ...m }) => JSON.stringify(m); let bad = 0, rng = 7; const rnd = () => (rng = (rng * 48271) % 2147483647) / 2147483647;
{ // the future: everything after T is another sound, and so are the hints that it makes; all posts that were out before T must be the same
  let seen = 0, wrong = 0, first = Infinity;
  for (const [j, r] of some.entries()) {
    const x = sound(r).subarray(0, 14 * SR), A = await live(x, await hints(x));
    for (const T of [3.113, 6.02, 9.4071]) for (const kind of ["another voice", "noise", "silence", "a click", "no numbers"]) {
      const cut = Math.round(T * SR), y = x.slice(), z = sound(some[(j + 1) % some.length]); for (let i = cut; i < y.length; i++) y[i] = kind === "another voice" ? (z[i] ?? 0) * 2 : kind === "noise" ? rnd() - 0.5 : kind === "silence" ? 0 : kind === "no numbers" ? NaN : i < cut + 9 ? 1 : y[i];
      const clean = Float32Array.from(y, (v) => (Number.isFinite(v) ? v : 0)), B = await live(y, await hints(clean)), a = posts(A).filter((m) => m.at <= cut / SR), b = posts(B).filter((m) => m.at <= cut / SR); seen += a.length; if (a.length !== b.length) wrong++; a.forEach((m, i) => { if (key(m) !== key(b[i])) wrong++; });
      const d = posts(A).findIndex((m, i) => key(m) !== key(posts(B)[i])); if (d >= 0) first = Math.min(first, posts(A)[d].t - T);
    }
  }
  bad += wrong; console.log(`${wrong ? "FAIL" : "PASS"}  the future: ${wrong} of ${seen} posts that were out before the sound changed are different; the first post that differs describes ${first.toFixed(3)} s after the change`);
}
{ // the page's replay of the files that are scored
  const D = [], { createStanding } = await imp("src/resonance-net/standing.js"), { readoutOf, scaleOf } = await imp("src/resonance-net/readout.js"), s = scaleOf(N.W.head);
  for (const r of some) {
    const x = sound(r), H = await hints(x), S = createStanding(readoutOf(N.W.head)), a = answers(x)[0], g = gate(a, H), P = posts(await live(x, H)), u = a.map(([c, ...y], k) => { S.step((k + 1) * 0.02, y.slice(0, 3), !!g.counts[k], !!g.heard[k]); return { ...S.at() }; });
    for (const m of P) { const k = Math.round(m.t / 0.02) - 1, w = u[k - 3]; if (!w || w.value === null || m.u === null) continue; const e = Math.min(...[-2, -1, 0, 1, 2, 3, 4, 5].map((q) => (u[k - q]?.value == null ? 9 : Math.abs(100 * u[k - q].value - 100 * (s.menMedian + m.u * (s.womenMedian - s.menMedian)))))); if (e < 100) D.push(e); }
  }
  D.sort((a, b) => a - b); console.log(`      ${D.length} posts with a value against the files that are scored, within .1 s: median difference ${D[D.length >> 1].toFixed(3)} %, 95 of 100 under ${D[Math.floor(0.95 * D.length)].toFixed(2)} %, largest ${D.at(-1).toFixed(2)} %`);
}
{ // absurd samples
  const r = some[0], x = sound(r).subarray(0, 14 * SR), H = await hints(x), A = posts(await live(x, H));
  for (const [name, put] of [["1 sample NaN", [NaN]], ["2 s NaN", Array(2 * SR).fill(NaN)], ["1 sample infinite", [Infinity]], ["1 sample 1e30", [1e30]], ["480 samples 1e6", Array(480).fill(1e6)], ["1 sample 30", [30]], ["1 s at full scale, square", Array.from({ length: SR }, (_, i) => (i % 200 < 100 ? 1 : -1))], ["1 s of 1e-42", Array(SR).fill(1e-42)], ["1 s of a constant .9", Array(SR).fill(0.9)]]) {
    const y = x.slice(); y.set(put, 5 * SR); const o = await live(y, H), B = posts(o), st = o.filter((m) => m.type === "status").map((m) => `${m.status} ${m.restarted ?? m.reason ?? ""}`), end = 5 + put.length / SR;
    const cal = 100 * (N.W.head.calibration.women - N.W.head.calibration.men) || 16.8, fresh = (m) => m && m.u !== null && m.sure && m.quietS <= 0.65 && m.missedS < 0.5, after = B.map((m, i) => [m, A[i]]).filter(([m]) => m.t > end + 1), share = (k) => Math.round((100 * after.filter((q) => fresh(q[k])).length) / after.length), D = after.filter(([m, q]) => fresh(m) && fresh(q)).map(([m, q]) => Math.abs(m.u - q.u) * cal).sort((p, q) => p - q);
    const nan = B.some((m) => m.u !== null && !Number.isFinite(m.u)); bad += nan || B.length !== A.length; console.log(`${nan || B.length !== A.length ? "FAIL" : "PASS"}  ${name}: ${B.length} of ${A.length} posts, ${nan ? "values that are no numbers" : "all values are numbers"}; from 1 s after it on a value of now in ${share(0)} % of the posts (undisturbed ${share(1)} %), median difference ${(D[D.length >> 1] ?? NaN).toFixed(1)} %, largest ${(D.at(-1) ?? NaN).toFixed(1)} %; ${st.join(", ") || "no restart"}`);
  }
}
console.log(bad ? "FAIL" : "PASS"); process.exit(bad ? 1 : 0);
