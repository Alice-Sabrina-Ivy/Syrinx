// session-figures.mjs — the figures of a saved session with and without the moments the page hid (measurements/session-figures-prereg-2026-12-24.md).
//
//   node scripts/live-timing/session-figures.mjs --make=<folder> --list=<json: [{ id, speaker, sex, file }], 48 kHz mono f32 of one reader each> [--readers=12] [--later]
//   node scripts/live-timing/same-session.mjs --frames=<folder>/frames --list=<folder>/sessions.json --sec=60 --reader=net
//   node scripts/live-timing/session-figures.mjs --score=<folder>/frames [--table]
// --later: only the other voice that starts after the reader's first 15 s, into <folder>/later.json (not in the plan, no limit)
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2))), SR = 48000;
const db = (x) => 10 ** (x / 20), lot = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const SPEECH_DB = -25, ROOM_DB = -45, PARTS = [[6, 15], [29, 15], [52, 8]], SEC = 60; // reading: from second .., for .. s

if (arg.make) {
  const all = JSON.parse(readFileSync(arg.list, "utf8")).sort((a, b) => a.speaker - b.speaker), n = +(arg.readers ?? 12), of = (sex) => all.filter((x) => x.sex === sex), rows = [];
  const read = ({ file }) => { // at an RMS of 1 where somebody talks
    const b = readFileSync(file), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), e = []; for (let i = 0; i + 1200 <= x.length; i += 1200) { let s = 0; for (let j = i; j < i + 1200; j++) s += x[j] ** 2; e.push(s / 1200); }
    const top = Math.max(...e), loud = e.filter((v) => v > top / 1000), rms = Math.sqrt(loud.reduce((a, v) => a + v, 0) / loud.length); return x.map((v) => v / rms);
  };
  mkdirSync(arg.make, { recursive: true });
  for (const sex of ["F", "M"]) for (const [k, who] of of(sex).slice(0, n).entries()) {
    const r = lot(+who.speaker), voice = read(who), other = read(of(sex === "F" ? "M" : "F")[k]), f = 100 * 3 ** r(), gain = db(SPEECH_DB);
    const room = new Float32Array(SEC * SR); let y = 0, e = 0; for (let i = 0; i < room.length; i++) { y = 0.95 * y + r() - 0.5; room[i] = y; e += y * y; } const quiet = db(SPEECH_DB + ROOM_DB) / Math.sqrt(e / room.length);
    const alone = room.map((v) => v * quiet); let at = 0;
    for (const [from, sec] of PARTS) for (let i = 0; i < sec * SR; i++, at++) alone[from * SR + i] += gain * voice[at % voice.length] * Math.min(1, i / 960, (sec * SR - i) / 960);
    const tone = Float32Array.from({ length: SEC * SR }, (_, i) => [1, 2, 3, 4].reduce((s, h) => s + Math.sin((2 * Math.PI * f * h * i) / SR + h) / h, 0) / Math.sqrt((1 + 1 / 4 + 1 / 9 + 1 / 16) / 2));
    const beside = (less, from) => alone.map((v, i) => v + (i < from * SR ? 0 : gain * db(-less) * other[(i - from * SR) % other.length]));
    const sounds = "later" in arg ? { "later 12": beside(12, 21), "later 20": beside(20, 21) } : { alone, "tone 10": alone.map((v, i) => v + gain * db(-10) * tone[i]), "tone 20": alone.map((v, i) => v + gain * db(-20) * tone[i]), "voice 12": beside(12, 2), "voice 20": beside(20, 2) };
    for (const [kind, x] of Object.entries(sounds)) { const id = `${sex}${who.speaker}-${kind.replace(" ", "")}`, file = path.resolve(arg.make, `${id}.f32`); writeFileSync(file, x); rows.push({ id, sex, kind, file, toneHz: Math.round(f) }); }
  }
  writeFileSync(path.join(arg.make, "later" in arg ? "later.json" : "sessions.json"), JSON.stringify(rows)); console.log(rows.length, "sessions"); process.exit(0);
}

