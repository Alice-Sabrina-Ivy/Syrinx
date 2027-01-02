// shaper-worker-start.js — where Voice Shaper's worker begins in the app: it is told where its files are (shaper-files.js) before anything else. A file of its
// own because only a build knows those addresses: tests/voice-preview/shaper-worker-test.js runs shaper-worker.js itself and says others.
import { VP_ORT_WASM_PATHS, vpDfn3Source, vpMaker, vpResonance } from "./shaper-files.js";
import "./shaper-worker.js";

self.onmessage({ data: { type: "init", maker: vpMaker(), dfn3Source: vpDfn3Source(), resonance: vpResonance(), ortWasmPaths: VP_ORT_WASM_PATHS } });
