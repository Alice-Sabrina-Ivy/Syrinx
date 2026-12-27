// training-smoke.mjs — headless check of the Training tab (src/training/) in the BUILT app (dist/, served under /Syrinx/), Chrome's fake microphone playing
// public speech (scripts/cue-strip-smoke-wavs.mjs -> speech-woman.wav). The voice models' host is always blocked: nothing is downloaded, and every host the
// page asks for is listed at the end.
//
//   npm run build && node scripts/training-smoke.mjs [--viewports=p360,phone,p402,landscape,desktop] [--parts=tabs,walk,data] [--wav=<file>] [--out=<dir for pictures>]
//     [--dist=<built page>] [--port=4195]
//
//   tabs   the tab bar with the Resonance lab off (five tabs) and on (six): order, one row, inside the window, 320 px too
//   walk   per window size: the first screen; both doors from beginning to end, everything inside the window and above the practice dock, targets of 44 px,
//          the heading with the focus; "Feels tight?"; another tab and back; the microphone off and on; X. Pictures of every screen with --out.
//   data   results that the lessons of October 2026 left: in the export, named and removed by "Delete all data" (which closes an open visit, in a second tab
//          too), and back once with the import
//
// Process hygiene (CLAUDE.md hard rule 2): a Chrome of its own with a profile per run; only its PID is ended, and the profile is removed.

import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { dropProfile, newProfile } from "./lib/browser-profile.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const PARTS = new Set(arg("parts", "tabs,walk,data").split(",").filter(Boolean));
const VIEWPORT_LIST = arg("viewports", "p360,phone,p402,landscape,desktop").split(",").filter(Boolean);
const DIST = path.resolve(repo, arg("dist", "dist")), OUT = arg("out", ""), PORT = Number(arg("port", "4195"));
const WAV = path.resolve(repo, arg("wav", "build/cue-strip-smoke/speech-woman.wav"));
const CHROME = arg("chrome", "") || ["C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
if (!CHROME || !existsSync(WAV)) { console.error("need Chrome and the speech WAV (node scripts/cue-strip-smoke-wavs.mjs)"); process.exit(2); }
if (!existsSync(path.join(DIST, "index.html"))) { console.error("need a build (npm run build)"); process.exit(2); }
if (OUT) mkdirSync(OUT, { recursive: true });

const VIEWPORTS = {
  p360: { width: 360, height: 690, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  p402: { width: 402, height: 750, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  phone: { width: 448, height: 890, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  landscape: { width: 890, height: 360, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  desktop: { width: 1280, height: 800, deviceScaleFactor: 1 },
};

// ---------------------------------------------------------------- processes

let browser = null;
let profile = null;
let httpServer = null;
function closeBrowserHard() {
  const pid = browser?.process?.()?.pid;
  if (pid) { try { execFileSync("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore" }); } catch { /* closed */ } }
  browser = null;
  if (profile) { dropProfile(profile); profile = null; }
}
function cleanup() { closeBrowserHard(); try { httpServer?.close(); } catch { /* closed */ } }
process.on("exit", cleanup);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { cleanup(); process.exit(1); });
process.on("uncaughtException", (e) => { console.error(e); cleanup(); process.exit(1); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
let scope = "";
const check = (name, ok, detail = "") => {
  results.push({ name: `[${scope}] ${name}`, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  [${scope}] ${name}${detail ? `  (${detail})` : ""}`);
};

const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".wasm": "application/wasm", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".onnx": "application/octet-stream" };
function startStatic() {
  const root = DIST;
  httpServer = createServer((req, res) => {
    const u = new URL(req.url, "http://x");
    const p = decodeURIComponent(u.pathname.replace(/^\/Syrinx\/?/, "/"));
    let f = path.join(root, p);
    if (!f.startsWith(root)) { res.writeHead(403); res.end(); return; }
    if (!existsSync(f) || statSync(f).isDirectory()) f = path.join(root, "index.html");
    res.writeHead(200, { "Content-Type": MIME[path.extname(f)] ?? "application/octet-stream", "Cache-Control": "no-store" });
    res.end(readFileSync(f));
  });
  return new Promise((r) => httpServer.listen(PORT, "127.0.0.1", r));
}

const hosts = new Set(); // everything the pages asked for
async function launch() {
  if (browser) { await browser.close().catch(() => {}); closeBrowserHard(); }
  profile = newProfile("training-smoke");
  browser = await puppeteer.launch({
    executablePath: CHROME, headless: true, userDataDir: profile,
    args: ["--mute-audio", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${WAV}`, "--autoplay-policy=no-user-gesture-required",
      '--host-resolver-rules=MAP huggingface.co 0.0.0.0, MAP *.huggingface.co 0.0.0.0, MAP *.hf.co 0.0.0.0'],
  });
}

async function open(viewport) {
  const page = await browser.newPage();
  await page.setViewport(VIEWPORTS[viewport]);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_|model|network/i.test(m.text())) errors.push(m.text()); }); // (the blocked models)
  page.on("request", (r) => { if (/^https?:/.test(r.url())) hosts.add(new URL(r.url()).host); });
  const cdp = await page.createCDPSession();
  await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }]);
  await page.goto(`http://localhost:${PORT}/Syrinx/`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.bringToFront();
  return { page, errors };
}

