// shell-test.js — the Training tab: its place in App.jsx, what of it is in the page's first load, and its words (src/training/text.js): all in one file, for
// every goal and every finding, short, without praise, scores or gender.
//
//   node tests/training/shell-test.js
import { readdirSync, readFileSync } from "node:fs";
import * as espree from "espree";
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { KEYS } from "../../src/training/contract.js";
import { NEEDS_MIC, DOORS } from "../../src/training/session.js";
import { example } from "../../src/training/standIn.js";
import { choices } from "../../src/training/steps.js";
import { APP, goalWords, PARTS, sayFinding, SENTENCE, SHELL, wordsOf } from "../../src/training/text.js";
import { TRAINING_DIRECTIONS } from "../../src/utils/trainingDirection.js";

const { check, done } = makeChecker(), root = new URL("../../src/", import.meta.url), code = (f) => readFileSync(new URL(f, root), "utf8").replace(/\r\n/g, "\n");
const files = readdirSync(root, { recursive: true }).map((f) => f.replaceAll("\\", "/")).filter((f) => /\.jsx?$/.test(f)), ours = files.filter((f) => f.startsWith("training/")), GOALS = [...TRAINING_DIRECTIONS.map((d) => d.id), null];

const app = code("App.jsx");
check("the second tab", [...app.matchAll(/\{ id: "(\w+)", label: "([^"]+)" \}/g)][1].slice(1).join() === `training,${APP.tab}`);
check("the words App has before this chunk is there", app.includes(`>${APP.loading}</p>`) && app.includes(`data-training-load-error="">${APP.loadError}</p>`));
{
  const from = files.filter((f) => !f.startsWith("training/")).flatMap((f) => [...code(f).matchAll(/(import\(|from )["'](\.{1,2}\/(?:[^"']*\/)?training\/[^"']+)["']/g)].map((m) => `${f} ${m[1]}${m[2]}`)).sort();
  check("in the page's first load: only the bridge", from.join(" | ") === "App.jsx import(./training/TrainingView.jsx | audio/useAudioPipeline.js from ../training/bridge", from.join(" | "));
  check("...which imports nothing, and no style of Training is in the page's own", !/^import /m.test(code("training/bridge.js")) && /@source not "\.\/training";/.test(code("index.css")) && !/\btr-/.test(code("index.css")));
}
{ // words elsewhere
  const found = [], SAID = /^(aria-label|title|alt|placeholder|label|heading|line|next)$/;
  for (const f of ours.filter((f) => f.endsWith(".jsx"))) {
    (function walk(n) {
      if (!n || typeof n !== "object") return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (n.type === "JSXText" && /\p{L}/u.test(n.value)) found.push(`${f}: ${n.value.trim()}`);
      if (n.type === "JSXAttribute" && SAID.test(n.name.name) && n.value?.type === "Literal") found.push(`${f}: ${n.name.name}="${n.value.value}"`);
      if ((n.type === "JSXExpressionContainer" || n.type === "Literal") && /[a-z] [a-z]/i.test(n.expression?.value ?? "")) found.push(`${f}: ${n.expression.value}`);
      for (const k in n) if (k !== "loc" && k !== "range") walk(n[k]);
    })(espree.parse(code(f), { ecmaVersion: "latest", sourceType: "module", ecmaFeatures: { jsx: true } }).body);
  }
  check("every word is in text.js", found.length === 0, found.join(" | "));
}
const all = [], text = (v) => (typeof v === "string" ? [v] : typeof v === "function" ? [v("x", 2)] : Object.values(v).flatMap(text));
all.push(...text(APP), ...text(SHELL), SENTENCE); for (const p in PARTS) for (const g of GOALS) all.push(...text(wordsOf(p, g)));
check("every screen has a heading and a line for every goal", [...new Set(["start", "rest", ...Object.values(DOORS).flat()])].every((p) => GOALS.every((g) => typeof wordsOf(p, g).heading === "string" && typeof wordsOf(p, g).line === "string")));
{
  const say = Object.keys(KEYS).flatMap((fn) => KEYS[fn].flatMap((k) => GOALS.map((g) => [fn, k, sayFinding(fn, example(fn, k), g)])));
  check("a sentence for every finding, with its numbers in it", say.every(([,, s]) => typeof s === "string" && !/undefined|NaN|null|\[object/.test(s)), say.find(([,, s]) => typeof s !== "string" || /undefined|NaN/.test(s))?.join());
  check("...silent only where nothing is to be said", say.filter(([,, s]) => !s).every(([, k]) => k === "fine" || k === "nopitch")); all.push(...say.map(([,, s]) => s));
}
check("a name for every voice that is offered", GOALS.every((g) => [118, 160, 200].every((hz) => choices(g, hz).every((r) => wordsOf("which", g).rows[r.id]))));
check("the goal in a sentence", goalWords("feminine") === "more feminine" && goalWords(null) === "just exploring");
{
  const NO = /\b(score|points?|streak|perfect|great|excellent|awesome|well done|good job|congratulations|correct|wrong|fail(ed)?|mistake|level up|man|men|male|woman|women|female|he|she|passing|natural)\b/i;
  const bad = all.filter((s) => NO.test(s)); check("no praise, no scores, no gender", bad.length === 0, bad.join(" | "));
  const words = (s) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length, count = (list) => list.reduce((n, s) => n + words(s), 0);
  const start = GOALS.map((g) => count([...text(wordsOf("start", g)), goalWords(g)])); check("the first screen: at most 60 words", Math.max(...start) <= 60, Math.max(...start));
  const spoken = NEEDS_MIC.map((p) => count([wordsOf(p, "feminine").heading, wordsOf(p, "feminine").line, SENTENCE])); check("a screen that asks for a sound: at most 40, the sentence included", Math.max(...spoken) <= 40, spoken.join());
}
done();
