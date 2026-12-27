// held-test.mjs — the limits of measurements/held-notes-prereg-2026-12-25.md: the page's filter for the network's line with held notes that stand on (held-line.mjs), against the
// page's filter alone; women and men apart, at -26, -36 and -46 dBFS.
//
//   node scripts/pitch-net/held-test.mjs --list=<rows.json,..> --posts=<raw> --feed=<feed> [--names=A,B,C|'{"A":{"need":0.3}}'] [--worst=10] [--out=<json>]
//
// Rows: scripts/pitch/net/held_sets.py and tone_sets.py; posts: run_pitch.mjs; feed: held-feed.mjs. A value belongs to the truth's frame nearest to its sound, undecided frames count
// nowhere. Lost = of the network's values within 10 % of the truth, those that are not shown. Drawn = of all values where nobody speaks (from .15 s after a voice to .05 s before the
// next; `other`: only while the other one talks alone), those with a line. A hole = right values in a row that are not shown.
import { readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { RULE } from "../../src/audio/roomMemory.js";
import { readNpy } from "../net-kernel/npy.mjs";
import { SHIFTS } from "./held-feed.mjs";
import { SETTINGS } from "./held-line.mjs";
import { replay } from "./room-memory.mjs";

os.setPriority(os.constants.priority.PRIORITY_LOW);
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), load = (dir, id) => readNpy(readFileSync(path.join(dir, `${id}.npy`))).data;
const rules = arg.names?.startsWith("{") ? JSON.parse(arg.names) : Object.fromEntries((arg.names?.split(",") ?? Object.keys(SETTINGS)).map((n) => [n, SETTINGS[n]])), names = Object.keys(rules), LEVELS = ["-26", "-36", "-46"], N = names.length + 1;
/** a file of booleans: readNpy knows none */
const flags = (file) => { const b = readFileSync(file); return b.subarray(10 + b.readUInt16LE(8)); };

