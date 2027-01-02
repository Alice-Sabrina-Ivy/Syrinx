// maker-inputs-test.js — what the voice maker is given about a recording (src/voice-preview/engine/maker-inputs.js), on made-up
// voices: the same numbers as the measuring's own Python code gives, the ordered pitch, formants and breath, odd recordings.
//
//   node tests/voice-preview/maker-inputs-test.js
//
// fixtures/maker-inputs.json holds what the measuring's inputs.py gave for the made-up voice below, calculated in 64 bit with
// the same noise, a part of it as 16-bit whole numbers. That code is not in this repository. --write=<folder> writes the voice,
// its marks, the noise and the answer that the fixture was made from.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createFFT } from "../../src/resonance-lab/fft.js";
import { COND, FALL, FALL_TAUGHT, MAKER_RATE as SR, MAPS, makerInputs, readRecording, soundAsMade, soundFrom, whiteNoise } from "../../src/voice-preview/engine/maker-inputs.js";
import { makeChecker, REPO } from "./vp-test-lib.js";

const T = makeChecker(), TWO_PI = 2 * Math.PI, HOP = 256, BINS = 256;
const finite = (v) => v.every(Number.isFinite);
const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
const db = (v) => 20 * Math.log10(v + 1e-12), middle = (v) => Array.from(v).sort((a, b) => a - b)[v.length >> 1];

/** Voices one after the other in a recording: [{ from, to (s), hz (a number or a function of s) }] -> { x, marks }, a mark where every pulse is. */
function made(seconds, voices, { breath = 0.004, room = 0.0004, seed = 7, formants = [[600, 90], [1500, 110], [2600, 160], [4200, 300]] } = {}) {
  const n = Math.round(seconds * SR), x = new Float64Array(n), hiss = whiteNoise(n, seed), marks = voices.map(({ from, to, hz }) => {
    const L = [], f = typeof hz === "function" ? hz : () => hz;
    for (let t = from; t < to && t * SR <= n - 1; t += 1 / f(t)) L.push(t * SR);
    return L;
  });
  for (const m of marks.flat()) for (let i = Math.max(0, Math.ceil(m - 7)); i < Math.min(n, m + 7); i++) x[i] += 0.5 + 0.5 * Math.cos((Math.PI * (i - m)) / 7); // .3 ms to either side
  for (let i = 0; i < n; i++) x[i] += breath * hiss[i];
  for (const [hz, width] of formants) { const r = Math.exp((-Math.PI * width) / SR), c = 2 * r * Math.cos((TWO_PI * hz) / SR), g = 1 - c + r * r; let a = 0, b = 0; for (let i = 0; i < n; i++) { const y = g * x[i] + c * a - r * r * b; b = a; a = y; x[i] = y; } }
  const g = 0.1 / Math.max(1e-9, rms(x));
  return { x: Float32Array.from(x, (v, i) => g * v + room * hiss[n - 1 - i]), marks };
}
/** The marks moved as reshape() in grains.js moves its grains. */
const movedBy = (marks, st) => marks.map((L) => {
  const out = [], last = L.length - 1;
  for (let q = 0; q <= last + 1e-9; q += 2 ** (-st / 12)) { const k = Math.max(0, Math.min(last - 1, Math.floor(q))); out.push(last ? L[k] + (q - k) * (L[k + 1] - L[k]) : L[0]); }
  return out;
});
const give = (v, st = 0, pct = 0, more = {}) => makerInputs(v.x, v.marks, movedBy(v.marks, st), { st, pct, ...more });
const nothing = (i) => new Float32Array(MAPS * BINS * i.frames);

