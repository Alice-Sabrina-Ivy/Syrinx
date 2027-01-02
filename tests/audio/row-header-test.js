// row-header-test.js — words and buttons that keep their place while the voice
// comes and goes, their short forms, and what is marked in Windows contrast
// themes (measurements/line-meter-layout-2026-12-21.md, "Second review").
//
//   node tests/audio/row-header-test.js

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "vite";
import { DEEP_WORD, DEEP_WORD_SHORT } from "../../src/components/cueStripModel.js";
import { hzToNote } from "../../src/utils/pitchUtils.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS  ${name}`); } else { failed++; console.log(`  FAIL  ${name}${detail ? `  (${detail})` : ""}`); }
}
const src = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

const NAMES = { SteadinessReadout: "SteadinessReadout", SaveLastMinute: "SaveLastMinute", PitchWord: "cueParts", MeterLabels: "cueParts", SegmentedChoice: "SegmentedChoice", PitchReadout: "PitchReadout" };
const [out] = [await build({
  configFile: false, publicDir: false, logLevel: "silent", root: fileURLToPath(new URL("../..", import.meta.url)),
  plugins: [{
    name: "all", resolveId: (id) => (id.endsWith("all-parts") ? "\0all" : null),
    load: (id) => (id === "\0all" ? Object.entries(NAMES).map(([n, f]) => `export { ${n} } from "/src/components/${f}.jsx";`).join("\n") : null),
  }],
  esbuild: { jsx: "automatic" }, build: { ssr: "all-parts", write: false, minify: false, rollupOptions: { external: [/^react/] } },
})].flat();
const code = out.output[0].code.replace(/from "(react[^"]*)"/g, (_, id) => `from ${JSON.stringify(import.meta.resolve(id))}`);
const M = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
const html = (name, props) => renderToStaticMarkup(createElement(M[name], props));

