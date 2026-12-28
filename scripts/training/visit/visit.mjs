// visit.mjs — a whole visit to the Training tab in the BUILT page, from the first tap to Close, by a made-up visitor (person.js) with the voice of a public
// recording (make.py). They press only what a visitor has to press and speak when it is their turn; the page has to notice by itself when they have finished.
//
//   node scripts/training/visit/visit.mjs --dist=<built page> --people=<make.py's folder> --who=woman|man|light|deep|creaky|two --goal=<direction>
//     [--door=second] [--echo=0|10|20 (dB: what the page plays, at the microphone, over the visitor's voice; without: headphones)] [--noise=-70 (dBFS)]
//     [--pick=1 (which row is chosen)] [--tries=same|copy|loud|low|high (what is said three times)] [--plain (Chrome's own file microphone: the sentence, a rest, over and over, whoever's turn it is)]
//     [--profile=<browser profile with the models, for localhost:port>] [--port=4874] [--size=448x890] [--out=<dir: pictures, visit.json, sounds>]
//
// visit.json: what stood on every screen and when, each turn (begin, last sound, end), what the page played, what it showed as numbers. The sounds of "Before",
// "Example", "Last try" and of the last lines are saved as the page played them: check.py reads them with Praat. Exit code 1: something did not hold.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chrome, serve, sleep } from "../../live-check/browser.mjs";
import { person } from "./person.js";

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("="), has = (k) => process.argv.includes(`--${k}`);
const DIST = path.resolve(arg("dist", "dist")), WHO = arg("who", "woman"), HOME = path.resolve(arg("people", "people"), WHO), GOAL = arg("goal", "feminine"), SECOND = arg("door", "first") === "second", ECHO = arg("echo", ""), TRIES = arg("tries", "same");
const PORT = Number(arg("port", "4874")), OUT = path.resolve(arg("out", "visit")), [W, H] = arg("size", "448x890").split("x").map(Number), PLAIN = has("plain"), PROFILE = arg("profile", "");
const BLOCKED = "--host-resolver-rules=MAP huggingface.co 0.0.0.0, MAP *.huggingface.co 0.0.0.0, MAP *.hf.co 0.0.0.0";
mkdirSync(OUT, { recursive: true });
const truth = JSON.parse(readFileSync(path.join(HOME, "truth.json"), "utf8")), names = Object.keys(truth), bad = [], notes = [], hosts = {};
const check = (name, ok, detail = "") => { if (!ok) bad.push(name); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail === "" ? "" : `  (${detail})`}`); };

/** 48 kHz, 16 bit, one channel */
const pcmOf = (f) => { const b = readFileSync(f); return b.subarray(44); };
function wav(pcm, rate, f) { const h = Buffer.alloc(44); h.write("RIFF"); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(2 * rate, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40); writeFileSync(f, Buffer.concat([h, pcm])); return f; }
const REST_S = 2.6, loop = () => { const rest = Buffer.alloc(2 * 48000 * REST_S); return wav(Buffer.concat([pcmOf(path.join(HOME, "say1.wav")), rest, pcmOf(path.join(HOME, "say2.wav")), rest]), 48000, path.join(OUT, "microphone.wav")); };

const srv = await serve(DIST, PORT, (u) => (u.startsWith("/person/") ? path.join(HOME, path.basename(u)) : null));
const c = await chrome({ from: PROFILE || null, args: ["--mute-audio", BLOCKED, ...(PLAIN ? [`--use-file-for-fake-audio-capture=${loop()}`] : [])] });
const page = await c.b.newPage(), phone = W < 1000; await page.setViewport({ width: W, height: H, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone });
const see = (u) => { try { const h = new URL(u); if (/^http/.test(h.protocol)) hosts[h.host] = (hosts[h.host] ?? 0) + 1; } catch { /* no address */ } };
page.on("console", (m) => { if (/error|warn/.test(m.type())) notes.push(m.text().slice(0, 200)); }); page.on("pageerror", (e) => notes.push(`page: ${e}`)); page.on("request", (r) => see(r.url()));
page.on("workercreated", (w) => { w.client.send("Network.enable").catch(() => {}); w.client.on("Network.requestWillBeSent", (e) => see(e.request.url)); });
await (await page.createCDPSession()).send("Emulation.setFocusEmulationEnabled", { enabled: true });
// (with the file microphone only what the page plays is written down)
await page.evaluateOnNewDocument(PLAIN ? () => { const s = AudioBufferSourceNode.prototype.start, P = window.__person = { played: [], said: [], say() { return 0; }, hush() {}, levels: () => ({}) }; AudioBufferSourceNode.prototype.start = function (w, from = 0, ...a) { const p = { at: performance.now(), from, end: null, sound: this.buffer }; P.played.push(p); this.addEventListener("ended", () => { p.end = performance.now(); }); return s.call(this, w, from, ...a); }; }
  : person, { sounds: Object.fromEntries(names.map((n) => [n, `/person/${n}.wav`])), echoDb: ECHO === "" ? null : Number(ECHO) - 10, noiseDb: Number(arg("noise", "-70")) }); // (the page plays at -24 LUFS, the visitor speaks at -34 dBFS)

/** what stands on the screen; every turn of the visitor's is written down in the page itself, to the frame */
await page.evaluateOnNewDocument(() => {
  const T = window.__turns = []; let was = null;
  (function look() {
    const bar = document.querySelector(".tr-turn"), who = bar?.dataset.who ?? null, part = document.querySelector("[data-training]")?.dataset.training ?? null, key = who === "you" ? `${part} ${document.querySelector(".tr-pips")?.textContent ?? ""}` : null;
    if (key !== was) { if (was !== null) T.at(-1).end = performance.now(); if (key !== null) T.push({ part, pips: key, begin: performance.now(), end: null }); was = key; }
    requestAnimationFrame(look);
  })();
});
await page.goto(`http://localhost:${PORT}/Syrinx/`, { waitUntil: "domcontentloaded" }); await page.waitForSelector("[data-dialog=direction]", { timeout: 60000 });
const press = async (css) => { const e = await page.waitForSelector(css, { visible: true, timeout: 20000 }); await (phone ? e.tap() : e.click()); };
const pressText = async (css, re) => { const h = await page.evaluateHandle((c, r) => [...document.querySelectorAll(c)].find((b) => new RegExp(r).test(b.textContent)), css, re); await (phone ? h.asElement().tap() : h.asElement().click()); };
// the app's own question first: the goal, and the microphone not yet
await page.evaluate((id) => document.querySelector(`[role=dialog] input[data-direction="${id}"]`)?.closest("label")?.click(), GOAL); await sleep(200);
await pressText("[role=dialog] button", "allow the microphone|Start practicing"); await page.waitForFunction(() => document.body.innerText.includes("Mic off"), { timeout: 60000 });
if (PROFILE) await sleep(4000); // the models come out of the browser's own storage
await pressText("nav button", "^Training$"); await page.waitForSelector("[data-training=start]");

