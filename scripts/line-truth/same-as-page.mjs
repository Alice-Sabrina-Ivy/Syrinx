// same-as-page.mjs — is the line of session.mjs the one the built page draws? The exam's recordings of the page (scripts/live-check/run.mjs --out=<exam>) against session.mjs over the
// same scenes, moment by moment, and with the exam's own scores.
//   node scripts/line-truth/same-as-page.mjs --scenes=<exam scenes> --exam=<exam out> --session=<session out> --style=new|live [--only=a,b]
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { drawnLine, range, scorePart, share, whenHeard, add, tally } from "../live-check/score.mjs";
import { readWav } from "../live-check/wav.mjs";
import { lineOf, quantile, st, STYLES } from "./lib.mjs";
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), only = arg.only?.split(","), sum = {};
for (const f of readdirSync(path.join(arg.exam, "raw"))) {
  const id = f.replace(".json.gz", ""), s = path.join(arg.session, `${id}.json`); if (!existsSync(s) || (only && !only.includes(id))) continue;
  const scene = JSON.parse(readFileSync(path.join(arg.scenes, `${id}.json`), "utf8")), run = JSON.parse(gunzipSync(readFileSync(path.join(arg.exam, "raw", f))).toString()), H = whenHeard(run.data, readWav(readFileSync(path.join(arg.scenes, `${id}.wav`))).x, scene.rate);
  const page = drawnLine(run.data.full.pitch, run.data.colors), mine = lineOf(JSON.parse(readFileSync(s, "utf8")).points, STYLES[arg.style]), I = Array.from({ length: scene.truth.length - 60 }, (_, i) => i + 30), heard = I.map((i) => H.heard(i / 100));
  const differ = (late) => { let both = 0, same = 0, onlyPage = 0, onlyMine = 0, neither = 0; const far = []; I.forEach((i, k) => { const p = page.at(heard[k] + late), m = mine.at(10 * i); if (p && m) { both++; const d = Math.abs(st(p.hz, m.hz)); far.push(d); if (d < 0.5) same++; } else if (p) onlyPage++; else if (m) onlyMine++; else neither++; }); return { late, both, same, onlyPage, onlyMine, neither, far }; };
  let best = null; for (let d = -60; d <= 200; d += 5) { const x = differ(d); if (!best || x.same > best.same) best = x; }
  // the exam's scores for both, each at its own lateness
  const P = tally(), Q = tally(); for (const p of scene.parts.filter((p) => p.voice)) { add(P, scorePart(scene, page, (i) => H.heard(i / 100) + best.late + 85, p)); add(Q, scorePart(scene, mine, (i) => 10 * i + 85, p)); }
  const n = best.both + best.onlyPage + best.onlyMine; for (const [k, v] of Object.entries({ both: best.both, same: best.same, onlyPage: best.onlyPage, onlyMine: best.onlyMine })) sum[k] = (sum[k] ?? 0) + v;
  const w = (t) => `right ${share(t, "right").toFixed(1)} none ${share(t, "none").toFixed(1)} jumps ${t.jumps} drops ${t.drops} holes ${t.holes}`;
  console.log(id.padEnd(14), `the page's line lies ${best.late} ms later than the session's; lost ${H.lostMs} ms; of ${n} moments with a line: both ${((100 * best.both) / n).toFixed(1)} %, within half a semitone ${((100 * best.same) / best.both).toFixed(2)} % (99 of 100 within ${quantile(best.far, 0.99).toFixed(2)} st), page only ${best.onlyPage}, session only ${best.onlyMine}`); console.log(" ".repeat(14), "page:", w(P), "| session:", w(Q));
}
const n = sum.both + sum.onlyPage + sum.onlyMine; console.log("all", `both ${((100 * sum.both) / n).toFixed(2)} %, of these the same ${((100 * sum.same) / sum.both).toFixed(2)} %, n ${n}`);