console.log("the header keeps its places");
{
  // The shown text and the invisible widest one share a grid cell.
  const steady = (hz, variant = "compact") => html("SteadinessReadout", { hz, held: false, variant });
  const cell = (hz, variant) => steady(hz, variant).match(/class="(col-start-1 row-start-1[^"]*)">(.*?)<span class="text-xs[^>]*>Hz</), cells = ["compact", "inline"].flatMap((v) => [null, 3.4, 12.6, 0.4].map((hz) => cell(hz, v)));
  check('steadiness: "Hz" at the right of its room with "—", a number and "under 1", also on the Pitch tab', cells.every((c, i) => c?.[1] === "col-start-1 row-start-1 justify-self-end" && c[2].replace(/<[^>]*>/g, "") === ["—", "±3", "±13", "under 1"][i % 4]), JSON.stringify(cells.map((c) => c?.slice(1))));
  check("... the room is that of its widest text", ["compact", "inline"].every((v) => /invisible col-start-1 row-start-1">under 1<span [^>]*>Hz</.test(steady(3.4, v))));
  const said = [null, 3.4, 0.4].map((hz) => steady(hz).match(/class="sr-only">([^<]*)</)?.[1]);
  check("... read aloud", said.join(" | ") === "Steadiness: not available | Steadiness plus or minus 3 hertz | Steadiness under 1 hertz", said.join(" | "));
  check("no semitones in what it shows, reads aloud or explains", [null, 0.4, 3.4].every((hz) => ["compact", "inline", "stat"].every((v) => { const h = steady(hz, v); return h.includes("±3\u00a0Hz means") && !/semitone|\bst\b/i.test(h.replace(/class="[^"]*"/g, "")); })));
  const widest = src("src/components/cueParts.jsx").match(/const WIDEST_NOTES = (.*);/)[1];
  const sharps = [...new Set(Array.from({ length: 400 }, (_, i) => hzToNote(50 + i)?.name).filter((n) => n?.includes("#")).map((n) => n.replace(/\d/, "0")))];
  check("its info button keeps its width on a narrow phone (44 px to press)", /<button[^>]*class="[^"]*\bshrink-0\b[^"]*\bbefore:-inset-\[16px\]/.test(steady(3.4)));
  check("the note has room for every sharp", sharps.length === 5 && /NOTE_NAMES\.filter\(\(n\) => n\.endsWith\("#"\)\)/.test(widest), `${sharps} ${widest}`);
}
{
  const save = [null, () => {}].map((onSave) => html("SaveLastMinute", { onSave }));
  check("Save last minute: not to be seen or pressed while there is nothing to save, its place kept", /<button[^>]* disabled=""/.test(save[0]) && !/ disabled=""/.test(save[1]) && save.every((h) => /\bdisabled:invisible\b/.test(h)) && save[0].replace(' disabled=""', "") === save[1]);
  check("... with short words under 400 px", /"max-\[399px\]:hidden">Save last minute</.test(save[1]) && /"min-\[400px\]:hidden">Save 1 min</.test(save[1]));
}
{
  const word = (w) => html("PitchWord", { word: w, status: "deep", color: "#d4d4d4", hollow: false });
  const long = word(DEEP_WORD);
  check("the long pitch word has a short form, one of the two at any width", new RegExp(`@max-\\[13em\\]:hidden[^>]*>${DEEP_WORD}<`).test(long) && new RegExp(`@min-\\[13em\\]:hidden[^>]*>${DEEP_WORD_SHORT}<`).test(long), long);
  check("other words have none", !/-\[13em\]:hidden/.test(word("on target")));
}
{
  const G = { fs: 12, lh: 14, labelW: 50 }, labels = [{ key: "women", top: 10, lines: [{ t: "target", strong: true }, { t: "women" }] }];
  const [on, off, none] = [[4, 30], [4, 60], undefined].map((lines) => html("MeterLabels", { G, labels, judged: false, lines }));
  check("beside a graph the lines that run on to the meter make way for the bands' names (low windows: the target's edge ran through \"women\")",
    /<text[^>]* stroke="#141414"[^>]* paint-order="stroke"/.test(on) && !/stroke/.test(off + none) && /<MeterLabels [^>]*lines=\{highlight \? \[G\.y\(highlight\.x0\), G\.y\(highlight\.x1\)\] : undefined\} \/>/.test(src("src/components/LineMeterRows.jsx")), on.slice(0, 200));
}

console.log("\nthe number under the tab's graph");
{
  const at = (props) => html("PitchReadout", { voiced: true, holding: false, pitch: 200, pitchLevel: 200, direction: "feminine", steadiness: 0.1, ...props });
  const color = (h) => h.match(/class="text-3xl[^"]*text-(green|red|neutral)-(\d+)"/).slice(1).join("-"), word = (h) => h.match(/data-cue-word="">(?:<span[^>]*>)?([^<]*)/)?.[1] ?? null;
  const looks = [at({}), at({ pitch: 262, pitchLevel: 268 }), at({ pitch: 322, pitchLevel: 144 }), at({ direction: "exploring" }), at({ direction: "masculine", pitch: 70, pitchLevel: 72 })];
  check("it is the 1.5 s level, with the Dashboard's colour and word", looks.map((h) => `${color(h)} ${word(h)}`).join(" | ") === "green-400 on target | red-400 ↓ lower | neutral-200 null | neutral-200 null | neutral-200 deeper than typical men"
    && looks.every((h, i) => h.includes(`>${[200, 268, 144, 200, 72][i]}</span>`)), looks.map((h) => `${color(h)} ${word(h)}`).join(" | "));
  const pause = at({ voiced: false, holding: true, pitchLevel: 268 });
  // The number then is older than that, or none; the words keep their room.
  const span = (h) => h.match(/class="text-xs ([^"]*)" data-cue-span="">([^<]*)</);
  const other = [pause, at({ noPitch: true }), ...[true, false].map((voiced) => at({ voiced, pitch: null, pitchLevel: null }))];
  check("\"last 1.5 s\" stands beside it only while that is true, and its room stays", looks.every((h) => !/invisible/.test(span(h)[1])) && other.every((h) => /\binvisible\b/.test(span(h)[1]) && span(h)[2] === span(looks[0])[2]) && span(looks[0])[2] === " · last 1.5 s");
  check("... in the pitch row too", /Hz<LevelSpan level=\{pitch\.value\} state=\{pitch\.state\} className="max-lg:hidden" \/>/.test(src("src/components/LineMeterRows.jsx")) && !/last 1\.5/.test(src("src/components/LineMeterRows.jsx") + src("src/components/CueStrip.jsx")));
  check("after the voice: dim, \"last heard\", no judgement", color(pause) === "neutral-400" && word(pause) === "last heard" && !/text-(red|green|purple)/.test(pause), pause);
  // Without a word its line stays (an empty line's height through ::before): on a narrow phone it has one of its own, and the graph above grew by it.
  check("no word yet: its line keeps its height", /<span class="[^"]*\bempty:before:content-\[&#x27;\\200b&#x27;\] \[&amp;_\[data-cue-word\]\]:self-baseline [^"]*"><\/span>/.test(at({ voiced: false, pitch: null, pitchLevel: null })), at({ voiced: false, pitch: null, pitchLevel: null }));
  const both = at({ steadiness: 0.2, steadinessHz: 2.4 });
  check("the steadiness is the one in Hz, the cents go by the one in semitones", />±2<span[^>]*>Hz</.test(both) && !/\binvisible\b[^"]*" data-cents=""/.test(both), both);
  const cents = (steadiness, more) => /class="[^"]*\binvisible\b[^"]*" data-cents=""/.test(at({ steadiness, ...more }));
  check("cents: shown on a steady note, hidden in speech, without a reading and in a pause; their room is kept",
    !cents(0) && !cents(0.24) && cents(0.25) && cents(1.3) && cents(null) && cents(0.1, { voiced: false, holding: true }) && /min-w-\[4\.5ch\][^"]*" data-cents=""/.test(at({ steadiness: 1.3 })));
}

console.log("\nWindows contrast themes");
{
  const css = src("src/index.css"), forced = css.slice(css.indexOf("@media (forced-colors: active)"));
  const rule = (sel) => { const i = forced.indexOf(sel); return i < 0 ? "" : forced.slice(i, forced.indexOf("}", i)); };
  check("a line + meter graph keeps the dark ground it is drawn for, and its meter's own colours",
    /forced-color-adjust: none; background-color: #141414/.test(rule("[data-cue-graph], [data-last-minute-graph] {")) && !/\n\s*\[data-cue-strip\] (svg|\[data-cue-highlight\])/.test(forced));
  const last = src("src/components/LastMinute.jsx"), box = last.indexOf("data-last-minute-graph");
  check("... and so do the last minute's graphs, with the cursor in them", box > 0 && last.indexOf("<canvas", box) > box && last.indexOf("data-last-minute-cursor", box) > box && last.indexOf("bg-neutral-100", box) > box);
  const marks = rule(".hc-choice:has(:checked)");
  check("the chosen one of a few and the open tab are marked", /nav \[aria-current="page"\]/.test(marks) && /background-color: Highlight; color: HighlightText/.test(marks)
    && /aria-current=\{[^}]*"page"/.test(src("src/App.jsx"))
    && (html("SegmentedChoice", { name: "a", label: "A", options: [{ id: "x", label: "X" }, { id: "y", label: "Y" }], value: "x", onChange() {}, attr: "data-x" }).match(/<label class="hc-choice /g) ?? []).length === 2);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