console.log("the same numbers as the measuring's own code");
{
  // a voice from the first sample on that glides up, two pulses alone, a creaky one, one that falls until the last sample
  const v = made(0.72, [{ from: 0, to: 0.2, hz: (t) => 110 * 2 ** (3 * t) }, { from: 0.26, to: 0.271, hz: 95 }, { from: 0.33, to: 0.45, hz: 47 }, { from: 0.5, to: 0.72, hz: (t) => 330 - 500 * (t - 0.5) }]);
  const F = Math.ceil(v.x.length / HOP) + 1, answer = Float32Array.from({ length: MAPS * BINS * F }, (_, i) => 0.3 * Math.sin(1.7 * i + 0.001 * i * (i % 7))), noise = whiteNoise((F + 1) * HOP, 1);
  const folder = process.argv.find((a) => a.startsWith("--write="))?.slice(8), file = path.join(REPO, "tests/voice-preview/fixtures/maker-inputs.json");
  if (folder) {
    for (const [name, a] of Object.entries({ x: v.x, noise, answer })) writeFileSync(path.join(folder, `${name}.f32`), Buffer.from(a.buffer));
    writeFileSync(path.join(folder, "voice.json"), JSON.stringify({ frames: F, marks: v.marks, moved: Object.fromEntries([0, 6, -3, 4].map((st) => [st, movedBy(v.marks, st)])) }));
    process.exit(0);
  }
  const { steps, every, scale } = JSON.parse(readFileSync(file, "utf8")), numbers = (s) => { const b = Buffer.from(s, "base64"); return Int16Array.from({ length: b.length / 2 }, (_, i) => b.readInt16LE(2 * i)); };
  /** The largest distance between the fixture's numbers and value(k), in the value's own unit. */
  const off = (s, by, value) => numbers(s).reduce((m, want, k) => Math.max(m, Math.abs(want / by - value(k))), 0);
  for (const s of steps) {
    const i = give(v, s.st, s.pct, { noise, ...(s.tell ? { tell: true, fall: s.fall } : {}) }), y = soundFrom(answer, i, v.x.length), name = `${s.st} st ${s.pct} %${s.tell ? ", told the step, the breath the trainings order" : ""}`, Fc = Math.ceil(F / every.frame), Kb = Math.ceil(BINS / every.bin);
    const cond = (from, to, unit) => { const w = numbers(s.cond); let m = 0; for (let r = from; r < to; r++) for (let f = 0; f < Fc; f++) m = Math.max(m, unit * Math.abs(w[r * Fc + f] / scale.cond - i.cond[r * F + every.frame * f])); return m; };
    const mel = cond(0, 80, 40 / Math.LN10), breath = cond(80, 88, 10), level = cond(90, 91, 15), rest = Math.max(cond(88, 90, 1), cond(91, COND, 1));
    T.check(`${name}: outline, breath and level within .02 dB, the other numbers within .001`, i.frames === F && Math.max(mel, breath, level) < 0.02 && rest < 0.001, `${mel.toFixed(4)}, ${breath.toFixed(4)}, ${level.toFixed(4)} dB, ${rest.toFixed(5)}`);
    const place = (k, planes) => { const f = k % Fc, r = (k - f) / Fc; return (Math.floor(r / Kb) * planes * BINS + (r % Kb) * every.bin) * F + every.frame * f; };
    const maps = off(s.maps, scale.maps, (k) => i.maps[place(k, 1)]), size = off(s.a, scale.a, (k) => 20 * Math.log10(i.a[place(k, 1)])), sound = off(s.sound, scale.sound, (k) => y[every.sample * k]);
    T.check("... the maps within .002 of values up to 6, the outline's size within .02 dB, the sound within .0002", maps < 0.002 && size < 0.02 && sound < 0.0002 && Math.abs(i.gain / s.gain - 1) < 1e-9, `${maps.toFixed(5)}, ${size.toFixed(4)} dB, ${sound.toFixed(6)} (rms ${rms(y).toFixed(3)})`);
  }
}

