// steady.mjs — a set of the study bench (16 kHz: <bench>/<set>.json, .i16) with what the page would hear in it: the resonance network's answers, the voice
// detector's decision, the pitch network's line. As voice-rules/posts.mjs --line and raws.mjs, without keeping the 48 kHz sound.
//   node --import ./scripts/session-oracle/lib/register.mjs scripts/resonance-line/steady.mjs --bench=<bench dir> --set=steady --pitch=<pitch weights> --raws=<dir> [--part=0/2]
//   -> <raws>/<id>.f32 (raws.mjs), <raws>/<id>.posts.json { row, vad, p, net }; --level: its loudness too (whose voice is it?)
//   ... --out=<dir> --sets=fresh,turns --pitch=<pitch weights> --raws=<dir>    the same for streams at 48 kHz (readers.py): -> <out>/posts/<id>.json, as voice-rules/posts.mjs --line
//   Streams that have their posts only get the answers. --net: only the pitch line of their posts again (other pitch weights).
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { answers, args, CHUNK as C, REPO, SR, sound, up3 } from "./lib.mjs";
process.env.SO_TAP = "0";
const { loadSrc } = await import("../session-oracle/lib/chain.mjs"), { loadVoiceGate } = await import("../session-oracle/lib/voice-gate.mjs");
const { createPitchNet, readPitchNet } = await import("../../src/pitch-net/pitch-net.js"), { createStreamingResampler } = await import("../../src/ml/audio-utils.js");
const [part, parts] = (args.part ?? "0/1").split("/").map(Number), S = await loadSrc(path.join(REPO, "src")), VG = await loadVoiceGate(S), r1 = (x) => Math.round(x * 10) / 10;
const pitch = createPitchNet(await WebAssembly.compile(readFileSync(path.join(REPO, "src/net-kernel/pitch.wasm"))), readPitchNet(readFileSync(args.pitch)), SR);
const files = "sets" in args, rows = files ? args.sets.split(",").flatMap((q) => readdirSync(args.out).filter((f) => new RegExp(`^${q}\\.\\d+\\.json$`).test(f)).flatMap((f) => JSON.parse(readFileSync(path.join(args.out, f), "utf8")))) : JSON.parse(readFileSync(path.join(args.bench, `${args.set}.json`), "utf8"));
const fd = files ? null : openSync(path.join(args.bench, `${args.set}.i16`), "r"), save = (f, b) => { writeFileSync(f + ".part", b); renameSync(f + ".part", f); }; mkdirSync(args.raws, { recursive: true }); if (files) mkdirSync(path.join(args.out, "posts"), { recursive: true });
const to = (r, ext) => (files && ext === "posts.json" ? path.join(args.out, "posts", `${r.id}.json`) : path.join(args.raws, `${r.id.replaceAll("~", "_")}.${ext}`));
const load = (r) => { if (files) return sound(r.file); const b = Buffer.alloc(2 * r.n); readSync(fd, b, 0, b.length, 2 * r.start); return up3(Float32Array.from(new Int16Array(b.buffer, b.byteOffset, r.n), (v) => v / 32767)); };
let n = 0, n0 = 0; const t0 = Date.now(), lineOf = (s) => (s.length ? s[0].line.map((v) => r1(v.hz ?? 0)) : [0, 0]);
for (const [i, r] of rows.entries()) {
  if (i % parts !== part) continue; const has = existsSync(to(r, "posts.json")), known = existsSync(to(r, "f32"));
  if ("net" in args) {
    if (!has) continue; const x = load(r), net = []; pitch.reset();
    for (let k = 0; (k + 1) * C <= x.length; k++) net.push(lineOf(pitch.push(x.slice(k * C, (k + 1) * C), (k + 1) * C / SR, null)));
    save(to(r, "posts.json"), JSON.stringify({ ...JSON.parse(readFileSync(to(r, "posts.json"), "utf8")), net })); n++; continue;
  }
  if (has !== ("check" in args)) { if (has && !known) { save(to(r, "f32"), Buffer.from(answers(load(r)).buffer)); n++; } continue; } // (other weights of the resonance: the rest is the same)
  const x = load(r), K = Math.floor(x.length / C), level = files || "level" in args ? Array.from({ length: K }, (_, k) => { let e = 0; for (let i = k * C; i < (k + 1) * C; i++) e += x[i] * x[i]; return r1(10 * Math.log10(e / C + 1e-12)); }) : null;
  save(to(r, "f32"), Buffer.from(answers(x).buffer)); pitch.reset();
  // the voice detector as createVoiceDetector() runs it, all frames in a few calls instead of one per chunk (about 20 times as fast; --check)
  const F = VG.FV, front = F.createFireRedFrontend(VG.cmvn), down = createStreamingResampler(SR, 16000), run = F.createFireRedRunner(VG.ort, VG.session), gate = F.createVoiceGate(), feats = [], avail = [], prob = [], vad = [], p = [], net = []; let used = 0;
  for (let k = 0; k < K; k++) { const c = x.slice(k * C, (k + 1) * C); net.push(lineOf(pitch.push(c, (k + 1) * C / SR, null))); feats.push(...front.push(down(c))); avail.push(Math.min(F.framesAvailableAt((k + 1) * C / SR), feats.length)); }
  for (let q = 0; q < feats.length; q += 1000) prob.push(...await run.run(feats.slice(q, q + 1000)));
  for (let k = 0; k < K; k++) { for (; used < avail[k]; used++) gate.addFrame(prob[used]); const d = gate.hop((k + 1) * C / SR); vad.push(Number(d.voice)); p.push(Math.round(1000 * d.p) / 1000); }
  if ("check" in args) { const o = JSON.parse(readFileSync(to(r, "posts.json"), "utf8")), n = (q, v) => q.filter((y, j) => y !== v[j]).length; console.log(r.id, "chunks that differ: decision", n(o.vad, vad), "probability by more than 0.002", o.p.filter((y, j) => Math.abs(y - p[j]) > 0.002).length, "pitch", o.net.filter((y, j) => String(y) !== String(net[j])).length, "of", K); if (++n0 === 4) break; continue; }
  save(to(r, "posts.json"), JSON.stringify(files ? { id: r.id, level, vad, p, net } : { row: r, ...(level && { level }), vad, p, net })); n++;
}
if (fd !== null) closeSync(fd); console.log(`DONE ${n} in ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(0);
