// lib.mjs — the learned resonance line outside the page, from the app's own modules: a recording (48 kHz) -> the network's answers (once per recording), and
// those with the messages the page would send -> which moments enter and what is shown, as net-worker.js does it (parity.mjs compares the two bit by bit).
import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createNet, readNet } from "../../src/net-kernel/net-kernel.js";
import { createFeatures } from "../../src/resonance-net/features.js";
import { createOwnVoice, OWN_VOICE } from "../../src/resonance-net/ownVoice.js";
import { AS_OF_NOW } from "../../src/resonance-net/asOfNow.js";
import { readoutOf, scaleOf, STEP_S } from "../../src/resonance-net/readout.js";
import { createStanding, RETURN } from "../../src/resonance-net/standing.js";
import { RESONANCE_NET } from "../../src/resonance-net/model.js";
import { createOwnVoice as createWhose } from "../../src/audio/ownVoice.js";
import { readingsVoice } from "../../src/audio/pitchPost.js";
import { args, hopLine, streams } from "../voice-rules/lib.mjs";

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
export * from "../voice-rules/lib.mjs";
export { OWN_VOICE, RETURN, STEP_S };
export const REPO = fileURLToPath(new URL("../..", import.meta.url)), SR = 48000, CHUNK = 1200, CHUNK_S = CHUNK / SR;
export const net = readNet(readFileSync(args.net ?? path.join(REPO, "public", RESONANCE_NET.dir, RESONANCE_NET.name)));
export const scale = scaleOf(net.head), constants = readoutOf(net.head);
/** one u in percent of formant change as the study counts it (100 ln); ln -> u */
export const U_PERCENT = 100 * (scale.womenMedian - scale.menMedian), toU = (v) => (v - scale.menMedian) / (scale.womenMedian - scale.menMedian);
const kernel = createNet(await WebAssembly.compile(readFileSync(path.join(REPO, "src/net-kernel/net.wasm"))), net);
export const sound = (file) => new Float32Array(new Uint8Array(readFileSync(file)).buffer);

/** 16 -> 48 kHz: the filter of scipy.signal.resample_poly(x, 3, 1), as the study's gate.mjs */
const TAPS = (() => { const i0 = (x) => { let s = 1, t = 1; for (let k = 1; k < 40; k++) { t *= (x / (2 * k)) ** 2; s += t; } return s; }, h = Float64Array.from({ length: 61 }, (_, n) => { const m = n - 30, a = (Math.PI * m) / 3; return (m ? Math.sin(a) / a : 1) * i0(5 * Math.sqrt(1 - (m / 30) ** 2)); }), s = h.reduce((p, q) => p + q, 0); return h.map((v) => (3 * v) / s); })();
export function up3(x) { const y = new Float32Array(3 * x.length); for (let i = 0; i < y.length; i++) { let s = 0; for (let j = Math.max(0, Math.ceil((i - 30) / 3)); 3 * j <= i + 30 && j < x.length; j++) s += x[j] * TAPS[i - 3 * j + 30]; y[i] = s; } return y; }

let down = null;
/** each(the chunk it came with, column, column, power): every step's input, as net-worker.js cuts it */
export function columns(x, each) {
  down ??= kernel.resampler(SR, SR / 4); kernel.reset();
  const frames = [[new Float32Array(net.head.shape.bins * net.head.shape.channels), 0]], feats = createFeatures((f, pw) => frames.push([f.slice(), pw]), net.head.input);
  for (let c = 0; (c + 1) * CHUNK <= x.length; c++) {
    feats(down(x.slice(c * CHUNK, (c + 1) * CHUNK)));
    while (frames.length >= 2) { const [a] = frames.shift(), [b, pw] = frames.shift(); each(c, a, b, pw); }
  }
}
/** -> Float32Array of WIDE per step: the chunk it came with, value, ln information, ln lasting variance, level (dB). (Answers from before December 24, 2026 have 9 a step.) */
export const WIDE = 5;
export function answers(x) {
  const out = []; columns(x, (c, a, b, pw) => { const y = kernel.step(a, b); out.push(c, y[0], y[1], y[2], 10 * Math.log10(pw + 1e-12)); });
  return Float32Array.from(out);
}
/** the streams of voice-rules/sets.py with their posts and, from raws.mjs, the answers */
export const withAnswers = (dir, sets, need = true) => streams(dir, sets).map((r) => {
  const f = path.join(args.raws, `${r.id}.f32`); if (!existsSync(f)) { if (need) throw new Error(`no answers for ${r.id}: run raws.mjs`); return r; }
  return { ...r, raw: sound(f) };
});