console.log("\nbefore the network has said anything it is a plain vocoder: pitch, formants and loudness as ordered");
const vowel = made(1, [{ from: 0.05, to: 0.95, hz: 130 }]), glide = made(1, [{ from: 0.05, to: 0.95, hz: (t) => 100 * 2 ** (0.8 * t) }]); // gliding, no partial stands on a formant all the time
{
  /** Power over .1 to .9 s, smoothed over 250 Hz, 10 Hz apart, dB; and the pitch: the lag at which the sound repeats best. */
  const envelope = (x) => {
    const n = 2048, fft = createFFT(n), P = new Float64Array(n / 2 + 1);
    for (let c = 2400; c + n < 21600; c += n / 4) { const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = x[c + i] * (0.5 - 0.5 * Math.cos((TWO_PI * i) / n)); fft.forward(re, im); for (let k = 0; k <= n / 2; k++) P[k] += re[k] ** 2 + im[k] ** 2; }
    return Array.from({ length: 600 }, (_, j) => { const lo = Math.max(0, Math.round(((10 * j - 125) * n) / SR)), hi = Math.round(((10 * j + 125) * n) / SR); let s = 0; for (let k = lo; k <= hi; k++) s += P[k]; return 10 * Math.log10(s / (hi - lo + 1) + 1e-20); });
  };
  const peak = (e, from, to) => { let b = from / 10; for (let j = from / 10; j < to / 10; j++) if (e[j] > e[b]) b = j; return 10 * b; };
  const pitch = (x, about) => { let best = -1, at = 0; const like = (l) => { let s = 0, p = 0, q = 0; for (let i = 6000; i < 12000; i++) { s += x[i] * x[i + l]; p += x[i] ** 2; q += x[i + l] ** 2; } return s / Math.sqrt(p * q); }; for (let l = Math.floor(SR / about / 1.4); l < (1.4 * SR) / about; l++) { const r = like(l); if (r > best) { best = r; at = l; } } const [a, b, c] = [like(at - 1), best, like(at + 1)]; return SR / (at + (0.5 * (a - c)) / (a - 2 * b + c)); };
  for (const [st, pct] of [[0, 0], [6, 10], [-3, -16], [10, 13]]) {
    const i = give(vowel, st, pct), y = soundFrom(nothing(i), i, vowel.x.length), hz = 130 * 2 ** (st / 12), j = give(glide, st, pct), form = peak(envelope(soundFrom(nothing(j), j, glide.x.length)), 1100, 2100) / peak(envelope(glide.x), 1100, 2100) / (1 + pct / 100), louder = db(rms(y, 2400, 21600) / rms(vowel.x, 2400, 21600));
    T.check(`${st} st ${pct} %: the pitch within .1 semitones, the second formant within 5 %, as loud within 2 dB`, Math.abs(12 * Math.log2(pitch(y, hz) / hz)) < 0.1 && Math.abs(form - 1) < 0.05 && Math.abs(louder) < 2 && finite(y), `${pitch(y, hz).toFixed(1)} Hz of ${hz.toFixed(1)}, x${form.toFixed(3)}, ${louder.toFixed(1)} dB`);
  }
}

console.log("\nwhat is told");
{
  const row = (i, r) => i.cond.subarray(r * i.frames, (r + 1) * i.frames), inside = (v) => v.subarray(20, 70), same = give(vowel), up = give(vowel, 12, 0), down = give(vowel, -12, 0);
  T.check("the new pitch, in octaves over 150 Hz, and where the voice is", Math.abs(middle(inside(row(up, 88))) - Math.log2(260 / 150)) < 0.001 && Math.abs(middle(inside(row(down, 88))) - Math.log2(65 / 150)) < 0.001 && row(same, 89)[1] === 0 && row(same, 89)[40] === 1);
  const breathy = made(1, [{ from: 0.05, to: 0.95, hz: 130 }], { breath: 0.08 }), was = give(breathy), higher = give(breathy, 12, 0), fall = Array.from({ length: 8 }, (_, b) => 10 * (middle(inside(row(higher, 80 + b))) - middle(inside(row(was, 80 + b))))), low = Array.from({ length: 8 }, (_, b) => middle(inside(row(down, 80 + b))) - middle(inside(row(same, 80 + b))));
  T.check("an octave up: less breath, by what higher voices have less and 3 dB more under 1 kHz", [-8.3, -9.5, -4.4, -3, -2.1, -1.5, -0.5, -0.3].every((d, b) => Math.abs(fall[b] - d) < 0.05), fall.map((d) => d.toFixed(1)).join(" "));
  const taught = give(breathy, 12, 0, { fall: FALL_TAUGHT }), less = [0, 1, 2].map((b) => 10 * (middle(inside(row(taught, 80 + b))) - middle(inside(row(higher, 80 + b)))));
  T.check("... a network of its own order gets that one", less.every((d, b) => Math.abs(d - (FALL_TAUGHT[b] - FALL[b])) < 0.05) && FALL_TAUGHT[0] - FALL[0] > 2.9, less.map((d) => d.toFixed(1)).join(" "));
  T.check("an octave down: the breath as it was", low.every((d) => Math.abs(d) < 1e-6));
  const told = give(vowel, 4, 7, { tell: true }), quiet = give(vowel, 4, 7);
  T.check("the step is said only when asked to", Math.abs(row(told, 97)[30] - 4 / 12) < 1e-6 && Math.abs(row(told, 98)[30] - Math.log(1.07) / 0.2) < 1e-6 && row(quiet, 97).every((d) => d === 0) && row(quiet, 98).every((d) => d === 0) && told.maps.every((d, k) => d === quiet.maps[k]));
  // with the formants down the outline is stretched downwards and would end at 12 kHz x factor
  for (const pct of [-5, -16, -25]) {
    const d = give(vowel, 0, pct), size = (hz) => { const v = d.a.subarray(Math.round((hz * 512) / SR) * d.frames, (Math.round((hz * 512) / SR) + 1) * d.frames); return db(middle(inside(v))); }, f = 1 + pct / 100, from = size(11100 * f), over = [11300 * f, 11600 * f, 12000 * f, 0.5 * (12000 + 12000 * f), 11900].map((hz) => size(hz) - from);
    T.check(`formants ${pct} %: over ${(11200 * f).toFixed(0)} Hz the outline goes on level, no cliff for the network to whistle on`, over.every((o) => Math.abs(o) < 1.5), `${over.map((o) => o.toFixed(1)).join(" ")} dB`);
  }
  const known = readRecording(vowel.x, vowel.marks), alike = [[6, 10], [-3, -16], [6, 10]].every(([st, pct]) => { const a = give(vowel, st, pct), b = give(vowel, st, pct, { known }); return a.gain === b.gain && ["cond", "maps", "pa", "qa", "a"].every((k) => a[k].every((d, q) => d === b[k][q])); });
  T.check("what is known about the recording kept, for three orders: the same to the last bit", alike);
  const loud = { x: vowel.x.map((s) => 0.05 * s), marks: vowel.marks }, soft = give(loud, 6, 10), full = give(vowel, 6, 10), z = soundFrom(nothing(soft), soft, 24000), w = soundFrom(nothing(full), full, 24000);
  T.check("26 dB softer: the same numbers, and the sound 26 dB softer", soft.cond.every((d, k) => Math.abs(d - full.cond[k]) < 1e-3) && z.every((d, k) => Math.abs(d - 0.05 * w[k]) < 1e-5));
}

