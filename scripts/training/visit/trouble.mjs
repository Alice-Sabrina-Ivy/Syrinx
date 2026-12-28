// trouble.mjs — the Training tab when things go wrong, in the BUILT page (person.js is the visitor, with public speech; their microphone hears the page 20 dB
// over their own voice): no microphone, refused, unplugged in the middle of a sentence; nobody speaks, only noise; another tab, another browser tab, X, all
// in the middle; a double tap; half a sentence; a loudspeaker that is not let on; a session recording that runs beside it; Voice Shaper that does not start, or
// breaks off.
//
//   npm run build && node scripts/training/visit/trouble.mjs [--dist=dist] [--port=4195] [--profile=<browser profile with the models>] [--only=<regular expression>] [--out=<dir>]
//   (needs build/cue-strip-smoke/speech-woman.wav: scripts/cue-strip-smoke-wavs.mjs; the models' host is blocked)
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chrome, serve, sleep } from "../../live-check/browser.mjs";
import { person } from "./person.js";

const repo = fileURLToPath(new URL("../../..", import.meta.url)), arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const PORT = Number(arg("port", "4195")), ONLY = new RegExp(arg("only", "")), OUT = arg("out", ""), SPEECH = path.join(repo, "build/cue-strip-smoke/speech-woman.wav"), dist = path.resolve(repo, arg("dist", "dist"));
if (!existsSync(SPEECH) || !existsSync(path.join(dist, "index.html"))) { console.error("need a build and build/cue-strip-smoke/speech-woman.wav"); process.exit(2); }
if (OUT) mkdirSync(OUT, { recursive: true });
let failed = 0, passed = 0; const check = (name, ok, detail = "") => { if (ok) passed++; else failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail === "" ? "" : `  (${detail})`}`); };
/** where a sentence ends in the speech: the first rest of .25 s after 2.5 s */
const SENTENCE_S = (() => { const b = readFileSync(SPEECH), rate = b.readUInt32LE(24), n = Math.round(rate / 40), e = []; for (let i = 44; i + 2 * n < b.length && e.length < 400; i += 2 * n) { let s = 0; for (let k = 0; k < n; k++) s += b.readInt16LE(i + 2 * k) ** 2; e.push(s / n); } const loud = e.toSorted((a, b) => a - b)[Math.floor(0.9 * e.length)]; for (let i = 100; i < e.length - 10; i++) if (e.slice(i, i + 10).every((v) => v < loud / 1000)) return i / 40 + 0.1; return 3.2; })();

const srv = await serve(dist, PORT, (u) => (u === "/person/talk.wav" ? SPEECH : null)), hosts = new Set(); let c = null;
/** a page with the microphone's owner in it, the goal chosen, the Training tab open */
async function open({ mic = true, before = null, ...how } = {}) {
  await c?.close(); c = await chrome({ from: arg("profile", "") || null, args: ["--mute-audio", "--host-resolver-rules=MAP huggingface.co 0.0.0.0, MAP *.huggingface.co 0.0.0.0, MAP *.hf.co 0.0.0.0"] });
  const page = await c.b.newPage(), errors = []; await page.setViewport({ width: 448, height: 890, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); page.on("pageerror", (e) => errors.push(String(e))); page.on("request", (r) => { if (/^http/.test(r.url())) hosts.add(new URL(r.url()).host); });
  await (await page.createCDPSession()).send("Emulation.setFocusEmulationEnabled", { enabled: true }); await page.evaluateOnNewDocument(person, { sounds: { talk: "/person/talk.wav" }, echoDb: 10, ...how }); if (before) await page.evaluateOnNewDocument(before);
  await page.goto(`http://localhost:${PORT}/Syrinx/`, { waitUntil: "domcontentloaded" }); await page.waitForSelector("[data-dialog=direction]", { timeout: 60000 });
  await page.evaluate(() => document.querySelector('[role=dialog] input[data-direction="feminine"]').closest("label").click()); await sleep(200);
  await page.evaluate((mic) => [...document.querySelectorAll("[role=dialog] button")].find((b) => (mic ? /allow the microphone|Start practicing/ : /Not now/).test(b.textContent)).click(), mic); if (mic) await page.waitForFunction(() => document.body.innerText.includes("Mic off"), { timeout: 60000 });
  const V = { page, errors, sel: (css, timeout = 30000) => page.waitForSelector(css, { timeout }).then(() => true, () => false), press: async (css) => { await page.waitForSelector(css, { visible: true, timeout: 20000 }); await sleep(550); await page.tap(css); }, // (a tap within half a second of a new screen is the second of a double one)
    tab: async (name) => { await page.evaluate((n) => [...document.querySelectorAll("nav button")].find((b) => b.textContent.trim() === n).click(), name); await sleep(150); }, part: () => page.evaluate(() => document.querySelector("[data-training]")?.dataset.training ?? null),
    says: () => page.evaluate(() => document.querySelector("[data-training]")?.innerText.replace(/\s+/g, " ") ?? document.body.innerText.replace(/\s+/g, " ")), until: (re, timeout = 30000) => page.waitForFunction((r) => new RegExp(r).test(document.querySelector("[data-training]")?.innerText ?? ""), { timeout, polling: 50 }, re).then(() => true, () => false),
    speak: (seconds = SENTENCE_S) => page.evaluate((s) => window.__person.say("talk", { seconds: s, gain: 0.6 }), seconds), hush: () => page.evaluate(() => window.__person.hush()), at: (p) => page.waitForFunction((q) => document.querySelector("[data-training]")?.dataset.training === q, { timeout: 40000 }, p).then(() => true, () => false),
    ends: async () => { while (await page.$("[data-training-line]")) await V.press("[data-training-line]"); await V.press("[data-training-done]"); }, // (lines to read: one after the other)
    playing: () => page.evaluate(() => window.__person.playing()), shot: (n) => (OUT ? page.screenshot({ path: path.join(OUT, `${n}.png`) }) : null) };
  await V.tab("Training"); await V.sel("[data-training=start]"); return V;
}
const YOU = ".tr-turn[data-who=you]";
/** from __off on, a sound that is begun never sounds and never ends: what a browser does that lets nothing out */
const MUTE = `{ const make = BaseAudioContext.prototype.createBufferSource; BaseAudioContext.prototype.createBufferSource = function () { const s = make.call(this); if (window.__off) s.start = () => {}; return s; }; }`;
/** one sentence of the visitor's, when it is their turn */
async function sentence(V) { await V.sel(YOU); await sleep(300); await V.speak(); }
/** the first lines (a few seconds, then by hand) and both sentences: "Which one" */
async function toWhich(V) { await V.press("[data-training-start]"); await V.sel(YOU); await V.speak(6); await sleep(4500); await V.ends(); await V.hush(); await V.press("[data-training-next]"); await sentence(V); await V.until("2 of 2"); await sentence(V); await V.at("which"); }
async function toTries(V) { await toWhich(V); await V.page.waitForFunction(() => [...document.querySelectorAll(".tr-play")].every((b) => !b.disabled), { timeout: 40000 }); await V.press("[data-training-row=little] button.tr-pick-tx"); await sleep(150); await V.press("[data-training-next]"); await V.at("mouth"); await sleep(300); await V.press("[data-training-next]"); await V.at("tries"); }

