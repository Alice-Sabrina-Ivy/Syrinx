// goal-late-smoke.mjs — the goal question of the built page while the browser's storage does not answer: another tab of the page holds a write to the settings,
// as a busy PC does right after the browser's start. An untouched welcome sheet turns into the later visit's when the saved goal is there; a touched one never
// does (src/utils/savedGoal.js). Also the two other settings that are read at the start, and a recording that begins meanwhile: it keeps what was said since the press
// (CombinedDashboard.jsx, startRecording). And both sheets in low windows: they open at their top, and the first one's Start button stands whole from 640 px on.
//   npm run build && node scripts/goal-late-smoke.mjs --wav=<48 kHz speech> [--dist=dist] [--port=4963]
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chrome, serve, sleep } from "./live-check/browser.mjs";

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const repo = fileURLToPath(new URL("..", import.meta.url)), port = Number(arg("port", "4963")), U = `http://localhost:${port}/Syrinx/`, wav = arg("wav", null);
if (!wav) { console.error("need --wav=<48 kHz speech>"); process.exit(2); }
const srv = await serve(path.resolve(repo, arg("dist", "dist")), port), c = await chrome({ wav, args: ["--mute-audio", "--host-resolver-rules=MAP huggingface.co 127.0.0.1:9"] }); // the models are not needed here
let bad = 0;
const check = (name, ok, detail = "") => { if (!ok) bad++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };

const SHEET = "[data-dialog=direction]", START = "[data-start-listening]";
const sheet = (p) => p.evaluate((s) => { const d = document.querySelector(s); return d ? { variant: d.dataset.variant, goal: d.querySelector("input[data-direction]:checked")?.dataset.direction ?? null } : null; }, SHEET);
const is = (s, variant, goal) => s?.variant === variant && s.goal === goal;
const up = async (p) => { await p.waitForSelector(SHEET, { timeout: 20000 }); return sheet(p); };
const listens = (p, timeout = 60000) => p.waitForFunction(() => document.body.innerText.includes("Mic off"), { timeout }).then(() => true, () => false);
const choose = (p, goal) => p.evaluate((s, g) => document.querySelector(`${s} input[data-direction="${g}"]`).closest("label").click(), SHEET, goal);
const settings = (p, change = null) => p.evaluate((m) => new Promise((ok) => {
  const q = indexedDB.open("syrinx");
  q.onsuccess = () => {
    const t = q.result.transaction("settings", "readwrite"), s = t.objectStore("settings"), g = s.getAll(); let row = null;
    g.onsuccess = () => { row = g.result[0] ?? { id: "default" }; if (m) s.put({ ...row, ...m }); };
    t.oncomplete = () => { q.result.close(); ok(row); };
  };
}), change);
async function open() {
  const p = await c.b.newPage(); await p.setViewport({ width: 1280, height: 800 });
  await (await p.createCDPSession()).send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await p.goto(U, { waitUntil: "domcontentloaded" }); return p;
}
const holder = await c.b.newPage();
const hold = () => holder.evaluate(() => new Promise((ok) => {
  const q = indexedDB.open("syrinx");
  q.onsuccess = () => { const t = q.result.transaction("settings", "readwrite"), s = t.objectStore("settings"), on = () => { if (!window.__free) s.count().onsuccess = on; }; window.__free = false; t.oncomplete = () => q.result.close(); on(); ok(); };
}));
const free = () => holder.evaluate(() => { window.__free = true; });

