// page-lib.mjs — the BUILT app in headless Chrome or in a Firefox of its own, for page-check.mjs and resonance-line/page-check.mjs: a small server, a microphone that plays a WAV
// file, and a log of what the page and its pitch worker do. Own temporary profile; ends only the processes it started (CLAUDE.md hard rule 2).
import http from "node:http";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import puppeteer from "puppeteer-core";
import { dropProfile, newProfile } from "../lib/browser-profile.mjs";

export const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
export const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".txt": "text/plain" };
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";

/** A 16-bit mono WAV file: { rate, x }. */
export function readWav(file) {
  const b = readFileSync(file); let at = 12, rate = 0;
  while (b.toString("latin1", at, at + 4) !== "data") { if (b.toString("latin1", at, at + 4) === "fmt ") rate = b.readUInt32LE(at + 12); at += 8 + b.readUInt32LE(at + 4); }
  const n = b.readUInt32LE(at + 4) / 2, x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = b.readInt16LE(at + 8 + 2 * i) / 32768;
  return { rate, x };
}

/** answer(path, body): null = the file as it is; { status } | { body } | { never: true }: something else. */
export function serve(port, dist, { answer = () => null, feed = null } = {}) {
  const log = [], server = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split("?")[0]); log.push(u);
    const file = u === "/feed.f32" ? null : u.startsWith("/Syrinx/") ? path.join(dist, u.slice(8) || "index.html") : "";
    let body = file === null ? Buffer.from(feed.buffer, feed.byteOffset, feed.byteLength) : file && existsSync(file) ? readFileSync(file) : null;
    const other = answer(u, body);
    if (other?.never) return;
    if (other?.body) body = other.body;
    if (!body || other?.status) { r.writeHead(other?.status ?? 404); r.end(); return; }
    r.writeHead(200, { "content-type": MIME[path.extname(u)] ?? (u.endsWith("/") ? "text/html" : "application/octet-stream"), "content-length": body.length, "cache-control": "no-store" }); r.end(body);
  });
  return new Promise((res, rej) => { server.on("error", rej); server.listen(port, "127.0.0.1", () => res({ log, close: () => { server.closeAllConnections(); server.close(); } })); });
}

const started = new Set();
const end = (pid) => { if (pid) spawnSync("taskkill", ["/F", "/T", "/PID", String(pid)], { stdio: "ignore" }); };
export function cleanup() {
  for (const { pid, profile, firefox } of started) {
    end(pid);
    if (firefox) for (const p of String(spawnSync("powershell.exe", ["-NoProfile", "-Command", `Get-CimInstance Win32_Process -Filter "Name='firefox.exe'" | Where-Object { $_.CommandLine -like '*${path.basename(profile)}*' } | ForEach-Object { $_.ProcessId }`]).stdout).split(/\s+/).filter(Boolean)) end(p); // its own folder's name is in no other's command line
    dropProfile(profile);
  }
  started.clear();
}
process.on("exit", cleanup);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(1));
for (const s of ["uncaughtException", "unhandledRejection"]) process.on(s, (e) => { console.error(e); process.exit(1); });

/** firefox: path of a Firefox that is not the user's own; else Chrome, whose microphone plays the WAV file */
export async function launch({ wav, firefox = "", args = [], pidLog = "" }) {
  const profile = newProfile("pitch-net"), note = (pid) => { started.add({ pid, profile, firefox: !!firefox }); if (pidLog) appendFileSync(pidLog, `${pid}\n`); return pid; };
  if (!firefox) {
    const b = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile, protocolTimeout: 900000,
      args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${path.resolve(wav)}`, "--autoplay-policy=no-user-gesture-required", "--mute-audio", ...args] });
    b.pid = note(b.process().pid); return b;
  }
  const { createProfile } = await import("@puppeteer/browsers"), port = 9300 + Math.floor(Math.random() * 600);
  await createProfile("firefox", { path: profile, preferences: { "media.autoplay.default": 0, "media.autoplay.blocking_policy": 0, "fission.webContentIsolationStrategy": 0 } });
  const c = spawn(firefox, ["-profile", profile, "--headless", "--wait-for-browser", "-no-remote", `--remote-debugging-port=${port}`, "about:blank"], { stdio: "ignore", env: { ...process.env, MOZ_HEADLESS: "1", MOZ_NO_REMOTE: "1" } });
  note(c.pid);
  for (let i = 0; ; i++) {
    try { const b = await puppeteer.connect({ browserWSEndpoint: `ws://127.0.0.1:${port}/session`, protocol: "webDriverBiDi", defaultViewport: null }); b.pid = c.pid; return b; }
    catch (e) { if (i === 200) throw e; await sleep(300); }
  }
}

