// refresh_prodf0.mjs — after a change of the pitch chain: rewrites only the `prodf0` track (the production-detector
// emulation, candidates/pitch-neutral-ml/prodf0.mjs) of the lab parity fixtures, from their committed audio. Needs
// nothing but Node (lab_fixtures.py, which writes the whole files, needs the benchmark built). Prints how much changed.
//
//   node scripts/resonance-lab/refresh_prodf0.mjs [--check]     --check: compare only, write nothing
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), FIX = path.resolve(here, "../../tests/resonance-lab/fixtures");
const check = process.argv.includes("--check"), tmp = mkdtempSync(path.join(tmpdir(), "prodf0-"));
const pcm = (file) => { // 16-bit mono WAV -> float32
  const b = readFileSync(file);
  for (let o = 12; ;) {
    const id = b.toString("ascii", o, o + 4), n = b.readUInt32LE(o + 4);
    if (id === "data") return Float32Array.from({ length: n / 2 }, (_, i) => b.readInt16LE(o + 8 + 2 * i) / 32768);
    o += 8 + n + (n & 1);
  }
};
let changed = 0;
try {
  const jobs = ["ls_woman_high", "ls_man_low", "ls_man_hi8_f105"].map((name) => {
    const json = path.join(FIX, `${name}.expected.json`), audio = path.join(tmp, `${name}.f32`);
    writeFileSync(audio, Buffer.from(pcm(path.join(FIX, `${name}.wav`)).buffer));
    return { name, json, audio, out: `${audio}.out`, n10: JSON.parse(readFileSync(json, "utf8")).prodf0.length };
  });
  writeFileSync(path.join(tmp, "jobs.json"), JSON.stringify(jobs));
  const r = spawnSync(process.execPath, [path.join(here, "candidates/pitch-neutral-ml/prodf0.mjs"), path.join(tmp, "jobs.json")], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("prodf0.mjs failed");
  for (const j of jobs) {
    const text = readFileSync(j.json, "utf8"), E = JSON.parse(text), b = readFileSync(j.out);
    const now = Array.from(new Float32Array(b.buffer, b.byteOffset, j.n10), (v) => Math.round(v * 1e4) / 1e4);
    const on = now.filter((v, i) => v > 0 && !(E.prodf0[i] > 0)).length, off = now.filter((v, i) => !(v > 0) && E.prodf0[i] > 0).length;
    const moved = now.filter((v, i) => v > 0 && E.prodf0[i] > 0 && Math.abs(v - E.prodf0[i]) > 1e-3).length;
    console.log(`${j.name}: ${j.n10} frames, ${on} newly voiced, ${off} no longer voiced, ${moved} at another pitch`);
    if (!(on + off + moved)) continue;
    changed++;
    // replace the array alone, in the file's own number format
    if (!check) writeFileSync(j.json, text.replace(/"prodf0":\s*\[[^\]]*\]/, () => `"prodf0": [${now.map((v) => (Number.isInteger(v) ? v.toFixed(1) : String(v))).join(", ")}]`));
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
console.log(changed ? `${changed} file(s) ${check ? "would change" : "rewritten"}` : "nothing changed");
