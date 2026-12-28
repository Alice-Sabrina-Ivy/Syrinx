// shell-test.js — the Training tab: its place in App.jsx, what of it is in the page's first load, and its words (src/training/text.js): all in one file, for
// every goal and every finding, none left over, without praise, scores or gender (how many on a screen: words-test.js).
//
//   node tests/training/shell-test.js
import { readdirSync, readFileSync } from "node:fs";
import * as espree from "espree";
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { KEYS } from "../../src/training/contract.js";
import { example } from "./made-up.js";
import { choices } from "../../src/training/steps.js";
import { SHAPES, WORDS } from "../../src/training/ui/mouth.js";
import { APP, changeWords, FIRST_WORDS, goalWords, PARTS, sayFinding, SENTENCE, SHELL, wordsOf } from "../../src/training/text.js";
import { TRAINING_DIRECTIONS } from "../../src/utils/trainingDirection.js";

const { check, done } = makeChecker(), root = new URL("../../src/", import.meta.url), code = (f) => readFileSync(new URL(f, root), "utf8").replace(/\r\n/g, "\n");
const files = readdirSync(root, { recursive: true }).map((f) => f.replaceAll("\\", "/")).filter((f) => /\.jsx?$/.test(f)), ours = files.filter((f) => f.startsWith("training/")), GOALS = [...TRAINING_DIRECTIONS.map((d) => d.id), null];

const app = code("App.jsx");
check("the second tab", [...app.matchAll(/\{ id: "(\w+)", label: "([^"]+)" \}/g)][1].slice(1).join() === `training,${APP.tab}`);
check("the words App has before this chunk is there", /<LazyTab name="Training">\s*<TrainingView /.test(app) && [["Loading {name}…", APP.loading], ["{name} could not load. Reload the page to try again.", APP.loadError]].every(([own, said]) => app.includes(`>${own}</p>`) && own.replace("{name}", "Training") === said));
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
{ // words that nobody says any more
  const said = ours.filter((f) => f !== "training/text.js").map(code).join("\n"), left = [...Object.keys(SHELL).map((k) => [`SHELL.${k}`, k]), ...Object.keys(PARTS).flatMap((p) => Object.keys(wordsOf(p, "feminine")).map((k) => [`${p}.${k}`, k]))].filter(([, k]) => !new RegExp(`\\.${k}\\b|\\b${k}[,:} ].*wordsOf`).test(said) && !SHAPES.includes(k));
  check("no words are left over", left.length === 0 && Object.keys(PARTS).every((p) => said.includes(`wordsOf("${p}"`)), left.map(([n]) => n).join());
}
const all = [], text = (v) => (typeof v === "string" ? [v] : typeof v === "function" ? [v("x", 2)] : Object.values(v).flatMap(text)), about = (p) => p !== "sure"; // (who was studied has to be said there)
all.push(...text(APP), ...text(SHELL), SENTENCE); for (const p in PARTS) for (const g of GOALS) if (about(p)) all.push(...text(wordsOf(p, g)));
check("what stays after Close is called what the Dashboard calls it, and stays as long", ["Your last minute", "until you start again or close the page"].every((s) => code("components/LastMinute.jsx").includes(s) && GOALS.every((g) => wordsOf("end", g).gone.includes(s))));
check("the first words are the beginning of the sentence", SENTENCE.startsWith(FIRST_WORDS.slice(0, -1)));
check("the drawing of the mouth has its words", SHAPES.slice(1).every((s) => GOALS.every((g) => Object.keys(wordsOf("mouth", g)[s].words).sort().join() === Object.keys(WORDS[s]).sort().join())));
{
  const said = [[2, 8], [0, 10], [0, -10], [-2, -12], [4, 12], [-3, -16], [6, 16], [2, -8], [3, 0], [-3, 0], [0, 0]].map(([st, pct]) => changeWords({ st, pct }));
  check("what a changed voice is, in words", said.join("; ") === "slightly higher and brighter; slightly brighter, same pitch; slightly darker, same pitch; darker, slightly lower; higher and brighter; much darker, lower; much higher and brighter; slightly higher and darker; higher, same brightness; lower, same brightness; as you said it", said.join("; "));
}
{
  const say = Object.keys(KEYS).flatMap((fn) => KEYS[fn].flatMap((k) => GOALS.map((g) => [fn, k, sayFinding(fn, example(fn, k), g)])));
  check("a sentence for every finding, with its numbers in it", say.every(([,, s]) => typeof s === "string" && !/undefined|NaN|null|\[object/.test(s)), say.find(([,, s]) => typeof s !== "string" || /undefined|NaN/.test(s))?.join());
  check("...silent only where nothing is to be said", say.filter(([,, s]) => !s).every(([, k]) => k === "fine" || k === "nopitch")); all.push(...say.map(([,, s]) => s));
}
{
  const say = (aHz, bHz, st) => sayFinding("compareVoices", { key: st < 3 ? "close" : "apart", numbers: { aHz, bHz, st } }, null), said = [say(118, 334, 18), say(178, 118, 7), say(118, 148, 4), say(118, 136, 2.5), say(118, 121, 0.5)];
  check("the second door: higher or lower, much from 6 semitones on, as in the names of the voices; no semitones", said.join("; ") === "Your trained voice is much higher than your everyday one.; Your trained voice is much lower than your everyday one.; Here your trained voice is higher than your everyday one.; Here your trained voice is a little higher than your everyday one.; Here your trained voice is about as high as your everyday one.", said.join("; "));
}
check("a name for every voice that is offered", GOALS.every((g) => [118, 160, 200].every((hz) => choices(g, hz).every((r) => wordsOf("which", g).rows[r.id]))));
check("the goal in a sentence", goalWords("feminine") === "more feminine" && goalWords(null) === "just exploring");
{
  const BRITISH = /\b(practis\w*|\w*(colour|favour|behaviour|neighbour|flavour|harbour|humour|labour|rumour)\w*|(cent|theat|met|lit)res?|(organ|real|recogn|memor|apolog|emphas|summar)is(e[ds]?|ing)|analys(e[ds]?|ing)|grey|learnt|programmes?|judgements?|travell\w+|cancell\w+|labell\w+|catalogue|dialogue|whilst|towards)\b/i, british = [...all, ...GOALS.flatMap((g) => text(wordsOf("sure", g)))].filter((s) => BRITISH.test(s)); check("one spelling, the American one", british.length === 0, british.join(" | "));
  const NO = /\b(score|points?|streak|perfect|great|excellent|awesome|well done|good job|congratulations|correct|wrong|fail(ed)?|mistake|level up|man|men|male|woman|women|female|he|she|passing|natural)\b/i;
  const bad = all.filter((s) => NO.test(s)); check("no praise, no scores, no gender", bad.length === 0, bad.join(" | "));
}
done();
