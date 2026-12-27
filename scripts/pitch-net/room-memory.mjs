// room-memory.mjs — "Only show pitch while I'm speaking" over the posts of the pitch network: the page's own rule for pitches over 400 Hz (src/audio/highPitch.js; the
// fourth round's tables were made with its simpler form, `createHighPitch(null)`), opening rule (voiceOpening.js) and room memory (roomMemory.js). For noise4-test.mjs beside it (measurements/room-noise-4-prereg-2026-12-24.md) and, as files, for
// scripts/pitch/net/noise_test.py.
//
//   node scripts/net-kernel/run_pitch.mjs --file=<weights.bin> --list=<rows.json> --out=<raw>
//   node scripts/pitch-net/voice-feed.mjs --list=<rows.json> --out=<feed>
//   node scripts/pitch-net/room-memory.mjs --list=<rows.json,..> --posts=<raw> --feed=<feed> --out=<dir> --rule=page|G0|G0-3|'{"above":5}'
//
// --rule: page = the module's own setting; JSON = that with changes; G0 = the detector's decision with its 2 s; G0-3 = the same, open only after three hops.
// <dir>/decided/<id>.npy  what stands on the graph: the posts, a hidden pitch as 0; float32 (values, 5) as the posts are
// <dir>/said/<id>.npy     float32 (values, 2): time of the value's message, and again, infinity where it is hidden
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createHighPitch } from "../../src/audio/highPitch.js";
import { createRoomMemory, RULE } from "../../src/audio/roomMemory.js";
import { createVoiceOpening } from "../../src/audio/voiceOpening.js";
import { FIRERED_GATE } from "../../src/dsp/firered-vad.js";
import { readNpy, writeNpy } from "../net-kernel/npy.mjs";
import { createHeldLine } from "./held-line.mjs";

const HOP = 0.025, EARLY = 0.002; // the study's posts are stamped this much before the end of the message's sound
const WIDTH = 12, LEVEL_LAG = 2; // a pitch message carries the level of the chunk two before its last (dsp/pitch-worker.js, levelDb)

/**
 * One recording through the page's filter. posts, feed: the arrays of run_pitch.mjs and voice-feed.mjs. rule: null = the page's opening rule alone, "decision" = the
 * detector's decision with its 2 s, or a setting of roomMemory.js. held: settings of held-line.mjs, each read for itself (`rule.held`: one that counts for `shown`). pitches: a setting of highPitch.js. row.gap, row.change: from there on the clock runs `gap` s later. silent(hop): has the detector
 * no decision there?
 * -> { hz, shown }: per value its pitch (0: none) and whether it is shown; told: the time of its message; stands: per setting of `held`, whether the value stands
 */
export function replay({ posts, feed, rule, pitches, held = rule?.held ? [rule.held] : [], row = {}, silent = () => false }) {
  const n = posts.length / 5, hz = new Float32Array(n), shown = new Uint8Array(n), told = new Float64Array(n);
  const opening = createVoiceOpening({ threshold: FIRERED_GATE.threshold }), memory = rule && rule !== "decision" ? createRoomMemory(rule) : null, high = createHighPitch(pitches);
  const lines = held.map((h) => createHeldLine(h)), sound = memory ?? createRoomMemory(), stands = held.map(() => new Uint8Array(n));
  let i = 0;
  for (let k = 0; k < feed.length / WIDTH; k++) {
    const o = k * WIDTH, from = i, late = row.gap && k * HOP >= row.change ? row.gap : 0, t = (k + 1) * HOP, vad = silent(k) ? null : { p: feed[o], voice: feed[o + 1] === 1 }, line = [];
    for (; i < n && posts[5 * i] + EARLY < t + HOP / 2; i++) { told[i] = t; line.push({ t: posts[5 * i + 1] + EARLY + late, hz: posts[5 * i + 2] || null, conf: 0 }); }
    const values = high.push({ line }, vad ? vad.p >= FIRERED_GATE.threshold : null, vad?.voice).line; values.forEach((v, j) => { hz[from + j] = v.hz ?? 0; });
    const open = rule === "decision" ? vad?.voice ?? null : opening.push(vad), levelDb = k >= LEVEL_LAG ? feed[o - LEVEL_LAG * WIDTH + 2] : -Infinity;
    const say = memory ? memory.push({ t: t + late, p: vad ? vad.p : null, open, levelDb, values }) : values.map(() => open !== false);
    say.forEach((s, j) => { shown[from + j] = Number(s); });
    if (held.length && !memory) sound.push({ t: t + late, p: null, open: null, levelDb, values: [] });
    if (held.length) { const m = { heard: vad && vad.p >= FIRERED_GATE.threshold, p: vad?.p, ...sound.sound(), values }; lines.forEach((l, h) => l.push(m).forEach((s, j) => { stands[h][from + j] = Number(s); })); }
  }
  if (i < n - 2) throw new Error(`${row.id}: ${n - i} values after the last message`);
  if (rule?.held) stands[0].forEach((s, j) => { shown[j] |= s; });
  return { hz, shown, told, stands };
}

function main() {
  const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), stop = (why) => { console.error(why); process.exit(1); };
  const rows = arg.list.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8")));
  if (rows.some((r) => r.part === "conf")) stop("recordings of the closed confirmation sets");
  const load = (dir, id) => readNpy(readFileSync(path.join(dir, `${id}.npy`))).data;
  const save = (kind, id, data, columns) => { const to = path.join(arg.out, kind, `${id}.npy`); writeFileSync(to + ".part", writeNpy(data, columns)); renameSync(to + ".part", to); };
  for (const kind of ["decided", "said"]) mkdirSync(path.join(arg.out, kind), { recursive: true });
  const rule = { page: RULE, G0: "decision", "G0-3": null }[arg.rule] ?? (arg.rule?.startsWith("{") ? JSON.parse(arg.rule) : null);
  if (!rule && arg.rule !== "G0-3") stop("--rule=page, G0, G0-3 or JSON");
  let voiced = 0, hidden = 0;
  for (const row of rows) {
    const posts = load(arg.posts, row.id), { hz, shown, told } = replay({ posts, feed: load(arg.feed, row.id), rule, row }), decided = posts.slice(), said = new Float32Array(2 * hz.length);
    hz.forEach((f, i) => {
      const seen = f > 0 && shown[i]; voiced += f > 0; hidden += f > 0 && !shown[i];
      said.set([told[i], shown[i] ? told[i] : Infinity], 2 * i);
      if (!seen) decided.fill(0, 5 * i + 2, 5 * i + 5);
    });
    save("decided", row.id, decided, 5); save("said", row.id, said, 2);
  }
  console.log(`${rows.length} recordings, rule ${arg.rule}: ${((voiced * 0.0125) / 60).toFixed(1)} min of pitch, ${((100 * hidden) / voiced || 0).toFixed(2)} % hidden`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
