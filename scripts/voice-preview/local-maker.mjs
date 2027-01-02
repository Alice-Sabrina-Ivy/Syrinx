// local-maker.mjs — tries a voice maker network out on this computer: node scripts/voice-preview/local-maker.mjs <voice-maker.onnx>   (--none: without one again)
// Copies the file to public/models/voice-maker/ and writes its size and sha256 into src/voice-preview/maker-local.json (shaper-files.js reads it). Both are
// gitignored. Then a build or the dev server: npm run build puts the file into dist/, so such a build is for this computer only.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), dir = path.join(repo, "public/models/voice-maker"), note = path.join(repo, "src/voice-preview/maker-local.json"), file = process.argv[2];
if (file === "--none") {
  for (const f of [path.join(dir, "voice-maker.onnx"), note]) rmSync(f, { force: true });
  console.log("no network: Voice Shaper cannot make a changed sound, and says so");
} else if (!file) { console.error("which file? node scripts/voice-preview/local-maker.mjs <voice-maker.onnx>"); process.exit(1); } else {
  const bytes = readFileSync(file), sha256 = createHash("sha256").update(bytes).digest("hex");
  mkdirSync(dir, { recursive: true });
  copyFileSync(file, path.join(dir, "voice-maker.onnx"));
  writeFileSync(note, `${JSON.stringify({ bytes: bytes.length, sha256 }, null, 2)}\n`);
  console.log(`${bytes.length} bytes, sha256 ${sha256}: tried out from now on`);
}
