// run.mjs — the exam (README.md): plays the scenes of scenes.py to a finished page and scores what it draws against the plan's "Done means".
//
//   node scripts/live-check/run.mjs --scenes=<folder> --out=<folder> (--url=<address of a served build> | --dist=<built page>) [--name=<label>]
//        [--short]  6 scenes in 3 minutes        [--only=creak-men,quiet]        [--side=3]  pages side by side
//        [--set=syrinx_layout=meters,…]  switches the page keeps in localStorage, else a first visit
//        [--base=<table.json of another run>]    [--rescore]  score the kept recordings of --out again, no browser
//        [--clip=<wav or 48 kHz .f32> [--parts=0-10:one,10-20:two]]  one private recording; everything goes to <out>/private/, nothing is printed
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import os from "node:os";
import path from "node:path";
import { chrome, listen, proxy, serve, sleep } from "./browser.mjs";
import { dropProfile } from "../lib/browser-profile.mjs";
import { lateness, mark, markdown, STEP_PERCENT, table } from "./marks.mjs";
import { drawPictures } from "./pictures.mjs";
import { readWav, writeWav } from "./wav.mjs";

export const SHORT = ["held", "creak-men", "creak-women", "teachers", "quiet", "video-men"];
const arg = (k, d = null) => { const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`)); return a === undefined ? d : a.includes("=") ? a.slice(a.indexOf("=") + 1) : true; };
const SET = Object.fromEntries(String(arg("set", "")).split(",").filter(Boolean).map((s) => [s.slice(0, s.indexOf("=")), s.slice(s.indexOf("=") + 1)]));
const NEED_GB = 6;
const free = () => os.freemem() / 2 ** 30;
const busy = () => os.cpus().reduce((s, c) => { const t = Object.values(c.times).reduce((a, b) => a + b, 0); return [s[0] + t, s[1] + t - c.times.idle]; }, [0, 0]);
const load = async (work) => { const a = busy(), r = await work(), b = busy(); return [r, Math.round((100 * (b[1] - a[1])) / (b[0] - a[0]))]; };

/** A browser profile that already holds the page's models, so that 20 runs do not download them 20 times. Settings are not kept: every run is a first visit. */
export async function prepared(url, cache) {
  const dir = path.join(cache, createHash("sha256").update(new URL(url).origin).digest("hex").slice(0, 8)); if (existsSync(path.join(dir, "ready")) && Date.now() - statSync(path.join(dir, "ready")).mtimeMs < 864e5) return dir;
  rmSync(dir, { recursive: true, force: true }); const c = await chrome({ keep: true }), page = await listen(c.b, url, { feed: "data:audio/wav;base64," + writeWav(new Int16Array(4800), 48000).toString("base64"), rate: 48000, light: true });
  await ready(page); await sleep(2500); await c.close(); mkdirSync(cache, { recursive: true });
  const { cpSync } = await import("node:fs"); cpSync(c.dir, dir, { recursive: true }); dropProfile(c.dir);
  for (const d of ["IndexedDB", "Local Storage", "Session Storage"]) rmSync(path.join(dir, "Default", d), { recursive: true, force: true }); writeFileSync(path.join(dir, "ready"), ""); return dir;
}
/** the voice model is in (the page's last one); a page without the panel: after 45 s */
const ready = (page) => page.waitForFunction(() => ["ready", "error"].includes(document.querySelector("[data-heard-as]")?.dataset.modelWorker), { timeout: 45000 }).catch(() => {});

/** One scene through one page -> what the probe saw, pictures every `every` s, what was left after Mic off. */
export async function play({ url, scene, feed, profile, every = 5, fake = null, size, ls = SET, extra = null }) {
  const px = await proxy(), c = await chrome({ from: profile, proxyPort: px.port }); const shots = []; let more = null;
  try {
    const page = await listen(c.b, url, { goal: scene.goal, feed, rate: scene.rate, fake, size, ls }); await ready(page); await sleep(800);
    const [, busyPct] = await load(async () => {
      await page.evaluate(() => window.__live.play()); const t0 = Date.now(), wait = (s) => sleep(Math.max(0, s * 1000 - (Date.now() - t0)));
      for (let s = every; s < scene.seconds + 1; s += every) { await wait(s); const t = await page.evaluate(() => performance.now()); shots.push([t, (await page.cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 75 })).data]); }
      await wait(scene.seconds + 0.6);
      if (extra) more = await extra(page);
    });
    // the other tab draws the resonance line too: one line there as well?
    await page.evaluate(() => { const b = [...document.querySelectorAll("nav button")].find((x) => /^Pitch/.test(x.textContent.trim())); b?.click(); }); await sleep(3200);
    const data = await page.evaluate(() => { window.__live.stop(); return window.__live.fetch(); });
    await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.innerText.includes("Mic off"))?.click()); await sleep(2500);
    const left = await page.evaluate(() => window.__live.left()); left.workers = [...new Set([...left.workers, ...page.workers().map((w) => w.url().split("/").pop())])];
    return { data, left, notes: page.notes, asked: page.asked, hosts: px.hosts, load: busyPct, shots, more };
  } finally { await c.close(); px.close(); }
}

/** CPU time per second of sound, by thread (scripts/resonance/chrome-cpu.mjs): nothing of the probe but the sound runs. */
async function cpuOf({ url, scene, feed, profile, seconds = 15 }) {
  const c = await chrome({ from: profile });
  try {
    const page = await listen(c.b, url, { goal: scene.goal, feed, rate: scene.rate, light: true, ls: SET }); await ready(page); await page.evaluate(() => window.__live.play()); await sleep(10000);
    await page.tracing.start({ categories: ["toplevel", "disabled-by-default-devtools.timeline"] }); const [, pct] = await load(() => sleep(seconds * 1000)); const ev = JSON.parse(Buffer.from(await page.tracing.stop()).toString("utf8")).traceEvents;
    const key = (e) => `${e.pid}:${e.tid}`, names = new Map(), pages = new Set(); for (const e of ev) if (e.name === "TracingSessionIdForWorker" && e.args?.data?.workerThreadId) { const u = e.args.data.url ?? ""; names.set(`${e.pid}:${e.args.data.workerThreadId}`, u.match(/([\w-]*worker)[^/]*$/)?.[1] ?? "other worker"); pages.add(e.pid); }
    for (const e of ev) if (e.ph === "M" && e.name === "thread_name" && e.args?.name === "CrRendererMain" && pages.has(e.pid)) names.set(key(e), "main");
    const T = new Map(); let t0 = Infinity, t1 = 0; for (const e of ev) if (e.ph === "X" && String(e.cat).split(",").includes("toplevel") && typeof e.tdur === "number" && pages.has(e.pid)) { (T.get(key(e)) ?? T.set(key(e), []).get(key(e))).push(e); t0 = Math.min(t0, e.ts); t1 = Math.max(t1, e.ts + e.dur); }
    const o = {}; for (const [k, list] of T) { if (!names.has(k)) continue; list.sort((a, b) => a.ts - b.ts); let end = -1, cpu = 0; for (const e of list) { if (e.ts < end) continue; end = e.ts + e.dur; cpu += e.tdur; } o[names.get(k)] = (o[names.get(k)] ?? 0) + cpu / 1000 / ((t1 - t0) / 1e6); }
    return { ...o, busy: pct };
  } finally { await c.close(); }
}

export const readScene = (dir, id) => JSON.parse(readFileSync(path.join(dir, `${id}.json`), "utf8"));
/** jobs, `side` at a time; a new one waits while under NEED_GB of memory is free */
export async function together(jobs, side) { const q = [...jobs], out = []; await Promise.all(Array.from({ length: side }, async (_, k) => { await sleep(1500 * k); for (;;) { const j = q.shift(); if (!j) return; for (let i = 0; free() < NEED_GB && i < 60; i++) await sleep(5000); out.push(await j()); } })); return out; }

/** the page's address: --url, or --dist served here (on one port, so that its prepared profile can be used again) */
export async function pageOf({ url, dist, extra }) { if (url) return { url, close: () => {} }; const port = 4860 + (parseInt(createHash("sha256").update(path.resolve(dist)).digest("hex").slice(0, 6), 16) % 40), s = await serve(dist, port, extra); return { url: `http://localhost:${port}/Syrinx/`, close: () => s.close() }; }
export async function sounds(dir) { const s = await serve(dir, 0, (u) => path.join(dir, path.basename(u))); return { of: (id) => `http://localhost:${s.address().port}/${id}.wav`, base: `http://localhost:${s.address().port}/`, close: () => s.close() }; }
export const CACHE = path.join(tmpdir(), "live-check-cache");

async function exam() {
  const t0 = Date.now(), dir = path.resolve(arg("scenes")), out = path.resolve(arg("out")), raw = path.join(out, "raw"), again = !!arg("rescore"); mkdirSync(raw, { recursive: true });
  const all = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)), ids = arg("only") ? arg("only").split(",") : arg("short") ? SHORT : [...all].sort((a, b) => (b === "held") - (a === "held")), name = arg("name", path.basename(out));
  let cpu = null; const got = {};
  if (!again) {
    for (const f of readdirSync(raw)) rmSync(path.join(raw, f));
    const pg = await pageOf({ url: arg("url"), dist: arg("dist") }), snd = await sounds(dir), profile = await prepared(pg.url, arg("cache", CACHE));
    const job = (id, tries = 2) => async () => { const scene = readScene(dir, id), t = Date.now(); try { got[id] = await play({ url: pg.url, scene, feed: snd.of(id), profile }); writeFileSync(path.join(raw, `${id}.json.gz`), gzipSync(JSON.stringify(got[id]))); console.log(`  ${id}  ${Math.round((Date.now() - t) / 1000)} s, PC ${got[id].load} % busy`); } catch (e) { console.log(`  ${id}  ${e.message.split("\n")[0]}${tries > 1 ? ", once more" : ""}`); if (tries > 1) await job(id, tries - 1)(); } };
    await together(ids.map((id) => job(id)), Number(arg("side", 3)));
    if (!arg("short") && !arg("only")) { cpu = await cpuOf({ url: pg.url, scene: readScene(dir, "speech-men"), feed: snd.of("speech-men"), profile }); writeFileSync(path.join(raw, "cpu.json"), JSON.stringify(cpu)); }
    pg.close(); snd.close();
  } else { for (const id of ids) { const f = path.join(raw, `${id}.json.gz`); if (existsSync(f)) got[id] = JSON.parse(gunzipSync(readFileSync(f)).toString("utf8")); } if (existsSync(path.join(raw, "cpu.json"))) cpu = JSON.parse(readFileSync(path.join(raw, "cpu.json"), "utf8")); }
  const wav = (id) => readWav(readFileSync(path.join(dir, `${id}.wav`))).x, missing = ids.filter((id) => !got[id]), late = got.held ? lateness(readScene(dir, "held"), got.held.data, wav("held")) : null;
  const marks = ids.filter((id) => got[id]).map((id) => mark(readScene(dir, id), got[id], wav(id), late ?? 115, Number(arg("step", STEP_PERCENT)))), sumOf = (k) => Object.assign({}, ...marks.map((m) => got[m.id][k])), base = arg("base") ? JSON.parse(readFileSync(arg("base"), "utf8")) : null;
  const rows = table(marks, { late, cpu, hosts: sumOf("hosts"), asked: sumOf("asked"), base }), lost = marks.filter((m) => m.lostMs === null || m.lostMs > 20), loads = marks.map((m) => m.load), minutes = ((Date.now() - t0) / 60000).toFixed(1);
  const head = [`# Exam: ${name}`, "", `${new Date().toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" })}. ${marks.length} scenes${again ? ", scored again from the kept recordings" : `, ${minutes} minutes`}. The PC was ${Math.min(...loads)} to ${Math.max(...loads)} % busy.`,
    ...(missing.length ? ["", `**Not run: ${missing.join(", ")}**`] : []), ...(lost.length ? ["", `**Sound was lost or not found again in: ${lost.map((m) => `${m.id} (${m.lostMs ?? "?"} ms)`).join(", ")}. Their numbers are too bad for the page.**`] : []), "", "In brackets: how many moments of 10 ms, voices, changes or seconds a value rests on. What the numbers mean: scripts/live-check/README.md."];
  writeFileSync(path.join(out, "table.md"), markdown(rows, head) + "\n"); writeFileSync(path.join(out, "table.json"), JSON.stringify({ name, when: new Date().toISOString(), minutes: +minutes, late, cpu, missing, rows, marks }, null, 1));
  await drawPictures({ out, marks, late: late ?? 115, got, scenes: Object.fromEntries(marks.map((m) => [m.id, readScene(dir, m.id)])), wav }); console.log(markdown(rows, head)); console.log(`\n${out}  ${((Date.now() - t0) / 60000).toFixed(1)} min`);
}

