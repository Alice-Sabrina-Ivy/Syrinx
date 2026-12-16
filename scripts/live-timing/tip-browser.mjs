// tip-browser.mjs -- when a pitch shows on the trace, in the BUILT app (measurements/early-tip-prereg-2026-12-15.md, E4 live).
//
//   node scripts/live-timing/tip-browser.mjs --dist=<dir> [--wav=<absolute 48 kHz wav>] [--seconds=45] [--port=4201] [--shot=<png>]
//
// Headless Chrome, fake mic = --wav. Logs the glow dot's height on every draw (a listener on canvas arc())
// and each pitch post's arrival. A pitch counts as shown when the dot first stands at it; the figure is
// shown - arrival of the post for that very frame, so the tip makes it negative.
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const PORT = Number(arg("port", "4201")), WAV = arg("wav", path.join(repo, "build/cue-strip-smoke/speech-woman.wav"));
const profile = mkdtempSync(path.join(tmpdir(), "tip-")); let server, browser;
const kill = (p) => { if (p) try { execFileSync("taskkill", ["/pid", String(p), "/T", "/F"], { stdio: "ignore" }); } catch { /* gone */ } };
process.on("exit", () => { kill(server?.pid); kill(browser?.process?.()?.pid); try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ } });
process.on("uncaughtException", (e) => { console.error(e); process.exit(1); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
server = spawn(process.execPath, [path.join(repo, "node_modules/vite/bin/vite.js"), "preview", "--port", String(PORT), "--strictPort", "--outDir", arg("dist", "dist")], { cwd: repo, stdio: "ignore" });
for (let i = 0; i < 300; i++) { try { if ((await fetch(`http://localhost:${PORT}/Syrinx/`)).ok) break; } catch { /* not yet */ } await sleep(200); }
browser = await puppeteer.launch({ executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", headless: true, userDataDir: profile,
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${WAV}`] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 });
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.evaluateOnNewDocument(() => {
  const L = { posts: [], dots: [] }; window.__tip = L;
  const W = window.Worker;
  window.Worker = class extends W { constructor(...a) { super(...a); this.addEventListener("message", (e) => { if (e.data?.type === "pitch") L.posts.push([performance.now(), e.data.pitch, e.data.early ?? null]); }); } };
  const arc = CanvasRenderingContext2D.prototype.arc;
  CanvasRenderingContext2D.prototype.arc = function a(x, y, r, ...o) { const c = this.canvas; if (Math.abs(r - 5) < 0.01 && c.getAttribute("aria-label")?.startsWith("Pitch trace")) { const top = 8, bottom = c.height - 24; L.dots.push([performance.now(), 75 + ((bottom - y) / (bottom - top)) * 325]); } return arc.call(this, x, y, r, ...o); };
});
const cdp = await page.createCDPSession(); await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true });
await page.goto(`http://localhost:${PORT}/Syrinx/`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.body.innerText.includes("What are you trying to sound like?"), { timeout: 60000 });
await page.evaluate(() => document.querySelector('input[data-direction="feminine"]').closest("label").click());
await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Start — allow")).click());
await page.waitForFunction(() => document.body.innerText.includes("Mic off"), { timeout: 30000 });
await sleep(Number(arg("seconds", "45")) * 1000);
if (arg("shot", "")) await page.screenshot({ path: arg("shot", "") });
const { posts, dots } = await page.evaluate(() => window.__tip);
const lag = []; let early = 0;
for (let i = 3; i < posts.length; i++) {
  const [t, hz] = posts[i]; if (!(hz > 0) || posts.slice(i - 3, i).some((p) => p[1] > 0 && Math.abs(p[1] - hz) < 1) || !posts.slice(i - 3, i).every((p) => p[1] > 0)) continue; // a value not on screen already, inside a word
  const d = dots.find((q) => q[0] > t - 40 && q[0] < t + 90 && Math.abs(q[1] - hz) < 0.4); // the dot's own rounding
  if (d) { lag.push(d[0] - t); if (posts[i - 1][2] !== null) early++; }
}
const q = (p) => { const s = [...lag].sort((a, b) => a - b); return s.length ? +s[Math.floor(p * (s.length - 1))].toFixed(1) : null; };
console.log(JSON.stringify({ dist: path.basename(arg("dist", "dist")), values: lag.length, foretold: early, shownMinusPostMs: { p10: q(0.1), p50: q(0.5), p90: q(0.9), mean: +(lag.reduce((a, b) => a + b, 0) / lag.length).toFixed(1) }, errors }));
process.exit(0);