try {
  let p = await open();
  const cdp = await p.createCDPSession(), font = (px) => cdp.send("Page.setFontSizes", { fontSizes: { standard: px, fixed: px - 3 } });
  for (const [width, height, px = 16] of [[1366, 657], [1280, 640], [1280, 719], [890, 412], [683, 328], [890, 412, 32], [320, 568, 32]]) { // px: the browser's font size
    await font(px); await p.setViewport({ width, height }); await p.reload({ waitUntil: "domcontentloaded" }); await up(p); await sleep(400);
    const at = await p.evaluate((s, b) => { const d = document.querySelector(s), r = document.querySelector(b).getBoundingClientRect(); return { top: Math.round(d.querySelector("img").getBoundingClientRect().top), start: [Math.round(r.top), Math.round(r.bottom)], focus: document.activeElement.id }; }, SHEET, START);
    check(`the welcome sheet at ${width}x${height}${px > 16 ? ", letters twice as large," : ""} opens at its top${height >= 640 ? ", its Start button whole" : ""}`, at.top >= 0 && at.focus === "direction-title" && (height < 640 || at.start[1] <= height), JSON.stringify(at));
  }
  await font(16); await p.close(); p = await open();
  check("a first visit: the welcome sheet", is(await up(p), "first", null));
  await choose(p, "feminine"); await p.click(START); await listens(p); await sleep(500); await settings(p, { voiceGateEnabled: false, labEnabled: true }); await p.close();
  await holder.goto(U + "THIRD_PARTY_NOTICES.txt");
  p = await open(); check("later, storage quick: last time's goal", is(await up(p), "return", "feminine"));
  await p.setViewport({ width: 683, height: 328 }); await p.reload({ waitUntil: "domcontentloaded" }); await up(p); await sleep(400);
  const low = await p.evaluate((s) => { const d = document.querySelector(s), top = () => Math.round(d.querySelector("form p").getBoundingClientRect().top), first = top(); d.querySelector("[data-change-goal]").click(); return new Promise((ok) => { setTimeout(() => ok({ first, all: top(), focus: document.activeElement.dataset.direction ?? null }), 300); }); }, SHEET);
  check("... in a low window it opens at its top too, and stays there with all goals", low.first >= 0 && low.all >= 0 && low.focus === "feminine", JSON.stringify(low)); await p.close();

  await hold(); p = await open(); check("storage held: the welcome sheet", is(await up(p), "first", null));
  await p.keyboard.press("Alt"); await p.keyboard.press("Shift"); // alone they choose nothing
  await sleep(2500); await free(); await p.waitForSelector(`${SHEET}[data-variant=return]`, { timeout: 5000 }).catch(() => {});
  check("untouched: it becomes last time's", is(await sheet(p), "return", "feminine"), JSON.stringify(await sheet(p)));
  await p.evaluate((s) => document.querySelector(s).click(), START); await sleep(100);
  check("a press right then, meant for the other sheet: no microphone", (await sheet(p)) !== null);
  await sleep(600); await p.click(START); check("... after that it starts", await listens(p));
  await p.evaluate(() => document.querySelector('[aria-label="Settings & Data"]').click()); await sleep(600);
  const late = await p.evaluate(() => {
    const b = [...document.querySelectorAll("[role=dialog] [role=switch], [role=dialog] input[type=checkbox]")].find((x) => /while I.m speaking/.test(x.closest("label, div")?.textContent ?? ""));
    return { gate: b && (b.getAttribute("aria-checked") ?? String(b.checked)), lab: [...document.querySelectorAll("nav button")].some((x) => /Resonance lab/.test(x.textContent)) };
  });
  check("the voice filter's switch and the lab's tab are as saved", late.gate === "false" && late.lab, JSON.stringify(late)); await p.close();

  await hold(); p = await open(); await up(p); await choose(p, "masculine"); await free(); await sleep(1500);
  check("somebody has chosen: nothing changes under their hands", is(await sheet(p), "first", "masculine"), JSON.stringify(await sheet(p)));
  await p.click(START); await listens(p); await sleep(800); check("... and their choice is saved", (await settings(p)).trainingDirection === "masculine"); await p.close();

  await hold(); p = await open(); await up(p); await p.keyboard.press("Tab"); await free(); await sleep(1500);
  check("somebody has pressed a key: the same", is(await sheet(p), "first", null), JSON.stringify(await sheet(p)));
  await p.click("[data-not-now]"); await sleep(300); check("Not now closes it", (await sheet(p)) === null);
  await p.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Start Listening/.test(b.textContent)).click()); await sleep(500);
  check("... and Start Listening asks as on a later visit", is(await sheet(p), "return", "masculine"), JSON.stringify(await sheet(p))); await p.close();

  await hold(); p = await open(); await up(p); await sleep(4000); check("storage that never answers: the welcome sheet stays", is(await sheet(p), "first", null));
  await choose(p, "exploring"); await p.click(START); check("... and starts", await listens(p, 20000)); await free(); await sleep(1500);

  const press = (t) => p.evaluate((s) => document.querySelector(s).click(), t), text = (t) => p.evaluate((s) => document.body.innerText.includes(s), t), recording = () => p.evaluate(() => document.querySelector("[data-practice-dock]")?.dataset.recording);
  const last = () => p.evaluate(() => new Promise((ok) => { const q = indexedDB.open("syrinx"); q.onsuccess = () => { const t = q.result.transaction(["sessions", "frames"]), g = t.objectStore("sessions").getAll(), f = t.objectStore("frames").getAll(); t.oncomplete = () => { q.result.close(); const s = g.result.at(-1), of = f.result.filter((x) => x.sessionId === s?.id).map((x) => x.timestampMs); ok({ sessions: g.result.length, id: s?.id, first: Math.min(...of), last: Math.max(...of), n: of.length, orphans: f.result.filter((x) => !g.result.some((y) => y.id === x.sessionId)).length, seconds: s?.durationSeconds, ended: !!s?.endedAt }); }; }; }));
  const state0 = await last(); await hold(); await press("[data-dock-record]"); await sleep(4000); const waits = await recording(); await free(); await sleep(1500); const runs = await recording(); await sleep(2000); await press("[data-dock-record]"); await sleep(1500);
  const one = await last(); check("Record pressed while storage is held for 4 s: the session has what was said since the press", waits !== "1" && runs === "1" && one.sessions === state0.sessions + 1 && one.ended && one.first < 500 && one.last > 6500 && one.n > 0.9 * one.last / 25 && one.orphans === 0, JSON.stringify({ waits, runs, ...one }));
  const SAYS = "Couldn't start recording. Please try again."; await hold(); await press("[data-dock-record]"); await sleep(8500); const before = await text(SAYS); await sleep(2500); check("... held for over 10 s: the page says that it is not recording", !before && await text(SAYS) && await recording() !== "1");
  await free(); await sleep(1500); const none = await last(); check("... and nothing is left of it", none.sessions === one.sessions && none.orphans === 0, JSON.stringify(none));
  await press("[data-dock-record]"); await sleep(3000); await press("[data-dock-record]"); await sleep(1500); const two = await last(); check("... the next press records", two.sessions === one.sessions + 1 && two.first < 500 && two.n > 80, JSON.stringify(two)); await p.close();
} catch (e) { check("the run", false, String(e).slice(0, 300)); }
await c.close(); srv.close();
console.log(bad ? `${bad} failed` : "all passed"); process.exit(bad ? 1 : 0);