// In the page, before the app. o: { ls: localStorage, feedRate: the made-up microphone's rate (Firefox), rate: its context's, tap: keep the pitch worker's sound, draws }
function inject(o) {
  try { for (const [k, v] of Object.entries(o.ls ?? {})) localStorage.setItem(k, v); } catch { /* */ }
  const T = window.__T = { errors: [], alive: new Map(), chunks: [], pitch: [], net: [], status: [], loads: [], rate: 0, points: [], draws: [], dsp: 0, rounds: 0 };
  window.addEventListener("error", (e) => T.errors.push(String(e.message)));
  window.addEventListener("unhandledrejection", (e) => T.errors.push(`rejection ${e.reason}`));
  const epoch = () => performance.timeOrigin + performance.now();
  // the hook's own trace and tip: the app hands them to the graph as props
  T.prop = (name) => {
    const root = document.getElementById("root"), key = Object.keys(root).find((k) => k.startsWith("__reactContainer$")), todo = [root[key]?.stateNode?.current ?? root[key]];
    while (todo.length) { const f = todo.pop(); if (!f) continue; if (f.memoizedProps?.[name]) return f.memoizedProps[name]; todo.push(f.sibling, f.child); }
    return null;
  };
  T.trace = () => T.prop("pitchTraceRef");
  let ref = null, seen = new WeakSet();
  const readTrace = () => { ref ??= T.trace(); if (!ref) return; const at = epoch(), a = ref.current; let i = a.length; while (i > 0 && !seen.has(a[i - 1])) i--; for (; i < a.length; i++) { seen.add(a[i]); T.points.push([a[i].time, a[i].voiced ? a[i].pitch : null, a[i].held ? 1 : 0, at]); } };
  const W0 = window.Worker; let id = 0;
  window.Worker = class extends W0 {
    constructor(url, opts) {
      super(url, opts); this.__id = ++id; this.__name = (String(url).match(/([a-z]+)-worker/) ?? [0, "?"])[1]; T.alive.set(this.__id, this.__name); let later = false;
      this.addEventListener("message", ({ data: m }) => {
        if (!m) return;
        if (!later) { later = true; if (this.__name === "dsp") this.addEventListener("message", ({ data }) => { if (data?.type === "analysis") { T.dsp++; readTrace(); } }); } // after the app's own handler
        if (this.__name === "net" && (m.type === "net" || m.type === "status")) T.net.push({ ...m, at: epoch() }); // the resonance network's
        if (this.__name !== "pitch") return;
        if (m.type === "pitch") T.pitch.push({ ...m, at: epoch(), worker: this.__id });
        else if (m.type === "net-status" || m.type === "vad-status") T.status.push([m.type, m.status, m.reason ?? null, m.message ?? null, epoch(), T.chunks.length]);
        else if (m.type === "load") T.loads.push([epoch(), m.behindS, m.short === true]);
      });
    }
    postMessage(m, transfer) {
      if (this.__name === "pitch" && m?.type === "init") { T.rate = m.inputSampleRate; T.rounds++; }
      if (o.tap && this.__name === "pitch" && m?.type === "audioPort") {
        const ch = new MessageChannel();
        m.port.onmessage = ({ data }) => { T.chunks.push([data.contextTime, new Float32Array(data.buffer.slice(0)), data.sentAt]); ch.port1.postMessage(data, [data.buffer]); };
        super.postMessage({ ...m, port: ch.port2 }, [ch.port2]); return;
      }
      super.postMessage(m, transfer);
    }
    terminate() { T.alive.delete(this.__id); super.terminate(); }
  };
  if (o.draws) { // every draw of the pitch graph: when, and the pitch at the line's end
    const d0 = CanvasRenderingContext2D.prototype.drawImage, mine = new WeakMap(); let tip = null;
    CanvasRenderingContext2D.prototype.drawImage = function (...a) {
      let yes = mine.get(this); if (yes === undefined && this.canvas.isConnected) { yes = !!this.canvas.closest?.("[data-cue=pitch],[data-pitch-trace-box],[data-graph=pitch]"); mine.set(this, yes); }
      if (yes && ref) { tip ??= T.prop("pitchTipRef"); const p = ref.current.at(-1); T.draws.push([epoch(), (tip?.current?.after === p?.time ? tip?.current?.pitch : null) ?? (p?.voiced ? p.pitch : null)]); }
      return d0.apply(this, a);
    };
  }
  if (o.feedRate) {
    const file = fetch("/feed.f32").then((r) => r.arrayBuffer());
    navigator.mediaDevices.getUserMedia = async () => {
      const x = new Float32Array(await file), c = new AudioContext(o.rate ? { sampleRate: o.rate } : {}); await c.resume();
      const out = c.createMediaStreamDestination(), b = c.createBuffer(1, x.length, o.feedRate), s = c.createBufferSource(); b.copyToChannel(x, 0);
      s.buffer = b; s.loop = true; s.connect(out); s.start(c.currentTime + 0.3); window.__mic = c; return out.stream;
    };
  }
}

