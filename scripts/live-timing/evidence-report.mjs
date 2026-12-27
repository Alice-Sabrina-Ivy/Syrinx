// evidence-report.mjs <evidence jsonl ...> -- the bars of part B (measurements/live-timing-prereg-2026-12-15.md)
import { readFileSync } from "node:fs";
const R = process.argv.slice(2).flatMap((f) => readFileSync(f, "utf8").trim().split("\n").map((l) => JSON.parse(l)));
const q = (v, p) => { const a = v.filter(Number.isFinite).sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.max(0, Math.ceil(p * a.length) - 1))] : NaN; };
const arms = Object.keys(R[0].arms), f = (x, d = 3) => (Number.isFinite(x) ? x.toFixed(d) : "-");
const read = R.filter((r) => r.kind === "asread" && r.cond === "read"), noisy = R.filter((r) => r.kind === "asread" && r.cond === "steep12"), pause = R.filter((r) => r.kind === "pause");
console.log(`${new Set(R.map((r) => r.speaker)).size} readers, ${pause.length} pauses (${pause.filter((p) => !p.beforeEnd).length} came after the start was complete), ${R.filter((r) => r.kind === "nopause").length} without room for one`);
for (const n of arms) {
  console.log(`\n== ${n}`);
  for (const sex of ["f", "m"]) {
    const P = pause.filter((p) => p.sex === sex), d = P.map((p) => Math.abs(p.arms[n].d ?? NaN)), A = read.filter((r) => r.sex === sex), a = (g) => A.map((r) => r.arms[n][g]);
    const long = P.filter((p) => p.sec >= 15), short = P.filter((p) => p.sec < 10);
    const err = A.map((r) => Math.abs(r.arms[n].startU - r.long)), sum = (L, g) => L.reduce((s, r) => s + r.arms[n][g], 0), N = noisy.filter((r) => r.sex === sex);
    console.log([sex, `B1 start moved by a pause: median ${f(q(d, 0.5))} p95 ${f(q(d, 0.95))} max ${f(q(d, 1))} u`,
      `B2 settling after >= 15 s: ${long.filter((p) => p.arms[n].back === "settling").length}/${long.length}, live after min ${f(q(long.map((p) => p.arms[n].liveVoiced ?? NaN), 0), 2)} s voiced; after 6 s: ${short.filter((p) => p.arms[n].everSettling).length}/${short.length} settled`,
      `B3 |start - long run| p90 ${f(q(err, 0.9))} p50 ${f(q(err, 0.5))}, false words ${f(100 * sum(A, "wrong") / sum(A, "word"), 1)} %, first word ${f(q(a("first"), 0.5), 1)} s, complete ${f(q(a("done"), 0.5), 1)} s`,
      `B4 other fields differ ${sum(A, "fieldDiff") + sum(N, "fieldDiff")}`,
      `B5 more settling: as read ${f(100 * sum(A, "settling") / A.reduce((s, r) => s + r.posts, 0), 2)} %, soft in noise ${f(100 * sum(N, "settling") / N.reduce((s, r) => s + r.posts, 0), 2)} %`].join("\n   "));
  }
}
