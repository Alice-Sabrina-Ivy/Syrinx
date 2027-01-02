// count.mjs — every order of the drawn people (sets.py) through two engines: one from before, and another: --engine, a tree with cut.patch in it (the cut missed a limit and is not in the app), or else this tree's. In parts, as the page asks for them, and the other once more in one go. makeVoice() in Node is
// what the page's worker runs (--page of this script asks the built page for the same orders and compares sample for sample).
//
//   node scripts/voice-preview/low-swings/count.mjs takes --in=<folder of sets.py>                                         what the page would take of every recording: takes/<id>.f32, .json
//   node scripts/voice-preview/low-swings/count.mjs made --in=<folder> --before=<a tree with src/> [--engine=<another tree>] [--out=made] [--part=0/1] [--seconds=300]    -> <out>/<id>.<place>.{old,new}.f32, .json
//   node scripts/voice-preview/low-swings/count.mjs page --in=<folder> --dist=<a build with the voice maker> --orders=<id.place,..> --port=<n>
//
// Needs the voice maker's file (local-maker.mjs), node scripts/fetch-net-weights.mjs and node scripts/fetch-firered-model.mjs. The network works once for both engines: what it is asked is compared bit for bit.
// Places: p3, the third press on the big slider's button (low and high voices only); end, its last one; ponly, the small Pitch slider alone at its end.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

os.setPriority(os.constants.priority.PRIORITY_LOW);
registerHooks({ resolve: (s, c, next) => (s === "dexie" ? { url: "data:text/javascript,export default class{}", shortCircuit: true, format: "module" } : next(s, c)) });
const REPO = path.resolve(import.meta.dirname, "../../.."), R = 48000, arg = (k, d = "") => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("="), IN = path.resolve(arg("in")), t0 = performance.now();
const from = (tree, f) => import(pathToFileURL(path.join(path.resolve(tree), f)).href), own = (f) => from(REPO, f), file = (f) => readFileSync(path.join(REPO, f)), json = (f) => JSON.parse(readFileSync(f, "utf8"));
const read = (f) => { const b = readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, save = (f, x) => writeFileSync(f, Buffer.from(x.buffer, x.byteOffset, x.byteLength));
const late = () => performance.now() - t0 > 1000 * Number(arg("seconds", 1e6)), same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]), top = (y) => y.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
async function runtime() {
  const dist = (f) => pathToFileURL(path.join(REPO, "node_modules/onnxruntime-web/dist", f)).href, ort = await import(dist("ort.wasm.min.mjs"));
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: dist("ort-wasm-simd-threaded.mjs"), wasm: dist("ort-wasm-simd-threaded.wasm") }; return ort;
}

async function takes() {
  const FV = await own("src/dsp/firered-vad.js"), { createVoiceOpening } = await own("src/audio/voiceOpening.js"), { createStreamingResampler } = await own("src/ml/audio-utils.js"), { createPitchNet, readPitchNet } = await own("src/pitch-net/pitch-net.js");
  const ort = await runtime(), { LOCAL_MODEL_DIR } = await own("scripts/firered/local-model.mjs"), dir = arg("firered", LOCAL_MODEL_DIR), cmvn = FV.parseKaldiCmvn(readFileSync(path.join(dir, "cmvn.ark"))), session = await ort.InferenceSession.create(readFileSync(path.join(dir, "fireredvad_stream_vad_with_cache.onnx")), { executionProviders: ["wasm"] });
  const net = createPitchNet(await WebAssembly.compile(file("src/net-kernel/pitch.wasm")), readPitchNet(file("public/pitch-net/pitch-c5.bin")), R), C = R / 40, LEAD = 40, out = path.join(IN, "takes"); mkdirSync(out, { recursive: true }); let none = 0, n = 0;
  for (const { id } of json(path.join(IN, "in/list.json"))) {
    const x0 = read(path.join(IN, `in/${id}.f32`)), x = new Float32Array(x0.length + (LEAD + 24) * C), d = FV.createVoiceDetector(), down = createStreamingResampler(R, 16000), opening = createVoiceOpening({ threshold: FV.FIRERED_GATE.threshold }), pts = [];
    x.set(x0, LEAD * C); net.reset(); d.setModel({ runner: FV.createFireRedRunner(ort, session), cmvn });
    let began = null, last = null;
    for (let k = 0; (k + 1) * C <= x.length; k++) {
      const c = x.slice(k * C, (k + 1) * C), t = (k + 1) / 40; d.pushAudio(down(c.slice()));
      const a = await d.hop(t), open = opening.push(a), mine = net.push(c, t).flatMap((q) => q.line).filter((v) => v.hz > 0 && open !== false).map((v) => ({ t: v.t, hz: v.hz }));
      pts.push(...mine); if (mine.length || (a && a.p >= FV.FIRERED_GATE.threshold)) { began ??= t; last = t; }
    }
    if (began === null || pts.length < 40) { writeFileSync(path.join(out, `${id}.json`), JSON.stringify({ novoice: true })); none++; continue; }
    const a = Math.max(LEAD * C, Math.floor((Math.min(began, pts[0].t) - 0.5) * 40) * C), b = Math.min(LEAD * C + x0.length, Math.ceil((Math.max(last, pts.at(-1).t) + 0.5) * 40) * C); // .5 s to either side, as listen.js
    save(path.join(out, `${id}.f32`), x.slice(a, b)); writeFileSync(path.join(out, `${id}.json`), JSON.stringify({ n: b - a, pts: pts.map((p) => ({ t: p.t - a / R, hz: p.hz })).filter((p) => p.t >= 0 && p.t <= (b - a) / R) })); n++;
  }
  console.log("takes", n, "without a voice, or under a second of it:", none, "all done");
}

