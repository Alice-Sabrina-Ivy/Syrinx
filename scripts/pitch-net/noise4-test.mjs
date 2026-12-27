// noise4-test.mjs — the limits of measurements/room-noise-4-prereg-2026-12-24.md: the page's filter for the network's line with the memory of the room's tones
// (src/audio/roomMemory.js) against the page's filter alone, women and men apart.
//
//   node scripts/pitch-net/noise4-test.mjs --list=<rows.json,..> --posts=<raw> --feed=<feed> --names=A,B|'{"A":{"above":5}}' [--out=<json>] [--worst=8]
//
// Rows: scripts/pitch/net/tone_sets.py; posts: run_pitch.mjs of the kernel that goes to 700 Hz; feed: voice-feed.mjs. How a value is read (as noise_test.py):
//   a value     belongs to the truth's frame nearest to its sound; undecided frames count nowhere
//   lost        of the network's values within 10 % of the truth, those that are not shown
//   a pause     values from .15 s after the last voiced or undecided frame on, up to the next one; before the first voice: reported only
//   a note      on the tone's pitch: from its first frame within .6 semitones of the tone on. Late: the seconds until its first value is shown, less the page's
//   silent      the same recordings with a detector that says nothing for the first 0-2 s and for 2-6 s every 10-30 s, by lot; `back`: the 2 s after such a hole
import { readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { SETTINGS } from "../../src/audio/roomMemory.js";
import { readNpy } from "../net-kernel/npy.mjs";
import { replay } from "./room-memory.mjs";

os.setPriority(os.constants.priority.PRIORITY_LOW);
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), stop = (why) => { console.error(why); process.exit(1); };
const rules = arg.names.startsWith("{") ? JSON.parse(arg.names) : Object.fromEntries(arg.names.split(",").map((n) => [n, SETTINGS[n] ?? stop(`no setting ${n}`)])), names = Object.keys(rules);
const load = (dir, id) => readNpy(readFileSync(path.join(dir, `${id}.npy`))).data;

const KINDS = ["talk", "deep", "creaky", "soft", "light"], ALL = [...KINDS, "words", "notes"];
const STILL = [...ALL, "fry"].map((k) => `${k} in a still room`), LOUD = ["hum", "fan", "noise"].map((k) => `talk in a loud ${k}`), TONE = ALL.map((k) => `${k} over a tone`), MACHINE = ["made", "recorded"].map((k) => `talk over a ${k} machine`);
const MEETS = ["held", "hummed"].map((k) => `notes ${k} on the tone's pitch`), MEETS_LOUD = ["held", "hummed"].map((k) => `notes ${k} on a loud tone's pitch`), CHANGE = ["switched off", "switched on", "at another speed", "through another microphone", "after a minute away"].map((k) => `talk, the tone ${k}`).concat("a voice from the first moment on");
const EDGE_STILL = ["high", "very deep"].map((k) => `${k} in a still room`), EDGE_TONE = ["high", "very deep"].map((k) => `${k} over a tone`);

function lot(id) { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = (h + 0x6d2b79f5) >>> 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32; }; }
/** hops in which the detector says nothing -> [Uint8Array, seconds since the last of them ended, per hop] */
function holes(id, hops) {
  const g = lot(id), none = new Uint8Array(hops).fill(1, 0, Math.floor(80 * g())), back = new Float64Array(hops).fill(Infinity);
  for (let k = 400 + 800 * g(); k < hops;) { const to = k + 80 + 160 * g(); none.fill(1, Math.floor(k), Math.floor(to)); k = to + 400 + 800 * g(); }
  for (let k = 1; k < hops; k++) back[k] = none[k] ? Infinity : none[k - 1] ? 0 : back[k - 1] + 0.025;
  return [none, back];
}

