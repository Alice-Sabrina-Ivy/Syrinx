// grains-test.js — the engine that reshapes a recording out of its own sound (src/voice-preview/engine/grains.js), on made-up
// voices: pitch and formants move as asked, nothing asked for = the recording itself, consonants stay at their own time.
//
//   node tests/voice-preview/grains-test.js
import { createFFT } from "../../src/resonance-lab/fft.js";
import { newMarks, pitchMarks, pointsOf, reshape } from "../../src/voice-preview/engine/grains.js";
import { makeChecker } from "./vp-test-lib.js";

const T = makeChecker(), TWO_PI = 2 * Math.PI;
const db = (v) => 20 * Math.log10(v + 1e-12);
const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
const finite = (x) => x.every(Number.isFinite);
/** The same noise every time, -1..1. */
function noise(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 31 - 1; }; }
/** One resonance, in place. */
function ring(x, rate, hz, width) {
  const r = Math.exp((-Math.PI * width) / rate), c = 2 * r * Math.cos((TWO_PI * hz) / rate), g = 1 - c + r * r; let a = 0, b = 0;
  for (let i = 0; i < x.length; i++) { const y = g * x[i] + c * a - r * r * b; b = a; a = y; x[i] = y; }
  return x;
}
const FORMANTS = [[600, 90], [1500, 110], [2600, 160]];
/** A vowel: a pulse a period (hz: a number or a function of s), three formants, some breath. -> { x, pts, pulses } */
function vowel(rate, seconds, hz, { breath = 0.002, formants = FORMANTS, seed = 1, every = 0.0125 } = {}) {
  const f = typeof hz === "function" ? hz : () => hz, n = Math.round(seconds * rate), x = new Float64Array(n), rnd = noise(seed), pulses = [], pts = [];
  // a pulse of 0.6 ms, set down between the samples
  for (let t = 0.004; t < seconds - 0.004; t += 1 / f(t)) { pulses.push(t * rate); for (let i = Math.ceil((t - 0.0003) * rate); i <= (t + 0.0003) * rate; i++) x[i] += (0.5 + 0.5 * Math.cos((Math.PI * (i / rate - t)) / 0.0003)) * (48000 / rate); }
  for (let i = 0; i < n; i++) x[i] += breath * rnd() * Math.sqrt(48000 / rate);
  for (const [at, width] of formants) ring(x, rate, at, width);
  const g = 0.1 / rms(x); for (let i = 0; i < n; i++) x[i] *= g;
  for (let t = 0.02; t < seconds - 0.02; t += every) pts.push({ t, hz: f(t) });
  return { x: Float32Array.from(x), pts, pulses };
}
/** The pitch over [a, b] s: the lag at which 60 ms repeat best, between the samples, middle of all places. */
function pitchOf(x, rate, about, a, b) {
  const w = Math.round(0.03 * rate), found = [];
  for (let c = Math.round(a * rate) + w; c + 2 * w < b * rate; c += Math.round(0.02 * rate)) {
    const like = (l) => { let s = 0, p = 0, q = 0; for (let i = c - w; i < c + w; i++) { s += x[i] * x[i + l]; p += x[i] * x[i]; q += x[i + l] * x[i + l]; } return s / Math.sqrt(p * q + 1e-20); };
    let best = -2, at = 0; for (let l = Math.floor(rate / about / 1.35); l <= (1.35 * rate) / about; l++) { const r = like(l); if (r > best) { best = r; at = l; } }
    const [l, m, r] = [like(at - 1), best, like(at + 1)]; found.push(rate / (at + (0.5 * (l - r)) / (l - 2 * m + r)));
  }
  return found.sort((p, q) => p - q)[found.length >> 1];
}
const semitones = (a, b) => 12 * Math.log2(a / b);
/** The spectral envelope over [a, b] s in dB, smoothed over `width` Hz, 10 Hz apart up to `top`. */
function envelope(x, rate, a, b, width, top) {
  const n = 4096, fft = createFFT(n), P = new Float64Array(n / 2 + 1);
  for (let c = Math.round(a * rate); c + n < b * rate; c += n / 4) { const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = x[c + i] * (0.5 - 0.5 * Math.cos((TWO_PI * i) / n)); fft.forward(re, im); for (let k = 0; k <= n / 2; k++) P[k] += re[k] ** 2 + im[k] ** 2; }
  return Array.from({ length: Math.floor(top / 10) }, (_, j) => { const lo = Math.max(0, Math.round(((10 * j - width / 2) * n) / rate)), hi = Math.min(n / 2, Math.round(((10 * j + width / 2) * n) / rate)); let s = 0; for (let k = lo; k <= hi; k++) s += P[k]; return 10 * Math.log10(s / (hi - lo + 1) + 1e-20); });
}
/** By how much one envelope is the other's, stretched: the factor that fits best between from and to Hz. */
function stretched(E0, E1, from, to) {
  let best = Infinity, at = 1;
  for (let a = 0.7; a < 1.4; a += 0.005) {
    const d = []; for (let f = from; f < to; f += 10) { const p = f / a / 10, i = Math.floor(p); if (i + 1 < E0.length) d.push(E1[f / 10] - (E0[i] + (p - i) * (E0[i + 1] - E0[i]))); }
    const m = d.reduce((s, v) => s + v, 0) / d.length, e = d.reduce((s, v) => s + (v - m) ** 2, 0) / d.length; if (e < best) { best = e; at = a; }
  }
  return at;
}

