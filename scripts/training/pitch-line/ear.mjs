// ear.mjs — the two sounds of "Which one is brighter?" and "Which one is darker?" as the page would make them: src/training/shaper.js with Voice Shaper's real worker, for ear.py to measure
// (measurements/training-pitch-line-plan-2026-12-28.md, section 3).
//   node scripts/training/pitch-line/ear.mjs --set=<dir of make.py> --log=<dir of log.mjs> --out=<dir> [--part=0/2] [--steps=0/12,0/-12]     (always with 0/0)
// -> <out>/ear-<part>.i16 (48 kHz) and ear-<part>.json: { voice, set, sex, usualHz, creak, lowest, name, st, pct, start, n, rate, gain, heard }
import { closeSync, mkdirSync, openSync, writeFileSync, writeSync } from "node:fs";
import { middle } from "../../../src/training/judge.js";
import { loudness } from "../../../src/training/loudness.js";
import { gainFor } from "../../../src/training/player.js";
import { createShaper, lowestSt } from "../../../src/training/shaper.js";
import { GLUE_URL, WASM_URLS } from "../../../tests/voice-preview/vp-test-lib.js";
import { streams, takesOf } from "../first-visit/takes.mjs";

const dirs = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split("="))), [part, parts] = (dirs.part ?? "0/1").split("/").map(Number); mkdirSync(dirs.out, { recursive: true });
const STEPS = (dirs.steps ?? "0/10,0/-10,2/0,-2/0,3/0,-3/0,4/0,-4/0").split(",").map((v) => { const [st, pct] = v.split("/").map(Number); return { st, pct }; });
let count = 0;
async function start() {
  const w = { onmessage: null, terminate() {} }, self = globalThis.self = { postMessage: (data) => setTimeout(() => w.onmessage?.({ data }), 0) };
  await import(`../../../src/voice-preview/vp-worker.js?v=${++count}`); const hear = self.onmessage; let line = Promise.resolve();
  w.postMessage = (data) => { line = line.then(() => { globalThis.self = self; return hear({ data }); }); };
  w.postMessage({ type: "init", glueUrl: GLUE_URL, wasmUrls: WASM_URLS }); return w;
}
// 16 -> 48 kHz, as ../first-visit/log.mjs
const TAPS = (() => { const i0 = (x) => { let s = 1, t = 1; for (let k = 1; k < 40; k++) { t *= (x / (2 * k)) ** 2; s += t; } return s; }, h = Float64Array.from({ length: 61 }, (_, n) => { const m = n - 30, a = (Math.PI * m) / 3; return (m ? Math.sin(a) / a : 1) * i0(5 * Math.sqrt(1 - (m / 30) ** 2)); }), s = h.reduce((p, q) => p + q, 0); return h.map((v) => (3 * v) / s); })();
const up3 = (x) => { const y = new Float32Array(3 * x.length); for (let i = 0; i < y.length; i++) { let s = 0; for (let j = Math.max(0, Math.ceil((i - 30) / 3)); 3 * j <= i + 30 && j < x.length; j++) s += x[j] * TAPS[i - 3 * j + 30]; y[i] = s; } return y; };

/** one take a person: the first ordinary one that the page would have taken */
const voices = ["ears", "ends", "creaky"].flatMap((set) => streams(dirs, set, (r) => r.room === 0).flatMap((r) => { const ways = set === "ears" ? ["regular"] : null, L = takesOf(dirs, { ...r, parts: r.parts.slice(0, set === "ears" ? 12 : undefined) }); const t = L.find((v) => (!ways || ways.includes(v.way)) && v.take.voicedS > 1.8 && (set === "creaky" || v.take.creak < 0.4)); if (!t) console.log("no take:", set, r.person); return t ? [{ ...t, set, id: r.person }] : []; }));
const fd = openSync(`${dirs.out}/ear-${part}.i16`, "w"), rows = [], shaper = createShaper({ start }); let at = 0;
for (const v of voices.filter((_, i) => i % parts === part)) {
  const t = { ...v.take, audio: { pcm: up3(v.take.audio.pcm), rate: 48000 } }, me = { voice: v.id, set: v.set, sex: v.sex, usualHz: +(2 ** (middle(t) / 12)).toFixed(1), creak: +t.creak.toFixed(2), lowest: lowestSt(t), ...(v.share !== undefined && { share: v.share }) };
  const made = await shaper.versions(t, [{ st: 0, pct: 0 }, ...STEPS]); if (made.problem) { console.log(v.id, made.problem); continue; }
  for (const m of made.versions) {
    const { pcm, rate } = m.sound, b = Buffer.alloc(2 * pcm.length), g = gainFor(m.sound); pcm.forEach((x, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), 2 * i)); writeSync(fd, b);
    rows.push({ ...me, name: `${m.want.st}/${m.want.pct}`, st: m.st, pct: m.pct, start: at, n: pcm.length, rate, gain: g, heard: +(loudness(m.sound) + 20 * Math.log10(g)).toFixed(2), file: `ear-${part}.i16` }); at += pcm.length;
  }
}
closeSync(fd); writeFileSync(`${dirs.out}/ear-${part}.json`, JSON.stringify(rows)); shaper.dispose(); console.log(`${new Set(rows.map((r) => r.voice)).size} voices, ${rows.length} sounds`); process.exit(0);
