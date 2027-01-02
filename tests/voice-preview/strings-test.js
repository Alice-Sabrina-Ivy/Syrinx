// strings-test.js — the words of the Voice Shaper tab (src/voice-preview/strings.js, phrases.js): plain, short, no word for a kind of voice (but "more masculine" and
// "more feminine", where the big slider is named), no verdict, no praise; how a change is called; what a screen reader hears; the name of a file; the lines to read; the three strings App.jsx carries itself, and where the tab stands.
//
// Run: node tests/voice-preview/strings-test.js
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { S, bigSaid, fileName, pitchSaid, pitchWords, soundSaid, soundWords } from "../../src/voice-preview/strings.js";
import { FAR, soundAt } from "../../src/voice-preview/master.js";
import { PHRASES, another } from "../../src/voice-preview/phrases.js";
import { pctOf, rangeOf, STEPS } from "../../src/voice-preview/sliders.js";
import { REPO, makeChecker } from "./vp-test-lib.js";

const T = makeChecker();
const KIND = /\b(male|female|man|men|woman|women|masc\w*|femin\w*|gender\w*|girl|boy|lady|guy)\b/i, VERDICT = /\b(score|rating|pass|good|bad|great|perfect|well done|better|worse|correct|wrong|natural)\b/i, STEP = Array.from({ length: 2 * STEPS + 1 }, (_, i) => i - STEPS);
const all = [], walk = (v) => { if (typeof v === "string") all.push(v); else if (typeof v === "function") return; else Object.values(v).forEach(walk); };
walk(S);
all.push(S.stopsIn(3), S.from(147), S.hz(205), S.goalSaid({ low: 165, high: 255 }), S.play(S.same), S.stop(S.changed));
for (const st of STEP) for (const stands of ["", "fits", "past"]) for (const short of [false, true]) all.push(pitchWords(st), pitchSaid({ you: 147, hz: 175, st, stands, short }));
for (const k of STEP) all.push(soundWords(pctOf(k)), ...["", "fits", "past"].map((stands) => soundSaid({ pct: pctOf(k), k, of: STEPS, stands })), S.soundGoalSaid({ low: k - 0.4, high: k + 4.6 }, STEPS));
const FRAME = S.howItWorks.find((t) => /green frame/.test(t)); // what the frame is has to name whose voices lie there
const KIND_ALL = new RegExp(KIND.source, "gi");
/** What a screen reader says of every place of the big slider, from left to right, for a voice at hz. */
const places = (hz) => { const v = rangeOf(Array.from({ length: 100 }, (_, i) => ({ hz: i < 8 ? hz / 1.16 : hz }))); return Array.from({ length: 2 * FAR + 1 }, (_, i) => { const m = i - FAR, a = soundAt(v, m); return bigSaid({ m, of: FAR, hz: a.to, pct: pctOf(a.k), changed: a.to !== v.hz || a.k !== 0 }); }); };
const named = [S.say.first.line, S.line.hint, S.masculine, S.feminine, S.big, bigSaid({ m: 0, of: FAR, hz: 153, pct: 5, changed: true }), ...[80, 118, 260].flatMap(places)]; // here the two sides may be named

