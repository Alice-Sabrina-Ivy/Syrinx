// page-check.mjs — the pitch network in the BUILT app (measurements/pitch-network-live-2026-12-22.md).
//
//   npm run build && node scripts/pitch-net/page-check.mjs --wav=<48 kHz mono 16-bit speech> [--mode=same,faults,switch,rounds] [--firefox=<exe>] [--sr=44100]
//        [--dist=dist] [--seconds=40] [--port=4641] [--minutes=10 (mode long)] [--query=capture=audiocontext] [--out=<json>]
//
//   same    the line in the page against the network and its rule (netReader.js) run here over the same chunks, value by value, and where the values are drawn
//   faults  no file, a damaged one, no answer, no SIMD, a network that keeps failing: the earlier detector draws, Settings says so
//   switch  the pitch reader changed in Settings every 5 s
//   rounds  Mic off / Start ten times
//   long    --minutes: memory, lag and the length of the lists
//   late    how long after its sound a pitch, a change of pitch and a first pitch are on the graph (Chrome; --reader=ac, --dist of an older build)
// Needs public/pitch-net/ (scripts/fetch-net-weights.mjs). "faults" spoils the file on the app's own server: it needs a build whose mirrorCommit is null
// (from the mirror: scripts/net-weights-smoke.mjs). The Firefox must not be the user's own.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { arg, chunksOf, cleanup, click, launch, listening, open, readWav, serve, settings, sleep, start } from "./page-lib.mjs";
import { PITCH_NET } from "../../src/pitch-net/model.js";
import { createNetReader } from "../../src/pitch-net/netReader.js";
import { readPitchNet } from "../../src/pitch-net/pitch-net.js";

