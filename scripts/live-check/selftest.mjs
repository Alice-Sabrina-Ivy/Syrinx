// selftest.mjs — does the exam give the marks it should? The page's pitch worker is replaced by one that reads out the known pitch: right, halved, silent,
// half a second late, or 120 Hz all the time (fake-pitch-worker.js). Needs a page whose workers it can replace, so --dist, not --url:
//   node scripts/live-check/selftest.mjs --scenes=<folder> --dist=<built page> --out=<folder> [--side=3]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { sleep } from "./browser.mjs";
import { lateness, mark, markdown, MOST_LATE_MS, table } from "./marks.mjs";
import { add, judge, median, range, share, tally } from "./score.mjs";
import { CACHE, pageOf, play, prepared, readScene, sounds, together } from "./run.mjs";
import { readWav } from "./wav.mjs";

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const dir = path.resolve(arg("scenes")), out = path.resolve(arg("out")), got = {}; mkdirSync(out, { recursive: true });
const FAKE = "/Syrinx/fake-pitch-worker.js";
const pg = await pageOf({ dist: arg("dist"), extra: (u) => (u === FAKE ? path.join(import.meta.dirname, "fake-pitch-worker.js") : null) }), snd = await sounds(dir), profile = await prepared(pg.url, CACHE);

/** The wrapped canvas calls against the picture itself: where one line passes a column, the middle of the coloured pixels and the height the calls give.
 *  Seen in every such column; compared where the line is flat for 4 px to either side (in a bend a thick line's middle is not its path). */
const pixels = async (page) => {
  await page.evaluate(() => { window.__live.wantFull = true; }); await sleep(400);
  return page.evaluate(async () => {
    const F = window.__live.full.pitch.findLast((f) => f.png); if (!F) return null;
    const img = new Image(); img.src = F.png; await img.decode();
    const c = document.createElement("canvas"); c.width = F.w; c.height = F.h; const x = c.getContext("2d"); x.drawImage(img, 0, 0); const D = x.getImageData(0, 0, F.w, F.h).data;
    const S = F.lines.flatMap(({ a, p }) => { const o = []; for (let i = 3; i < p.length; i += 3) if (!p[i + 2] && a > 0.9) o.push([p[i - 3], p[i - 2], p[i], p[i + 1]]); return o; }), off = [], [l, , w] = F.clip; let unseen = 0, columns = 0;
    for (let X = Math.ceil(l) + 3; X < l + w - 14; X++) {
      const at = S.filter((s) => s[0] <= X + 0.5 && s[2] > X + 0.5); if (at.length !== 1) continue;
      const [x0, y0, x1, y1] = at[0], y = y0 + ((y1 - y0) * (X + 0.5 - x0)) / (x1 - x0), near = S.filter((s) => s[2] >= X - 4 && s[0] <= X + 5).flatMap((s) => [s[1], s[3]]); let s = 0, m = 0;
      for (let q = Math.max(0, Math.floor(y) - 9); q < Math.min(F.h, y + 9); q++) { const k = 4 * (q * F.w + X), v = [D[k], D[k + 1], D[k + 2]], col = Math.max(...v) - Math.min(...v), g = D[k + 3] > 60 && col > 45 ? col : 0; s += g; m += g * (q + 0.5); }
      columns++; if (!s) unseen++; else if (Math.max(...near) - Math.min(...near) < 3) off.push(m / s - y);
    }
    return { columns, unseen, off };
  });
};

const RUNS = [["right", "held"], ["late", "held"], ["right", "teachers"], ["late", "teachers"], ["right", "at44-men"], ["half", "at44-men"], ["silent", "at44-men"], ["right", "quiet"], ["always", "quiet"]];
await together(RUNS.map(([mode, id]) => async () => {
  const scene = readScene(dir, id), r = await play({ url: pg.url, scene, feed: snd.of(id), profile, fake: { url: FAKE, mode, scene: snd.base + id }, extra: mode === "right" && id === "held" ? pixels : null });
  got[`${mode} ${id}`] = { r, scene, wav: readWav(readFileSync(path.join(dir, `${id}.wav`))).x }; console.log(`  ${mode} ${id}: PC ${r.load} % busy`);
}), Number(arg("side", 3)));
pg.close(); snd.close();

