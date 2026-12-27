// long-high-test.mjs — the limits of measurements/long-notes-high-tones-prereg-2026-12-24.md: long notes in a still room and steady tones over 400 Hz, women and men apart.
//
//   node scripts/pitch-net/long-high-test.mjs --list=<rows.json,..> --posts=<raw> --feed=<feed> [--out=<json>]
//
// Rows: scripts/pitch/net/tone_sets.py last; posts: run_pitch.mjs; feed: voice-feed.mjs. "page" = the page before: over 400 Hz only what the detector hears, no memory of the
// room. "joined" = both rules as they were joined. A value belongs to the truth's frame nearest to its sound, undecided frames count nowhere; right = within 10 %; a pause = from
// .15 s after a voice to .05 s before the next. A hole = right values in a row that the page shows and the rule does not.
import { readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { RULE } from "../../src/audio/roomMemory.js";
import { readNpy } from "../net-kernel/npy.mjs";
import { replay } from "./room-memory.mjs";

os.setPriority(os.constants.priority.PRIORITY_LOW);
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), load = (dir, id) => readNpy(readFileSync(path.join(dir, `${id}.npy`))).data;
const run = (heardS) => ({ gapS: 0.025, leapSt: 1, heardS }), room = (long) => ({ ...RULE, rise: 6, long });
const LINES = {
  page: { pitches: null, rule: null }, joined: { pitches: run(0), rule: { ...RULE, rise: Infinity } },
  "1 s, 30 s": { pitches: run(1), rule: room(30) }, "1 s, 60 s": { pitches: run(1), rule: room(60) }, "1 s, -": { pitches: run(1), rule: null },
  ".5 s, 30 s": { pitches: run(0.5), rule: room(30) }, ".5 s, 60 s": { pitches: run(0.5), rule: room(60) }, ".5 s, -": { pitches: run(0.5), rule: null },
  "-, 30 s": { pitches: null, rule: room(30) }, "-, 60 s": { pitches: null, rule: room(60) },
};
for (const [name, held] of Object.entries(JSON.parse(arg.held ?? "{}"))) LINES[name] = { pitches: run(1), rule: { ...room(30), held } }; // with a setting of held-line.mjs
const C = {}, cell = (c, x, l) => (((C[c] ??= {})[x] ??= {})[l] ??= { n: 0, lost: 0, hole: 0, holes: 0, m: 0, drawn: 0, high: 0, none: 0 });
for (const r of arg.list.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8")))) {
  const posts = load(arg.posts, r.id), feed = load(arg.feed, r.id), truth = readNpy(readFileSync(r.truth)).data, n = truth.length, since = new Float64Array(n), until = new Float64Array(n); let page = null;
  for (let i = 0, last = -1e6; i < n; i++) { if (truth[i] !== 0) last = i; since[i] = (i - last) / 100; }
  for (let i = n - 1, next = 1e7; i >= 0; i--) { if (truth[i] !== 0) next = i; until[i] = (next - i) / 100; }
  for (const [name, how] of Object.entries(LINES)) {
    const { hz, shown } = replay({ posts, feed, row: { id: r.id }, ...how }); let hole = 0; page ??= { hz, shown };
    const end = (z) => { if (hole >= 24) z.holes++; z.hole = Math.max(z.hole, hole / 80); hole = 0; };
    for (let j = 0; j < hz.length; j++) {
      const t = posts[5 * j + 1], i = Math.min(n - 1, Math.max(0, Math.round(100 * t))), u = truth[i], seen = hz[j] > 0 && shown[j] === 1, by = r.change ? t < r.change ? ", before" : t < r.change + 35 ? ", its first 35 s" : ", after 35 s" : "", z = cell(r.cell + by, r.sex, name);
      if (u > 0) {
        const there = page.hz[j] > 0 && page.shown[j] === 1 && Math.abs(Math.log2(page.hz[j] / u)) < Math.log2(1.1); z.n++; z.lost += there && !seen; if (there && !seen) hole++; else end(z);
        const f = posts[5 * j + 2]; if (u > 400 && f > 400 && Math.abs(Math.log2(f / u)) < 1 / 12) { z.high++; z.none += !seen; }
      } else { end(z); if (u === 0 && since[i] >= 0.15 && until[i] >= 0.05) { z.m++; z.drawn += seen; } }
    }
  }
}
const names = Object.keys(LINES), WHO = { F: "women", M: "men" }, pct = (a, b) => (b ? (100 * a) / b : NaN), bad = Object.fromEntries(names.map((n) => [n, []])), limit = (no, ok, name) => { if (!ok) bad[name].push(no); return ok ? "" : "!"; };
const table = (title, of, show, judge) => {
  console.log(`\n${title}\n${"".padEnd(56)}${names.map((n) => n.padStart(12)).join("")}`);
  for (const c of Object.keys(C).sort().filter((k) => of.test(k))) for (const x of ["F", "M"]) { const q = C[c][x]; if (q) console.log(`${c.padEnd(50)}${WHO[x].padEnd(6)}${names.map((n) => (show(q[n]) + (judge ? judge(q[n], q.page, n, x) : "")).padStart(12)).join("")}`); }
};
table("1. long notes, still room: right values lost, % (longest hole, s); at most .1, no hole of .5 s", /^long notes/, (z) => `${pct(z.lost, z.n).toFixed(2)} (${z.hole.toFixed(2)})`, (z, p, n) => limit(1, pct(z.lost, z.n) <= 0.1 && z.hole < 0.5, n));
table("2. a steady tone over 400 Hz: a line in the pauses, %; at most 1 point over the page", /over 400 Hz/, (z) => pct(z.drawn, z.m).toFixed(2), (z, p, n) => limit(2, pct(z.drawn, z.m) <= pct(p.drawn, p.m) + 1, n));
table("   ... right values lost, %", /over 400 Hz/, (z) => pct(z.lost, z.n).toFixed(2));
table("3. sung over 400 Hz: no line, % of the network's right values; women at most half of the page's, men no more than the page's", /^sung/, (z) => `${pct(z.none, z.high).toFixed(2)}`, (z, p, n, x) => limit(3, z.none <= p.none * (x === "F" ? 0.5 : 1), n));
table("4. a tone that comes on for good: a line in the pauses, % (reported)", /comes on/, (z) => pct(z.drawn, z.m).toFixed(2));
table("   ... right values lost, % (reported)", /comes on/, (z) => pct(z.lost, z.n).toFixed(2));
console.log(`\nseconds: ${Object.entries(C).map(([c, q]) => `${c}: ${["F", "M"].map((x) => q[x] ? `${(q[x].page.n / 80).toFixed(0)} voice, ${(q[x].page.m / 80).toFixed(0)} pauses, ${(q[x].page.high / 80).toFixed(1)} high` : "-").join(" / ")}`).join("; ")}`);
console.log(`\nlimits missed: ${names.slice(1).map((n) => `[${n}] ${[...new Set(bad[n])].join(", ") || "none"}`).join("; ")}`);
if (arg.out) writeFileSync(arg.out, JSON.stringify(C));