console.log("\nthe noise");
{
  const a = whiteNoise(100001, 1), b = whiteNoise(100001, 1), c = whiteNoise(100001, 2), mean = (v, f) => v.reduce((s, d) => s + f(d), 0) / v.length;
  T.check("the same for the same seed, another for another", a.every((d, k) => d === b[k]) && a.some((d, k) => d !== c[k]) && finite(a));
  T.check("white, of power 1, a bell curve", Math.abs(mean(a, (d) => d)) < 0.015 && Math.abs(mean(a, (d) => d * d) - 1) < 0.02 && Math.abs(mean(a, (d) => d ** 4) - 3) < 0.15 && [1, 2, 3, 50].every((l) => Math.abs(a.subarray(l).reduce((s, d, k) => s + d * a[k], 0) / a.length) < 0.015));
  const i = give(vowel, 6, 10, { seed: 3 }), j = give(vowel, 6, 10, { seed: 3 }), k = give(vowel, 6, 10, { seed: 4 }), G = BINS * i.frames;
  T.check("two calls give the same; another seed changes only the breath's two maps", i.maps.every((d, q) => d === j.maps[q]) && i.cond.every((d, q) => d === k.cond[q]) && i.maps.every((d, q) => (q >= 2 * G && q < 4 * G) || Math.abs(d - k.maps[q]) < 1e-5) && i.maps.some((d, q) => d !== k.maps[q]));
  const l = give(vowel, 6, 10, { noise: whiteNoise((i.frames + 1) * HOP, 3) }); T.check("the noise of a seed is that noise handed in, as strong", i.maps.every((d, q) => d === l.maps[q]) && i.qa.every((d, q) => d === l.qa[q]));
  let said = ""; try { give(vowel, 0, 0, { noise: new Float32Array(100) }); } catch (e) { said = e.message; }
  T.check("too little noise handed in is refused", /noise/.test(said), said);
}