const CASES = {
  async refused() {
    for (const [refuse, word] of [["NotAllowedError", /denied/i], ["NotFoundError", /microphone/i]]) {
      const V = await open({ mic: false, refuse }); await V.press("[data-training-start]"); const off = await V.sel("[data-training-mic]"), why = await V.page.evaluate(() => document.querySelector("[role=alert]")?.textContent ?? ""); await V.shot(`mic-${refuse}`);
      check(`${refuse}: the page says why, and has a button`, off && word.test(why), why); await V.page.evaluate(() => { window.__person.refuse = ""; }); await V.press("[data-training-mic]"); check("...which goes on where the visit was", await V.sel(YOU) && await V.part() === "talk"); check("no page errors", !V.errors.length, V.errors[0]);
    }
  },
  async unplugged() {
    const V = await open(); await V.press("[data-training-start]"); await V.sel(YOU); await V.ends(); check("Done at once: no number, and a way on", await V.until("too little of your voice") && await V.sel("[data-training-next]"));
    await V.press("[data-training-next]"); await sentence(V); await sleep(1200); await V.page.evaluate(() => window.__person.lose()); const off = await V.sel("[data-training-mic]"); await sleep(300); await V.shot("mic-lost"); const why = await V.page.evaluate(() => document.querySelector("[role=alert]")?.textContent ?? "");
    check("unplugged in the middle of a sentence: said so, nothing lost", off && /microphone/i.test(why), why); await V.press("[data-training-mic]"); await V.sel(YOU); check("...half a sentence does not count", /1 of 2/.test(await V.says()), await V.says());
    await sentence(V); check("...the whole one does", await V.until("2 of 2")); await V.speak(1); await sleep(500); await V.page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Mic off/.test(b.textContent)).click()); await V.sel("[data-training-mic]"); await V.press("[data-training-mic]"); await V.sel(YOU);
    check("the microphone turned off in the middle of the second: the same", /2 of 2/.test(await V.says()), await V.says()); check("no page errors", !V.errors.length, V.errors[0]);
  },
  async silence() {
    const V = await open(); await V.press("[data-training-start]"); await V.sel(YOU); await V.ends(); await V.press("[data-training-next]"); await V.sel(YOU);
    check("nobody speaks: after 8 s it asks for the right microphone", await V.until("I don’t hear you yet", 10000)); await V.shot("silence-8s"); check("...after 12 s to come nearer", await V.until("I didn’t hear you", 16000)); check("...and after the third time it stops and waits", await V.sel("[data-training-retry]", 32000)); await V.shot("silence"); await V.press("[data-training-retry]"); await sentence(V); check("...until somebody goes on", await V.until("2 of 2")); check("no page errors", !V.errors.length, V.errors[0]);
  },
  async noise() {
    const V = await open({ noiseDb: -42 }); await V.press("[data-training-start]"); await V.sel(YOU); await sleep(9000); const pts = await V.says(); await V.ends(); const after = await V.until("too little of your voice", 3000); await V.shot("noise");
    check("only noise: no voice is counted, and there is no number", after && /1 of 5/.test(pts), pts); await V.press("[data-training-next]"); check("...nor is it a sentence", await V.until("I didn’t hear you", 16000)); check("no page errors", !V.errors.length, V.errors[0]);
  },
  async away() {
    const V = await open(); await V.press("[data-training-start]"); await V.sel(YOU); await V.ends(); await V.press("[data-training-next]"); await sentence(V); await V.until("2 of 2"); await sentence(V); await sleep(1300); await V.tab("History"); await sleep(400); await V.tab("Training"); await V.sel(YOU);
    check("another tab in the middle of a sentence: it is asked for again", /2 of 2/.test(await V.says())); await V.hush(); await sentence(V); await V.at("which"); await V.page.waitForFunction(() => [...document.querySelectorAll(".tr-play")].every((b) => !b.disabled), { timeout: 40000 }); await V.press("[data-training-row=little] .tr-play"); await sleep(500); const on = await V.playing(); await V.tab("Dashboard"); await sleep(200);
    check("...while the page plays: it is still at once", on && !(await V.playing())); await V.tab("Training"); check("...and nothing was lost", await V.part() === "which" && await V.page.evaluate(() => [...document.querySelectorAll(".tr-play")].every((b) => !b.disabled)));
    await V.press("[data-training-row=little] button.tr-pick-tx"); await sleep(150); await V.press("[data-training-next]"); await V.at("mouth"); await sleep(300); await V.press("[data-training-next]"); await V.at("tries"); await V.page.waitForFunction(() => window.__person.played.at(-1)?.end === null, { timeout: 15000 }); await sleep(500);
    const hide = (h) => V.page.evaluate((h) => { Object.defineProperty(document, "hidden", { configurable: true, get: () => h }); document.dispatchEvent(new Event("visibilitychange")); }, h), n = () => V.page.evaluate(() => window.__person.played.length); await hide(true); await sleep(300); const quiet = !(await V.playing()), had = await n(); await sleep(4000); check("another browser tab while the page plays: still, and it stays so", quiet && await n() === had);
    await hide(false); await V.shot("away"); await V.press("[data-training-play]"); await V.sel(YOU); await sentence(V); check("...back again: a press goes on", await V.until("Try 2 of 3")); check("no page errors", !V.errors.length, V.errors[0]);
  },
  async stopped() {
    const V = await open(); await V.press("[data-training-start]"); await V.sel(YOU); await V.speak(5); await sleep(1500); await V.press("[data-training-close]"); check("X while somebody speaks", await V.part() === "start"); await V.hush(); await toTries(V); await V.page.waitForFunction(() => window.__person.played.at(-1)?.end === null, { timeout: 15000 }); await sleep(400);
    await V.press("[data-training-close]"); const asks = await V.sel("dialog[open] [data-training-leave]", 5000); await sleep(200); check("X while the page plays: it is still, and asks before it drops the recordings", asks && await V.part() === "tries" && !(await V.playing())); await V.shot("leave"); await V.press("[data-training-leave]"); await sleep(200); check("...then it closes", await V.part() === "start"); const n = await V.page.evaluate(() => window.__person.played.length); await sleep(3500); check("...and nothing begins behind it", n === await V.page.evaluate(() => window.__person.played.length));
    await V.press("[data-training-start]"); await V.sel(YOU); check("a new visit begins with nothing of the old one", await V.part() === "talk" && /1 of 5/.test(await V.says())); check("no page errors", !V.errors.length, V.errors[0]);
  },
  async twice() {
    const V = await open(), taps = async (css) => { const b = await (await V.page.$(css)).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await V.page.touchscreen.tap(x, y); await sleep(120); await V.page.touchscreen.tap(x, y); };
    await V.press("[data-training-start]"); await V.sel(YOU); await sleep(700); await taps("[data-training-line]"); await sleep(200); check("a double tap on \"Next line\": one line further, not two", /2 of 5/.test(await V.says()), await V.says()); await V.press("[data-training-line]"); await V.press("[data-training-line]"); await sleep(700); await taps("[data-training-line]"); await sleep(300); check("...on the last but one: the last line stands there", await V.part() === "talk" && /5 of 5/.test(await V.says()), await V.says());
    await V.press("[data-training-close]"); await V.sel("[data-training-start]"); await toWhich(V); await V.page.waitForFunction(() => [...document.querySelectorAll(".tr-play")].every((b) => !b.disabled), { timeout: 40000 }); await V.press("[data-training-row=little] button.tr-pick-tx"); await sleep(600); await taps("[data-training-next]"); await sleep(700);
    check("a double tap on the way to the mouth: one screen further, not two", await V.part() === "mouth", await V.part()); await taps("[data-training-next]"); await sleep(700); check("...on to the tries: the first one begins, and is not over", await V.part() === "tries" && /Try 1 of 3/.test(await V.says()), await V.part()); check("no page errors", !V.errors.length, V.errors[0]);
  },
  async part() {
    const V = await open(), half = async () => { await V.sel(YOU); await sleep(400); await V.speak(1.6); }; await V.press("[data-training-start]"); await V.sel(YOU); await V.ends(); await sleep(600); await V.press("[data-training-next]"); await half();
    check("half a sentence, or a cough: the whole one is asked for", await V.until("That was only a part", 8000) && /1 of 2/.test(await V.says()), await V.says()); await V.shot("part"); await half(); check("...once: somebody may talk that fast", await V.until("2 of 2", 9000), await V.says()); check("no page errors", !V.errors.length, V.errors[0]);
  },
  async cough() { // (the first second of the speech: .45 s of voice in it; then nothing for 3.6 s)
    const V = await open(), short = async () => { await V.sel(YOU); await sleep(400); await V.speak(1); await sleep(3600); }; await V.press("[data-training-start]"); await V.sel(YOU); await V.ends(); await sleep(600); await V.press("[data-training-next]");
    const before = await V.says(); await short(); const says = await V.says(); check("a cough before the sentence: nothing is said, and it is still the user's turn", says === before && await V.sel(YOU, 100), says); await V.shot("cough"); check("...after a while: that it is their turn, and nothing of a wrong microphone", await V.until("I haven’t heard the sentence yet", 9000), await V.says()); await V.shot("cough-line");
    await sentence(V); check("...the sentence after it counts", await V.until("2 of 2", 9000), await V.says()); await short(); await V.speak(1); check("a second short sound in the same turn is answered", await V.until("I didn’t hear you|only a part", 9000), await V.says());
    let more = 0; for (; more < 5 && !(await V.sel("[data-training-retry]", 100)); more++) await short(); check("...and none of them is ever the sentence: the page stops and says what can be done", await V.sel("[data-training-retry]", 100) && /2 of 2/.test(await V.says()), `${more} more; ${await V.says()}`); check("no page errors", !V.errors.length, V.errors[0]);
  },
  async mute() {
    const V = await open({ before: MUTE }); await toTries(V); await V.page.evaluate(() => { window.__off = true; }); check("no sound comes out: said within the time of the sentence, with a way on", await V.until("No sound comes out", 20000) && await V.sel("[data-training-without]", 5000), await V.says());
    await V.shot("mute"); await sleep(600); await V.press("[data-training-without]"); check("...the try begins without it", await V.sel(YOU, 8000)); check("no page errors", !V.errors.length, V.errors[0]);
  },
  async session() {
    const V = await open({ echoDb: 10 }); await V.press("[data-dock-record]"); await toTries(V); await V.page.waitForFunction(() => window.__person.played.at(-1)?.end === null, { timeout: 15000 }); await sentence(V); await V.until("Try 2 of 3"); const recording = await V.page.evaluate(() => document.querySelector("[data-practice-dock]")?.dataset.recording);
    const spans = await V.page.evaluate(() => window.__person.played.map((p) => [performance.timeOrigin + p.at, performance.timeOrigin + (p.end ?? performance.now())])); await V.press("[data-dock-record]"); await V.sel("[data-saved-toast]"); await sleep(1500);
    const { start, frames } = await V.page.evaluate(() => new Promise((ok) => { const o = indexedDB.open("syrinx"); o.onsuccess = () => { const t = o.result.transaction(["sessions", "frames"]), s = t.objectStore("sessions").getAll(), f = t.objectStore("frames").getAll(); t.oncomplete = () => ok({ start: s.result.at(-1).startedAt, frames: f.result.map((x) => [x.timestampMs, x.voiced, x.f0]) }); }; }));
    const when = (t) => (t > 1e12 ? t : start + t), during = frames.filter(([t]) => spans.some(([a, b]) => when(t) > a + 150 && when(t) < b + 300)), voiced = frames.filter(([, v]) => v);
    check("a session recording beside the visit: it goes on, and is saved", recording === "1" && frames.length > 400 && voiced.length > 100, `${recording} ${frames.length} ${voiced.length}`); check("...what the page played is not in it as the user's voice", during.length > 40 && during.filter(([, v]) => v).length === 0, `${during.filter(([, v]) => v).length} of ${during.length}`);
    check("...and the visit stands where it was", await V.part() === "tries"); check("no page errors", !V.errors.length, V.errors[0]);
  },
  async shaper() {
    const broken = (mode) => `(() => { const W = window.Worker; window.Worker = class extends W { constructor(u, o) { const vp = /vp-worker/.test(String(u)); super(vp && "${mode}" === "missing" ? "/Syrinx/assets/not-there.js" : u, o);
      if (!vp || "${mode}" === "missing") return; let n = 0; const real = this.postMessage.bind(this); this.postMessage = (m, t) => { if (m.type === "render" && ++n > ${mode === "second" ? 1 : 0}) { setTimeout(() => this.onerror?.(new Event("error")), 50); return; } real(m, t); }; } }; })()`;
    for (const mode of ["missing", "first", "second"]) {
      const V = await open({ before: broken(mode) }); await toWhich(V);
      if (mode === "second") { await V.page.waitForFunction(() => !/Making it/.test(document.querySelector("[data-training]").innerText), { timeout: 40000 }); const rows = await V.page.evaluate(() => [...document.querySelectorAll("[data-training-row]")].map((e) => e.innerText.replace(/\s+/g, " "))); await V.shot("shaper-second"); check("Voice Shaper breaks off after one: that one is there, the others are not offered", rows.length === 1, rows.join(" | ")); await V.press("[data-training-row] button.tr-pick-tx"); await sleep(150); await V.press("[data-training-next]"); check("...and it can be copied", await V.at("mouth") || await V.part() === "own"); }
      else { check(`Voice Shaper ${mode === "missing" ? "does not start" : "makes no changed voice"}: said, with a way on`, await V.until("This browser can’t change your voice", 40000), await V.says()); await V.shot(`shaper-${mode}`); await V.press("[data-training-next]"); await V.at("own"); await V.sel(YOU); await V.speak(6); await sleep(5000); await V.ends(); await V.press("[data-training-next]"); check("...the last lines, and the end", await V.at("end")); await V.press("[data-training-answer=throat-easy]"); check("...with something to take along that needs no copied voice", await V.until("Listen for one voice")); }
      check("no page errors", !V.errors.length, V.errors[0]);
    }
  },
};
for (const [name, run] of Object.entries(CASES)) if (ONLY.test(name)) { console.log(`-- ${name}`); await run().catch((e) => check(`${name}: to its end`, false, e.message.split("\n")[0])); }
await c?.close(); srv.close(); console.log(`\nhosts asked for (the models' is blocked): ${[...hosts].join(", ")}\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
