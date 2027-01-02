// bench.mjs — how long the voice maker takes in a browser: headless Chrome with a profile of its own, one WebAssembly thread, through the app's own runner (engine/maker-net.js), a new worker for every row.
//   node bench.mjs --files=<a.onnx>,<b.onnx>,.. --cases=<folder of check.py --keep, or the word chance> [--frames=469] [--pieces=0,96] [--rounds=3] [--runs=4] [--runtime=plain|asyncify] [--quiet=<ms of the loop when the PC is quiet>] [--out=<rows.json>] [--port=4381]
// 469 frames = 5 s. The first case, repeated to that length. pieces: frames at a time, 0 = everything at once. rounds: the whole list again, so that no row has the PC's quiet or busy minute to itself.
// The loop: whole numbers only, before and after the runs; it says how fast this processor is just now. "at quiet speed" = seconds x (the loop's time on a quiet PC / its time now).
import { execFileSync } from "node:child_process"; import { createServer } from "node:http"; import { existsSync, readFileSync, writeFileSync } from "node:fs"; import os from "node:os"; import path from "node:path"; import puppeteer from "puppeteer-core";
import { newProfile, dropProfile } from "../lib/browser-profile.mjs";

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const REPO = path.resolve(import.meta.dirname, "../.."), files = arg("files", "").split(","), dir = arg("cases", ""), F = Number(arg("frames", "469")), pieces = arg("pieces", "0,96").split(",").map(Number), ROUNDS = Number(arg("rounds", "3")), RUNS = Number(arg("runs", "4")), PORT = Number(arg("port", "4381")), OUT = arg("out", ""), runtime = arg("runtime", "plain");
const CHROME = process.env.CHROME_PATH ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", profile = newProfile("voice-maker-bench"); let browser = null, server = null;
function cleanup() { server?.close(); server = null; const p = browser?.process?.()?.pid; if (p) { try { execFileSync("taskkill", ["/pid", String(p), "/T", "/F"], { stdio: "ignore" }); } catch { /* gone */ } } browser = null; dropProfile(profile); }
process.on("exit", cleanup); for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { cleanup(); process.exit(1); }); process.on("uncaughtException", (e) => { console.error(e); cleanup(); process.exit(1); });