/** createMakerNet(), which keeps its last answer: asked the same by the second engine, it gives it again, piece by piece. */
async function keptNet() {
  const { createMakerNet } = await own("src/voice-preview/engine/maker-net.js"), net = await createMakerNet({ bytes: new Uint8Array(file("public/models/voice-maker/voice-maker.onnx")), ort: await runtime() });
  let last = null;
  return { tell: net.tell, fall: net.fall, close: net.close, again: 0, async run(cond, maps, F, o = {}) {
    if (last && last.F === F && same(last.cond, cond) && same(last.maps, maps) && JSON.stringify(last.wanted) === JSON.stringify(o.wanted)) { this.again++; for (const [done, all, i] of last.pieces) o.onPiece?.(done, all, last.out, i); return last.out; }
    const pieces = [], out = await net.run(cond, maps, F, { ...o, onPiece: (done, all, q, i) => { pieces.push([done, all, i]); o.onPiece?.(done, all, q, i); } });
    last = { cond: cond.slice(), maps: maps.slice(), F, wanted: o.wanted, out, pieces }; return out;
  } };
}

async function made() {
  const A = await from(arg("before"), "src/voice-preview/engine/maker.js"), B = await from(arg("engine", REPO), "src/voice-preview/engine/maker.js"), G = await own("src/voice-preview/engine/grains.js"), M = await own("src/voice-preview/master.js"), { pctOf, rangeOf, stOf } = await own("src/voice-preview/sliders.js"), { createPlaceReader } = await own("src/voice-preview/engine/place.js");
  const places = createPlaceReader(await WebAssembly.compile(file("src/net-kernel/net.wasm")), new Uint8Array(file("public/resonance-net/resonance-p1-a.bin"))), net = await keptNet(), out = path.join(IN, arg("out", "made")), [part, parts] = arg("part", "0/1").split("/").map(Number); mkdirSync(out, { recursive: true }); let did = 0;
  for (const s of json(path.join(IN, "in/list.json")).filter((_, i) => i % parts === part)) {
    const T = json(path.join(IN, `takes/${s.id}.json`)), done = path.join(out, `${s.id}.done`); if (T.novoice || existsSync(done)) continue;
    if (late()) { console.log("more to do", did); return net.close(); }
    const x = read(path.join(IN, `takes/${s.id}.f32`)), copy = x.slice(), { pts } = T, { marks } = A.readVoice({ x, rate: R, track: pts, network: false }); if (!marks.length) { writeFileSync(done, "no pulses"); continue; }
    const r = rangeOf(pts), v0 = { ...r, home: await places.read(x, R, pts), to: r.hz, k: 0, ...M.START }, up = s.group === "L" || s.group === "NL" ? 1 : -1, way = [];
    for (let v = v0; way.length < 30;) { const d = M.pressed(v, up); if (!("m" in d)) break; v = { ...v, ...d }; way.push(v); }
    for (const [p, v] of [...(s.group.length === 1 && s.group !== "D" ? [["p3", way[2] ?? way.at(-1)]] : []), ["end", way.at(-1)], ["ponly", { ...v0, to: up > 0 ? r.highest : r.lowest }]]) {
      const st = v && stOf(v), pct = v && pctOf(v.k); if (!v || (st === 0 && pct === 0)) continue;
      const order = async (E, y, parted) => { // the sound put together from its parts, beside the one that comes back
        const heard = new Float32Array(y.length), pieces = []; let at = 0;
        const onPart = parted ? (c) => { heard.set(c.pcm, c.from); at = c.from + c.pcm.length; pieces.push(at); } : null, t = performance.now(), q = await E.makeVoice({ x: y, rate: R, track: pts, st, pct, net, onPart }); if (parted) heard.set(q.pcm.subarray(at), at);
        return { ...q, heard, pieces, took: performance.now() - t };
      };
      const a = await order(A, x, true), before = net.again, b = await order(B, copy, true), asked = net.again - before, whole = await order(B, copy, false), inside = new Uint8Array(x.length);
      for (const L of marks) inside.fill(1, Math.ceil(L[0]), Math.floor(L.at(-1)) + 1);
      let outside = 0, other = 0, apart = 0; for (let i = 0; i < x.length; i++) { if (!inside[i]) { outside++; if (a.pcm[i] !== b.pcm[i]) other++; } apart = Math.max(apart, Math.abs(b.pcm[i] - whole.pcm[i])); }
      save(path.join(out, `${s.id}.${p}.old.f32`), a.pcm); save(path.join(out, `${s.id}.${p}.new.f32`), b.pcm);
      writeFileSync(path.join(out, `${s.id}.${p}.json`), JSON.stringify({ id: s.id, p, group: s.group, set: s.set, who: s.who, hz: r.hz, lowest: r.lowest, to: v.to, k: v.k, st, pct, n: x.length, sameNetwork: asked === 1, sameWay: a.way === b.way, wholeWay: whole.way === b.way, way: b.way, gains: b.gains, sameGains: same(a.gains, b.gains),
        loud: b.loud, top: b.top, tops: [top(a.pcm), top(b.pcm)], outside, outsideOther: other, partsOld: same(a.heard, a.pcm), partsNew: same(b.heard, b.pcm), samePieces: same(a.pieces, b.pieces), whole: apart, wholeTop: top(whole.pcm), ms: [a.ms, b.ms], took: [a.took, b.took], marks, moved: G.newMarks(marks, st) })); did++;
    }
    writeFileSync(done, "");
  }
  console.log("all done", did); await net.close();
}

