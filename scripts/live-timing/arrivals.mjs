// arrivals.mjs -- when the workers' messages reach the page in the BUILT app, and how long a
// resonance reading takes to show (measurements/live-timing-prereg-2026-12-15.md, A and C1).
//
//   node scripts/live-timing/arrivals.mjs --dist=<dir> --out=<json> [--browser=chrome|firefox]
//        [--capture=audiocontext] [--wav=<absolute 48 kHz wav>] [--seconds=60] [--panel=on] [--port=4197]
//
// A wrapper round window.Worker, installed before the app loads, only listens: for every pitch post,
// DSP analysis and resonance state it logs the page clock at dispatch. Chrome's fake mic plays --wav;
// Firefox's is a 200 Hz tone (timing only). The resonance column's drawn position is read each animation
// frame, so "shown" is the first frame whose position differs after a state with a new value arrived.
// Own temp profile; kills only the processes it started (CLAUDE.md hard rule 2).
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const FF = arg("browser", "chrome") === "firefox", PORT = Number(arg("port", "4197")), SECONDS = Number(arg("seconds", "60"));
const WAV = arg("wav", path.join(repo, "build/cue-strip-smoke/speech-woman.wav")), CAPTURE = arg("capture", "");
const EXE = FF ? "C:\\Program Files\\Mozilla Firefox\\firefox.exe" : "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
if (!existsSync(EXE) || (!FF && !existsSync(WAV))) { console.error("browser or wav missing"); process.exit(2); }
const profile = mkdtempSync(path.join(tmpdir(), "live-timing-"));
let server = null, browser = null;
const kill = (pid) => { if (pid) try { execFileSync("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore" }); } catch { /* gone */ } };
function cleanup() { kill(server?.pid); server = null; kill(browser?.process?.()?.pid); browser = null; try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ } }
process.on("exit", cleanup);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { cleanup(); process.exit(1); });
process.on("uncaughtException", (e) => { console.error(e); cleanup(); process.exit(1); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

server = spawn(process.execPath, [path.join(repo, "node_modules/vite/bin/vite.js"), "preview", "--port", String(PORT), "--strictPort", "--outDir", arg("dist", "dist")], { cwd: repo, stdio: "ignore" });
for (let i = 0; i < 300; i++) { try { if ((await fetch(`http://localhost:${PORT}/Syrinx/`)).ok) break; } catch { /* not yet */ } await sleep(200); }
browser = await puppeteer.launch(FF
  ? { browser: "firefox", executablePath: EXE, headless: true, userDataDir: profile,
    extraPrefsFirefox: { "media.navigator.permission.disabled": true, "media.navigator.streams.fake": true, "media.navigator.audio.fake_frequency": 200, "media.autoplay.default": 0, "media.autoplay.blocking_policy": 0 } }
  : { executablePath: EXE, headless: true, userDataDir: profile,
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${WAV}`, "--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.evaluateOnNewDocument(() => {
  const L = { pitch: [], dsp: [], res: [], shown: [], vad: [] };
  window.__arrivals = L;
  const W = window.Worker;
  window.Worker = class extends W {
    constructor(...a) {
      super(...a);
      this.addEventListener("message", (e) => {
        const m = e.data, t = performance.now();
        if (m?.type === "pitch") L.pitch.push([t, m.contextTime, m.triggerTime ?? null]);
        else if (m?.type === "analysis") L.dsp.push([t, m.data.contextTime, m.data.workerProcessingMs]);
        else if (m?.type === "state") L.res.push([t, m.u, m.shownStartU]);
        else if (m?.type === "vad-status") L.vad.push([t, m.status]);
      });
    }
  };
  let last;
  const look = () => {
    const el = document.querySelector('[data-cue="resonance"]');
    const thumb = el?.querySelector("[data-cue-dot-mark]");
    const now = thumb ? `${el.dataset.state}|${thumb.style.transform}|${thumb.style.top}` : el ? el.dataset.state : null;
    if (now !== last) { last = now; L.shown.push([performance.now(), now]); }
    requestAnimationFrame(look);
  };
  document.addEventListener("DOMContentLoaded", () => requestAnimationFrame(look));
});
if (!FF) { const cdp = await page.createCDPSession(); await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true }); }
await page.goto(`http://localhost:${PORT}/Syrinx/${CAPTURE ? `?capture=${CAPTURE}` : ""}`, { waitUntil: "domcontentloaded" });
const click = (t) => page.evaluate((s) => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent.includes(s)); b?.click(); return !!b; }, t);
await page.waitForFunction(() => document.body.innerText.includes("What are you trying to sound like?"), { timeout: 60000 });
await page.evaluate(() => document.querySelector('input[data-direction="exploring"]')?.closest("label").click());
if (arg("panel", "off") === "on") await click("Start — allow the microphone");
else {
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  await page.waitForFunction(() => !document.body.innerText.includes("What are you trying to sound like?"), { timeout: 10000 });
  await page.evaluate(() => document.querySelector('[aria-label="Settings & Data"]')?.click());
  await page.waitForSelector("[data-dialog=settings]", { timeout: 5000 });
  await page.evaluate(() => { const s = document.querySelector("[data-settings-heard-as] [role=switch]"); if (s?.getAttribute("aria-checked") === "true") s.click(); });
  await page.evaluate(() => document.querySelector('[aria-label="Close settings"]')?.click());
  await page.waitForFunction(() => !document.querySelector("[data-dialog=settings]"), { timeout: 5000 });
  await click("Start Listening");
}
await page.waitForFunction(() => document.body.innerText.includes("Mic off"), { timeout: 30000 });
await sleep(SECONDS * 1000);
const log = await page.evaluate(() => window.__arrivals);
const version = await browser.version();
await browser.close().catch(() => {});

// summary: per analysis frame, what the page had when it arrived
const q = (a, p) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2) : null; };
const ready = log.vad.find((v) => v[1] === "ready")?.[0] ?? null;
const key = (x) => x.toFixed(6), cts = log.dsp.map((d) => d[1]), idx = new Map(cts.map((c, i) => [key(c), i]));
const own = new Array(cts.length).fill(null); // arrival of the pitch post this frame's chunk triggered (decoded chunk + 2)
for (const [t, c] of log.pitch) { const i = idx.get(key(c)); if (i !== undefined && i + 2 < own.length) own[i + 2] = t; }
const from = 80, rows = [];
let j = 0, prev = -1;
for (let i = 0; i < cts.length; i++) {
  while (j < log.pitch.length && log.pitch[j][0] <= log.dsp[i][0]) j++;
  if (i < from) { prev = j; continue; }
  rows.push({ late: own[i] === null ? NaN : own[i] - log.dsp[i][0], reused: j === prev, skipped: Math.max(0, j - prev - 1) }); prev = j;
}
const sum = { version, capture: CAPTURE || "default", frames: rows.length, pitchMinusDspMs: { p5: q(rows.map((r) => r.late), 0.05), p50: q(rows.map((r) => r.late), 0.5), p95: q(rows.map((r) => r.late), 0.95), p99: q(rows.map((r) => r.late), 0.99), max: q(rows.map((r) => r.late), 1) },
  ownPitchAfterFramePct: +(100 * rows.filter((r) => r.late > 0).length / rows.length).toFixed(2), reusedPct: +(100 * rows.filter((r) => r.reused).length / rows.length).toFixed(2), skipped: rows.reduce((a, r) => a + r.skipped, 0),
  frameGapMs: { p50: q(log.dsp.slice(1).map((d, i) => d[0] - log.dsp[i][0]), 0.5), p95: q(log.dsp.slice(1).map((d, i) => d[0] - log.dsp[i][0]), 0.95) }, resStates: log.res.length, vadReady: ready !== null, errors };
// C1: a state with a new value -> the next change of the drawn column
const delays = []; let k = 0;
for (let i = 1; i < log.res.length; i++) {
  if (log.res[i][1] === null || log.res[i - 1][1] === null || Math.abs(log.res[i][1] - log.res[i - 1][1]) < 0.01) continue;
  while (k < log.shown.length && log.shown[k][0] < log.res[i][0]) k++;
  if (k < log.shown.length && log.shown[k][1]?.startsWith("live|")) delays.push(log.shown[k][0] - log.res[i][0]);
}
sum.shownDelayMs = { n: delays.length, p50: q(delays, 0.5), p95: q(delays, 0.95) };
writeFileSync(arg("out", "arrivals.json"), JSON.stringify({ sum, log }));
console.log(JSON.stringify(sum));
process.exit(0);
