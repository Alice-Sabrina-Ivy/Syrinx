// high-page.mjs — what the page shows and saves of a pitch over 400 Hz, for measurements/pitch-high-2-prereg-2026-12-23.md: the messages of high-voice.mjs (kernel without
// a limit, --limits=400,700) go through the REAL hook (useAudioPipeline.js) once per rule, the rule in front of it, with the state read as App reads it (useShownVoice.js).
//
//   node scripts/pitch-net/high-page.mjs --list=<rows.json,..> --posts=<dir> --out=<dir> [--rules=K,H,R] [--part=0/2]
//
// Rules: K nothing over 400 Hz; B everything up to 700; H only while the detector hears a voice in that very message; R<gap ms>-<semitones>: H, and a run of the line that
// has not broken since (audio/highPitch.js); R = the module's own setting.
// Out: <dir>/<rule>/<id>.f64, three tables, each with its number of rows first:
//   states: t (s, sound), the number (Hz, 0 none), 1 live / 0 dim, this moment's pitch (0 none)      every 200 ms, as the page gets them
//   line:   t (the value's own moment), Hz, the user's own voice (1 / 0)                               the graph's points, 0 = a gap
//   frames: t, voiced, f0 (0 none), painted                                                            what a session keeps, every 25 ms
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { register } from "node:module";
import os from "node:os";
import path from "node:path";

os.setPriority(os.constants.priority.PRIORITY_LOW);
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), [part, parts] = (arg.part ?? "0/1").split("/").map(Number), THRESHOLD = 0.55, HANG_S = 2;
register(new URL("../session-oracle/lib/hooks.mjs", import.meta.url));
register("data:text/javascript," + encodeURIComponent(`import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export const load = (url, c, next) => (/useAudioPipeline\\.js/.test(url) ? { format: "module", shortCircuit: true, source: readFileSync(fileURLToPath(url.split("?")[0]), "utf8").replace(/highPitchRef\\.current\\.push\\(posted, .*\\);/, "posted;") } : next(url, c));`));
const { M } = await import("../session-oracle/lib/react-mock.mjs"), { useAudioPipeline } = await import("../../src/audio/useAudioPipeline.js"), { createHighPitch, HIGH_RUN } = await import("../../src/audio/highPitch.js"), { nextHeld, NOTHING_HELD } = await import("../../src/components/useShownVoice.js");
let clock = 0; Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });
const rows = arg.list.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8"))).filter((_, i) => i % parts === part);

const upTo = (top) => (m) => ({ ...m, line: m.line.map((v) => (v.hz > top ? { ...v, hz: null, conf: Math.min(v.conf, 0.499), regular: null } : v)) });
function rule(name) {
  if (name === "K") return upTo(400);
  if (name === "B") return upTo(700);
  const [, gap, st] = /^R(\d+)-([\d.]+)$/.exec(name) ?? [], r = createHighPitch(name === "H" ? null : gap ? { gapS: gap / 1000, leapSt: Number(st) } : HIGH_RUN);
  return (m, heard, voice) => r.push(upTo(700)(m), heard, voice);
}
function drive(a, col, name) {
  M.refs = []; M.effects = []; M.state = null; clock = 1e6; const keep = rule(name);
  const hook = useAudioPipeline(), t0 = clock; for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
  const by = (n) => M.refs.find((r) => typeof r.current === "function" && r.current.name === n).current, frame = by("handleAnalysisResult"), post = by("handlePitchMessage"), S = [], L = [], F = [];
  let now = 0, before = -200, last = null, on = -Infinity, held = NOTHING_HELD, voicedAt = -Infinity, seen = 0, lag = Infinity;
  hook.frameCallbackRef.current = (f) => F.push(now, +f.voiced, f.f0 ?? 0, +f.painted);
  for (let i = 0; i < a.length;) {
    const end = a[i + 7], line = []; let at = i;
    for (; i < a.length && a[i + 7] === end; i += col) line.push({ t: a[i], hz: a[i + 1] || null, conf: a[i + 2], regular: a[i + 3] < 0 ? null : a[i + 3] === 1 });
    const p = a[at + 5]; if (p >= THRESHOLD) on = end;
    lag = Math.min(lag, end + 0.003 - line.at(-1).t); // the graph draws a value this much after its moment (lineFeed.js)
    now = end; clock = t0 + 1000 * end + 3;
    post(keep({ type: "pitch", pitch: null, confidence: 0.1, voiced: false, ts: clock, contextTime: end - 0.05, triggerTime: end, detector: "net", line, own: null, levelDb: a[at + 6], ...(p < 0 ? {} : { vad: { p, voice: end - on <= HANG_S + 1e-9 } }) }, p < 0 ? null : p >= THRESHOLD, p < 0 ? undefined : end - on <= HANG_S + 1e-9));
    const loud = a[at + 6], both = 10 * Math.log10((10 ** (loud / 10) + 10 ** (before / 10)) / 2 + 1e-20); before = loud; // the DSP worker's level is that of 50 ms
    frame({ intensity: both, formants: null, spectralTilt: null, hnr: null, contextTime: end, absoluteTime: clock });
    if (M.state === last) continue; // no new state for the page
    last = M.state; const s = last; if (s.pitchVoiced) voicedAt = end;
    held = nextHeld(held, { ...s, hnr: null, goesOn: end - voicedAt < 5 && (s.pitchHolding || s.voiceHeard === true), hidden: (s.voiced || s.holding) && !s.pitchVoiced && !s.pitchHolding });
    S.push(end, held.on ? held.pitchLevel ?? 0 : 0, +(s.pitchVoiced || end - voicedAt < 0.65), s.pitchVoiced ? s.pitch ?? 0 : 0);
    // the graph's list is trimmed after a while: take what is new
    for (const q of hook.pitchTraceRef.current) if (q.time > seen) { seen = q.time; L.push((q.time - t0) / 1000 - lag, q.voiced ? q.pitch : 0, q.own === false ? 0 : 1); }
  }
  return [S.length / 4, ...S, L.length / 3, ...L, F.length / 4, ...F];
}

const names = (arg.rules ?? "K,H,R").split(",");
for (const n of names) mkdirSync(path.join(arg.out, n), { recursive: true });
let done = 0;
for (const r of rows) {
  const f = path.join(arg.posts, `${r.id}.f64`); if (!existsSync(f)) { console.log("no posts:", r.id); continue; }
  const left = names.filter((n) => !existsSync(path.join(arg.out, n, `${r.id}.f64`))); if (!left.length) continue;
  const b = readFileSync(f), a = new Float64Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  for (const n of left) { const to = path.join(arg.out, n, `${r.id}.f64`); writeFileSync(to + ".part", new Uint8Array(Float64Array.from(drive(a, Number(arg.columns ?? 10), n)).buffer)); renameSync(to + ".part", to); }
  done++;
}
console.log("done", done);