const clickText = (page, texts, sel = "button") => page.evaluate((ts, sel) => {
  const b = [...document.querySelectorAll(sel)].find((x) => ts.some((t) => x.textContent.trim() === t || x.textContent.trim().includes(t)));
  if (b) b.click();
  return !!b;
}, texts, sel);
const clickSel = (page, sel) => page.evaluate((sel) => { const b = document.querySelector(sel); if (b) b.click(); return !!b; }, sel);

/** The goal sheet: pick a goal; start the mic or put it off ("Not now"). */
async function answerGoal(page, direction, { start = true } = {}) {
  await page.waitForSelector("[data-dialog=direction]", { timeout: 60000 });
  await page.evaluate(() => document.querySelector("[role=dialog] [data-change-goal]")?.click());
  await sleep(200);
  await page.evaluate((id) => { document.querySelector(`[role=dialog] input[data-direction="${id}"]`)?.closest("label")?.click(); }, direction);
  await sleep(200);
  if (start) {
    await clickText(page, ["Start — allow the microphone", "Start practicing"], "[role=dialog] button");
    await page.waitForFunction(() => document.body.innerText.includes("Mic off"), { timeout: 30000 });
  } else {
    await clickText(page, ["Not now"], "[role=dialog] button");
    await page.waitForFunction(() => !document.querySelector("[data-dialog=direction]"), { timeout: 10000 });
  }
}
async function setLab(page, on) {
  await clickSel(page, 'button[aria-label="Settings & Data"]');
  await page.waitForSelector("[data-settings-lab-switch]", { timeout: 10000 });
  const was = await page.evaluate(() => document.querySelector("[data-settings-lab-switch]").getAttribute("aria-checked") === "true");
  if (was !== on) await clickSel(page, "[data-settings-lab-switch]");
  await sleep(200);
  await clickText(page, ["Done"]);
  await sleep(300);
}
const openTab = async (page, label) => { await clickText(page, [label], "nav button"); await sleep(300); };
const tabBar = (page) => page.evaluate(() => {
  const nav = document.querySelector("nav");
  const bs = [...nav.querySelectorAll("button")];
  const r = bs.map((b) => b.getBoundingClientRect());
  return { labels: bs.map((b) => b.textContent.trim()), oneRow: r.every((x) => Math.abs(x.top - r[0].top) < 0.5),
    left: +Math.min(...r.map((x) => x.left)).toFixed(1), right: +Math.max(...r.map((x) => x.right)).toFixed(1),
    minW: +Math.min(...r.map((x) => x.width)).toFixed(1), minH: +Math.min(...r.map((x) => x.height)).toFixed(1),
    navOverflow: nav.scrollWidth > nav.clientWidth + 0.5, innerW: innerWidth, docW: document.documentElement.scrollWidth,
    navLeft: nav.getBoundingClientRect().left, navRight: nav.getBoundingClientRect().right };
});
// Six tabs (the lab on) below ~440 px: the row scrolls inside itself — one row, no page
// scroll, and scrolled to its end the last tab is fully inside the nav.
const scrollsToLast = (page) => page.evaluate(() => {
  const nav = document.querySelector("nav");
  nav.scrollLeft = nav.scrollWidth;
  const last = [...nav.querySelectorAll("button")].at(-1).getBoundingClientRect();
  const n = nav.getBoundingClientRect();
  const ok = last.right <= n.right + 0.5 && last.left >= n.left - 0.5;
  nav.scrollLeft = 0;
  return ok;
});
const TABS = ["Dashboard", "Training", "Pitch & Resonance", "History", "Voice Shaper", "Resonance lab"];
const TABS_NO_LAB = TABS.slice(0, 5);

