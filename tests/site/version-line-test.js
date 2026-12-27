// version-line-test.js — the version line a test build shows at the end of
// Settings (src/utils/buildInfo.js, vite.config.js): branch, commit, running
// readers, how far the test has come and one known fault; a build of main shows none.
//
//   node tests/site/version-line-test.js

import { readFileSync } from "node:fs";
import { knownFaults, readerWords, STAGE, testBuild } from "../../src/utils/buildInfo.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS  ${name}`); } else { failed++; console.log(`  FAIL  ${name}${detail ? `  (${detail})` : ""}`); }
}
const src = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

check("a test build says its branch and commit", testBuild({ branch: "a-test", commit: "abc1234" })?.commit === "abc1234");
check("main, a build without a branch and one without git say nothing", [{ branch: "main", commit: "abc1234" }, { branch: "", commit: "abc1234" }, null, undefined].every((b) => testBuild(b) === null));
check("which readers run", readerWords() === "Pitch: earlier detector · Resonance: earlier reading" && readerWords({ pitch: "net", resonance: "net" }) === "Pitch: new network (test) · Resonance: new network (test)", readerWords({ pitch: "net", resonance: "net" }));
const ALL = ["ac", "net"].flatMap((pitch) => ["earlier", "net"].map((resonance) => ({ pitch, resonance }))), long = ALL.map((r) => `So far: ${STAGE}; ${knownFaults(r)}.`.length);
check("how far it has come and one known fault of each of the two that draw the lines, short", ALL.every((r) => [STAGE, knownFaults(r)].every((s) => s.length > 0 && !/[\n.]|undefined/.test(s))) && Math.max(...long) <= 170 && new Set(ALL.map(knownFaults)).size === 4 && knownFaults() === knownFaults(ALL[0]), long.join());
check("the network's faults are the ones that were measured: in real creak it misses half of the moments, and it can read an octave low; a steady tone is drawn until the room's memory knows it, and other people's laughter over 400 Hz", /holes/.test(knownFaults({ pitch: "net" })) && /octave low/.test(knownFaults({ pitch: "net" })) && /draws new hum and laughter/.test(knownFaults({ pitch: "net" })));
check("the resonance network's: small changes look smaller, anybody's voice counts, a thin one may not be read; the earlier reading's: creak", /shrinks small changes/.test(knownFaults({ resonance: "net" })) && /may miss thin voices, hears others too/.test(knownFaults({ resonance: "net" })) && /creaky/.test(knownFaults({ pitch: "net", resonance: "earlier" }).split("; ")[1]));
check("Settings says it of the detector that draws", /readerWords\(\{ pitch: pitchDetector, resonance: resonanceDraws \}\)/.test(src("src/components/DataManagement.jsx")) && /resonanceDraws=\{resonanceDraws\}/.test(src("src/App.jsx")) && /knownFaults\(\{ pitch: pitchDetector, resonance: resonanceDraws \}\)/.test(src("src/components/DataManagement.jsx")) && /pitchDetector=\{pitchDetector\}/.test(src("src/App.jsx")));
check("written in at build time, from git alone", /__BUILD__: JSON\.stringify\(build\(\)\)/.test(src("vite.config.js")) && !/fetch\(|https?:/.test(src("src/utils/buildInfo.js")));
check("shown at the end of Settings, on test builds only", /\{test && \(\s*<p[^>]*data-version=""/.test(src("src/components/DataManagement.jsx")));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
