// maker-model.js — the voice maker's file: what it is and where it comes from (no imports, so that the worker can pick the source without pulling in the runner; engine/maker-net.js loads
// and runs it). The project's own network, "e1" (measurements/voice-maker-moved-2026-12-30.md), which makes the voiced parts of every changed sound in Voice Shaper: without its file the tab
// has no changed sound, and says so at a press. The file is not in the repository. What it was trained on: THIRD_PARTY_NOTICES.md, "Voice maker".
//
// Hosting as the pitch and the resonance network's (src/pitch-net/model.js): the project's Hugging Face account at a pinned commit, checked against bytes and sha256 at every load, kept in
// Cache Storage. Another network gets a new name, size and sha256 here, and its place on the mirror (scripts/voice-maker/README.md).

export const MAKER_MODEL = Object.freeze({
  mirror: "Alice-Sabrina-Ivy/syrinx-voice-maker",
  // THE ONE PLACE for the commit, 40 characters, once the file is uploaded. First: node scripts/voice-maker/published.mjs --commit=<it>. While it is null the file is published nowhere, a
  // build from the repository fetches nothing, and it must not go to main (tests/voice-preview/maker-net-test.js fails on GitHub).
  mirrorCommit: "d8a760ddb6c2456a2645365d5f2c9a3b7847f2aa",
  dir: "models/voice-maker/",
  name: "voice-maker-e1.onnx",
  bytes: 4810779,
  sha256: "dc984a3ea4463a459657dc98fce1e9704b46d7cc889ae6143b5068ec3dec89ab",
});

/** The Cache Storage entry (loadVerifiedModel keeps one file per cache). */
export const MAKER_CACHE = "syrinx-voice-maker";

/** A network that is tried out on this computer (scripts/voice-preview/local-maker.mjs, which says its size and sha256) in the place of the published one. */
export const localMaker = ({ bytes, sha256 }) => ({ ...MAKER_MODEL, name: "voice-maker.onnx", bytes, sha256, mirrorCommit: null });

/** { kind: "mirror", base } at the pinned commit, else { kind: "app", base } (appBaseUrl: this build has a copy of its own), else null: no file can be had. */
export function makerModelSource({ appBaseUrl = null, model = MAKER_MODEL } = {}) {
  if (!model.sha256) return null;
  if (model.mirror && model.mirrorCommit) return { kind: "mirror", base: `https://huggingface.co/${model.mirror}/resolve/${model.mirrorCommit}/` };
  return appBaseUrl ? { kind: "app", base: appBaseUrl } : null;
}
