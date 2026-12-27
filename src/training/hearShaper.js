// hearShaper.js — hear.js with Voice Shaper's own worker and WebAssembly files (made as VoicePreviewCard.jsx makes them). Imported only when a voice is to be
// changed, so Training's own chunk carries none of Voice Shaper.
import { createVoicePreviewController } from "../voice-preview/controller.js";
import { VP_GLUE_URL, VP_WASM_URLS, VP_ORT_WASM_PATHS, vpDfn3Source } from "../voice-preview/wasm-files.js";
import { createHear } from "./hear.js";

export function createShaperHear(wanted) {
  return createHear({
    wanted,
    createController: () => createVoicePreviewController({
      createWorker: () => new Worker(new URL("../voice-preview/vp-worker.js", import.meta.url), { type: "module" }),
      glueUrl: VP_GLUE_URL,
      wasmUrls: VP_WASM_URLS,
      dfn3Source: vpDfn3Source(),
      ortWasmPaths: VP_ORT_WASM_PATHS,
    }),
  });
}
