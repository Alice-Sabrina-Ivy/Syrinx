// training-smoke.mjs — headless check of the Training tab (src/training/) in the BUILT app (dist/, served under /Syrinx/), Chrome's fake microphone playing
// public speech (scripts/cue-strip-smoke-wavs.mjs -> speech-woman.wav). The voice models' host is always blocked: nothing is downloaded, and every host the
// page asks for is listed at the end. So the voice detector is missing, and with it the pitch network: --profile, one that already holds the models for
// localhost:<port>, runs the walk with them.
//
//   npm run build && node scripts/training-smoke.mjs [--viewports=p360,phone,p402,landscape,desktop] [--parts=tabs,walk,tight,second,keys,data,chunk] [--walks=phone] [--wav=<file>]
//     [--out=<dir for pictures>] [--dist=<built page>] [--port=4195] [--profile=<browser profile to copy>]
//
//   tabs   per window size: the tab bar with the Resonance lab off (five tabs) and on (six): order, one row, inside the window, 320 px too
//   walk   per size of --walks: the first visit from beginning to end as somebody would walk it, talking all the time; everything inside the window and above the
//          practice dock, targets of 44 px, the heading with the focus; "Tight or stuck?"; another tab and back; the microphone off and on
//   tight  the way of somebody whom it feels tight, for the masculine goal: the page left in the middle of an example, which then waits for a tap; only the first words, no third group
//   second the second voice's door, a change of the goal, X (which asks once there is a recording)
//   keys   a visit with the keyboard alone, 1280 x 800: every step reached with Tab, the sliders and the line of one's own words with the arrow keys
//   (a minute each; every screen in every state, size and goal: scripts/training-gallery.mjs)
//   data   results that the lessons of October 2026 left: in the export, named and removed by "Delete all data" (which closes an open visit, in a second tab
//          too), and back once with the import
//   chunk  the part of the page behind Training, or Voice Shaper, cannot be fetched: said in the tab, the rest of the page goes on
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
const PARTS = new Set(arg("parts", "tabs,walk,tight,second,keys,data,chunk").split(",").filter(Boolean));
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
  profile = newProfile("training-smoke", { from: arg("profile", "") || null });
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
  const all = root.querySelector(".tr-body"), body = getComputedStyle(all).display === "contents" ? root.querySelector(".tr-pic") ?? root.querySelector(".tr-words") : all, box = body.getBoundingClientRect(); // (a wide window: beside each other)
  if (body.scrollWidth > body.clientWidth) out.push("the middle scrolls sideways");
  const whole = getComputedStyle(root).overflowY === "auto"; // a low window: the screen scrolls as one piece
  if (!whole && body === all && box.height < 90) out.push(`the middle is ${box.height.toFixed(0)} px high`);
  if (whole && root.getBoundingClientRect().bottom > end + 0.5) out.push("the screen ends under the dock");
  for (const e of whole ? [] : root.querySelectorAll(":scope > *")) { const r = e.getBoundingClientRect(); if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.bottom > end + 0.5) out.push(`${e.className} ends at ${r.right.toFixed(0)}, ${r.bottom.toFixed(0)} of ${innerWidth}, ${end.toFixed(0)}`); }
  for (const b of root.querySelectorAll("button")) { const r = b.getBoundingClientRect(); if (r.width < 43.5 || r.height < 43.5) out.push(`"${b.textContent || b.ariaLabel}" ${r.width.toFixed(0)} x ${r.height.toFixed(0)}`); }
  return out.join("; ");
});
const focus = (page) => page.evaluate(() => { const e = document.activeElement; return e === document.body ? "body" : `${e.tagName}${e.closest("[data-training]") ? " in" : ""}`; });
const sel = (page, css) => page.waitForSelector(css, { timeout: 30000 }).then(() => true, () => false);
const text = (page, css) => page.evaluate((c) => document.querySelector(c)?.textContent ?? "", css);
const YOU = ".tr-turn[data-who=you]", HEAR = ".tr-turn[data-who=hear]";
/** the tallest bar of the wave within ms, as a share of its height */
const wave = (page, ms) => page.evaluate((ms) => new Promise((ok) => {
  const end = performance.now() + ms; let most = 0;
  (function look() { for (const b of document.querySelectorAll(".tr-wave i")) most = Math.max(most, Number(/scaleY\(([\d.]+)/.exec(b.style.transform)?.[1] ?? 0)); if (performance.now() < end) requestAnimationFrame(look); else ok(most); })();
}), ms);
/** Talk for a while, then Done. -> did the page show that it hears? */
async function speak(page, ms = 2600) { if (!(await sel(page, YOU))) return 0; const most = (await page.$(".tr-wave")) ? await wave(page, ms) : (await sleep(ms), 1); await ends(page); return most; }
/** Done; where there are lines to read, line by line to the last one (for half a second a new line takes no press) */
async function ends(page) { while (await page.$("[data-training-line]")) { await clickSel(page, "[data-training-line]"); await sleep(560); } await clickSel(page, "[data-training-done]"); }

const hide = (page, h) => page.evaluate((h) => { Object.defineProperty(document, "hidden", { configurable: true, get: () => h }); document.dispatchEvent(new Event("visibilitychange")); }, h);
/** Somebody leaves the page while it wants to play the example, and comes back: it waits for a tap. */
async function leaves(page) { await sel(page, HEAR); await hide(page, true); const waits = await sel(page, "[data-training-play]"); await hide(page, false); return waits; }

async function visitOf(v, name) {
  scope = `${name} ${v}`;
  await launch();
  const { page, errors } = await open(v), seen = [], bad = [], unfocused = [], shot = async (n) => { if (OUT) { await sleep(400); await page.screenshot({ path: path.join(OUT, `${name}-${v}-${n}.png`) }); } };
  /** a screen has come: is everything on it in its place, and the focus on its heading? */
  const look = async (part, n = part) => {
    if (!(await reach(page, part))) { bad.push(`${n} did not come, ${await at(page)} stands`); throw new Error(`${n} did not come, ${await at(page)} stands`); }
    seen.push(part); await sleep(450); const w = await wrong(page); if (w) bad.push(`${n}: ${w}`); if ((await focus(page)) !== "H2 in") unfocused.push(`${n}: ${await focus(page)}`); await shot(n);
  };
  const next = () => clickSel(page, "[data-training-next]");
  const over = async () => {
    check("...every screen inside the window, above the dock, its buttons 44 px", bad.length === 0, bad.join(" | ")); check("...its heading has the focus", unfocused.length === 0, unfocused.join(" | "));
    check("no page errors", errors.length === 0, errors.slice(0, 3).join(" | ")); await page.close();
  };
  return { page, seen, look, next, over, shot };
}
const start = async (page, goal) => { await answerGoal(page, goal, { start: false }); await openTab(page, "Training"); await page.waitForSelector("[data-training=start]", { timeout: 30000 }); };
/** the first lines, both sentences and the choice, as every first visit begins; whole: the lines until they are over by themselves, or by hand after a few seconds */
async function begin({ page, look, next }, { whole = false, onSentence = async () => {} } = {}) {
  await look("talk"); const line = () => text(page, ".tr-say"), one = await line(), listens = !whole || await page.waitForFunction(() => /^2/.test(document.querySelector(".tr-pips")?.textContent), { timeout: 40000 }).then(async () => (await line()) !== one && (await text(page, ".tr-was")) === one, () => false);
  if (whole) await page.waitForSelector("[data-training-next]", { timeout: 125000 }); else { await sleep(2500); await ends(page); }
  await sel(page, "[data-training-next]"); const says = await text(page, ".tr-words h2"); await next(); await look("sentence"); await onSentence();
  const heard = [await speak(page)]; await page.waitForFunction(() => /^2/.test(document.querySelector(".tr-pips")?.textContent), { timeout: 20000 }).catch(() => {}); heard.push(await speak(page)); if (await third(page)) heard.push(await speak(page)); await look("which");
  return { listens, says, heard };
}
/** Were the two far apart? They are cut out of running speech here, so the page may ask for the sentence once more. */
const third = async (page) => { await page.waitForFunction(() => /^3/.test(document.querySelector(".tr-pips")?.textContent) || document.querySelector("[data-training=which]"), { timeout: 20000 }).catch(() => {}); const asks = (await at(page)) === "sentence"; if (asks) console.log(`      [${scope}] once more: ${await text(page, ".tr-words .tr-p")}`); return asks; };
const made = (page, n) => page.waitForFunction((n) => { const b = [...document.querySelectorAll(".tr-play")]; return b.length === n && b.every((x) => !x.disabled); }, { timeout: 40000 }, n).then(() => true, () => false);

async function partWalk(v) {
  const visit = await visitOf(v, "walk"), { page, seen, look, next, over, shot } = visit; await start(page, "feminine");
  check("the first screen, microphone off", !(await wrong(page)), await wrong(page)); await shot("start"); check("...opening the tab does not take the focus", !(await focus(page)).endsWith(" in"), await focus(page));
  await clickSel(page, "[data-training-sure]"); check("how sure is this?", await sel(page, "dialog[open] .tr-sure li")); await page.keyboard.press("Escape"); await sleep(200);
  await clickSel(page, "[data-training-start]"); await page.waitForFunction(() => document.body.innerText.includes("Mic off"), { timeout: 30000 });
  const first = await begin(visit, { whole: true, onSentence: async () => {
    await clickSel(page, "[data-training-tight]"); await page.waitForSelector("dialog[open]"); await sleep(350);
    const d = await page.evaluate(() => { const r = document.querySelector("dialog").getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 0.5 && r.top >= 0; }); await shot("rest");
    await page.keyboard.press("Escape"); await sleep(200); check("\"Tight or stuck?\" lies over the screen; Escape goes back to it", d && (await at(page)) === "sentence" && !(await page.$("dialog")), await at(page));
    await openTab(page, "History"); await openTab(page, "Training"); check("another tab and back: the same place", (await at(page)) === "sentence");
    await clickText(page, ["Mic off"]); await page.waitForSelector("[data-training-mic]", { timeout: 10000 }); const off = await wrong(page); await shot("mic-off");
    await clickSel(page, "[data-training-mic]"); await page.waitForSelector("[data-training-done]", { timeout: 30000 }); check("the microphone off and on again: the same place, and nothing out of the window meanwhile", (await at(page)) === "sentence" && !off, off);
  } });
  check("the next line comes by itself, the one before stands small above it; then where the voice lies", first.listens && /\d+ Hz/.test(first.says), first.says); check("...and moves the wave", first.heard.every((h) => h > 0.2), first.heard.join());
  const ready = await made(page, 4), says = () => page.evaluate(() => [...document.querySelectorAll(".tr-play")].map((b) => (b.dataset.on ? 1 : 0)).join("")); await shot("which-made");
  const shut = await page.$eval("[data-training-next]", (b) => b.disabled); await clickSel(page, "[data-training-row=little] .tr-play"); await sleep(250); const one = await says(); await clickSel(page, "[data-training-row=more] .tr-play"); await sleep(250); const two = await says();
  check("the versions come; one plays at a time, and playing one chooses it", ready && shut && one === "0100" && two === "0010" && (await page.$eval("[data-training-row=more]", (e) => e.dataset.chosen === "true")) && !(await page.$eval("[data-training-next]", (b) => b.disabled)), `${ready} ${one} ${two}`);
  await clickSel(page, "[data-training-set]"); await sleep(400); const w = await wrong(page); await shot("set"); await clickSel(page, "[data-training-others]"); await sleep(200); await clickSel(page, "[data-training-row=more] button.tr-pick-tx"); check("set it myself, and back to the others", !w && (await page.$$("[data-training-row]")).length === 3, w); await next();
  await look("mouth"); check("the mouth: a picture that says what it shows, and two sounds to hear", (await page.$eval(".tr-mouth svg", (e) => e.ariaLabel.length > 60 && e.querySelectorAll("path").length > 20)) && await page.waitForFunction(() => [...document.querySelectorAll(".tr-hear")].every((b) => !b.disabled), { timeout: 30000 }).then(() => true, () => false)); await next();
  await look("tries"); const tries = [];
  for (let n = 0; n < 3; n++) { const hears = await sel(page, HEAR), green = await wave(page, 2200), drawn = await page.$("[data-training] :is(canvas, .tr-chart)"); await shot(`tries-hear-${n + 1}`); const you = await speak(page, 2600); tries.push(hears && green > 0.2 && you > 0.2 && !drawn ? "ok" : `${hears} ${green} ${you} ${Boolean(drawn)}`); await sleep(400); }
  check("three times: listen, then one's turn, without a tap, the wave moves in both, nothing is drawn", tries.every((t) => t === "ok"), tries.join(" | "));
  await look("feel"); await clickSel(page, "[data-training-easy]"); await look("came");
  const came = await page.evaluate(() => ({ lines: document.querySelectorAll(".tr-line").length, said: document.querySelector(".tr-words h2").textContent, all: document.querySelector(".tr-screen").textContent, rows: document.querySelectorAll(".tr-sounds .tr-pick").length })), sound = /about the sound, not the pitch/.test(came.all); await clickSel(page, "[data-training-answer=came-not]"); await sleep(200);
  check("beside each other: three sounds, with their lines where the pitch was to change; nothing claimed about the sound; the answer is taken", came.lines === (sound ? 0 : 3) && came.rows === (sound ? 3 : 0) && (await page.$$(".tr-came :is(.tr-hear, .tr-play):not([disabled])")).length === 3 && !/resonance/i.test(came.all) && Boolean(await text(page, ".tr-ask [role=status]")), came.said); await shot("came-answered"); await next();
  await look("own"); await sleep(4500); const none = !(await page.$("[data-training] :is(canvas, .tr-chart)")); await clickSel(page, "[data-training-close]"); const asks = await sel(page, "dialog[open] [data-training-leave]"); await sleep(350); await shot("leave"); await clickSel(page, "[data-training-stay]"); await sleep(300);
  check("X, with recordings: asked first; staying goes on", asks && (await at(page)) === "own" && !(await page.$("dialog"))); await sel(page, YOU); await sleep(4500); await ends(page); await sel(page, ".tr-chart svg"); await sleep(500); await shot("own-after");
  const box = await (await page.$(".tr-seek")).boundingBox(); await page.mouse.click(box.x + box.width * 0.4, box.y + box.height / 2); await sleep(300); check("the last lines: no line of the voice; afterwards all of them, a tap plays that place", none && Boolean(await page.$(sound ? ".tr-bar" : ".tr-line")) && Boolean(await page.$(".tr-cursor")) && !(await wrong(page)), await wrong(page)); await next();
  await look("end"); await clickSel(page, "[data-training-answer=throat-easy]"); await sleep(400); check("the throat, then one thing for outside", (await text(page, ".tr-next")).length > 20 && !(await wrong(page))); await shot("end-easy");
  await page.evaluate(() => document.querySelector('[aria-label="Settings & Data"]').click()); const net = await page.waitForSelector("[data-pitch-net-status]", { timeout: 10000 }).then((e) => e.evaluate((x) => x.dataset.pitchNetStatus)); await page.keyboard.press("Escape"); await sleep(300);
  console.log(`      [walk ${v}] the pitch network: ${net}`); await next();
  check("the first visit, from beginning to end", seen.join() === "talk,sentence,which,mouth,tries,feel,came,own,end" && (await reach(page, "start")), seen.join()); await over();
}

async function partTight(v) {
  const visit = await visitOf(v, "tight"), { page, look, next, over, shot } = visit; await start(page, "masculine"); await clickSel(page, "[data-training-start]"); await begin(visit);
  await made(page, 4); await clickSel(page, "[data-training-row=little] button.tr-pick-tx"); await sleep(100); await next(); await look("mouth"); check("masculine: \"oh\"", /oh/.test(await text(page, ".tr-mouth figcaption"))); await next(); await look("tries");
  const left = await leaves(page); await sleep(2500); check("the page left while it plays, and back: nothing plays by itself, a tap goes on", left && Boolean(await page.$("[data-training-play]")) && (await wave(page, 200)) < 0.1); await clickSel(page, "[data-training-play]"); await speak(page, 2000); await sel(page, HEAR);
  const group = async () => { for (let n = 0; n < 4 && (await at(page)) === "tries"; n++) { await page.waitForFunction((you) => document.querySelector(you) || document.querySelector("[data-training]").dataset.training !== "tries", { timeout: 30000 }, YOU).catch(() => {}); if ((await at(page)) === "tries") await speak(page, 2000); await sleep(1500); } };
  const long = await text(page, ".tr-say"); await clickSel(page, "[data-training-tight]"); await page.waitForSelector("dialog[open]"); await sleep(300); await clickSel(page, "dialog [data-training-again]"); await sleep(500); const short = await text(page, ".tr-say");
  check("tight while copying: go on with only the first words", (await at(page)) === "tries" && long.length > short.length && long.startsWith(short.slice(0, -1)), short); await shot("first-words"); await group(); await look("feel"); await clickSel(page, "[data-training-istight]"); await page.waitForSelector("dialog[open]"); await sleep(300); await shot("tight-again");
  await clickSel(page, "dialog [data-training-again]"); await look("came"); check("tight again: no third group, on to listening", !(await page.$("[data-training-more]"))); await clickSel(page, "[data-training-tight]"); await page.waitForSelector("dialog[open]"); await clickSel(page, "[data-training-stop]"); await look("end");
  await clickSel(page, "[data-training-answer=throat-hurts]"); await sleep(300); check("stopped for today: the end; it hurts: when to see a doctor", /doctor/.test(await text(page, ".tr-end"))); await over();
}

async function partSecond(v) {
  const { page, seen, look, next, over, shot } = await visitOf(v, "second"); await start(page, "feminine"); await clickSel(page, "[data-training-second]"); await look("voices"); await speak(page); await page.waitForFunction(() => /^2/.test(document.querySelector(".tr-pips")?.textContent), { timeout: 20000 }).catch(() => {}); await speak(page);
  await look("apart"); check("both voices beside each other, to see and to hear", (await page.$$(".tr-line")).length === 2 && (await page.$$(".tr-hear:not([disabled])")).length === 2); await next(); await look("own"); await sleep(4500); await ends(page); await sel(page, ".tr-chart svg"); await sleep(400); await shot("own-after"); await next(); await look("end");
  await clickSel(page, "[data-training-close]"); check("the second door, then X", seen.join() === "voices,apart,own,end" && (await reach(page, "start")), seen.join());
  await clickSel(page, "[data-training-change]"); await sleep(100); await clickText(page, ["More masculine"], "[data-training] button"); await sleep(200); check("the goal, changed here", (await text(page, ".tr-goal")) === "more masculine");
  await clickSel(page, "[data-training-start]"); await reach(page, "talk"); await clickSel(page, "[data-training-close]"); check("X ends a visit that has just begun", await reach(page, "start")); await over();
}

async function partKeys() {
  const { page, look, over } = await visitOf("desktop", "keys"), press = (k) => page.keyboard.press(k), missed = [], ringless = [];
  /** Tab until the focus is there, then a key */
  const to = async (css, key = "Enter") => {
    for (let n = 0; n < 40; n++) {
      const [there, ring] = await page.evaluate((c) => { const e = document.activeElement, box = e?.matches?.(".tr-seek-keys") ? e.parentElement : e; return [Boolean(e?.matches?.(c)), box ? getComputedStyle(box).outlineStyle !== "none" : false]; }, css);
      if (there) { if (!ring) ringless.push(css); if (key) await press(key); return; }
      await press("Tab");
    }
    missed.push(css);
  };
  const says = async (key = "Enter", ms = 2600) => { await sel(page, YOU); await sleep(ms); while (await page.$("[data-training-line]")) { await to("[data-training-line]", key); await sleep(560); } await to("[data-training-done]", key); };
  await start(page, "feminine"); await to("[data-training-sure]"); await sel(page, "dialog[open]"); const inside = [];
  for (let n = 0; n < 4; n++) { await press("Tab"); inside.push(await page.evaluate(() => document.activeElement === document.body || Boolean(document.activeElement.closest("dialog")))); }
  await press("Escape"); await sleep(200); check("a sheet keeps the focus and gives it back", inside.every(Boolean) && await page.evaluate(() => document.activeElement.matches("[data-training-sure]")), `${inside}`);
  await page.focus("[data-training-start]"); await press("Tab"); await page.keyboard.down("Shift"); await press("Tab"); await page.keyboard.up("Shift"); await to("[data-training-start]");
  await look("talk"); await says(); await sel(page, "[data-training-next]"); await to("[data-training-next]"); await look("sentence"); await says(); await page.waitForFunction(() => /^2/.test(document.querySelector(".tr-pips")?.textContent), { timeout: 20000 }).catch(() => {}); await says(); if (await third(page)) await says();
  await look("which"); await made(page, 4); await to("[data-training-set]"); await to(".tr-slide input", null); for (let n = 0; n < 3; n++) await press("ArrowRight"); const set = await page.$eval(".tr-slide input", (e) => e.ariaValueText);
  await page.waitForSelector(".tr-set .tr-hear:not([disabled])", { timeout: 20000 }).catch(() => missed.push("a version of what was set")); await press("Tab"); for (let n = 0; n < 5; n++) await press("ArrowRight"); const bright = await page.evaluate(() => document.activeElement.ariaValueText);
  check("the sliders with the arrow keys, said in words", set === "3 semitones higher" && /% brighter$/.test(bright), `${set}, ${bright}`); await page.waitForSelector(".tr-set .tr-hear:not([disabled])", { timeout: 20000 }).catch(() => {}); await to("[data-training-next]");
  await look("mouth"); await to("[data-training-next]"); await look("tries"); if (!(await leaves(page))) missed.push("the page left: a tap"); await to("[data-training-play]"); for (let n = 0; n < 3; n++) { if (n) await sel(page, HEAR); await says("Space"); await sleep(300); }
  await look("feel"); await to("[data-training-easy]"); await look("came"); await to("[data-training-answer=came-yes]", "Space"); await to("[data-training-next]"); await look("own"); await says("Enter", 5000); await sel(page, ".tr-chart svg");
  await to(".tr-seek-keys", null); await press("ArrowRight"); await sleep(300); check("the line of the last lines with the arrow keys", Boolean(await page.$(".tr-cursor"))); await to("[data-training-next]"); await look("end"); await to("[data-training-answer=throat-tired]", "Space"); await to("[data-training-next]");
  check("a whole visit without a pointer", missed.length === 0 && await reach(page, "start"), missed.join(" ")); check("what has the focus is outlined", ringless.length === 0, ringless.join(" ")); await over();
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

async function partChunk() {
  scope = "chunk";
  await launch();
  const { page } = await open("phone"); await answerGoal(page, "feminine");
  await page.setRequestInterception(true); page.on("request", (r) => (/\/(TrainingView|VoiceShaperView)-[^/]*\.js$/.test(r.url()) ? r.abort() : r.continue()));
  for (const tab of ["Training", "Voice Shaper"]) {
    const mark = `[data-load-error="${tab}"]`;
    await clickText(page, [tab], "nav button"); await page.waitForSelector(mark, { timeout: 20000 }).catch(() => {});
    const said = await page.evaluate((m) => ({ text: document.querySelector(m)?.textContent ?? "", tabs: document.querySelectorAll("nav button").length, dock: document.body.innerText.includes("Mic off") }), mark);
    check(`${tab} cannot be fetched: said in the tab, the rest of the page goes on`, said.text === `${tab} could not load. Reload the page to try again.` && said.tabs === 5 && said.dock, JSON.stringify(said));
    await clickText(page, ["Dashboard"], "nav button"); await sleep(300); check("...the Dashboard too", !(await page.$(mark)) && Boolean(await page.$("[data-cue]")));
  }
  await page.close();
}

// ---------------------------------------------------------------- run

await startStatic();
try {
  if (PARTS.has("tabs")) for (const v of VIEWPORT_LIST) await partTabs(v);
  for (const v of arg("walks", "phone").split(",")) for (const [part, run] of [["walk", partWalk], ["tight", partTight], ["second", partSecond]]) if (PARTS.has(part)) await run(v).catch((e) => check("walked to its end", false, e.message.split("\n")[0]));
  if (PARTS.has("keys")) await partKeys().catch((e) => check("walked to its end", false, e.message.split("\n")[0]));
  if (PARTS.has("data")) await partData(VIEWPORT_LIST[0]);
  if (PARTS.has("chunk")) await partChunk().catch((e) => check("walked to its end", false, e.message.split("\n")[0]));
} finally {
  if (browser) await browser.close().catch(() => {});
  cleanup();
}
console.log(`\nhosts asked for (the models' is blocked): ${[...hosts].join(", ")}`);
const failed = results.filter((r) => !r.ok);
console.log(`${results.length - failed.length} passed, ${failed.length} failed`);
for (const f of failed) console.log(`  FAIL ${f.name}${f.detail ? `  (${f.detail})` : ""}`);
process.exit(failed.length ? 1 : 0);
