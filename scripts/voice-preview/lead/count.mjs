// count.mjs — where the sentences of takes.mjs begin to play (lead.js, a rule that was not taken), against where they begin: how long it is still before them, and how often the beginning is cut.
//
//   node scripts/voice-preview/lead/count.mjs --takes=<folder>[,<folder>] [--rule=<module with leadOf>] [--worst=8] [--by=pack|sex|kind]
import { closeSync, openSync, readdirSync, readFileSync, readSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2))), { leadOf } = await import(pathToFileURL(resolve(arg.rule ?? join(import.meta.dirname, "lead.js"))).href), rate = 48000, all = [];
for (const dir of arg.takes.split(",")) for (const f of readdirSync(dir).filter((f) => /^takes-\d+\.json$/.test(f))) {
  const fd = openSync(join(dir, f.replace(".json", ".i16")), "r");
  for (const r of JSON.parse(readFileSync(join(dir, f), "utf8"))) {
    if (!r.n) { all.push(r); continue; }
    const b = Buffer.alloc(2 * r.n); readSync(fd, b, 0, b.length, 2 * r.start); const pcm = Float32Array.from({ length: r.n }, (_, i) => b.readInt16LE(2 * i) / 32768), lead = leadOf({ pcm, rate, from: r.from, pts: r.pts.map(([t, hz]) => ({ t, hz })) });
    all.push({ ...r, first: r.pts[0][0], lead, still: r.on - lead, still45: r.on45 === null ? null : r.on45 - lead, cuts: cuts(r, lead) });
  }
  closeSync(fd);
}
/** Does it begin in the middle of something that is heard in the clean recording, a breath or a sound: over -40 dB in the 10 ms before and the 10 after? (null: that recording is not still enough to say) */
function cuts(r, lead) { if (!r.clean || r.floor > -50) return null; const j = Math.round((lead - r.zero) * 100); return j > 0 && r.clean[j - 1] > -40 && r.clean[j] > -40; }
const q = (l, p) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.floor(p * (s.length - 1))] : NaN; }, two = (v) => v.toFixed(2).replace("0.", ".");
const rooms = [...new Set(all.map((r) => r.room))], by = arg.by ?? "sex";
console.log(`${new Set(all.map((r) => r.spk)).size} people, ${all.length} sentences; no take: ${all.filter((r) => !r.n).length}`);
for (const room of rooms) for (const g of [null, ...new Set(all.map((r) => r[by]))].filter((g, i, l) => l.indexOf(g) === i)) {
  const l = all.filter((r) => r.n && r.room === room && (g === null || r[by] === g)); if (!l.length) continue;
  const late = l.filter((r) => r.still < -0.005), l45 = l.filter((r) => r.still45 !== null), late45 = l45.filter((r) => r.still45 < -0.005);
  console.log(`${g === null ? `room ${room}` : `   ${g}`}: ${l.length}; still before it, s: until now ${two(q(l.map((r) => r.on), 0.5))} (nine of ten ${two(q(l.map((r) => r.on), 0.9))}), now ${two(q(l.map((r) => r.still), 0.5))} (${two(q(l.map((r) => r.still), 0.9))}) | too late: ${late.length}, by .03 s and more ${l.filter((r) => r.still < -0.03).length}, most ${two(Math.max(0, ...l.map((r) => -r.still)))} | the softer mark: ${late45.length} of ${l45.length}, by .03 s and more ${l45.filter((r) => r.still45 < -0.03).length}, most ${two(Math.max(0, ...l45.map((r) => -r.still45)))} | in the middle of something: ${l.filter((r) => r.cuts).length} of ${l.filter((r) => r.cuts !== undefined && r.cuts !== null).length}`);
}
for (const r of all.filter((r) => r.n).sort((a, b) => a.still - b.still).slice(0, Number(arg.worst ?? 8))) console.log(`   worst: ${r.room} ${r.key}: begins at ${two(r.on)}, plays from ${two(r.lead)}, first pitch ${two(r.first)}`);