const c = dir === "chance" ? null : JSON.parse(readFileSync(path.join(dir, "cases.json"), "utf8"))[0];
const repeated = (what) => { if (!c) return Buffer.from(Float32Array.from({ length: (what === "cond" ? 100 : 1536) * F }, () => Math.random() * 2 - 1).buffer); const b = readFileSync(path.join(dir, `${c.name}.${what}.f32`)), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), rows = x.length / c.F, y = new Float32Array(rows * F); for (let r = 0; r < rows; r++) for (let i = 0; i < F; i++) y[r * F + i] = x[r * c.F + i % c.F]; return Buffer.from(y.buffer); };
const given = { "/cond": repeated("cond"), "/maps": repeated("maps") };
const WORKER = `
const Real = WebAssembly.Memory, held = []; WebAssembly.Memory = new Proxy(Real, { construct(T, a) { const m = new T(...a); held.push(m); return m; } });
const heap = () => held.reduce((s, m) => s + m.buffer.byteLength, 0) / 1e6;
const spin = () => { const t = performance.now(); let x = 1; for (let i = 0; i < 2e8; i++) x = (x * 1103515245 + 12345) | 0; return performance.now() - t + (x & 0); };
const get = async (u) => (await fetch(u)).arrayBuffer();
self.onmessage = async ({ data: q }) => { try {
  const v = q.runtime === "asyncify" ? "ort-wasm-simd-threaded.asyncify" : "ort-wasm-simd-threaded", ort = await import(q.runtime === "asyncify" ? "/ort/ort.webgpu.min.mjs" : "/ort/ort.wasm.min.mjs");
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: location.origin + "/ort/" + v + ".mjs", wasm: location.origin + "/ort/" + v + ".wasm" };
  const { createMakerNet } = await import("/src/voice-preview/engine/maker-net.js"), bytes = new Uint8Array(await get("/file/" + q.file)), cond = new Float32Array(await get("/cond")), maps = new Float32Array(await get("/maps"));
  spin(); const s0 = spin(), t0 = performance.now(), net = await createMakerNet({ bytes, ort }), open = performance.now() - t0, opened = heap(), times = []; let first = 0, y;
  for (let k = 0; k < q.runs; k++) { const t = performance.now(); y = await net.run(cond, maps, q.F, { piece: q.piece || Infinity, onPiece: () => { first ||= performance.now() - t; } }); times.push(performance.now() - t); }
  let sum = 0; for (const u of y) sum += u * u; self.postMessage({ open, times, first, heap: heap(), opened, spin: [s0, spin()], rms: Math.sqrt(sum / y.length) });
} catch (e) { self.postMessage({ error: String(e?.stack ?? e).slice(0, 500) }); } };`;
const type = { ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm" };
server = createServer((q, r) => { // no cross-origin isolation headers: GitHub Pages sends none either
  const u = decodeURIComponent(new URL(q.url, "http://x").pathname), send = (b, t) => { r.writeHead(200, { "content-type": t ?? "application/octet-stream" }); r.end(b); };
  if (u === "/") return send("<!doctype html><title>bench</title>", "text/html"); if (u === "/worker.js") return send(WORKER, "text/javascript"); if (given[u]) return send(given[u]); if (u.startsWith("/file/")) return send(readFileSync(files[Number(u.slice(6))]));
  const f = u.startsWith("/ort/") ? path.join(REPO, "node_modules/onnxruntime-web/dist", path.basename(u)) : u.startsWith("/src/") && !u.includes("..") ? path.join(REPO, u) : ""; if (!f || !existsSync(f)) { r.writeHead(404); return r.end(); } send(readFileSync(f), type[path.extname(f)]);
}).listen(PORT, "127.0.0.1");
browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile, args: ["--mute-audio", "--no-first-run", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"], protocolTimeout: 900000 });
const page = await browser.newPage(), cdp = await page.createCDPSession(); await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true }); await page.goto(`http://127.0.0.1:${PORT}/`);
const total = () => os.cpus().reduce((a, { times: t }) => { const s = t.user + t.nice + t.sys + t.irq; return [a[0] + s, a[1] + s + t.idle]; }, [0, 0]), med = (a) => [...a].sort((p, q) => p - q)[a.length >> 1];
const go = (q) => page.evaluate((q) => new Promise((done) => { const w = new Worker("/worker.js", { type: "module" }); w.onmessage = (e) => { w.terminate(); done(e.data); }; w.onerror = (e) => { w.terminate(); done({ error: e.message }); }; w.postMessage(q); }), q);
const rows = []; console.log(await browser.version(), "|", os.cpus()[0].model, "|", `${F} frames = ${(F * 256 / 24000).toFixed(2)} s of sound`);
for (let k = 0; k < ROUNDS; k++) for (const [i, file] of files.entries()) for (const piece of pieces) {
  const a = total(), r = await go({ file: i, piece, F, runs: RUNS, runtime }), b = total(); if (r.error) throw new Error(`${file}: ${r.error}`);
  rows.push({ file: path.basename(file), piece, round: k, ...r, busy: (b[0] - a[0]) / (b[1] - a[1]) }); if (OUT) writeFileSync(OUT, JSON.stringify(rows, null, 1));
}
const quiet = Number(arg("quiet", "0")) || Math.min(...rows.flatMap((r) => r.spin)); console.log(`the loop: ${Math.min(...rows.flatMap((r) => r.spin)).toFixed(0)} to ${Math.max(...rows.flatMap((r) => r.spin)).toFixed(0)} ms; quiet = ${quiet.toFixed(0)}. Middle of ${ROUNDS} rounds, seconds (in brackets at quiet speed)`);
for (const file of files.map((f) => path.basename(f))) for (const piece of pieces) {
  const R = rows.filter((r) => r.file === file && r.piece === piece), slow = (r) => (r.spin[0] + r.spin[1]) / 2 / quiet, show = (f) => `${med(R.map(f)).toFixed(2)} (${med(R.map((r) => f(r) / slow(r))).toFixed(2)})`;
  console.log(`${file.padEnd(16)} ${(piece ? `${piece} a piece` : "whole").padEnd(12)} open ${show((r) => r.open / 1000)}   first run ${show((r) => r.times[0] / 1000)}   later ${show((r) => med(r.times.slice(1)) / 1000)}   first piece after ${show((r) => r.first / 1000)}   memory ${med(R.map((r) => r.opened)).toFixed(0)}, then ${med(R.map((r) => r.heap)).toFixed(0)} MB   PC ${(100 * med(R.map((r) => r.busy))).toFixed(0)} % busy`);
}
await browser.close().catch(() => {}); cleanup(); process.exit(0);
