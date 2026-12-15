// replay.mjs — the cue (src/resonance/resonanceCue.js) with each candidate's gate over the
// streams dumped by dump.mjs. Candidates: measurements/resonance-flat-speech-prereg-2026-12-15.md.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createResonanceCue } from "../../../src/resonance/resonanceCue.js";
import { createPostClock } from "../../../src/resonance/postClock.js";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const REF = JSON.parse(readFileSync(path.join(repo, "public/resonance-lab/reference.json"), "utf8"));
export const PITCH_ONLY = {
  S0: {}, P10: { sustainMaxSpreadSt: 1 }, P07: { sustainMaxSpreadSt: 0.7 }, P05: { sustainMaxSpreadSt: 0.5 },
  L2: { sustainMs: 2000, holdSteadyOnset: false },
};
/** theta: { S2, S5, D2, D5 } in dB */
export function candidate(name, theta) {
  return PITCH_ONLY[name] ? { gateOptions: PITCH_ONLY[name] } : { movement: { kind: name[0], thresholdDb: theta[name] } };
}
export function load(root, id) {
  const j = JSON.parse(readFileSync(path.join(root, "ev", `${id}.json`), "utf8"));
  const b = readFileSync(path.join(root, "ev", `${id}.f32`));
  j.bands = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  return j;
}
/** -> { verdicts: per chunk, voiced: per hint [ct, ignored], bins: [te, value, admitted], posts: [ct, u, clamp] } */
export function replay(j, options) {
  const cue = createResonanceCue({ reference: REF, ...options }), clock = createPostClock(48000);
  const out = { voiced: [], bins: [], posts: [] };
  let decided = 0, latched = false, audio = 0;
  const run = (evs) => {
    for (const e of evs) {
      if (e[0] === "b") cue.noteBand(e[1], j.bands.subarray(e[2] * j.D, (e[2] + 1) * j.D));
      else if (e[0] === "n") { cue.noteNarrowband(!!e[1]); decided = e[2]; }
      else out.bins.push([e[1], e[3], cue.onStamped(e[1], e[2], e[3]) ? 1 : 0]);
    }
  };
  for (const [ct, n, A, B] of j.ev) {
    audio += n;
    const v = cue.noteChunk(ct, audio / 48000);
    if (v === "sustained") latched = true; else if (v === "score" || v === "pause") latched = false;
    const ignored = v === "sustained" || v === "warming" || latched ? 1 : 0;
    run(A);
    if (clock.add(n)) { const s = cue.snapshot(); out.posts.push([ct, decided ? s.u : null, decided ? s.clamp : 0]); }
    for (const [h, evs] of B) { if (h.voiced) out.voiced.push([h.contextTime, ignored]); cue.notePitchHint(h); run(evs); }
  }
  return out;
}