console.log(`the words (${all.length})`);
const bad = (re) => all.filter((t) => re.test(t)).slice(0, 3).join(" | ");
const kinds = all.filter((t) => KIND.test(t) && !named.includes(t) && t !== FRAME);
T.check("none for a kind of voice, but where the big slider is named", !kinds.length, kinds.slice(0, 3).join(" | "));
T.check("... there only \"more masculine\" and \"more feminine\", never \"much more\"", named.every((t) => !KIND.test(t.replace(/\bmore (masculine|feminine)\b/gi, "")) && !/much more/i.test(t)) && KIND.test("feminine") && /masculine/.test(S.line.hint) && /feminine/.test(S.line.hint));
T.check("only who was heard without a pitch is asked not to whisper", /whisper/.test(S.say.whisper.line) && Object.entries(S.say).every(([k, s]) => k === "whisper" || !/whisper/i.test(s.heading + s.line)) && S.say.little.line.length > 10);
T.check("... and the first screen says that it is there", S.say.first.line.includes("more feminine") && S.say.first.line.includes("more masculine") && S.line.hint.includes(S.masculine) && S.line.hint.includes(S.feminine));
T.check("what the green frame is: where most voices lie, women’s or men’s, both in the same words, and that it may be off; it says nothing of the user's own voice", (FRAME.match(KIND_ALL) ?? []).join() === "women,men" && /most women’s voices lie, or most men’s/.test(FRAME) && /a little off/.test(FRAME) && !/your voice/.test(FRAME), FRAME);
T.check("... that there is none on Resonance for a goal in between, and that another voice in the room moves them", /For resonance .* A goal in between has none there\.$/.test(FRAME) && S.howItWorks.some((t) => /Another voice in it moves the frames/.test(t)));
all.push(...named);
T.check("no verdict and no praise", bad(VERDICT) === "", bad(VERDICT));
T.check("the check itself finds them", KIND.test("More feminine") && VERDICT.test("That is better") && !KIND.test("manner, many, formant"));
const long = all.flatMap((t) => t.split(/(?<=[.?!])\s/)).filter((t) => t.split(/\s+/).length > 16);
T.check("no sentence of more than 16 words", !long.length, long[0]);
T.check("no word of the workshop", !all.some((t) => /formant|semitone|grain|network|vocoder|percent|dB\b/i.test(t)));
T.check("curly apostrophes, three dots as one sign", !all.some((t) => /'|\.\.\./.test(t)), all.find((t) => /'|\.\.\./.test(t)));

console.log("\nhow a change is called");
T.check("pitch: a little, plain, much", [1, 2, 3, 5, 6, 10].map(pitchWords).join(", ") === "a little higher, a little higher, higher, higher, much higher, much higher" && pitchWords(-4) === "lower" && pitchWords(0) === "", [1, 3, 6].map(pitchWords).join(", "));
T.check("resonance: the same three, and all of them can be reached both ways", ["a little brighter", "brighter", "much brighter", "a little darker", "darker", "much darker"].every((w) => STEP.some((k) => soundWords(pctOf(k)) === w)));
T.check("every step of resonance sounds different to a screen reader", new Set(STEP.map((k) => soundSaid({ pct: pctOf(k), k, of: STEPS }))).size === STEP.length, soundSaid({ pct: pctOf(3), k: 3, of: STEPS }));
T.check("every place of the big slider sounds different to a screen reader", [60, 80, 94, 118, 180, 260, 330].every((hz) => new Set(places(hz)).size === 2 * FAR + 1), places(80)[0]);
T.check("resonance, read out, and where its frame lies", soundSaid({ pct: 10, k: 4, of: 10, stands: "fits" }) === "a little brighter, 4 of 10, fits your goal" && soundSaid({ pct: 18, k: 7, of: 10, stands: "past" }) === "much brighter, 7 of 10, past your goal" && soundSaid({ pct: 0, k: 0, of: 10, stands: "" }) === "as you said it" && soundSaid({ pct: 0, k: 0, of: 10, stands: "fits" }) === "as you said it, fits your goal" && S.soundGoalSaid({ low: 3.4, high: 9.1 }, 10) === "Your goal: from 4 brighter to 9 brighter, of 10." && S.soundGoalSaid({ low: -2.5, high: 2.9 }, 10) === "Your goal: from 2 darker to 2 brighter, of 10." && S.soundGoalSaid({ low: -14, high: 0.3 }, 10) === "Your goal: from 10 darker to as you said it, of 10.", S.soundGoalSaid({ low: -14, high: 0.3 }, 10));
T.check("the big slider, read out", bigSaid({ m: 8, of: 10, hz: 182, pct: 10, changed: true }) === "more feminine, 8 of 10: 182 hertz, a little brighter" && bigSaid({ m: -10, of: 10, hz: 80, pct: -9, changed: true }) === "more masculine, 10 of 10: 80 hertz, a little darker" && bigSaid({ m: 0, of: 10, hz: 118, pct: 0, changed: false }) === "as you said it" && bigSaid({ m: 0, of: 10, hz: 153, pct: 0, changed: true }) === "in the middle: 153 hertz" && bigSaid({ m: 0, of: 10, hz: 198, pct: 10, changed: true }) === "in the middle: 198 hertz, a little brighter" && bigSaid({ m: 1, of: 10, hz: 260, pct: 0, changed: false }) === "more feminine, 1 of 10: 260 hertz");
T.check("pitch, read out", pitchSaid({ you: 91, hz: 162, st: 9.98, stands: "fits" }) === "162 hertz, much higher, fits your goal. You: 91" && pitchSaid({ you: 172, hz: 217, st: 4.02, stands: "", short: true }) === "217 hertz, higher" && pitchSaid({ you: 172, hz: 270, st: 7.81, stands: "past", short: true }) === "270 hertz, much higher, past your goal" && pitchSaid({ you: 172, hz: 172, st: 0, stands: "" }) === "172 hertz, as you said it" && pitchSaid({ you: 172, hz: 172, st: 0, stands: "fits" }) === "172 hertz, as you said it, fits your goal");
T.check("the name of a file", fileName({ hz: 162, pct: 9 }) === "syrinx-voice-shaper-162hz-resonance+9.wav" && fileName(null) === "syrinx-voice-shaper-as-you-said-it.wav" && fileName(null, true) === "syrinx-voice-shaper-as-you-said-it-less-noise.wav" && fileName({ hz: 91, pct: -5 }, true) === "syrinx-voice-shaper-91hz-resonance-5-less-noise.wav" && fileName({ hz: 91, pct: 0 }) === "syrinx-voice-shaper-91hz-resonance0.wav" && STEP.every((k) => /^[\w+.-]+$/.test(fileName({ hz: 100, pct: pctOf(k) }))), fileName({ hz: 162, pct: 9 }));