// ---------------------------------------------------------------- parts

async function partTabs(v) {
  scope = `tabs ${v}`;
  await launch();
  const { page, errors } = await open(v);
  await answerGoal(page, "feminine");
  await setLab(page, false);
  const t5 = await tabBar(page);
  check("lab off: Dashboard, Training, Pitch & Resonance, History, Voice Shaper", JSON.stringify(t5.labels) === JSON.stringify(TABS_NO_LAB), t5.labels.join(" | "));
  check("lab off: one row, inside the viewport, no overflow; tabs >= 24 x 24", t5.oneRow && t5.left >= -0.5 && t5.right <= t5.innerW + 0.5 && !t5.navOverflow && t5.docW <= t5.innerW && t5.minW >= 24 && t5.minH >= 24, JSON.stringify(t5));
  await setLab(page, true);
  const t6 = await tabBar(page);
  check("lab on: six tabs in order", JSON.stringify(t6.labels) === JSON.stringify(TABS), t6.labels.join(" | "));
  if (VIEWPORTS[v].width >= 440) {
    check("lab on: one row, inside the viewport, no overflow; tabs >= 24 x 24", t6.oneRow && t6.left >= -0.5 && t6.right <= t6.innerW + 0.5 && !t6.navOverflow && t6.docW <= t6.innerW && t6.minW >= 24 && t6.minH >= 24, JSON.stringify(t6));
  } else {
    check("lab on, narrow: one row that scrolls inside itself to the last tab, no page scroll; tabs >= 24 x 24",
      t6.oneRow && t6.docW <= t6.innerW && t6.minW >= 24 && t6.minH >= 24 && (await scrollsToLast(page)), JSON.stringify(t6));
    await clickText(page, ["Resonance lab"], "nav button");
    await sleep(600);
    const lab = await page.evaluate(() => { const b = [...document.querySelectorAll("nav button")].at(-1).getBoundingClientRect(); const n = document.querySelector("nav").getBoundingClientRect(); return b.right <= n.right + 0.5 && b.left >= n.left - 0.5; });
    check("lab on, narrow: selecting the last tab scrolls it into view", lab);
    await openTab(page, "Dashboard");
  }
  if (v === VIEWPORT_LIST[0] && VIEWPORTS[v].width > 320) {
    await page.setViewport({ ...VIEWPORTS[v], width: 320 });
    await sleep(300);
    const t320 = await tabBar(page);
    check("320 px, lab on: six tabs on one row that scrolls inside itself, no page scroll", t320.oneRow && t320.docW <= t320.innerW && t320.minW >= 24 && t320.minH >= 24 && (await scrollsToLast(page)), JSON.stringify(t320));
    await setLab(page, false);
    const t320b = await tabBar(page);
    check("320 px, lab off: five tabs on one row inside the viewport", t320b.oneRow && t320b.left >= -0.5 && t320b.right <= t320b.innerW + 0.5 && !t320b.navOverflow, JSON.stringify(t320b));
  }
  await setLab(page, false);
  check("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await page.close();
}

const at = (page) => page.evaluate(() => document.querySelector("[data-training]")?.dataset.training ?? null);
const reach = (page, part) => page.waitForFunction((p) => document.querySelector("[data-training]")?.dataset.training === p, { timeout: 15000 }, part).then(() => true, () => false);
/** what the eye and the finger meet on this screen -> what is wrong with it */
const wrong = (page) => page.evaluate(() => {
  const root = document.querySelector("[data-training]"), dock = document.querySelector("[data-dock-slot]")?.getBoundingClientRect(), end = dock?.height > 0 ? dock.top : innerHeight, out = [];
  if (document.documentElement.scrollWidth > innerWidth) out.push(`page ${document.documentElement.scrollWidth} px wide`);
  const body = root.querySelector(".tr-body"), box = body.getBoundingClientRect();
  if (body.scrollWidth > body.clientWidth) out.push("the middle scrolls sideways");
  const whole = getComputedStyle(root).overflowY === "auto"; // a low window: the screen scrolls as one piece
  if (!whole && box.height < 90) out.push(`the middle is ${box.height.toFixed(0)} px high`);
  if (whole && root.getBoundingClientRect().bottom > end + 0.5) out.push("the screen ends under the dock");
  for (const e of whole ? [] : root.querySelectorAll(":scope > *")) { const r = e.getBoundingClientRect(); if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.bottom > end + 0.5) out.push(`${e.className} ends at ${r.right.toFixed(0)}, ${r.bottom.toFixed(0)} of ${innerWidth}, ${end.toFixed(0)}`); }
  for (const b of root.querySelectorAll("button")) { const r = b.getBoundingClientRect(); if (r.width < 43.5 || r.height < 43.5) out.push(`"${b.textContent || b.ariaLabel}" ${r.width.toFixed(0)} x ${r.height.toFixed(0)}`); }
  return out.join("; ");
});
const focus = (page) => page.evaluate(() => { const e = document.activeElement; return e === document.body ? "body" : `${e.tagName}${e.closest("[data-training]") ? " in" : ""}`; });
const doors = { first: ["talk", "sentence", "which", "mouth", "tries", "feel", "came", "own", "end"], second: ["voices", "apart", "own", "end"] };

