// browser.mjs — the exam's browsers: a server for a built page, a logging proxy, Chrome (or a separate Firefox) with its own fresh profile, and the way to
// a listening page. Only the exact processes started here are ended (CLAUDE.md, hard rule 2).
import http from "node:http";
import net from "node:net";
import { createReadStream, existsSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import puppeteer from "puppeteer-core";
import { probe } from "./probe.js";
import { dropProfile, newProfile } from "../lib/browser-profile.mjs";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"];
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".txt": "text/plain", ".wav": "audio/wav" };

/** A built page (vite's dist) under http://localhost:<port>/Syrinx/; extra(url path) -> another file to send, a function that answers by itself (response), or null. */
export function serve(dist, port, extra = () => null) {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split("?")[0]), f = extra(u) ?? (u.startsWith("/Syrinx/") ? path.join(dist, u.slice(8) || "index.html") : null);
    if (typeof f === "function") { f(r); return; }
    if (!f || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "content-type": MIME[path.extname(f)] ?? "application/octet-stream", "content-length": statSync(f).size, "cache-control": "no-cache", "access-control-allow-origin": "*" }); createReadStream(f).pipe(r);
  });
  return new Promise((ok, bad) => { srv.on("error", bad); srv.listen(port, "127.0.0.1", () => ok(srv)); });
}

/** Everything that leaves a browser goes through here: hosts -> { n, up, down } bytes. */
export function proxy() {
  const hosts = {}, seen = (h) => (hosts[h] ??= { n: 0, up: 0, down: 0 });
  const srv = http.createServer((q, r) => { let h = q.url; try { h = new URL(q.url).host; } catch { /* as is */ } seen(h).n++; r.writeHead(502); r.end(); });
  srv.on("connect", (q, c, head) => {
    const [host, port] = q.url.split(":"), e = seen(host); e.n++;
    const u = net.connect(Number(port), host, () => { c.write("HTTP/1.1 200 OK\r\n\r\n"); if (head.length) u.write(head); u.pipe(c); c.pipe(u); });
    c.on("data", (d) => { e.up += d.length; }); u.on("data", (d) => { e.down += d.length; }); u.on("error", () => c.destroy()); c.on("error", () => u.destroy());
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok({ port: srv.address().port, hosts, close: () => srv.close() })));
}

const running = new Map(); // pid -> profile folder
const end = (pid) => spawnSync("taskkill", ["/F", "/T", "/PID", String(pid)], { stdio: "ignore" });
export function cleanup() { for (const [pid, dir] of running) { end(pid); dropProfile(dir); } running.clear(); }
process.on("exit", cleanup);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(1));
for (const s of ["uncaughtException", "unhandledRejection"]) process.on(s, (e) => { console.error(e); process.exit(1); });

/** Chrome with `wav` as its microphone; from: a profile folder to copy (one that already holds the models), keep: leave the folder. */
export async function chrome({ wav = null, from = null, proxyPort = null, args = [], keep = false } = {}) {
  const exe = CHROME.find(existsSync); if (!exe) throw new Error("no Chrome");
  const dir = newProfile("live-check", { from });
  const b = await puppeteer.launch({
    executablePath: exe, headless: true, userDataDir: dir, protocolTimeout: 180000,
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", ...(wav ? [`--use-file-for-fake-audio-capture=${path.resolve(wav)}%noloop`] : []), ...(proxyPort ? [`--proxy-server=127.0.0.1:${proxyPort}`] : []), "--disable-component-update", ...args],
  });
  const pid = b.process().pid; running.set(pid, dir);
  return { b, pid, dir, close: async () => { await Promise.race([b.close().catch(() => {}), sleep(5000)]); end(pid); running.delete(pid); if (!keep) dropProfile(dir); } };
}

/** The page, listening, with the probe in it. -> page; page.notes = console errors and page errors, page.asked = hosts the page itself asked. */
export async function listen(b, url, { goal = "exploring", size = [1280, 800, 1], probed = true, ls = {}, ...how } = {}) {
  const page = await b.newPage(); await page.setViewport({ width: size[0], height: size[1], deviceScaleFactor: size[2] }); page.notes = []; page.asked = {};
  page.on("console", (m) => { if (m.type() === "error") page.notes.push(`console: ${m.text()}`.slice(0, 300)); }); page.on("pageerror", (e) => page.notes.push(`page: ${e}`.slice(0, 300)));
  page.on("request", (r) => { const u = new URL(r.url()); if (/^http/.test(u.protocol)) page.asked[u.hostname] = (page.asked[u.hostname] ?? 0) + 1; });
  page.on("workercreated", (w) => { try { w.client.send("Network.enable").catch(() => {}); w.client.on("Network.requestWillBeSent", (e) => { const u = new URL(e.request.url); if (/^http/.test(u.protocol)) page.asked[u.hostname] = (page.asked[u.hostname] ?? 0) + 1; }); } catch { /* the worker has gone */ } });
  page.cdp = await page.createCDPSession(); await page.cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  if (probed) await page.evaluateOnNewDocument(probe, { ls, ...how });
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("[data-dialog=direction]", { timeout: 60000 });
  await page.evaluate((d) => { const r = document.querySelector("[role=dialog]"); (r.querySelector(`input[data-direction="${d}"]`) ?? r.querySelector("input[data-direction]")).closest("label").click(); }, goal); await sleep(150);
  await page.evaluate(() => [...document.querySelectorAll("[role=dialog] button")].find((x) => /allow the microphone|Start practicing/.test(x.textContent)).click());
  await page.waitForFunction(() => document.body.innerText.includes("Mic off"), { timeout: 60000 });
  if (probed) await page.evaluate(() => window.__live.start());
  return page;
}
