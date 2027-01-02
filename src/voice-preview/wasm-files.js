// wasm-files.js — Voice Shaper's WebAssembly files as content-hashed build assets
// (the src/ml/ort-runtime-files.js pattern): the explicit `?url` imports make Vite emit
// the committed glue and both .wasm builds unmodified into dist/assets/ and hand back
// their URLs, for vp-worker.js (`init`), which fetches exactly one .wasm (SIMD or not).
// Nothing in the built app uses them any more: Voice Shaper's tab has an engine of its own
// (shaper-worker.js, shaper-files.js), and the Training tab, which does, is on its own branch.
// A module id under src/voice-preview/wasm/ in the build also brings WORLD's and
// Emscripten's licence texts into THIRD_PARTY_NOTICES.txt (scripts/third-party-notices.mjs).
// measurements/voice-preview-phase1-2026-10-19.md §2, §11, §12.
import glue from "./wasm/vp_world.mjs?url";
import simd from "./wasm/simd/vp_world.wasm?url";
import nosimd from "./wasm/nosimd/vp_world.wasm?url";

// Absolute: the worker imports the glue and fetches the .wasm from its own scope.
const abs = (u) => new URL(u, self.location.href).href;

export const VP_GLUE_URL = abs(glue);
export const VP_WASM_URLS = Object.freeze({ simd: abs(simd), nosimd: abs(nosimd) });
