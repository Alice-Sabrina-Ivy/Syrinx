// ends.mjs — when does the page think a sentence is over? (measurements/training-first-visit-plan-2026-12-27.md, section 1.) The page's own rule (createEar and sentenceOver
// of src/training/mic.js) over what log.mjs wrote.
//   node scripts/training/first-visit/ends.mjs --set=<dir> --log=<dir> [--half=look|score] [--x=<another VOICE_S>] [--list]
import { existsSync, readFileSync } from "node:fs";
import { createEar, LONG_PAUSE_S, PAUSE_S, sentenceOver, VOICE_S } from "../../../src/training/mic.js";

if (process.argv.slice(2).some((a) => !/^--\w+(=.*)?$/.test(a))) { console.error("what is that? --name=value only"); process.exit(2); }
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("="))), read = (f) => JSON.parse(readFileSync(f, "utf8"));
const hopsOf = (id) => { const f = `${arg.log}/${id}.json`; return existsSync(f) ? read(f).hops.map(([t, heard, p, db, , v]) => ({ t, p, db, values: v.map(([at, hz, bad]) => ({ t: at, hz, regular: !bad })), voice: heard === 1 || v.length > 0 })) : null; };
const after = (P, X = VOICE_S) => ({ voicedS, pauseS }) => pauseS >= (voicedS >= X ? P : LONG_PAUSE_S);
const RULES = [["the page's", arg.x ? after(PAUSE_S, Number(arg.x)) : sentenceOver], ...[0.7, 0.9, 1.1, 1.3, 1.5].map((P) => [P.toFixed(1), after(P)])];
const pc = (a, b) => (b ? `${((100 * a) / b).toFixed(1)} %` : "-").padStart(7), q = (v, p) => { const s = v.toSorted((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };

const wanted = read(`${arg.set}/ends.json`).filter((r) => r.half === (arg.half ?? "look")), rows = wanted.map((r) => ({ ...r, hops: hopsOf(r.id) })).filter((r) => r.hops);
console.log(`${rows.length < wanted.length ? `ONLY ${rows.length} of ${wanted.length} streams have a log. ` : ""}${arg.half ?? "look"}: ${new Set(rows.map((r) => r.person)).size} people, ${rows.reduce((n, r) => n + r.parts.length, 0)} sentences. PAUSE_S ${PAUSE_S}, VOICE_S ${arg.x ?? VOICE_S}`);
for (const [name, over] of RULES) {
  for (const room of [0, 1, 2]) {
    const line = [];
    for (const sex of ["F", "M"]) {
      let n = 0, cut = 0, late = 0, never = 0; const lag = [], who = new Map();
      for (const r of rows) {
        if (r.sex !== sex || r.room !== room) continue;
        r.parts.forEach((p, i) => {
          const end = p.a + p.voiced, until = r.parts[i + 1]?.a ?? p.b + 3.1, ear = createEar({ maxS: 30, over }); let at = null;
          for (const h of r.hops) { if (h.t <= p.a - 0.6) continue; if (h.t >= until) break; if (ear.hear(h)) { at = h.t; break; } }
          n++; if (at === null) { never++; late++; return; }
          if (at < end) { cut++; who.set(r.person, (who.get(r.person) ?? 0) + 1); if (arg.list && name === "the page's") console.log(`   cut: ${r.id} part ${i}, ${(end - at).toFixed(2)} s early of ${p.voiced.toFixed(1)} s`); return; }
          lag.push(at - end); if (at - end > 1.5) late++;
        });
      }
      line.push(`${sex === "F" ? "women" : "men  "} n ${String(n).padStart(3)} cut ${pc(cut, n)} (${who.size} people) in time ${pc(n - cut - late, n - cut)} lag ${q(lag, 0.5).toFixed(2)} / ${q(lag, 0.95).toFixed(2)} never ${never}`);
    }
    console.log(name.padEnd(10), ["still", "desk ", "loud "][room], line.join("  |  "));
  }
}
if (existsSync(`${arg.set}/talk.json`)) { // free talk: no limit
  const talks = read(`${arg.set}/talk.json`).map((r) => ({ ...r, hops: hopsOf(r.id) })).filter((r) => r.hops);
  for (const [name, over] of RULES.slice(1)) { let n = 0, cut = 0; for (const r of talks) for (const p of r.parts) { const end = p.a + p.voiced, ear = createEar({ maxS: 60, over }); n++; for (const h of r.hops) if (h.t > p.a - 0.6 && ear.hear(h)) { if (h.t < end) cut++; break; } } console.log("free talk", name, `ended inside ${pc(cut, n)} of ${n} pieces`); }
  const need = talks.map((r) => { const ear = createEar({ maxS: 1e9, over: ({ voicedS }) => voicedS >= 20 }); const own = r.hops.filter((h) => r.parts.some((p) => h.t > p.a && h.t < p.b + 0.4)); for (const [i, h] of own.entries()) if (ear.hear(h)) return (i * 0.025); return NaN; });
  console.log("20 s of voice in free talk take", need.map((v) => v.toFixed(0)).join(" "), "s (the rests between the pieces left out)");
}
