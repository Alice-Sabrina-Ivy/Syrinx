// shaper-worker-test.js — Voice Shaper's worker (src/voice-preview/shaper-worker.js), the real one in a thread of its own, with the real engines and the little network of maker-net-test.js:
// one sound for an order and never the grain engine's own, the newest order wins, giving up, no network, one that does not load, one that is damaged, one that is slow to come, less noise, a new sentence.
//
// Run: node tests/voice-preview/shaper-worker-test.js      (less noise: only where scripts/fetch-dfn3-model.mjs has put its files)
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import http from "node:http";
import { Worker } from "node:worker_threads";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { MAKER_MODEL } from "../../src/voice-preview/maker-model.js";
import * as grains from "../../src/voice-preview/engine/grains.js";
import { createPlaceReader } from "../../src/voice-preview/engine/place.js";
import { kernel, resonanceNet } from "../net-kernel/net-test-lib.js";
import { DFN3_MISSING, DFN3_SOURCE, ORT_WASM_PATHS, PARITY_JSON, REPO, makeInput } from "./vp-test-lib.js";

let failed = 0, passed = 0;
const check = (name, ok, detail = "") => { if (ok) passed++; else failed++; console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${detail !== "" ? ` (${detail})` : ""}`); };
const url = (f) => pathToFileURL(path.join(REPO, f)).href, sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const tiny = readFileSync(new URL("fixtures/maker-tiny.onnx", import.meta.url)), sha256 = createHash("sha256").update(tiny).digest("hex"), model = { ...MAKER_MODEL, name: "maker-tiny.onnx", bytes: tiny.length, sha256 };
const MAKER = { source: { kind: "app", base: url("tests/voice-preview/fixtures/") }, model }, GONE = { ...MAKER, model: { ...model, name: "not-there.onnx" } }, DAMAGED = { ...MAKER, model: { ...model, sha256: "0".repeat(64) } };

const fixture = JSON.parse(readFileSync(PARITY_JSON, "utf8")).inputs.find((i) => i.name === "ls_woman_high@16000"), input = makeInput(fixture), rate = input.sr ?? input.rate ?? 16000, x = Float32Array.from(input.pcm ?? input.x), pts = fixture.track.flatMap((hz, i) => (hz > 0 ? [{ t: i * 0.025, hz }] : []));
async function worker({ maker = null, dfn3Source = null, resonance = null } = {}) {
  const w = new Worker(new URL("fixtures/node-worker-shim.mjs", import.meta.url), { workerData: { url: url("src/voice-preview/shaper-worker.js") }, stderr: true }), got = [];
  w.on("message", (m) => got.push({ ...m, at: performance.now() })); w.on("error", (e) => got.push({ type: "died", message: String(e) }));
  const until = async (f, ms = 60000) => { const end = Date.now() + ms; for (;;) { const m = got.find(f); if (m) return m; if (Date.now() > end || got.some((g) => g.type === "died")) return null; await sleep(5); } };
  const send = (m) => w.postMessage(m), take = (pcm = x) => send({ type: "take", id: 7, pcm: pcm.slice(), rate, pts });
  send({ type: "init", maker, dfn3Source, resonance, ortWasmPaths: ORT_WASM_PATHS }); take();
  return { got, send, take, until, of: (id) => got.filter((m) => m.id === id), end: () => w.terminate() };
}
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]), top = (y) => y.reduce((m, v) => Math.max(m, Math.abs(v)), 0), alone = (st, pct, y = x) => grains.reshape(y, rate, grains.pitchMarks(y, rate, pts), st, pct), sounds = (w) => w.got.filter((m) => m.type === "sound");

console.log("the sound of an order");
{
  const w = await worker({ maker: MAKER }), order = (id, st, pct = 0) => w.send({ type: "order", id, st, pct }); order(1, 3, 5); const a = await w.until((m) => m.id === 1 && m.pcm); await sleep(300); check("one, the network's, as long as the sentence", w.of(1).filter((m) => m.pcm).length === 1 && a.pcm.length === x.length && a.rate === rate, `${a.ms.toFixed(0)} ms`); check("... and never the grain engine's own", !same(a.pcm, alone(3, 5)) && !same(a.pcm, x));
  order(2, 4); await w.until((m) => m.id === 2 && m.pcm); order(3, 3, 5); const b = await w.until((m) => m.id === 3 && m.pcm); check("the same order again: the same sound", same(a.pcm, b.pcm));
  for (let i = 0; i < 6; i++) order(10 + i, i + 1); await w.until((m) => m.id === 15 && m.pcm); await sleep(200); check("six orders at once: only the newest one gets a sound", sounds(w).filter((m) => m.id >= 10).map((m) => m.id).join() === "15");
  order(20, 4, 9); await sleep(5); w.send({ type: "rest" }); await sleep(700); check("nothing is wanted any more: it is given up, and nobody is told", w.of(20).length === 0);
  order(21, 4, 9); await sleep(5); w.take(x.map((v) => v / 2)); order(22, 3, 5); const c = await w.until((m) => m.id === 22 && m.pcm); check("a new sentence: nothing more of the old one", w.of(21).length === 0 && Math.abs(top(c.pcm) / top(a.pcm) - 0.5) < 0.1, (top(c.pcm) / top(a.pcm)).toFixed(2)); check("nothing has failed, nothing else was said", w.got.every((m) => ["sound", "home", "busy"].includes(m.type)), [...new Set(w.got.map((m) => m.type))].join()); await w.end();
}

console.log("the sound of an order in parts");
{
  const w = await worker({ maker: MAKER }); w.send({ type: "order", id: 1, st: 3, pct: 5 }); const whole = await w.until((m) => m.id === 1 && m.pcm); check("who does not ask for parts gets none, and the message is what it was", w.of(1).every((m) => m.type !== "part") && Object.keys(whole).sort().join() === "at,id,ms,pcm,rate,type", Object.keys(whole).join());
  w.send({ type: "order", id: 2, st: 3, pct: 5, parts: true }); const end = await w.until((m) => m.id === 2 && m.type === "sound"), l = w.of(2).filter((m) => m.pcm), row = new Float32Array(x.length); let next = 0; for (const m of l) { if (m.from !== next) next = NaN; row.set(m.pcm, m.from); next += m.pcm.length; }
  check("who asks gets them, one behind the other, and the last one is the rest: together they are the same sound", l.length > 2 && l.slice(0, -1).every((m) => m.type === "part" && m.wait >= 0) && end === l.at(-1) && next === x.length && same(row, whole.pcm), l.map((m) => `${m.type} ${m.pcm.length}`).join(", ")); check("... each says how long and how loud all of it will be", l.every((m) => m.n === x.length && m.rate === rate && m.loud === l[0].loud && m.top === l[0].top) && l[0].loud < 0 && l[0].top > 0 && end.ms > 0);
  check("... the first one long before the last", l[0].at < end.at - 0.3 * end.ms, `${(end.at - l[0].at).toFixed(0)} of ${end.ms.toFixed(0)} ms`); w.send({ type: "order", id: 3, st: 5, pct: 5, parts: true }); await w.until((m) => m.id === 3 && m.type === "part"); w.send({ type: "order", id: 4, st: 6, pct: 5, parts: true }); await w.until((m) => m.id === 4 && m.type === "sound"); const n = w.of(3).length; await sleep(300); check("a newer order in the middle: no more parts of the older one, and no sound", w.of(3).every((m) => m.type === "part" || m.type === "busy") && w.of(3).length === n && w.got.findLastIndex((m) => m.id === 3) < w.got.findIndex((m) => m.id === 4)); await w.end();
}

console.log("where the voice lies by itself, for the goal's frame on Resonance");
{
  const dir = mkdtempSync(path.join(tmpdir(), "vs-place-")), file = resonanceNet().file, resonance = { model: { key: "t", mirrorCommit: null, dir: "", name: "made-up.bin", bytes: file.length, sha256: createHash("sha256").update(file).digest("hex") }, assetBase: `${pathToFileURL(dir).href}/` }, quiet = x.map((v) => v / 3); writeFileSync(path.join(dir, "made-up.bin"), file);
  const w = await worker({ maker: MAKER, resonance }), a = await w.until((m) => m.type === "home"), alone = await createPlaceReader(await kernel(), file).read(x, rate, pts); check("it is said by itself, of the sentence that was sent, as the reader alone reads it", a?.id === 7 && a.less === false && a.home.u === alone.u && a.home.step === alone.step && a.home.scale.womenMedian === alone.scale.womenMedian, a?.home?.u.toFixed(3));
  w.send({ type: "take", id: 8, pcm: x.slice(), rate, pts, clean: { pcm: quiet, pts }, less: true }); const b = await w.until((m) => m.type === "home" && m.id === 8); check("the one with less noise is read when that is used", b?.less === true && b.home !== null); w.send({ type: "less", on: false }); const c = await w.until((m) => m.type === "home" && m.id === 8 && !m.less); check("... and the other when it is switched off", c?.home.u === a.home.u);
  w.send({ type: "take", id: 9, pcm: x.slice(), rate, pts }); w.send({ type: "take", id: 10, pcm: x.slice(), rate, pts: [] }); w.send({ type: "take", id: 11, pcm: x.slice(), rate, pts }); w.send({ type: "order", id: 1, st: 3, pct: 5 }); const d = await w.until((m) => m.type === "home" && m.id === 11), s = await w.until((m) => m.id === 1 && m.pcm); check("a new sentence: the ones before are given up; the sliders have their sound all the same", d?.home.u === a.home.u && !w.got.some((m) => m.type === "home" && (m.id === 9 || m.id === 10)) && Boolean(s)); w.send({ type: "take", id: 12, pcm: x.slice(), rate, pts: [] }); check("one without a voice has no place", (await w.until((m) => m.type === "home" && m.id === 12))?.home === null); await w.end();
  const lost = await worker({ maker: MAKER, resonance: { ...resonance, model: { ...resonance.model, name: "not-there.bin" } } }); lost.send({ type: "order", id: 1, st: 3, pct: 0 }); await lost.until((m) => m.id === 1 && m.pcm); const none = await lost.until((m) => m.type === "home"); await sleep(100); check("the network cannot be had: that is said, once, so that nobody waits for it; everything else goes on", none?.home === null && lost.got.filter((m) => m.type === "home").length === 1 && !lost.got.some((m) => m.type === "failed" || m.type === "died") && lost.of(1).some((m) => m.pcm)); await lost.end(); rmSync(dir, { recursive: true });
}

console.log("the network cannot be had: no sound, and it says so");
for (const [name, maker] of [["there is none", null], ["it is not found", GONE], ["it is damaged", DAMAGED]]) {
  const w = await worker({ maker }); w.send({ type: "fetch" }); await sleep(200); check(`${name}: nobody is told before a sound is asked for`, w.got.every((m) => m.type === "home")); w.send({ type: "order", id: 1, st: 3, pct: 0 }); const a = await w.until((m) => m.id === 1 && m.type !== "busy"); check("... then it says so, and why", a?.type === "failed" && a.message.length > 10, a?.message.split("\n")[0]);
  w.send({ type: "order", id: 2, st: 4, pct: 0 }); const b = await w.until((m) => m.id === 2 && m.type !== "busy"); check("... the next order, too", b?.type === "failed" && sounds(w).length === 0); await w.end();
}
{ // a server that answers late
  const held = [], server = http.createServer((q, r) => { held.push(() => { r.writeHead(200, { "content-length": tiny.length }); r.end(tiny); }); }); await new Promise((ok) => server.listen(0, "127.0.0.1", ok)); const w = await worker({ maker: { ...MAKER, source: { kind: "app", base: `http://127.0.0.1:${server.address().port}/` } } });
  w.send({ type: "order", id: 1, st: 8, pct: 0 }); await sleep(3600); const said = w.of(1); check("its file is slow to come: once a second it says that it is still at it, and nothing else", said.length >= 2 && said.length <= 4 && said.every((m) => m.type === "busy") && sounds(w).length === 0, said.map((m) => m.type).join()); check("... it was asked for once", held.length === 1);
  for (const go of held) go(); const a = await w.until((m) => m.id === 1 && m.pcm); check("it comes: the sound follows", Boolean(a) && !same(a.pcm, alone(8, 0))); w.take(); w.send({ type: "order", id: 2, st: 8, pct: 0 }); check("... a new sentence does not ask for it again", Boolean(await w.until((m) => m.id === 2 && m.pcm)) && held.length === 1); await w.end(); server.closeAllConnections(); server.close();
}
{ // the connection was away while the user spoke, and is back
  let there = false; const server = http.createServer((q, r) => { if (there) { r.writeHead(200, { "content-length": tiny.length }); r.end(tiny); } else { r.writeHead(503); r.end(); } }); await new Promise((ok) => server.listen(0, "127.0.0.1", ok)); const w = await worker({ maker: { ...MAKER, source: { kind: "app", base: `http://127.0.0.1:${server.address().port}/` } } });
  await sleep(1500); there = true; w.send({ type: "order", id: 1, st: 3, pct: 0 }); check("the file could not be fetched while somebody spoke: the first order asks for it once more, and has its sound", Boolean(await w.until((m) => m.id === 1 && m.type !== "busy")) && sounds(w).length === 1); await w.end(); server.closeAllConnections(); server.close();
}
{ // the user begins to speak: everything that the first sound needs is made ready
  let asked = 0; const server = http.createServer((q, r) => { asked++; r.writeHead(200, { "content-length": tiny.length }); r.end(tiny); }); await new Promise((ok) => server.listen(0, "127.0.0.1", ok)); const w = await worker({ maker: { ...MAKER, source: { kind: "app", base: `http://127.0.0.1:${server.address().port}/` } } }); w.send({ type: "take", pcm: x.slice(), rate, pts }); await w.until(() => asked > 0); check("a sentence, or that somebody speaks: the network's file is fetched before any order", asked === 1 && sounds(w).length === 0); await w.end(); server.closeAllConnections(); server.close();
}
{ const w = await worker({ maker: MAKER }); w.send({ type: "take", pcm: new Float32Array(rate), rate, pts: [] }); w.send({ type: "order", id: 1, st: 3, pct: 0 }); const m = await w.until((m) => m.id === 1 && m.type !== "busy"); check("a sentence without a voice: there is nothing to make, and it says so", m?.type === "failed" && /no voice/.test(m.message)); w.take(); w.send({ type: "order", id: 2, st: 3, pct: 0 }); check("... the worker goes on", Boolean(await w.until((m) => m.id === 2 && m.pcm))); await w.end(); }

