// takes.mjs — the takes the page would have kept: the page's own microphone rule (src/training/mic.js) over what log.mjs wrote and the sound itself.
import { closeSync, existsSync, openSync, readFileSync, readSync } from "node:fs";
import { createEar, creakOf, sentenceOver, takeOf } from "../../../src/training/mic.js";

export const read = (f) => JSON.parse(readFileSync(f, "utf8"));
export function streams({ set, log }, name, keep = () => true) {
  return read(`${set}/${name}.json`).filter((r) => keep(r) && existsSync(`${log}/${r.id}.json`)).map((r) => ({ ...r, set }));
}
export function hopsOf({ log }, id) {
  return read(`${log}/${id}.json`).hops.map(([t, heard, , db, posted, v]) => ({ t, heard: heard === 1, db, posted, values: v.map(([at, hz, bad]) => ({ t: at, hz, regular: !bad })), voice: heard === 1 || v.length > 0 }));
}
export function soundOf(r) {
  const b = Buffer.alloc(2 * r.n), fd = openSync(`${r.set}/${r.pack}`, "r"); readSync(fd, b, 0, b.length, 2 * r.start); closeSync(fd);
  return Float32Array.from({ length: r.n }, (_, i) => b.readInt16LE(2 * i) / 32768);
}
const N = 400, RATE = 16000; // 25 ms

/** One take a part, as sentence() ends it: listening begins .6 s before the part. lead: more of it; holes: also the shares of unreadable voice with other
 * lengths of a hole; softer, number: other limits than the page's (createEar, takeOf). at: when it was over */
export function takesOf(dirs, r, { over = sentenceOver, maxS = 30, holes = [], softer, number = {}, lead = () => 0 } = {}) {
  const x = soundOf(r), hops = hopsOf(dirs, r.id);
  return r.parts.map((part, i) => {
    const ear = createEar({ maxS, over, softer }), from = part.a - 0.6 - lead(part), until = r.parts[i + 1]?.a ?? Infinity; let ended = "done", at = part.b;
    for (const h of hops) { if (h.t <= from) continue; if (h.t >= until) break; at = h.t; const how = ear.hear(h); if (how) { ended = how; break; } }
    const chunks = []; for (let k = Math.max(0, Math.floor(from * RATE / N)); (k + 1) * N <= x.length && (k * N) / RATE < at; k++) chunks.push({ x: x.subarray(k * N, (k + 1) * N), from: (k * N) / RATE, to: ((k + 1) * N) / RATE });
    const take = takeOf(chunks, ear, RATE, ended, number), regular = ear.hops.flatMap((h) => h.values).filter((v) => v.regular).map((v) => v.hz);
    return { ...part, person: r.person, sex: r.sex, half: r.half, room: r.room, stream: r.id, take, at, regular, shares: Object.fromEntries(holes.map((h) => [h, creakOf(ear.hops, h)])) };
  });
}
