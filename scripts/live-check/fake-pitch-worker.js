// fake-pitch-worker.js — stands in for the page's pitch worker in the self-test (selftest.mjs): it does not listen, it reads the scene's truth out, wrong in
// a known way. Same messages as src/dsp/pitch-worker.js; the detector's name is not "ac", so the page draws the values as they are (src/audio/pitchPost.js).
//   right   the truth               half     half of it           silent   never a pitch
//   late    the truth of 0.5 s ago  always   120 Hz, also where nobody speaks
let say = null, truth = null, wav = null, rate = 48000, at = null, start = null; // start: audio clock of the scene's first sample
const LATE_S = 0.5;
async function load({ mode, scene }) {
  say = mode; truth = (await (await fetch(`${scene}.json`)).json()).truth; const b = await (await fetch(`${scene}.wav`)).arrayBuffer(); wav = new Int16Array(b, 44);
}
// the first loud chunk is looked up near the scene's first sound, sample by sample
let onset = null;
function find(x, contextTime) {
  const loud = (v, k, scale) => { let e = 0; for (let i = k; i < k + x.length; i++) e += (v[i] * scale) ** 2; return Math.sqrt(e / x.length) >= 0.01; }; if (!loud(x, 0, 1)) return;
  if (onset === null) { onset = 0; while (onset + x.length < wav.length && !loud(wav, onset, 1 / 32768)) onset += x.length >> 1; }
  let best = [Infinity, 0], size = 0; for (const v of x) size += Math.abs(v * 32768);
  for (let p = Math.max(0, onset - x.length * 2); p + x.length <= Math.min(wav.length, onset + rate); p++) { let s = 0; for (let k = 0; k < x.length && s < best[0]; k += 5) s += Math.abs(x[k] * 32768 - wav[p + k]); if (s < best[0]) best = [s, p]; }
  if (best[0] * 5 < 0.2 * size) start = contextTime - x.length / rate - best[1] / rate;
}
const value = (t) => {
  if (say === "always") return 120; if (start === null || say === "silent") return null;
  const v = truth[Math.round((t - start - (say === "late" ? LATE_S : 0)) * 100)] ?? 0; return v > 0 && v <= 400 ? (say === "half" ? v / 2 : v) : null;
};
function hear(m) {
  const x = new Float32Array(m.buffer); if (start === null && truth) find(x, m.contextTime);
  const line = [0.09, 0.0775].map((d) => { const t = m.contextTime - d, hz = value(t); return { t, hz, conf: hz === null ? 0.1 : 0.9, regular: null }; }), hz = line[1].hz;
  let e = 0; for (const v of x) e += v * v;
  self.postMessage({ type: "pitch", pitch: hz, confidence: hz === null ? 0.1 : 0.9, voiced: hz !== null, contextTime: m.contextTime, triggerTime: m.contextTime, ts: performance.timeOrigin + performance.now(), detector: "fake", line, levelDb: 10 * Math.log10(e / x.length + 1e-12), own: null, vad: { p: hz === null ? 0 : 1, voice: hz !== null } });
}
self.onmessage = ({ data: m }) => {
  if (m.type === "fake") load(m); else if (m.type === "init") { rate = m.inputSampleRate ?? rate; self.postMessage({ type: "status", status: "ready", detector: "fake", device: "js" }); self.postMessage({ type: "vad-status", status: "ready" }); }
  else if (m.type === "audioPort") { at = m.port; at.onmessage = (e) => { if (e.data?.buffer) hear(e.data); }; } else if (m.type === "end" || m.type === "save") { const b = new ArrayBuffer(44); self.postMessage({ type: "wav", buffer: b, end: m.type === "end" }, [b]); }
};
