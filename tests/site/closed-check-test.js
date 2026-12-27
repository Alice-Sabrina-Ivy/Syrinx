// closed-check-test.js — the closed accuracy check (scripts/closed-check) names the networks the app ships, and everything its plan freezes is there.
//
//   node tests/site/closed-check-test.js

import { existsSync, readFileSync } from "node:fs";
import { PITCH_NET } from "../../src/pitch-net/model.js";
import { RESONANCE_NET } from "../../src/resonance-net/model.js";

let failed = 0;
const check = (name, ok, more = "") => { if (!ok) failed++; console.log(`  ${ok ? "PASS" : "FAIL"}  ${name}${ok || !more ? "" : `  (${more})`}`); };
const root = new URL("../../", import.meta.url), run = readFileSync(new URL("scripts/closed-check/run.sh", root), "utf8");

const sums = [...run.matchAll(/([0-9a-f]{64}) {2}(\S+\.bin)/g)].map(([, sha, file]) => `${file} ${sha}`).sort();
check("the weights it checks are the app's", sums.join() === [PITCH_NET, RESONANCE_NET].map((m) => `${m.name} ${m.sha256}`).sort().join(), sums.join());
const frozen = run.match(/^FROZEN="([^"]+)"/m)[1].split(" "), gone = frozen.filter((f) => !existsSync(new URL(f, root)));
check("every frozen file is there", frozen.length > 5 && !gone.length, gone.join());
check("no path of a PC in its programs", !["run.sh", "make.py", "score.py", "replay.mjs", "page.mjs", "answers.mjs", "README.md"].some((f) => /[A-Z]:[\\/]|\/Users\/|_oneshot/.test(readFileSync(new URL(`scripts/closed-check/${f}`, root), "utf8"))));

process.exit(failed ? 1 : 0);