console.log("a vowel at three rates");
for (const rate of [16000, 44100, 48000]) {
  const v = vowel(rate, 1, 130), marks = pitchMarks(v.x, rate, v.pts), before = envelope(v.x, rate, 0.1, 0.9, 200, 4000);
  T.check(`${rate} Hz: one stretch, a mark a pulse`, marks.length === 1 && Math.abs(marks[0].length - v.pulses.length) <= 4, `${marks[0]?.length} marks, ${v.pulses.length} pulses`);
  const off = marks[0].map((m) => { const p = v.pulses.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a)); return ((m - p) * 130) / rate; });
  T.check(`${rate} Hz: every mark at the same place of its period, near the pulse`, Math.max(...off) - Math.min(...off) < 0.1 && Math.max(...off.map(Math.abs)) < 0.35, `${Math.min(...off).toFixed(2)} .. ${Math.max(...off).toFixed(2)} periods`);
  for (const [st, pct] of [[2, 8], [6, 16], [-3, -16], [12, 0], [-8, 0], [0, 26], [0, -21]]) {
    const y = reshape(v.x, rate, marks, st, pct), p = 2 ** (st / 12), a = 1 + pct / 100;
    const moved = semitones(pitchOf(y, rate, 130 * p, 0.1, 0.9), pitchOf(v.x, rate, 130, 0.1, 0.9)), form = stretched(before, envelope(y, rate, 0.1, 0.9, 200 * p, 4000), 350, 3000);
    T.check(`${rate} Hz, ${st} st ${pct} %: pitch within 0.1 st, formants within 4 %, as loud, as long`, Math.abs(moved - st) < 0.1 && Math.abs(form / a - 1) < 0.04 && Math.abs(db(rms(y) / rms(v.x))) < 0.05 && y.length === v.x.length && finite(y), `${moved.toFixed(2)} st, x${form.toFixed(3)}, ${db(rms(y) / rms(v.x)).toFixed(2)} dB`);
    let lo = Infinity, hi = 0; const w = Math.round(0.03 * rate); for (let i = Math.round(0.08 * rate); i + w < 0.92 * rate; i += w >> 1) { const r = rms(y, i, i + w); lo = Math.min(lo, r); hi = Math.max(hi, r); }
    T.check("... without a hole", db(hi / lo) < 2, `${db(hi / lo).toFixed(1)} dB between the loudest and the softest 30 ms`);
  }
}

