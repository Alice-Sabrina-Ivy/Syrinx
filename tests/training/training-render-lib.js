// training-render-lib.js — a screen of the Training tab as it comes on, without a browser: its markup from the real components, with what a visit has collected.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "vite";

const ENTRY = `export { default as TrainingView } from "/src/training/TrainingView.jsx"; export { Sure } from "/src/training/parts/Sure.jsx"; export { SetIt } from "/src/training/parts/SetIt.jsx";
  export { Saying } from "/src/training/ui/Saying.jsx"; export { TurnBar } from "/src/training/ui/TurnBar.jsx"; export { visit } from "/src/training/session.js"; export { fakeTake, fakeVersion, fake } from "/tests/training/made-up.js";`;
const NO_SHAPER = "export const prepare = () => {}, dispose = () => {}, versions = async () => ({ versions: [], loud: false, problem: null });"; // (its worker has no place here)
const SIZE = "export const useSize = () => [() => {}, globalThis.trainingSize ?? { w: 0, h: 0, rem: 16 }];"; // a chart is drawn once it knows its size
const [out] = [await build({
  configFile: false, publicDir: false, logLevel: "silent", root: fileURLToPath(new URL("../..", import.meta.url)),
  plugins: [{ name: "all", resolveId: (id) => (id.endsWith("training-parts") ? "\0all" : null), load: (id) => (id === "\0all" ? ENTRY : /training\/shaper\.js$/.test(id) ? NO_SHAPER : /training\/ui\/useSize\.js$/.test(id) ? SIZE : null) }],
  esbuild: { jsx: "automatic" }, build: { ssr: "training-parts", write: false, minify: false, rollupOptions: { external: [/^react/] } },
})].flat();
const code = out.output.find((o) => o.type === "chunk" && o.isEntry).code.replace(/from "(react[^"]*)"/g, (_, id) => `from ${JSON.stringify(import.meta.resolve(id))}`);
const dir = mkdtempSync(path.join(tmpdir(), "training-render-")), file = path.join(dir, "parts.mjs"); writeFileSync(file, code); // (a file: errors that can be read)
/** the page's modules, one copy of each: TrainingView, Sure, SetIt, Saying, TurnBar, visit, fakeTake, fakeVersion, fake */
export const M = await import(pathToFileURL(file)).finally(() => rmSync(dir, { recursive: true, force: true }));
export const html = (what, props) => renderToStaticMarkup(createElement(M[what], props));

const { fake, fakeTake, fakeVersion, visit } = M;
/** A take around hz. */
export const take = (hz, voicedS = 2.5) => { fake.hz = hz; const t = fakeTake({ voicedS }); fake.hz = 118; return t; };
/** kept.made with these versions in it, as ui/useVersions.js leaves it */
export const made = (of, steps, more = {}) => ({ take: of, asked: steps, over: steps, versions: steps.map((s) => fakeVersion(of, s)), problem: null, ...more });

/** The tab with a visit that stands here. -> its markup, the head left out */
export function screen(door, goal, part, kept = {}, { listening = true, held = null } = {}) {
  if (door) { visit.open(door, goal); visit.keep(kept); visit.go(part); if (held) visit.hold(held); } else visit.close();
  return html("TrainingView", { listening, direction: goal, onDirectionChange() {}, onStartListening() {} }).replace(/<div class="tr-top">.*?<button type="button" class="tr-tight".*?<\/button><\/div>/, "");
}
const plain = (h) => h.replace(/<style>.*?<\/style>/gs, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
/** What can be read on it, and how many words that is. */
/** n: the words that stand on the screen, without what is there for a screen reader only */
export const wordsIn = (h) => { const text = plain(h); return { text, n: plain(h.replace(/<p class="sr-only">[^<]*<\/p>/g, "")).split(" ").filter((w) => /[\p{L}\d]/u.test(w)).length }; };