const C = {}, given = {};
const count = (cell, sex, line, what, yes) => { const z = ((((C[cell] ??= {})[sex] ??= {})[line] ??= {})[what] ??= [0, 0]); z[0] += yes ? 1 : 0; z[1]++; };
const rows = arg.list.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8"))), worst = {}, notes = {};
if (rows.some((r) => r.part === "conf")) stop("recordings of the closed confirmation sets");
for (const row of rows) {
  const posts = load(arg.posts, row.id), feed = load(arg.feed, row.id), truth = readNpy(readFileSync(row.truth)).data, n = truth.length, sex = row.sex ?? "-";
  const since = new Float64Array(n), at = (j) => Math.min(n - 1, Math.max(0, Math.round(posts[5 * j + 1] * 100)));
  for (let i = 0, last = -1e6; i < n; i++) { if (truth[i] !== 0) last = i; since[i] = (i - last) * 0.01; }
  const starts = [];
  if ([...MEETS, ...MEETS_LOUD].includes(row.cell)) for (let i = 0, on = false; i < n; i++) { const near = truth[i] > 0 && Math.abs(12 * Math.log2(truth[i] / row.tone)) < 0.6; if (near && !on) starts.push(i * 0.01); on = truth[i] !== 0 && (on || near); }
  const [none, back] = holes(row.id, feed.length / 12);
  for (const way of ["", "silent"]) {
    if (way && row.cell.startsWith("nobody")) continue;
    let page = null;
    for (const line of ["page", ...names]) {
      const { hz, shown, told } = replay({ posts, feed, row, rule: line === "page" ? null : rules[line], silent: way ? (k) => none[k] === 1 : undefined }), seen = (j) => hz[j] > 0 && shown[j] === 1; let lost = 0, drawn = 0;
      page ??= { hz, shown };
      for (let j = 0; j < hz.length; j++) {
        const u = truth[at(j)], q = since[at(j)], cell = row.cell + way;
        if (seen(j) && !page.shown[j]) given[line] = (given[line] ?? 0) + 1;
        if (u > 0 && hz[j] > 0 && Math.abs(Math.log2(hz[j] / u)) < Math.log2(1.1)) {
          count(cell, sex, line, "lost", !seen(j)); lost += !seen(j);
          if (way && back[Math.round(told[j] / 0.025) - 1] < 2) count(cell, sex, line, "back", !seen(j));
        } else if (u === 0 && !way) {
          drawn += seen(j);
          if (q > 1000) count(cell, sex, line, "nobody", seen(j)); else if (q >= 0.15) { count(cell, sex, line, "pause", seen(j)); count(cell, sex, line, row.cam ? "pause, webcam" : "pause, clean", seen(j)); }
        }
      }
      if (!way) ((worst[line] ??= []).push([lost, drawn, row.id]));
      if (!way) for (const [k, s] of starts.entries()) { let j = 0; while (j < hz.length && posts[5 * j + 1] < s - 0.02) j++; const from = j; while (j < hz.length && posts[5 * j + 1] < s + 1.5 && !seen(j)) j++; (((notes[`${row.cell}|${sex}`] ??= {})[line] ??= {})[`${row.id}#${k}`] = j < hz.length && posts[5 * j + 1] < s + 1.5 ? posts[5 * j + 1] - posts[5 * from + 1] : Infinity); }
    }
  }
}

