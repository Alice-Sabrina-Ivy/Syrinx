// cut-notice.mjs — the notice "Something is cutting quiet sounds out" (src/dsp/cutMic.js) on the gated talk of scripts/pitch/net/pause_sets.py and on whole
// recordings: section 5 of measurements/room-noise-prereg-2026-12-23.md.
//
//   node scripts/pitch-net/cut-notice.mjs --gates=<gates.json> --gate-feed=<dir of voice-feed.mjs> --whole=<rows.json> --whole-feed=<dir>
import { closeSync, openSync, readFileSync, readSync } from "node:fs";
import path from "node:path";
import { createCutMicCheck, IN_SPEECH, loudest } from "../../src/dsp/cutMic.js";
import { readNpy } from "../net-kernel/npy.mjs";

const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), RATE = 48000, CHUNK = 1200, S = CHUNK / RATE;
const RULES = { now: null, N1: IN_SPEECH, N2: { ...IN_SPEECH, nearS: 0.15, after: false } };
const at = (a, q) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(q * a.length))];
/** does the notice stand after each chunk? */
function run(r, feed, rule) {
  const F = readNpy(readFileSync(path.join(feed, `${r.id}.npy`))).data, check = createCutMicCheck(rule ?? IN_SPEECH), f = openSync(r.file), b = Buffer.alloc(CHUNK * 4), out = [];
  for (let k = 0; k < F.length / 12; k++) { readSync(f, b, 0, b.length, k * b.length); out.push(check.push(S, loudest(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))), rule ? F[12 * k] : null).now); }
  closeSync(f); return out;
}
const rows = JSON.parse(readFileSync(arg.gates, "utf8")), pct = (z) => `${((100 * z[0]) / z[1]).toFixed(1)} %`;
for (const cell of [...new Set(rows.map((r) => r.cell))]) for (const sex of ["FM", "F", "M"]) for (const [name, rule] of Object.entries(RULES)) {
  const R = rows.filter((r) => r.cell === cell && sex.includes(r.sex)), first = [], talkOn = [0, 0], pause = [0, 0], back = [0, 0]; let times = 0;
  for (const r of R) {
    let talk = 0, seen = Infinity, was = false;
    run(r, arg["gate-feed"], rule).forEach((on, k) => {
      const T = (k + 1) * S, speaks = r.talk.some(([a, z]) => T > a && T <= z), add = (z) => { z[0] += on; z[1]++; };
      if (speaks) talk += S;
      if (on) seen = Math.min(seen, talk);
      if (on && !was) times++;
      was = on;
      if (speaks && talk > 10) add(talkOn);
      if (T > 20 && T <= 40) add(pause);
      if (T > 40 && T <= 45) add(back);
    });
    first.push(seen);
  }
  console.log(`${cell.padEnd(14)} ${sex.padEnd(2)} ${name.padEnd(3)} first after ${at(first, 0.5).toFixed(1)} s of talk (90 % ${at(first, 0.9).toFixed(1)}), in ${first.filter(Number.isFinite).length} of ${R.length}; of the talk after its first 10 s ${pct(talkOn)}; last 20 s of the long pause ${pct(pause)}; 5 s after it ${pct(back)}; comes ${(times / R.length).toFixed(1)} times`);
}
const whole = JSON.parse(readFileSync(arg.whole, "utf8")).filter((r) => (r.set === "mics" && r.cell === "clean") || r.set === "ordinary");
for (const [name, rule] of Object.entries(RULES)) console.log(`whole recordings ${name}: the notice comes in ${whole.filter((r) => run(r, arg["whole-feed"], rule).some(Boolean)).length} of ${whole.length}`);
