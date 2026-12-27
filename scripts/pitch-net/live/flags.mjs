import os from "node:os"; os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
// flags.mjs — part E of the plan (measurements/pitch-network-live-prereg-2026-12-22.md, amendment 3): how often the page's voiced flag changes. The REAL hook is fed with
// record.mjs's messages and read as the page gets its state, at most every 200 ms.
//   node scripts/pitch-net/live/flags.mjs --list=<json> --log=<record.mjs's folder> [--drawn=<folder>]
// ac: the earlier detector on the same messages, with its voice gate. V0, V1, V2: the network, the flag kept 0, 150 (as the line's link), 400 ms after its last pitch.
// --drawn: what the earlier detector's display draws at each message, 1 a reading, 2 a link, 0 nothing, <folder>/<id>.json (for marked_creak.py).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { register } from "node:module"; import { join } from "node:path";
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2))), SR = 48000, HOP = 1200, COL = 16, KEEP = { ac: 0, V0: 0, V1: 0.15, V2: 0.4 };
register(new URL("../../session-oracle/lib/hooks.mjs", import.meta.url));
register("data:text/javascript," + encodeURIComponent(`import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export const load = (url, c, next) => (/useAudioPipeline\\.js/.test(url) ? { format: "module", shortCircuit: true, source: readFileSync(fileURLToPath(url.split("?")[0]), "utf8").replace("heardWithin(PITCH_HOLD_MAX_MS / 1000)", "heardWithin(globalThis.__keep)") } : next(url, c));`));
const { M } = await import("../../session-oracle/lib/react-mock.mjs"), { useAudioPipeline } = await import("../../../src/audio/useAudioPipeline.js");
let clock = 0; Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });

/** -> { flips, up, n, drawn } of one stream: changes of the flag, states with it up, states, what the line has at each message */
function drive(a, x, arm) {
  M.refs = []; M.effects = []; M.state = null; globalThis.__keep = KEEP[arm]; clock = 1e6; const hook = useAudioPipeline(), drawn = []; for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
  const by = (name) => M.refs.find((r) => typeof r.current === "function" && r.current.name === name).current, frame = by("handleAnalysisResult"), post = by("handlePitchMessage"), ac = arm === "ac", t0 = clock;
  let flips = 0, up = 0, n = 0, was = null, last = null;
  for (let k = 0; k < a.length / COL; k++) {
    const m = a.subarray(k * COL, (k + 1) * COL); if (!m[6]) continue; // the network draws from its first message on
    const end = Math.round(m[0] * SR); clock = t0 + 1000 * m[0]; let e = 0; for (let i = Math.max(0, end - 2 * HOP); i < end; i++) e += x[i] * x[i];
    const line = ac ? [{ t: m[1] - 0.04, hz: m[2] || null, conf: m[3], regular: null }] : [0, 1].slice(0, m[7]).map((i) => ({ t: m[8 + 3 * i], hz: m[9 + 3 * i] || null, conf: m[10 + 3 * i], regular: m[14] < 0 || !m[9 + 3 * i] ? null : m[14] === 1 }));
    post({ type: "pitch", pitch: m[2] || null, confidence: m[3], voiced: m[2] > 0, ts: clock, contextTime: m[1], triggerTime: m[0], detector: ac ? "ac" : "net", line, own: null, levelDb: m[15], ...(m[4] < 0 ? {} : { vad: { p: m[5], voice: m[4] === 1 } }) });
    frame({ intensity: 20 * Math.log10(Math.max(1e-10, Math.sqrt(e / (2 * HOP)))), formants: null, spectralTilt: null, hnr: null, contextTime: m[0], absoluteTime: clock });
    const tip = hook.pitchTraceRef.current.at(-1); drawn.push(!tip?.voiced ? 0 : tip.held ? 2 : 1);
    if (M.state === last) continue; // no new state for the page
    last = M.state; const v = M.state.pitchVoiced; if (was !== null && v !== was) flips++; was = v; n++; if (v) up++;
  }
  for (let i = drawn.length - 1; i >= 0; i--) if (drawn[i] === 2 && !drawn[i + 1]) drawn[i] = 0; // no reading after it: nothing is drawn
  return { flips, up, n, drawn };
}
if (arg.drawn) mkdirSync(arg.drawn, { recursive: true });
const Z = {}, arms = Object.keys(KEEP), names = { silence: (r) => r.cell, others: (r) => (/whisper|music alone/.test(r.cell) ? r.cell : null), real: (r) => `real ${r.cell} ${r.sex}` };
for (const r of JSON.parse(readFileSync(arg.list, "utf8"))) {
  const file = join(arg.log, `${r.id}.f64`), key = (names[r.set] ?? ((q) => `${q.set} ${q.sex}`))(r); if (!key || !existsSync(file)) continue;
  const b = readFileSync(file), a = new Float64Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), w = readFileSync(r.file), x = new Float32Array(w.buffer.slice(w.byteOffset, w.byteOffset + 4 * Math.floor(w.length / 4)));
  const z = Z[key] ??= { streams: 0, silence: r.set === "silence" || r.set === "others", ...Object.fromEntries(arms.map((k) => [k, { flips: 0, up: 0, n: 0 }])) }; z.streams++;
  for (const k of arms) { const d = drive(a, x, k); if (arg.drawn && k === "ac") writeFileSync(join(arg.drawn, `${r.id}.json`), JSON.stringify(d.drawn)); for (const f of ["flips", "up", "n"]) z[k][f] += d[f]; }
}
const minutes = (z) => (z.V0.n * 0.2) / 60, row = (z, f) => arms.map((k) => f(z[k]).toFixed(1).padStart(7)).join("");
console.log("changes a minute".padEnd(30), "   min", arms.map((k) => k.padStart(7)).join(""), "   flag up, %", arms.map((k) => k.padStart(7)).join(""));
for (const k of Object.keys(Z).sort((p, q) => Z[p].silence - Z[q].silence || p.localeCompare(q))) console.log(`${Z[k].silence ? "no voice: " : ""}${k} (${Z[k].streams})`.padEnd(30), minutes(Z[k]).toFixed(1).padStart(6), row(Z[k], (d) => d.flips / (d.n * 0.2 / 60)), "             ", row(Z[k], (d) => (100 * d.up) / d.n));
const cells = Object.values(Z).filter((z) => z.silence); if (cells.length) console.log("mean of the cells without a voice".padEnd(52 + 28), arms.map((k) => (cells.reduce((s, z) => s + (100 * z[k].up) / z[k].n, 0) / cells.length).toFixed(1).padStart(7)).join(""));
