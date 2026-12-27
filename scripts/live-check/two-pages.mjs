// two-pages.mjs — two pages after the same exam (run.mjs), side by side in the words a user would use. Reads the recordings both runs kept; no browser.
// Stricter than the exam's own table: a pitch is right within ONE semitone, and every voiced moment counts, also one that a chart cannot show.
//   node scripts/live-check/two-pages.mjs --scenes=<scenes> --a=<folder of one run> --b=<folder of the other> [--names=live,new]
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { afterSwitch, drawnLine, falseLine, median, range, scorePart, st, together, whenHeard } from "./score.mjs";
import { lateness, MOST_LATE_MS } from "./marks.mjs";
import { readWav } from "./wav.mjs";

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d ?? ""}`).split("=").slice(1).join("=");
const [scenes, a, b] = ["scenes", "a", "b"].map((k) => arg(k)), names = arg("names", "a,b").split(",");
if (!scenes || !a || !b) { console.error("needs --scenes, --a and --b (two --out folders of run.mjs)"); process.exit(2); }

const raw = (dir) => path.join(dir, "raw"), idsOf = (dir) => readdirSync(raw(dir)).filter((f) => f.endsWith(".json.gz")).map((f) => f.slice(0, -8));
const ids = idsOf(a).filter((id) => idsOf(b).includes(id)); // only what both pages were asked
const load = (dir, id) => ({ scene: JSON.parse(readFileSync(path.join(scenes, `${id}.json`), "utf8")), data: JSON.parse(gunzipSync(readFileSync(path.join(raw(dir), `${id}.json.gz`))).toString("utf8")).data, wav: readWav(readFileSync(path.join(scenes, `${id}.wav`))).x });

function read(dir) {
  const held = existsSync(path.join(raw(dir), "held.json.gz")) ? load(dir, "held") : null, late = held ? lateness(held.scene, held.data, held.wav) : null, shift = Math.max(0, Math.min(MOST_LATE_MS, late ?? 0));
  const out = { late, parts: [], quiet: [], switches: [], lost: [] };
  for (const id of ids) {
    const { scene, data, wav } = load(dir, id), T = scene.truth, H = whenHeard(data, wav, scene.rate), page = (i) => H.heard(i / 100) + shift, line = drawnLine(data.full.pitch, data.colors) ?? { at: () => null, nodes: [], low: 50, high: 400 }, looks = together(data, data.full.pitch.length ? line : null);
    if (H.lostMs === null || H.lostMs > 20) out.lost.push(`${id} ${H.lostMs} ms`);
    scene.parts.forEach((p, k) => {
      const inside = looks.filter((l) => l.t >= H.heard(p.a) && l.t < H.heard(p.b));
      if (!p.voice) { const q = falseLine(scene, line, page, p), later = inside.filter((l) => l.t >= H.heard(p.a + 1.5)); out.quiet.push({ sound: p.sound, s: q.s, on: q.on, looks: later.length, number: later.filter((l) => l.number !== null).length, stands: later.filter((l) => l.u !== null).length }); return; } // the number and the marker stay for a moment after the voice
      const c = { n: 0, right: 0, wrong: 0, none: 0, looks: 0, stands: 0, asked: 0, numbers: 0, numberRight: 0 };
      for (const i of range(p)) if (T[i] > 0) { const v = line.at(page(i)); c.n++; c[!v || v.grey ? "none" : Math.abs(st(v.hz, T[i])) <= 1 ? "right" : "wrong"]++; }
      for (const l of inside) {
        const i = Math.round((l.t - H.heard(p.a)) / 10 + p.a * 100); if (!T.slice(Math.max(0, i - 30), i + 31).some((t) => t > 0)) continue; // between two sentences
        c.looks++; if (l.u !== null) c.stands++;
        const last = T.slice(Math.max(Math.round(p.a * 100), i - 150), i + 1).filter((t) => t > 0); if (i < p.a * 100 + 150 || last.length < 30) continue; // the number is the middle of the last 1.5 s
        c.asked++; if (l.number !== null) { c.numbers++; if (Math.abs(st(l.number, median(last))) <= 1) c.numberRight++; }
      }
      const { jumps, drops } = scorePart(scene, line, page, p); out.parts.push({ ...p, ...c, jumps, drops });
      const was = scene.parts.slice(0, k).findLast((q) => q.voice); if (was && p.tag === "switch" && was.person === p.person && was.voice !== p.voice) { const s = afterSwitch(scene, line, H.heard, page, looks, was, p); out.switches.push({ sex: p.sex, number: s.number, half: s.half }); }
    });
  }
  return out;
}

const VOICES = [["Ordinary", (p) => ["plain", "clean"].includes(p.tag)], ["Deep, acted", (p) => p.tag === "switch" && p.voice === "deep"], ["Light, acted", (p) => p.tag === "switch" && p.voice === "light"], ["Creak, real", (p) => p.tag === "real"], ["Creak, simulated", (p) => ["doubled", "fry"].includes(p.tag) || (p.tag === "turn" && p.voice === "creak")], ["Soft and thin", (p) => p.tag === "flute"],
  ["Poor microphone, hum", (p) => /^(webcam|hum)/.test(p.tag ?? "")], ["Over a video", (p) => /^over/.test(p.tag ?? "")], ["Held notes, glides", (p) => p.voice === "held"]];
const WHO = { F: "women", M: "men", T: "teachers" }, A = read(a), B = read(b), sum = (v, k) => v.reduce((s, p) => s + p[k], 0), fmt = (v, d = 0) => (v === Infinity ? "never" : Number.isFinite(v) ? v.toFixed(d) : "–"), two = (f, d) => `${fmt(f(A), d)} → ${fmt(f(B), d)}`, of = (v, k, n) => (100 * sum(v, k)) / sum(v, n);
console.log(`${names[0]} → ${names[1]}; ${ids.length} scenes. The line lies behind the sound by ${fmt(A.late)} → ${fmt(B.late)} ms.${[A, B].map((x, i) => (x.lost.length ? ` Sound lost, ${names[i]}: ${x.lost.join(", ")}.` : "")).join("")}\n`);
console.log("| voice | | min | right % | wrong line % | no line % | jumps / min | drops / min | number right % | no number % | resonance stands % |\n|---|---|---|---|---|---|---|---|---|---|---|");
for (const [voice, is] of VOICES) for (const [sex, who] of Object.entries(WHO)) {
  const V = (x) => x.parts.filter((p) => is(p) && p.sex === sex), min = (x) => sum(V(x), "n") / 6000; if (!V(A).length) continue;
  console.log(`| ${voice} | ${who} | ${fmt(min(A), 1)} | ${two((x) => of(V(x), "right", "n"))} | ${two((x) => of(V(x), "wrong", "n"))} | ${two((x) => of(V(x), "none", "n"))} | ${two((x) => sum(V(x), "jumps") / min(x))} | ${two((x) => sum(V(x), "drops") / min(x), 1)} | ${two((x) => of(V(x), "numberRight", "asked"))} | ${two((x) => 100 - of(V(x), "numbers", "asked"))} | ${two((x) => of(V(x), "stands", "looks"))} |`);
}
console.log("\n| after a change of voice, s: middle / slowest (n) | | |\n|---|---|---|");
const times = (x, sex, key) => { const v = x.switches.filter((s) => s.sex === sex).map((s) => s[key]).filter((s) => s !== null).sort((p, q) => p - q); return v.length ? `${fmt(v[(v.length - 1) >> 1], 2)} / ${fmt(v.at(-1), 2)} (${v.length})` : "–"; };
for (const [key, what] of [["number", "number right"], ["half", "resonance halfway"]]) for (const [sex, who] of Object.entries(WHO)) if (A.switches.some((s) => s.sex === sex)) console.log(`| ${what}, ${who} | ${times(A, sex, key)} | ${times(B, sex, key)} |`);
console.log("\n| nobody speaks | line, s / min | number there % | resonance stands % |\n|---|---|---|---|");
for (const sound of [...new Set(A.quiet.map((q) => q.sound))]) { const Q = (x) => x.quiet.filter((q) => q.sound === sound); console.log(`| ${sound} | ${two((x) => (60 * sum(Q(x), "on")) / sum(Q(x), "s"), 1)} | ${two((x) => of(Q(x), "number", "looks"))} | ${two((x) => of(Q(x), "stands", "looks"))} |`); }