const late = Object.fromEntries(["right", "late"].map((m) => { const { r, scene, wav } = got[`${m} held`]; return [m, lateness(scene, r.data, wav)]; }));
const M = Object.fromEntries(Object.entries(got).map(([k, g]) => [k, mark(g.scene, g.r, g.wav, late[k.split(" ")[0]] ?? late.right)]));
let bad = 0; const check = (what, value, low, high) => { const ok = typeof value === "number" && value >= low && value <= high; if (!ok) bad++; console.log(`${ok ? "PASS" : "FAIL"}  ${what}: ${typeof value === "number" ? +value.toFixed(2) : value}  (expected ${+low.toFixed(2)} to ${+high.toFixed(2)})`); };
const all = (k) => M[k].parts.filter((p) => p.voice).reduce((t, p) => add(t, p.all), tally()), pc = (k, w) => share(all(k), w);
const quiet = (k) => M[k].parts.filter((p) => !p.voice).reduce((s, p) => [s[0] + p.false.s, s[1] + p.false.on], [0, 0]);
const changes = (k, w) => M[k].switches.map((s) => s[w]), firsts = (k) => M[k].parts.map((p) => p.first).filter((v) => typeof v === "number"), apart = (a, b) => median(a.map((v, i) => b[i] - v));
/** what a detector must get that shows make(truth of `ago` ms before): the share of moments the exam should call `which`, from the truth alone */
const due = (k, which, ago, make, only = () => true) => { const { scene: s } = got[k], T = s.truth; let n = 0, hit = 0; for (const p of s.parts) if (p.voice) for (const i of range(p)) { if (!(T[i] > 0) || T[i] > 400 || !only(T[i])) continue; n++; const v = T[i - Math.round(ago / 10)]; if (judge(v > 0 && v <= 400 ? Math.max(50, make(v)) : null, T[i], s.kind[i]) === which) hit++; } return (100 * hit) / n; };

for (const k in M) check(`${k}: sound lost, ms`, M[k].lostMs, 0, 5);
const px = got["right held"].r.more; console.log(`      the canvas calls against the pixels: ${px?.columns} columns, ${px?.off.length} of them flat`);
check("calls against pixels: columns with a line in which no pixel shows it", px?.unseen, 0, 0); check("calls against pixels: middle distance, px", median(px?.off ?? []), -0.3, 0.3);
check("calls against pixels: 90 % lie within, px", [...(px?.off ?? [99])].map(Math.abs).sort((a, b) => a - b)[Math.floor(0.9 * (px?.off.length ?? 1))], 0, 0.6);
check("right: held notes and slides, right %", pc("right held", "right"), 97, 100); check("right: speech, creak, changes at 44.1 kHz, right %", pc("right at44-men", "right"), 95, 100); check("right: changes of voice, right %", pc("right teachers", "right"), 96, 100);
check("right: drops", all("right at44-men").drops + all("right teachers").drops, 0, 0); check("right: seconds of line in silence and noise", quiet("right quiet")[1], 0, 0.1); check("right: over 150 Hz in the deep voice, moments", all("right at44-men").over, 0, 2);
// the page's number is the middle of the last 1.5 s: even a perfect detector's comes late, and the exam has to say so
check("right: number after a change, middle, s", median(changes("right teachers", "number")), 0.3, 1.5); check("right: line after a change, middle, s", median(changes("right teachers", "line")), 0, 0.05);
check("half: an octave low %", pc("half at44-men", "half"), due("half at44-men", "half", 0, (v) => v / 2) - 8, 100); check("half: right %", pc("half at44-men", "right"), 0, due("half at44-men", "right", 0, (v) => v / 2) + 2);
check("silent: nothing drawn %", pc("silent at44-men", "none"), 100, 100); check("silent: numbers right after a change", changes("silent at44-men", "number").filter((v) => v !== Infinity).length, 0, 0); check("silent: first points", firsts("silent at44-men").filter((v) => v !== Infinity).length, 0, 0);
const more = late.late - late.right, left = late.late - MOST_LATE_MS; check("late: the line lies later than the right one's by, ms", more, 470, 530);
for (const k of ["held", "teachers"]) { const v = due(`late ${k}`, "right", left, (x) => x); check(`late: ${k}, right %`, pc(`late ${k}`, "right"), v - 4, v + 4); }
check("late: line after a change later by (150 ms of it made good), s", apart(changes("right teachers", "line"), changes("late teachers", "line")), 0.35, 0.8);
// the page writes its number 5 times a second: half a second, 0.2 s to either side, and a look every 0.05 s
check("late: number after a change later by, s", apart(changes("right teachers", "number"), changes("late teachers", "number")), 0.25, 0.75);

// the first voice of the scene only: between the others lie 0.3 s, and there the late line still draws the voice before
check("late: first point after a pause later by, s", firsts("late teachers")[0] - firsts("right teachers")[0], 0.35, 0.65);
const q = quiet("always quiet"); check("always 120 Hz: share of the silence with a line, %", (100 * q[1]) / q[0], 97, 100);
for (const m of ["right", "half", "silent", "late", "always"]) writeFileSync(path.join(out, `${m}.md`), markdown(table(Object.entries(M).filter(([k]) => k.startsWith(`${m} `)).map(([, v]) => v), { late: late[m] ?? late.right }), [`# Fake detector: ${m}`]) + "\n");
writeFileSync(path.join(out, "marks.json"), JSON.stringify(M)); console.log(bad ? `${bad} FAILED` : "all as expected"); process.exit(bad ? 1 : 0);
