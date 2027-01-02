// wait.mjs — how long it is silent after a press on a button of a slider of Voice Shaper: the BUILT app with the voice maker's network (local-maker.mjs), in headless Chrome (muted, a profile of its own),
// 402 x 750, a finger, a made-up microphone with the committed public voices. measurements/voice-shaper-small-presses-plan-2026-12-30.md says what is counted and why.
//
//   npm run build && node scripts/voice-preview/wait.mjs [--ways=steps,row,once,end,quick] [--sliders=main,pitch,sound] [--sides=1,-1] [--voices=woman,man,low] [--models=<folder>] [--dist=dist] [--port=4195] [--out=<file.json>] [--slow=3]
//
// steps   ten presses, each 1.5 s after the sound of the one before has begun     end     the same, each .5 s after that sound has ended
// row     four presses, .15 s apart, twice                                        once    the first press .3 s after the result has appeared
// quick   one press, heard to its end, then six presses .7 s apart, there and back: every sound of them is there already
// Every way begins with a new sentence: a sound is kept once it was made. All times are from the click to the start of the sound, so the pause in which another tap may follow is in them.
//
// --models  as in ../voice-preview-smoke.mjs; without it nobody can say where a voice lies by itself, and the first places are made ahead only after 2 s
// --slow    a slow device, on Windows: the page's process, with all its workers, gets one logical processor and shares it with so many threads that only count. (DevTools can slow a page, but not its workers.)
//           With 3 a sound takes some five times as long. It is still no phone; how long the sounds took is printed
// --cpu     which logical processor (14): two builds side by side, slowed, need one each
//
// `voices`, at the end of a way: for every press whose sound was heard, when its first voice came: [ms from the click to that, ms of it that were heard from there on] (the first 10 ms over a tenth of its
// loud parts, three in a row); null: it was stopped before.
// `first`: when the sound began. Since 2026-12-31 that may be before all of it is there. At the end of a way: whole: so long after a sound had begun all of it was there (0: it was; null: something else was pressed
// before); strange: played, but no piece of a sound that the worker sent for an order; dry: how often one broke off because the rest was not there in time.
// A build from before 2026-12-30 had two sounds for a setting; of those `first` is the quick one and `better` when the network's was there. Its big buttons go to the end with one press.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { chrome, serve, sleep } from "../live-check/browser.mjs";
import { modelHost } from "./lib/model-host.mjs";
import { person } from "./lib/person.mjs";

const repo = path.resolve(import.meta.dirname, "../.."), arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("="), list = (k, d) => arg(k, d).split(",");
const PORT = Number(arg("port", "4195")), OUT = arg("out", ""), DIST = path.resolve(arg("dist", path.join(repo, "dist"))), SLOW = Number(arg("slow", "0")), PATIENT = SLOW ? 6 : 1, WAYS = list("ways", "steps,row,once,end,quick"), SLIDERS = list("sliders", "main,pitch,sound"), SIDES = list("sides", "1,-1").map(Number), LONG = 60000 * PATIENT;
const WAVS = { woman: ["ls_woman_high", 0.9, 3.9], man: ["ls_man_hi8_f105", 0.5, 4], low: ["ls_man_low", 0.4, 4.2] }; // from, so many s
if (!existsSync(path.join(DIST, "models/voice-maker/voice-maker.onnx"))) { console.error("this build has no voice maker"); process.exit(2); }
const srv = await serve(DIST, PORT, (u) => (u.startsWith("/voice/") ? path.join(repo, "tests/resonance-lab/fixtures", `${WAVS[path.basename(u)][0]}.wav`) : null)), host = await modelHost({ models: arg("models", ""), port: PORT + 1 });