console.log("\nan octave down: nothing of the old pitch is left");
{
  const rate = 48000, v = vowel(rate, 1, 160), y = reshape(v.x, rate, pitchMarks(v.x, rate, v.pts), -12, 0);
  const again = (x, lag) => { let s = 0, p = 0, q = 0; for (let i = rate / 4; i < (3 * rate) / 4; i++) { s += x[i] * x[i + lag]; p += x[i] ** 2; q += x[i + lag] ** 2; } return s / Math.sqrt(p * q); };
  T.check("it repeats after two old periods, not after one", again(v.x, 300) > 0.9 && again(y, 600) > 0.9 && again(y, 300) < 0.3, `${again(y, 600).toFixed(2)}, ${again(y, 300).toFixed(2)}`);
}

console.log("\nnothing asked for");
{
  const v = vowel(48000, 0.5, 200), copy = v.x.slice(), marks = pitchMarks(v.x, 48000, v.pts), y = reshape(v.x, 48000, marks, 0, 0);
  T.check("the recording itself, sample for sample, and a copy of it", y !== v.x && y.every((s, i) => s === v.x[i]));
  const a = reshape(v.x, 48000, marks, 3, 5), b = reshape(v.x, 48000, marks, 3, 5);
  T.check("the same twice, and the recording is left as it was", a.every((s, i) => s === b[i]) && v.x.every((s, i) => s === copy[i]));
}

console.log("\na melody, Voice Shaper's 25 ms track, and a line that is an octave off");
{
  const rate = 48000, tune = (t) => 180 * 2 ** (0.4 * Math.sin(TWO_PI * 1.5 * t)), v = vowel(rate, 1.6, tune), marks = pitchMarks(v.x, rate, v.pts), y = reshape(v.x, rate, marks, 4, 0);
  const off = (y) => { let most = 0; for (let t = 0.1; t < 1.4; t += 0.1) most = Math.max(most, Math.abs(semitones(pitchOf(y, rate, tune(t + 0.05) * 2 ** (4 / 12), t, t + 0.1), pitchOf(v.x, rate, tune(t + 0.05), t, t + 0.1)) - 4)); return most; };
  T.check("the melody is kept, 4 semitones up", off(y) < 0.4, `${off(y).toFixed(2)} st off at most`);
  const track = Float32Array.from({ length: 64 }, (_, k) => (k > 2 && k < 62 ? tune(k * 0.025 - 0.015) : 0)), z = reshape(v.x, rate, pitchMarks(v.x, rate, pointsOf(track)), 4, 0);
  T.check("the same from the 25 ms track", pointsOf(track).length === 59 && off(z) < 0.4, `${off(z).toFixed(2)} st`);
  for (const [name, m] of [["an octave high", 2], ["an octave low", 0.5]]) {
    const w = reshape(v.x, rate, pitchMarks(v.x, rate, v.pts.map((p) => (p.t > 0.5 && p.t < 0.9 ? { ...p, hz: m * p.hz } : p))), 4, 0);
    T.check(`a line that is ${name} for 0.4 s changes nothing`, off(w) < 0.4, `${off(w).toFixed(2)} st`);
  }
}