const began = Date.now(), log = [], now = () => (Date.now() - began) / 1000, part = () => page.evaluate(() => document.querySelector("[data-training]")?.dataset.training ?? null);
const text = (css) => page.evaluate((q) => document.querySelector(q)?.innerText.replace(/\s+/g, " ").trim() ?? "", css), can = (css) => page.evaluate((q) => { const b = document.querySelector(q); return Boolean(b) && !b.disabled; }, css);
let shots = 0, was = ""; const shot = (n) => page.screenshot({ path: path.join(OUT, `${String(++shots).padStart(2, "0")}-${n}.png`) });
async function look() {
  const p = await part(), all = await text("[data-training] .tr-words"), key = `${p} | ${all}`;
  if (key !== was) { was = key; log.push({ s: +now().toFixed(1), part: p, says: all }); console.log(now().toFixed(1).padStart(6), key); await sleep(350); await shot(p); }
  return p;
}
const save = async (name, n = -1) => { // the sound the page has just begun, from its first sample
  const got = await page.evaluate((n) => { const p = window.__person.played.at(n); if (!p) return null; const x = p.sound.getChannelData(0), y = new Int16Array(x.length); for (let i = 0; i < x.length; i++) y[i] = Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))); let s = ""; const b = new Uint8Array(y.buffer); for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return { rate: p.sound.sampleRate, b: btoa(s) }; }, n);
  if (got) wav(Buffer.from(got.b, "base64"), got.rate, path.join(OUT, `${name}.wav`));
};
/** The visitor's turn has come: half a second to begin, then what they have to say. */
let turns = 0; const said = { talk: 0, own: 0, sentence: 0, tries: 0, voices: 0 }, hints = [];
async function speak(p) {
  const n = await page.evaluate(() => window.__turns.length); if (n === turns) return;
  turns = n; const open = await page.evaluate(() => window.__turns.at(-1).end === null); if (!open) return;
  await sleep(500);
  if (["talk", "own"].includes(p)) { // a line: 3.2 s of what this visitor has to say, and quiet
    await page.evaluate(([w, from]) => window.__person.say(w, { from, seconds: 3.2 }), [p, 4 * said[p]++]); if (said[p] === 2) { await sleep(1200); await shot(`${p}-speaking`); } return;
  }
  const what = p === "sentence" ? `say${(said.sentence++ % 2) + 1}` : p === "voices" ? (said.voices++ ? "say2" : "say1") : (said.tries++, TRIES === "same" ? "say2" : TRIES);
  await page.evaluate((w) => { const P = window.__person, last = P.played.at(-1); P.say(w === "copy" && last ? last.sound : w, w === "copy" ? { from: last.from, gain: 1.2 } : {}); }, what);
  if (said.sentence === 1 || said.tries === 1 || said.voices === 1) { await sleep(1200); await shot(`${p}-speaking`); }
}

