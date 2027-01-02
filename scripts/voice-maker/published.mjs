// published.mjs — the voice maker's file (src/voice-preview/maker-model.js) as the app's visitors get it: from the project's Hugging Face account, at a pinned commit.
//
//   node scripts/voice-maker/published.mjs [--commit=<40 characters>] [--beside=<folder>] [--save=<file>]      the account, without a browser: is that the file (size, sha256), of that commit, may a
//                                      page of the app's address read it (every answer on the way has to allow it), are the README and the licence beside it, and nothing else? --commit: one that is
//                                      not in maker-model.js yet. --beside: the folder that was uploaded; README.md and LICENSE have to be its own to the last byte. --save: keeps the file
//   npm run build && node scripts/voice-maker/published.mjs --page [--dist=dist] [--port=4680]      the built app in headless Chrome (muted, a profile of its own, a made-up microphone with the
//                                      committed public voices), on the Voice Shaper tab:
//      first        a first visit: nothing is asked for before somebody speaks; the file once, at its pinned address and nowhere else; a changed sound plays; the copy in Cache Storage is the file
//      again        the page once more: a changed sound plays and the file is not asked for
//      unreachable  the account cannot be reached: one line says that the sound could not be made, "As you said it" plays, nothing is kept
//      damaged      (--stand-in only) the account hands out a changed file: as unreachable
//   either with --stand-in=<voice-maker.onnx>      without the internet, or before the upload: a server on this computer takes the place of huggingface.co (its answer too: a redirect to another host),
//                                      a build whose mirrorCommit is null gets a made-up one while it is served, and every other host is "not found". Its README.md and LICENSE are those of --beside
//
// The build has to be one as GitHub makes it: without a network of this computer (node scripts/voice-preview/local-maker.mjs --none).
import https from "node:https";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getCertificate } from "@vitejs/plugin-basic-ssl";
import { chrome, cleanup, serve, sleep } from "../live-check/browser.mjs";
import { person } from "../voice-preview/lib/person.mjs";
import { MAKER_CACHE, MAKER_MODEL, makerModelSource } from "../../src/voice-preview/maker-model.js";

const repo = path.resolve(import.meta.dirname, "../.."), arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const PAGE = process.argv.includes("--page"), STAND_IN = arg("stand-in", ""), BESIDE = arg("beside", ""), PORT = Number(arg("port", "4680")), DIST = path.resolve(arg("dist", path.join(repo, "dist"))), APP = "https://alice-sabrina-ivy.github.io", TRIAL = "0".repeat(40);
const commit = arg("commit", MAKER_MODEL.mirrorCommit ?? (STAND_IN ? TRIAL : "")), model = { ...MAKER_MODEL, mirrorCommit: commit };
if (!/^[0-9a-f]{40}$/.test(commit)) { console.error(commit ? "--commit: the whole commit, 40 characters" : "mirrorCommit is null in src/voice-preview/maker-model.js: --commit=<the upload's>, or --stand-in=<voice-maker.onnx> tries everything else"); process.exit(2); }
const base = makerModelSource({ model }).base, address = base + model.name, sha = (b) => createHash("sha256").update(b).digest("hex");
let failed = 0;
const check = (name, ok, detail = "") => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail === "" ? "" : `  (${typeof detail === "string" ? detail : JSON.stringify(detail)})`}`); };

/** huggingface.co on this computer, and the host it sends people on to; is: "on" | "damaged" */
async function standIn() {
  const pem = await getCertificate(path.join(repo, "build/voice-maker-cert"), "stand-in", ["huggingface.co", "*.hf.co"]), h = { is: "on", log: [] }, open = { "access-control-allow-origin": "*", "cache-control": "no-store" };
  const server = https.createServer({ key: pem, cert: pem }, (q, r) => {
    h.log.push(`https://${q.headers.host}${q.url}`);
    if (h.log.at(-1) === address) { r.writeHead(302, { ...open, location: `https://cdn.hf.co/${model.name}` }); r.end(); return; }
    const file = q.url === `/${model.name}` ? STAND_IN : BESIDE && h.log.at(-1).startsWith(base) ? path.join(BESIDE, path.basename(q.url)) : "";
    if (!file || !existsSync(file)) { r.writeHead(404, open); r.end(); return; }
    const b = readFileSync(file); if (h.is === "damaged") b[b.length >> 1] ^= 1;
    r.writeHead(200, { ...open, "content-type": "application/octet-stream", "content-length": b.length }); r.end(b);
  });
  await new Promise((ok, no) => { server.on("error", no); server.listen(PORT + 1, "127.0.0.1", ok); });
  return Object.assign(h, { close: () => { server.closeAllConnections(); server.close(); } });
}
const host = STAND_IN ? await standIn() : null;