const { computeSummaryStats } = await import("../../src/utils/sessionStats.js");
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length, st = (a, b) => 12 * Math.log2(a / b), rows = readdirSync(arg.score).map((f) => JSON.parse(readFileSync(path.join(arg.score, f), "utf8")));
for (const r of rows) {
  const how = { directionLog: [{ atMs: 0, direction: r.sex === "F" ? "feminine" : "masculine" }] }, counted = r.frames.filter((f) => f.voiced && f.f0 !== null);
  r.reader = r.id.split("-")[0]; r.hid = counted.filter((f) => f.voiceGate === "hidden").length / counted.length;
  r.was = computeSummaryStats(r.frames.map(({ voiceGate, ...f }) => f), how); r.is = computeSummaryStats(r.frames, how); // without its decision a frame counts as ever
}
const at = (reader, kind) => rows.find((r) => r.reader === reader && r.kind === kind), KINDS = ["alone", "tone 10", "tone 20", "voice 12", "voice 20", "later 12", "later 20"].filter((k) => rows.some((r) => r.kind === k)), fix = (x, d = 2) => x.toFixed(d);
const off = (r, how) => { const truth = at(r.reader, "alone").was, s = r[how]; return { pitch: Math.abs(st(s.avgF0, truth.avgF0)), target: Math.abs(s.pctTimeInPitchTarget - truth.pctTimeInPitchTarget), low: Math.abs(st(s.pitchRangeLow, truth.pitchRangeLow)), high: Math.abs(st(s.pitchRangeHigh, truth.pitchRangeHigh)), voiced: Math.abs(s.voicedDurationSeconds - truth.voicedDurationSeconds) }; };
if ("table" in arg) for (const r of rows) console.log(r.id, `hid ${fix(100 * r.hid, 1)} %`, `pitch ${fix(r.was.avgF0, 1)} -> ${fix(r.is.avgF0, 1)} Hz`, `on target ${r.was.pctTimeInPitchTarget} -> ${r.is.pctTimeInPitchTarget} %`, `voiced ${r.was.voicedDurationSeconds} -> ${r.is.voicedDurationSeconds} s`);
let ok = true; const limit = (name, yes, text) => { ok &&= yes; console.log(`${yes ? "holds " : "MISSED"}  ${name}: ${text}`); };
for (const [sex, name] of [["F", "women"], ["M", "men"]]) {
  const mine = rows.filter((r) => r.sex === sex), of = (...kinds) => mine.filter((r) => kinds.includes(r.kind));
  console.log(`\n${name}, ${of("alone").length} readers; mean distance from the voice alone, before -> with the rule`);
  for (const k of KINDS) { const g = of(k), line = (f, d) => `${fix(mean(g.map((r) => off(r, "was")[f])), d)} -> ${fix(mean(g.map((r) => off(r, "is")[f])), d)}`; console.log(`  ${k.padEnd(9)} average pitch ${line("pitch")} st, on target ${line("target", 1)} points, range low ${line("low")} high ${line("high")} st, voiced time ${line("voiced", 1)} s; taken out ${fix(100 * mean(g.map((r) => r.hid)), 1)} %`); }
  const alone = of("alone").map((r) => ({ pitch: Math.abs(st(r.is.avgF0, r.was.avgF0)), target: Math.abs(r.is.pctTimeInPitchTarget - r.was.pctTimeInPitchTarget) })), d = (kinds, how, f) => mean(of(...kinds).map((r) => off(r, how)[f]));
  limit("1 alone", mean(alone.map((a) => a.pitch)) < 0.1 && mean(alone.map((a) => a.target)) < 1, `mean change ${fix(mean(alone.map((a) => a.pitch)), 3)} st, ${fix(mean(alone.map((a) => a.target)))} points; largest ${fix(Math.max(...alone.map((a) => a.pitch)), 3)} st, ${Math.max(...alone.map((a) => a.target))} points`);
  const T = ["tone 10", "tone 20"], V = ["voice 12", "voice 20"], both = (k) => `${fix(d(k, "was", "pitch"), 3)} -> ${fix(d(k, "is", "pitch"), 3)} st, ${fix(d(k, "was", "target"))} -> ${fix(d(k, "is", "target"))} points`;
  limit("2 over a tone", d(T, "is", "pitch") < d(T, "was", "pitch") && d(T, "is", "target") < d(T, "was", "target"), both(T));
  limit("3 beside another voice", d(V, "is", "pitch") <= d(V, "was", "pitch") + 0.02 && d(V, "is", "target") <= d(V, "was", "target") + 0.2, both(V));
}
console.log(ok ? "\nall limits hold" : "\na limit is missed"); process.exit(ok ? 0 : 1);
