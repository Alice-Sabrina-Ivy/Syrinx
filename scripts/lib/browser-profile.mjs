// browser-profile.mjs — the profile folder of a browser that a script starts itself: a new one in the temp folder for every start, gone again on every way out.
//   const profile = newProfile("cue-strip-smoke");   // also removes what earlier runs of this script left, if their process is gone
//   dropProfile(profile);                            // in the script's clean-up, after its browser has been ended
// A browser holds its files for a moment after it has ended, so removing takes a few tries. A run that is ended from outside cleans nothing up: its folder goes
// at the script's next start. Only a folder with exactly this script's name and, inside, a file that names this script and a process that is no longer there:
// never by name alone, which could meet a running script's folder or another program's.
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const OWNER = "syrinx-script.json"; // { script, pid }, in the folder
const TRIES = 20, WAIT_MS = 250;

const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
/** Is there a process with this number? (Another program may have got it since: then the folder stays, for once.) */
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code !== "ESRCH"; } };

/** -> is it gone? */
export function dropProfile(dir, { tries = TRIES, waitMs = WAIT_MS, remove = (d) => rmSync(d, { recursive: true, force: true }) } = {}) {
  for (let i = 0; i < tries; i++) {
    if (i) pause(waitMs);
    try { remove(dir); return true; } catch { /* still held */ }
  }
  return false;
}

/** What earlier runs of this script left -> the folders that are gone now */
export function dropLeftovers(script, { root = tmpdir(), isAlive = alive } = {}) {
  const gone = [];
  for (const name of readdirSync(root)) {
    if (name.length !== script.length + 7 || !name.startsWith(`${script}-`) || !/^[A-Za-z0-9]{6}$/.test(name.slice(-6))) continue; // mkdtemp's names
    const dir = path.join(root, name); let owner;
    try { owner = JSON.parse(readFileSync(path.join(dir, OWNER), "utf8")); } catch { continue; }
    if (owner?.script !== script || !Number.isInteger(owner.pid) || owner.pid <= 0 || isAlive(owner.pid)) continue;
    if (dropProfile(dir, { tries: 2 })) gone.push(dir);
  }
  return gone;
}

/** from: a profile to start with, copied */
export function newProfile(script, { from = null, root = tmpdir() } = {}) {
  dropLeftovers(script, { root });
  const dir = mkdtempSync(path.join(root, `${script}-`));
  if (from) cpSync(from, dir, { recursive: true });
  writeFileSync(path.join(dir, OWNER), JSON.stringify({ script, pid: process.pid }));
  return dir;
}