console.log("\nvowel, consonant, silence, vowel");
{
  const rate = 48000, one = vowel(rate, 0.4, (t) => 100 * 2 ** (3 * t)), // a glide: no partial sits on a formant all the time
    rnd = noise(7), n = Math.round(1.6 * rate), x = new Float32Array(n), pts = [];
  x.set(one.x, 0); x.set(one.x, Math.round(1.1 * rate)); for (const p of one.pts) pts.push(p); for (const p of one.pts) pts.push({ t: p.t + 1.1, hz: p.hz });
  const s = Float64Array.from({ length: Math.round(0.2 * rate) }, () => rnd()); ring(s, rate, 5000, 900); const g = 0.05 / rms(s); for (let i = 0; i < s.length; i++) x[Math.round(0.45 * rate) + i] = g * s[i];
  const click = Math.round(0.8 * rate); for (let i = 0; i < 60; i++) x[click + i] = 0.4 * rnd() * Math.exp(-i / 15);
  const marks = pitchMarks(x, rate, pts);
  T.check("two stretches of voice", marks.length === 2);
  for (const [st, pct] of [[4, 16], [-4, -16], [12, 0], [-9, 0]]) {
    const y = reshape(x, rate, marks, st, pct), a = 1 + pct / 100, E = (z) => envelope(z, rate, 0.46, 0.64, 600, 9000), peak = (e) => e.indexOf(Math.max(...e.slice(200))) * 10;
    T.check(`${st} st ${pct} %: the hiss moves with the formants`, Math.abs(peak(E(y)) / peak(E(x)) / a - 1) < 0.08, `${peak(E(x))} -> ${peak(E(y))} Hz`);
    const level = (z, t0, t1) => rms(z, Math.round(t0 * rate), Math.round(t1 * rate)), voice = db(level(y, 0.1, 0.3) / level(x, 0.1, 0.3)), hiss = db(level(y, 0.47, 0.63) / level(x, 0.47, 0.63));
    T.check("... and stays as loud beside the voice", Math.abs(voice - hiss) < 1.5, `voice ${voice.toFixed(1)}, hiss ${hiss.toFixed(1)} dB`);
    let bursts = 0, was = -1, at = 0; for (let i = Math.round(0.68 * rate); i < 1.05 * rate; i++) if (Math.abs(y[i]) > 0.03) { if (was < 0 || i - was > 0.002 * rate) { bursts++; at = i; } was = i; }
    T.check("... the one click is one click, at its own time", bursts === 1 && Math.abs(at - click) < 0.001 * rate, `${bursts}, ${((1000 * (at - click)) / rate).toFixed(2)} ms off`);
    T.check("... silence stays silent", rms(y, Math.round(0.95 * rate), Math.round(1.05 * rate)) < 1e-7);
    const jump = (z) => { let m = 0; for (let i = 1; i < z.length; i++) if (Math.abs(i - click) > 300) m = Math.max(m, Math.abs(z[i] - z[i - 1])); return m; };
    T.check("... no jump at an edge", jump(y) < 2 * jump(x), `${jump(y).toFixed(3)}, in the recording ${jump(x).toFixed(3)}`);
  }
}

console.log("\nbrighter at 16 kHz: what would lie over 8 kHz does not come back from above");
{
  const rate = 16000, v = vowel(rate, 1, 125, { breath: 0 }), x = v.x.slice();
  for (const p of v.pulses) for (let i = Math.ceil(p); i < Math.min(x.length, p + 100); i++) x[i] += 0.3 * Math.exp((-Math.PI * 300 * (i - p)) / rate) * Math.sin((TWO_PI * 7300 * (i - p)) / rate);
  const y = reshape(x, rate, pitchMarks(x, rate, v.pts), 0, 26);
  // 7.3 kHz x 1.26 = 9.2 kHz would fold to 6.8
  const over = (x, lo, hi) => { const e = envelope(x, rate, 0.1, 0.9, 200, 7900), mean = (a, b) => { const q = e.slice(a / 10, b / 10); return q.reduce((s, d) => s + 10 ** (d / 10), 0) / q.length; }; return 10 * Math.log10(mean(lo, hi) / mean(300, 4000)); };
  const was = over(x, 7000, 7600), back = over(y, 6400, 7300);
  T.check("nothing stands where it would fold to", was > -10 && back < was - 25, `the formant ${was.toFixed(1)} dB against the rest, there ${back.toFixed(1)}`);
}