const V = [], WHO = { F: "women", M: "men", "-": "all" }, pct = (cell, sex, line, what) => { const z = C[cell]?.[sex]?.[line]?.[what]; return z?.[1] ? (100 * z[0]) / z[1] : NaN; }, mean = (q) => { const v = q.filter(Number.isFinite); return v.reduce((a, b) => a + b, 0) / v.length; };
function need(limit, what, sex, line, value, bar, page, judged = true) { V.push({ limit, what, sex, line, value, bar, page, ok: judged && Number.isFinite(value) && Number.isFinite(bar) ? value <= bar + 1e-9 : null }); }
const lost = (limit, cells, line, one, all, group, way = "", what = "lost") => {
  for (const x of "FM") {
    const there = cells.filter((c) => Number.isFinite(pct(c + way, x, "page", what))), now = there.map((c) => pct(c + way, x, "page", what)), then = there.map((c) => pct(c + way, x, line, what));
    if (all !== null && there.length) need(limit, `lost, mean, ${group}`, x, line, mean(then), mean(now) + all, mean(now));
    if (one !== null) there.forEach((c, i) => need(limit, `lost, ${c}`, x, line, then[i], now[i] + one, now[i]));
  }
};
for (const line of names) {
  for (const x of "FM") {
    for (const c of [...TONE, ...MACHINE]) { const p = pct(c, x, "page", "pause"); need("1", `pauses, ${c}`, x, line, pct(c, x, line, "pause"), p / 2, p, KINDS.some((k) => c === `${k} over a tone`) && p >= 5); }
    for (const w of ["clean", "webcam"]) { const m = (l) => mean(KINDS.map((k) => pct(`${k} over a tone`, x, l, `pause, ${w}`))), p = m("page"); need("2", `pauses, mean of the five kinds, ${w}`, x, line, m(line), p / 2, p, p >= 5); }
    for (const c of LOUD) { const p = pct(c, x, "page", "pause"); need("-", `pauses, ${c}`, x, line, pct(c, x, line, "pause"), p, p, false); }
  }
  lost("3", STILL, line, 0.1, null);
  lost("4", [...LOUD, ...MEETS_LOUD], line, 1.5, 1, "in loud noise");
  lost("5", [...TONE, ...MACHINE], line, 0.3, 0.1, "over a tone or machine");
  for (const c of [...MEETS, ...MEETS_LOUD]) for (const x of "FM") {
    const q = notes[`${c}|${x}`]; if (!q) continue;
    const there = Object.keys(q.page).filter((k) => q.page[k] < 1.5), late = there.filter((k) => q[line][k] - q.page[k] > 0.3 + 1e-6);
    need("6", `${c}: of ${there.length} notes, later by over .3 s`, x, line, late.length, 0, 0, MEETS.includes(c)); V.at(-1).note = late.slice(0, 5).map((k) => `${k} +${(q[line][k] - q.page[k]).toFixed(2)}`).join(", ");
  }
  lost("6", MEETS, line, 0.3, null);
  lost("7", CHANGE, line, 0.3, 0.1, "after the room has changed or at a start");
  lost("8", EDGE_STILL, line, 0.1, null); lost("8", EDGE_TONE, line, 0.3, null);
  for (const [what, group, all] of [["lost", "the detector silent now and then", 0.1], ["back", "the 2 s after it comes back", 0.1]]) lost("9", [...STILL, ...TONE, ...MACHINE, ...MEETS, ...CHANGE, ...EDGE_STILL, ...EDGE_TONE], line, null, all, group, "silent", what);
  need("10", "values shown that the page hides", "-", line, given[line] ?? 0, 0, 0);
  for (const c of Object.keys(C).filter((c) => c.startsWith("nobody"))) { const p = pct(c, "-", "page", "nobody"); need("-", c, "-", line, pct(c, "-", line, "nobody"), p, p, false); }
}
for (const line of names) {
  const L = V.filter((v) => v.line === line), judged = L.filter((v) => v.ok !== null), bad = judged.filter((v) => !v.ok);
  console.log(`\n=== ${line} ${JSON.stringify(rules[line])}: ${bad.length} of ${judged.length} readings over their limit${bad.length ? ` (limits ${[...new Set(bad.map((v) => v.limit))].join(", ")})` : ""}`);
  for (const v of L) if (Number.isFinite(v.value)) console.log(`${v.ok === null ? "   -  " : v.ok ? "  ok  " : "MISSED"} ${v.limit.padEnd(3)} ${v.what.padEnd(62)} ${WHO[v.sex].padEnd(6)} ${v.value.toFixed(2).padStart(7)}  <= ${v.bar.toFixed(2).padStart(6)}  page ${v.page.toFixed(2)}${v.note ? `; ${v.note}` : ""}`);
}
if (arg.worst) for (const line of names) for (const [k, what] of [[0, "lost"], [1, "drawn"]]) { const ref = new Map(worst.page.map((w) => [w[2], w[k]])); console.log(`\n${line}, most ${what} beyond the page:`, worst[line].map((w) => [w[k] - ref.get(w[2]), w[2]]).filter((w) => w[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, Number(arg.worst)).map((w) => `${w[1]} ${(w[0] / 80).toFixed(2)} s`).join(", ")); }
if (arg.out) writeFileSync(arg.out, JSON.stringify({ rules, limits: V, cells: C }));
