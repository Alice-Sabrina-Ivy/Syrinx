// shipped.mjs — the shipped resonance line on the streams of voice-rules/sets.py: the REAL resonance worker with the hints the page sends it (present detector, voice gate).
//   node scripts/resonance-line/shipped.mjs --out=<dir of sets.py> --raws=<dir> --sets=reading,... [--part=0/2]     -> <raws>/<id>.shipped.json: [{ t (s, when the page gets it), u, verdict }]
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { args, streams } from "../voice-rules/lib.mjs";

const sound = (file) => new Float32Array(new Uint8Array(readFileSync(file)).buffer);
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);

const lab = new URL("../../public/resonance-lab/", import.meta.url), SR = 48000, C = 1200, turn = () => new Promise((r) => setImmediate(r)); let on = null, sink = [];
export async function shippedLine(r, x) {
  if (!on) {
    Object.defineProperty(globalThis, "performance", { value: { now: () => 0, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });
    globalThis.self = { postMessage: (m) => sink.push(m) }; globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => JSON.parse(readFileSync(new URL(String(url).split("resonance-lab/").pop(), lab), "utf8")) });
    await import("../../src/resonance/resonance-worker.js"); on = globalThis.self.onmessage;
  }
  sink = []; on({ data: { type: "init", sampleRate: SR, assetBase: "/", diag: false } });
  for (let i = 0; i < 500 && !sink.some((m) => m.status === "ready"); i++) await turn();
  const port = {}, out = []; on({ data: { type: "audioPort", port } }); sink = [];
  for (let k = 0; k < r.posts.ac.length; k++) {
    const t = (k + 1) * C / SR; port.onmessage({ data: { buffer: x.slice(k * C, (k + 1) * C).buffer, contextTime: t } });
    for (const m of sink) if (m.type === "state") out.push({ t, u: m.u, verdict: m.verdict }); else if (m.type === "status") throw new Error(`resonance worker: ${m.status} ${m.message ?? ""}`);
    sink = [];
    const hz = r.posts.ac[k]; on({ data: { type: "pitch-hint", voiced: hz > 0 && r.posts.vad[k] !== 0, pitch: hz || null, contextTime: t - 0.05 } });
  }
  return out;
}
if (process.argv[1]?.endsWith("shipped.mjs")) {
  const [part, parts] = (args.part ?? "0/1").split("/").map(Number); let n = 0;
  for (const r of streams(args.out, args.sets).filter((_, i) => i % parts === part)) {
    const f = path.join(args.raws, `${r.id}.shipped.json`); if (existsSync(f)) continue;
    const p = await shippedLine(r, sound(r.file)); n++; writeFileSync(f + ".part", JSON.stringify(p.map((m) => ({ ...m, u: m.u === null ? null : +m.u.toFixed(4) })))); renameSync(f + ".part", f);
  }
  console.log(`DONE ${n} recordings`);
}