await look(); await shot("start"); await press(SECOND ? "[data-training-second]" : "[data-training-start]");
const seconds = {}, numbers = {}, end = Date.now() + 330000; let done = false;
while (Date.now() < end && !done) {
  const p = await look(); seconds[p] ??= +now().toFixed(1);
  if (!PLAIN && await page.evaluate(() => document.querySelector(".tr-turn")?.dataset.who === "you")) await speak(p);
  else if (!PLAIN && ["talk", "own"].includes(p) && await can("[data-training-next]")) await page.evaluate(() => window.__person.hush());
  if (p === "tries") { const h = await text("[data-training] .tr-p"); if (h && hints.at(-1) !== h) hints.push(h); }
  if (["talk", "apart", "own", "came"].includes(p) && await can("[data-training-next]")) {
    await sleep(700); numbers[p] = { heading: await text("[data-training] h2"), marks: await page.evaluate(() => [...document.querySelectorAll(".tr-mark text, .tr-sounds .tr-pick-tx")].map((t) => t.textContent)), line: await text("[data-training] .tr-words .tr-p"), label: await page.evaluate(() => document.querySelector(".tr-chart [role=img]")?.getAttribute("aria-label") ?? "") }; await shot(`${p}-after`);
    const hear = p === "came" ? ["usual", "example", "try"] : p === "apart" ? ["usual", "try"] : p === "own" ? ["try"] : [];
    for (const kind of hear) { await press(`[data-training] :is(.tr-hear, .tr-play)[data-kind=${kind}]`); await sleep(900); await save(`${p}-${kind}`); if (p === "came" && kind === "example") await shot("came-playing"); }
    if (p === "came" && await page.evaluate(() => Boolean(document.querySelector("[data-training-answer=came-yes]")))) { await sleep(300); await press("[data-training-answer=came-yes]"); await sleep(400); await shot("came-answered"); } // (only the pitch was changed: nothing is asked)
    if (p === "own") { const b = await (await page.$(".tr-seek")).boundingBox(); await page.mouse.click(b.x + b.width * 0.4, b.y + b.height / 2); await sleep(500); numbers.seek = await text(".tr-from .tr-name"); await shot("own-seek"); }
    await press("[data-training-next]"); await sleep(300);
  }
  if (p === "which" && await page.evaluate(() => { const b = [...document.querySelectorAll(".tr-play")]; return b.length > 1 && b.every((x) => !x.disabled); })) {
    numbers.madeAfter = +(now() - seconds.which).toFixed(1); numbers.rows = await page.evaluate(() => [...document.querySelectorAll(".tr-pick-tx")].map((b) => b.innerText.replace(/\s+/g, " "))); await shot("which-made");
    for (const b of await page.$$(".tr-pick .tr-play")) { await (phone ? b.tap() : b.click()); await sleep(700); await save(`which-${numbers.rows.length}-${(await b.evaluate((x) => x.getAttribute("aria-label"))).replace(/[^a-z]+/gi, "-")}`); await sleep(1200); }
    const rows = await page.$$("[data-training-row] button.tr-pick-tx"), row = rows[Number(arg("pick", "1")) - 1]; await (phone ? row.tap() : row.click()); await sleep(300); await shot("which-chosen"); await press("[data-training-next]"); await sleep(300);
  }
  if (p === "mouth" && await page.evaluate(() => [...document.querySelectorAll(".tr-hear")].every((b) => !b.disabled))) { await sleep(1600); await shot("mouth"); await press(".tr-hear[data-kind=example]"); await sleep(3800); await press("[data-training-next]"); await sleep(200); }
  if (p === "feel") { await sleep(800); await press("[data-training-easy]"); await sleep(200); }
  if (p === "end") { await press("[data-training-answer=throat-easy]"); await sleep(500); await shot("end-easy"); numbers.end = await text(".tr-next"); await press("[data-training-next]"); await page.waitForSelector("[data-training=start]"); done = true; }
  if (await can("[data-training-retry]")) { check("somebody is heard", false, was); break; }
  await sleep(60);
}
const whole = +now().toFixed(1), { T, P, S, levels } = await page.evaluate(() => { const r = (v) => (v === null ? null : Math.round(v)), P = window.__person; return { T: window.__turns.map((t) => ({ ...t, begin: r(t.begin), end: r(t.end) })), P: P.played.map((p) => ({ at: r(p.at), end: r(p.end), from: p.from, seconds: +(p.sound.duration - p.from).toFixed(2) })), S: P.said.map((s) => ({ ...s, at: r(s.at), end: r(s.end) })), levels: P.levels() }; });
await page.evaluate(() => document.querySelector('[aria-label="Settings & Data"]').click()); const net = await page.waitForSelector("[data-pitch-net-status]", { timeout: 10000 }).then((e) => e.evaluate((x) => x.dataset.pitchNetStatus), () => "?");

