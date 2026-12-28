// training-gallery.mjs — pictures of every screen of the Training tab in every state, for the eye: the app from the dev server, with made-up voices, made-up
// versions and a finding of choice in the place of mic.js, shaper.js and judge.js (tests/training/made-up.js), so that no state has to be spoken for. Nothing is
// downloaded (the models' host is blocked), nothing sounds.
//
//   node scripts/training-gallery.mjs --out=<dir> [--viewports=phone,p402,p360,desktop,landscape] [--goals=feminine,masculine,androgynous,exploring]
//     [--only=<regular expression on the names>] [--every (each state for every goal, also where the goals do not differ)] [--forced-colors] [--calm] [--text=2 (the browser's own size of text, times 2)] [--port=4896] [--cache=<dir>]
//
// It also measures what the eye misses, and lists it at the end: something cut off or outside the window, a target under 44 px, a page error.
// Process hygiene (CLAUDE.md hard rule 2): a Chrome of its own with a profile per run; only its PID is ended, and the profile is removed.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { createServer } from "vite";
import { dropProfile, newProfile } from "./lib/browser-profile.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("="), has = (k) => process.argv.includes(`--${k}`);
const OUT = path.resolve(arg("out", "build/training-gallery")), PORT = Number(arg("port", "4896")), ONLY = new RegExp(arg("only", "")), TEXT = Number(arg("text", "1"));
const GOALS = arg("goals", "feminine,masculine,androgynous,exploring").split(","), WAV = path.resolve(repo, "build/cue-strip-smoke/silence.wav");
const VIEWPORTS = {
  phone: { width: 448, height: 890, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, p402: { width: 402, height: 750, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  p412: { width: 412, height: 785, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, // between the two: a 412 x 915 phone with the browser's bars
  p360: { width: 360, height: 690, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, desktop: { width: 1280, height: 800, deviceScaleFactor: 1 },
  landscape: { width: 890, height: 360, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, p320: { width: 320, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const SIZES = arg("viewports", "phone,p402,p360,desktop").split(",");
const CHROME = arg("chrome", "") || ["C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
if (!CHROME || !existsSync(WAV)) { console.error("need Chrome and build/cue-strip-smoke/silence.wav (node scripts/cue-strip-smoke-wavs.mjs)"); process.exit(2); }

// globalThis.gallery = { afterTry: "far", ..., problem: "voice", slow: true }
const MADE_UP = {
  "mic.js": `import { fakeTurn } from "/tests/training/made-up.js"; let turn = null;
    const begin = (o) => { turn?.cancel(); return (turn = fakeTurn(o)); };
    export const PAUSE_S = 1.1, VOICE_S = 1.9, PART = 0.75;
    export const listening = () => ({}), missing = (t) => (t.voicedS < 0.5 ? "unheard" : null);
    export const read = ({ voices, maxS = 120 }) => begin({ voicedS: voices.reduce((a, b) => a + b, 0), maxS, lines: voices.length }), sentence = ({ maxS = 12 } = {}) => begin({ voicedS: 2.35, maxS }), cancel = () => { turn?.cancel(); turn = null; };`,
  "shaper.js": `import { fakeVersion } from "/tests/training/made-up.js"; const g = () => globalThis.gallery ?? {};
    export const prepare = () => {}, dispose = () => {};
    export async function versions(take, steps, tell = () => {}) {
      const made = []; if (g().problem) return { versions: made, loud: false, problem: g().problem };
      for (const s of steps) { if (g().slow && made.length > 1) await new Promise(() => {}); made.push(fakeVersion(take, s)); tell(made.at(-1)); }
      return { versions: made, loud: false, problem: null };
    }`,
  "judge.js": `import { example } from "/tests/training/made-up.js"; const say = (fn, key) => example(fn, globalThis.gallery?.[fn] ?? key), mid = ({ pts }) => { const l = pts.map((p) => p.hz).sort((a, b) => a - b); return l[l.length >> 1]; };
    export const pitchOf = (t, up = 0) => (t?.pts.length ? Math.round(mid(t) * 2 ** (up / 12)) : null), clearest = (takes) => takes.at(-1), everyday = (takes) => takes.slice(-2), onceMore = () => Boolean(globalThis.gallery?.onceMore);
    export const usualVoice = () => say("usualVoice", "heard"), afterTry = () => say("afterTry", "fine"), compareTry = (u, e) => say("compareTry", e?.st === 0 ? "nopitch" : "moved");
    export const compareVoices = (a, b) => { const [aHz, bHz] = [a, b].map((t) => pitchOf(t.at(-1))), st = Math.round(Math.abs(24 * Math.log2(bHz / aHz))) / 2; return globalThis.gallery?.compareVoices ? say("compareVoices") : { key: st < 3 ? "close" : "apart", numbers: { aHz, bHz, st } }; };
    export const ownWords = (t) => { const f = say("ownWords", "back"); return f.key === "back" ? { ...f, places: [{ from: t.from + 6.6, to: t.from + 9.8 }] } : f; };`,
};
const madeUp = { name: "made-up", enforce: "pre", load(id) { const f = /src\/training\/(mic|shaper|judge)\.js$/.exec(id.replaceAll("\\", "/")); return f ? MADE_UP[`${f[1]}.js`] : null; } };

let browser = null, profile = null, server = null;
function cleanup() {
  const pid = browser?.process?.()?.pid; browser = null;
  if (pid) { try { execFileSync("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore" }); } catch { /* closed */ } }
  if (profile) { dropProfile(profile); profile = null; }
}
process.on("exit", cleanup);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { cleanup(); process.exit(1); });
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const click = (page, sel) => page.evaluate((s) => { const b = document.querySelector(s); b?.click(); return !!b; }, sel);
const until = (page, sel, timeout = 20000) => page.waitForSelector(sel, { timeout });
/** the page is left for another one, or somebody is back */
const hide = (page, h) => page.evaluate((h) => { Object.defineProperty(document, "hidden", { configurable: true, get: () => h }); document.dispatchEvent(new Event("visibilitychange")); }, h);

// ---------------------------------------------------------------- the states: [name, door, part, what is kept, how the page is set, what happens before the picture]
// kept is written with these, in the page: T(hz, s) a take, V(take, st, pct) a version
const FIRST = "usual: [T(118), T(116)], talk: T(118, 20)";
const STEP = { feminine: "{ st: 2, pct: 8 }", masculine: "{ st: 0, pct: -10 }", androgynous: "{ st: 2, pct: 8 }", exploring: "{ st: 3, pct: 8 }" };
const CHOSEN = { feminine: "chosen: { st: 4, pct: 12 }, chosenName: 'More'", masculine: "chosen: { st: -2, pct: -12 }, chosenName: 'More'", androgynous: "chosen: { st: 2, pct: 8 }, chosenName: 'Some of both'", exploring: "chosen: { st: 3, pct: 8 }, chosenName: 'One'" };
const step = (g, own) => `${FIRST}, ${CHOSEN[g]}, step: ${own ?? STEP[g]}`, tried = (g, own) => `${step(g, own)}, tries: [[T(120), T(126), T(130)]], feel: ["easy"]`;
const F = ["feminine"], ALL = GOALS;
const STATES = [
  ["0-start", ALL, null, "start"], ["0-start-goals", F, null, "start", "", {}, (p) => click(p, "[data-training-change]")],
  ["0-start-sure", ALL, null, "start", "", {}, (p) => click(p, "[data-training-sure]")],
  ["1-talk-first", F, "first", "talk", "", {}, () => sleep(1200)], ["1-talk", F, "first", "talk", "", {}, () => sleep(6300)], ["1-talk-last", F, "first", "talk", "", {}, async (p) => { for (let n = 0; n < 4; n++) { await click(p, "[data-training-line]"); await sleep(560); } }], ["1-talk-after", F, "first", "talk", "talk: T(118, 20)"], ["1-talk-little", F, "first", "talk", "talk: T(118, 1)", { usualVoice: "little" }],
  ["2-sentence", ALL, "first", "sentence", "talk: T(118, 20)", {}, () => sleep(1500)], ["2-sentence-second", F, "first", "sentence", "talk: T(118, 20), usual: [T(118)]", {}, () => sleep(1500)],
  ["2-sentence-apart", F, "first", "sentence", "talk: T(118, 20), usual: [T(118), T(150)], apart: 'asks'", {}, () => sleep(1500)], ["2-sentence-apart-comes", F, "first", "sentence", "talk: T(118, 20), usual: [T(118)]", { onceMore: true, speed: 4 }, async (p) => { await p.waitForFunction(() => /^2 of 3/.test(document.querySelector(".tr-pips").textContent), { polling: 30, timeout: 20000 }); await sleep(400); }],
  ["2-sentence-unheard", F, "first", "sentence", "talk: T(118, 20)", { heard: false, speed: 10 }, () => sleep(1700)], ["2-sentence-lost", F, "first", "sentence", "talk: T(118, 20)", { heard: false, speed: 30 }, (p) => until(p, "[data-training-retry]")],
  ["2-sentence-back", F, "first", "sentence", FIRST],
  ["3-which", ALL, "first", "which", FIRST], ["3-which-making", F, "first", "which", FIRST, { slow: true }],
  ["3-which-chosen", ALL, "first", "which", FIRST, {}, async (p) => { await click(p, "[data-training-row] .tr-play:not([disabled])"); await sleep(900); }],
  ["3-which-set", F, "first", "which", FIRST, {}, (p) => click(p, "[data-training-set]")], ["3-which-short", F, "first", "which", FIRST, { problem: "voice" }], ["3-which-cant", F, "first", "which", FIRST, { problem: "browser" }],
  ["4-mouth", ALL, "first", "mouth", step, {}, () => sleep(2300)], ["4-mouth-relaxed", F, "first", "mouth", step, {}, () => sleep(100)],
  ["5-tries-hear", ALL, "first", "tries", step, {}, async (p) => { await until(p, ".tr-turn[data-who=hear]"); await sleep(1700); }],
  ["5-tries-you", ALL, "first", "tries", step, {}, async (p) => { await until(p, ".tr-turn[data-who=you]"); await sleep(1200); }],
  ["5-tries-breathe", F, "first", "tries", step, {}, async (p) => { await until(p, ".tr-wave[data-who=hear]"); await p.waitForFunction(() => document.querySelector(".tr-turn b").textContent === "Breathe in", { polling: 30, timeout: 20000 }); }],
  ["5-tries-hint", ALL, "first", "tries", (g) => `${step(g)}, tries: [[T(120)]]`, { afterTry: "far", speed: 6 }, async (p) => { await until(p, "[data-training-done]"); await sleep(1500); }],
  ["5-tries-louder", F, "first", "tries", step, { afterTry: "louder", speed: 6 }, async (p) => { await until(p, "[data-training-done]"); await sleep(1500); }],
  ["5-tries-unheard", F, "first", "tries", step, { heard: false, speed: 10 }, async (p) => { await until(p, "[data-training-done]"); await sleep(1500); }],
  ["5-tries-third", ALL, "first", "tries", (g) => `${step(g)}, tries: [[T(120), T(124)]]`, {}, () => sleep(1500)], ["5-tries-left", F, "first", "tries", step, {}, async (p) => { await hide(p, true); await until(p, "[data-training-play]"); await hide(p, false); }],
  ["5-tries-first-words", F, "first", "tries", (g) => `${step(g)}, short: true, tries: [[T(120), T(121), T(121)], []]`, {}, () => sleep(1500)],
  ["6-feel", F, "first", "feel", tried], ["6-feel-tight", F, "first", "feel", tried, {}, (p) => click(p, "[data-training-istight]")], ["6-feel-tight-twice", F, "first", "feel", (g) => `${step(g)}, short: true, tries: [[T(120)], [T(121), T(122)]]`, {}, (p) => click(p, "[data-training-istight]")],
  ["7-came", ALL, "first", "came", tried], ...["same", "beyond", "louder", "unread"].map((k) => [`7-came-${k}`, F, "first", "came", tried, { compareTry: k }]), ["7-came-sound-only", F, "first", "came", (g) => tried(g, "{ st: 0, pct: 10 }")],
  ["7-came-pitch-only", ["androgynous"], "first", "came", (g) => tried(g, "{ st: 3, pct: 0 }")], ["7-came-answer", ALL, "first", "came", (g) => `${tried(g)}, came: "yes"`], ["7-came-cant", ALL, "first", "came", (g) => `${tried(g)}, came: "cant"`], ["7-came-playing", F, "first", "came", tried, {}, async (p) => { await click(p, ".tr-hear[data-kind=example]"); await sleep(1600); }],
  ["7-came-again", F, "first", "came", (g) => `${step(g)}, tries: [[T(119), T(119), T(119)], [T(126), T(130), T(131)]], came: "not"`],
  ["8-own", ALL, "first", "own", step, {}, () => sleep(6300)], ["8-own-free", F, "first", "own", `${FIRST}, step: null`], ["8-own-free-after", F, "first", "own", `${FIRST}, step: null, own: T(128, 20)`], ["8-own-after", ALL, "first", "own", (g) => `${step(g)}, own: T(128, 20)`],
  ["8-own-playing", F, "first", "own", (g) => `${step(g)}, own: T(128, 20)`, {}, async (p) => { await click(p, ".tr-from button"); await sleep(3000); }],
  ["9-end", ALL, "first", "end", tried], ["9-end-easy", ALL, "first", "end", (g) => `${tried(g)}, throat: "easy"`], ["9-end-hi", F, "first", "end", (g) => `${tried(g, "{ st: 3, pct: 0 }")}, throat: "easy"`], ["9-end-ear", F, "first", "end", `${FIRST}, step: null, throat: "easy"`],
  ["9-end-tired", F, "first", "end", (g) => `${tried(g)}, throat: "tired"`], ["9-end-hurts", F, "first", "end", (g) => `${tried(g)}, throat: "hurts"`],
  ["s1-voices", F, "second", "voices", "", {}, () => sleep(1500)], ["s1-voices-trained", F, "second", "voices", "a: [T(118)]", {}, () => sleep(1500)], ["s1-voices-back", F, "second", "voices", "a: [T(118)], b: [T(178)]"],
  ["s2-apart", F, "second", "apart", "a: [T(118)], b: [T(178)]"], ...[["low", 178, 118], ["near", 118, 148], ["little", 118, 136], ["close", 118, 121]].map(([n, a, b]) => [`s2-apart-${n}`, F, "second", "apart", `a: [T(${a})], b: [T(${b})]`]), ["s2-apart-unread", F, "second", "apart", "a: [T(118)], b: [T(150)]", { compareVoices: "unread" }],
  ["s3-own", F, "second", "own", "a: [T(118)], b: [T(178)]", {}, () => sleep(3000)], ["s3-own-after", F, "second", "own", "a: [T(118)], b: [T(178)], own: J(178, 118, 20)"], ["s3-own-stayed", F, "second", "own", "a: [T(118)], b: [T(178)], own: T(176, 20)", { ownWords: "stayed" }],
  ["s4-end", F, "second", "end", "a: [T(118)], b: [T(178)], throat: 'easy'"],
  ["r-rest", F, "first", "talk", "", {}, (p) => click(p, "[data-training-tight]")], ["r-rest-stuck", F, "first", "talk", "", {}, async (p) => { await click(p, "[data-training-tight]"); await sleep(200); await click(p, "[data-training-stuck]"); }], ["r-rest-stuck-end", F, "first", "talk", "", {}, async (p) => { await click(p, "[data-training-tight]"); await sleep(200); await click(p, "[data-training-stuck]"); await sleep(100); await p.evaluate(() => { const d = document.querySelector("dialog"); d.scrollTop = d.scrollHeight; }); }],
  ["r-leave", F, "first", "talk", "talk: T(118, 20)", {}, (p) => click(p, "[data-training-close]")],
  ["x-mic-off", F, "first", "talk", "", { micOff: true }],
];

const set = (page, door, goal, part, kept, how) => page.evaluate(async (door, goal, part, kept, how) => {
  const { visit } = await import("/Syrinx/src/training/session.js"), { fake, fakeTake, fakeVersion } = await import("/Syrinx/tests/training/made-up.js"), { player } = await import("/Syrinx/src/training/player.js");
  visit.close(); await new Promise((ok) => { setTimeout(ok, 80); }); globalThis.gallery = how; Object.assign(fake, { speed: 1, heard: true, hz: 118, ...("heard" in how ? { heard: true } : {}) });
  const T = (hz, voicedS = 2.35) => { fake.hz = hz; const t = fakeTake({ voicedS }); fake.hz = 118; return t; };
  const V = fakeVersion, J = (hz, back, s) => { const t = T(hz, s); return { ...t, pts: t.pts.map((p) => (p.t > t.from + 6.6 && p.t < t.from + 9.8 ? { ...p, hz: (p.hz * back) / hz } : p)) }; };
  if (door) { const k = new Function("T", "V", "J", `return { ${kept} };`)(T, V, J); player.unlock(); visit.open(door, goal); visit.keep(k); if (part === "own" && k.step) { const take = k.usual.at(-1); visit.keep({ made: { take, asked: [k.step], over: [k.step], versions: [V(take, k.step)], problem: null } }); } visit.go(part); }
  fake.hz = door === "second" ? 118 : part === "tries" ? 128 : 118; fake.speed = how.speed ?? 1; fake.heard = how.heard ?? true;
}, door, goal, part, kept, how);

/** What the eye misses: cut off, outside, too small for a finger. */
const wrong = (page) => page.evaluate(() => {
  const root = document.querySelector("[data-training]"), dock = document.querySelector("[data-dock-slot]")?.getBoundingClientRect(), end = dock?.height > 0 ? dock.top : innerHeight, out = [], low = getComputedStyle(root).overflowY === "auto";
  if (document.documentElement.scrollWidth > innerWidth) out.push(`page ${document.documentElement.scrollWidth} px wide`);
  for (const b of document.querySelectorAll("dialog[open] button, [data-training] button")) { const r = b.getBoundingClientRect(); if (r.width < 43.5 || r.height < 43.5) out.push(`"${b.textContent || b.ariaLabel}" ${r.width.toFixed(0)} x ${r.height.toFixed(0)}`); }
  for (const e of document.querySelectorAll("[data-training] :is(button, h2, p, b, span, text)")) {
    if (!e.textContent || e.closest(".sr-only")) continue; const r = e.getBoundingClientRect(); if (!r.width) continue;
    if (r.left < -1 || r.right > innerWidth + 1) out.push(`"${e.textContent.slice(0, 30)}" outside, ${r.left.toFixed(0)} to ${r.right.toFixed(0)}`);
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline" && e.clientWidth) out.push(`"${e.textContent.slice(0, 30)}" is cut off`);
  }
  const act = root.querySelector(".tr-act")?.getBoundingClientRect(); if (!low && act && act.bottom > end + 0.5) out.push(`what is to be done ends at ${act.bottom.toFixed(0)} of ${end.toFixed(0)}`);
  const body = low ? null : getComputedStyle(root.querySelector(".tr-body")).display === "contents" ? root.querySelector(".tr-pic") : root.querySelector(".tr-body");
  if (!low && body && body.scrollHeight > body.clientHeight + 1) out.push(`scrolls by ${body.scrollHeight - body.clientHeight} px`);
  return out.join("; ");
});

const found = [], errors = [], hosts = new Set();
mkdirSync(OUT, { recursive: true });
server = await createServer({ root: repo, configFile: path.join(repo, "vite.config.js"), cacheDir: path.resolve(arg("cache", "build/training-gallery-vite")), logLevel: "error", server: { port: PORT, strictPort: true, hmr: false, watch: null }, plugins: [madeUp] });
await server.listen();
try {
  profile = newProfile("training-gallery", {});
  if (TEXT !== 1) { mkdirSync(path.join(profile, "Default"), { recursive: true }); writeFileSync(path.join(profile, "Default", "Preferences"), JSON.stringify({ webkit: { webprefs: { default_font_size: 16 * TEXT } } })); }
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile,
    args: ["--mute-audio", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${WAV}`, "--autoplay-policy=no-user-gesture-required", "--host-resolver-rules=MAP huggingface.co 0.0.0.0, MAP *.huggingface.co 0.0.0.0, MAP *.hf.co 0.0.0.0"] });
  // one page for all phones: only the window changes, and a state that stands still is not made again for the next size
  for (const sizes of [SIZES.filter((s) => VIEWPORTS[s].isMobile), SIZES.filter((s) => !VIEWPORTS[s].isMobile)].filter((s) => s.length)) {
    let page = null, listening = null, at = null;
    const wanted = GOALS.flatMap((goal) => STATES.filter(([name, goals]) => (has("every") || goals.includes(goal)) && ONLY.test(name)).map((s) => [goal, ...s])).sort((a, b) => Number(Boolean(a[6]?.micOff)) - Number(Boolean(b[6]?.micOff)));
    for (const [goal, name, goals, door, part, kept = "", how = {}, before] of wanted) {
      const mic = !how.micOff && door !== null;
      if (!page || listening !== mic || at !== goal) {
        await page?.close(); page = await browser.newPage(); listening = mic; at = goal;
        await page.setViewport(VIEWPORTS[sizes[0]]);
        page.on("pageerror", (e) => errors.push(String(e))); page.on("request", (r) => { if (/^https?:/.test(r.url())) hosts.add(new URL(r.url()).host); });
        await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }, ...(has("calm") ? [{ name: "prefers-reduced-motion", value: "reduce" }] : [])]);
        const cdp = await page.createCDPSession(); await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true });
        if (has("forced-colors")) await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }, { name: "prefers-color-scheme", value: "dark" }] });
        await page.goto(`http://localhost:${PORT}/Syrinx/`, { waitUntil: "domcontentloaded", timeout: 120000 });
        await until(page, "[data-dialog=direction]", 120000); await click(page, "[role=dialog] [data-change-goal]"); await sleep(150);
        await page.evaluate((id) => document.querySelector(`[role=dialog] input[data-direction="${id}"]`)?.closest("label")?.click(), goal); await sleep(150);
        await page.evaluate((words) => [...document.querySelectorAll("[role=dialog] button")].find((b) => words.some((w) => b.textContent.includes(w)))?.click(), mic ? ["Start"] : ["Not now"]);
        await page.waitForFunction((on) => !document.querySelector("[data-dialog=direction]") && (!on || document.body.innerText.includes("Mic off")), { timeout: 60000 }, mic);
        await page.evaluate(() => [...document.querySelectorAll("nav button")].find((b) => b.textContent.trim() === "Training").click()); await until(page, "[data-training]", 60000);
      }
      for (const size of sizes) {
        if (sizes.length > 1) await page.setViewport(VIEWPORTS[size]);
        if (before || size === sizes[0]) {
          await set(page, door, goal, part, typeof kept === "function" ? kept(goal) : kept, how); await sleep(350);
          try { await before?.(page); } catch (e) { found.push(`${size} ${name} ${goal}: ${e.message.split("\n")[0]}`); }
          await sleep(has("calm") ? 80 : 450);
        } else await sleep(250);
        const w = await wrong(page); if (w) found.push(`${size} ${name} ${goal}: ${w}`);
        await page.screenshot({ path: path.join(OUT, `${size}-${name}${has("every") || goals.length > 1 ? `-${goal}` : ""}.png`) });
        if (!door) await page.evaluate(() => { document.querySelector("[data-training-sure-close]")?.click(); document.querySelector("[data-training-change][aria-expanded=true]")?.click(); });
      }
    }
    await page?.close();
  }
  await browser.close();
} finally { cleanup(); await server.close(); }
console.log(`hosts asked for (the models' is blocked): ${[...hosts].join(", ")}`);
console.log(found.length ? `to look at:\n  ${found.join("\n  ")}` : "nothing cut off, outside or too small");
console.log(errors.length ? `page errors:\n  ${[...new Set(errors)].join("\n  ")}` : "no page error");
process.exit(errors.length ? 1 : 0);