// ---------------------------------------------------------------- the account
/** One answer, redirects not followed, asked as a page at `origin` asks. With a stand-in the address itself never reaches the network code, only this computer's. */
const ask = (url, origin) => new Promise((ok, no) => {
  const { hostname, port, pathname, search } = new URL(url), to = host ? { hostname: "127.0.0.1", port: PORT + 1, servername: hostname, rejectUnauthorized: false } : { hostname, port: port || 443 };
  https.get({ ...to, path: pathname + search, headers: { origin, host: new URL(url).host } }, (r) => { const l = []; r.on("data", (b) => l.push(b)); r.on("error", no); r.on("end", () => ok({ status: r.statusCode, head: r.headers, body: Buffer.concat(l) })); }).on("error", no);
});
/** As a browser goes there: a redirect to another host is asked for with the origin "null", and every answer has to let the page read it. */
async function fetched(url) {
  const way = []; let origin = APP;
  for (let at = url; ;) {
    const a = await ask(at, origin), may = a.head["access-control-allow-origin"] ?? "nobody"; way.push({ host: new URL(at).host, status: a.status, commit: a.head["x-repo-commit"], may, open: may === "*" || may === origin });
    if (![301, 302, 303, 307, 308].includes(a.status) || way.length > 5) return { ...a, way };
    const next = new URL(a.head.location, at); if (next.origin !== new URL(at).origin) origin = "null"; at = next.href;
  }
}
async function account() {
  console.log(`${host ? "a stand-in for " : ""}${address}`);
  const a = await fetched(address);
  check("the file is there", a.status === 200, a.way.map((w) => `${w.host} ${w.status}`).join(", "));
  if (!host) check("the account answers from that commit", a.way[0].commit === commit, a.way[0].commit);
  check("it is the one that maker-model.js names: size", a.body.length === model.bytes, `${a.body.length} bytes, wanted ${model.bytes}`);
  check("... and sha256", sha(a.body) === model.sha256, sha(a.body));
  check(`a page of ${APP} may read it, on every host on the way`, a.way.every((w) => w.open), a.way.map((w) => `${w.host}: ${w.may}`).join(", "));
  const r = await fetched(`${base}README.md`), l = await fetched(`${base}LICENSE`), t = r.body.toString("utf8");
  if (host && !BESIDE) console.log("      README and licence: not looked at (--beside=<folder>)");
  else {
    check("its README is there, names this file and its sha256, and says what it is not for", r.status === 200 && t.includes(model.name) && t.includes(model.sha256) && /another person.s voice/i.test(t), r.status);
    check("... and has no open places or words of a draft left", !/DRAFT|\[[^\]]*(open|TODO|fill)[^\]]*\]|<commit/i.test(t)); check("the licence is there: MIT", l.status === 200 && /^MIT License/.test(l.body.toString("utf8")), l.status);
    if (BESIDE) for (const [name, x] of [["README.md", r], ["LICENSE", l]]) check(`${name} is the one of --beside`, x.body.equals(readFileSync(path.join(BESIDE, name))), `${x.body.length} bytes`);
    else console.log("      whether README and licence are the ones that were uploaded: not looked at (--beside=<folder>)");
  }
  if (!host) {
    const all = await fetched(`https://huggingface.co/api/models/${model.mirror}/tree/${commit}?recursive=true`), names = all.status === 200 ? JSON.parse(all.body.toString("utf8")).map((f) => f.path) : [];
    check("nothing else lies there: README, licence, voice makers", names.length > 0 && names.every((n) => /^(\.gitattributes|README\.md|LICENSE|voice-maker-[\w-]+\.onnx)$/.test(n)), names.join(", ") || all.status);
  }
  if (arg("save", "") && a.body.length === model.bytes && sha(a.body) === model.sha256) { writeFileSync(path.resolve(arg("save", "")), a.body); console.log("      kept"); }
}

