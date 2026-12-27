// model.js — the pitch network's weight file (scripts/net-kernel/pack_pitch.py): what it is, where it comes from, as resonance-net/model.js.
// Candidate 5 of the round on doubled voice: it kept all but two of the study's guards and is used as a named exception
// (measurements/pitch-net-doubling2-2026-12-22.md; amendment 14 of pitch-net-prereg-2026-12-21.md, section 1). The file is not in the
// repository; when it cannot be loaded the earlier detector draws the line. Another network gets a new name, size and sha256 here, and its
// place on the mirror.
export const PITCH_NET = Object.freeze({
  key: "pitch",
  mirror: "Alice-Sabrina-Ivy/syrinx-pitch-net",
  mirrorCommit: "e781fe99a07f42624fc80fad1afcf114e6bd6082",
  dir: "pitch-net/",
  name: "pitch-c5.bin",
  bytes: 2505452,
  sha256: "7f58a49a3c5d318236360d0aab2539ee3a9d2c613b454343251ecfdd7c8a116b",
});