export async function open(browser, port, o = {}, query = "", size = [1280, 800]) {
  const page = await browser.newPage(); await page.setViewport({ width: size[0], height: size[1] });
  page.log = []; page.on("console", (m) => { if (["error", "warn", "warning"].includes(m.type())) page.log.push(m.text().slice(0, 200)); }); page.on("pageerror", (e) => page.log.push(`pageerror ${e}`));
  try { const c = await page.createCDPSession(); await c.send("Emulation.setFocusEmulationEnabled", { enabled: true }); page.cdp = c; } catch { /* Firefox */ }
  await page.evaluateOnNewDocument(inject, o);
  await page.goto(`http://localhost:${port}/Syrinx/${query}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  return page;
}
export const click = (page, selector, text = "") => page.evaluate((s, t) => { const e = [...document.querySelectorAll(s)].find((x) => x.textContent.includes(t)); e?.click(); return !!e; }, selector, text);
export async function start(page, goal = "exploring") {
  await page.waitForSelector("[data-dialog=direction]", { timeout: 60000 });
  await page.evaluate((d) => document.querySelector(`[role=dialog] input[data-direction="${d}"]`).closest("label").click(), goal); await sleep(200);
  await page.evaluate(() => [...document.querySelectorAll("[role=dialog] button")].find((x) => /Start — allow the microphone|Start practicing/.test(x.textContent)).click());
  await listening(page);
}
export const listening = (page) => page.waitForFunction(() => document.body.innerText.includes("Mic off"), { timeout: 60000 });
export async function settings(page, yes = true) {
  await page.evaluate((y) => document.querySelector(y ? '[aria-label="Settings & Data"]' : '[aria-label="Close settings"]')?.click(), yes);
  await page.waitForFunction((y) => !!document.querySelector("[data-dialog=settings]") === y, { timeout: 10000 }, yes);
}
/** What the page's log has grown by, in pieces small enough for the browser. */
export async function chunksOf(page) {
  const n = await page.evaluate(() => window.__T.chunks.length), out = [];
  for (let i = 0; i < n; i += 100) {
    out.push(...await page.evaluate((a, z) => window.__T.chunks.slice(a, z).map(([t, x]) => { const b = new Uint8Array(x.buffer); let s = ""; for (let k = 0; k < b.length; k += 8192) s += String.fromCharCode(...b.subarray(k, k + 8192)); return [t, btoa(s)]; }), i, i + 100));
  }
  return out.map(([t, s]) => { const b = Buffer.from(s, "base64"); return { t, x: new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }; });
}
