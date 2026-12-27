// held-test-2.mjs — the limits that measurements/held-notes-2-prereg-2026-12-25.md adds to those of the first plan (held-test.mjs beside it): the page alone, today's rule and the three settings.
//
//   node scripts/pitch-net/held-test-2.mjs --list=<rows.json,..> --posts=<raw> --feed=<feed> [--names='{"today":{},"A":{"plan":2}}'] [--out=<json>]
//
// Rows: scripts/pitch/net/mouth_sets.py, and `long`, `session` and `alone` of held_sets.py; posts: run_pitch.mjs; feed: held-feed.mjs. Lost, drawn: as in held-test.mjs. In the new rows part 3 is
// what is judged (the closed mouth, or the held note) and part 5 what is not the user. Everything at -26 and -36 dBFS together unless a level is named.
import { readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { RULE } from "../../src/audio/roomMemory.js";
import { readNpy } from "../net-kernel/npy.mjs";
import { SHIFTS } from "./held-feed.mjs";
import { SECOND as PLAN } from "./held-line.mjs";
import { replay } from "./room-memory.mjs";

os.setPriority(os.constants.priority.PRIORITY_LOW);
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), load = (dir, id) => readNpy(readFileSync(path.join(dir, `${id}.npy`))).data;
const SECOND = arg.names ? JSON.parse(arg.names) : PLAN, names = ["page", ...Object.keys(SECOND)], N = names.length, TODAY = 1, WHO = { F: "women", M: "men" }, zeros = () => new Float64Array(N);
const OLD = { "long notes, hummed": "hums", "long notes, sung": "sung notes" }, PART = { 2: "hums", 3: "sung notes" };
const V = {}, D = {}, at = (T, k, make) => (T[k] ??= make());

const rows = arg.list.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8")));
for (const r of rows) {
  const posts = load(arg.posts, r.id), few = load(arg.feed, r.id), T = readNpy(readFileSync(r.truth)).data, n = T.length, hops = few.length / 7, parts = r.parts ? readNpy(readFileSync(r.parts)).data : null, isNew = "voice" in r || /^(takes|theirs|strange)-/.test(r.id);
  if (!isNew && !(r.cell in OLD) && !/session/.test(r.cell) && r.cell !== "nobody: instruments that play long notes") continue;
  const note = new Int32Array(n), length = new Map(); for (let i = 0, k = 0; i < n; i++) if (T[i] !== 0) { if (i === 0 || T[i - 1] === 0) k++; note[i] = k; length.set(k, (length.get(k) ?? 0) + 1); }
  for (const l of SHIFTS.keys()) {
    const feed = new Float64Array(hops * 12); for (let k = 0; k < hops; k++) { feed[12 * k] = few[7 * k + 2 * l]; feed[12 * k + 1] = few[7 * k + 2 * l + 1]; feed[12 * k + 2] = few[7 * k + 6] + SHIFTS[l]; }
    const page = replay({ posts, feed, row: { id: r.id }, rule: RULE, held: Object.values(SECOND) }), { hz } = page, notes = new Map();
    for (let j = 0; j < hz.length; j++) {
      const i = Math.min(n - 1, Math.max(0, Math.round(100 * posts[5 * j + 1]))), u = T[i], part = parts?.[Math.min(parts.length - 1, i)], seen = [page.shown[j], ...page.stands.map((s) => page.shown[j] | s[j])];
      if (u !== 0) {
        const g = isNew ? (part === 3 ? r.cell + (r.voice ? `, ${r.voice}` : "") : null) : part === 4 ? OLD[r.cell] : PART[part];
        if (!g) continue;
        const z = at(V, `${g}|${r.sex}`, () => ({ n: [0, 0, 0], lost: [zeros(), zeros(), zeros()], octave: [0, 0, 0], notes: 0, often: zeros() })), right = u > 0 && hz[j] > 0 ? 12 * Math.log2(hz[j] / u) : NaN;
        if (Math.abs(right) < 12 * Math.log2(1.1)) { z.n[l]++; seen.forEach((s, k) => { z.lost[l][k] += !(hz[j] > 0 && s); }); }
        else if (Math.abs(Math.abs(right) - 12) < 1.5) z.octave[l]++;
        if (l < 2 && length.get(note[i]) > 300 && hz[j] > 0) { const a = at2(notes, note[i], () => ({ z, was: null, changes: zeros() })); seen.forEach((s, k) => { a.changes[k] += a.was !== null && a.was[k] !== s; }); a.was = seen; }
      } else if (isNew ? part === 5 : r.cell.startsWith("nobody")) { const z = at(D, r.cell, () => ({ m: [0, 0, 0], drawn: [zeros(), zeros(), zeros()] })); z.m[l]++; seen.forEach((s, k) => { z.drawn[l][k] += !!(hz[j] > 0 && s); }); }
    }
    for (const a of notes.values()) { a.z.notes++; a.changes.forEach((c, k) => { a.z.often[k] += c >= 4; }); }
  }
}
function at2(map, k, make) { let v = map.get(k); if (!v) map.set(k, v = make()); return v; }

