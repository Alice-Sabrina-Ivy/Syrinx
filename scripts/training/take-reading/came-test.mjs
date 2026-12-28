// takeSums.js: "the sound came along" at its edges, everything that keeps it silent, the ruler for breath on made sounds. Run: node scripts/training/take-reading/came-test.mjs
import { CAME, cameAlong, clearnessOf } from "../../../src/resonance-net/takeSums.js";

let failed = 0; const check = (name, ok, more = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${more}`); if (!ok) failed++; };
const T = (values, levelDb = -30, clear = 15, pitch = 90) => values.map((value) => ({ value, levelDb, clear, pitch })), five = (v, ...more) => T([v, v, v, v, v], ...more), U = T([0, 0.01, -0.01, 0.02, -0.02]);
check("a clear step up, a clear step down", cameAlong(U, T([0.09, 0.1, 0.11, 0.1, 0.1])) === 1 && cameAlong(U, T([-0.09, -0.1, -0.11, -0.1, -0.1])) === -1);
check("nothing changed, or less than 5 %", cameAlong(U, U) === 0 && cameAlong(five(0), five(0.049)) === 0);
check("exactly 5 %", cameAlong(five(0), five(0.05)) === 1 && cameAlong(five(0), five(-0.05)) === -1);
check("21 pairs of 25 are enough, 20 are not", cameAlong(T([0, 0, 0, 0, 0.2]), T([0.1, 0.1, 0.1, 0.1, 0.3])) === 1 && cameAlong(T([0, 0, 0, 0, 0.2]), five(0.1)) === 0);
check("one wild take does not make a change", cameAlong(five(0), T([0, 0, 0, 0, 0.9])) === 0);
check("6 dB louder: nothing", cameAlong(U, five(0.1, -24)) === 0 && cameAlong(U, five(0.1, -24.1)) === 1);
check("breathier by more than 3.5 dB: nothing", cameAlong(U, five(0.1, -30, 11.4)) === 0 && cameAlong(U, five(0.1, -30, 11.5)) === 1);
check("clearer by more than 3.5 dB: nothing", cameAlong(U, five(0.1, -30, 18.6)) === 0 && cameAlong(U, five(0.1, -30, 18.5)) === 1);
check("breath the other way round", cameAlong(T([0, 0, 0, 0, 0], -30, 11.4), five(-0.1)) === 0 && cameAlong(T([0, 0, 0, 0, 0], -30, 11.5), five(-0.1)) === -1);
check("softer does not stop it", cameAlong(U, five(0.1, -45)) === 1);
check("more than 4 semitones higher or lower: nothing", [94.1, 85.9].every((p) => cameAlong(U, five(0.1, -30, 15, p)) === 0) && [94, 86].every((p) => cameAlong(U, five(0.1, -30, 15, p)) === 1));
check("one take read an octave too low does not count for the pitch", cameAlong(U, [...five(0.1).slice(1), { ...five(0.1)[0], pitch: 78 }]) === 1);
const both = (clear, more = 0) => cameAlong(T([0, 0, 0, 0, 0], -30, clear), five(0.1, -30, clear + more));
check("light and breathy on both sides: nothing", both(-4.6) === 0 && both(-4.5) === 1 && both(-6, 2.9) === 0 && both(-6, 3.1) === 1);
check("four takes, or one without a reading: nothing", cameAlong(U.slice(1), five(0.1).slice(1)) === 0 && cameAlong(U, [...five(0.1).slice(1), { value: NaN, levelDb: -30, clear: 15, pitch: 90 }]) === 0 && cameAlong(U, [...five(0.1).slice(1), { value: 0.1, levelDb: -30, clear: null, pitch: 90 }]) === 0 && cameAlong(U, [...five(0.1).slice(1), { value: 0.1, levelDb: -30, clear: 15, pitch: null }]) === 0 && cameAlong(U, [...five(0.1).slice(1), null]) === 0);
// dealt at random into five and five, ten different takes stand 21 to 4 or clearer in 12 of the 252 deals, to either side as often
const ten = [0.31, 0.02, 0.17, 0.4, 0.09, 0.26, 0.55, 0.13, 0.48, 0.21]; let up = 0, down = 0;
for (let m = 0; m < 1024; m++) { const a = ten.filter((_, i) => (m >> i) & 1); if (a.length !== 5) continue; const s = cameAlong(T(a), T(ten.filter((_, i) => !((m >> i) & 1))), { ...CAME, least: 0 }); up += s > 0; down += s < 0; }
check("of 252 deals of one uneven voice, 12 to each side at most", up === 12 && down === 12, `${up}, ${down}`);
let s = 5; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, noise = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
/** 120 Hz, 30 partials, 3 dB an octave; noise so far under it, white or rising with the frequency (first difference) */
const voice = (under, high) => { const n = 24000, x = new Float32Array(n), w = new Float64Array(n); let p = 0; for (let i = 0; i < n; i++) { for (let k = 1; k <= 30; k++) x[i] += Math.sin((2 * Math.PI * 120 * k * i) / 16000 + k * k) / k ** 0.5; const v = noise(); w[i] = high ? v - p : v; p = v; } const e = (q) => Math.sqrt(q.reduce((a, b) => a + b * b, 0) / n), g = (e(x) / e(w)) * 10 ** (-under / 20); return x.map((v, i) => 0.05 * (v + g * w[i])); };
const v20 = voice(20), v10 = voice(10), h10 = voice(10, true), a20 = clearnessOf(v20, "all"), a10 = clearnessOf(v10, "all"), [b20, b10, bh] = [v20, v10, h10].map((x) => clearnessOf(x));
check("noise 20 and 10 dB under a voice reads so", Math.abs(a20 - 20) < 1.5 && Math.abs(a10 - 10) < 1.5, [a20, a10].map((v) => v.toFixed(1)).join(", "));
check("above 1.5 kHz it reads lower, and lowest when the noise is high", b10 < b20 && bh < b10, [b20, b10, bh].map((v) => v.toFixed(1)).join(", "));
check("louder is not clearer", Math.abs(clearnessOf(v10.map((v) => 3 * v)) - b10) < 0.1); check("too short: null", clearnessOf(new Float32Array(1000)) === null);
check("frozen settings", Object.isFrozen(CAME) && CAME.takes === 5 && CAME.least === 0.05 && CAME.pairs === 21 && CAME.louderDb === 6 && CAME.breathDb === 3.5 && CAME.poorDb === -4.5 && CAME.semitones === 4);
console.log(failed ? `${failed} FAILED` : "all passed"); process.exit(failed ? 1 : 0);
