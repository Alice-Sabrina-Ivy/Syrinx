// browser-profile-test.js — the browser profiles of the smokes and their sisters (scripts/lib/browser-profile.mjs) go on every way out, and what a run
// that was ended from outside has left goes at the same script's next start: nothing else does.
//
//   node tests/site/browser-profile-test.js

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { dropLeftovers, dropProfile, newProfile, OWNER } from "../../scripts/lib/browser-profile.mjs";

const T = makeChecker(), { check } = T, repo = fileURLToPath(new URL("../..", import.meta.url)), root = mkdtempSync(path.join(tmpdir(), "syrinx-profiles-"));
const LIB = new URL("../../scripts/lib/browser-profile.mjs", import.meta.url).href, dead = spawnSync(process.execPath, ["-e", ""]).pid;
const folder = (name, owner) => { const d = path.join(root, name); mkdirSync(path.join(d, "Default"), { recursive: true }); writeFileSync(path.join(d, "Default", "x"), "x"); if (owner !== undefined) writeFileSync(path.join(d, OWNER), typeof owner === "string" ? owner : JSON.stringify(owner)); return d; };

const mine = newProfile("smoke", { root });
check("a new folder with this script's name and process in it", /^smoke-\w{6}$/.test(path.basename(mine)) && JSON.parse(readFileSync(path.join(mine, OWNER), "utf8")).pid === process.pid);

const left = folder("smoke-aaaaaa", { script: "smoke", pid: dead });
const stay = {
  "a run that is still there": folder("smoke-bbbbbb", { script: "smoke", pid: process.pid }),
  "another program's folder of the same name": folder("smoke-cccccc"),
  "a file that says nothing": folder("smoke-dddddd", "{"),
  "another script's name in it": folder("smoke-eeeeee", { script: "other", pid: dead }),
  "no process in it": folder("smoke-ffffff", { script: "smoke" }),
  "a longer name": folder("smoke-wavs-aaaaaa", { script: "smoke", pid: dead }),
  "a name of another length": folder("smoke-cache", { script: "smoke", pid: dead }),
  "another beginning": folder("a-smoke-aaaaaa", { script: "smoke", pid: dead }),
};
const gone = dropLeftovers("smoke", { root });
check("what a run that is gone has left goes", gone.length === 1 && gone[0] === left && !existsSync(left), gone.join(" "));
for (const [name, d] of Object.entries(stay)) check(`... not: ${name}`, existsSync(path.join(d, "Default", "x")));
check("... nor this run's own", existsSync(mine));

let n = 0;
check("files that are held for a moment: tried again", dropProfile(mine, { waitMs: 1, remove: (d) => { if (++n < 4) throw new Error("EBUSY"); rmSync(d, { recursive: true }); } }) && n === 4 && !existsSync(mine));
check("held for good: it gives up, without an error", dropProfile(mine, { tries: 3, waitMs: 1, remove: () => { throw new Error("EBUSY"); } }) === false);

// the ways out, in a process of its own, as the scripts do it
const script = (last) => `import { dropProfile, newProfile } from ${JSON.stringify(LIB)};
const p = newProfile("way", { root: ${JSON.stringify(root)} }), cleanup = () => dropProfile(p);
process.on("exit", cleanup); process.on("uncaughtException", () => { cleanup(); process.exit(1); });
console.log("up"); ${last}`;
const run = (last) => spawnSync(process.execPath, ["--input-type=module", "-e", script(last)]), ways = () => readdirSync(root).filter((f) => f.startsWith("way-"));
for (const [name, last] of [["the end", ""], ["process.exit", "process.exit(3);"], ["an error", "throw new Error();"], ["a promise nobody caught", "await Promise.reject(new Error()); "], ["an error in a timer", "setTimeout(() => { throw new Error(); }, 1);"]]) {
  run(last); check(`gone after ${name}`, ways().length === 0, ways().join(" "));
}
const c = spawn(process.execPath, ["--input-type=module", "-e", script("setInterval(() => {}, 1000);")]);
await new Promise((r) => c.stdout.once("data", r)); const [own] = ways(); const over = new Promise((r) => c.once("exit", r)); c.kill("SIGKILL"); await over;
check("ended from outside: its folder is left", ways().length === 1 && ways()[0] === own);
run(""); check("... until the script starts again", ways().length === 0, ways().join(" "));

// every script that starts a browser
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.name === "node_modules" ? [] : f.isDirectory() ? files(path.join(dir, f.name)) : /\.m?js$/.test(f.name) ? [path.join(dir, f.name)] : []));
const starts = files(path.join(repo, "scripts")).filter((f) => /\buserDataDir[:,]|`--user-data-dir=/.test(readFileSync(f, "utf8")));
const bad = starts.filter((f) => { const s = readFileSync(f, "utf8"); return !/\bnewProfile\("[a-z-]+"/.test(s) || !/\bdropProfile\(/.test(s) || /rmSync\(profile/.test(s); });
check(`all ${starts.length} scripts with a browser of their own take it from here`, starts.length >= 20 && bad.length === 0, bad.map((f) => path.relative(repo, f)).join(" "));

rmSync(root, { recursive: true, force: true });
T.done();