console.log("\nodd recordings");
{
  const still = new Float32Array(SR), some = vowel.marks[0], cases = {
    "no voice": { x: whiteNoise(SR, 5).map((d) => 0.02 * d), marks: [] }, "one mark": { x: vowel.x, marks: [[some[40]]] }, "two marks": { x: vowel.x, marks: [some.slice(40, 42)] }, "one mark, then a voice": { x: vowel.x, marks: [[some[3]], some.slice(20, 90)] },
    "a voice from the first sample to the last": made(0.8, [{ from: 0, to: 0.8, hz: 140 }]), "70 Hz": made(1, [{ from: 0.1, to: 0.9, hz: 70 }]), "33 Hz": made(1, [{ from: 0.1, to: 0.9, hz: 33 }]), "400 Hz": made(1, [{ from: 0.1, to: 0.9, hz: 400 }]),
    "digital silence": { x: still, marks: [] }, "digital silence with marks": { x: still, marks: [some] }, "10 s": made(10, [{ from: 0.2, to: 5, hz: (t) => 150 + 30 * Math.sin(3 * t) }, { from: 5.2, to: 9.8, hz: 210 }]),
    ".04 s": { x: vowel.x.slice(4000, 4960), marks: [some.filter((m) => m > 4050 && m < 4900).map((m) => m - 4000)] }, "7 samples": { x: vowel.x.slice(4000, 4007), marks: [] }, "no sample at all": { x: new Float32Array(0), marks: [] },
  };
  for (const [name, v] of Object.entries(cases)) {
    const bad = [];
    for (const [st, pct] of [[0, 0], [6, 10], [-3, -16]]) {
      const i = give(v, st, pct), y = soundFrom(nothing(i), i, v.x.length), F = Math.max(4, Math.ceil(v.x.length / HOP)) + 1;
      if (!(i.frames === F && i.cond.length === COND * F && i.maps.length === MAPS * BINS * F && i.pa.length === 2 * BINS * F && i.qa.length === 2 * BINS * F && i.a.length === BINS * F && y.length === v.x.length)) bad.push("size");
      if (![i.cond, i.maps, i.pa, i.qa, i.a, y].every(finite)) bad.push("not finite"); if (rms(y) > 2 * rms(v.x) + 1e-5) bad.push(`${db(rms(y)).toFixed(0)} dB out of ${db(rms(v.x)).toFixed(0)}`);
    }
    T.check(`${name}: whole numbers of the right count, nothing loud out of nothing`, bad.length === 0, bad.join(", "));
  }
  // a voice cut off at the first and the last sample: as if the recording went on there as its own mirror image. Whole frames, so no silence is filled in behind it
  const full = made(1, [{ from: 0, to: 1, hz: 140 }]), n = 90 * HOP, more = 8, x = full.x.slice(100, 100 + n), marks = [full.marks[0].map((m) => m - 100).filter((m) => m >= 0 && m < n)], w = give({ x, marks });
  const long2 = Float32Array.from({ length: n + 2 * more * HOP }, (_, i) => { const k = Math.abs(i - more * HOP); return x[k < n ? k : 2 * (n - 1) - k]; }), z = give({ x: long2, marks: marks.map((L) => L.map((m) => m + more * HOP)) });
  const off = [0, 1, 2, 88, 89, 90].map((f) => { let m = 0; for (let r = 0; r < 80; r++) m = Math.max(m, (40 / Math.LN10) * Math.abs(w.cond[r * w.frames + f] - z.cond[r * z.frames + f + more])); return m; });
  T.check("a voice cut off at both ends: the outline there is that of the mirrored recording", w.frames === 91 && Math.max(...off) < 0.001, `${Math.max(...off).toExponential(1)} dB`);
  const i = give(vowel), long = soundFrom(nothing(i), i, 30000), short = soundFrom(nothing(i), i, 5000);
  { // made while the network is still at work: its answer comes frame by frame, what is not there yet is zeros
    const F = i.frames, answer = Float32Array.from({ length: MAPS * BINS * F }, (_, k) => 0.3 * Math.sin(1.7 * k + 0.001 * k * (k % 7))), n = vowel.x.length, whole = soundFrom(answer, i, n), upTo = [1, 2, 9, 10, 10, 31, F - 1, F];
    const s = soundAsMade(i, n), bad = []; let last = 0;
    for (const u of upTo) { const out = answer.slice(); for (let r = 0; r < MAPS * BINS; r++) out.fill(0, r * F + u, (r + 1) * F); const said = s.there(u), there = s.add(out, u); if (there !== said || there < last || there < Math.min(n, (u - 2) * HOP) || !s.y.subarray(0, there).every((d, k) => d === whole[k])) bad.push([u, said, there]); last = there; }
    T.check("as far as the network has gone: what is said to be final is, to the last bit, one frame of two behind at the most; at the end it is all of it", bad.length === 0 && last === n && s.y.every((d, k) => d === whole[k]), JSON.stringify(bad));
  }
  T.check("the sound as long as asked for: cut, or silence behind it", long.length === 30000 && long.subarray(i.frames * HOP).every((d) => d === 0) && short.every((d, k) => d === long[k]));
}
T.done();
