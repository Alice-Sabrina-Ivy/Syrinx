// maker-top-test.js — a recording whose own top is empty, made ready for the voice maker (src/voice-preview/engine/maker-top.js), on
// made-up sounds: the same numbers as the measuring's own Python code gives, and what has to be true of any recording.
//
//   node tests/voice-preview/maker-top-test.js
//
// fixtures/maker-top.json holds what top.py gave. That code is not in this repository. --write=<folder> writes the sounds it was made from.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createFFT } from "../../src/resonance-lab/fft.js";
import { endOf, withTop, WHOLE } from "../../src/voice-preview/engine/maker-top.js";
import { whiteNoise } from "../../src/voice-preview/engine/maker-inputs.js";
import { makeChecker, REPO } from "./vp-test-lib.js";

const T = makeChecker(), SR = 24000, TWO_PI = 2 * Math.PI;
/** A buzz of 150 Hz whose partials end at `top`, in a still room. It comes and goes softly: cut off, a sound as short as this would be all edges, and an edge has no upper end. */
const buzz = (top, n = 9601) => { const hiss = whiteNoise(n, 9), x = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let h = 1; h * 150 < top; h++) s += Math.cos((TWO_PI * h * 150 * i) / SR + h * h) / h; x[i] = 0.08 * s * Math.sin((Math.PI / 2) * Math.min(1, i / 1500, (n - 1 - i) / 1500)) ** 2 + 0.00003 * hiss[i]; } return x; };
const sounds = { "ends-7300": buzz(7300), "ends-3400": buzz(3400), "ends-10300": buzz(10300), "ends-11000": buzz(11000, 5000), whole: buzz(12000) };
/** Power between two frequencies, dB. */
function band(x, lo, hi) {
  const n = 1024, fft = createFFT(n); let s = 0, c = 0;
  for (let a = 1024; a + n < x.length - 1024; a += n / 2) { const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = x[a + i] * (0.5 - 0.5 * Math.cos((TWO_PI * i) / n)); fft.forward(re, im); for (let k = Math.ceil((lo * n) / SR); k < (hi * n) / SR; k++) { s += re[k] ** 2 + im[k] ** 2; c++; } }
  return 10 * Math.log10(s / c + 1e-20);
}

const folder = process.argv.find((a) => a.startsWith("--write="))?.slice(8);
if (folder) { for (const [name, x] of Object.entries(sounds)) writeFileSync(path.join(folder, `${name}.f32`), Buffer.from(x.buffer)); writeFileSync(path.join(folder, "sounds.json"), JSON.stringify(Object.keys(sounds))); process.exit(0); }

console.log("the same numbers as the measuring's own code");
{
  const { every, cases } = JSON.parse(readFileSync(path.join(REPO, "tests/voice-preview/fixtures/maker-top.json"), "utf8"));
  for (const c of cases) {
    const x = sounds[c.name], end = endOf(x), y = withTop(x, end);
    if (c.sound === null) { T.check(`${c.name}: nothing is missing, the very same array`, end === WHOLE && c.end === WHOLE && y === x, `${end} Hz`); continue; }
    const b = Buffer.from(c.sound, "base64"), off = Array.from({ length: b.length / 4 }, (_, i) => Math.abs(b.readFloatLE(4 * i) - y[every * i])).reduce((m, d) => Math.max(m, d), 0);
    T.check(`${c.name}: the same end, every sample within 2e-7`, end === c.end && off < 2e-7 && y.length === x.length, `${end} Hz, ${off.toExponential(1)}`);
  }
  T.check("(five sounds)", cases.length === 5);
}

console.log("\nwhat has to be true of any recording");
for (const top of [5000, 7300, 9000]) {
  const x = buzz(top), end = endOf(x), y = withTop(x, end), filled = band(y, end + 200, 11800) - band(x, end - 1700, end - 300), under = y.map((v, i) => v - x[i]);
  T.check(`partials up to ${top} Hz: the end is found within 150 Hz, over it the sound goes on, within 8 dB of just under it`, Math.abs(end - top) < 150 && Math.abs(filled) < 8, `${end.toFixed(0)} Hz, ${filled.toFixed(1)} dB (was ${(band(x, end + 200, 11800) - band(x, end - 1700, end - 300)).toFixed(0)})`);
  T.check("... and 300 Hz under it, where the network's voice ends, it is what was recorded", band(under, 100, end - 300) < band(x, 100, end - 300) - 45, `${(band(under, 100, end - 300) - band(x, 100, end - 300)).toFixed(0)} dB`);
}
{
  const x = buzz(7300), soft = x.map((v) => 0.01 * v), a = withTop(x, endOf(x)), b = withTop(x, endOf(x));
  T.check("40 dB softer ends at the same place", endOf(soft) === endOf(x));
  const hiss = whiteNoise(x.length, 5), s = x.map((v, i) => v + (i > 4000 && i < 4960 ? 0.01 * hiss[i] : 0)); // a tenth of the time
  T.check("an s now and then is enough: it is the loud moments that count, so a voice with nothing over 7300 Hz but in its s is whole", endOf(s) === WHOLE && withTop(s, endOf(s)) === s, `${endOf(s)} Hz, without the s ${endOf(x).toFixed(0)}`);
  T.check("the chance is the same every time, and x stays as it was", a.every((v, i) => v === b[i]) && x.every((v, i) => v === sounds["ends-7300"][i]));
  for (const [name, v] of Object.entries({ "no sample": new Float32Array(0), "7 samples": x.slice(500, 507), "digital silence": new Float32Array(3000), "one click": Float32Array.from({ length: 3000 }, (_, i) => (i === 1500 ? 0.5 : 0)), hiss: whiteNoise(6000, 3).map((s) => 0.01 * s) })) {
    const end = endOf(v), y = withTop(v, end), forced = withTop(v, 6000); T.check(`${name}: an end between 4000 and 12000 Hz, whole numbers`, end >= 4000 && end <= WHOLE && y.length === v.length && y.every(Number.isFinite) && forced.length === v.length && forced.every(Number.isFinite), `${end} Hz`);
  }
}
T.done();
