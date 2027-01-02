// shaper-files.js — where Voice Shaper's worker gets its files: ONNX Runtime from the app itself, the noise reduction and the Dashboard's resonance network from
// the project's mirror (that network the page has already, as a rule), and the network that makes the changed voice (maker-model.js). Part of the worker (shaper-worker-start.js); nothing is fetched here.
//
// To try another network out on this computer, or this one before it is published: node scripts/voice-preview/local-maker.mjs <file.onnx>. It puts the file into public/models/voice-maker/ and
// its size and sha256 into maker-local.json beside this file, and that one is then used. Both are gitignored, so a build from the repository never has them. Such a build, while maker-model.js
// names no commit, has no file to ask for: then the tab can only say that the changed sound could not be made.
import { ORT_RUNTIME_URLS } from "../ml/ort-runtime-files.js";
import { ORT_RUNTIME_VARIANTS, selfHostedWasmPaths } from "../ml/ort-wasm-paths.js";
import { RESONANCE_NET } from "../resonance-net/model.js";
import { DFN3_MODEL, dfn3ModelSource } from "./dfn3-model.js";
import { localMaker, MAKER_MODEL, makerModelSource } from "./maker-model.js";

/** The app's own copy of a model's folder (development), as an absolute address. */
const own = (dir) => new URL(`${import.meta.env.BASE_URL}${dir}`, self.location.href).href;

export const VP_ORT_WASM_PATHS = selfHostedWasmPaths({ wasm: ORT_RUNTIME_VARIANTS.plain.wasm }, ORT_RUNTIME_URLS);
/** For the goal's frame on the Resonance slider (engine/place.js). */
export const vpResonance = () => ({ model: RESONANCE_NET, assetBase: own("") });
export const vpDfn3Source = () => dfn3ModelSource({ appBaseUrl: own(DFN3_MODEL.dir) });

const local = Object.values(import.meta.glob("./maker-local.json", { eager: true, import: "default" }))[0];
/** { source, model } or null. */
export function vpMaker() {
  const model = local ? localMaker(local) : MAKER_MODEL, source = makerModelSource({ appBaseUrl: local ? own(MAKER_MODEL.dir) : null, model });
  return source && { source, model: { ...model } };
}
