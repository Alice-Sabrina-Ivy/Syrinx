// The kernel (src/net-kernel/) against a plain float version in net-test-lib.js, on networks of random weights in several shapes, the resonance
// network's among them. The real weights, which are not in the repository, against the float network: scripts/resonance-line/parity.mjs --ref.
import { createNet, readNet } from "../../src/net-kernel/net-kernel.js";
import { createSincResampler } from "../../src/resonance-lab/sinc-resampler.js";
import { kernel, makeChecker, random, randomNet, refNet, wav16 } from "./net-test-lib.js";

const T = makeChecker(), module = await kernel();

{ // two networks in one worker: neither notices the other
  const [A, B] = [randomNet({ bins: 112, channels: 2, stem: [32, 48, 64], d: 320, dil: [1, 2, 4], outputs: 3 }, 6), randomNet({ bins: 64, channels: 2, stem: [8, 16, 8], d: 48, dil: [1, 3], outputs: 5 }, 7)], make = (n) => createNet(module, readNet(n.file)), a = make(A), b = make(B), alone = make(A), solo = make(B), r = random(3), kept = [];
  let same = true;
  for (let k = 0; k < 60; k++) {
    const c = Float32Array.from({ length: 224 }, () => r() - 0.5), d = c.map((v) => -v), e = c.slice(0, 128), g = d.slice(0, 128), p = [...b.step(e, g)], q = [...a.step(c, d)]; kept.push([c, d, q]);
    if (alone.step(c, d).some((v, i) => v !== q[i]) || solo.step(e, g).some((v, i) => v !== p[i])) same = false;
  }
  T.check("two instances of different networks step in turn: bit for bit what each gives alone", same);
  a.reset(); T.check("reset() forgets the past", kept.every(([c, d, q]) => a.step(c, d).every((v, i) => v === q[i])));
}

console.log("\nother shapes, random weights");
for (const [shape, seed] of [
  [{ bins: 112, channels: 2, stem: [32, 48, 64], d: 320, dil: [1, 2, 4, 8, 1, 2], outputs: 3 }, 1], // the resonance network's
  [{ bins: 64, channels: 2, stem: [8, 16, 8], d: 48, dil: [1, 3], outputs: 5 }, 2],
  [{ bins: 40, channels: 1, stem: [8, 8, 8], d: 16, dil: [1], outputs: 1 }, 3],
  [{ bins: 88, channels: 3, stem: [16, 24, 40], d: 80, dil: [1, 2, 4, 8, 16, 1], outputs: 61 }, 4],
]) {
  const { net: w, file: f } = randomNet(shape, seed), n = createNet(module, readNet(f)), slow = refNet(w), r = random(seed + 50), col = shape.bins * shape.channels;
  let worst = 0, size = 0;
  for (let k = 0; k < 40; k++) {
    const a = Float32Array.from({ length: col }, () => 3 * (r() - 0.5)), b = Float32Array.from({ length: col }, () => 3 * (r() - 0.5)), p = n.step(a, b), q = slow(a, b);
    for (let i = 0; i < shape.outputs; i++) { worst = Math.max(worst, Math.abs(p[i] - q[i])); size = Math.max(size, Math.abs(q[i])); }
  }
  T.check(`${JSON.stringify(shape)}: 40 steps like the float version`, worst < 0.004 * size && size > 0.05, `largest difference ${worst.toExponential(1)}, outputs up to ${size.toFixed(2)}`);
}

console.log("\nresampler");
{
  const src = wav16("ls_man_low.wav");
  for (const rate of [48000, 44100, 96000, 8000, 11025]) for (const chunk of [Math.floor(rate / 40), 997, 8192]) { // 8192: the most it says it takes; under 16 kHz more comes out than went in
    const x = Float32Array.from({ length: Math.floor((src.length * rate) / 16000) }, (_, i) => { const p = (i * 16000) / rate, j = Math.floor(p); return src[j] + (p - j) * ((src[j + 1] ?? 0) - src[j]); });
    const slow = createSincResampler(rate, 16000), inst = createNet(module, readNet(randomNet({ bins: 8, channels: 1, stem: [8, 8, 8], d: 16, dil: [1], outputs: 1 }).file)), fast = inst.resampler(rate);
    let worst = 0, lengths = true, n = 0;
    for (let i = 0; i + chunk <= x.length; i += chunk) { const a = slow(x.slice(i, i + chunk)), b = fast(x.subarray(i, i + chunk)); lengths &&= a.length === b.length; n += a.length; for (let j = 0; j < a.length; j++) worst = Math.max(worst, Math.abs(a[j] - b[j])); }
    const again = createSincResampler(rate, 16000)(x.slice(0, chunk)); inst.reset(); const b = fast(x.subarray(0, chunk));
    T.check(`${rate} Hz, chunks of ${chunk}: sinc-resampler.js to 1e-6, and again after reset()`, lengths && worst < 1e-6 && b.length === again.length && again.every((v, j) => Math.abs(v - b[j]) < 1e-6), `${n} samples, ${worst.toExponential(1)}`);
  }
}
T.done();