// ---------------------------------------------------------------- the built app
const LINE = () => /could not be made/.test(document.querySelector(".vs-line p")?.textContent ?? ""), PLAYS = (w) => document.querySelector("[data-play][data-on]")?.dataset.play === w;
async function pages() {
  if (!existsSync(path.join(DIST, "index.html"))) { console.error("run npm run build first"); process.exit(2); }
  if (existsSync(path.join(DIST, "models/voice-maker/voice-maker.onnx"))) { console.error("this build has a network of this computer in it: node scripts/voice-preview/local-maker.mjs --none, and build again"); process.exit(2); }
  const named = readdirSync(path.join(DIST, "assets")).filter((f) => f.endsWith(".js")).map((f) => readFileSync(path.join(DIST, "assets", f), "utf8")).filter((t) => t.includes(model.mirror)), has = named.length > 0 && named.every((t) => t.includes(commit));
  if (!has && !host) { console.error("this build asks for another commit: build again"); process.exit(2); }
  const wavs = { woman: "ls_woman_high", man: "ls_man_hi8_f105", low: "ls_man_low" }, own = [], NULL = new RegExp(`(${path.basename(model.mirror)}["'\`],mirrorCommit:)null`, "g");
  const srv = await serve(DIST, PORT, (u) => {
    own.push(u);
    if (u.startsWith("/voice/")) return path.join(repo, `tests/resonance-lab/fixtures/${wavs[path.basename(u)]}.wav`);
    const f = path.join(DIST, u.slice(8)); if (has || !u.startsWith("/Syrinx/") || !u.endsWith(".js") || !existsSync(f)) return null;
    const t = readFileSync(f, "utf8"), to = t.replace(NULL, `$1"${commit}"`); return to === t ? null : (r) => { r.writeHead(200, { "content-type": "text/javascript", "cache-control": "no-cache" }); r.end(to); };
  });
  async function visit({ away = false } = {}) {
    const rules = away ? ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1"] : host ? [`--host-resolver-rules=MAP huggingface.co:443 127.0.0.1:${PORT + 1}, MAP *.hf.co:443 127.0.0.1:${PORT + 1}, MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1`, "--ignore-certificate-errors"] : [];
    const c = await chrome({ args: ["--mute-audio", ...rules] }), page = await c.b.newPage(), v = { asked: [], errors: [], page, close: () => c.close() };
    await page.setViewport({ width: 1440, height: 900 }); page.on("pageerror", (e) => v.errors.push(String(e))); page.on("request", (r) => { if (r.url().includes(model.name) && r.redirectChain().length === 0) v.asked.push(r.url()); });
    await (await page.createCDPSession()).send("Emulation.setFocusEmulationEnabled", { enabled: true }); await page.evaluateOnNewDocument(person);
    const until = (f, ms, ...a) => page.waitForFunction(f, { timeout: ms, polling: 50 }, ...a).then(() => true, () => false), tap = async (q) => { await page.waitForSelector(q, { visible: true, timeout: 20000 }); await page.click(q); };
    v.open = async () => {
      await page.goto(`http://localhost:${PORT}/Syrinx/`, { waitUntil: "domcontentloaded" }); await page.waitForSelector("[data-dialog=direction]", { timeout: 60000 }); await sleep(300);
      await page.evaluate(() => [...document.querySelectorAll("[role=dialog] button")].find((b) => /Not now/.test(b.textContent)).click()); await until(() => !document.querySelector("[data-dialog=direction]"), 10000);
      await page.evaluate(() => [...document.querySelectorAll("nav button")].find((b) => b.textContent.trim() === "Voice Shaper").click()); await page.waitForSelector("[data-vs-say]", { timeout: 30000 }); await sleep(1500);
    };
    v.sentence = async () => { await tap("[data-vs-say]"); await until(() => document.querySelector(".vs")?.dataset.now === "hear", 30000); await sleep(400); await page.evaluate(() => { __p.say("woman", 0.9, 3.9); }); const ok = await until(() => document.querySelector(".vs")?.dataset.screen === "result", 20000); await sleep(1200); return ok; }; // (for a second after a recording the presses at the foot do nothing: session.js REARM_MS)
    /** a press on "More feminine": "plays", "says so", or "nothing"; and after how many seconds */
    v.press = async () => { const t0 = Date.now(); await tap("[data-part=main] [data-vs-by='1']"); await until(() => document.querySelector("[data-play][data-on]")?.dataset.play === "changed" || /could not be made/.test(document.querySelector(".vs-line p")?.textContent ?? ""), 150000); return { is: (await page.evaluate(PLAYS, "changed")) ? "plays" : (await page.evaluate(LINE)) ? "says so" : "nothing", s: (Date.now() - t0) / 1000 }; };
    v.same = async () => { await tap("[data-play=same]"); return until(PLAYS, 5000, "same"); };
    v.kept = () => page.evaluate(async (name) => { const out = []; if (!(await caches.has(name))) return out; const c = await caches.open(name); for (const q of await c.keys()) { const b = await (await c.match(q)).arrayBuffer(), h = await crypto.subtle.digest("SHA-256", b); out.push({ url: q.url, bytes: b.byteLength, sha256: [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("") }); } return out; }, MAKER_CACHE);
    await v.open(); return v;
  }
  {
    const v = await visit(); check("first: the tab is open, and the file was not asked for", v.asked.length === 0, v.asked);
    check("first: a sentence is heard", await v.sentence()); const p = await v.press(); check("first: a changed sound plays", p.is === "plays", p);
    check("first: the file was asked for once, at its pinned address", v.asked.length === 1 && v.asked[0] === address, v.asked); const k = await v.kept();
    check("first: the copy that the browser keeps is the file", k.length === 1 && k[0].bytes === model.bytes && k[0].sha256 === model.sha256 && k[0].url.startsWith(address), k.map((x) => `${x.bytes} bytes, ${x.sha256.slice(0, 12)}…`));
    v.asked.length = 0; await v.open(); await v.sentence(); const q = await v.press(); check("again: a changed sound plays", q.is === "plays", q); check("again: the file was not asked for", v.asked.length === 0, v.asked); check("first, again: no error in the page", v.errors.length === 0, v.errors.slice(0, 2)); await v.close();
  }
  for (const [name, how] of [["unreachable", { away: true }], ...(host ? [["damaged", {}]] : [])]) {
    if (name === "damaged") host.is = "damaged"; const v = await visit(how); await v.sentence(); const p = await v.press(), k = await v.kept();
    check(`${name}: one line says that it could not be made, and nothing rougher plays`, p.is === "says so" && (await v.page.evaluate(() => __p.sounds.length)) === 0, p); check(`${name}: "As you said it" plays`, await v.same()); check(`${name}: nothing of it is kept`, k.length === 0, k); check(`${name}: no error in the page`, v.errors.length === 0, v.errors.slice(0, 2)); await v.close();
  }
  check("nothing of it was asked of the app's own server", !own.some((u) => /models\/voice-maker/.test(u))); srv.close();
}

if (PAGE) await pages(); else await account();
cleanup(); host?.close();
console.log(failed ? `${failed} FAILED` : "all as wanted");
process.exitCode = failed ? 1 : 0;
