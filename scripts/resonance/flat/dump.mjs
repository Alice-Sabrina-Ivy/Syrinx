// dump.mjs — flat-speech study: one pass of the resonance worker's engine over a list
// (pitch tracks from edge/pitch.mjs), keeping everything the cue is fed, in order.
//   node scripts/resonance/flat/dump.mjs --root=<study dir> --list=dev [--shard=i/n]
// -> <root>/ev/<id>.json { n, ev: per chunk [phase A events, hints with their phase B events] } + <id>.f32 (bands)
// events: ["b", t, row] band frame, ["n", on] narrowband, ["s", te, stampS, value] bin
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createLabEngine } from "../../../src/resonance-lab/lab-engine.js";
import { createNarrowbandDetector } from "../../../src/resonance/narrowband.js";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const root = path.resolve(arg("root", "build/resonance-flat")), [si, sn] = arg("shard", "0/1").split("/").map(Number);
const asset = (f) => JSON.parse(readFileSync(path.join(repo, "public/resonance-lab", f), "utf8"));
const model = asset("vtln_warp.json"), reference = asset("reference.json");
mkdirSync(path.join(root, "ev"), { recursive: true });
for (const it of JSON.parse(readFileSync(path.join(root, `${arg("list", "dev")}.json`), "utf8")).filter((_, i) => i % sn === si)) {
  const outf = path.join(root, "ev", `${it.id}.json`);
  if (existsSync(outf)) continue;
  const meta = JSON.parse(readFileSync(path.join(root, "pitch", `${it.id}.json`), "utf8"));
  const b = readFileSync(it.file), y = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice();
  let sink = [], rows = 0;
  const bands = [], nb = createNarrowbandDetector();
  const e = createLabEngine({
    sampleRate: 48000, models: { vtln: model }, reference, pitchSource: "frames",
    vtln: { onBand: (t, X) => { bands.push(Float32Array.from(X)); sink.push(["b", t, rows++]); } },
    onStamped: (n, te, s, v) => { if (n === "vtln") sink.push(["s", te, s, v]); },
    onGridFrame: (j, f0, r) => { if (f0 > 0) { const st = nb.frame((i) => r.at(i), Math.round((0.005 + 0.01 * j) * 16000)); sink.push(["n", st.on ? 1 : 0, st.decided ? 1 : 0]); } },
  });
  const ev = [];
  for (let k = 0; k < meta.byChunk.length; k++) {
    const end = Math.min(y.length, (k + 1) * 1200), ct = end / 48000;
    sink = []; e.pushChunk(y.slice(k * 1200, end), null, ct);
    const A = sink, B = [];
    for (const m of meta.byChunk[k]) {
      const h = { voiced: m[3] === 0 ? false : !!m[0], pitch: m[1], contextTime: m[2] };
      sink = []; e.pushPitchFrame(h.contextTime, h.voiced ? h.pitch : 0); B.push([h, sink]);
    }
    ev.push([ct, end - k * 1200, A, B]);
  }
  const D = bands[0]?.length ?? 0, f = new Float32Array(rows * D);
  bands.forEach((x, i) => f.set(x, i * D));
  writeFileSync(path.join(root, "ev", `${it.id}.f32`), Buffer.from(f.buffer));
  writeFileSync(outf, JSON.stringify({ id: it.id, D, ev }));
}
