// small-react.js — a React with effects and deps, and one list of timers on a clock of its own, so that the page's real hooks run in Node: for
// shown-voice-test.js, held-line-page-test.js and scripts/resonance-line/graph.mjs. Import it before the hooks.
import { register } from "node:module";
import { readFileSync } from "node:fs";

// ---- a React with effects and deps, and one list of timers
const REACT = `const cells = []; let at = 0, dirty = false;
const cell = (make) => { const i = at++; return (cells[i] ??= make()); };
export function useState(init) {
  const c = cell(() => { const c = { v: typeof init === "function" ? init() : init }; c.set = (u) => { const v = typeof u === "function" ? u(c.v) : u; if (!Object.is(v, c.v)) { c.v = v; dirty = true; } }; return c; });
  return [c.v, c.set];
}
export const useRef = (v) => cell(() => ({ current: v }));
export function useEffect(run, deps) {
  const c = cell(() => ({}));
  c.due ||= !c.deps || !deps || deps.some((d, i) => !Object.is(d, c.deps[i])); c.run = run; c.deps = deps;
}
export function useCallback(f, deps) {
  const c = cell(() => ({}));
  if (!c.deps || deps.some((d, i) => !Object.is(d, c.deps[i]))) { c.f = f; c.deps = deps; }
  return c.f;
}
export function useMemo(f, deps) {
  const c = cell(() => ({}));
  if (!c.deps || deps.some((d, i) => !Object.is(d, c.deps[i]))) { c.v = f(); c.deps = deps; }
  return c.v;
}
export function render(component) {
  let out;
  do {
    do { dirty = false; at = 0; out = component(); } while (dirty);
    const due = cells.filter((c) => c.due);
    for (const c of due) c.undo?.();
    for (const c of due) { c.due = false; c.undo = c.run(); }
  } while (dirty);
  return out;
}
export function unmount() { for (const c of cells) c.undo?.(); cells.length = 0; }`;
const REACT_URL = "data:text/javascript," + encodeURIComponent(REACT);
register("data:text/javascript," + encodeURIComponent(`
import { existsSync, readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export function resolve(s, c, next) {
  if (s === "react") return { url: ${JSON.stringify(REACT_URL)}, shortCircuit: true, format: "module" };
  if (/^\\.\\.?\\//.test(s) && !/\\.js$/.test(s)) { const u = new URL(s + ".js", c.parentURL); if (existsSync(fileURLToPath(u))) return { url: u.href, shortCircuit: true }; }
  return next(s, c);
}
export const load = (url, c, next) => (/\\/(resonanceReference|useAudioPipeline)\\.js$/.test(url)
  ? { format: "module", source: readFileSync(fileURLToPath(url), "utf8").replaceAll("import.meta.env.BASE_URL", '"/"'), shortCircuit: true } : next(url, c));`));
globalThis.fetch = async (url) => ({ ok: true, json: async () => JSON.parse(readFileSync(new URL(`../../public${url}`, import.meta.url), "utf8")) });
let now = 0;
const timers = new Map(), real = globalThis.setTimeout;
const arm = (fn, ms, every) => { const id = Symbol(); timers.set(id, { fn, at: now + ms, every }); return id; };
globalThis.setTimeout = (fn, ms) => arm(fn, ms, 0);
globalThis.setInterval = (fn, ms) => arm(fn, ms, ms);
globalThis.clearTimeout = globalThis.clearInterval = (id) => { timers.delete(id); };
Object.defineProperty(globalThis, "performance", { value: { now: () => now } });

export const { render, unmount } = await import(REACT_URL);
export const later = real;
export const clock = {
  now: () => now,
  reset() { timers.clear(); now = 0; },
  /** On to `end` (ms): every timer in turn, each followed by after(). */
  run(end, after) {
    for (;;) {
      const due = [...timers].filter(([, x]) => x.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) { now = end; return; }
      now = due[1].at;
      if (due[1].every) due[1].at += due[1].every; else timers.delete(due[0]);
      due[1].fn(); after();
    }
  },
};