const bad = names.map(() => []), sum = (T, re, f) => Object.entries(T).filter(([k]) => re.test(k)).reduce((a, [, z]) => a + f(z), 0), line = (title, cells) => console.log(title.padEnd(84) + cells.map((c) => String(c).padStart(20)).join("")), each = names.map((_, k) => k);
const stays = (re, k) => sum(V, re, (z) => z.lost[0][k] + z.lost[1][k]) / sum(V, re, (z) => z.lost[0][0] + z.lost[1][0]), points = (re, k, levels) => (100 * sum(D, re, (z) => levels.reduce((a, l) => a + z.drawn[l][k] - z.drawn[l][0], 0))) / sum(D, re, (z) => levels.reduce((a, l) => a + z.m[l], 0));
const judge = (k, ok, what) => { if (!ok) bad[k].push(what); return ok ? "" : "!"; }, share = names.map(() => []), costs = names.map(() => []);
line(`${rows.length} recordings`, names);
console.log("\nA. of the values that the page loses, the share that stays lost. Low hums that begin with an open mouth, nobody has talked: at most .5; the first plan's hums and sung notes: at most .05 over today's");
for (const s of ["F", "M"]) line(`the closed part of low hums, ${WHO[s]}`, each.map((k) => { const q = stays(new RegExp(`^(hums that begin|one hum that begins) open, nobody.*, low\\|${s}$`), k); if (k) share[k].push(q); return q.toFixed(3) + judge(k, k <= TODAY || q <= 0.5, `A low hums ${WHO[s]}`); }));
for (const g of ["hums", "sung notes"]) for (const s of ["F", "M"]) { const re = new RegExp(`^${g}\\|${s}$`); line(`${g}, ${WHO[s]}`, each.map((k) => { const q = stays(re, k); if (k) share[k].push(q); return q.toFixed(3) + judge(k, k <= TODAY || q <= stays(re, TODAY) + 0.05, `A ${g} ${WHO[s]}`); })); }
console.log("\nB. hums and notes over 3 s that come and go four times or more, %: no more than on the page");
for (const s of ["F", "M"]) { const re = new RegExp(`^(hums\\||sung notes\\||hums that (begin open|open)|one hum|hummed|sung).*${s}$`), q = (k) => (100 * sum(V, re, (z) => z.often[k])) / sum(V, re, (z) => z.notes); line(`${WHO[s]} (${sum(V, re, (z) => z.notes)} notes)`, each.map((k) => q(k).toFixed(2) + judge(k, k <= TODAY || q(k) <= q(0), `B ${WHO[s]}`))); }
console.log("\nC. points over the page: at most two thirds of today's");
for (const [what, re] of [["a machine takes over the user's note", /^a machine starts/], ["somebody else's long hum right after it", /^somebody else's long hum/]]) line(what, each.map((k) => { const q = points(re, k, [0, 1]); if (k) costs[k].push(q); return q.toFixed(2) + judge(k, k <= TODAY || q <= (2 / 3) * points(re, TODAY, [0, 1]), `C ${what}`); }));
console.log("\nD. nobody has talked, points over the page at -26 / -36 / -46: at most 6 at every level; somebody else who hums across the room at most 20");
for (const g of Object.keys(D).filter((k) => /^nobody/.test(k)).sort()) line(`${g} (${(D[g].m[0] / 4800).toFixed(0)} min)`, each.map((k) => { const re = new RegExp(`^${g}$`), q = [0, 1, 2].map((l) => (k ? points(re, k, [l]) : (100 * D[g].drawn[l][0]) / D[g].m[l])); if (k) costs[k].push((q[0] + q[1]) / 2); return q.map((x) => x.toFixed(1)).join(" / ") + judge(k, k <= TODAY || Math.max(...q) <= (/hums across/.test(g) ? 20 : 6), `D ${g}`); }));
console.log("\nreported: right values lost, % at -26 / -36 / -46; [values an octave off, %]; (notes that come and go, %)");
for (const [k, z] of Object.entries(V).sort()) { const [g, s] = k.split("|"); line(`${g}, ${WHO[s]} [${z.octave.map((o, l) => ((100 * o) / (z.n[l] + o)).toFixed(1))[0]}] (${z.notes})`, each.map((x) => z.lost.map((q, l) => ((100 * q[x]) / z.n[l]).toFixed(0)).join("/") + ` (${((100 * z.often[x]) / z.notes).toFixed(1)})`)); }
for (const [g, z] of Object.entries(D).sort()) line(`${g} (${(z.m[0] / 4800).toFixed(0)} min)`, each.map((k) => [0, 1, 2].map((l) => ((100 * (z.drawn[l][k] - (k ? z.drawn[l][0] : 0))) / z.m[l]).toFixed(1)).join("/")));
console.log(""); const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length; names.forEach((x, k) => { if (k) console.log(`[${x}] ${JSON.stringify(SECOND[x])}: mean share ${mean(share[k]).toFixed(3)}, mean of the points of C and D ${mean(costs[k]).toFixed(2)}; limits missed: ${k === TODAY ? "(not judged)" : bad[k].join("; ") || "none"}`); });
if (arg.out) writeFileSync(arg.out, JSON.stringify({ names, V, D, share, costs, bad }, (k, v) => (ArrayBuffer.isView(v) ? [...v] : v)));
