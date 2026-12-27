// fetch-net-weights.mjs — the weight files of the pitch and the resonance network (src/pitch-net/model.js, src/resonance-net/model.js) for this folder:
// public/pitch-net/ and public/resonance-net/, both gitignored. The app does not need them: it loads them from the project's Hugging Face account
// by itself. The Node tests and the measuring scripts read these copies, and with a mirrorCommit of null (a trial of other weights) so does the app.
// Each file is checked against its pinned size and sha256 before it is written; one that does not match is not written. Data, nothing is executed.
//
//   node scripts/fetch-net-weights.mjs                  downloads what is missing (each file from its mirror at its mirrorCommit)
//   node scripts/fetch-net-weights.mjs --check          looks only (exit 1: missing or wrong)
//   node scripts/fetch-net-weights.mjs --from=<folder>  copies them from a folder (another checkout's public/, or one that holds both files)
//        [--out=<folder instead of public/>] [--base=<another server>] [--commit=<instead of mirrorCommit, for a trial>]
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { netFileUrl } from "../src/net-kernel/net-files.js";
import { PITCH_NET } from "../src/pitch-net/model.js";
import { RESONANCE_NET } from "../src/resonance-net/model.js";

const repo = path.resolve(import.meta.dirname, ".."), arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s)));
const out = path.resolve(arg.out ?? path.join(repo, "public"));
const wrong = (b, m) => {
  const sha = createHash("sha256").update(b).digest("hex");
  return b.length !== m.bytes ? `${b.length} bytes, expected ${m.bytes}` : sha !== m.sha256 ? `sha256 ${sha}, expected ${m.sha256}` : null;
};
async function get(m) {
  if (arg.from) return readFileSync([m.name, path.join(m.dir, m.name)].map((f) => path.join(arg.from, f)).find((f) => existsSync(f)) ?? path.join(arg.from, m.name));
  const commit = arg.commit ?? m.mirrorCommit;
  if (!commit) throw new Error("mirrorCommit is null in its model.js; --from=<folder> takes it from a folder");
  const res = await fetch(netFileUrl({ ...m, mirrorCommit: commit }).replace("https://huggingface.co", arg.base ?? "https://huggingface.co"));
  if (!res.ok) throw new Error(`HTTP ${res.status}, ${res.url}`);
  return Buffer.from(await res.arrayBuffer());
}

let bad = 0;
for (const m of [PITCH_NET, RESONANCE_NET]) {
  const file = path.join(out, m.dir, m.name), why = existsSync(file) ? wrong(readFileSync(file), m) : "missing";
  if (!why) { console.log(`ok       ${m.name} (${m.bytes} bytes, sha256 ${m.sha256.slice(0, 12)}…)`); continue; }
  console.log(`${m.name}: ${why}`);
  if ("check" in arg) { bad++; continue; }
  try {
    const b = await get(m), no = wrong(b, m);
    if (no) throw new Error(`${no}; not written`);
    mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(`${file}.part`, b); renameSync(`${file}.part`, file);
    console.log(`written  ${m.name}`);
  } catch (e) { console.error(`FAIL     ${m.name}: ${e.message}`); bad++; }
}
process.exitCode = bad ? 1 : 0; // not exit(): with a connection still open that aborts Node on Windows
