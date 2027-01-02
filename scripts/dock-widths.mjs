// dock-widths.mjs — the bar at the foot of every tab (src/components/PracticeDock.jsx) on phones and a desktop, with the browser's letters as they come and larger: is every word in its button, and no button under another?
// The BUILT app in headless Chrome, muted, with the browser's own made-up microphone; every other host is "not found", so nothing is downloaded.
//
//   npm run build && node scripts/dock-widths.mjs [--dist=dist] [--port=4190] [--shots=<folder>] [--widths=320,360,375,402,430,448,640,768,1280] [--letters=100,125,150,200] [--tab="Voice Shaper"]
import { mkdirSync } from "node:fs";
import path from "node:path";
import { chrome, serve, sleep } from "./live-check/browser.mjs";

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("="), list = (k, d) => arg(k, d).split(",").map(Number), SHOTS = arg("shots", ""), PORT = Number(arg("port", "4190"));
let bad = 0; const check = (name, ok, more = "") => { if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${more ? `: ${more}` : ""}`); };
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const srv = await serve(path.resolve(arg("dist", "dist")), PORT), c = await chrome({ args: ["--mute-audio", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1"] }), page = await c.b.newPage(), cdp = await page.createCDPSession();
await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true }); await page.setViewport({ width: 402, height: 874, deviceScaleFactor: 2 }); await page.goto(`http://localhost:${PORT}/Syrinx/`); await page.waitForSelector("[data-dialog=direction]", { timeout: 60000 });
await page.evaluate(() => document.querySelector('[role=dialog] input[data-direction="exploring"]').closest("label").click()); await sleep(200); await page.evaluate(() => [...document.querySelectorAll("[role=dialog] button")].find((b) => /allow the microphone|Start practicing/.test(b.textContent)).click()); await page.waitForSelector("[data-dock-mic-off]", { timeout: 60000 }); await sleep(500);
if (arg("tab", "")) { const found = await page.evaluate((name) => { const b = [...document.querySelectorAll("[role=tab], nav button")].find((b) => b.textContent.trim() === name); b?.click(); return Boolean(b); }, arg("tab", "")); if (!found) throw new Error("no such tab"); await sleep(1500); } // (the pictures are of the whole window then)

/** What is wrong with the bar: a word cut off or outside its button, a button on another one, outside the window, or under 44 px; and what it says. */
await page.evaluate(() => { window.__look = (time) => {
  if (time) document.querySelector("[data-dock-timer]").firstChild.data = time; // (the next second puts it right again)
  const dock = document.querySelector("[data-practice-dock]"), box = (e) => e.getBoundingClientRect(), seen = (e) => { const b = box(e); return b.width > 1.5 && b.height > 1.5 && getComputedStyle(e).clipPath === "none"; }, its = [...dock.querySelectorAll("button, input")].filter(seen), wrong = [];
  for (const e of its) {
    const b = box(e), name = e.dataset.dockRecord === "" ? "record" : e.dataset.dockMicOff === "" ? "mic off" : e.tagName === "INPUT" ? "note field" : "note"; if (b.left < 0 || b.right > innerWidth + 0.5) wrong.push(`${name} outside the window`); if (e.tagName === "BUTTON" && b.height < 43.5) wrong.push(`${name} ${b.height} px high`); if (e.tagName === "INPUT" && b.width < 80) wrong.push(`note field ${Math.round(b.width)} px wide`);
    for (const s of e.querySelectorAll("span, svg")) if (seen(s)) { const q = box(s); if (q.right > b.right + 0.5 || q.left < b.left - 0.5) wrong.push(`"${s.textContent}" runs out of ${name}`); if (s.scrollWidth > s.clientWidth + 1 && getComputedStyle(s).overflow === "hidden" && s.clientWidth) wrong.push(`"${s.textContent}" is cut off`); }
    for (const o of its) if (o !== e) { const q = box(o); if (q.left < b.right - 0.5 && q.right > b.left + 0.5 && q.top < b.bottom - 0.5 && q.bottom > b.top + 0.5) wrong.push(`${name} lies on another one`); }
  }
  const words = (q) => { const e = dock.querySelector(q), w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) if (w.currentNode.data.trim() && seen(w.currentNode.parentElement)) l.push(w.currentNode.data.trim()); return l.join(" "); };
  return { wrong: [...new Set(wrong)], height: Math.round(box(dock).height), says: `${words("[data-dock-record]")} | ${words("[data-dock-mic-off]")}`, rows: new Set([...its, dock.querySelector("[data-dock-voice]")].map((e) => Math.round((box(e).top + box(e).bottom) / 20))).size };
}; });
const look = (time) => page.evaluate((time) => window.__look(time), time), size = async (width, letters) => { await cdp.send("Page.setFontSizes", { fontSizes: { standard: (16 * letters) / 100, fixed: 13 } }); await page.setViewport({ width, height: width < 600 ? 874 : 800, deviceScaleFactor: 2 }); await sleep(350); }, record = async () => { await page.evaluate(() => document.querySelector("[data-dock-record]").click()); await page.waitForSelector("[data-practice-dock][data-recording='1']", { timeout: 20000 }); await sleep(1200); };
for (const on of [false, true]) {
  if (on) await record();
  for (const letters of list("letters", "100,125,150,200")) for (const width of list("widths", "320,360,375,402,430,448,640,768,1280")) {
    await size(width, letters);
    const r = await look(); check(`${width} px, letters ${letters} %, ${on ? "recording" : "not recording"}`, !r.wrong.length, `${r.says}; ${r.rows} row${r.rows > 1 ? "s" : ""}, ${r.height} px${r.wrong.length ? ` — ${r.wrong.join("; ")}` : ""}`);
    if (on) { const l = await look("88:88"); check("   ... after ten minutes", !l.wrong.length && l.rows === r.rows, `${l.rows} row${l.rows > 1 ? "s" : ""}${l.wrong.length ? ` — ${l.wrong.join("; ")}` : ""}`); }
    if (SHOTS) { const b = await page.evaluate((whole) => { const r = document.querySelector("[data-practice-dock]").getBoundingClientRect(); const top = whole ? 0 : Math.max(0, r.top - 90); return { x: 0, y: top, width: innerWidth, height: innerHeight - top }; }, Boolean(arg("tab", ""))); await page.screenshot({ path: path.join(SHOTS, `dock-${width}-${letters}${on ? "-rec" : ""}.png`), clip: b }); }
  }
}
// the moment in which it is saved: the word is a longer one, and nothing may jump
for (const width of list("widths", "320,360,375,402,430,448,640,768,1280")) {
  await size(width, 100); if (await page.$("[data-practice-dock][data-recording='0']")) await record();
  const before = await look(), r = await page.evaluate(() => { document.querySelector("[data-dock-record]").click(); return new Promise((go) => { const see = () => { if (!/Saving/.test(document.querySelector("[data-dock-record]").textContent)) return; o.disconnect(); go(window.__look()); }, o = new MutationObserver(see); o.observe(document.querySelector("[data-practice-dock]"), { subtree: true, childList: true, characterData: true, attributes: true }); see(); setTimeout(() => { o.disconnect(); go(null); }, 5000); }); });
  check(`${width} px, saving`, r && !r.wrong.length && r.rows === before.rows, r ? `${r.says}; ${r.rows} row${r.rows > 1 ? "s" : ""}${r.wrong.length ? ` — ${r.wrong.join("; ")}` : ""}` : "it was not seen"); await page.waitForSelector("[data-practice-dock][data-recording='0']", { timeout: 20000 }); await sleep(300);
}
await c.close(); srv.close(); console.log(bad ? `${bad} failed` : "all passed"); process.exit(bad ? 1 : 0);
