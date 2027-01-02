// seams.mjs — does anybody hear where the parts of a sound meet? The player of the app (src/voice-preview/playback.js) in headless Chrome, with an OfflineAudioContext in place of the loudspeaker:
// a sound that comes to it part by part, the last moment before each is needed or long before, against the same sound that is there from the start. And one whose next part does not come. Every sound is
// pressed at so many moments by chance: whether a gain opens a sample too early depends on the last digit of the time (measurements/voice-shaper-sooner-2026-12-31.md).
//
//   node scripts/voice-preview/seams.mjs [--port=4830] [--wav=<16-bit mono>] [--moments=10] [--player=<another playback.js>] [--live[=hand-overs]]
//
// --live: an AudioContext that runs, on cards that take 10 to 100 ms at once, what goes to the loudspeaker (muted) recorded beside it; the next part is handed over .2 to .02 s before the one before it ends.
// The committed public voices, taken as if they had been recorded at 48, 44.1 and 16 kHz, on sound cards of 48 and 44.1; cut every .15 to 1.4 s, so also in the middle of a vowel, where the app never cuts.
// The limits: measurements/voice-shaper-sooner-plan-2026-12-31.md, 5, 6 and 17.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { chrome } from "../live-check/browser.mjs";

const repo = path.resolve(import.meta.dirname, "../.."), arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("="), PORT = Number(arg("port", "4830")), PLAYER = arg("player", "") && path.resolve(arg("player", "")), MOMENTS = Number(arg("moments", "10")), LIVE = process.argv.includes("--live") ? 100 : Number(arg("live", "0")), wavs = arg("wav", "") ? [path.resolve(arg("wav", ""))] : ["ls_woman_high", "ls_man_low"].map((n) => path.join(repo, `tests/resonance-lab/fixtures/${n}.wav`));
const pcmOf = (f) => { const b = readFileSync(f), at = b.indexOf("data") + 8; return Float32Array.from({ length: Math.min(6 * 48000, (b.length - at) >> 1) }, (_, i) => b.readInt16LE(at + 2 * i) / 32768); };
const srv = createServer((q, r) => { const m = /^\/src\/([\w./-]+\.js)$/.exec(q.url), w = /^\/pcm\/(\d)$/.exec(q.url); r.writeHead(200, { "content-type": m ? "text/javascript" : w ? "application/octet-stream" : "text/html" }); r.end(m ? readFileSync(PLAYER && m[1].endsWith("/playback.js") ? PLAYER : path.join(repo, "src", m[1])) : w ? Buffer.from(pcmOf(wavs[w[1]]).buffer) : "<!doctype html>"); });
await new Promise((ok) => srv.listen(PORT, "127.0.0.1", ok));
const c = await chrome({ args: ["--mute-audio", "--autoplay-policy=no-user-gesture-required", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"] }), page = await c.b.newPage(); await page.goto(`http://127.0.0.1:${PORT}/`);

if (LIVE) {
  const rows = []; for (let a = 0; a < LIVE; a += 20) rows.push(...await page.evaluate(async ([from, upTo]) => {
    const { createPlayback } = await import("/src/voice-preview/playback.js"), out = [], sleep = (ms) => new Promise((g) => setTimeout(g, ms)), R = 48000, n = 1.6 * R, first = 0.6 * R; let seed = 7 + from; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rec = URL.createObjectURL(new Blob([`registerProcessor("rec", class extends AudioWorkletProcessor { process([i], [o]) { this.f = this.f === undefined ? 0 : this.f + 128; this.port.postMessage([this.f, i[0] ? i[0].slice() : null, currentFrame - this.f]); if (i[0]) o[0].set(i[0]); return true; } });`], { type: "text/javascript" }));
    const whole = Float32Array.from({ length: n }, (_, i) => 0.1 * Math.sin((2 * Math.PI * 200 * i) / R) * (0.7 + 0.3 * Math.sin(i / 3000)) + 0.03 * Math.sin((2 * Math.PI * 1370 * i) / R) + 0.02 * Math.sin(i * i / 9e6));
    for (let k = from; k < upTo; k++) {
      const hint = [0.01, 0.02, 0.04, 0.06, 0.08, 0.1][k % 6], left = k % 7 === 6 ? 0.25 + 0.15 * chance() : 0.02 + 0.18 * chance(), ctx = new AudioContext({ latencyHint: hint, sampleRate: R }), real = ctx.destination, got = [];
      await ctx.audioWorklet.addModule(rec); const node = new AudioWorkletNode(ctx, "rec"); node.port.onmessage = ({ data }) => got.push(data); node.connect(real); Object.defineProperty(ctx, "destination", { value: node });
      const s = { pcm: new Float32Array(n), rate: R, there: first, loud: -24, top: 0.15 }, p = createPlayback({ createContext: () => ctx }), begins = []; s.pcm.set(whole.subarray(0, first)); await ctx.resume(); while (ctx.currentTime < 0.05 + 0.1 * chance()) await sleep(3);
      const make = ctx.createBufferSource.bind(ctx); ctx.createBufferSource = () => { const b = make(), go = b.start.bind(b); b.start = (t, from) => { begins.push(t); go(t, from); }; return b; };
      let dry = false; p.subscribe(() => { dry ||= p.getState().dry; }); p.set("changed", s); p.play("changed"); const end = begins[0] + first / R; // on the context's clock
      while (end - ctx.currentTime > left) await sleep(0); // (its clock goes on in steps of what the card takes)
      const over = end - ctx.currentTime; s.pcm.set(whole.subarray(first), first); s.there = n; p.set("changed", s); while (ctx.currentTime < begins[0] + n / R + 0.1) await sleep(20); await sleep(150);
      const apart = got.map((g) => g[2]).sort((a, b) => a - b), all = new Float32Array(n), f0 = Math.round(begins[0] * R) - apart[apart.length >> 1]; for (const [f, x] of got) if (x) for (let i = 0; i < x.length; i++) { const j = f + i - f0; if (j >= 0 && j < n) all[j] = x[i]; }
      // (Chrome calls two blocks in a row the same frame now and then, and leaves one out behind them: so they are counted here, and only where the count began is taken from its frames)
      let most = 0, where = 0, begin = 0; for (let i = Math.round(0.02 * R); i < n - 0.03 * R; i++) { if (dry && i > first - 0.03 * R) break; const d = Math.abs(all[i] - whole[i]); if (d > most) { most = d; where = i / R; } } while (begin < n && all[begin] === 0) begin++;
      out.push({ hint, card: ctx.baseLatency, over, dry, most, where, begin: begin / R, after: dry ? all.subarray(first + 2).reduce((m, v) => Math.max(m, Math.abs(v)), 0) : 0 }); p.close();
    }
    return out;
  }, [a, Math.min(LIVE, a + 20)]));
  srv.close(); await c.close(); for (const r of rows) console.log(JSON.stringify(r));
  const wrong = rows.filter((r) => r.most > 1e-3 || r.after > 1e-3), early = rows.filter((r) => r.over >= 0.25);
  console.log(`the next part ${(1000 * Math.min(...rows.map((r) => r.over))).toFixed(0)} to ${(1000 * Math.max(...rows.map((r) => r.over))).toFixed(0)} ms before the end, ${rows.length} hand-overs on cards that take ${[...new Set(rows.map((r) => Math.round(1000 * r.card)))].join(", ")} ms: joined ${rows.filter((r) => !r.dry).length}, called dry ${rows.filter((r) => r.dry).length}; not the sound itself ${wrong.length}; .25 s before the end or earlier ${early.length}, of them called dry ${early.filter((r) => r.dry).length}`);
  process.exit(wrong.length || early.some((r) => r.dry) ? 1 : 0);
}

const rows = await page.evaluate(async ([many, moments]) => {
  const { createPlayback } = await import("/src/voice-preview/playback.js"), { loudness } = await import("/src/voice-preview/loudness.js"), rows = []; let seed2 = 11; const by = () => (seed2 = (seed2 * 16807) % 2147483647) / 2147483647, begins = Array.from({ length: moments }, (_, i) => (i ? 0.02 + 2 * by() : 0.1));
  for (let w = 0; w < many; w++) {
    const pcm = new Float32Array(await (await fetch(`/pcm/${w}`)).arrayBuffer()), top = pcm.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    for (const rate of [48000, 44100, 16000]) for (const card of [48000, 44100]) for (const BEGIN of begins) {
      const loud = loudness({ pcm, rate }), n = pcm.length, cuts = []; let seed = 1; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let at = 0.5; at < n / rate - 0.2; at += 0.15 + 1.25 * chance() ** 2) cuts.push(Math.round(at * rate)); cuts.push(n);
      /** how: "whole"; so many s before it is needed does a part come; miss: this one never does */
      const render = async (how, miss = Infinity) => {
        const ctx = new OfflineAudioContext(1, Math.ceil((n / rate + 0.5 + BEGIN) * card), card), go = ctx.resume.bind(ctx); ctx.resume = () => Promise.resolve(); // (the player asks for it at every press; here time stands still until everything of a moment is done)
        const p = createPlayback({ createContext: () => ctx, setTimer: () => 0, clearTimer() {} }), sound = { pcm: new Float32Array(n), rate, there: 0, loud, top }; let k = 0, dry = false, T = 0; p.subscribe(() => { dry ||= p.getState().dry; });
        const more = () => { const to = cuts[k++]; sound.pcm.set(pcm.subarray(sound.there, to), sound.there); sound.there = to; p.set("changed", sound); }, at = (t, f) => { ctx.suspend(t).then(() => { f(); go(); }); };
        if (how === "whole") while (k < cuts.length) more(); else more();
        at(BEGIN, () => { p.play("changed"); T = ctx.currentTime + 0.01; });
        if (how !== "whole") for (let i = 1; i < Math.min(miss, cuts.length); i++) at(Math.max(BEGIN + 0.01 * i, BEGIN + cuts[i - 1] / rate - how), more);
        const y = (await ctx.startRendering()).getChannelData(0); return { y, dry, T };
      };
      const { y: whole } = await render("whole"), power = whole.reduce((s, v) => s + v * v, 0), step = (y, a, b) => { let m = 0; for (let i = Math.max(1, a); i < Math.min(y.length, b); i++) m = Math.max(m, Math.abs(y[i] - y[i - 1])); return m; };
      for (const how of [0.05, 0.3, 2]) { const { y, dry } = await render(how); let d = 0, most = 0; for (let i = 0; i < y.length; i++) { const e = Math.abs(y[i] - whole[i]); d += e * e; most = Math.max(most, e); } rows.push({ voice: w, rate, card, begin: BEGIN, parts: cuts.length, before: how, dB: Math.round(10 * Math.log10(d / power + 1e-20)), most, dry }); }
      const miss = Math.min(4, cuts.length - 1), { y, dry, T } = await render(0.05, miss), end = Math.round((T + cuts[miss - 1] / rate) * card); rows.push({ voice: w, rate, card, begin: BEGIN, miss, dry, step: step(y, end - 0.03 * card, y.length), usual: step(whole, 0, whole.length), after: y.subarray(end + 2).reduce((m, v) => Math.max(m, Math.abs(v)), 0) });
    }
  }
  return rows;
}, [wavs.length, MOMENTS]);
srv.close(); await c.close();
for (const r of rows) console.log(JSON.stringify(r));
const met = rows.filter((r) => "dB" in r), missed = rows.filter((r) => "miss" in r), worst = (l, f) => Math.max(...l.map(f));
console.log(`where parts meet, ${met.length} sounds, ${met.reduce((s, r) => s + r.parts - 1, 0)} joints: at worst ${worst(met, (r) => r.dB)} dB of the sound, nowhere more than ${worst(met, (r) => r.most).toExponential(1)}; dry ${met.filter((r) => r.dry).length}`);
console.log(`the next part does not come, ${missed.length} sounds: all of them say so: ${missed.every((r) => r.dry)}; the largest step as it ends is at most ${worst(missed, (r) => r.step / r.usual).toFixed(2)} of the sound's own largest; after it ${worst(missed, (r) => r.after).toExponential(1)}`);
process.exit(worst(met, (r) => r.dB) <= -90 && worst(met, (r) => r.most) <= 1e-4 && !met.some((r) => r.dry) && missed.every((r) => r.dry && r.step <= r.usual) ? 0 : 1);
