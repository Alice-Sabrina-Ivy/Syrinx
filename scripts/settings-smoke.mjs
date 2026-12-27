// settings-smoke.mjs — what Settings keeps and deletes, in the built page with the browser's own storage.
//   npm run build && node scripts/settings-smoke.mjs --wav=<48 kHz speech, 40 s or more> [--dist=dist] [--port=4964] [--parts=pairs,blocked,delete,export,failing,sound,saving,tabs,start,large] [--shots=<folder>]
// pairs    a first visit: two settings saved at the same instant are both kept (src/utils/settingsRow.js)
// blocked  a browser that lets the page store nothing: "Keep audio of my sessions" goes back and says so right under it, each time; Delete deletes nothing;
//          Export, Import, Record and History say so (src/utils/siteData.js); the page comes too where every BroadcastChannel throws (Firefox)
// delete   "Delete all data": the database, localStorage, the last minute of sound, the lines, the note, a recording under way, the choices on the
//          screen, the Voice Shaper's phrase (src/utils/deleteAll.js); listening goes on
// export   "Export first" and at once "Delete everything": the file has all of it before anything goes; an export that fails deletes nothing, and its words
//          are not taken away by an earlier message's timer
// failing  frames that could not be written while their session was being deleted never come back; one deletion, one setting, one start of a recording or
//          one look at History that fails in a browser that does store: "Please try again."; a Stop & save that fails says so, and the next load saves it;
//          one whose last frames alone fail says that the end is missing, one whose recorder fails that the sound is
// sound    a session with its sound kept: the export and "Export first" say that the file leaves it out; a session that cannot be deleted in History says so
// saving   everything deleted while a session of an hour is being saved: nothing is left, no "Session saved", also after Mic off
// tabs     a recording in a second tab ends when everything, or its session, is deleted in the first, and says so, also once Settings is closed there;
//          that tab forgets too
// start    frames without a session go once the page is in the background, but not those of a session that is being recorded in another tab
// large    300,000 frames: a recording starts and is saved at once, right after the page came, while a long lost stretch goes, and right after a long session was deleted
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chrome, listen, serve, sleep } from "./live-check/browser.mjs";
import { dropProfile, newProfile } from "./lib/browser-profile.mjs";

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const repo = fileURLToPath(new URL("..", import.meta.url)), port = Number(arg("port", "4964")), U = `http://localhost:${port}/Syrinx/`, wav = arg("wav", null), parts = arg("parts", "pairs,blocked,delete,export,failing,sound,saving,tabs,start,large").split(","), shots = arg("shots", null);
if (!wav) { console.error("need --wav=<48 kHz speech>"); process.exit(2); }
if (shots) mkdirSync(shots, { recursive: true });
const srv = await serve(path.resolve(repo, arg("dist", "dist")), port), QUIET = ["--mute-audio", "--host-resolver-rules=MAP huggingface.co 127.0.0.1:9"]; // the models are not needed here
let bad = 0;
const check = (name, ok, detail = "") => { if (!ok) bad++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`); };
const part = async (name, wavs, how, fn) => {
  if (!parts.includes(name)) return;
  const c = await chrome({ wav: wavs, args: QUIET, ...how });
  try { await fn(c); } catch (e) { check(name, false, String(e).slice(0, 300)); }
  await c.close();
};

const GEAR = '[aria-label="Settings & Data"]', SHEET = "[data-dialog=direction]";
const press = (p, s) => p.evaluate((q) => { const e = document.querySelector(q); e.click(); return !!e; }, s);
const openSettings = async (p) => { await press(p, GEAR); await p.waitForSelector("[data-settings-delete]"); };
const kept = (p) => p.evaluate(() => new Promise((ok) => {
  const q = indexedDB.open("syrinx");
  q.onsuccess = () => {
    const t = q.result.transaction([...q.result.objectStoreNames]), all = Object.fromEntries([...q.result.objectStoreNames].map((n) => [n, t.objectStore(n).getAll()]));
    t.oncomplete = () => { q.result.close(); ok({ ...Object.fromEntries(Object.entries(all).map(([n, r]) => [n, r.result.length])), row: all.settings.result[0] ?? null, local: Object.keys(localStorage) }); };
  };
}));
const deleteEverything = async (p) => {
  await openSettings(p); await press(p, "[data-settings-delete]"); await p.waitForSelector("[data-settings-delete-everything]"); await sleep(100); await press(p, "[data-settings-delete-everything]");
  // Asked from here: a page behind another tab gets no animation frames, by which waitForFunction looks. While the other tab saves an hour it takes 3 to 7 s on a busy PC.
  let said = ""; for (const end = Date.now() + 15000; Date.now() < end; await sleep(20)) { said = await p.evaluate(() => document.querySelector("[data-settings-status]")?.innerText ?? "no Settings"); if (/All data deleted|failed|couldn't be deleted/.test(said)) return said; }
  throw new Error(`everything deleted, after 15 s Settings says "${said}" (page ${await p.evaluate(() => document.visibilityState)})`);
};
const closeSettings = async (p) => { await p.keyboard.press("Escape"); await sleep(300); };
const AUDIO = '[role=switch][aria-label="Keep audio of my sessions"]', recordFor = async (p, ms) => { await press(p, "[data-dock-record]"); await sleep(ms); };
/** Which sessions the frames belong to, and which sessions there are. */
const ids = (p) => p.evaluate(() => new Promise((ok) => { const q = indexedDB.open("syrinx"); q.onsuccess = () => { const t = q.result.transaction(["sessions", "frames"]), s = t.objectStore("sessions").getAllKeys(), of = {}; t.objectStore("frames").index("sessionId").openKeyCursor().onsuccess = (e) => { const c = e.target.result; if (c) { of[c.key] = (of[c.key] ?? 0) + 1; c.continue(); } }; t.oncomplete = () => { q.result.close(); ok({ sessions: s.result, frames: of }); }; }; }));
const nothing = (x) => x.sessions.length === 0 && Object.keys(x.frames).length === 0;
/** n frames, 25 ms apart, for the session `id` (null: the newest) */
const addFrames = (p, n, id = null) => p.evaluate((count, sid) => new Promise((ok) => { const q = indexedDB.open("syrinx"); q.onsuccess = () => { const t = q.result.transaction(["sessions", "frames"], "readwrite"), k = t.objectStore("sessions").getAllKeys(); k.onsuccess = () => { const s = t.objectStore("frames"), sessionId = sid ?? k.result.at(-1); for (let i = 0; i < count; i++) s.add({ sessionId, timestampMs: 25 * i, voiced: true, painted: true, f0: 200, f1: 500, f2: 1500, f3: 2500, intensity: -30, spectralTilt: -10, hnr: 15 }); }; t.oncomplete = () => { q.result.close(); ok(); }; }; }), n, id);
const dock = (p) => p.evaluate(() => ({ recording: document.querySelector("[data-practice-dock]")?.dataset.recording ?? null, toast: document.querySelector("[data-saved-toast]")?.innerText.replace(/\s+/g, " ") ?? null, note: document.querySelector('[data-practice-dock] input[aria-label="Session notes"]')?.value ?? null }));
const tab = (p, name) => p.evaluate((t) => [...document.querySelectorAll("nav button")].find((b) => b.textContent === t).click(), name);

await part("pairs", null, {}, async (c) => {
  const CLICKS = { goal: '[role=dialog] input[data-direction="feminine"]', heardAs: "[data-settings-heard-as] [role=switch]", voiceFilter: "[data-settings-voice-gate] [role=switch]", lab: "[data-settings-lab-switch]", range: "[data-settings-pitch-range]" };
  const FIELD = { goal: "trainingDirection", heardAs: "heardAsEnabled", voiceFilter: "voiceGateEnabled", lab: "labEnabled", range: "extendedPitchRange" };
  const holder = await c.b.newPage(), names = Object.keys(CLICKS), lost = []; let n = 0;
  await holder.goto(U + "THIRD_PARTY_NOTICES.txt");
  for (const a of names) for (const b of names) {
    if (a === b) continue;
    await holder.evaluate(() => new Promise((ok) => { localStorage.clear(); const q = indexedDB.deleteDatabase("syrinx"); q.onsuccess = q.onerror = ok; }));
    const p = await c.b.newPage(); await p.setViewport({ width: 1280, height: 800 }); await p.goto(U, { waitUntil: "domcontentloaded" }); await p.waitForSelector(SHEET);
    await p.keyboard.press("Escape"); await sleep(150); await openSettings(p);
    const there = await p.evaluate((x, y) => { const e = document.querySelector(x), f = document.querySelector(y); e?.click(); f?.click(); return !!e && !!f; }, CLICKS[a], CLICKS[b]);
    await sleep(300); const { row } = await kept(p); n++;
    if (!there || !(FIELD[a] in (row ?? {})) || !(FIELD[b] in row)) lost.push(`${a}+${b}${there ? "" : " (no switch)"}`);
    await p.close();
  }
  check(`a first visit, two settings at the same instant: both kept, ${n} pairs`, lost.length === 0, lost.length ? `${lost.length} lost: ${lost.join(", ")}` : "");
});

if (parts.includes("blocked")) {
  const from = newProfile("settings-smoke-blocked"); mkdirSync(path.join(from, "Default"), { recursive: true });
  writeFileSync(path.join(from, "Default/Preferences"), JSON.stringify({ profile: { default_content_setting_values: { cookies: 2 } } }));
  await part("blocked", wav, { from }, async (c) => {
    const p = await listen(c.b, U, { goal: "feminine" }); await sleep(4000);
    for (const [width, height] of [[1280, 800], [360, 690]]) {
      const at = `${width}x${height}: `; await p.setViewport({ width, height }); await sleep(300); await openSettings(p);
      await p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center" }), AUDIO); await sleep(200);
      const now = () => p.evaluate((s) => { // where the sentence is seen: under the switch, and not cut off by the sheet
        const e = document.querySelector(s), row = e.closest("label").getBoundingClientRect(), seen = [...document.querySelectorAll("[role=dialog] p, [role=dialog] span")].filter((x) => !x.children.length && /couldn't be saved/.test(x.innerText) && getComputedStyle(x).visibility === "visible").map((x) => x.getBoundingClientRect());
        return { on: e.getAttribute("aria-checked"), under: seen.map((r) => Math.round(r.top - row.bottom)), inView: seen.every((r) => r.top >= 0 && r.bottom <= innerHeight) };
      }, AUDIO);
      const blocked = await p.evaluate(() => { try { return !localStorage; } catch { return true; } }), before = await now(); await press(p, AUDIO); await sleep(600); const after = await now();
      if (shots) await p.screenshot({ path: path.join(shots, `blocked-${width}.png`) });
      check(`${at}storage blocked: the switch goes back`, blocked && before.on === "false" && after.on === "false" && before.under.length === 0, JSON.stringify({ blocked, before, after }));
      check(`${at}... and says why, once, right under it and in view`, after.under.length === 1 && after.under[0] >= -4 && after.under[0] < 24 && after.inView, JSON.stringify(after));
      const { nodes } = await p.cdp.send("Accessibility.getFullAXTree"), read = nodes.filter((n) => !n.ignored && n.role?.value === "StaticText" && /couldn't be saved/.test(n.name?.value ?? "")).length; check(`${at}... once for a screen reader`, read === 1, String(read));
      const wrong = []; for (const gap of [0, 1, 3, 10, 30, 60, 120]) { await p.evaluate((s, g) => { const e = document.querySelector(s); e.click(); setTimeout(() => e.click(), g); }, AUDIO, gap); await sleep(700); if ((await now()).on !== "false") { wrong.push(gap); await press(p, AUDIO); await sleep(500); } }
      check(`${at}... two quick presses end at what is saved, off`, wrong.length === 0, `on after ${wrong.join(", ")} ms`);
      const heard = await p.evaluate(async (s) => { // what the status lines hold, as a screen reader follows them
        const text = () => [...document.querySelectorAll("[role=dialog] [role=status]")].map((x) => x.textContent).filter((x) => /couldn't be saved/.test(x)).length, seen = []; document.querySelector(s).click(); const t0 = performance.now();
        while (performance.now() - t0 < 700) { const n = text(); if (seen.at(-1)?.n !== n) seen.push({ n, ms: Math.round(performance.now() - t0) }); await new Promise((r) => requestAnimationFrame(r)); } return seen;
      }, AUDIO);
      check(`${at}... the next failure is said again: the line is empty for a moment, then says it`, heard.at(-1).n === 1 && heard.some((x, i) => x.n === 0 && (heard[i + 1]?.ms ?? 0) - x.ms >= 80), JSON.stringify(heard)); await closeSettings(p);
    }
    await p.setViewport({ width: 360, height: 690 }); const said = await deleteEverything(p); await sleep(300); if (shots) await p.screenshot({ path: path.join(shots, "blocked-delete-360.png") });
    const { said: moved, seen: there } = await (async () => { const out = []; for (const how of ["Export", "Import"]) { if (how === "Export") await p.evaluate(() => [...document.querySelectorAll("[role=dialog] button")].find((b) => b.textContent.startsWith("Export all data")).click()); else await p.evaluate(() => { const i = document.querySelector("[role=dialog] input[type=file]"), d = new DataTransfer(); d.items.add(new File(['{"version":1,"settings":[],"sessions":[],"frames":[]}'], "x.json")); i.files = d.files; i.dispatchEvent(new Event("change", { bubbles: true })); }); await sleep(700); out.push(await p.evaluate(() => document.querySelector("[data-settings-status]").innerText)); if (shots) await p.screenshot({ path: path.join(shots, `blocked-${how}-360.png`) }); } return { said: out, seen: await p.evaluate(() => document.querySelector("[data-settings-status]").getBoundingClientRect().bottom <= 690) }; })();
    check("... Export and Import: one plain sentence each", moved[0] === "That couldn't be exported: the browser doesn't let this page use its storage." && moved[1] === "That couldn't be imported, so nothing has changed: the browser doesn't let this page use its storage." && there, JSON.stringify(moved));
    const seen = await p.evaluate(() => { const r = document.querySelector("[data-settings-status]").getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; });
    check("... Delete everything: one plain sentence, in view", /^That couldn't be deleted, so nothing has changed: [^\n]*\.$/.test(said) && !/Error|denied/.test(said) && seen.top >= 0 && seen.bottom <= 690, JSON.stringify({ said, seen }));
    await closeSettings(p); await p.setViewport({ width: 1280, height: 800 }); await sleep(300); await openSettings(p); await p.evaluate(() => document.querySelector("[data-settings-delete]").scrollIntoView({ block: "center" })); await deleteEverything(p); await sleep(300); if (shots) await p.screenshot({ path: path.join(shots, "blocked-delete-1280.png") });
    await closeSettings(p); const heldS = await p.evaluate(async () => { const T = window.__live; T.full.pitch.length = 0; await new Promise((r) => setTimeout(r, 2700)); const f = T.full.pitch.at(-1), xs = (f?.lines ?? []).flatMap((l) => l.p.filter((_, i) => i % 3 === 0)); return xs.length ? (Math.max(...xs) - Math.min(...xs)) / f.w : 0; });
    check("... and nothing is deleted: the line is as long as before, the goal stays", heldS > 0.6 && await p.evaluate(() => document.body.innerText.includes("target")), heldS.toFixed(2));
    check("... no error is left unhandled", !p.notes.some((n) => n.startsWith("page:")), p.notes.filter((n) => n.startsWith("page:")).join(" | "));
    await press(p, "[data-dock-record]"); await sleep(600); const rec = await p.evaluate(() => document.querySelector("[data-practice-dock] [role=alert]")?.innerText); await tab(p, "History"); await sleep(600); const list = await p.evaluate(() => document.querySelector("p.text-red-400")?.parentElement.innerText.replace(/\n+/g, " | "));
    check("... Record and History name it too", rec === "Couldn't start recording — session storage is unavailable in this browser." && list === "Session storage unavailable | Your browser is blocking site storage, so sessions can't be saved or shown.", JSON.stringify({ rec, list }));
    const q = await c.b.newPage(); await q.evaluateOnNewDocument(() => { window.BroadcastChannel = class { constructor() { throw new DOMException("The operation is insecure.", "SecurityError"); } }; }); await q.goto(U, { waitUntil: "domcontentloaded" });
    check("every BroadcastChannel throws, as in Firefox with all cookies blocked: the page comes", await q.waitForSelector(SHEET, { timeout: 8000 }).then(() => true, () => false));
  });
  dropProfile(from);
}

await part("delete", wav, {}, async (c) => {
  const p = await listen(c.b, U, { goal: "feminine" }), says = (s) => p.evaluate((q) => document.querySelector(q)?.innerText ?? null, s);
  const lines = () => p.evaluate(async () => { // the width of each graph's line, as a share of its plot
    const T = window.__live, out = {}; T.full.pitch.length = T.full.resonance.length = 0; const t = performance.now();
    while (performance.now() - t < 2700) await new Promise((r) => setTimeout(r, 50));
    for (const g of ["pitch", "resonance"]) { const f = T.full[g][0], xs = (f?.lines ?? []).flatMap((l) => l.p.filter((_, i) => i % 3 === 0)); out[g] = f ? (xs.length ? +((Math.max(...xs) - Math.min(...xs)) / f.w).toFixed(2) : 0) : null; }
    return out;
  });

  // Something of everything.
  await openSettings(p); for (const s of [AUDIO, "[data-settings-pitch-range]", "[data-settings-voice-gate] [role=switch]", "[data-settings-heard-as] [role=switch]"]) { await press(p, s); await sleep(80); }
  await closeSettings(p); await tab(p, "Pitch & Resonance"); await sleep(300); await p.evaluate(() => [...document.querySelectorAll("[data-graph-switches] button")].at(-1).click()); await tab(p, "Voice Shaper"); await p.waitForSelector("[data-vp-record]"); await sleep(3000);
  await press(p, "[data-vp-record]"); await sleep(4000); await press(p, "[data-vp-record]"); await p.waitForSelector("[data-vp-phase=preview]", { timeout: 30000 }).catch(() => {}); const shaped = await p.evaluate(() => document.querySelector("[data-vp-phase]").dataset.vpPhase);
  await tab(p, "Dashboard"); await sleep(300); await press(p, "[data-dock-record]"); await sleep(3000); await press(p, "[data-dock-record]"); await sleep(1500); await press(p, "[data-dock-record]"); await sleep(1500);
  await p.type('[data-practice-dock] input[aria-label="Session notes"]', "my note"); const drawn = await lines(), was = await kept(p);
  check("something of everything is there", was.sessions === 2 && was.frames > 100 && was.row?.recordAudio === true && was.row.extendedPitchRange === true && was.row.voiceGateEnabled === false && was.local.includes("syrinx_graphs") && shaped === "preview" && drawn.pitch > 0.5 && drawn.resonance > 0.2, JSON.stringify({ ...was, shaped, drawn }));

  const said = await deleteEverything(p); if (shots) await p.screenshot({ path: path.join(shots, "deleted-listening.png") });
  const after = await lines(), empty = await kept(p), on = await p.evaluate(() => ({ goal: document.querySelector("[role=dialog] input[data-direction]:checked")?.dataset.direction ?? null, audio: document.querySelector('[role=switch][aria-label="Keep audio of my sessions"]').getAttribute("aria-checked"), range: document.querySelector("[data-settings-pitch-range]").getAttribute("aria-checked"), filter: document.querySelector("[data-settings-voice-gate] [role=switch]").getAttribute("aria-checked"), heardAs: document.querySelector("[data-settings-heard-as] [role=switch]").getAttribute("aria-checked") }));
  const none = (k) => k.sessions + k.frames + k.settings + k.exerciseResults === 0 && k.local.length === 0;
  check("Delete everything: nothing in the database nor in localStorage, 3 s later either", said === "All data deleted" && none(empty), JSON.stringify(empty));
  check("... the switches and the goal are a first visit's", on.goal === null && on.audio === "false" && on.range === "false" && on.filter === "true" && on.heardAs === "true", JSON.stringify(on));
  check("... both lines begin at that moment", after.pitch !== null && after.pitch < 0.3 && after.resonance < 0.3, JSON.stringify({ before: drawn, after }));
  await closeSettings(p); const dock = await p.evaluate(() => ({ recording: document.querySelector("[data-practice-dock]").dataset.recording, note: document.querySelector('[data-practice-dock] input[aria-label="Session notes"]').value, toast: !!document.querySelector("[data-saved-toast]") }));
  check("... no recording goes on, the note is gone, listening goes on", dock.recording === "0" && dock.note === "" && !dock.toast && await p.evaluate(() => document.body.innerText.includes("Mic off")), JSON.stringify(dock));
  await tab(p, "Pitch & Resonance"); await sleep(200); check("... both graphs are on again", await p.evaluate(() => document.querySelectorAll("[data-graph]").length === 2));
  await tab(p, "Voice Shaper"); await sleep(500); const vp = await p.evaluate(() => document.querySelector("[data-vp-phase]").dataset.vpPhase); check("... the Voice Shaper's phrase is gone", vp !== "preview", vp);
  await tab(p, "Dashboard"); const t0 = Date.now(); await sleep(2000);

  await p.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.innerText.includes("Mic off")).click()); await p.waitForSelector("[data-last-minute=ready]", { timeout: 8000 }); const length = (await says("[data-last-minute-time]")).split("/")[1].trim(), seconds = Number(length.split(":")[0]) * 60 + Number(length.split(":")[1]);
  check("... the last minute of sound begins there too", seconds < 14 && Date.now() - t0 < 14000, length); if (shots) await p.screenshot({ path: path.join(shots, "last-minute.png") });
  await deleteEverything(p); await closeSettings(p); check("after Mic off: the last minute goes", await p.evaluate(() => !document.querySelector("[data-last-minute]") && ![...document.querySelectorAll("button")].some((b) => /last minute/i.test(b.innerText)))); if (shots) await p.screenshot({ path: path.join(shots, "deleted-off.png") });
  await p.reload({ waitUntil: "domcontentloaded" }); await p.waitForSelector(SHEET); check("the next visit is a first one", await p.evaluate((s) => document.querySelector(s).dataset.variant === "first" && !document.querySelector(`${s} input:checked`), SHEET));
  check("no error in the page", p.notes.filter((n) => !/ERR_|Failed to load resource|huggingface|fetch/i.test(n)).length === 0, p.notes.slice(0, 3).join(" | "));
});

await part("export", null, {}, async (c) => {
  const p = await c.b.newPage(); await p.goto(U, { waitUntil: "domcontentloaded" }); await p.waitForSelector(SHEET); await p.keyboard.press("Escape"); await sleep(300); const made = 10, each = 12000;
  await p.evaluate((n) => new Promise((ok) => { const q = indexedDB.open("syrinx"); q.onsuccess = () => { const t = q.result.transaction("sessions", "readwrite"); for (let i = 1; i <= n; i++) t.objectStore("sessions").add({ id: i, startedAt: 1.7e12 + 1e6 * i, endedAt: 1.7e12 + 1e6 * i + 3e5, durationSeconds: 300, sessionType: "freeform", notes: "" }); t.oncomplete = () => { q.result.close(); ok(); }; }; }), made);
  for (let id = 1; id <= made; id++) await addFrames(p, each, id);
  await p.evaluate(() => { // the file stays in the page: nothing is downloaded. window.failExport: the read of the next session's frames breaks off
    HTMLAnchorElement.prototype.click = function () { fetch(this.href).then((r) => r.json()).then((j) => { window.file = j; }); };
    const read = IDBIndex.prototype.openCursor; IDBIndex.prototype.openCursor = function (...a) { if (window.failExport) { window.failExport = false; this.objectStore.transaction.abort(); } return read.apply(this, a); };
  });
  const run = async (fails) => {
    await openSettings(p); await press(p, "[data-settings-delete]"); await p.waitForSelector("[data-settings-delete-everything]");
    return p.evaluate(async (fail) => {
      const said = [], look = () => { const t = document.querySelector("[data-settings-status]").innerText; if (t && said.at(-1) !== t) said.push(t); }, wait = async (ms) => { for (const end = performance.now() + ms; performance.now() < end; await new Promise((r) => setTimeout(r, 10))) look(); };
      const button = (t) => [...document.querySelectorAll("[data-settings-delete-confirm] button")].find((b) => b.textContent.trim() === t), first = button("Export first"), all = button("Delete everything");
      if (fail) { first.click(); await wait(1500); while (said.at(-1) !== "Export complete!") await wait(50); await wait(1200); window.file = null; window.failExport = true; } // the message before goes 2 s after it came
      first.click(); await wait(fail ? 5 : 200); all.click(); await wait(fail ? 3000 : 1000); for (let i = 0; !fail && said.at(-1) !== "All data deleted" && i < 300; i++) await wait(100); await wait(300); return said;
    }, fails);
  };
  const failed = await run(true), stays = await ids(p), now = await p.evaluate(() => document.querySelector("[data-settings-status]").innerText); await closeSettings(p);
  check("an export that fails, and Delete everything pressed meanwhile: nothing is deleted, the words stay", /^Export failed: /.test(failed.at(-1)) && now === failed.at(-1) && stays.sessions.length === made && Object.values(stays.frames).every((n) => n === each), JSON.stringify({ failed, now, sessions: stays.sessions.length }));
  await p.evaluate(() => { window.file = null; }); const said = await run(false), left = await ids(p); await p.waitForFunction(() => window.file, { timeout: 10000 }).catch(() => {});
  const file = await p.evaluate(() => { const by = {}; for (const f of window.file?.frames ?? []) by[f.sessionId] = (by[f.sessionId] ?? 0) + 1; return { sessions: window.file?.sessions.length ?? 0, full: Object.values(by) }; });
  check("Export first, and Delete everything .2 s later: the file has every frame of every session, then all is deleted", file.sessions === made && file.full.length === made && file.full.every((n) => n === each) && nothing(left) && said.at(-1) === "All data deleted", JSON.stringify({ file, said, left }));
});

await part("failing", wav, {}, async (c) => {
  const p = await listen(c.b, U, { goal: "feminine", probed: false }), faults = p.notes;
  await p.evaluate(() => { // window.fail: the next write of frames is held for 0.8 s and then fails
    const add = IDBObjectStore.prototype.add; IDBObjectStore.prototype.add = function (...a) {
      if (window.fail && this.name === "frames") { window.fail = false; window.failing = true; const end = performance.now() + 800, hold = () => { if (performance.now() < end) this.count().onsuccess = hold; else { this.transaction.abort(); window.failing = false; } }; hold(); }
      return add.apply(this, a);
    };
    for (const [P, k] of [["ObjectStore", "clear"], ["ObjectStore", "put"], ["ObjectStore", "add"], ["Index", "openCursor"]]) { const of = window[`IDB${P}`].prototype, f = of[k]; of[k] = function (...a) { if (window.failNext === k) { window.failNext = null; (this.objectStore ?? this).transaction.abort(); } return f.apply(this, a); }; } // the next one fails
  });
  for (const how of ["everything", "the session, in History"]) {
    await recordFor(p, 2500); const { sessions: [gone] } = await ids(p); if (how !== "everything") await tab(p, "History"); else { await openSettings(p); await press(p, "[data-settings-delete]"); await p.waitForSelector("[data-settings-delete-everything]"); }
    await p.evaluate(() => { window.fail = true; }); await p.waitForFunction(() => window.failing, { polling: 20, timeout: 5000 });
    if (how === "everything") await press(p, "[data-settings-delete-everything]"); else await p.evaluate((id) => window.dispatchEvent(new CustomEvent("syrinx:abort-recording", { detail: { sessionId: id } })), gone); // as its card does; the list leaves out the running one
    await sleep(2500); const left = (await ids(p)).frames[gone] ?? 0; if (how === "everything") await closeSettings(p); else await tab(p, "Dashboard");
    await recordFor(p, 2500); await press(p, "[data-dock-record]"); await sleep(1500); const x = await ids(p), now = x.sessions.at(-1);
    check(`a write that fails while ${how} is deleted: the next recording holds its own frames only`, now !== gone && x.frames[now] > 60 && (x.frames[gone] ?? 0) === (how === "everything" ? 0 : left), JSON.stringify({ gone, left, ...x }));
    await deleteEverything(p); await closeSettings(p);
  }
  await recordFor(p, 1500); await p.evaluate(() => { window.failNext = "clear"; }); const no = await deleteEverything(p), goes = (await dock(p)).recording;
  check("a deletion that fails once: nothing is deleted, the recording goes on, and the reason is not blocked storage", no === "That couldn't be deleted, so nothing has changed. Please try again." && goes === "1" && (await ids(p)).sessions.length === 1, JSON.stringify({ no, goes }));
  await p.evaluate(() => { window.failNext = "put"; }); await press(p, AUDIO); await sleep(500); const keep = await p.evaluate((s) => [document.querySelector(s).getAttribute("aria-checked"), document.querySelector("[data-settings-not-saved] [role=status]").textContent], AUDIO);
  check("... a setting that fails once: the same", keep.join() === "false,That couldn't be saved, so nothing has changed. Please try again.", keep.join()); await closeSettings(p);
  await press(p, "[data-dock-record]"); await sleep(1200); // that recording ends
  const fail = (k) => p.evaluate((x) => { window.failNext = x; }, k); await fail("add"); await press(p, "[data-dock-record]"); await sleep(600); const rec = await p.evaluate(() => document.querySelector("[data-practice-dock] [role=alert]")?.innerText);
  await fail("openCursor"); await tab(p, "History"); await sleep(600); const list = await p.evaluate(() => document.querySelector("p.text-red-400")?.parentElement.innerText.replace(/\n+/g, " | ")); await tab(p, "Dashboard");
  check("... a recording that does not start and a History that does not come: the same", rec === "Couldn't start recording. Please try again." && list === "Couldn't load your sessions | Please try again.", JSON.stringify({ rec, list }));
  await recordFor(p, 3500); await p.evaluate(() => { const add = IDBObjectStore.prototype.add; window.noFrames = true; IDBObjectStore.prototype.add = function (...a) { if (window.noFrames && this.name === "frames") this.transaction.abort(); return add.apply(this, a); }; }); await sleep(1500);
  await press(p, "[data-dock-record]"); await sleep(1200); const short = (await dock(p)).toast; await p.evaluate(() => { window.noFrames = false; }); if (shots) await p.screenshot({ path: path.join(shots, "without-its-end-1280.png") });
  check("a Stop & save whose last frames cannot be written: saved, and the page says that the end is missing", /^✓ Session saved without its end · 0:0[23] Show session ✕$/.test(short ?? ""), short); await recordFor(p, 1500); await press(p, "[data-dock-record]"); await sleep(1200); const whole = (await dock(p)).toast;
  check("... the next one is saved whole, and says nothing of the kind", /^✓ Session saved · 0:0[12] /.test(whole ?? ""), whole);
  await recordFor(p, 4000); await fail("put"); await press(p, "[data-dock-record]"); await sleep(1500); const told = (await dock(p)).toast, last = () => p.evaluate(() => new Promise((ok) => { const q = indexedDB.open("syrinx"); q.onsuccess = () => { q.result.transaction("sessions").objectStore("sessions").getAll().onsuccess = (e) => { q.result.close(); const s = e.target.result.at(-1); ok({ id: s.id, ended: s.endedAt != null, seconds: s.durationSeconds ?? null }); }; }; })), open = await last();
  if (shots) await p.screenshot({ path: path.join(shots, "not-saved-1280.png") });
  check("a Stop & save that fails: the page says so, and when it will be saved", (told ?? "").startsWith("The recording couldn't be saved now; it will be saved the next time you open this page.") && !open.ended, JSON.stringify({ told, open }));
  await p.reload({ waitUntil: "domcontentloaded" }); await p.waitForSelector(SHEET); await sleep(1500); const then = await last(); check("... and so it is, when the page is only loaded again", then.id === open.id && then.ended && then.seconds >= 3 && then.seconds <= 5, JSON.stringify(then));
  check("... no error in the page", !faults.some((n) => n.startsWith("page:")), faults.join(" | "));
});

await part("sound", wav, {}, async (c) => {
  const p = await listen(c.b, U, { goal: "feminine", probed: false }), said = () => p.evaluate(() => document.querySelector("[data-settings-status]").innerText), stop = async () => { await press(p, "[data-dock-record]"); await sleep(1500); return (await dock(p)).toast; };
  await p.evaluate(() => { // no file goes to the disk; the next recorder, and the next deletion of one row, fail
    HTMLAnchorElement.prototype.click = function () { if (!this.download) this.dispatchEvent(new MouseEvent("click", { bubbles: true })); };
    const R = window.MediaRecorder; window.MediaRecorder = class extends R { constructor(...a) { if (window.failRecorder) { window.failRecorder = false; throw new DOMException("no", "NotSupportedError"); } super(...a); } };
    const f = IDBObjectStore.prototype.delete; IDBObjectStore.prototype.delete = function (...a) { if (window.failDelete && this.name === "sessions") { window.failDelete = false; this.transaction.abort(); } return f.apply(this, a); };
  });
  const words = async () => { await openSettings(p); await press(p, "[data-settings-delete]"); await p.waitForSelector("[data-settings-delete-everything]"); await sleep(400); const first = await p.evaluate(() => document.querySelector("[data-settings-delete-confirm] button").innerText); await p.evaluate(() => document.querySelector("[data-settings-delete-confirm] button").click()); await sleep(900); return [first, await said()]; };
  const shut = async () => { await closeSettings(p); await closeSettings(p); return p.evaluate(() => !document.querySelector("[data-settings-delete]")); }; // the first Escape only closes the box of the deletion
  await openSettings(p); await press(p, AUDIO); await sleep(400); await closeSettings(p);
  await p.evaluate(() => { window.failRecorder = true; }); await recordFor(p, 2500); const none = await stop();
  if (shots) for (const [width, height] of [[1280, 800], [360, 690]]) { await p.setViewport({ width, height }); await sleep(300); await p.screenshot({ path: path.join(shots, `without-its-sound-${width}.png`) }); }
  await p.setViewport({ width: 1280, height: 800 });
  check("\"Keep audio\" is on and the recorder fails: saved, and the page says that the sound is missing", /^✓ Session saved without its sound · 0:0[23] Show session ✕$/.test(none ?? ""), none);
  const without = await words(); await shut(); check("no sound is kept: the export says nothing of it", without.join("|") === "Export first|Export complete!", without.join("|"));
  await recordFor(p, 2500); const whole = await stop(); check("... the next recorder works: saved, and nothing of the kind", /^✓ Session saved · 0:0[23] /.test(whole ?? ""), whole);
  await sleep(2000); const left = await words(); if (shots) await p.screenshot({ path: path.join(shots, "export-first-1280.png") });
  await p.setViewport({ width: 360, height: 690 }); await sleep(300); const box = await p.evaluate(() => { const r = document.querySelector("[data-settings-delete-confirm]"), b = [...r.querySelectorAll("button")], o = r.getBoundingClientRect(); return b.every((e) => { const x = e.getBoundingClientRect(); return x.left >= o.left && x.right <= o.right && e.scrollWidth <= e.clientWidth + 1; }); }); if (shots) await p.screenshot({ path: path.join(shots, "export-first-360.png") });
  check("sound is kept: the button before a deletion and the message after an export say that the file has none", left.join("|") === "Export first (without the sound)|Export complete, without the sound recordings", left.join("|")); check("... the buttons stay inside their box at 360 px", box);
  check("... Settings closes over it", await shut()); await tab(p, "History"); await sleep(600); await p.evaluate(() => document.querySelector("[data-session-id] button").click()); await sleep(600); const all = (await ids(p)).sessions.length;
  const remove = async () => { p.once("dialog", (d) => d.accept()); await p.evaluate(() => [...document.querySelectorAll("[data-session-id] button")].find((b) => b.innerText === "Delete session").click()); await sleep(1200); return { words: await p.evaluate(() => document.querySelector("[data-session-id] [role=alert]")?.innerText ?? null), there: (await ids(p)).sessions.length }; };
  await p.evaluate(() => { window.failDelete = true; }); const no = await remove(); if (shots) { await p.evaluate(() => document.querySelector("[data-session-id] [role=alert]")?.scrollIntoView({ block: "center" })); await sleep(200); await p.screenshot({ path: path.join(shots, "not-deleted-360.png") }); }
  check("History: a session that cannot be deleted stays, and its card says so", no.words === "Couldn't delete this session. Please try again." && no.there === all, JSON.stringify(no));
  const yes = await remove(); check("... pressed again it goes, and the words with it", yes.words === null && yes.there === all - 1, JSON.stringify(yes));
  check("... no error in the page", !p.notes.some((n) => n.startsWith("page:")), p.notes.filter((n) => n.startsWith("page:")).join(" | "));
});

await part("saving", wav, {}, async (c) => {
  const p = await listen(c.b, U, { goal: "masculine", probed: false }); const said = [], left = []; let slowest = 0;
  for (const gap of [5, 100, 300, 600, 900, 1200, 1500, 1800]) {
    await recordFor(p, 1500); await addFrames(p, 144000); await openSettings(p); await press(p, "[data-settings-delete]"); await p.waitForSelector("[data-settings-delete-everything]"); await sleep(100);
    const toast = await p.evaluate(async (g) => { // any message from the deletion's end on
      let deleted = false, saved = null; const look = () => { const t = document.querySelector("[data-saved-toast]")?.innerText ?? null; if (/All data deleted/.test(document.querySelector("[data-settings-status]").innerText)) deleted = true; if (t && deleted) saved = t; };
      document.querySelector("[data-dock-record]").click(); await new Promise((r) => setTimeout(r, g)); const t0 = performance.now(); document.querySelector("[data-settings-delete-everything]").click(); let ms = null;
      while (performance.now() - t0 < 9000 && (!deleted || performance.now() - t0 < ms + 1500)) { look(); if (deleted) ms ??= performance.now() - t0; await new Promise((r) => setTimeout(r, 20)); } return { saved, ms };
    }, gap);
    slowest = Math.max(slowest, toast.ms ?? Infinity); if (toast.saved) said.push(`${gap} ms: ${toast.saved.replace(/\s+/g, " ")}`); const x = await ids(p); if (!nothing(x)) left.push(`${gap} ms: ${JSON.stringify(x)}`); await closeSettings(p); await sleep(200);
  }
  check("an hour is being saved, everything is deleted 5 to 1800 ms later: no \"Session saved\"", said.length === 0, said.join(" | ")); check("... and nothing is left", left.length === 0, left.join(" | ")); check("... it does not take long", slowest < 6000, `${Math.round(slowest)} ms at most`);
  // The same with Mic off, which takes the dashboard away while the hour is being saved.
  await recordFor(p, 1500); await addFrames(p, 144000); await openSettings(p); await press(p, "[data-settings-delete]"); await p.waitForSelector("[data-settings-delete-everything]"); await sleep(100);
  const words = await p.evaluate(async () => { const seen = new Set(), look = () => { const t = document.querySelector("[data-saved-toast]")?.innerText; if (t) seen.add(t.replace(/\s+/g, " ")); }; document.querySelector("[data-dock-mic-off]").click(); document.querySelector("[data-settings-delete-everything]").click(); for (const end = performance.now() + 5000; performance.now() < end; await new Promise((r) => setTimeout(r, 20))) look(); return [...seen]; });
  check("Mic off and then everything deleted, in the same tab: no message that it was, and nothing is left", words.length === 0 && nothing(await ids(p)), words.join(" | "));
});

await part("tabs", wav, {}, async (c) => {
  const first = await c.b.newPage(); await first.setViewport({ width: 1280, height: 800 }); await first.goto(U, { waitUntil: "domcontentloaded" }); await first.waitForSelector(SHEET); await first.keyboard.press("Escape"); await sleep(200);
  await openSettings(first); for (const s of [AUDIO, "[data-settings-pitch-range]", "[data-settings-voice-gate] [role=switch]", "[data-settings-lab-switch]", '[data-layout-choice="meters"]']) { await press(first, s); await sleep(80); } await closeSettings(first);
  const p = await listen(c.b, U, { goal: "feminine" }); await sleep(3000); await p.type('[data-practice-dock] input[aria-label="Session notes"]', "my note");
  const shown = () => p.evaluate(() => ({ lab: [...document.querySelectorAll("nav button")].some((b) => /Resonance lab/.test(b.textContent)), rows: !!document.querySelector('[data-layout="rows"]'), target: /target/.test(document.querySelector("[data-dashboard]")?.innerText ?? "") }));
  const width = () => p.evaluate(async () => { const T = window.__live; T.full.pitch.length = 0; await new Promise((r) => setTimeout(r, 2700)); const f = T.full.pitch.at(-1), xs = (f?.lines ?? []).flatMap((l) => l.p.filter((_, i) => i % 3 === 0)); return f ? (xs.length ? +((Math.max(...xs) - Math.min(...xs)) / f.w).toFixed(2) : 0) : null; });
  await sleep(9000); await recordFor(p, 500); const before = { ...await shown(), line: await width(), ...await dock(p) }, was = await kept(p);
  const said = await deleteEverything(first); await sleep(400); const after = { ...await dock(p), ...await shown(), line: await width() }; if (shots) await p.screenshot({ path: path.join(shots, "tabs-1280.png") }); const x = await ids(p), k = await kept(p);
  check("two tabs: everything deleted in the first while the second records", said === "All data deleted" && was.frames > 60 && before.recording === "1" && nothing(x) && k.settings === 0 && k.local.length === 0, JSON.stringify({ frames: was.frames, ...x, local: k.local }));
  check("... the second stops and says so, no note is left", after.recording === "0" && /^Recording stopped: all data was deleted in another tab\.( ✕)?$/.test(after.toast ?? "") && after.note === "", JSON.stringify(after));
  check("... its line begins at that moment, its settings are a first visit's", before.line > 0.5 && after.line !== null && after.line < 0.3 && before.lab && !after.lab && before.target && !after.target && before.rows !== after.rows, JSON.stringify({ before, after }));
  await openSettings(p); const on = await p.evaluate((a) => ({ audio: document.querySelector(a).getAttribute("aria-checked"), range: document.querySelector("[data-settings-pitch-range]").getAttribute("aria-checked"), filter: document.querySelector("[data-settings-voice-gate] [role=switch]").getAttribute("aria-checked"), goal: document.querySelector("[role=dialog] input[data-direction]:checked")?.dataset.direction ?? null }), AUDIO);
  check("... in its Settings too", on.audio === "false" && on.range === "false" && on.filter === "true" && on.goal === null, JSON.stringify(on));
  // With Settings open in the second tab.
  await press(first, AUDIO); await sleep(200); await press(p, "[data-settings-pitch-range]"); await sleep(200); await closeSettings(p); await openSettings(p); await sleep(200); const open0 = await p.evaluate((a) => document.querySelector(a).getAttribute("aria-checked"), AUDIO);
  await closeSettings(first); await deleteEverything(first); await sleep(400); const open1 = await p.evaluate((a) => [document.querySelector(a).getAttribute("aria-checked"), document.querySelector("[data-settings-pitch-range]").getAttribute("aria-checked")].join(), AUDIO); check("... also while they are open there", open0 === "true" && open1 === "false,false", `${open0} -> ${open1}`); await closeSettings(p); await closeSettings(first);
  await p.setViewport({ width: 360, height: 690 }); await sleep(8200); check("... the message goes by itself", (await dock(p)).toast === null, JSON.stringify(await dock(p)));
  await recordFor(p, 2000); await deleteEverything(first); await sleep(300); const small = await p.evaluate(() => { const r = document.querySelector("[data-saved-toast]")?.getBoundingClientRect(), d = document.querySelector("[data-practice-dock]").getBoundingClientRect(); return r && { left: Math.round(r.left), right: Math.round(r.right), bottom: Math.round(r.bottom), dock: Math.round(d.top) }; }); if (shots) await p.screenshot({ path: path.join(shots, "tabs-360.png") });
  check("360x690: the message is on the screen", !!small && small.left >= 0 && small.right <= 360 && small.bottom <= 690, JSON.stringify(small)); await closeSettings(first);
  // Settings lies over the second tab: the message waits until it is closed.
  await recordFor(p, 1500); await openSettings(p); await deleteEverything(first); await sleep(8700); await closeSettings(p);
  const waited = await p.evaluate(() => { const t = document.querySelector("[data-saved-toast]"), r = t?.getBoundingClientRect(); return !!t && !t.closest("[inert]") && t.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }); await sleep(8300);
  check("Settings open there for longer than the message lasts: it is on the screen once they are closed, and goes 8 s later", waited && (await dock(p)).toast === null, String(waited)); await closeSettings(first);
  // The session alone, in the first tab's History.
  await p.setViewport({ width: 1280, height: 800 }); await sleep(300); await recordFor(p, 2500); await tab(first, "History"); await sleep(800); await first.evaluate(() => document.querySelector("[data-session-id] button").click()); await sleep(600);
  first.once("dialog", (d) => d.accept()); const pressed = await first.evaluate(() => { const b = [...document.querySelectorAll("[data-session-id] button")].find((x) => /delete/i.test(x.innerText)); b?.click(); return !!b; });
  await sleep(2500); const one = await dock(p), y = await ids(p); check("its session is deleted in the first tab's History: the recording stops and says so, nothing is left", pressed && one.recording === "0" && /^Recording stopped: its session was deleted\.( ✕)?$/.test(one.toast ?? "") && nothing(y), JSON.stringify({ pressed, ...one, ...y }));
  await recordFor(p, 2500); await press(p, "[data-dock-record]"); await sleep(1500); const z = await ids(p), last = await dock(p); check("... the next recording there is saved", /Session saved/.test(last.toast ?? "") && z.sessions.length === 1 && Object.keys(z.frames).join() === String(z.sessions[0]), JSON.stringify({ ...last, ...z }));
  // While the second tab saves an hour.
  const toasts = []; for (const gap of [0, 400, 900, 1400]) { await recordFor(p, 1500); await addFrames(p, 144000); if (!await first.$("[data-settings-delete]")) await openSettings(first); await press(p, "[data-dock-record]"); await sleep(gap); await closeSettings(first); await deleteEverything(first); await sleep(1500); for (let k = 0; k < 40 && (await dock(p)).recording === "1"; k++) await sleep(50); const d = await dock(p), i = await ids(p); if (/Session saved/.test(d.toast ?? "") || d.recording !== "0" || !nothing(i)) toasts.push(JSON.stringify({ gap, ...d, ...i })); await closeSettings(first); }
  check("everything deleted while the second tab saves: nothing left, no \"Session saved\"", toasts.length === 0, toasts.join(" | "));
  check("... listening goes on, no error in the page", await p.evaluate(() => document.body.innerText.includes("Mic off")) && !p.notes.some((n) => n.startsWith("page:")), p.notes.filter((n) => n.startsWith("page:")).join(" | "));
});

await part("start", null, {}, async (c) => {
  const p = await c.b.newPage(), holder = await c.b.newPage(); await p.goto(U, { waitUntil: "domcontentloaded" }); await p.waitForSelector(SHEET); await sleep(300); await holder.goto(U + "THIRD_PARTY_NOTICES.txt");
  await holder.evaluate(() => new Promise((ok) => { const q = indexedDB.open("syrinx"); q.onsuccess = () => { const t = q.result.transaction("sessions", "readwrite"), s = t.objectStore("sessions"); s.add({ id: 5, startedAt: 1.7e12, endedAt: 1.7e12 + 5000, durationSeconds: 5, sessionType: "freeform", notes: "" }); s.add({ id: 6, startedAt: 1.71e12, sessionType: "freeform", notes: "" }); t.oncomplete = () => { q.result.close(); ok(); }; }; }));
  for (const [n, id] of [[200, 5], [200, 6], [3000, 3], [50, 4], [120, 9]]) await addFrames(holder, n, id);
  const front = await c.b.newPage(), away = async () => { await p.bringToFront(); await p.reload({ waitUntil: "domcontentloaded" }); await p.waitForSelector(SHEET); await sleep(300); await front.bringToFront(); await sleep(2500); return p.evaluate(() => document.hidden); };
  await holder.evaluate(() => { navigator.locks.request("syrinx-recording-9", () => new Promise(() => {})); }); const hidden = await away(), x = await ids(p);
  check("frames without a session go once the page is in the background; a session's own stay, and those of a recording in another tab", hidden && JSON.stringify(x) === JSON.stringify({ sessions: [5, 6], frames: { 5: 200, 6: 200, 9: 120 } }), JSON.stringify({ hidden, ...x }));
  await holder.close(); await away(); const y = await ids(p); check("... those too once that tab is closed", JSON.stringify(y.frames) === JSON.stringify({ 5: 200, 6: 200 }), JSON.stringify(y));
});

await part("large", wav, {}, async (c) => {
  const holder = await c.b.newPage(); await holder.goto(U, { waitUntil: "domcontentloaded" }); await holder.waitForSelector(SHEET); await sleep(300); await holder.goto(U + "THIRD_PARTY_NOTICES.txt");
  const session = (id) => holder.evaluate((k) => new Promise((ok) => { const q = indexedDB.open("syrinx"); q.onsuccess = () => { const t = q.result.transaction("sessions", "readwrite"); t.objectStore("sessions").add({ id: k, startedAt: 1.7e12 + 3e6 * k, endedAt: 1.7e12 + 3e6 * k + 2.5e6, durationSeconds: 2500, sessionType: "freeform", notes: "" }); t.oncomplete = () => { q.result.close(); ok(); }; }; }), id);
  for (const id of [1, 2, 4]) { await session(id); await addFrames(holder, 100000, id); }
  await addFrames(holder, 60000, 3); // 25 minutes whose session is gone
  const waits = [], saves = [], p = await listen(c.b, U, { goal: "feminine", probed: false }), left = (id) => p.evaluate((k) => new Promise((ok) => { const q = indexedDB.open("syrinx"); q.onsuccess = () => { q.result.transaction("frames").objectStore("frames").index("sessionId").count(k).onsuccess = (e) => { q.result.close(); ok(e.target.result); }; }; }), id); await p.bringToFront();
  const start = async () => { waits.push(await p.evaluate(async () => { const t0 = performance.now(); document.querySelector("[data-dock-record]").click(); while (document.querySelector("[data-practice-dock]").dataset.recording !== "1" && performance.now() - t0 < 12000) await new Promise((r) => setTimeout(r, 5)); return Math.round(performance.now() - t0); })); }, stop = async () => { saves.push(await p.evaluate(async () => { const t0 = performance.now(); document.querySelector("[data-dock-record]").click(); while (document.querySelector("[data-practice-dock]").dataset.recording !== "0" && performance.now() - t0 < 20000) await new Promise((r) => setTimeout(r, 5)); return Math.round(performance.now() - t0); })); };
  await start(); await sleep(700); await stop(); await start(); await stop(); const then = await left(3); for (const end = Date.now() + 60000; Date.now() < end && await left(3); await sleep(1000)); const lost = await left(3);
  await tab(p, "History"); await p.waitForSelector('[data-session-id="2"]'); await p.evaluate(() => document.querySelector('[data-session-id="2"] button').click()); await sleep(2500); p.once("dialog", (d) => d.accept()); await p.evaluate(() => [...document.querySelectorAll('[data-session-id="2"] button')].find((b) => /delete/i.test(b.innerText)).click()); await sleep(150); await start();
  const card = await p.evaluate(() => !!document.querySelector('[data-session-id="2"]')); for (const end = Date.now() + 60000; Date.now() < end && await left(2); await sleep(1000)); const own = await left(2); await stop();
  check("300,000 frames: a recording starts within half a second, right after the page came, while a long lost stretch goes, and right after a session of 40 minutes was deleted", waits.length === 3 && waits.every((ms) => ms < 500), `${waits.join(", ")} ms`);
  check("... and each one is saved within half a second", saves.length === 3 && saves.every((ms) => ms < 500), `${saves.join(", ")} ms`);
  check("... the lost frames go, and so do the deleted session's, whose card goes at once", then > 0 && lost === 0 && own === 0 && !card && await left(1) === 100000 && await left(4) === 100000, JSON.stringify({ then, lost, own, card }));
});
srv.close();
console.log(bad ? `${bad} failed` : "all passed"); process.exit(bad ? 1 : 0);
