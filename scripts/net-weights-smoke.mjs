// net-weights-smoke.mjs — the two networks' weight files as the BUILT app gets them from the project's Hugging Face account (src/net-kernel/net-files.js), in headless Chrome:
//   first        a first visit: each file asked for once, at its pinned address and nowhere else; the page's copy in Cache Storage has the pinned size and sha256; both networks draw
//   reload       the page again: both networks draw and nothing is asked for
//   unreachable  the account cannot be reached: the earlier detector and the earlier reading draw, Settings says so, nothing breaks
//   damaged      (--stand-in only) the server hands out a changed file: asked for once more, then as unreachable; nothing of it is kept
//
//   npm run build && node scripts/net-weights-smoke.mjs [--dist=dist] [--mode=first,unreachable] [--port=4655] [--json=<out>]
//   npm run build && node scripts/net-weights-smoke.mjs --stand-in=public      without the network, or before new weights are hosted
//
// --stand-in=<folder with pitch-net/ and resonance-net/>: a server on this computer takes the place of huggingface.co (its answer too: a redirect to another host), and a build whose
// mirrorCommit is null gets a made-up one while it is served. The build itself is not changed. "Likely heard as" is switched off: its models are not the question.
import https from "node:https";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getCertificate } from "@vitejs/plugin-basic-ssl";
import { arg, cleanup, click, launch, listening, open, serve, settings, sleep } from "./pitch-net/page-lib.mjs";
import { netFileUrl, NET_CACHE_PREFIX } from "../src/net-kernel/net-files.js";
import { FIRERED_MODEL } from "../src/dsp/firered-vad.js";
import { PITCH_NET } from "../src/pitch-net/model.js";
import { RESONANCE_NET } from "../src/resonance-net/model.js";

const repo = path.resolve(import.meta.dirname, ".."), OUT = path.join(repo, "build/net-weights-smoke"), PORT = Number(arg("port", "4655")), DIST = path.resolve(arg("dist", path.join(repo, "dist"))), STAND_IN = arg("stand-in", "");
const NETS = [PITCH_NET, RESONANCE_NET], TRIAL = "0".repeat(40), MODES = arg("mode", `first,unreachable${STAND_IN ? ",damaged" : ""}`).split(",");
if (!existsSync(path.join(DIST, "index.html"))) { console.error("run npm run build first"); process.exit(2); }
if (!STAND_IN && NETS.some((m) => !m.mirrorCommit)) { console.error("mirrorCommit is null: --stand-in=public tries everything else"); process.exit(2); }
const nets = NETS.map((m) => ({ ...m, mirrorCommit: m.mirrorCommit ?? TRIAL })), address = (m) => netFileUrl(m);
mkdirSync(OUT, { recursive: true });

// the microphone: committed public speech, 16 kHz -> 48 kHz by repeating, which is good enough to be heard as a voice
const wav = path.join(OUT, "speech.wav");
{
  const parts = ["ls_woman_high", "ls_man_low"].map((n) => readFileSync(path.join(repo, `tests/resonance-lab/fixtures/${n}.wav`)).subarray(44)), x = Buffer.concat(parts), n = x.length >> 1, b = Buffer.alloc(44 + 6 * n);
  b.write("RIFF", 0); b.writeUInt32LE(36 + 6 * n, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(96000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(6 * n, 40);
  for (let i = 0; i < n; i++) { const a = x.readInt16LE(2 * i), z = i + 1 < n ? x.readInt16LE(2 * i + 2) : a; for (let k = 0; k < 3; k++) b.writeInt16LE(Math.round(a + ((z - a) * k) / 3), 44 + 6 * i + 2 * k); }
  writeFileSync(wav, b);
}

const results = {}; let failed = 0;
const check = (name, ok, detail = "") => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail === "" ? "" : `  (${typeof detail === "string" ? detail : JSON.stringify(detail)})`}`); };

/** huggingface.co on this computer */
async function standIn(damaged) {
  const pem = await getCertificate(path.join(OUT, "cert"), "stand-in", ["huggingface.co", "*.hf.co"]), log = [], open_ = { "access-control-allow-origin": "*", "cache-control": "no-store" };
  const server = https.createServer({ key: pem, cert: pem }, (q, r) => {
    const m = nets.find((n) => address(n) === `https://${q.headers.host}${q.url}`), fire = FIRERED_MODEL.files.find((f) => q.url === `/${FIRERED_MODEL.mirror}/resolve/${FIRERED_MODEL.mirrorCommit}/${f.name}`);
    log.push(q.url);
    if (m) { r.writeHead(302, { ...open_, location: `https://cdn.hf.co/${m.dir}${m.name}` }); r.end(); return; }
    const kept = nets.find((n) => q.url === `/${n.dir}${n.name}`), file = kept ? path.join(STAND_IN, q.url) : fire ? path.join(repo, "build/models/firered", fire.name) : "";
    if (!file || !existsSync(file)) { r.writeHead(404, open_); r.end(); return; }
    const b = readFileSync(file); if (kept && damaged) b[b.length >> 1] ^= 1;
    r.writeHead(200, { ...open_, "content-type": "application/octet-stream", "content-length": b.length }); r.end(b);
  });
  await new Promise((res, rej) => { server.on("error", rej); server.listen(PORT + 1, "127.0.0.1", res); });
  return { log, close: () => { server.closeAllConnections(); server.close(); } };
}