// ---------------------------------------------------------------- what has to hold for every visit
const want = SECOND ? ["voices", "apart", "own", "end", "start"] : ["talk", "sentence", "which", "mouth", "tries", "feel", "came", "own", "end", "start"], way = [...new Set(log.map((l) => l.part))].filter((p) => p !== "start").concat(done ? "start" : []);
check("from the first tap to Close", done && way.every((p) => want.includes(p)) && way.length >= want.length - 4, `${way.join(" ")}, ${whole} s`);
// (a sound that the visitor cuts off by going on to a talk ends with the press)
const over = T.flatMap((t) => P.filter((p) => p.at < (t.end ?? Infinity) && (p.end ?? Infinity) + (["talk", "own"].includes(t.part) ? -150 : 450) > t.begin)); check("nothing plays during the visitor's turn, nor in the half second before it", over.length === 0, JSON.stringify(over.slice(0, 2)));
const ends = T.filter((t) => t.end && ["sentence", "tries", "voices"].includes(t.part)).map((t) => ({ ...t, said: S.filter((s) => s.at > t.begin && s.at < t.end).at(-1) })).filter((t) => t.said);
if (!PLAIN) {
  check("a turn waits until the visitor has finished", ends.length > 0 && ends.every((t) => t.said.end !== null && t.end > t.said.end), ends.map((t) => ((t.end - t.said.end) / 1000).toFixed(2)).join(" "));
  check("...and then notices it within 2.2 s", ends.every((t) => t.end - t.said.end < 2200));
}
check("only this computer was asked for anything", Object.keys(hosts).every((h) => h.startsWith("localhost") || /huggingface\.co$/.test(h)), JSON.stringify(hosts));
check("no page errors", !notes.some((n) => n.startsWith("page:")), notes.slice(0, 3).join(" | "));
console.log(`      the pitch network: ${net}; at the microphone: visitor ${levels.me} dB, page ${levels.page} dB; Which one after ${numbers.madeAfter} s; ${JSON.stringify(numbers)}; hints ${JSON.stringify(hints)}`);
writeFileSync(path.join(OUT, "visit.json"), JSON.stringify({ who: WHO, goal: GOAL, door: SECOND ? "second" : "first", echo: ECHO, tries: TRIES, plain: PLAIN, net, whole, seconds, numbers, hints, log, turns: T, played: P, said: S, levels, hosts, notes: notes.slice(0, 20), bad, truth }, null, 1));
await c.close(); srv.close(); process.exit(bad.length ? 1 : 0);