console.log("\nwhat the pitch line leaves out or gets wrong");
{
  const rate = 48000, tune = (t) => 150 * 2 ** (0.25 * Math.sin(TWO_PI * 0.7 * t)), v = vowel(rate, 2.2, tune), pulses = (marks) => marks.reduce((s, L) => s + L.length, 0);
  const off = (y, from, to) => { let most = 0; for (let t = from; t < to - 0.09; t += 0.05) most = Math.max(most, Math.abs(semitones(pitchOf(y, rate, tune(t + 0.05) * 2 ** 0.5, t, t + 0.1), pitchOf(v.x, rate, tune(t + 0.05), t, t + 0.1)) - 6)); return most; };
  const holed = pitchMarks(v.x, rate, v.pts.filter((p) => p.t < 0.6 || p.t > 1.6)), y = reshape(v.x, rate, holed, 6, 0);
  T.check("a second without a pitch line inside a voice: one stretch all the same, a mark a pulse", holed.length === 1 && Math.abs(pulses(holed) - v.pulses.length) <= 4, `${holed.length} stretches, ${pulses(holed)} marks, ${v.pulses.length} pulses`);
  T.check("... and 6 semitones up there too", off(y, 0.5, 1.7) < 0.4, `${off(y, 0.5, 1.7).toFixed(2)} st off at most`);
  // a voice that starts and ends softly, the line only where it is loud
  const soft = v.x.map((s, i) => { const t = i / rate, d = Math.min(t, 2.2 - t); return d < 0.3 ? s * 10 ** ((-28 * (0.3 - d)) / 0.3 / 20) : s; }), word = new Float32Array(3 * rate); word.set(soft, Math.round(0.4 * rate));
  const M = pitchMarks(word, rate, v.pts.filter((p) => p.t > 0.25 && p.t < 1.95).map((p) => ({ ...p, t: p.t + 0.4 }))), first = (M[0][0] / rate - 0.4) * 1000, end = (2.6 - M.at(-1).at(-1) / rate) * 1000;
  T.check("a soft beginning and end that the line does not have: the marks run on to within 40 ms", M.length === 1 && first < 40 && end < 40, `${first.toFixed(0)} and ${end.toFixed(0)} ms short`);
  // the octave, wrong for a moment and wrong for most of a stretch: at once, or sliding there within 50 ms, so that it all stays one stretch and its middle is an octave off
  const odd = (t) => 118 * 2 ** (0.15 * Math.sin(TWO_PI * 1.7 * t)), o = vowel(rate, 2.2, odd); // a melody, or two periods would be as good as one; and no even partial on the first formant, or half a period would be nearly as good
  for (const [name, m, a, b, slide] of [["low for .6 of a word", 0.5, 0.4, 1.8, 0], ["high for .6 of a word", 2, 0.4, 1.8, 0], ["low for .6 of a word and slides there", 0.5, 0.4, 1.8, 0.05], ["high for .6 of a word and slides there", 2, 0.4, 1.8, 0.05], ["low for 60 ms", 0.5, 1, 1.06, 0], ["high for 60 ms", 2, 1, 1.06, 0]]) {
    const share = (t) => (t <= a - slide || t >= b + slide ? 0 : t >= a && t <= b ? 1 : t < a ? (t - a + slide) / slide : (b + slide - t) / slide), L = pitchMarks(o.x, rate, o.pts.map((p) => ({ ...p, hz: p.hz * m ** share(p.t) })));
    T.check(`a line that is an octave ${name}: a mark a pulse`, Math.abs(pulses(L) - o.pulses.length) <= 6, `${pulses(L)} marks, ${o.pulses.length} pulses`);
  }
}
{
  // every second pulse at two thirds: a rough voice. The line reads it at the upper pitch, and there the marks stay
  const rate = 48000, v = vowel(rate, 1, 150), weak = vowel(rate, 1, 75), x = v.x.map((s, i) => s + 0.25 * weak.x[i]), marks = pitchMarks(x, rate, v.pts);
  T.check("a doubled voice stays at the pitch of the line", marks.length === 1 && Math.abs(marks[0].length - v.pulses.length) <= 4, `${marks[0].length} marks, ${v.pulses.length} pulses`);
}