console.log("less noise");
{ const w = await worker({ maker: MAKER, dfn3Source: DFN3_MISSING }); w.send({ type: "less", on: true }); const m = await w.until((m) => m.type === "less"); check("its files cannot be had: it says so", m?.on === false && Boolean(m.failed) && m.dropped === false); w.send({ type: "order", id: 1, st: 2, pct: 0 }); check("... and goes on with the sentence as it was", Boolean(await w.until((m) => m.id === 1 && m.pcm))); await w.end(); }
{ // files that never come: a slow line. What is asked for meanwhile does not wait for them
  const server = http.createServer(() => {}); await new Promise((ok) => server.listen(0, "127.0.0.1", ok)); const w = await worker({ maker: MAKER, dfn3Source: { kind: "app", base: `http://127.0.0.1:${server.address().port}/` } });
  w.send({ type: "less", on: true }); await sleep(200); w.send({ type: "order", id: 1, st: 2, pct: 0 }); check("while its files are on their way the sliders still have their sound", Boolean(await w.until((m) => m.id === 1 && m.pcm, 10000)));
  w.send({ type: "less", on: false }); w.send({ type: "order", id: 2, st: 3, pct: 0 }); check("... and after it was given up", Boolean(await w.until((m) => m.id === 2 && m.pcm, 10000))); w.take(); w.send({ type: "order", id: 3, st: 3, pct: 0 }); check("... and with a new sentence", Boolean(await w.until((m) => m.id === 3 && m.pcm, 10000))); await w.end(); server.closeAllConnections(); server.close();
}
{ const quiet = x.map((v) => v / 3), w = await worker({ maker: MAKER }); w.send({ type: "take", pcm: x.slice(), rate, pts, clean: { pcm: quiet, pts }, less: true }); w.send({ type: "order", id: 1, st: 2, pct: 0 }); const a = await w.until((m) => m.id === 1 && m.pcm); w.send({ type: "less", on: false }); w.send({ type: "order", id: 2, st: 2, pct: 0 }); const b = await w.until((m) => m.id === 2 && m.pcm); check("a sentence whose noise was taken out before: that one is used, until it is switched off", Math.abs(top(a.pcm) / top(b.pcm) - 1 / 3) < 0.05, (top(a.pcm) / top(b.pcm)).toFixed(2));
  w.send({ type: "order", id: 3, st: 4, pct: 9, parts: true }); await w.until((m) => m.id === 3 && m.type === "part"); w.send({ type: "less", on: true }); await w.until((m) => m.type === "less" && m.on); await sleep(1200); check("... switched in the middle of an order: that is given up", !w.of(3).some((m) => m.type === "sound"));
  w.send({ type: "order", id: 4, st: 4, pct: 9, parts: true }); await w.until((m) => m.id === 4 && m.type === "part"); w.take(); await sleep(1200); check("a new sentence in the middle of an order, and nothing asked of it yet: that is given up, too", !w.of(4).some((m) => m.type === "sound")); await w.end(); }
{ // its files come late, and are not what they should be, while an order is worked out
  const held = [], server = http.createServer((q, r) => { held.push(() => { r.writeHead(503); r.end(); }); }); await new Promise((ok) => server.listen(0, "127.0.0.1", ok)); const w = await worker({ maker: MAKER, dfn3Source: { kind: "app", base: `http://127.0.0.1:${server.address().port}/` } });
  w.send({ type: "less", on: true }); await w.until(() => held.length > 0); w.send({ type: "order", id: 1, st: 3, pct: 5, parts: true }); await w.until((m) => m.id === 1 && m.type === "part"); for (const go of held) go(); const m = await w.until((m) => m.type === "less"), s = await w.until((m) => m.id === 1 && m.type === "sound"), row = new Float32Array(x.length); for (const p of w.of(1).filter((p) => p.pcm)) row.set(p.pcm, p.from);
  check("its files cannot be had, in the middle of an order: it says so, and that the order goes on", Boolean(m?.failed) && m.dropped === false && Boolean(s) && w.of(1).filter((p) => p.pcm).at(-1) === s && s.from + s.pcm.length === x.length && row.some((v) => v !== 0)); await w.end(); server.closeAllConnections(); server.close(); }
