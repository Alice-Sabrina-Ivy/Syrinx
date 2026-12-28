// came.mjs: the rule at its edges, the ruler on made sounds. Run: node scripts/training/take-reading/came-test.mjs
import { cameAlong, clearnessOf } from "./came.mjs";
let failed = 0; const check = (name, ok, more = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${more}`); if (!ok) failed++; };
const T = (values, db = -30, kind = 15) => values.map((value) => ({ value, db, kind })), U = T([0, 0.01, -0.01, 0.02, -0.02]);
check("a clear step up, a clear step down", cameAlong(U, T([0.09, 0.1, 0.11, 0.1, 0.1])) === 1 && cameAlong(U, T([-0.09, -0.1, -0.11, -0.1, -0.1])) === -1);
check("nothing changed, or less than 5 %", cameAlong(U, U) === 0 && cameAlong(T([0, 0, 0, 0, 0]), T([0.049, 0.049, 0.049, 0.049, 0.049])) === 0);
check("exactly 5 %", cameAlong(T([0, 0, 0, 0, 0]), T([0.05, 0.05, 0.05, 0.05, 0.05])) === 1);
check("21 pairs of 25 are enough, 20 are not", cameAlong(T([0, 0, 0, 0, 0.2]), T([0.1, 0.1, 0.1, 0.1, 0.3])) === 1 && cameAlong(T([0, 0, 0, 0, 0.2]), T([0.1, 0.1, 0.1, 0.1, 0.1])) === 0);
check("6 dB louder: nothing", cameAlong(U, T([0.1, 0.1, 0.1, 0.1, 0.1], -24)) === 0 && cameAlong(U, T([0.1, 0.1, 0.1, 0.1, 0.1], -24.1)) === 1);
check("another kind of voice: nothing", cameAlong(U, T([0.1, 0.1, 0.1, 0.1, 0.1], -30, 11.9), 3) === 0 && cameAlong(U, T([0.1, 0.1, 0.1, 0.1, 0.1], -30, 12), 3) === 1);
check("four takes are not enough", cameAlong(U.slice(1), T([0.1, 0.1, 0.1, 0.1])) === 0);
let s = 5; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, noise = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
/** 120 Hz, 30 partials, 3 dB an octave; noise so far under it, all of it above hz (first difference) or white */
const voice = (under, high) => { const n = 24000, x = new Float32Array(n), w = new Float64Array(n); let p = 0; for (let i = 0; i < n; i++) { for (let k = 1; k <= 30; k++) x[i] += Math.sin((2 * Math.PI * 120 * k * i) / 16000 + k * k) / k ** 0.5; const v = noise(); w[i] = high ? v - p : v; p = v; } const e = (q) => Math.sqrt(q.reduce((a, b) => a + b * b, 0) / n), g = (e(x) / e(w)) * 10 ** (-under / 20); return x.map((v, i) => 0.05 * (v + g * w[i])); };
const [a20, b20] = clearnessOf(voice(20)), [a10, b10] = clearnessOf(voice(10)), [ah, bh] = clearnessOf(voice(10, true));
check("noise 20 and 10 dB under a voice reads so", Math.abs(a20 - 20) < 1.5 && Math.abs(a10 - 10) < 1.5, [a20, a10].map((v) => v.toFixed(1)).join(", "));
check("above 1.5 kHz it reads lower, and lowest when the noise is high", b10 < b20 && bh < b10, [b20, b10, bh, ah].map((v) => v.toFixed(1)).join(", "));
check("louder is no other kind of voice", Math.abs(clearnessOf(voice(15).map((v) => 3 * v))[0] - 15) < 1.5);
console.log(failed ? `${failed} FAILED` : "all passed"); process.exit(failed ? 1 : 0);