console.log("\nwhat is no voice stays without marks");
{
  const rate = 48000, v = vowel(rate, 0.6, 140), n = 3 * rate, rnd = noise(5), at = Math.round(1.2 * rate), x = new Float32Array(n), pts = v.pts.map((p) => ({ ...p, t: p.t + 1.2 }));
  for (let i = 0; i < n; i++) x[i] = 0.002 * rnd() + 0.003 * Math.sin((TWO_PI * 120 * i) / rate) + 0.002 * Math.sin((TWO_PI * 240 * i) / rate); for (let i = 0; i < v.x.length; i++) x[at + i] += v.x[i];
  const knock = Math.round(2.4 * rate); for (let i = 0; i < 0.05 * rate; i++) x[knock + i] += 0.1 * Math.exp((-Math.PI * 60 * i) / rate) * Math.sin((TWO_PI * 260 * i) / rate); // something that rings
  const marks = pitchMarks(x, rate, pts), outside = marks.filter((L) => L.at(-1) < at - 0.02 * rate || L[0] > at + v.x.length + 0.02 * rate);
  T.check("a hum that is always there, and a knock that rings", marks.length > 0 && outside.length === 0, `${marks.length} stretches, ${outside.length} of them no voice`);
  const word = vowel(rate, 0.6, 130), y = new Float32Array(2 * rate), end = Math.round(1.1 * rate), last = rms(word.x) * 0.3; y.set(word.x, Math.round(0.5 * rate));
  for (let i = 0; i < 0.09 * rate; i++) { const d = i % (0.03 * rate); y[end + i] += last * 10 ** ((-0.7 * d) / 48 / 20) * Math.sin((TWO_PI * 250 * d) / rate); } // .7 dB a ms, struck again every 30 ms
  const L = pitchMarks(y, rate, word.pts.map((p) => ({ ...p, t: p.t + 0.5 })));
  T.check("the mouth that rings on after a word, at nearly twice its pitch, struck by a few last weak pulses", L.length === 1 && L[0].at(-1) < end + 0.02 * rate, L.map((l) => `${(l[0] / rate).toFixed(2)} to ${(l.at(-1) / rate).toFixed(2)} s, ${l.length} marks`).join("; "));
  T.check("a recording whose line has no voice at all stays without, whatever it holds", pitchMarks(v.x, rate, []).length === 0);
}

console.log("\nwhat else is in a pause that the pitch line leaves out");
for (const rate of [16000, 44100, 48000]) {
  // two words with 1.4 s between them; put(t, sound, dB) lays something into the pause, dB against the words; marked() = ms of marks there
  const word = vowel(rate, 0.6, (t) => 140 * 2 ** (0.2 * Math.sin(TWO_PI * 1.3 * t))), again = Math.round(2 * rate), pts = [...word.pts, ...word.pts.map((p) => ({ ...p, t: p.t + 2 }))], loud = rms(word.x), n = Math.round(2.6 * rate);
  const marked = (add) => {
    const x = new Float32Array(n), rnd = noise(21); for (let i = 0; i < n; i++) x[i] = 1e-4 * rnd(); x.set(word.x, 0); x.set(word.x, again); add(x);
    return Math.round(pitchMarks(x, rate, pts).reduce((s, L) => s + Math.max(0, Math.min(L.at(-1), again - 0.02 * rate) - Math.max(L[0], 0.62 * rate)), 0) / rate * 1000);
  };
  const put = (from, sound, dB) => (x) => { const g = (loud * 10 ** (dB / 20)) / rms(sound), at = Math.round(from * rate); for (let i = 0; i < sound.length; i++) x[at + i] += g * sound[i]; };
  const rumble = ring(ring(Float64Array.from({ length: n }, noise(4)), rate, 130, 12), rate, 130, 12);
  const horn = Float64Array.from({ length: rate }, (_, i) => [1, 2, 3, 4].reduce((s, m) => s + Math.sin((TWO_PI * 270 * m * i) / rate + m) / m, 0) * Math.min(1, i / (0.02 * rate), (rate - i) / (0.02 * rate)));
  for (const [name, add] of [["a rumble that is always there", put(0, rumble, -38)], ["a horn, nearly twice as high as the voice, 6 dB softer", put(0.8, horn, -6)]]) { const ms = marked(add); T.check(`${rate} Hz: ${name}: no marks`, ms < 20, `${ms} ms`); }
  for (const [name, hz, dB] of [["at the usual pitch, 20 dB softer", 150, -20], ["7 semitones higher, 6 dB softer", 215, -6]]) { const ms = marked(put(1, vowel(rate, 0.4, hz).x, dB)); T.check(`${rate} Hz: a word of .4 s that the line has missed, ${name}: marks`, ms > 340, `${ms} ms`); }
}

