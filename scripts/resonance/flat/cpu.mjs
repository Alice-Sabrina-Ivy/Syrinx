// cpu.mjs — flat-speech study: CPU of the real resonance worker, another source tree vs this one, interleaved.
//   node scripts/resonance/flat/cpu.mjs --root=<study dir> --base=<tree> [--n=12] [--reps=5]
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const root = path.resolve(arg("root", "")), turn = () => new Promise((r) => setImmediate(r));
let posts = [];
globalThis.self = { postMessage: (m) => posts.push(m) };
globalThis.fetch = async (u) => ({ ok: true, status: 200, json: async () => JSON.parse(readFileSync(path.join(repo, "public/resonance-lab", String(u).split("/").pop()), "utf8")) });
const arms = {};
for (const [k, t] of [["base", path.resolve(arg("base", ""))], ["head", repo]]) { await import(pathToFileURL(path.join(t, "src/resonance/resonance-worker.js")).href); arms[k] = self.onmessage; }
const N = Number(arg("n", "12")), all = JSON.parse(readFileSync(path.join(root, "flat-conf.json"), "utf8")), items = [];
for (let i = 0; i < N; i++) items.push(all[Math.floor((i * all.length) / N)]);
const S = items.map((it) => { const b = readFileSync(it.file); return { y: new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice(), m: JSON.parse(readFileSync(path.join(root, "pitch", `${it.id}.json`), "utf8")) }; });
const sec = S.reduce((a, s) => a + s.y.length / 48000, 0), T = { base: [], head: [] };
async function run(on) {
  let us = 0;
  for (const { y, m } of S) {
    posts = []; on({ data: { type: "init", sampleRate: 48000, assetBase: "/", diag: false } });
    for (let i = 0; i < 200 && !posts.some((p) => p.status === "ready"); i++) await turn();
    const port = {}; on({ data: { type: "audioPort", port } });
    const c = process.cpuUsage();
    for (let k = 0; k < m.byChunk.length; k++) {
      port.onmessage({ data: { buffer: y.slice(k * 1200, (k + 1) * 1200).buffer, contextTime: Math.min(y.length, (k + 1) * 1200) / 48000 } });
      for (const h of m.byChunk[k]) on({ data: { type: "pitch-hint", voiced: h[3] !== 0 && !!h[0], pitch: h[1], contextTime: h[2] } });
    }
    const d = process.cpuUsage(c); us += d.user + d.system;
  }
  return us / 1000 / sec;
}
await run(arms.base); await run(arms.head); // warm-up
for (let r = 0; r < Number(arg("reps", "5")); r++) for (const k of r % 2 ? ["head", "base"] : ["base", "head"]) T[k].push(await run(arms[k]));
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
console.log(`ms CPU per audio s: base ${med(T.base).toFixed(2)} (${T.base.map((v) => v.toFixed(1)).join(" ")}), head ${med(T.head).toFixed(2)} (${T.head.map((v) => v.toFixed(1)).join(" ")}); ratio of medians ${(med(T.head) / med(T.base)).toFixed(3)}`);
