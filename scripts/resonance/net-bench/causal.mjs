// causal.mjs -- does the exported network, in the app's kernel and behind the app's own features, look ahead? And does it stand up to odd input?
//   node scripts/resonance/net-bench/causal.mjs --set=<bench dir>/<set> --net=<file.bin> --app=<repo with src/net-kernel and src/resonance-net> [--rows=0,10,20]
// 1. the same sound up to T, then something else (another voice, noise, silence, a click): every answer that only heard sound before T must stay the same bit by bit
// 2. sound handed over in chunks of any size gives the same answers   3. reset() forgets everything   4. how long an old sound is remembered   5. 44.1 kHz and 48 kHz against 16 kHz   6. broken samples (NaN, endless, far over full scale)
import { readFileSync, openSync, readSync } from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s))), imp = (p) => import(pathToFileURL(path.join(arg.app, p)).href);
const { createNet, readNet } = await imp("src/net-kernel/net-kernel.js"), { createFeatures } = await imp("src/resonance-net/features.js");
const mod = await WebAssembly.compile(readFileSync(path.join(arg.app, "src/net-kernel/net.wasm"))), W = readNet(readFileSync(arg.net)), R = JSON.parse(readFileSync(`${arg.set}.json`, "utf8")), fd = openSync(`${arg.set}.i16`, "r"), I = (arg.rows ?? "0,10,20").split(",").map(Number);
const sound = (i) => { const r = R[i], b = Buffer.alloc(2 * r.n); readSync(fd, b, 0, b.length, 2 * r.start); return Float32Array.from(new Int16Array(b.buffer, b.byteOffset, r.n), (v) => v / 32768).subarray(0, 16000 * 12); };
function live(rate) { const net = createNet(mod, W), rs = net.resampler(rate); let held = new Float32Array(224), out = []; const push = createFeatures((c) => { if (held) { out.push(Float64Array.from(net.step(held, c))); held = null; } else held = Float32Array.from(c); }); return { feed: (x) => push(rs(x)), out: () => out, net }; }
const run = (x, rate = 16000, size = () => rate / 40) => { const l = live(rate), n = []; for (let a = 0, k = 0; a < x.length; k++) { const m = Math.min(x.length - a, Math.max(1, Math.round(size(k)))); l.feed(x.subarray(a, a + m)); a += m; n.push([a, l.out().length]); } return Object.assign(l.out(), { heard: n }); };
const up = (x, rate) => { const n = Math.floor((x.length * rate) / 16000), y = new Float32Array(n), H = 32, c = 0.95; for (let i = 0; i < n; i++) { const t = (i * 16000) / rate; let s = 0; for (let j = Math.max(0, Math.ceil(t - H)); j <= Math.min(x.length - 1, t + H); j++) { const u = t - j; s += x[j] * (Math.abs(u) < 1e-9 ? c : Math.sin(Math.PI * c * u) / (Math.PI * u)) * (0.5 + 0.5 * Math.cos((Math.PI * u) / H)); } y[i] = s; } return y; };
let rng = 1; const rnd = () => ((rng = (rng * 48271) % 2147483647) / 2147483647), X = I.map(sound), say = (n, v) => console.log(n.padEnd(66), v); let bad = 0;
{ // 1
  let first = Infinity, seen = 0, wrong = 0, late = 0;
  for (const [i, x] of X.entries()) for (const rate of [16000, 48000]) {
    const s = rate === 16000 ? x : up(x, rate), a = run(s, rate);
    for (const T of [2.013, 3.7, 5.2571]) for (const kind of ["voice", "noise", "silence", "click"]) {
      const c = Math.round(T * rate), y = s.slice(), o = X[(i + 1) % X.length]; for (let k = c; k < y.length; k++) y[k] = kind === "voice" ? (o[Math.floor(k / (rate / 16000))] ?? 0) * 3 : kind === "noise" ? rnd() - 0.5 : kind === "silence" ? 0 : k < c + 5 ? 1 : s[k];
      const b = run(y, rate), d = a.findIndex((v, k) => v.some((q, j) => q !== b[k][j])); const due = a.heard.filter(([at]) => at <= c).at(-1)?.[1] ?? 0; // answers that were out before the sound changed
      seen++; if (d >= 0 && d < due) wrong++; if (d >= 0) { first = Math.min(first, (d + 1) * 0.02 - T); late = Math.max(late, (d + 1) * 0.02 - T); }
    }
  }
  bad += wrong; say("changes of the future seen in answers already given", `${wrong} of ${seen}`); say("first answer that differs, s after the change (earliest, latest)", `${first.toFixed(3)}, ${late.toFixed(3)}`);
}
{ // 2, 3
  const x = up(X[0], 48000), a = run(x, 48000); let w = 0; for (const f of [() => 128, () => 480, () => 1200, () => 1920, () => 1 + rnd() * 5000]) { const b = run(x, 48000, f); a.forEach((v, k) => b[k] && v.forEach((q, j) => { w = Math.max(w, Math.abs(q - b[k][j])); })); } bad += w > 0; say("largest difference between chunk sizes 128 .. 5000", w);
  const l = live(16000); l.feed(X[1]); l.net.reset(); let held = new Float32Array(224); const o = [], p = createFeatures((c) => { if (held) { o.push(Float64Array.from(l.net.step(held, c))); held = null; } else held = Float32Array.from(c); }); p(X[0]); const c = run(X[0]); w = 0; c.forEach((v, k) => v.forEach((q, j) => { w = Math.max(w, Math.abs(q - o[k][j])); })); bad += w > 0; say("after reset() against a new network, largest difference", w);
}
{ // 4
  const x = X[0], y = x.slice(); for (let k = 0; k < 32000; k++) y[k] = (rnd() - 0.5) * 0.02; const a = run(x), b = run(y), last = a.findLastIndex((v, k) => Math.abs(v[0] - b[k][0]) > 1e-4 || Math.abs(v[1] - b[k][1]) > 0.02); say("another beginning is felt for, s after it", ((last + 1) * 0.02 - 2).toFixed(2));
}
{ // 5: value where it is sure
  for (const rate of [44100, 48000, 96000, 32000]) { const e = []; for (const x of X) { const a = run(x), b = run(up(x, rate), rate); let best = null; for (const s of [0, 1]) { const d = []; for (let k = 100; k < a.length - 3; k++) if (a[k][1] > 3 && b[k + s]) d.push(100 * Math.abs(a[k][0] - b[k + s][0])); d.sort((p, q) => p - q); if (d.length && (!best || d[d.length >> 1] < best[d.length >> 1])) best = d; } if (best) e.push(...best); } e.sort((p, q) => p - q); say(`${rate} Hz against 16 kHz, % (median, 95 of 100, n)`, `${e[e.length >> 1]?.toFixed(3)}, ${e[Math.floor(0.95 * e.length)]?.toFixed(3)}, ${e.length}`); }
}
{ // 6
  for (const [n, v] of [["one NaN", NaN], ["one endless sample", Infinity], ["one sample at 1e6", 1e6], ["one sample at 30", 30]]) { const y = X[0].slice(); y[48000] = v; const a = run(X[0]), b = run(y), ok = (k) => b[k].every(Number.isFinite), back = a.findLastIndex((q, k) => !ok(k) || Math.abs(q[0] - b[k][0]) > 0.01); say(`${n} at 3 s: last answer that is broken or over 1 % off`, back < 0 ? "none" : back === a.length - 1 ? "never recovers" : `${((back + 1) * 0.02 - 3).toFixed(2)} s later`); }
}
console.log(bad ? "FAIL" : "PASS"); process.exit(bad ? 1 : 0);