const WAV = arg("wav", ""), QUERY = arg("query", ""), DIST = arg("dist", "dist"), FIREFOX = arg("firefox", ""), SR = Number(arg("sr", "0")), PORT = Number(arg("port", "4641")), SECONDS = Number(arg("seconds", "40")), PIDS = arg("pids", "");
const repo = path.resolve(import.meta.dirname, "../.."), WEIGHTS = path.join(repo, "public", PITCH_NET.dir, PITCH_NET.name);
if (!existsSync(WAV) || !existsSync(WEIGHTS)) { console.error("--wav or the weight file is missing"); process.exit(2); }
const wav = readWav(WAV), who = `${FIREFOX ? "Firefox" : "Chrome"}${SR ? ` ${SR}` : ""}`, results = {};
let failed = 0;
const check = (name, ok, detail = "") => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}  [${who}] ${name}${detail === "" ? "" : `  (${typeof detail === "string" ? detail : JSON.stringify(detail)})`}`); };
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
const feed = FIREFOX ? { feedRate: wav.rate, ...(SR ? { rate: SR } : {}) } : {};
const page_ = async (o = {}, query = "", server = {}, sound = WAV) => {
  const srv = await serve(PORT, path.resolve(DIST), { feed: wav.x, ...server }), b = await launch({ wav: sound, firefox: FIREFOX, pidLog: PIDS });
  const params = [query, QUERY, SR ? `sr=${SR}` : ""].filter(Boolean).join("&"), page = await open(b, PORT, { ...feed, ...o }, params ? `?${params}` : "");
  return { b, page, srv, close: async () => { await b.close?.().catch(() => {}); cleanup(); srv.close(); } };
};
const ready = (page, ms = 60000) => page.waitForFunction(() => window.__T.status.some((s) => s[0] === "net-status" && s[1] === "ready"), { timeout: ms });
const drawnBy = (page, d) => page.waitForFunction((x) => window.__T.pitch.at(-1)?.detector === x, { timeout: 30000 }, d);
const calm = async (page, close = "") => check(`no uncaught error${close}`, (await page.evaluate(() => window.__T.errors.length)) === 0 && !page.log.some((l) => /^pageerror/.test(l)), await page.evaluate(() => window.__T.errors.slice(0, 3)));

const modes = {
  async same() {
    const { page, close } = await page_({ tap: true }, "diag=1");
    await start(page); await ready(page); await drawnBy(page, "net"); await sleep(1000 * SECONDS);
    const chunks = await chunksOf(page), { rate, posts, points } = await page.evaluate(() => { const T = window.__T; return { rate: T.rate, posts: T.pitch.map(({ detector, line, waiting, contextTime, triggerTime, netMs, pitch, vad }) => ({ detector, line, waiting: !!waiting, contextTime, triggerTime, net: typeof netMs === "number", pitch, vad: vad?.voice ?? null })), points: T.points }; });
    await calm(page); await close();
    const at = new Map(chunks.map((c, i) => [c.t, i])), first = posts.findIndex((p) => p.net), from = at.get(posts[first].triggerTime);
    // the page's reader by itself over the same chunks, from the one on with which the page's began (its first message can come some chunks later)
    const module = await WebAssembly.compile(readFileSync(path.join(repo, "src/net-kernel/pitch.wasm"))), weights = readPitchNet(new Uint8Array(readFileSync(WEIGHTS))), line = posts.filter((p) => p.detector === "net" && at.has(p.triggerTime));
    const equal = (a, b) => a?.length === b.length && a.every((v, i) => v.hz === b[i].hz && v.t === b[i].t && v.conf === b[i].conf), alone = async (begin, end) => { const net = createNetReader({ rate, load: async () => ({ module, net: weights }) }), own = new Map(); net.want(true); await sleep(0); for (let i = begin; i < end; i++) own.set(chunks[i].t, net.hear(chunks[i].x, chunks[i].t) ?? []); return own; };
    let begin = from; for (let d = 0; d < 12; d++) { const own = await alone(Math.max(0, from - d), at.get(line[20].triggerTime) + 1); if (line.slice(0, 20).every((p) => equal(own.get(p.triggerTime), p.line))) { begin = from - d; break; } }
    const own = await alone(begin, chunks.length);
    let same = 0, other = 0, values = 0, worst = 0; const drawn = [];
    for (const p of line) {
      const mine = own.get(p.triggerTime) ?? []; values += p.line.length;
      if (equal(mine, p.line)) same += mine.length; else other += Math.max(mine.length, p.line.length);
    }
    for (const p of posts) if (p.detector === "net") for (const v of p.line) if (v.hz !== null) drawn.push(v);
    check(`the page's line = its reader over the same ${rate} Hz sound, value by value`, line.length > 30 * SECONDS && other === 0 && same === values, { rate, messages: line.length, "that wait": line.filter((p) => p.waiting).length, values, same, other, "without a message": chunks.slice(from).filter((c, i) => i < chunks.length - from - 2 && !posts.some((p) => p.triggerTime === c.t)).length });
    // the graph: every voiced value, unchanged, where its sound was
    const t0 = drawn[0].t, voiced = points.filter((p) => p[1] !== null), k0 = voiced.findIndex((p) => p[1] === drawn[0].hz), graph = voiced.slice(k0); let j = 0, hits = 0; const shifts = [];
    for (const p of graph) { let k = j; while (k < drawn.length && drawn[k].hz !== p[1]) k++; if (k < drawn.length) { hits++; shifts.push(p[0] - 1000 * drawn[k].t); j = k + 1; } }
    const mid = q(shifts, 0.5); for (const s of shifts) worst = Math.max(worst, Math.abs(s - mid));
    const shown = drawn.filter((v) => 1000 * v.t + mid <= points.at(-1)[0]).length;
    check("the graph draws every one of its pitches, unchanged", hits === graph.length && shown - hits <= 2, { "in the graph": graph.length, "of the line": shown, seconds: +(drawn.at(-1).t - t0).toFixed(1) });
    check("...at its moment, within one step", worst <= 25, `furthest off ${worst.toFixed(1)} ms`);
    check("the earlier detector's values came with every message", posts.every((p) => p.contextTime !== undefined && p.pitch !== undefined));
    results.same = { rate, values, same, other, worst, hits };
  },

  async faults() {
    const bad = (u) => u.endsWith(PITCH_NET.name), worker = (u) => /pitch-worker[^/]*\.js$/.test(u), before = (code) => (u, body) => (worker(u) ? { body: Buffer.concat([Buffer.from(code), body]) } : null);
    const cases = [
      ["no file", { answer: (u) => (bad(u) ? { status: 404 } : null) }, "reload", 30],
      ["a damaged file", { answer: (u, body) => { if (!bad(u)) return null; const b = Buffer.from(body); b[b.length >> 1] ^= 1; return { body: b }; } }, "load", 30],
      ["no answer", { answer: (u) => (bad(u) ? { never: true } : null) }, "load", 90],
      ["no SIMD", { answer: before("WebAssembly.validate = () => false;\n") }, "browser", 30],
      ["it keeps failing", { answer: before("{ const I = WebAssembly.Instance; WebAssembly.Instance = function (m, i) { const x = new I(m, i); if (!x.exports.decode) return x; let n = 0; const e = { ...x.exports }; e.step = () => { if (++n > 30) throw new WebAssembly.RuntimeError('unreachable'); x.exports.step(); }; return { exports: e }; }; }\n") }, "run", 60],
    ];
    const only = arg("case", "");
    for (const [name, server, reason, limit] of cases.filter((c) => !only || c[0].includes(only))) {
      const { page, close } = await page_({}, "", server);
      await start(page);
      const got = await page.waitForFunction(() => window.__T.status.find((s) => s[0] === "net-status" && s[1] === "error"), { timeout: 1000 * limit }).then((h) => h.jsonValue(), () => null);
      await sleep(6000);
      const r = await page.evaluate(() => { const T = window.__T, last = T.pitch.slice(-150); return { last: last.length, ac: last.every((p) => p.detector === "ac"), voiced: T.points.filter((p) => p[1] !== null && p[2] === 0).length, late: T.points.length ? performance.timeOrigin + performance.now() - T.points.at(-1)[3] : null }; });
      await settings(page); const words = await page.evaluate(() => ({ said: document.querySelector("[data-pitch-reader-text]")?.textContent, readers: document.querySelector("[data-version-readers]")?.textContent }));
      check(`${name}: the reason is ${reason}`, got?.[2] === reason, got ? got.slice(2, 4) : "nothing said"); check(`${name}: the earlier detector draws and goes on`, r.ac && r.last > 100 && r.voiced > 20 && r.late < 500, r);
      check(`${name}: Settings says so`, /^The earlier detector draws the line/.test(words.said ?? "") && /earlier detector/.test(words.readers ?? ""), words); await calm(page, `: ${name}`); await close();
    }
  },

  async switch() {
    const { page, close } = await page_({}, ""); await start(page); await ready(page); await drawnBy(page, "net"); await settings(page);
    const took = []; let who_ = "net";
    for (let i = 0; i < Number(arg("times", "12")); i++) {
      who_ = who_ === "net" ? "ac" : "net"; const t0 = await page.evaluate((d) => { document.querySelector(`[data-pitch-reader-choice="${d}"]`)?.click(); return performance.timeOrigin + performance.now(); }, who_); await sleep(5000);
      took.push([who_, await page.evaluate((d, t) => { const p = window.__T.pitch.find((m) => m.at > t && m.detector === d); return p ? p.at - t : null; }, who_, t0), await page.evaluate((d) => window.__T.pitch.slice(-20).every((m) => m.detector === d), who_)]);
    }
    const r = await page.evaluate(() => { const T = window.__T, P = T.points; let back = 0, back2 = 0; for (let i = 1; i < P.length; i++) { if (P[i][0] < P[i - 1][0]) back++; if (P[i][0] - P[i - 1][0] > 400) back2++; } const m = T.pitch, gaps = []; for (let i = 1; i < m.length; i++) if (m[i].at - m[i - 1].at > 400) gaps.push(Math.round(m[i].at - m[i - 1].at)); return { points: P.length, back, holes: back2, gaps, alive: [...T.alive.values()].sort().join() }; });
    check("each change of the reader took hold", took.every((x) => x[1] !== null && x[1] < 2500 && x[2]), took.map((x) => `${x[0]} ${Math.round(x[1])} ms`).join(", "));
    check("the line never runs back and has no hole", r.back === 0 && r.holes === 0, r); check("one worker of each kind", new Set(r.alive.split(",")).size === r.alive.split(",").length, r.alive);
    await calm(page); await close(); results.switch = { took, r };
  },

  async rounds() {
    const { page, close } = await page_({}, ""); await start(page); const n = Number(arg("times", "10")), took = [];
    for (let i = 0; i <= n; i++) {
      const s = await page.evaluate(() => ({ t: performance.timeOrigin + performance.now(), pitch: window.__T.pitch.length, points: window.__T.points.length }));
      const ok = await page.waitForFunction((k) => window.__T.pitch.slice(k).some((m) => m.detector === "net" && m.line.some((v) => v.hz !== null)), { timeout: 30000 }, s.pitch).then(() => true, () => false); took.push(ok ? Math.round(await page.evaluate((x) => window.__T.pitch.slice(x.pitch).find((m) => m.detector === "net" && m.line.some((v) => v.hz !== null)).at - x.t, s)) : null);
      await sleep(1500); const alive = await page.evaluate(() => [...window.__T.alive.values()].sort().join());
      if (!ok || new Set(alive.split(",")).size !== alive.split(",").length) { check(`round ${i}`, false, alive); break; }
      if (i === n) break;
      await click(page, "[data-dock-mic-off]"); await sleep(i % 2 ? 200 : 1200); const left = await page.evaluate(() => window.__T.alive.size); if (left > 1) check(`round ${i}: Mic off ends the workers`, false, left);
      await click(page, "button", "Start Listening"); await listening(page);
    }
    check(`Mic off / Start ${n} times: the network draws again every time`, took.length === n + 1 && took.every((x) => x !== null), took.map((x) => `${x} ms`).join(", ")); await calm(page); await close(); results.rounds = took;
  },

  async long() {
    const { b, page, close } = await page_({}, ""); await start(page); await ready(page); const rows = [], t0 = Date.now(), minutes = Number(arg("minutes", "10")), browser = await b.target().createCDPSession();
    for (let i = 0; Date.now() - t0 < 60000 * minutes; i++) {
      await sleep(Math.max(0, 30000 * (i + 1) - (Date.now() - t0))); await page.cdp.send("HeapProfiler.collectGarbage");
      const { usedSize } = await page.cdp.send("Runtime.getHeapUsage"), { processInfo } = await browser.send("SystemInfo.getProcessInfo"), pids = processInfo.filter((p) => p.type === "renderer").map((p) => p.id);
      const mb = String(spawnSync("powershell.exe", ["-NoProfile", "-Command", `(Get-Process -Id ${pids.join(",")}).PrivateMemorySize64`]).stdout).split(/\s+/).filter(Boolean).map((x) => Number(x) / 1048576);
      rows.push(await page.evaluate((h, m) => { const T = window.__T, last = T.pitch.slice(-400), off = Math.min(...T.pitch.slice(0, 400).map((p) => p.at - 1000 * p.triggerTime)); const late = last.map((p) => p.at - 1000 * p.triggerTime - off).sort((a, z) => a - z); const r = { s: Math.round(performance.now() / 1000), heapMB: +(h / 1048576).toFixed(1), rendererMB: Math.round(m), lateMedian: Math.round(late[late.length >> 1]), latePeak: Math.round(late.at(-1)), net: last.filter((p) => p.detector === "net").length / last.length, trace: T.trace().current.length }; T.pitch.splice(400, Math.max(0, T.pitch.length - 900)); T.points.length = 0; return r; }, usedSize, Math.max(...mb))); console.log(JSON.stringify(rows.at(-1)));
    }
    const a = rows.slice(2, 5), z = rows.slice(-3), mean = (x, k) => x.reduce((n, r) => n + r[k], 0) / x.length;
    check(`${minutes} minutes: memory does not grow`, mean(z, "rendererMB") - mean(a, "rendererMB") < 15 && mean(z, "heapMB") - mean(a, "heapMB") < 3, { renderer: [mean(a, "rendererMB"), mean(z, "rendererMB")].map(Math.round), heap: [mean(a, "heapMB"), mean(z, "heapMB")].map((v) => +v.toFixed(1)) });
    check("...the values come as late as at the start, from the network", mean(z, "lateMedian") - mean(a, "lateMedian") < 25 && z.every((r) => r.net === 1), z.map((r) => r.lateMedian)); await calm(page); await close(); results.long = rows;
  },

  async late() {
    // pulses through a vowel's resonances: 0.7 s of silence, then 120, 180 and 120 Hz for 1.2 s each, ten times
    const R = 48000, n = Math.round(R * 4.3), x = new Int16Array(10 * n), f0 = (t) => (t < 0.7 ? 0 : t < 1.9 || t >= 3.1 ? 120 : 180), ring = Array.from({ length: 1200 }, (_, i) => [[700, 90], [1200, 110], [2600, 160]].reduce((a, [f, b]) => a + Math.exp(-Math.PI * b * i / R) * Math.cos(2 * Math.PI * f * i / R), 0) / 3);
    const y = new Float32Array(x.length + ring.length);
    for (let i = 0, ph = 0; i < x.length; i++) { const f = f0((i % n) / R); if (!f) { ph = 0.999; continue; } ph += f * (1 + 0.006 * Math.sin(2 * Math.PI * 5.3 * i / R)) / R; if (ph >= 1) { ph -= 1; for (let k = 0; k < ring.length; k++) y[i + k] += ring[k]; } }
    for (let i = 0; i < x.length; i++) x[i] = Math.round(9000 * y[i]);
    const h = Buffer.alloc(44); h.write("RIFF"); h.writeUInt32LE(36 + x.byteLength, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(R, 24); h.writeUInt32LE(2 * R, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(x.byteLength, 40);
    const file = path.join(mkdtempSync(path.join(tmpdir(), "pitch-late-")), "steps.wav"); writeFileSync(file, Buffer.concat([h, Buffer.from(x.buffer)]));
    const { page, close } = await page_({ tap: true, draws: true }, "", {}, file), net = arg("reader", "net") === "net"; await start(page);
    if (net) { await ready(page); await drawnBy(page, "net"); } else { await settings(page); await click(page, '[data-pitch-reader-choice="ac"]'); await settings(page, false); }
    await sleep(2000); const from = await page.evaluate(() => performance.timeOrigin + performance.now()); await sleep(1000 * SECONDS);
    const chunks = await chunksOf(page), r = await page.evaluate(() => { const T = window.__T; return { rate: T.rate, sent: T.chunks.map((c) => c[2]), draws: T.draws, points: T.points, posts: T.pitch.map((p) => [p.at, p.detector, (p.line ?? []).map((v) => [v.t, v.hz])]) }; });
    await calm(page); await close(); rmSync(path.dirname(file), { recursive: true, force: true });
    const zero = Math.min(...chunks.map((c, i) => r.sent[i] - 1000 * c.t)), peak = Math.max(...chunks.map((c) => c.x.reduce((a, v) => Math.max(a, v), 0))), events = { first: [], up: [], down: [] }, pulses = [];
    let a = 0, z = 0; for (const c of chunks) for (let i = 0; i < c.x.length; i++) { const v = c.x[i]; if (z > 0.6 * peak && z >= a && z > v) { const t = c.t - (c.x.length - i + 1) / r.rate; if (t - (pulses.at(-1) ?? -1) > 0.003) pulses.push(t); } a = z; z = v; }
    for (let i = 2; i < pulses.length - 20; i++) { const was = pulses[i - 1] - pulses[i - 2], is = pulses[i] - pulses[i - 1], m = 0.0068; if (is > 0.3) events.first.push(pulses[i]); else if (was < 0.02 && (was > m) !== (is > m) && is < 0.02) events[is < m ? "up" : "down"].push(pulses[i - 1]); }
    const took = Object.fromEntries(Object.entries(events).map(([k, ts]) => [k, ts.filter((t) => zero + 1000 * t > from).map((t) => { const at = zero + 1000 * t, d = r.draws.find(([e, p]) => e > at && p !== null && (k === "first" || p > 147 === (k === "up"))); return d ? d[0] - at : null; })]));
    // a value's age when it is first drawn: its point's message, then the next draw
    const age = []; let j = 0, d = 0; for (const [at, , line] of r.posts) for (const [t, hz] of line) if (hz !== null && at > from) { while (j < r.points.length && r.points[j][3] < at) j++; if (j === r.points.length) break; while (d < r.draws.length && r.draws[d][0] < r.points[j][3]) d++; if (d < r.draws.length) age.push(r.draws[d][0] - zero - 1000 * t); }
    const row = (a) => { const v = a.filter((z) => z !== null); return { n: a.length, never: a.length - v.length, median: Math.round(q(v, 0.5)), "95 %": Math.round(q(v, 0.95)), most: Math.round(Math.max(...v)) }; };
    results.late = { rate: r.rate, detector: r.posts.at(-1)[1] ?? "ac", value: row(age), ...Object.fromEntries(Object.entries(took).map(([k, a]) => [k, row(a)])) };
    check("ms from the sound to the graph", Object.values(took).every((a) => a.length > 3 && a.every((v) => v !== null && v < 600)), results.late);
  },
};
for (const m of arg("mode", "same,faults,switch,rounds").split(",")) await modes[m]();
if (arg("out", "")) writeFileSync(arg("out", ""), JSON.stringify(results, null, 1));
console.log(`${failed} failed`); cleanup(); process.exit(failed ? 1 : 0);