/** Beside person(): when a button was clicked, and when the result appeared. */
function watch() {
  const P = window.__p; P.pressed = 0; P.shown = []; P.clicks = [];
  addEventListener("click", () => { P.clicks.push(P.pressed = performance.now()); }, true);
  /** Where in these samples the first voice is, s */
  const voiceIn = (x, rate) => { const h = rate / 100, e = []; for (let i = 0; i + h <= x.length; i += h) { let s = 0; for (let j = i; j < i + h; j++) s += x[j] * x[j]; e.push(Math.sqrt(s / h)); } const top = [...e].sort((a, b) => a - b)[Math.floor(0.95 * e.length)]; return e.findIndex((_, i) => e[i] > 0.1 * top && e[i + 1] > 0.1 * top && e[i + 2] > 0.1 * top) / 100; };
  P.voices = () => P.clicks.map((t, i) => { const p = P.played.find((p) => p.at > t && p.at < (P.clicks[i + 1] ?? Infinity)); if (!p) return undefined; const at = p.at + 1000 * (voiceIn(P.made(p)?.pcm ?? p.pcm, 48000) - p.from), left = (p.end ?? performance.now()) - at; return left > 0 ? [Math.round(at - t), Math.round(left)] : null; }).filter((v) => v !== undefined);
  addEventListener("DOMContentLoaded", () => new MutationObserver(() => { const is = document.querySelector(".vs")?.dataset.screen === "result"; if (is !== P.is) { P.is = is; if (is) P.shown.push(performance.now()); } }).observe(document.body, { subtree: true, childList: true, attributes: true }));
}
/** The threads that only count, and how to put the pages of a browser beside them. */
const counting = Array.from({ length: SLOW }, () => spawn(process.execPath, ["-e", "require('os').setPriority(0, 0); const end = Date.now() + 1200000; while (Date.now() < end);"], { stdio: "ignore" }).pid), ONE = 2 ** Math.min(Number(arg("cpu", "14")), os.cpus().length - 1);
process.on("exit", () => { for (const pid of counting) spawnSync("taskkill", ["/F", "/PID", String(pid)], { stdio: "ignore" }); });
function share(browser) {
  const r = spawnSync("powershell", ["-NoProfile", "-Command", `$pages = Get-CimInstance Win32_Process -Filter "ParentProcessId=${browser}" | Where-Object { $_.CommandLine -match '--type=renderer' } | ForEach-Object { $_.ProcessId }; foreach ($i in @($pages) + @(${counting})) { $p = Get-Process -Id $i; $p.ProcessorAffinity = ${ONE}; "$i $($p.PriorityClass) $($p.ProcessorAffinity)" }`], { encoding: "utf8" });
  const l = r.stdout.trim().split(/\r?\n/); if (l.length <= counting.length || !l.every((x) => x.endsWith(` Normal ${ONE}`))) throw new Error(`the page could not be slowed: ${l.join(", ")} ${r.stderr}`);
}
const rows = [], cpu = () => os.cpus().reduce((a, c) => { const t = c.times; return [a[0] + t.idle, a[1] + t.idle + t.user + t.sys + t.nice + t.irq]; }, [0, 0]), c0 = cpu();