console.log("\na pulse that is used twice");
for (const [name, share, hiss] of [["", 0.3, 0], [", on the edge of an eighth of the period", 0.375, 0], [", in a microphone that hisses over 16 kHz", 0.3, 0.004]]) {
  // the last pulse but two is followed by a sharp sound, the others are not: it must be heard once
  const rate = 48000, v = vowel(rate, 0.6, 90, { breath: 0.0002 }), x = v.x.slice(), rnd = noise(9), at = Math.round(v.pulses.at(-3) + share * (rate / 90)), marks = pitchMarks(x, rate, v.pts);
  const s = Float64Array.from({ length: 200 }, (_, i) => rnd() * Math.exp(-(((i - 100) / 20) ** 2))); ring(s, rate, 7000, 1500); const most = Math.max(...s.map(Math.abs)); for (let i = 0; i < 200; i++) x[at - 100 + i] += (0.1 * s[i]) / most;
  const h = Float64Array.from(x, () => rnd()); ring(h, rate, 19500, 800); const g = hiss / rms(h); for (let i = 0; i < x.length; i++) x[i] += g * h[i];
  const top = (z) => { const h = Float64Array.from(z); for (let k = 0; k < 4; k++) { for (let i = h.length - 1; i > 0; i--) h[i] -= h[i - 1]; ring(h, rate, 7000, 1500); } return h; }; // only what is about as high as the sharp sound
  for (const st of [3, 5, 6, 12]) {
    const h = top(reshape(x, rate, marks, st, 0)), w = 48, places = []; let loudest = 0; for (let i = w; i + w < h.length; i += w / 2) loudest = Math.max(loudest, rms(h, i, i + w));
    for (let i = w; i + w < h.length; i += w / 2) if (rms(h, i, i + w) > loudest / 8 && (!places.length || i - places.at(-1) > 0.002 * rate)) places.push(i);
    T.check(`${st} st up: a sharp sound between two pulses is not heard once more after the next one${name}`, places.length > 0 && places.length <= 2 && places.every((p) => Math.abs(p - at) < 0.0075 * rate), places.map((p) => `${((1000 * (p - at)) / rate).toFixed(1)} ms`).join(", "));
  }
}

console.log("\nan octave up every pulse is used twice, and yet no two are the same");
{
  // pulses of uneven strength; how much two neighbours in the new voice differ, first and second of a pair against second and next first
  const rate = 48000, v = vowel(rate, 1, 100, { breath: 0 }), x = new Float32Array(v.x.length), rnd = noise(11), one = vowel(rate, 0.02, 60, { breath: 0 }).x;
  for (const p of v.pulses) { const g = 1 + 0.5 * rnd(), at = Math.round(p); for (let i = 0; i < one.length && at + i < x.length; i++) x[at + i] += g * one[i]; }
  const marks = pitchMarks(x, rate, v.pts), y = reshape(x, rate, marks, 12, 0), at = newMarks(marks, 12)[0], most = at.map((m) => { let e = 0; for (let i = Math.round(m - 100); i < m + 100; i++) e = Math.max(e, Math.abs(y[i] ?? 0)); return e; });
  let a = 0, b = 0; for (let k = 5; k + 5 < most.length; k++) if (k % 2) a += Math.abs(most[k + 1] - most[k]); else b += Math.abs(most[k + 1] - most[k]);
  T.check("the differences are as large within a pair as between two pairs, about", Math.min(a, b) > 0.5 * Math.max(a, b), `${(Math.min(a, b) / Math.max(a, b)).toFixed(2)}`);
}

