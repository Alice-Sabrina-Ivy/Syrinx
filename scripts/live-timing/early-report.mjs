// early-report.mjs <dir of early-replay jsons> -- the bars of measurements/early-tip-prereg-2026-12-15.md
import { readFileSync, readdirSync } from "node:fs";
const dir = process.argv[2], p = (a, b, d = 2) => (b ? (100 * a / b).toFixed(d) : "-");
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) for (const [sex, g] of Object.entries(JSON.parse(readFileSync(`${dir}/${f}`, "utf8")))) {
  const s = Object.values(g.sched), sum = (k) => s.reduce((a, x) => a + x[k], 0), worst = Math.max(...s.map((x) => 100 * x.broken / Math.max(1, x.tips)));
  console.log(`${f.slice(0, -5)} ${sex}: ${g.files} files | E1 early ${g.early}, wrong ${g.wrong} (${p(g.wrong, g.early, 3)} %, hum filter on at ${g.wrongLines}) | voiced posts known early ${p(g.earlyOfVoiced, g.voiced)} %`
    + ` | E2 posts differ ${g.postDiff} of ${g.posts}, display ${g.displayDiff}; ${g.late ?? 0} frames without their own post, points unlike an on-time run ${g.lateWithout ?? 0} -> ${g.lateWith ?? 0} | E3 tips ${sum("tips")}, not kept ${sum("broken")} (${p(sum("broken"), sum("tips"), 3)} %, worst schedule ${worst.toFixed(3)} %), then nothing drawn ${sum("unpainted")}; next post late ${sum("lateNext")}, voice gate closed ${sum("hidden")}, even schedule ${g.sched.even.broken}`
    + ` | E4 drawn a hop early ${p(sum("ahead"), sum("painted"))} % (even ${p(g.sched.even.ahead, g.sched.even.painted)}), mean gain ${(25 * sum("ahead") / sum("painted")).toFixed(1)} ms; of the points from a new detection ${p(sum("ahead"), sum("fresh"))} %, ${(25 * sum("ahead") / sum("fresh")).toFixed(1)} ms`
    + ` | E5 step p95/p99/p99.9 with ${[g.steps.with.p95, g.steps.with.p99, g.steps.with.p999].map((x) => x.toFixed(2)).join("/")} without ${[g.steps.without.p95, g.steps.without.p99, g.steps.without.p999].map((x) => x.toFixed(2)).join("/")}`);
}