async function visit(voice) {
  const c = await chrome({ args: ["--mute-audio", ...host.rules] }), page = await c.b.newPage();
  await page.setViewport({ width: 402, height: 750, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await (await page.createCDPSession()).send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await page.evaluateOnNewDocument(`(${person})(); (${watch})();`); await page.goto(`http://localhost:${PORT}/Syrinx/`, { waitUntil: "domcontentloaded" }); await page.waitForSelector("[data-dialog=direction]", { timeout: 60000 });
  await page.evaluate(() => document.querySelector('[role=dialog] input[data-direction="feminine"]').closest("label").click()); await sleep(200); await page.evaluate(() => [...document.querySelectorAll("[role=dialog] button")].find((b) => /allow the microphone|Start practicing/.test(b.textContent)).click());
  await page.waitForSelector("[data-dock-mic-off]", { timeout: 60000 }); await page.evaluate(() => [...document.querySelectorAll("nav button")].find((b) => b.textContent.trim() === "Voice Shaper").click()); await page.waitForSelector("[data-vs-say]", { timeout: 30000 }); if (SLOW) share(c.pid); await sleep(500);
  const until = (f, ms, ...a) => page.waitForFunction(f, { timeout: ms, polling: 20 }, ...a).then(() => true, () => false), tap = async (q) => { const b = await (await page.waitForSelector(q, { visible: true })).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
  const v = {
    page, until, tap, close: () => c.close(), state: () => page.evaluate(() => ({ orders: __p.orders.length, sounds: __p.sounds.length, spent: [...document.querySelectorAll("[data-spent]")].map((e) => e.dataset.vsBy).join(), at: ["main", "pitch", "sound"].map((p) => Number(document.querySelector(`[data-part=${p}] input`).value)).join(" ") })),
    async sentence() {
      const again = await page.$("[data-vs-again]"); await tap(again ? "[data-vs-again]" : "[data-vs-say]"); await until(() => document.querySelector(".vs")?.dataset.now === "hear", 20000); if (again) await until(() => document.querySelector(".vs-turn b")?.textContent === "Your turn", 5000);
      await sleep(400); const n = await page.evaluate(() => __p.shown.length), [, from, s] = WAVS[voice]; await page.evaluate((...a) => __p.say(...a), voice, from, s); if (!(await until((n) => __p.shown.length > n, 25000, n))) throw new Error("no sentence");
      await page.evaluate(() => { __p.played = []; __p.orders = []; __p.sounds = []; __p.clicks = []; });
    },
    /** One press -> when it was clicked (the page's clock) */
    async push(q) { const was = await page.evaluate(() => __p.pressed); await tap(q); await until((w) => __p.pressed !== w, 5000, was); return page.evaluate(() => __p.pressed); },
    /** What was heard after the moment t: the first sound, and when the network's was there */
    async heard(t) {
      await until((t) => __p.played.some((p) => p.at > t), LONG, t);
      const r = await page.evaluate((t) => { const p = __p.played.find((p) => p.at > t), s = p && __p.made(p); return { first: p ? Math.round(p.at - t) : null, by: s?.by ?? null, id: s?.id ?? null }; }, t);
      if (r.by === "grains") { await until((id) => __p.sounds.some((s) => s.id === id && s.by === "maker"), LONG, r.id); r.better = await page.evaluate((t, id) => { const s = __p.sounds.find((s) => s.id === id && s.by === "maker"); return s ? Math.round(s.at - t) : null; }, t, r.id); }
      return r;
    },
  };
  return v;
}

const button = (part, side) => `[data-part=${part}] [data-vs-by='${side}']`, tell = (r) => { rows.push(r); console.log(JSON.stringify(r)); };
async function way(v, voice, name, part, side) {
  await v.sentence(); const q = button(part, side), base = { voice, way: name, part, side }, stands = async () => (await v.state()).at;
  if (name === "once") { await v.page.evaluate(() => new Promise((go) => setTimeout(go, Math.max(0, __p.shown.at(-1) + 300 - performance.now())))); const t = await v.push(q); tell({ ...base, ...(await v.heard(t)) }); }
  else {
    await v.until((n) => new Set(__p.sounds.filter((s) => s.by === "maker").map((s) => s.id)).size >= n, 8000 * PATIENT, 2);
    if (name === "quick") { await v.heard(await v.push(q)); await v.until(() => __p.now() === 0, 15000); for (let i = 0, was = null; i < 6; i++) { if (was !== null) await v.page.evaluate((t) => new Promise((go) => setTimeout(go, Math.max(0, t + 690 - performance.now()))), was); was = await v.push(button(part, i % 2 ? side : -side)); } await v.until(() => __p.now() === 0, 15000); }
    else if (name === "row") for (let k = 0; k < 2; k++) { let t, was = await stands(); for (let i = 0; i < 4; i++) { t = await v.push(q); if (i < 3) await sleep(Math.max(0, 150 - (await v.page.evaluate((t) => performance.now() - t, t)))); } if ((await stands()) === was) break; tell({ ...base, place: 4 * (k + 1), ...(await v.heard(t)) }); await v.until(() => __p.now() === 0, 15000); }
    else for (let i = 1; i <= 10; i++) {
      const was = await stands(), t = await v.push(q); if ((await stands()) === was) break; // (the end)
      tell({ ...base, place: i, ...(await v.heard(t)) });
      if (name === "end") { await v.until(() => __p.now() === 0, 15000); await sleep(500); } else await v.page.evaluate(() => new Promise((go) => setTimeout(go, Math.max(0, __p.played.at(-1).at + 1500 - performance.now()))));
    }
  }
  await v.until(() => { const o = __p.orders.at(-1); return !o || __p.sounds.some((s) => s.id === o.id && s.by === "maker"); }, 8000 * PATIENT); await sleep(3000 * PATIENT); // (what is made ahead of the last press)
  tell({ ...base, done: true, ...(await v.page.evaluate((quick) => { const made = __p.sounds.filter((s) => s.by === "maker"), set = (id) => { const o = __p.orders.find((o) => o.id === id); return `${o.st.toFixed(3)}/${o.pct}`; }, all = made.map((s) => set(s.id)), heard = new Set(__p.played.map((p) => __p.made(p)).filter(Boolean).map((s) => set(s.id))); const took = made.map((s) => Math.round(s.ms)).sort((a, b) => a - b); return { ms: took[took.length >> 1], ordered: __p.orders.length, made: made.length, twice: made.length - new Set(all).size, heard: heard.size, unheard: all.filter((x) => !heard.has(x)).length, strange: __p.played.filter((p) => !(quick && p.id === null) && !__p.orders.some((o) => o.id === p.id)).length, dry: __p.played.filter((p) => p.dry).length, voices: __p.voices(), whole: __p.played.map((p) => { const s = __p.sounds.find((s) => s.id === p.id); return s ? Math.max(0, Math.round(s.at - p.at)) : null; }) }; }, name === "quick")) }); // (there and back: half of those are the sentence as it was said)
}

for (const voice of list("voices", "woman,man,low")) {
  const v = await visit(voice);
  try { for (const name of WAYS) for (const part of ["once", "end", "quick"].includes(name) ? ["main"] : SLIDERS) for (const side of SIDES) await way(v, voice, name, part, side); } finally { await v.close(); }
}
if (SLOW && process.uptime() > 1190) throw new Error("the threads that slow the page stop after 20 minutes: count less at a time");
const c1 = cpu(), busy = Math.round(100 * (1 - (c1[0] - c0[0]) / (c1[1] - c0[1]))); srv.close(); host.close(); console.log(`the computer ${busy} % busy`);
if (OUT) writeFileSync(path.resolve(OUT), JSON.stringify({ slow: SLOW, busy, rows }, null, 1));
process.exit(0);
