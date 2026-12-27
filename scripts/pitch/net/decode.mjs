// decode.mjs — decode.py in JavaScript, one step at a time as the page would run it: network scores -> the posted pitch.
// The comments are in decode.py; the two are kept the same line by line and compared by decode_test.py.
//
//   const d = createDecoder(settings);
//   d.step(S, M, L) -> [post, post] once per 25 ms, [] for the first three steps
//     S  Float32Array 5 x 182: for each head 180 raw pitch scores, one raw voice score, roughness (unused)
//     M  Float32Array 513 or null: power spectrum of the last 80 ms at 8 kHz; the last three are kept here
//     L  [[Hz, tolerance], ...] or null: the hum lines known now; only with settings.veto
//   post: { tPost, tSound (s), pitch (Hz, 0 = null), confidence, early (Hz, 0 = none; only in the first post of a step, for the sound 37.5 ms after its tSound) }
//
//   node decode.mjs <in.bin> <out.bin>      for the test: steps, then S and M of every step -> posts, five numbers each; prints the CPU time
const BINS = 180, N = BINS + 1, PER_OCTAVE = 36, LOWEST = 30, STEP = .025, GRID = .0125, FIRST = 3, CEILING = 700, FS8 = 8000, NFFT = 1024, WIN = 640, TOP = 487, HOME = 57, HIGHER = [31, 41], FORGET = 80;
export const DEFAULTS = Object.freeze({ jump: 12, limit: 6, voice: 1, offset: 0, pull: .5, veto: false, up: 0 });

const COS = Float64Array.from({ length: 4096 }, (_, i) => Math.cos(2 * Math.PI * i / 4096));
const TAPER = Float64Array.from({ length: NFFT / 2 + 1 }, (_, i) => { const hz = i * FS8 / NFFT, t = hz <= 3000 ? 1 : hz >= 3800 ? 0 : .5 + .5 * Math.cos(Math.PI * (hz - 3000) / 800); return i > 0 && i < NFFT / 2 ? 2 * t : t; });
const OWN = Float64Array.from({ length: 4 * WIN }, (_, i) => { const u = i / 4 / WIN; return Math.max(.08, (1 - u) * (2 / 3 + Math.cos(2 * Math.PI * u) / 3) + Math.sin(2 * Math.PI * u) / (2 * Math.PI)); });

function spread(f, out, jump, limit, voice) {
  let top = f[0], a, b, c, d, e; for (let i = 1; i < BINS; i++) top = f[i] > top ? f[i] : top;
  out[0] = Math.max(f[0], f[1], f[2]); out[1] = Math.max(out[0], f[3]); out[BINS - 1] = Math.max(f[BINS - 1], f[BINS - 2], f[BINS - 3]); out[BINS - 2] = Math.max(out[BINS - 1], f[BINS - 4]);
  for (let i = 2; i < BINS - 2; i++) { a = f[i - 2]; b = f[i - 1]; c = f[i]; d = f[i + 1]; e = f[i + 2]; a = a > b ? a : b; c = c > d ? c : d; a = a > c ? a : c; out[i] = a > e ? a : e; }
  const s = jump / PER_OCTAVE, floor = Math.max(top - limit, f[BINS] - voice); a = out[0];
  for (let i = 1; i < BINS; i++) { a -= s; a = a > out[i] ? a : out[i]; out[i] = a; }
  out[BINS - 1] = Math.max(a, floor);
  for (let i = BINS - 2; i >= 0; i--) { a -= s; a = a > out[i] ? a : out[i]; out[i] = a > floor ? a : floor; }
  out[BINS] = Math.max(f[BINS], top - voice);
}

function emission(S, o, offset, P, W, E) {
  let m = S[o], z = 0; for (let i = 1; i < BINS; i++) if (S[o + i] > m) m = S[o + i];
  for (let i = 0; i < BINS; i++) { P[i] = Math.exp(S[o + i] - m); z += P[i]; }
  for (let i = 0; i < BINS; i++) P[i] /= z;
  const v = 1 / (1 + Math.exp(-(S[o + BINS] + offset)));
  for (let i = 0; i < BINS; i++) { let a = 0; for (let j = Math.max(0, i - 2); j < Math.min(BINS, i + 3); j++) a += P[j]; W[i] = a; E[i] = Math.log(v * a + 1e-4); }
  E[BINS] = Math.log(1 - v + 1e-4);
  return v;
}

function hertz(P, i) {
  let a = 0, b = 0; for (let j = Math.max(0, i - 3); j < Math.min(BINS, i + 4); j++) { a += P[j]; b += P[j] * j; }
  return LOWEST * 2 ** ((a > 1e-12 ? b / a : i) / PER_OCTAVE);
}

function correlation(m, q, m0) {
  let a = 0; for (let b = 1; b < TOP; b++) a += m[b] * TAPER[b] * COS[(q * b) & 4095];
  return (a + m[0] * TAPER[0]) / m0 / OWN[q];
}

