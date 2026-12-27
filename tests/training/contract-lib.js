// contract-lib.js — is this what src/training/contract.js promises? Each returns the first thing that is wrong, or "". For the stand-ins now, and for the
// real microphone, shaper and judge as soon as they are there.
import { KEYS } from "../../src/training/contract.js";

const num = (v) => typeof v === "number" && Number.isFinite(v);
export const wrongSound = (s) => (!(s?.pcm instanceof Float32Array) || !s.pcm.length ? "no samples" : !(s.rate >= 8000) ? `rate ${s.rate}` : !s.pcm.every((v) => Math.abs(v) <= 1) ? "over full scale" : "");
export function wrongPoints(pts, seconds) {
  if (!Array.isArray(pts)) return "pts is no list";
  const i = pts.findIndex((p, k) => !num(p.t) || !num(p.hz) || p.hz < 40 || p.hz > 1000 || p.t < 0 || p.t > seconds || (k && p.t <= pts[k - 1].t));
  return i < 0 ? "" : `point ${i}: ${JSON.stringify(pts[i])}`;
}
export function wrongTake(t) {
  if (!t) return "no take";
  if (!["pause", "done", "limit", "lost"].includes(t.ended)) return `ended ${t.ended}`;
  if (!num(t.seconds) || !num(t.voicedS) || t.voicedS < 0 || t.voicedS > t.seconds) return `voicedS ${t.voicedS} of ${t.seconds}`;
  if (!("source" in t)) return "source is not even null";
  if (!(t.creak >= 0 && t.creak <= 1)) return `creak ${t.creak}`;
  if (Math.abs(t.audio.pcm.length / t.audio.rate - t.seconds) > 0.05 && t.voicedS > 0) return `sound of ${t.audio.pcm.length / t.audio.rate} s, not ${t.seconds}`;
  if (t.voicedS > 0 && (!num(t.levelDb) || !(t.from <= t.to && t.to <= t.seconds) || !t.pts.length || t.pts[0].t < t.from || t.pts.at(-1).t > t.to)) return `from ${t.from} to ${t.to}, ${t.levelDb} dB`;
  if (t.voicedS === 0 && t.pts.length) return "a pitch without a voice";
  return wrongPoints(t.pts, t.seconds) || wrongSound(t.audio);
}
export function wrongVersion(v, take, want) {
  if (v.want.st !== want.st || v.want.pct !== want.pct) return "answers another wish";
  if (!num(v.st) || !num(v.pct)) return "does not say what was made";
  if (v.pts.length !== take.pts.length || v.pts.some((p, i) => p.t !== take.pts[i].t || Math.abs(12 * Math.log2(p.hz / take.pts[i].hz) - v.st) > 0.01)) return "its line is not the take's, moved by st";
  if (v.from !== take.from || v.to !== take.to) return "from, to are not the take's";
  return Math.abs(v.sound.pcm.length / v.sound.rate - take.seconds) > 0.1 ? "not as long as the take" : wrongSound(v.sound);
}
export function wrongFinding(fn, f, seconds = Infinity) {
  if (!KEYS[fn].includes(f?.key)) return `${fn}: "${f?.key}" is not one of ${KEYS[fn]}`;
  const bad = Object.entries(f.numbers ?? { numbers: NaN }).find(([, v]) => !num(v)); if (bad) return `${fn} ${f.key}: ${bad}`;
  if ("st" in f.numbers && !Number.isInteger(2 * f.numbers.st)) return `${fn} ${f.key}: st ${f.numbers.st} is not said to halves`;
  return (f.places ?? []).every((p) => p.from >= 0 && p.from < p.to && p.to <= seconds) ? "" : `${fn}: places ${JSON.stringify(f.places)}`;
}
