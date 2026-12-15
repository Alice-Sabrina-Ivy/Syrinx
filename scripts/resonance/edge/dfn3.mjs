// dfn3.mjs — edge-drop study: DeepFilterNet 3 (the Voice Shaper's, src/voice-preview/dfn3.js)
// over the confirmation set's pink_15 streams; adds them to mns.json as cond pink_15+dfn3.
//   node scripts/fetch-dfn3-model.mjs && node scripts/resonance/edge/dfn3.mjs --root=<study dir>
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DFN3_MODEL, createDfn3, createDfn3Sessions, denoiseClipDfn3 } from "../../../src/voice-preview/dfn3.js";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const root = path.resolve((process.argv.find((a) => a.startsWith("--root=")) ?? "=build/resonance-edge").split("=").slice(1).join("="));
const ort = await import("onnxruntime-web/wasm");
ort.env.wasm.numThreads = 1;
const files = Object.fromEntries(DFN3_MODEL.files.map((f) => [f.key, new Uint8Array(readFileSync(path.join(repo, "build/models/dfn3", f.name)))]));
const dfn = createDfn3(ort, await createDfn3Sessions(ort, files));
const lf = path.join(root, "mns.json");
const rows = JSON.parse(readFileSync(lf, "utf8")).filter((r) => r.cond !== "pink_15+dfn3");
const add = [];
for (const r of rows.filter((r) => r.split === "conf" && r.cond === "pink_15")) {
  const id = `${r.speaker}~pink_15+dfn3`, file = r.file.replace("~pink_15.f32", "~pink_15+dfn3.f32");
  if (!existsSync(file)) {
    const b = readFileSync(r.file), y = await denoiseClipDfn3(dfn, new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice(), 48000);
    writeFileSync(file, Buffer.from(y.buffer, y.byteOffset, y.byteLength));
  }
  add.push({ ...r, id, cond: "pink_15+dfn3", file });
}
writeFileSync(lf, JSON.stringify([...rows, ...add], null, 0));
console.log(`${add.length} DeepFilterNet 3 streams`);