// which limit a recording's voice and its pauses belong to
const HELP = { "long notes, hummed": "hums", "long notes, sung": "sung notes", "long notes, a lip trill": "lip trills", "long notes, through a straw": "through a straw", "long notes, held fry": "held fry" }, PART = { 1: "talk between", 2: "hums", 3: "sung notes" }, MUST = ["hums", "sung notes"];
const pauses = (cell) => (/^nobody|^after talk|^in the user|^a tone that begins/.test(cell) ? cell : /tone's pitch/.test(cell) ? "pauses: notes on the tone's pitch" : /machine|loud/.test(cell) ? "pauses: over a machine or a loud noise" : /over a tone/.test(cell) ? "pauses: over a tone" : "pauses: still rooms");
const most = (group) => (group.startsWith("pauses") ? 0.5 : 1); // points over the page

const V = {}, D = {}, H = {}, cell = (T, a, b, l, make) => ((T[a] ??= {})[b] ??= LEVELS.map(make))[l]; let hidden = 0, seconds = 0; const worst = [];
const rows = arg.list.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8")));
if (rows.some((r) => r.part === "conf")) { console.error("recordings of the closed confirmation sets"); process.exit(1); }
for (const r of rows) {
  const posts = load(arg.posts, r.id), few = load(arg.feed, r.id), T = readNpy(readFileSync(r.truth)).data, n = T.length, hops = few.length / 7, parts = r.parts ? readNpy(readFileSync(r.parts)).data : null, other = r.other ? flags(r.other) : null, sex = r.sex, P = pauses(r.cell), since = new Float64Array(n), until = new Float64Array(n), note = new Int32Array(n);
  for (let i = 0, l = -1e6, k = 0; i < n; i++) { if (T[i] !== 0) l = i; since[i] = (i - l) / 100; if (T[i] !== 0 && (i === 0 || T[i - 1] === 0)) k++; note[i] = T[i] !== 0 ? k : 0; }
  for (let i = n - 1, l = 1e7; i >= 0; i--) { if (T[i] !== 0) l = i; until[i] = (l - i) / 100; }
  const long = new Map(); for (const k of note) if (k) long.set(k, (long.get(k) ?? 0) + 1);
  seconds += hops / 40;
  for (const l of LEVELS.keys()) {
    const feed = new Float64Array(hops * 12); for (let k = 0; k < hops; k++) { feed[12 * k] = few[7 * k + 2 * l]; feed[12 * k + 1] = few[7 * k + 2 * l + 1]; feed[12 * k + 2] = few[7 * k + 6] + SHIFTS[l]; }
    const page = replay({ posts, feed, row: { id: r.id }, rule: RULE, held: Object.values(rules) }), lines = [page.shown, ...page.stands.map((x) => x.map((h, j) => h | page.shown[j]))], { hz } = page, run = new Float64Array(N), holes = lines.map(() => new Map()); let more = 0;
    for (let j = 0; j < hz.length; j++) {
      const i = Math.min(n - 1, Math.max(0, Math.round(100 * posts[5 * j + 1]))), u = T[i], seen = lines.map((x) => hz[j] > 0 && x[j] === 1);
      if (seen[0]) seen.forEach((s) => { hidden += !s; });
      if (u > 0) {
        if (!(hz[j] > 0 && Math.abs(Math.log2(hz[j] / u)) < Math.log2(1.1))) continue;
        const g = (k => (k === 4 ? HELP[r.cell] : PART[k]))(parts?.[Math.min(parts.length - 1, i)]) ?? r.cell, z = cell(V, g, sex, l, () => ({ n: 0, lost: new Float64Array(N) })); z.n++;
        seen.forEach((s, k) => { z.lost[k] += !s; run[k] = s ? 0 : run[k] + 1 / 80; if (note[i] && long.get(note[i]) > 300) holes[k].set(`${g}|${note[i]}`, Math.max(holes[k].get(`${g}|${note[i]}`) ?? 0, run[k])); });
      } else {
        run.fill(0);
        if (u !== 0 || !(since[i] >= 0.15 && until[i] >= 0.05) || (other && !other[Math.min(other.length - 1, i)])) continue;
        const z = cell(D, P, sex, l, () => ({ m: 0, drawn: new Float64Array(N) })); z.m++; seen.forEach((s, k) => { z.drawn[k] += s; }); more += seen[1] - seen[0];
      }
    }
    for (const [k, h] of holes.entries()) for (const [g, s] of h) cell(H, g.split("|")[0], sex, l, () => names.concat(0).map(() => []))[k].push(s);
    worst.push([more / 80, LEVELS[l], r.id, r.what ?? r.noise ?? ""]);
  }
}

const bad = names.map(() => []), WHO = { F: "women", M: "men", "-": "" }, pct = (a, b, d = 1) => (b ? ((100 * a) / b).toFixed(d) : "-"), line = (title, cells) => console.log(title.padEnd(66) + cells.map((c) => c.padStart(22)).join("")), sexes = (q) => ["F", "M", "-"].filter((x) => q[x]);
console.log(`${rows.length} recordings, ${(seconds / 3600).toFixed(1)} h, at ${LEVELS.join(", ")} dBFS\n`); line("", ["page", ...names]);
console.log(`\n1. right values lost, % at ${LEVELS.join(" ")}; hums and sung notes: at the two louder levels together at most half of the page's`); const share = names.map(() => []);
for (const g of Object.keys(V).sort((a, b) => MUST.includes(b) - MUST.includes(a) || a.localeCompare(b))) for (const x of sexes(V[g])) {
  const z = V[g][x], sum = (k) => z[0].lost[k] + z[1].lost[k]; line(`${g}, ${WHO[x]}`, z[0].lost.length ? [...Array(N).keys()].map((k) => z.map((q) => pct(q.lost[k], q.n)).join(" ") + (k && MUST.includes(g) && sum(k) > sum(0) / 2 ? "!" : "")) : []);
  if (MUST.includes(g)) names.forEach((_, k) => { share[k].push(sum(k + 1) / sum(0)); if (sum(k + 1) > sum(0) / 2) bad[k].push(`1 ${g} ${WHO[x]}`); });
}
console.log("\n   notes of over 3 s whose longest hole is under .5 s, % (the median of the longest holes, s); hums and sung notes: at the two louder levels together more than half");
for (const g of [...MUST, ...Object.keys(H).filter((g) => !MUST.includes(g)).sort()]) for (const x of sexes(H[g] ?? {})) line(`${g}, ${WHO[x]}`, [...Array(N).keys()].map((k) => {
  const L = [...H[g][x][0][k], ...H[g][x][1][k]].sort((a, b) => a - b), ok = L.filter((s) => s < 0.5).length; if (k && MUST.includes(g) && ok <= L.length / 2) bad[k - 1].push(`1 holes ${g} ${WHO[x]}`); return `${H[g][x].map((q) => pct(q[k].filter((s) => s < 0.5).length, q[k].length, 0)).join(" ")} (${(L[L.length >> 1] ?? NaN).toFixed(2)})`; }));
console.log(`\n2., 7. values that the page shows and the rule does not: ${hidden}`); if (hidden) bad.forEach((b) => b.push("2"));
console.log(`\n3. - 5. a line where nobody speaks, % at ${LEVELS.join(" ")}: at most 1 point over the page in every group, in the pauses of the user's own practice .5`); const cost = names.map(() => []);
for (const g of Object.keys(D).sort()) for (const x of sexes(D[g])) { const z = D[g][x]; line(`${g}${WHO[x] && ", " + WHO[x]}  (${(z[0].m / 4800).toFixed(0)} min)`, [...Array(N).keys()].map((k) => z.map((q) => { const over = (100 * (q.drawn[k] - q.drawn[0])) / q.m; if (k) cost[k - 1].push(over); if (k && over > most(g)) bad[k - 1].push(`${g} ${WHO[x]} +${over.toFixed(2)}`); return k ? `+${over.toFixed(2)}${over > most(g) ? "!" : ""}` : pct(q.drawn[k], q.m); }).join(" "))); }
console.log(""); names.forEach((n, k) => console.log(`[${n}] ${JSON.stringify(rules[n])}: lost against the page's ${share[k].map((s) => s.toFixed(2)).join(" ")}, mean ${(share[k].reduce((a, b) => a + b, 0) / share[k].length).toFixed(3)}; mean of the points ${(cost[k].reduce((a, b) => a + b, 0) / cost[k].length).toFixed(3)}; limits missed: ${bad[k].join("; ") || "none"}`));
if (arg.worst) for (const w of worst.sort((a, b) => b[0] - a[0]).slice(0, +arg.worst)) console.log(`   ${w[0].toFixed(1)} s more with ${names[0]}: ${w.slice(1).join(" ")}`);
if (arg.out) writeFileSync(arg.out, JSON.stringify({ V, D, H, bad, share }));