console.log("\nthe lines to read");
T.check("361, no two alike", PHRASES.length === 361 && new Set(PHRASES).size === 361, PHRASES.length);
T.check("they fit into two lines of a phone, and are no questions", PHRASES.every((p) => p.length >= 25 && p.length <= 62 && !p.includes("?") && /[.!]$/.test(p)), PHRASES.toSorted((a, b) => b.length - a.length)[0]);
T.check("the first one comes by chance, too: every one of them can", new Set(PHRASES.map((_, i) => another([], () => (i + 0.5) / PHRASES.length))).size === PHRASES.length);
{ const seen = []; for (let i = 0; i < PHRASES.length; i++) seen.push(another(seen, () => 0.5)); T.check("none comes twice before all of them were there", new Set(seen).size === PHRASES.length); T.check("... and then not the last one again", [0, 0.5, 0.999].every((r) => another(seen, () => r) !== seen.at(-1) && PHRASES.includes(another(seen, () => r)))); }

console.log("\nthe page around it");
const read = (f) => readFileSync(path.join(REPO, f), "utf8"), app = read("src/App.jsx");
T.check("App.jsx says the same three things", app.includes(`label: "${S.tab}"`) && app.includes(S.loading) && app.includes(S.loadError));
const at = ["dashboard", "pitch", "history", "shaper", "lab"].map((id) => app.indexOf(`id: "${id}"`)); T.check("the tab stands between History and Resonance lab", at.every((i, k) => i > 0 && (!k || i > at[k - 1])), at.join());
const screens = ["src/voice-preview/VoiceShaperView.jsx", ...readdirSync(path.join(REPO, "src/voice-preview/ui")).filter((f) => f.endsWith(".jsx")).map((f) => `src/voice-preview/ui/${f}`)];
const loose = screens.flatMap((f) => [...read(f).replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, "").matchAll(/>\s*([A-Z][a-z]+[^<>{}]*)<|(?:aria-label|title|placeholder)="([^"]+)"/g)].map((m) => `${f}: ${m[1] ?? m[2]}`));
T.check("no word stands in a screen's own file", !loose.length, loose.join(" | "));
T.done();