if (!DFN3_SOURCE) console.log("  skip (node scripts/fetch-dfn3-model.mjs)");
else {
  let seed = 1; const noisy = x.map((v) => v + 0.02 * ((seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1)), level = (y) => { let least = Infinity; for (let i = 0; i + 1600 <= y.length; i += 1600) { let p = 0; for (let k = i; k < i + 1600; k++) p += y[k] * y[k]; least = Math.min(least, p); } return 10 * Math.log10(least / 1600 + 1e-12); };
  const med = (p) => p.map((v) => v.hz).sort((a, b) => a - b)[p.length >> 1], w = await worker({ maker: MAKER, dfn3Source: DFN3_SOURCE }); w.take(noisy); w.send({ type: "less", on: true }); const m = await w.until((m) => m.type === "less"); check("the sentence with less noise", m?.on && m.pcm.length === x.length && level(m.pcm) < level(noisy) - 10, `quietest tenth of a second ${level(noisy).toFixed(0)} -> ${level(m.pcm).toFixed(0)} dB`);
  check("its pitch line is read from it", m.pts.length > 40 && Math.abs(med(m.pts) / med(pts) - 1) < 0.03, `${med(pts).toFixed(0)} -> ${med(m.pts).toFixed(0)} Hz`); w.send({ type: "order", id: 1, st: 2, pct: 0 });
  const s = await w.until((m) => m.id === 1 && m.pcm && level(m.pcm) < level(noisy) - 10); check("an order after that is made of it", Boolean(s)); w.send({ type: "less", on: false }); const off = await w.until((m) => m.type === "less" && !m.on); check("off again: the sentence as it was said", off && same(off.pcm, noisy)); await w.end();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