function refine(m, f) {
  let m0 = m[0] * TAPER[0]; for (let b = 1; b < TOP; b++) m0 += m[b] * TAPER[b];
  if (m0 <= 1e-20) return 0;
  const lag = 4 * FS8 / f, a = Math.ceil(lag * .96), b = Math.floor(lag * 1.04);
  if (b >= 4 * WIN - 1) return 0;
  let k = a, r = -9; for (let q = a; q <= b; q += 2) { const c = correlation(m, q, m0); if (c > r) { r = c; k = q; } }
  if (r <= .55) return 0;
  let y0 = correlation(m, k - 1, m0), y2 = correlation(m, k + 1, m0);
  if (y0 > r && y0 >= y2) { k--; y2 = r; r = y0; y0 = correlation(m, k - 1, m0); } else if (y2 > r) { k++; y0 = r; r = y2; y2 = correlation(m, k + 1, m0); }
  if (r <= .6 || k <= a || k >= b || y0 > r || y2 > r) return 0;
  const d = y0 - 2 * r + y2, k2 = k + (d < 0 ? .5 * (y0 - y2) / d : 0);
  return Math.min(1, (r - .6) / .25) * Math.log(lag / k2);
}

const onLine = (f, L) => L.some(([hz, w]) => hz > 0 && (Math.abs(f - hz) <= w || Math.abs(f - 2 * hz) <= 2 * w));

export function createDecoder(settings = {}) {
  const { jump, limit, voice, offset, pull, veto, up } = { ...DEFAULTS, ...settings }, arrays = (n, l) => Array.from({ length: n }, () => new Float64Array(l));
  const P = arrays(5, BINS), W = arrays(5, BINS), E = arrays(5, N), R = arrays(5, N), V = new Float64Array(5), F = new Float64Array(N), G = new Float64Array(N), H = new Float64Array(N), C = new Float64Array(N);
  let k = -1, last = -1, M1 = null, M2 = null, home = -1, away = 0;         // the spectra of the last step and of the one before; the pitch state posted last and how many moments in a row had none since
  return {
    step(S, M = null, L = null) {
      k++; const out = [], m1 = M1, m2 = M2; M2 = M1; M1 = M ? Float32Array.from(M) : null;
      if (k < FIRST) return out;
      const T = STEP * (k + 1); let early = 0;
      for (let h = 0; h < 5; h++) V[h] = emission(S, h * 182, offset, P[h], W[h], E[h]);
      if (up > 0 && home >= HOME) for (let h = 0; h < 5; h++) for (let i = home + HIGHER[0]; i <= Math.min(BINS - 1, home + HIGHER[1]); i++) E[h][i] -= up;
      R[4].fill(0);
      for (let h = 3; h >= 0; h--) { for (let i = 0; i < N; i++) G[i] = R[h + 1][i] + E[h + 1][i]; spread(G, R[h], jump, limit, voice); }
      for (let h = 0; h < 4; h++) {
        spread(h < 2 ? F : G, H, jump, limit, voice);
        let top = -1e30; for (let i = 0; i < N; i++) { H[i] += E[h][i]; if (H[i] > top) top = H[i]; }
        for (let i = 0; i < N; i++) G[i] = H[i] - top;
        if (h < 2) F.set(G);
        if (h === 2) continue;
        const drawn = pull > 0 && last >= 0; let best = -1e30, s = 0;
        if (drawn) { C.fill(-1e30); C[last] = 0; spread(C, H, jump, limit, voice); }
        for (let i = 0; i < N; i++) { const a = G[i] + R[h][i] + (drawn ? pull * H[i] : 0); if (a > best) { best = a; s = i; } }
        if (h === 3) { const f = s < BINS && V[3] * W[3][s] >= .8 ? hertz(P[3], s) : 0; early = f <= CEILING ? f : 0; continue; }
        last = s; if (s < BINS) { home = s; away = 0; } else if (++away > FORGET) home = -1;
        let f = 0, c = Math.min(.499, .5 * V[h]);
        if (s < BINS) {
          f = hertz(P[h], s);
          if (m2) f *= Math.exp(h === 0 ? refine(m2, f) : .5 * (refine(m2, f) + refine(m1, f)));
          if (f > CEILING || (veto && L && onLine(f, L))) f = 0; else c = .5 + .5 * V[h] * Math.min(1, W[h][s]);
        }
        out.push({ tPost: T, tSound: T - .090 + GRID * h, pitch: f, confidence: c, early: 0 });
      }
      out[0].early = early; return out;
    },
  };
}

if (process.argv[1]?.replaceAll("\\", "/").endsWith("/decode.mjs")) {
  const { readFileSync, writeFileSync } = await import("node:fs"), b = readFileSync(process.argv[2]), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), n = x[0], [jump, limit, voice, offset, pull, up] = x.subarray(1, 7), d = createDecoder({ jump, limit, voice, offset, pull, up }), o = [], t = process.cpuUsage();
  for (let k = 0, p = 7; k < n; k++, p += 910 + 513) for (const q of d.step(x.subarray(p, p + 910), x.subarray(p + 910, p + 1423))) o.push(q.tPost, q.tSound, q.pitch, q.confidence, q.early);
  const c = process.cpuUsage(t); writeFileSync(process.argv[3], Buffer.from(Float32Array.from(o).buffer)); console.log(((c.user + c.system) / 1000 / (n * STEP)).toFixed(2));
}
