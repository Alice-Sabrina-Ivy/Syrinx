// last-minute-lines-test.js — the lines kept for listening back after Mic off
// (src/components/lastMinuteLines.js) and how a resonance line is drawn
// (resonanceLine.js, shared with the live graph).
//
// Usage: node tests/audio/last-minute-lines-test.js

import { readFileSync } from "node:fs";
import { drawLastMinute, PAD } from "../../src/components/lastMinuteGraph.js";
import { createLastMinuteLines, fromHere, soundAt, stepped } from "../../src/components/lastMinuteLines.js";
import { drawResonanceLine } from "../../src/components/resonanceLine.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}${detail ? `  (${detail})` : ""}`); }
}

console.log("keeping both lines");
{
  let now = 0;
  const kept = createLastMinuteLines(() => now), graph = [], res = [];
  // 70 s: the pitch graph on its own clock (+5000), both graphs keep 15 s
  for (let t = 0; t <= 70000; t += 25) {
    now = t;
    graph.push({ time: 5000 + t, pitch: 100 + t / 1000, voiced: true });
    while (graph[0].time < 5000 + t - 15000) graph.shift();
    kept.addPitch(graph);
    if (t % 250 === 0) { res.push({ time: t, x: 0.5, opacity: 1 }); while (res[0].time < t - 15000) res.shift(); kept.addResonance(res); }
  }
  const { pitch, resonance, spanMs } = kept.lines();
  check("the last minute of each, every point once", spanMs === 60000 && pitch.length === 2401 && pitch.every((p, i) => p.time === -60000 + 25 * i) && resonance.length === 241, `${pitch.length} ${resonance.length} ${spanMs}`);
  check("both in ms before the end, whatever their clocks", pitch.at(-1).time === 0 && resonance.at(-1).time === 0 && pitch.at(-1).pitch === 170);
  check("copies: the kept points are not touched", graph.at(-1).time === 75000);
  graph.length = 0;
  kept.addPitch(graph); kept.addResonance([]);
  check("a graph that is emptied at Mic off takes nothing away", kept.lines().pitch.length === 2401);
  kept.setPlace(12.5);
  check("the place where one was listening is kept beside them (another tab takes the panel away)", kept.place() === 12.5);
  kept.clear();
  check("a new start begins empty, from its beginning", kept.lines().pitch.length === 0 && kept.lines().spanMs === 0 && kept.place() === 0);
  kept.addPitch([{ time: 10, pitch: 90, voiced: true }]);
  check("... on an earlier clock too", kept.lines().pitch.length === 1);
}

console.log("\nthe resonance line");
{
  const strokes = []; let sub = null;
  const ctx = { globalAlpha: 1, beginPath() { sub = []; }, moveTo(x, y) { sub.push([x, y]); }, lineTo(x, y) { sub.push([x, y]); }, stroke() { strokes.push({ sub, alpha: this.globalAlpha }); } };
  const p = (time, x, opacity = 1) => ({ time, x, opacity });
  drawResonanceLine(ctx, [p(0, 0.1), p(200, 0.2), p(400, 0.3, 0.5), p(600, 0.4, 0.5), p(800, null, null), p(1000, 0.5), p(1200, 0.6), p(2000, 0.7), p(2200, 0.8)], "c", { x: (t) => t, y: (f) => f, dpr: 1 });
  check("one path per opacity, from the last point of the one before; gaps and long pauses break it",
    JSON.stringify(strokes) === JSON.stringify([{ sub: [[0, 0.1], [200, 0.2]], alpha: 1 }, { sub: [[200, 0.2], [400, 0.3], [600, 0.4]], alpha: 0.5 }, { sub: [[1000, 0.5], [1200, 0.6]], alpha: 1 }, { sub: [[2000, 0.7], [2200, 0.8]], alpha: 1 }]) && ctx.globalAlpha === 1, JSON.stringify(strokes));
}

console.log("\nthe two graphs");
{
  const words = [], fills = [];
  const ctx = new Proxy({ measureText: () => ({ width: 40 }), fillText(t, x, y) { words.push({ t, x, y, align: this.textAlign }); }, fillRect(x, y, w, h) { fills.push({ x, y, w, h, style: this.fillStyle }); } }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  const size = (width, height) => {
    words.length = fills.length = 0;
    globalThis.window = { devicePixelRatio: 1 };
    const bands = { men: { x0: 0.2, x1: 0.5, xm: 0.35 }, women: { x0: 0.55, x1: 0.85, xm: 0.7 } };
    drawLastMinute({ getBoundingClientRect: () => ({ width, height }), getContext: () => ctx }, { pitch: [{ time: 0, pitch: 60, voiced: true }], resonance: [{ time: 0, x: 0.9, opacity: 1 }] }, 40000, { low: 165, high: 255 }, bands);
    const at = Object.fromEntries(words.map((w) => [w.t, w]));
    return { at, rule: fills.find((f) => f.x === 0 && f.w === width && f.h === 1), low: at["50"]?.y ?? Math.max(...words.filter((w) => /^\d+$/.test(w.t)).map((w) => w.y)) };
  };
  for (const [w, h] of [[300, 210], [1500, 380]]) {
    const { at, rule, low } = size(w, h);
    check(`${w} x ${h}: each has its name, over it, and a rule stands between them`, at["Pitch (Hz)"].y <= 4 && rule && rule.y > low && at.Resonance.y > rule.y && at.brighter.y > at.Resonance.y + 12);
    check("... the ends of the resonance are named, as in the live graph, the typical voices at the other side", at.brighter.y < at.darker.y && at.brighter.x < PAD.left && at.men.x > w - PAD.right && at.women.y < at.men.y && at.darker.y - at.brighter.y >= 30, `${at.darker.y - at.brighter.y} px`);
  }
}
{
  check("Play at the end begins again, anywhere else where one is", fromHere(39.95, 39.95) === 0 && fromHere(39.9, 39.95) === 0 && fromHere(12.3, 40) === 12.3);
  check("the sound is never moved to its very end (Firefox: Play did nothing after End, on a whole minute)", soundAt(60, 60) < 60 && fromHere(soundAt(60, 60) + 0.001, 60) === 0 && soundAt(12.3, 60) === 12.3 && soundAt(0.05, 0.05) === 0
    && !/currentTime = (?!soundAt\()/.test(readFileSync(new URL("../../src/components/LastMinute.jsx", import.meta.url), "utf8")));
  const walk = ["ArrowRight", "ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown"].reduce((a, k) => [...a, stepped(k, a.at(-1), 40)], [3.4]);
  check("an arrow key moves by a second, so what is read aloud changes with every press", walk.join() === "3.4,4,5,4,5,4,3,2,1,0" && stepped("ArrowRight", 39.98, 39.98) === 39.98 && stepped("End", 3, 40) === null, walk.join());
}

console.log("\nwhere it plays");
{
  const code = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n").replace(/\/\/[^\n]*/g, "");
  const app = code("App.jsx"), at = app.indexOf("<LastMinute "), idle = app.lastIndexOf("{off && ", at);
  check("only on the page without a microphone session", at > 0 && app.slice(idle, idle + 24) === '{off && activeTab !== "h' && app.includes('const off = status === "idle" || status === "error";') && app.split("<LastMinute ").length === 2);
  const files = ["components/LastMinute.jsx", "components/lastMinuteGraph.js", "components/lastMinuteLines.js", "components/useLastMinuteLines.js"].map(code).join("\n");
  check("from memory: no storage, no request, no download of its own", !/localStorage|indexedDB|\bdb\b|fetch\(|\.download/.test(files));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
