// baseline.mjs — the shipped resonance line over the streams of prep.py: the REAL resonance worker, and the
// same chain with other averaging lengths (one engine pass, several cues). Pitch tracks: ../edge/pitch.mjs.
//   node scripts/resonance/desktop/baseline.mjs --root=<dir> --list=dev [--shard=i/n]
// -> <root>/out/S0fam-<list>-<i>.jsonl: {id, t: [..], u: {name: [..]}} every 200 ms, u null = no value yet
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const imp = (p) => import(pathToFileURL(path.join(repo, p)).href);
const root = path.resolve(arg("root")), list = arg("list", "dev"), [si, sn] = arg("shard", "0/1").split("/").map(Number);
Object.defineProperty(globalThis, "performance", { value: { now: () => 0, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });
const { createLabEngine } = await imp("src/resonance-lab/lab-engine.js");
const { createNarrowbandDetector } = await imp("src/resonance/narrowband.js");
const { createResonanceCue } = await imp("src/resonance/resonanceCue.js");
const { createSoftVoice } = await imp("src/resonance/softVoice.js");
const { createPostClock } = await imp("src/resonance/postClock.js");
const pub = path.join(repo, "public/resonance-lab"), J = (f) => JSON.parse(readFileSync(path.join(pub, f), "utf8"));
const VTLN = J("vtln_warp.json"), REF = J("reference.json"), SR = 48000, CH = 1200, turn = () => new Promise((r) => setImmediate(r));
// [horizon, half-life] in voiced seconds; S0 = shipped
const FAM = { S0: [5, 2.5], a0: [0.6, 0.3], a1: [1, 0.5], a2: [1.6, 0.8], a3: [2.4, 1.2], a4: [3.5, 1.75], a6: [8, 4], a7: [12, 6], a8: [18, 9] };
let posts = [];
globalThis.self = { postMessage: (m) => posts.push(m) };
globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => J(String(url).split("resonance-lab/").pop()) });
await imp("src/resonance/resonance-worker.js");
const on = self.onmessage, r4 = (v) => (v === null ? null : +v.toFixed(4)), out = []; let bad = 0, n = 0;
mkdirSync(path.join(root, "out"), { recursive: true });
for (const it of JSON.parse(readFileSync(path.join(root, `${list}.json`), "utf8")).filter((_, i) => i % sn === si)) {
  const { byChunk } = JSON.parse(readFileSync(path.join(root, "pitch", `${it.id}.json`), "utf8"));
  const b = readFileSync(it.file), y = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice();
  posts = []; on({ data: { type: "init", sampleRate: SR, assetBase: "/", diag: false } });
  for (let i = 0; i < 200 && !posts.some((m) => m.status === "ready"); i++) await turn();
  const port = {}; on({ data: { type: "audioPort", port } }); posts.length = 0;
  const cues = Object.entries(FAM).map(([k, [horizonS, halfLifeS]]) => [k, createResonanceCue({ reference: REF, horizonS, halfLifeS })]);
  const nb = createNarrowbandDetector(), soft = createSoftVoice({ model: VTLN, reference: REF }), clock = createPostClock(SR);
  const each = (f) => { for (const [, c] of cues) f(c); };
  const engine = createLabEngine({
    sampleRate: SR, models: { vtln: VTLN }, reference: REF, pitchSource: "frames",
    vtln: { onBand: (t, X) => { each((c) => c.noteBand(t, X)); soft.band(t, X); }, needed: (te) => soft.needsOwn(te) },
    onStamped: (k, te, s, v) => { if (k === "vtln") { const x = soft.bin(te, v); each((c) => c.onStamped(te, s, x)); } },
    onGridFrame: (j, f0, ring) => { soft.grid(j, f0, ring); if (!(f0 > 0)) return; const st = nb.frame((i) => ring.at(i), Math.round((0.005 + 0.01 * j) * 16000)); each((c) => c.noteNarrowband(st.on)); },
  });
  const T = [], Y = Object.fromEntries(cues.map(([k]) => [k, []]));
  for (let k = 0; k < byChunk.length; k++) {
    const end = Math.min(y.length, (k + 1) * CH), x = y.slice(k * CH, end), ct = end / SR;
    each((c) => c.noteChunk(ct, end / SR)); engine.pushChunk(x.slice(), null, ct);
    const due = clock.add(x.length), p0 = posts.length;
    if (due) { T.push(+ct.toFixed(3)); for (const [q, c] of cues) Y[q].push(nb.state.decided ? r4(c.snapshot().u) : null); }
    port.onmessage({ data: { buffer: x.slice().buffer, contextTime: ct } });
    if (due) { n++; const s = posts.slice(p0).find((m) => m.type === "state"); if (!s || r4(s.u) !== Y.S0[Y.S0.length - 1]) bad++; }
    for (const m of byChunk[k]) {
      const h = { voiced: m[3] === 0 ? false : !!m[0], pitch: m[1], contextTime: m[2] };
      each((c) => c.notePitchHint(h)); engine.pushPitchFrame(h.contextTime, h.voiced ? h.pitch : 0); on({ data: { type: "pitch-hint", ...h } });
    }
  }
  out.push(JSON.stringify({ id: it.id, t: T, u: Y }));
}
writeFileSync(path.join(root, "out", `S0fam-${list}-${si}.jsonl`), out.join("\n") + "\n");
console.log(`${out.length} streams, ${n} posts, ${bad} differ from the real worker`);
