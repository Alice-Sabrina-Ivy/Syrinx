// answers.mjs — the resonance network's own line on the sets of make.py, before the page's rules, for ../resonance/net-bench/line.py: its answers, and which moments the app lets it use.
//   node scripts/closed-check/answers.mjs --bench=<out of make.py> --raw=<dir> --name=P1 [--net=<weight file>] [--gate=<out of replay.mjs, this version>] [--sets=live,..]
// -> <raw>/<name>/<set>.npy (value, ln information, ln lasting variance; one step per 20 ms), and with --gate <bench>/<set>.app.u8. A finished set is left alone.
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { openWeightFile } from "../../src/net-kernel/net-kernel.js";
import { createOwnVoice } from "../../src/resonance-net/ownVoice.js";

// a weight file from before the page's readout has no constants for it; they do not touch the answers, so it borrows some
const given = process.argv.findIndex((a) => a.startsWith("--net="));
if (given > 0) {
  const file = readFileSync(process.argv[given].slice(6)), { head, data } = openWeightFile(file);
  if (!head.calibration?.readout) {
    head.calibration = { ...head.calibration, readout: { fast: 4, give: 0.03, all: 0.06, hide: 1, show: 1 } }; const h = Buffer.from(JSON.stringify(head)), room = Buffer.concat([h, Buffer.alloc((16 - (h.length % 16)) % 16, " ")]), front = Buffer.from(file.subarray(0, 16)); front.writeUInt32LE(room.length, 8);
    const to = path.join(process.argv.find((a) => a.startsWith("--raw=")).slice(6), "older-net.bin"); mkdirSync(path.dirname(to), { recursive: true }); writeFileSync(to, Buffer.concat([front, room, data])); process.argv[given] = `--net=${to}`;
  }
}
const { args } = await import("../voice-rules/lib.mjs"), { answers, OWN_VOICE, STEP_S, CHUNK_S, up3, WIDE } = await import("../resonance-line/lib.mjs");

const HOP = 320, dir = path.join(args.raw, args.name), save = (f, ...b) => { writeFileSync(`${f}.part`, Buffer.concat(b)); renameSync(`${f}.part`, f); }; mkdirSync(dir, { recursive: true });
const npy = (rows, T) => { const h = `{'descr': '<f4', 'fortran_order': False, 'shape': (${rows.length}, ${T}), }`, pad = 64 - ((10 + h.length + 1) % 64), head = Buffer.from(`\x93NUMPY\x01\x00..${h}${" ".repeat(pad)}\n`, "latin1"); head.writeUInt16LE(h.length + pad + 1, 8); return [head, ...rows.map((r) => Buffer.from(r.buffer))]; };
/** which steps count, as net-worker.js decides it (resonance-line/lib.mjs replay) */
function counting(raw, hints) {
  const own = createOwnVoice({ ...OWN_VOICE }), T = raw.length / WIDE, o = new Uint8Array(T); let sent = 0;
  for (let k = 0; k < T; k++) {
    const c = raw[WIDE * k], t = (c + 1) * CHUNK_S - (k + 1 < T && raw[WIDE * (k + 1)] === c ? STEP_S : 0);
    for (; sent < c && sent < hints.length; sent++) { const h = hints[sent]; own.hint({ voiced: h.own !== false && (h.voice ?? h.voiced), heard: !!h.heard || h.voiced, contextTime: h.contextTime }); }
    for (const m of own.decide(t, raw[WIDE * k + 4], STEP_S, k)) o[m.what] = m.counts ? 1 : 0;
  }
  return o;
}
for (const set of (args.sets ?? "clean,live,pitch,start,svd,ears,silence").split(",")) {
  if (!existsSync(path.join(args.bench, `${set}.json`))) { console.log(set, "was not made"); continue; }
  const to = path.join(dir, `${set}.npy`), app = path.join(args.bench, `${set}.app.u8`), rows = JSON.parse(readFileSync(path.join(args.bench, `${set}.json`), "utf8")), gate = args.gate && rows.every((r) => r.res);
  if (existsSync(to) && (!gate || existsSync(app))) { console.log(set, "is there"); continue; }
  const total = rows.reduce((n, r) => n + Math.floor(r.n / HOP), 0), out = [0, 1, 2].map(() => new Float32Array(total)), use = new Uint8Array(total), fd = openSync(path.join(args.bench, `${set}.i16`), "r"), t0 = performance.now(); let at = 0;
  for (const [i, r] of rows.entries()) {
    const b = Buffer.alloc(2 * r.n); readSync(fd, b, 0, b.length, 2 * r.start); const A = answers(up3(Float32Array.from({ length: r.n }, (_, q) => b.readInt16LE(2 * q) / 32768))), T = Math.floor(r.n / HOP), last = A.length / WIDE - 1;
    const g = gate ? counting(A, JSON.parse(readFileSync(path.join(args.gate, `${set}--${i}.json`), "utf8")).hints) : null;
    for (let t = 0; t < T; t++) { const k = Math.min(t, last); for (let q = 0; q < 3; q++) out[q][at + t] = A[WIDE * k + 1 + q]; if (g) use[at + t] = g[k]; }
    at += T;
  }
  closeSync(fd); if (gate) save(app, Buffer.from(use.buffer)); save(to, ...npy(out, total)); console.log(`${set}: ${rows.length} recordings, ${(total / 3000).toFixed(0)} min in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
}
process.exit(0);
