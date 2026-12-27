// lib.mjs — what the two rules' scorers share: the streams of sets.py with their posts (posts.mjs), as the points the page would draw.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { readNpy } from "../net-kernel/npy.mjs";

export const args = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s)));
export const quantile = (a, q) => { const s = [...a].sort((x, y) => x - y); if (!s.length) return NaN; const i = q * (s.length - 1), l = Math.floor(i); return s[l] + (i - l) * ((s[l + 1] ?? s[l]) - s[l]); };
export const median = (a) => quantile(a, 0.5);
export const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
export const st = (hz, from) => 12 * Math.log2(hz / from);

export function streams(dir, sets) {
  const rows = sets.split(",").flatMap((s) => readdirSync(dir).filter((f) => new RegExp(`^${s}\\.\\d+\\.json$`).test(f)).flatMap((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")).map((r) => ({ ...r, set: s }))));
  return rows.map((r) => {
    const f = path.join(dir, "posts", `${r.id}.json`); if (!existsSync(f)) throw new Error(`no posts for ${r.id}: run posts.mjs`);
    return { ...r, posts: JSON.parse(readFileSync(f, "utf8")), truth: Array.from(readNpy(readFileSync(path.join(dir, "s", `${r.id}.ref.npy`))).data) };
  });
}

/** The pitch (0: none) that a chunk's own readers take, as hopValue() of src/audio/pitchPost.js: the newest value */
export const hopLine = (posts) => posts.net.map((v) => v.at(-1) || 0);

/** The points the page draws, in order: { at: when they come, t: their moment (both ms), hz: null without a voice }.
 *  from: "net" the pitch network, "ac" the present detector with its display chain, "truth" a perfect line with the network's delay. */
export function points(r, from) {
  const { net, vad, paint } = r.posts, out = [];
  if (from === "ac") { paint.forEach((hz, k) => out.push({ at: 25 * (k + 1), t: 25 * (k + 1) - 90, hz: hz || null })); return out; } // drawn 90 ms after its moment (CLAUDE.md, pitch latency)
  net.forEach((v, k) => v.forEach((hz, i) => {
    const t = 25 * (k + 1) - (i ? 77.5 : 90); if (t < 0) return;
    out.push({ at: 25 * (k + 1), t, hz: from === "truth" ? truthAt(r, t) : vad[k] === 0 ? null : hz || null });
  }));
  return out;
}
export const truthAt = (r, t) => r.truth[Math.round(t / 10)] || null; // NaN and 0: null

/** 90 % interval of a statistic over people: groups = { person: [values] } */
export function interval(groups, statistic, seed = 1, times = 2000) {
  const g = Object.values(groups); if (g.length < 3) return [NaN, NaN];
  let s = seed; const random = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }, out = [];
  for (let i = 0; i < times; i++) { const v = []; for (let k = 0; k < g.length; k++) v.push(...g[Math.floor(random() * g.length)]); out.push(statistic(v)); }
  return [quantile(out, 0.05), quantile(out, 0.95)];
}
export const byPerson = (items, value) => { const g = {}; for (const i of items) (g[i.speaker] ??= []).push(value(i)); return g; };
