// run.mjs — edge-drop study: the resonance worker's chain (as resonance-worker.js
// runs it: lab engine "frames" mode, narrowband detector, resonanceCue, the 200 ms
// post clock) for every candidate over the pitch tracks of pitch.mjs.
//   node scripts/resonance/edge/run.mjs --root=<study dir> --list=sc --split=dev [--cands=S0,F40,...] [--shard=i/n] [--worker]
// -> <root>/posts/<list>-<split>-<i>of<n>.jsonl: per stream and candidate the posts
//    [t, u, uPlain, clamp, fill, shownStartU]. --worker checks the replica against
//    the REAL resonance worker of this tree (the first candidate must be what ships:
//    E80 since 2026-12-14, S0 before).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CANDIDATES, needsOldVtln } from "./candidates.mjs";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const imp = (p) => import(pathToFileURL(path.join(repo, p)).href);
const root = path.resolve(arg("root", "build/resonance-edge"));
const [si, sn] = arg("shard", "0/1").split("/").map(Number);
const list = arg("list", "sc"), split = arg("split", "dev");
const names = arg("cands", "E80,S0").split(",");
if (names.some(needsOldVtln)) throw new Error("vtln.js no longer has the F / H / Z / C options: check out 5ddfa5f");
const items = JSON.parse(readFileSync(path.join(root, `${list}.json`), "utf8")).filter((r) => r.split === split && (list !== "mns" || r.cond !== "pink_15")).filter((_, i) => i % sn === si);
const { createLabEngine } = await imp("src/resonance-lab/lab-engine.js");
const { createNarrowbandDetector } = await imp("src/resonance/narrowband.js");
const { createResonanceCue } = await imp("src/resonance/resonanceCue.js");
const { createPostClock } = await imp("src/resonance/postClock.js");
const pub = path.join(repo, "public/resonance-lab");
const VTLN = JSON.parse(readFileSync(path.join(pub, "vtln_warp.json"), "utf8")), REF = JSON.parse(readFileSync(path.join(pub, "reference.json"), "utf8"));
const SR = 48000, CH = 1200, turn = () => new Promise((r) => setImmediate(r));
let wOn = null, wPosts = [];
if (process.argv.includes("--worker")) {
  globalThis.self = { postMessage: (m) => wPosts.push(m) };
  globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => JSON.parse(readFileSync(path.join(pub, String(url).split("resonance-lab/").pop()), "utf8")) });
  await imp("src/resonance/resonance-worker.js");
  wOn = self.onmessage;
}
let checked = 0, differ = 0;
const out = [];
const r5 = (v) => (v === null ? null : +v.toFixed(5));
for (const it of items) {
  const meta = JSON.parse(readFileSync(path.join(root, "pitch", `${it.id}.json`), "utf8"));
  const b = readFileSync(it.file), y = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice();
  const runs = names.map((name) => {
    const { vtln, edgeRule } = CANDIDATES[name];
    const cue = createResonanceCue({ reference: REF, edgeRule }), nb = createNarrowbandDetector();
    const engine = createLabEngine({
      sampleRate: SR, models: { vtln: VTLN }, reference: REF, pitchSource: "frames", vtln: { ...vtln, onBand: (t, X) => cue.noteBand(t, X) },
      onStamped: (n, te, stampS, value) => { if (n === "vtln") cue.onStamped(te, stampS, value); },
      onGridFrame: (j, f0, ring16) => { if (f0 > 0) cue.noteNarrowband(nb.frame((i) => ring16.at(i), Math.round((0.005 + 0.01 * j) * 16000)).on); },
    });
    return { name, cue, nb, engine, posts: [] };
  });
  let port = null;
  if (wOn) {
    wPosts = [];
    wOn({ data: { type: "init", sampleRate: SR, assetBase: "/", diag: false } });
    for (let i = 0; i < 200 && !wPosts.some((m) => m.status === "ready"); i++) await turn();
    port = {};
    wOn({ data: { type: "audioPort", port } });
    wPosts.length = 0;
  }
  const clock = createPostClock(SR);
  for (let k = 0; k < meta.byChunk.length; k++) {
    const end = Math.min(y.length, (k + 1) * CH), x = y.slice(k * CH, end), ct = end / SR, due = clock.add(x.length);
    const hints = meta.byChunk[k].map((m) => ({ voiced: m[3] === 0 ? false : !!m[0], pitch: m[1], contextTime: m[2] }));
    for (const r of runs) {
      r.cue.noteChunk(ct, end / SR);
      r.engine.pushChunk(x, null, ct);
      if (due) { const s = r.cue.snapshot(), p = r.nb.state.decided; r.posts.push([+ct.toFixed(3), p ? r5(s.u) : null, p ? r5(s.uPlain) : null, p ? s.clamp : 0, +s.fill.toFixed(3), r5(s.shownStartU)]); }
    }
    if (port) {
      const n0 = wPosts.length;
      port.onmessage({ data: { buffer: x.slice().buffer, contextTime: ct } });
      const st = wPosts.slice(n0).filter((m) => m.type === "state");
      if (st.length !== (due ? 1 : 0)) differ++;
      for (const m of st) {
        const p = runs[0].posts.at(-1); checked++;
        if (r5(m.u) !== p[1] || r5(m.uPlain) !== p[2] || m.clamp !== p[3] || +m.fill.toFixed(3) !== p[4] || r5(m.shownStartU) !== p[5]) differ++;
      }
    }
    for (const h of hints) {
      if (port) wOn({ data: { type: "pitch-hint", ...h } });
      for (const r of runs) { r.cue.notePitchHint(h); r.engine.pushPitchFrame(h.contextTime, h.voiced ? h.pitch : 0); }
    }
  }
  const { file, ...info } = it;
  for (const r of runs) out.push(JSON.stringify({ ...info, cand: r.name, posts: r.posts }));
}
mkdirSync(path.join(root, "posts"), { recursive: true });
writeFileSync(path.join(root, "posts", `${list}-${split}-${si}of${sn}.jsonl`), out.join("\n") + "\n");
if (wOn) console.log(`${list}-${split} ${si}/${sn}: worker parity ${checked - differ}/${checked}`);