const THRESHOLD = 0.55; // the voice detector's (FIRERED_GATE)
/** Hints as the page sends them, one a chunk: { voice, heard, voiced, own, contextTime }. The voice detector's decision with the present detector's time, its probability, the pitch line's pitch, which goes on while the line waits at a fall to half, and whether it takes it for the user's (audio/ownVoice.js createOwnVoiceFeed: a value 77.5 ms back, as loud as its chunk; null: no loudness known). */
export const hintsOf = (posts) => { const whose = posts.level ? createWhose() : null; return hopLine(posts).map((hz, k) => ({ own: whose && whose.push((k + 1) * CHUNK_S - 0.0775, posts.level[Math.max(0, k - 3)], hz > 0 && posts.vad[k] !== 0), voice: posts.vad[k] < 0 ? null : posts.vad[k] === 1, heard: posts.p?.[k] >= THRESHOLD, voiced: readingsVoice({ voiced: hz > 0, pitch: hz }), contextTime: (k + 1) * CHUNK_S - 0.05 })); };

/** Step for step: [{ t, at (the step at which it was decided), counts, heard, missed (s of heard voice since one that counted), u (null: nothing shown yet), sure, error (ln), quiet, gone, unheard, soft, voiced (standing.js quietS, goneS, heardS, softS, voicedS) }] as they stand then.
 *  each(k, t, { t, u, error (ln, stated), ...standing.js at(t) }, heard): after every step, as the worker posts it. */
export function replay(raw, hints, { own = {}, gate = null, rule = {}, back = RETURN, each = null } = {}) {
  const voice = createOwnVoice({ ...OWN_VOICE, ...own }), stand = createStanding({ ...constants, ...rule }, { ...RETURN, ...back }), out = [], T = raw.length / WIDE; let sent = 0, there = false;
  for (let k = 0; k < T; k++) {
    const c = raw[WIDE * k], ahead = k + 1 < T && raw[WIDE * (k + 1)] === c ? 1 : 0, t = (c + 1) * CHUNK_S - ahead * STEP_S;
    for (; sent < c; sent++) { const h = hints[sent]; if (h) voice.hint({ voiced: h.own !== false && (h.voice ?? h.voiced), heard: !!h.heard || h.voiced, contextTime: h.contextTime }); }
    for (const { what: i, counts: yes, heard } of voice.decide(t, raw[WIDE * k + 4], STEP_S, k)) {
      const counts = yes && (gate === null || gate(i)), ci = raw[WIDE * i], at = (ci + 1) * CHUNK_S - (raw[WIDE * (i + 1)] === ci ? STEP_S : 0);
      stand.step(at, [raw[WIDE * i + 1], raw[WIDE * i + 2], raw[WIDE * i + 3]], counts, heard); there = heard; const s = stand.at();
      out[i] = { t: (ci + 1) * CHUNK_S, at: k, counts, heard, missed: s.missedS, u: s.value === null ? null : toU(s.value), sure: s.sure, error: stand.reading.error, quiet: s.quietS, gone: s.goneS, unheard: s.heardS, soft: s.softS, voiced: s.voicedS };
    }
    if (each) { const { value, rough, ...s } = stand.at(t), u = (v) => (v === null ? null : toU(v)); each(k, t, { t, u: u(value), error: stand.reading.error, ...s, ...(rough && { rough: { ...rough, value: undefined, u: u(rough.value) }, stated: stand.loose.error, limit: stand.loose.limit }) }, there); }
  }
  return out;
}

// ---- what the page makes of it
export const SEXES = [["women", "F"], ["men", "M"]];
/** whisper rule: did the pitch line have a pitch within the last W s? (as the page can know it: the value's moment, never later than the step's) */
export const pitched = (raw, line, W) => { const at = line.flatMap((hz, k) => (hz > 0 ? [(k + 1) * CHUNK_S - 0.0775] : [])); let i = 0, last = -Infinity; const ok = new Uint8Array(raw.length / WIDE); for (let k = 0; k < ok.length; k++) { const t = (raw[WIDE * k] + 1) * CHUNK_S; while (i < at.length && at[i] <= t) last = at[i++]; ok[k] = t - last <= W ? 1 : 0; } return (k) => ok[k] === 1; };
/** Per step { ..., now: as of now (X s: when a value is old), fresh: the same without X } */
export function shown(raw, posts, { W = Infinity, X = Infinity, own = {}, back = RETURN } = {}) {
  const R = replay(raw, hintsOf(posts), { own, back, gate: W === Infinity ? null : pitched(raw, hopLine(posts), W) }); let quiet = Infinity;
  for (const s of R) { quiet = s.counts ? 0 : quiet + STEP_S; s.fresh = s.sure && quiet <= AS_OF_NOW.quietS + 1e-9; s.now = s.fresh && s.missed < X; }
  return R;
}