const MADE_UP = /(syrinx-(?:pitch|resonance)-net["'`],mirrorCommit:)null/g;
async function visit(mode) {
  const away = mode === "unreachable", hf = STAND_IN && !away ? await standIn(mode === "damaged") : null; let patched = 0;
  // the app's own server: never a weight file, and the made-up commit
  const srv = await serve(PORT, DIST, { answer: (u, body) => {
    if (NETS.some((m) => u.endsWith(m.name))) return { status: 404 };
    if (!STAND_IN || !body || !u.endsWith(".js")) return null;
    const text = body.toString("utf8"), next = text.replace(MADE_UP, (_, a) => { patched++; return `${a}"${TRIAL}"`; }); return next === text ? null : { body: Buffer.from(next) };
  } });
  const to = away ? "~NOTFOUND" : `127.0.0.1:${PORT + 1}`, rules = STAND_IN || away ? [`--host-resolver-rules=${["huggingface.co", "*.huggingface.co", "hf.co", "*.hf.co"].map((h) => `MAP ${h}${away ? "" : ":443"} ${to}`).join(", ")}`] : [];
  const b = await launch({ wav, args: [...rules, ...(hf ? ["--ignore-certificate-errors"] : [])] }), page = await open(b, PORT, {}, "?diag=1"), asked = [];
  page.on("request", (r) => { if (NETS.some((m) => r.url().includes(m.name))) asked.push({ url: r.url(), first: r.redirectChain().length === 0 }); });
  return { page, asked, srv, hf, patched: () => patched, close: async () => { await b.close().catch(() => {}); cleanup(); srv.close(); hf?.close(); } };
}
async function begin(page) {
  await page.waitForSelector("[data-dialog=direction]", { timeout: 60000 }); await sleep(300);
  await page.evaluate(() => document.querySelector('[role=dialog] input[data-direction="exploring"]')?.closest("label")?.click()); await sleep(200);
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  await page.waitForFunction(() => !document.querySelector("[data-dialog=direction]"), { timeout: 10000 });
  await settings(page); await page.evaluate(() => { const s = document.querySelector("[data-settings-heard-as] [role=switch]"); if (s?.getAttribute("aria-checked") === "true") s.click(); }); await settings(page, false);
  await click(page, "button", "Start Listening"); await listening(page);
}
/** the pitch line's and the resonance's reader, once both have a value: "net" or the earlier one */
const drawing = async (page, want, ms) => {
  const t0 = Date.now(), ok = await page.waitForFunction((w) => {
    const T = window.__T, row = document.querySelector("[data-cue=resonance]"), pitch = T.pitch.filter((p) => (p.detector ?? "") !== "").at(-1), voiced = T.pitch.slice(-80).some((p) => p.pitch !== null || p.line?.some((v) => v.hz !== null));
    const net = T.net.filter((m) => m.type === "status").at(-1)?.status === "ready" && T.net.some((m) => m.type === "net"), failed = T.net.some((m) => m.type === "status" && m.status !== "ready" && m.status !== "loading") && T.status.some((s) => s[0] === "net-status" && s[1] !== "ready" && s[1] !== "loading");
    return w === "net" ? pitch?.detector === "net" && voiced && net : voiced && pitch?.detector !== "net" && failed && row?.dataset.state === "live";
  }, { timeout: ms }, want).then(() => true, () => false);
  return { ok, s: (Date.now() - t0) / 1000, seen: await page.evaluate(() => ({ pitch: window.__T.pitch.at(-1)?.detector ?? null, network: window.__T.status.filter((s) => s[0] === "net-status").map((s) => s.slice(1, 3)), resonance: window.__T.net.filter((m) => m.type === "status").map((m) => [m.status, m.reason ?? null]), row: document.querySelector("[data-cue=resonance]")?.dataset.state })) };
};
const kept = (page) => page.evaluate(async (pre) => {
  const out = [];
  for (const name of (await caches.keys()).filter((n) => n.startsWith(pre))) for (const q of await (await caches.open(name)).keys()) {
    const b = await (await (await caches.open(name)).match(q)).arrayBuffer(), h = await crypto.subtle.digest("SHA-256", b);
    out.push({ name, url: q.url, bytes: b.byteLength, sha256: [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("") });
  }
  return out;
}, NET_CACHE_PREFIX);
const words = async (page) => { await settings(page); const t = await page.evaluate(() => document.querySelector("[data-dialog=settings]").innerText); await settings(page, false); return t.split("\n").filter((l) => /network|earlier|could not/i.test(l)).map((l) => l.trim().slice(0, 200)); };
const calm = async (page, name) => { const e = await page.evaluate(() => window.__T.errors), l = page.log.filter((x) => x.startsWith("pageerror")); check(`${name}: no uncaught error`, !e.length && !l.length, [...e, ...l].slice(0, 3)); };

const modes = {
  async first() {
    const v = await visit("first"), { page, asked, srv } = v; await begin(page);
    if (STAND_IN && NETS.some((m) => !m.mirrorCommit)) check("first: the made-up commit is in the page", v.patched() >= 2, `${v.patched()} places`);
    const a = await drawing(page, "net", 120000); check("first: both networks draw", a.ok, { after_s: a.s, ...a.seen });
    const K = await kept(page);
    for (const m of nets) {
      const n = asked.filter((r) => r.first && r.url.startsWith("https://") && r.url.includes(m.name)), k = K.filter((x) => x.name === NET_CACHE_PREFIX + m.key);
      check(`first: ${m.name} asked for once, at its pinned address`, n.length === 1 && n[0].url === address(m), n.map((r) => r.url));
      check(`first: ${m.name} in Cache Storage: size and sha256`, k.length === 1 && k[0].bytes === m.bytes && k[0].sha256 === m.sha256 && k[0].url.startsWith(address(m)), k.map((x) => `${x.bytes} bytes, ${x.sha256.slice(0, 12)}…`));
    }
    check("first: nothing of them from the app's own server", !srv.log.some((u) => NETS.some((m) => u.endsWith(m.name)))); await calm(page, "first");

    asked.length = 0; const before = v.hf?.log.length; await page.reload({ waitUntil: "domcontentloaded" }); await begin(page);
    const c = await drawing(page, "net", 60000); check("reload: both networks draw", c.ok, { after_s: c.s, ...c.seen });
    check("reload: neither file asked for", asked.length === 0 && !(v.hf?.log.slice(before) ?? []).some((u) => NETS.some((m) => u.includes(m.name))), asked.map((r) => r.url)); await calm(page, "reload");
    results.first = { first: a, reload: c, kept: K }; await v.close();
  },
  async unreachable() { await without("unreachable"); },
  async damaged() { await without("damaged"); },
};
async function without(mode) {
  const v = await visit(mode), { page, asked } = v; await begin(page);
  const a = await drawing(page, "earlier", 90000); check(`${mode}: the earlier detector and the earlier reading draw`, a.ok, { after_s: a.s, ...a.seen });
  const w = await words(page); check(`${mode}: Settings says what draws`, w.some((l) => /earlier/i.test(l)), w); const K = await kept(page); check(`${mode}: nothing kept`, K.length === 0, K);
  if (mode === "damaged") for (const m of nets) check(`damaged: ${m.name} asked for twice`, asked.filter((r) => r.first && r.url === address(m)).length === 2, asked.filter((r) => r.first && r.url.includes(m.name)).length + " times");
  await calm(page, mode); results[mode] = { ...a, words: w }; await v.close();
}
for (const m of MODES) await modes[m]();
writeFileSync(path.resolve(arg("json", path.join(OUT, "result.json"))), JSON.stringify({ standIn: !!STAND_IN, failed, results }, null, 1));
console.log(failed ? `${failed} FAILED` : "all passed"); process.exit(failed ? 1 : 0);