console.log("\nwhere the pulses are set down");
{
  const rate = 48000, v = vowel(rate, 0.6, 120), marks = pitchMarks(v.x, rate, v.pts), up = newMarks(marks, 12), down = newMarks(marks, -5), n = marks[0].length;
  T.check("not moved: the marks themselves; an octave up: twice as many, every second one a mark", newMarks(marks, 0)[0].every((m, k) => m === marks[0][k]) && up[0].length === 2 * n - 1 && marks[0].every((m, k) => Math.abs(up[0][2 * k] - m) < 1e-6));
  T.check("5 semitones down: fewer, from the first mark on, evenly", down[0][0] === marks[0][0] && down[0].length === Math.floor((n - 1) * 2 ** (-5 / 12) + 1e-9) + 1 && down[0].every((m, k) => k === 0 || Math.abs((m - down[0][k - 1]) / (400 * 2 ** (5 / 12)) - 1) < 0.05));
}

console.log("\nodd input");
{
  const rate = 48000, rnd = noise(3), hiss = Float32Array.from({ length: rate / 2 }, () => 0.05 * rnd()), v = vowel(rate, 0.5, 150), no = pitchMarks(hiss, rate, []);
  const y = reshape(hiss, rate, no, 5, 12);
  T.check("no pitch: no marks, and the envelope still moves", no.length === 0 && finite(y) && Math.abs(db(rms(y) / rms(hiss))) < 0.05);
  const loud = hiss.map((s) => 20 * s); // peaks at full scale
  T.check("no pitch, only a new pitch asked for: the recording, sample for sample, however loud", [hiss, loud].every((x) => reshape(x, rate, no, 5, 0).every((s, i) => s === x[i])));
  const silent = new Float32Array(rate / 4);
  T.check("silence is silence, with a pitch line too", [[0, 0], [5, 12], [-5, -12]].every(([st, pct]) => reshape(silent, rate, pitchMarks(silent, rate, v.pts), st, pct).every((s) => s === 0)));
  const one = pitchMarks(v.x, rate, [{ t: 0.25, hz: 150 }]), z = reshape(v.x, rate, one, 3, 8);
  T.check("one point of pitch: the periods around it that are alike", one.length === 1 && one[0].length > 5 && finite(z));
  const bad = [];
  for (const n of [0, 1, 7, 60, 400, 1500, 5000]) for (const r of [16000, 44100, 48000]) for (const [st, pct] of [[0, 0], [12, 26], [-12, -21], [0, 9], [4, 0]]) {
    const x = v.x.slice(10000, 10000 + n), y = reshape(x, r, pitchMarks(x, r, [{ t: 0.001, hz: 150 }, { t: 0.0135, hz: 150 }, { t: 0.026, hz: 152 }]), st, pct);
    if (y.length !== n || !finite(y)) bad.push([n, r, st, pct]);
  }
  T.check("0 to 5000 samples, points beyond the end: as long as before, no NaN", bad.length === 0, JSON.stringify(bad));
  const wild = pitchMarks(hiss, rate, Array.from({ length: 38 }, (_, k) => ({ t: 0.01 + k * 0.0125, hz: k % 3 ? 90 : 610 })));
  T.check("a pitch line where there is no voice: no NaN, marks in order", finite(reshape(hiss, rate, wild, -7, 20)) && wild.every((L) => L.every((m, k) => k === 0 || m > L[k - 1])));
}
T.done();
