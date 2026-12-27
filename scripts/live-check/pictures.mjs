// pictures.mjs — for the eyes: every scene as one sheet (true pitch as dots, the drawn line over it, the number and the resonance marker below), and the
// worst moments with the page's own picture beside them.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chrome } from "./browser.mjs";
import { drawnLine, STEP, together, whenHeard } from "./score.mjs";

const W = 1200, H = 190, Y = (hz) => H - 8 - ((Math.log2(hz) - Math.log2(33)) / Math.log2(450 / 33)) * (H - 16);
/** seconds a … b of a scene as SVG */
function strip({ scene, line, heard, shift, looks }, a, b) {
  const X = (s) => 40 + ((s - a) / (b - a)) * (W - 50), o = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + 64}" style="background:#111;display:block;font:11px system-ui">`];
  for (const h of [35, 50, 75, 100, 150, 200, 300, 400]) o.push(`<line x1="40" x2="${W - 10}" y1="${Y(h)}" y2="${Y(h)}" stroke="#2c2c2c"/><text x="34" y="${Y(h) + 4}" fill="#999" text-anchor="end">${h}</text>`);
  for (let s = Math.ceil(a); s <= b; s++) o.push(`<line x1="${X(s)}" x2="${X(s)}" y1="${H}" y2="${H + (s % 5 ? 3 : 7)}" stroke="#777"/>${s % 5 ? "" : `<text x="${X(s)}" y="${H + 18}" fill="#999" text-anchor="middle">${s} s</text>`}`);
  for (const p of scene.parts) if (p.b > a && p.a < b && p.name !== "room") o.push(`<rect x="${X(Math.max(a, p.a))}" y="0" width="${X(Math.min(b, p.b)) - X(Math.max(a, p.a))}" height="${H}" fill="${p.voice ? "#ffffff0a" : "#ff50501a"}"/><text x="${X(Math.max(a, p.a)) + 4}" y="12" fill="#ccc">${p.name}</text>`);
  const dots = { t: [], o: [] }; for (let i = Math.max(0, Math.floor(a * 100)); i < Math.min(scene.truth.length, b * 100); i++) { if (scene.truth[i] > 0) dots.t.push(`M${X(i / 100).toFixed(1)} ${Y(scene.truth[i]).toFixed(1)}h.1`); if (scene.other[i] > 0) dots.o.push(`M${X(i / 100).toFixed(1)} ${Y(scene.other[i]).toFixed(1)}h.1`); }
  o.push(`<path d="${dots.o.join("")}" stroke="#4c8dff" stroke-width="2.5" stroke-linecap="round" opacity=".6"/><path d="${dots.t.join("")}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>`);
  if (line.t0 !== undefined) for (const [faint, color] of [[true, "#ffb02066"], [false, "#ff9020"]]) { let d = "", on = false; for (let s = a; s < b; s += STEP / 1000) { const v = line.at(heard(s) + shift), use = v && v.a < 0.9 === faint; if (use) d += `${on ? "L" : "M"}${X(s).toFixed(1)} ${Y(Math.max(34, v.hz)).toFixed(1)}`; on = use; } o.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="1.6"/>`); }
  const t0 = heard(a), t1 = heard(b), at = (t) => 40 + ((t - t0) / (t1 - t0)) * (W - 50); let num = "", res = "", dome = "", was = null; const U = (u) => H + 58 - ((u + 1) / 3.2) * 34;
  for (const l of looks) { if (l.t < t0 || l.t > t1) continue; if (l.number !== null) num += `M${at(l.t).toFixed(1)} ${Y(Math.max(34, l.number)).toFixed(1)}h2`; if (l.uAny !== null && l.uAny !== undefined) res += `<rect x="${at(l.t).toFixed(1)}" y="${U(l.uAny).toFixed(1)}" width="2" height="2" fill="${l.u === null ? "#7a6fa8" : "#c4b5fd"}"/>`; if (l.dome !== was) { dome += `<text x="${at(l.t).toFixed(1)}" y="${H + 32}" fill="#8d8">${l.dome ?? "|"}</text>`; was = l.dome; } }
  o.push(`<path d="${num}" stroke="#3ddc84" stroke-width="1.5"/>${res}${dome}<text x="34" y="${H + 48}" fill="#c4b5fd" text-anchor="end">res.</text></svg>`); return o.join("");
}
const LEGEND = `<p style="font:12px system-ui;color:#bbb;margin:4px 0 8px">white: true pitch · blue: a voice that is not the user's · orange: the drawn line (pale: its faint links) · green: the number · below: resonance marker (pale: dimmed) and what the guess says</p>`;

export async function drawPictures({ out, marks, late, got, scenes, wav, shots = false }) {
  const dir = path.join(out, "pictures"); mkdirSync(dir, { recursive: true }); for (const f of readdirSync(dir)) rmSync(path.join(dir, f)); const c = await chrome();
  try {
    const page = await c.b.newPage(), save = async (html, name) => { await page.setContent(`<body style="margin:0;padding:10px;background:#1b1b1b;width:${W}px">${html}</body>`); await (await page.$("body")).screenshot({ path: path.join(dir, name), type: "jpeg", quality: 85 }); }, worst = [];
    for (const m of marks) {
      const scene = scenes[m.id], data = got[m.id].data, { heard } = whenHeard(data, wav(m.id), scene.rate), drawn = drawnLine(data.full.pitch, data.colors), S = { scene, line: drawn ?? { at: () => null }, heard, shift: Math.max(0, Math.min(150, late)), looks: together(data, drawn) }; let html = LEGEND;
      for (let a = 0; a < scene.seconds; a += 20) html += strip(S, a, Math.min(a + 20, scene.seconds + 20 - (scene.seconds % 20 || 20))); await save(html, `scene-${m.id}.jpg`);
      if (shots) for (const [t, b] of got[m.id].shots) writeFileSync(path.join(dir, `page-${String(Math.round((t - heard(0)) / 1000)).padStart(3, "0")}s.jpg`), Buffer.from(b, "base64"));
      for (const b of m.bad) worst.push({ ...b, S, id: m.id, shots: got[m.id].shots });
    }
    worst.sort((p, q) => q.v - p.v); const seen = {}; let n = 0;
    for (const w of worst) { if (n >= 10 || (seen[w.id] = (seen[w.id] ?? 0) + 1) > 2) continue; n++; const shot = w.shots.find(([t]) => t >= w.at) ?? w.shots.at(-1); await save(`<h3 style="font:16px system-ui;color:#eee;margin:0">${w.id}, seconds ${w.s} to ${w.s + 3}</h3>${LEGEND}${strip(w.S, Math.max(0, w.s - 4), w.s + 7)}<img style="width:${W - 20}px;margin-top:8px" src="data:image/jpeg;base64,${shot[1]}">`, `worst-${String(n).padStart(2, "0")}-${w.id}-${w.s}s.jpg`); }
  } finally { await c.close(); }
}
