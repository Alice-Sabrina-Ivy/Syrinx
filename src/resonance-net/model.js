// model.js — the resonance network's weight file (scripts/net-kernel/resonance-header.mjs): what it is, where it comes from. The voice detector's way
// (src/dsp/firered-vad.js FIRERED_MODEL): the project's Hugging Face mirror at a pinned commit; with mirrorCommit null (a trial of other weights) the app serves
// its own copy, public/resonance-net/. Either way it is checked against bytes and sha256 (net-kernel/net-files.js). New weights get a new name: servers and
// browsers on the way may hand out an old file under the old one for a while.
// Network P1 of the study's fourth round, used as a named exception: no network of that round kept every limit of its plan
// (measurements/resonance-p1-2026-12-22.md). The file is not in the repository; when it cannot be loaded the shipped reading draws the line. Nothing in the
// code depends on which weights these are: all their constants are in the file's header.
export const RESONANCE_NET = Object.freeze({
  key: "resonance",
  mirror: "Alice-Sabrina-Ivy/syrinx-resonance-net",
  mirrorCommit: "055c23ccae49034e95aef8c0b4a0b7fd83d287bd",
  dir: "resonance-net/",
  name: "resonance-p1-a.bin",
  bytes: 2512368,
  sha256: "863675ca1ec8f99bcef1ef8eb75208ec64a5cea7ef862d8852cbc613980a19e8",
});
