// page-check.mjs — the resonance network in the BUILT app: does the earlier reading take over whenever it cannot run, and does the page say so?
//
//   npm run build && node scripts/resonance-line/page-check.mjs --wav=<48 kHz mono 16-bit speech> [--mode=faults,switch,rounds] [--case=<part of a fault's name>]
//        [--firefox=<exe>] [--dist=dist] [--port=4651] [--times=<rounds, changes>]
//
//   faults  no file, a damaged one, no answer, no SIMD, a network that keeps failing, a worker that falls silent
//   switch  the reader changed in Settings again and again
//   rounds  Mic off / Start
// Needs the weight file in the build (scripts/fetch-net-weights.mjs, then build) and, for "faults", a mirrorCommit of null: it spoils the file on the app's own server
// (from the mirror: scripts/net-weights-smoke.mjs). The Firefox must not be the user's own.
import path from "node:path";
import { arg, cleanup, click, launch, listening, open, readWav, serve, settings, sleep, start } from "../pitch-net/page-lib.mjs";

const WAV = arg("wav", ""), DIST = arg("dist", "dist"), FIREFOX = arg("firefox", ""), PORT = Number(arg("port", "4651")), wav = readWav(WAV), who = FIREFOX ? "Firefox" : "Chrome";
let failed = 0;
const check = (name, ok, detail = "") => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}  [${who}] ${name}${detail === "" ? "" : `  (${typeof detail === "string" ? detail : JSON.stringify(detail)})`}`); };
const page_ = async (server = {}) => {
  const srv = await serve(PORT, path.resolve(DIST), { feed: wav.x, ...server }), b = await launch({ wav: WAV, firefox: FIREFOX }), page = await open(b, PORT, FIREFOX ? { feedRate: wav.rate } : {});
  return { page, close: async () => { await b.close?.().catch(() => {}); cleanup(); srv.close(); } };
};
const calm = async (page, what = "") => check(`no uncaught error${what}`, (await page.evaluate(() => window.__T.errors.length)) === 0 && !page.log.some((l) => /^pageerror/.test(l)), await page.evaluate(() => window.__T.errors.slice(0, 3)));
/** The row and, with Settings open, what they say. */
const seen = (page) => page.evaluate(() => { const r = document.querySelector("[data-cue=resonance]"), t = (s) => document.querySelector(s)?.textContent ?? null; return { state: r?.dataset.state, value: r?.dataset.value || null, words: t("[data-cue=resonance] [data-cue-value]"), said: t("[data-resonance-reader-text]"), readers: t("[data-version-readers]"), workers: [...window.__T.alive.values()].sort().join() }; });
const NET = /Resonance: new network/, EARLIER = /Resonance: earlier reading/, draws = (page, re, ms = 30000) => page.waitForFunction((x) => new RegExp(x).test(document.querySelector("[data-version-readers]")?.textContent ?? ""), { timeout: ms }, re.source).then(() => true, () => false);
const single = (s) => new Set(s.split(",")).size === s.split(",").length;

const modes = {
  async faults() {
    const file = (u) => /\/resonance-net\//.test(u), before = (code) => (u, body) => (/\/net-worker[^/]*\.js$/.test(u) ? { body: Buffer.concat([Buffer.from(code), body]) } : null);
    const cases = [
      ["no file", (u) => (file(u) ? { status: 404 } : null), "reload", 30, /could not be loaded/],
      ["a damaged file", (u, body) => { if (!file(u)) return null; const b = Buffer.from(body); b[b.length >> 1] ^= 1; return { body: b }; }, "load", 30, /could not be loaded/],
      ["no answer", (u) => (file(u) ? { never: true } : null), "load", 90, /could not be loaded/],
      ["no SIMD", before("WebAssembly.validate = () => false;\n"), "browser", 30, /cannot run the new network/],
      ["it keeps failing", before("{ const I = WebAssembly.Instance; WebAssembly.Instance = function (m, i) { const x = new I(m, i); let n = 0; const e = { ...x.exports }; e.step = () => { if (++n > 400) throw new WebAssembly.RuntimeError('unreachable'); x.exports.step(); }; return { exports: e }; }; }\n"), "run", 90, /stopped after several errors/],
      ["its worker falls silent", before("{ const p = self.postMessage.bind(self); let n = 0; self.postMessage = (m, ...a) => { if (m?.type === 'net' && ++n > 250) return; p(m, ...a); }; }\n"), null, 60, /too busy/],
    ];
    for (const [name, answer, reason, limit, words] of cases.filter((c) => c[0].includes(arg("case", "")))) {
      const { page, close } = await page_({ answer }); await start(page); await settings(page);
      if (reason) { const got = await page.waitForFunction(() => window.__T.net.find((m) => m.type === "status" && m.status === "error"), { timeout: 1000 * limit }).then((h) => h.jsonValue(), () => null); check(`${name}: the reason is ${reason}`, got?.reason === reason, got ? [got.reason, got.message] : "nothing said"); }
      else { check(`${name}: the network draws at first`, await draws(page, NET, 1000 * limit)); await page.waitForFunction(() => { const N = window.__T.net.filter((m) => m.type === "net"); return N.length > 0 && performance.timeOrigin + performance.now() - N.at(-1).at > 4500; }, { timeout: 40000 }).catch(() => {}); }
      const live = await page.waitForFunction(() => { const r = document.querySelector("[data-cue=resonance]"); return r?.dataset.state === "live" && r.dataset.value; }, { timeout: 30000 }).then(() => true, () => false), s = await seen(page);
      check(`${name}: the earlier reading draws`, live && EARLIER.test(s.readers), s); check(`${name}: Settings says why`, /^The earlier reading draws the line/.test(s.said) && words.test(s.said), s.said); await calm(page, `: ${name}`); await close();
    }
  },
  async switch() {
    const { page, close } = await page_(); await start(page); await settings(page); check("the network draws", await draws(page, NET)); const took = [], n = Number(arg("times", "8")), was = failed;
    for (let i = 0; i < n; i++) {
      const to = i % 2 ? "net" : "earlier", t0 = Date.now(); await page.evaluate((d) => document.querySelector(`[data-resonance-reader-choice="${d}"]`).click(), to);
      const ok = await draws(page, to === "net" ? NET : EARLIER, 20000), ms = Date.now() - t0; await sleep(2500); const s = await seen(page); took.push(ms); if (!ok || !single(s.workers) || s.workers.split(",").includes("net") !== (to === "net")) check(`change ${i + 1} to ${to}`, false, s);
    }
    check(`${n} changes: each took hold, one worker of each kind, none of the network's while it is off`, failed === was, `after ${took.join(", ")} ms`); await calm(page); await close();
  },
  async rounds() {
    const { page, close } = await page_(); await start(page); const n = Number(arg("times", "8")), took = [], was = failed;
    for (let i = 0; i <= n; i++) {
      const from = await page.evaluate(() => [window.__T.net.length, performance.timeOrigin + performance.now()]);
      const ms = await page.waitForFunction(([k, t]) => { const m = window.__T.net.slice(k).find((x) => x.type === "net" && x.u !== null); return m ? Math.round(m.at - t) : null; }, { timeout: 40000 }, from).then((h) => h.jsonValue(), () => null); await sleep(700); const s = await seen(page); took.push(ms);
      if (ms === null || !single(s.workers) || !["live", "rough", "holding"].includes(s.state)) check(`round ${i}`, false, s);
      if (i === n) break;
      await click(page, "button", "Mic off"); await sleep(1500); const left = await page.evaluate(() => [...window.__T.alive.values()].join()); if (left) check(`round ${i}: no worker left after Mic off`, false, left);
      await click(page, "button", "Start Listening"); await listening(page);
    }
    check(`${n} times Mic off and Start: the network's first value each time, one worker of each kind, none left`, failed === was, `after ${took.join(", ")} ms`); await calm(page); await close();
  },
};
for (const m of arg("mode", "faults,switch,rounds").split(",")) await modes[m]();
console.log(failed ? `${failed} FAILED` : "all passed"); process.exit(failed ? 1 : 0);
