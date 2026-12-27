// evidence-fan.mjs -- stands in for resonanceCue.js inside the resonance worker (evidence.mjs): the base
// tree's cue and this tree's candidates side by side; the worker gets the base cue's answers.
let cfg = null, snaps = null;
export const setup = (c) => { cfg = c; };
export const last = () => snaps;
export function createResonanceCue(opts) {
  const all = [cfg.base.createResonanceCue(opts), ...cfg.cands.map((evidence) => cfg.head.createResonanceCue({ ...opts, evidence }))];
  const each = (f) => (...a) => all.map((c) => c[f](...a))[0];
  return { notePitchHint: each("notePitchHint"), noteChunk: each("noteChunk"), noteBand: each("noteBand"), noteNarrowband: each("noteNarrowband"), onStamped: each("onStamped"),
    snapshot() { snaps = all.map((c) => c.snapshot()); return snaps[0]; } };
}