/** The built page's own worker, in headless Chrome, against the sounds of `made`. Nothing is played, nothing leaves the computer. */
async function page() {
  const { default: puppeteer } = await import("puppeteer-core"), { newProfile, dropProfile } = await own("scripts/lib/browser-profile.mjs"), dist = path.resolve(arg("dist")), out = path.join(IN, arg("out", "made")), port = Number(arg("port", 4810)), TYPE = { ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".json": "application/json" };
  const profile = newProfile("low-swings"); let browser = null;
  const clean = () => { const p = browser?.process?.()?.pid; if (p) try { execFileSync("taskkill", ["/pid", String(p), "/T", "/F"], { stdio: "ignore" }); } catch { /* gone already */ } browser = null; dropProfile(profile); };
  process.on("exit", clean); for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(1)); process.on("uncaughtException", (e) => { console.error(e); process.exit(1); });
  const server = createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, "http://x").pathname); if (u === "/Syrinx/blank") { r.writeHead(200, { "content-type": "text/html" }); return r.end("<!doctype html><title>x</title>"); }
    const f = u.startsWith("/Syrinx/") ? path.join(dist, u.slice(8)) : path.join(u.startsWith("/takes/") ? path.join(IN, "takes") : out, path.basename(u)); if (u.includes("..") || !existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPE[path.extname(f)] ?? "application/octet-stream" }); r.end(readFileSync(f));
  }).listen(port, "127.0.0.1");
  browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: true, userDataDir: profile, args: ["--mute-audio", "--no-first-run", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"], protocolTimeout: 600000 });
  const tab = await browser.newPage(); await tab.goto(`http://127.0.0.1:${port}/Syrinx/blank`); const start = readdirSync(path.join(dist, "assets")).find((f) => f.startsWith("shaper-worker-start")); let bad = 0;
  for (const k of arg("orders").split(",")) {
    const s = json(path.join(out, `${k}.json`)), got = await tab.evaluate(async ({ k, id, pts, st, pct, start }) => {
      const get = async (u) => new Float32Array(await (await fetch(u)).arrayBuffer()), w = new Worker(`/Syrinx/assets/${start}`, { type: "module" }), came = []; w.onmessage = (e) => came.push(e.data); w.onerror = (e) => came.push({ type: "failed", message: e.message });
      w.postMessage({ type: "take", id: 1, pcm: await get(`/takes/${id}.f32`), rate: 48000, pts }); w.postMessage({ type: "order", id: 1, st, pct, parts: true });
      let z = null; for (let i = 0; i < 24000 && !z; i++) { z = came.find((m) => m.type === "sound" || m.type === "failed"); await new Promise((g) => setTimeout(g, 5)); }
      if (!z || z.type === "failed") return { why: z?.message ?? "nothing came" };
      const y = new Float32Array(z.n), [a, b] = await Promise.all(["new", "old"].map((n) => get(`/made/${k}.${n}.f32`))); let parts = 0; for (const m of came) if (m.pcm && m.type !== "home") { y.set(m.pcm, m.from); parts++; }
      w.terminate(); const off = (t) => y.reduce((d, v, i) => Math.max(d, Math.abs(v - t[i])), y.length === t.length ? 0 : Infinity); return { parts, now: off(a), before: off(b) };
    }, { k, id: s.id, pts: json(path.join(IN, `takes/${s.id}.json`)).pts, st: s.st, pct: s.pct, start });
    console.log(k, JSON.stringify(got)); if (!(got.now < 1e-6)) bad++;
  }
  await browser.close().catch(() => {}); server.close(); process.exitCode = bad ? 1 : 0;
}

await { takes, made, page }[process.argv[2]]();
process.exit(process.exitCode ?? 0);
