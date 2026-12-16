// browser.mjs — test branch resonance-desktop: the learned readout in the BUILT app, beside the shipped line.
//   npm run build && node scripts/resonance/desktop/browser.mjs --wav=<absolute 48 kHz wav> [--seconds=45] [--shots=30,40] [--out=<prefix>] [--port=4197]
// Serving, Chrome (fresh profile, fake microphone) and clean-up (only its own PIDs) as ../start-reference-browser.mjs.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const WAV = arg("wav", "");
const SECONDS = Number(arg("seconds", "90"));
const PORT = Number(arg("port", "4197"));
const CHROME = arg("chrome", "") || ["/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"].find(existsSync);
if (!WAV || !path.isAbsolute(WAV) || !existsSync(WAV) || !CHROME) { console.error("need --wav=<absolute path> and Chrome"); process.exit(2); }
const VIEWPORT = arg("viewport", "desktop") === "phone"
  ? { width: 448, height: 890, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
  : { width: 1280, height: 800, deviceScaleFactor: 1 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(path.join(tmpdir(), "rnet-"));
let server = null, browser = null;
function killPid(pid) {
  if (!pid) return;
  if (process.platform === "win32") { try { spawn("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore" }); } catch { /* gone */ } }
  else { try { process.kill(pid, "SIGKILL"); } catch { /* gone */ } }
}
function cleanup() {
  killPid(server?.pid); server = null;
  killPid(browser?.process?.()?.pid); browser = null;
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* locked */ }
}
process.on("exit", cleanup);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { cleanup(); process.exit(1); });
process.on("uncaughtException", (e) => { console.error(e); cleanup(); process.exit(1); });

server = spawn(process.execPath, [path.join(repo, "node_modules/vite/bin/vite.js"), "preview", "--port", String(PORT), "--strictPort"], { cwd: repo, stdio: "ignore" });
for (let i = 0; i < 300; i++) {
  try { const r = await fetch(`http://localhost:${PORT}/Syrinx/`); if (r.ok) break; } catch { /* not yet */ }
  await sleep(200);
}
browser = await puppeteer.launch({
  executablePath: CHROME, headless: true, userDataDir: profile,
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream",
    `--use-file-for-fake-audio-capture=${WAV}`, "--autoplay-policy=no-user-gesture-required", "--no-sandbox"],
});
const page = await browser.newPage();
await page.setViewport(VIEWPORT);
const cdp = await page.createCDPSession();
await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true });
await page.evaluateOnNewDocument(() => {
  window.__net = { log: [], old: [], status: [] };
  const W = window.Worker;
  window.Worker = class extends W {
    constructor(url, opts) {
      super(url, opts); const u = String(url), n = window.__net;
      if (u.includes("net-worker")) this.addEventListener("message", ({ data: m }) => { if (m.type === "net") n.log.push([performance.now(), m.u.fast, m.u.balanced, m.u.steady, m.quietS, m.ms]); else n.status.push(m); });
      else if (u.includes("resonance-worker")) this.addEventListener("message", ({ data: m }) => { if (m.type === "state") n.old.push([performance.now(), m.u]); });
    }
  };
});
const errors = []; page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(`http://localhost:${PORT}/Syrinx/`, { waitUntil: "domcontentloaded", timeout: 180000 });
await page.bringToFront();
await page.waitForFunction(() => !!document.querySelector("[data-dialog=direction]"), { timeout: 60000 });
await page.evaluate(async () => {
  const root = document.querySelector("[role=dialog]");
  root.querySelector('input[data-direction="masculine"]')?.closest("label").click();
  await new Promise((r) => setTimeout(r, 100));
  [...root.querySelectorAll("button")].find((b) => /Start — allow the microphone|Start practicing/.test(b.textContent))?.click();
});
await page.waitForFunction(() => document.body.innerText.includes("Mic off"), { timeout: 20000 });
await page.evaluate(() => [...document.querySelectorAll("button,[role=tab]")].find((b) => /Pitch & Resonance|^Pitch$/.test(b.textContent.trim()))?.click());
const t0 = Date.now(), shots = arg("shots", "").split(",").filter(Boolean).map(Number);
while (Date.now() - t0 < SECONDS * 1000) { await sleep(200); if (shots.length && (Date.now() - t0) / 1000 >= shots[0]) { const n = shots.shift(); await page.screenshot({ path: `${arg("out", ".")}-${n}.png` }); } }
const r = await page.evaluate(() => ({ ...window.__net, ui: document.querySelector("[data-net-controls]")?.innerText ?? null }));
writeFileSync(`${arg("out", "net")}.json`, JSON.stringify(r));
const fin = r.log.filter((x) => x[2] !== null), gaps = r.log.slice(1).map((x, i) => x[0] - r.log[i][0]).sort((x, y) => x - y);
console.log(JSON.stringify({ status: r.status, posts: r.log.length, withValue: fin.length, firstValueS: fin.length ? ((fin[0][0] - r.log[0][0]) / 1000).toFixed(1) : null, medianGapMs: gaps[gaps.length >> 1]?.toFixed(0), maxGapMs: gaps[gaps.length - 1]?.toFixed(0), msPerAudioS: r.log.at(-1)?.[5]?.toFixed(1), ui: r.ui, errors: errors.slice(0, 5) }, null, 1));
cleanup(); process.exit(0);