async function partWalk(v) {
  scope = `walk ${v}`;
  await launch();
  const { page, errors } = await open(v), shot = async (name) => { if (OUT) { await sleep(150); await page.screenshot({ path: path.join(OUT, `${v}-${name}.png`) }); } };
  await answerGoal(page, "feminine", { start: false });
  await openTab(page, "Training");
  await page.waitForSelector("[data-training=start]", { timeout: 30000 });
  check("the first screen, microphone off", !(await wrong(page)), await wrong(page)); await shot("start");
  check("...opening the tab does not take the focus", !(await focus(page)).endsWith(" in"), await focus(page));
  await clickSel(page, "[data-training-start]");
  await page.waitForFunction(() => document.body.innerText.includes("Mic off"), { timeout: 30000 });
  check("Start turns the microphone on and begins", await reach(page, "talk"));
  const seen = [], bad = [], unfocused = [];
  for (const part of doors.first) { // (the sentence goes on by itself)
    if (!(await reach(page, part))) { bad.push(`${part} did not come, ${await at(page)} stands`); break; }
    seen.push(part); await sleep(250);
    const w = await wrong(page); if (w) bad.push(`${part}: ${w}`);
    if ((await focus(page)) !== "H2 in") unfocused.push(`${part}: ${await focus(page)}`);
    await shot(part);
    if (part === "sentence") {
      await clickSel(page, "[data-training-tight]"); await page.waitForSelector("dialog[open]"); await sleep(200);
      const d = await page.evaluate(() => { const r = document.querySelector("dialog").getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 0.5 && r.top >= 0; }); await shot("rest");
      await page.keyboard.press("Escape"); await sleep(200);
      check("\"Feels tight?\" lies over the screen; Escape goes back to it", d && (await at(page)) === "sentence" && !(await page.$("dialog")), await at(page));
      await openTab(page, "History"); await openTab(page, "Training"); check("another tab and back: the same place", (await at(page)) === "sentence");
      await clickText(page, ["Mic off"]); await page.waitForSelector("[data-training-mic]", { timeout: 10000 }); const off = await wrong(page); await shot("mic-off");
      await clickSel(page, "[data-training-mic]"); await page.waitForSelector("[data-training-done]", { timeout: 30000 });
      check("the microphone off and on again: the same place, and nothing out of the window meanwhile", (await at(page)) === "sentence" && !off, off);
    }
    if (part === "which") {
      const ready = await page.waitForFunction(() => { const b = [...document.querySelectorAll(".tr-play")]; return b.length === 4 && b.every((x) => !x.disabled); }, { timeout: 30000 }).then(() => true, () => false); await shot("which-made");
      const says = () => page.evaluate(() => [...document.querySelectorAll(".tr-play")].map((b) => (b.ariaLabel.startsWith("Stop") ? 1 : 0)).join(""));
      await clickSel(page, "[data-training-row=little] .tr-play"); await sleep(200); const one = await says(); await clickSel(page, "[data-training-row=lot] .tr-play"); await sleep(200); const two = await says(); await sleep(4500);
      check("the versions come; one plays at a time, and ends", ready && one === "0100" && two === "0001" && (await says()) === "0000", `${ready} ${one} ${two} ${await says()}`);
      await clickSel(page, "[data-training-row=more] .tr-name");
    }
    if (part !== "sentence") await clickSel(page, (await page.$("[data-training-done]")) ? "[data-training-done]" : "[data-training-next]");
  }
  check("the first door, from beginning to end", seen.join() === doors.first.join() && (await reach(page, "start")), seen.join());
  check("...every screen inside the window, above the dock, its buttons 44 px", bad.length === 0, bad.join(" | "));
  check("...its heading has the focus", unfocused.length === 0, unfocused.join(" | "));
  await clickSel(page, "[data-training-second]"); const two = [];
  for (const part of doors.second) { if (!(await reach(page, part))) break; two.push(part); await sleep(150); const w = await wrong(page); if (w) two.push(w); await clickSel(page, "[data-training-next]"); }
  check("the second door", two.join() === doors.second.join() && (await reach(page, "start")), two.join());
  await clickSel(page, "[data-training-change]"); await sleep(100); await clickText(page, ["More masculine"], "[data-training] button"); await sleep(200);
  check("the goal, changed here", (await page.evaluate(() => document.querySelector(".tr-goal").textContent)) === "more masculine");
  await clickSel(page, "[data-training-start]"); await reach(page, "talk"); await clickSel(page, "[data-training-close]");
  check("X ends the visit", await reach(page, "start"));
  check("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await page.close();
}

const rowsOf = (page, add = null) => page.evaluate((add) => new Promise((ok, no) => {
  const open = indexedDB.open("syrinx");
  open.onerror = () => no(open.error);
  open.onsuccess = () => {
    const t = open.result.transaction("exerciseResults", add ? "readwrite" : "readonly"), store = t.objectStore("exerciseResults");
    for (const row of add ?? []) store.add(row);
    const all = store.getAll(); t.oncomplete = () => { open.result.close(); ok(all.result); }; t.onerror = () => no(t.error);
  };
}), add);

async function partData(v) {
  scope = `data ${v}`;
  await launch();
  const { page, errors } = await open(v);
  await answerGoal(page, "feminine", { start: false });
  await page.evaluate(() => { HTMLAnchorElement.prototype.click = function () { fetch(this.href).then((r) => r.text()).then((t) => { window.exported = t; }); }; }); // the export stays in the page
  const row = (exerciseId, startedAt, feel, results) => ({ exerciseId, startedAt, endedAt: startedAt + 60000, direction: "feminine", sessionId: null, feel, results });
  const old = [row("W1", 1792000000000, "easy", {}), row("P6", 1792000100000, "strained", { levelHz: 172.5, inBandPct: 64, voicedS: 21.3 })], brief = (rows) => rows?.map((r) => `${r.exerciseId} ${r.feel} ${r.results.levelHz ?? ""}`).join();
  await rowsOf(page, old); await openTab(page, "Training"); await clickSel(page, "[data-training-start]"); await reach(page, "talk");
  const settings = async () => { await clickSel(page, 'button[aria-label="Settings & Data"]'); await page.waitForSelector("[data-settings-delete]", { timeout: 10000 }); };
  const said = () => page.evaluate(() => document.querySelector("[data-settings-status]")?.innerText ?? ""), until = async (re) => { for (let i = 0; i < 100 && !re.test(await said()); i++) await sleep(50); return said(); };
  await settings(); await clickSel(page, "[data-settings-delete]"); await page.waitForSelector("[data-settings-delete-everything]"); await sleep(200);
  const words = await page.evaluate(() => document.querySelector("#settings-delete-text").innerText); check("Delete all data names the exercise results", words.includes(", your exercise results and your settings"), words);
  await page.evaluate(() => [...document.querySelectorAll("[data-settings-delete-confirm] button")].find((b) => /^Export/.test(b.textContent)).click());
  await page.waitForFunction(() => window.exported, { timeout: 15000 });
  const file = await page.evaluate(() => window.exported); check("both are in the export", brief(JSON.parse(file).exerciseResults) === brief(old), brief(JSON.parse(file).exerciseResults));
  const other = await open(v); await answerGoal(other.page, "feminine", { start: false }); await openTab(other.page, "Training"); await clickSel(other.page, "[data-training-second]"); await reach(other.page, "voices");
  await page.bringToFront(); await clickSel(page, "[data-settings-delete-everything]"); const gone = await until(/All data deleted|couldn't/); await sleep(500);
  check("deleted: no row is left, the open visit is closed", gone === "All data deleted" && (await rowsOf(page)).length === 0 && (await at(page)) === "start", `${gone} ${await at(page)}`);
  check("...in the other tab too", (await at(other.page)) === "start", await at(other.page)); await other.page.close();
  for (const [n, want] of [["", /2 exercise results/], [" again", /^Imported 0 sessions/]]) {
    await page.evaluate((text) => { const i = document.querySelector('input[type="file"]'), d = new DataTransfer(); d.items.add(new File([text], "syrinx.json", { type: "application/json" })); i.files = d.files; i.dispatchEvent(new Event("change", { bubbles: true })); }, file);
    const line = await until(want), back = await rowsOf(page); check(`the file imported${n}: each row there once`, want.test(line) && brief(back) === brief(old), `${line} ${back.length}`);
    await sleep(6500); // the message before goes after 6 s
  }
  check("no page errors", errors.length === 0 && other.errors.length === 0, [...errors, ...other.errors].slice(0, 3).join(" | "));
  await page.close();
}

// ---------------------------------------------------------------- run

await startStatic();
try {
  for (const v of VIEWPORT_LIST) { if (PARTS.has("tabs")) await partTabs(v); if (PARTS.has("walk")) await partWalk(v); }
  if (PARTS.has("data")) await partData(VIEWPORT_LIST[0]);
} finally {
  if (browser) await browser.close().catch(() => {});
  cleanup();
}
console.log(`\nhosts asked for (the models' is blocked): ${[...hosts].join(", ")}`);
const failed = results.filter((r) => !r.ok);
console.log(`${results.length - failed.length} passed, ${failed.length} failed`);
for (const f of failed) console.log(`  FAIL ${f.name}${f.detail ? `  (${f.detail})` : ""}`);
process.exit(failed.length ? 1 : 0);
