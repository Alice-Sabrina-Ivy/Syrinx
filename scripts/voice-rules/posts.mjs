// posts.mjs — what the page hears and draws of a list of recordings, for the two rules (README.md): the pitch network through the app's kernel, the
// present detector (real pitch worker, DSP worker and hook), the voice detector and the level of every chunk.
//
//   node --import ./scripts/session-oracle/lib/register.mjs scripts/voice-rules/posts.mjs --file=<weights.bin> --out=<dir> --sets=same,reading,... [--part=0/2] [--redo] [--net] [--line]
// --redo: everything again. --net: only the network's line again (other weights), the rest stays: minutes instead of an hour.
// --line: without the present detector (no ac, no paint), three times as fast: enough for own.mjs --from=net.
// Reads <out>/<set>.*.json (sets.py). -> <out>/posts/<id>.json: per 25 ms chunk k (it ends at (k + 1) * 25 ms) level (dB), vad (1 voice, 0 none, -1 no word), p, ac (posted
// pitch, 0 = none), paint (as drawn today); net: per step [pitch 90 ms ago, pitch 77.5 ms ago] (0 = none), as the network says it, its step ends when chunk k has come.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.env.SO_TAP = "0";
const { loadSrc, driveHook } = await import("../session-oracle/lib/chain.mjs"), { loadVoiceGate, runWorkersVad, buildFramesVad } = await import("../session-oracle/lib/voice-gate.mjs");
const { createPitchNet, readPitchNet } = await import("../../src/pitch-net/pitch-net.js"), { createStreamingResampler } = await import("../../src/ml/audio-utils.js"), { createNoiseNotch } = await import("../../src/dsp/noise-notch.js");
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), [part, parts] = (arg.part ?? "0/1").split("/").map(Number), SR = 48000, C = 1200;
const rows = arg.sets.split(",").flatMap((s) => readdirSync(arg.out).filter((f) => new RegExp(`^${s}\\.\\d+\\.json$`).test(f)).flatMap((f) => JSON.parse(readFileSync(path.join(arg.out, f), "utf8")))).filter((_, i) => i % parts === part);
if (!rows.length) throw new Error("no recordings: run sets.py first");
mkdirSync(path.join(arg.out, "posts"), { recursive: true });
const S = await loadSrc(fileURLToPath(new URL("../../src", import.meta.url))), VG = await loadVoiceGate(S);
const net = createPitchNet(await WebAssembly.compile(readFileSync(new URL("../../src/net-kernel/pitch.wasm", import.meta.url))), readPitchNet(readFileSync(arg.file)), SR);
let p = new Map(); const post = S.P.postMessage; S.P.postMessage = function (m) { if (m.type === "pitch" && m.vad) p.set(Math.round(m.triggerTime * SR / C) - 1, m.vad.p); post.call(this, m); };
const r1 = (x) => Math.round(x * 10) / 10; let done = 0, sound = 0;
/** A decoder with veto leaves out the hum lines the pitch worker knows of: chunk -> those lines, as its humLines(). null: no veto. */
function humOf() {
  if (!net.head.decoder.veto) return () => null;
  const down = createStreamingResampler(SR, 16000), notch = createNoiseNotch(16000);
  return (c) => { notch.process(down(c)); return notch.activeLines().map(({ freq, dev }) => [freq, Math.max(0.02 * freq, 6 * dev)]); };
}
/** the voice detector alone, on the pitch worker's 16 kHz stream -> { vad, p } per chunk */
async function voiceOf(x, n) {
  const d = VG.FV.createVoiceDetector(), down = createStreamingResampler(SR, 16000), vad = [], p = [];
  d.setModel({ runner: VG.FV.createFireRedRunner(VG.ort, VG.session), cmvn: VG.cmvn });
  for (let k = 0; k < n; k++) { d.pushAudio(down(x.slice(k * C, (k + 1) * C))); const a = await d.hop((k + 1) * C / SR); vad.push(a ? Number(a.voice) : -1); p.push(Math.round(1000 * (a?.p ?? -1)) / 1000); }
  return { vad, p };
}
for (const r of rows) {
  const to = path.join(arg.out, "posts", `${r.id}.json`), old = existsSync(to) && !("redo" in arg) ? JSON.parse(readFileSync(to, "utf8")) : null; if (old && !("net" in arg)) continue;
  const x = new Float32Array(new Uint8Array(readFileSync(r.file)).buffer), n = Math.floor(x.length / C), level = [], line = [];
  net.reset(); const hum = humOf();
  for (let k = 0; k < n; k++) {
    const c = x.subarray(k * C, (k + 1) * C); let e = 0; for (const v of c) e += v * v; level.push(r1(10 * Math.log10(e / C + 1e-12)));
    const s = net.push(c, (k + 1) * C / SR, hum(c.slice())); if (s.length > 1) throw new Error("two steps in one chunk");
    line.push(s.length ? s[0].line.map((v) => r1(v.hz ?? 0)) : [0, 0]);
  }
  let out = old && { ...old, net: line };
  if (!old && "line" in arg) out = { id: r.id, level, ...await voiceOf(x, n), net: line };
  else if (!old) {
    p = new Map(); const W = await runWorkersVad(S, VG, x, SR), shown = await driveHook(S.hookPath, buildFramesVad(W), W.n);
    out = { id: r.id, level, vad: Array.from(W.msgVad), p: level.map((_, k) => Math.round(1000 * (p.get(k) ?? -1)) / 1000), ac: Array.from(W.msgPitch, (v) => r1(v || 0)), paint: Array.from(shown.style, (s, k) => (s === 2 ? r1(shown.paint[k]) : 0)), net: line };
  }
  writeFileSync(to + ".part", JSON.stringify(out)); renameSync(to + ".part", to); done++; sound += n * 0.025;
  if (done % 20 === 0) console.log(done, rows.length, (sound / 60).toFixed(0), "min");
}
console.log(`DONE ${done} of ${rows.length}, ${(sound / 60).toFixed(1)} min of sound`); process.exit(0);