/** One private recording: no truth, so only pictures and what can be told without it. */
async function clip() {
  const file = path.resolve(arg("clip")), out = path.join(path.resolve(arg("out")), "private", arg("name", path.basename(file).replace(/\.\w+$/, ""))); let there = out; while (!existsSync(there)) there = path.dirname(there);
  if (spawnSync("git", ["rev-parse", "--is-inside-work-tree"], { cwd: there, encoding: "utf8" }).stdout?.trim() === "true") throw new Error("--out lies in a repository; a private recording and its numbers never go there");
  mkdirSync(out, { recursive: true });
  const b = readFileSync(file), { x, rate } = file.endsWith(".f32") ? { x: Int16Array.from(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), (v) => Math.max(-1, Math.min(1, v)) * 32767), rate: 48000 } : readWav(b), n = Math.floor((100 * x.length) / rate);
  const parts = String(arg("parts", "")).split(",").filter(Boolean).map((p) => { const [, a, z, v] = p.match(/^([\d.]+)-([\d.]+):(\w+)$/); return { name: v, a: +a, b: +z, voice: v, sex: "-", person: "clip", tag: "clip" }; }), scene = { id: "clip", rate, seconds: n / 100, sex: "-", goal: arg("goal", "feminine"), parts, truth: Array(n).fill(-1), kind: Array(n).fill(0), other: Array(n).fill(0) };
  writeFileSync(path.join(out, "clip.wav"), writeWav(x, rate)); const pg = await pageOf({ url: arg("url"), dist: arg("dist") }), snd = await sounds(out), run = await play({ url: pg.url, scene, feed: snd.of("clip"), profile: await prepared(pg.url, arg("cache", CACHE)), every: 5 }); pg.close(); snd.close();
  const { clipNumbers } = await import("./clip.mjs"); writeFileSync(path.join(out, "numbers.json"), JSON.stringify(clipNumbers(scene, run, x, Number(arg("step", STEP_PERCENT))), null, 1));
  await drawPictures({ out, marks: [{ id: "clip", bad: [] }], late: 115, got: { clip: run }, scenes: { clip: scene }, wav: () => x, shots: true }); console.log(`written to ${out}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  if (!arg("out") || (!arg("scenes") && !arg("clip")) || (!arg("url") && !arg("dist") && !arg("rescore"))) { console.error("needs --scenes, --out and --url or --dist (README.md)"); process.exit(2); }
  await (arg("clip") ? clip() : exam()); process.exit(0);
}
