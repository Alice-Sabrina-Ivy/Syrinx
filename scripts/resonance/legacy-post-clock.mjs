// legacy-post-clock.mjs — the resonance worker's state-post schedule before
// 2026-12-14, for study harnesses that must reproduce a figure measured on it
// (measurements/resonance-post-200ms-prereg-2026-12-14.md, D2).
//
// Until 2026-12-14 the worker (and seven harness copies of it) added
// `chunk.length / sampleRate` to a float and posted once the sum reached
// 0.2 s, then set the sum to 0. Eight 25 ms chunks sum to
// 0.19999999999999998, so it posted on the 9th chunk: every 225 ms at the
// capture paths' 25 ms chunks (1200 samples at 48 kHz, 1102 at 44.1 kHz).
// createLegacyPostClock reproduces that float sum operation for operation; the
// worker and the harnesses now use src/resonance/postClock.js (every 200 ms
// of audio, counted in samples).
//
// The harnesses that replay the worker's schedule (scripts/resonance/
// faster.mjs, faster-cpu.mjs, start-reference.mjs, switch-asymmetry.mjs,
// switch-cand.mjs, mobile/chain.mjs, mobile/timing-drops.mjs) pick their clock
// with postClockFromArgv:
//   --post-clock=new     (default) src/resonance/postClock.js, as the worker
//   --post-clock=legacy  createLegacyPostClock: the 225 ms schedule
// It reads the process's own argv, so an entry point that imports one of them
// (e.g. mobile/narrow-confirm-chain.mjs, hold-noise-run.mjs or as-run.mjs,
// which import mobile/chain.mjs) takes the flag on its own command line. A
// launcher that spawns them as child processes passes it on only if it copies
// the flag into the child's arguments.
// Only the harness's replica follows the legacy clock: the REAL resonance
// worker (src/resonance/resonance-worker.js) posts every 200 ms, so a worker
// parity check against a legacy-clock replica counts the schedule difference.
//
//   import { createLegacyPostClock, postClockFromArgv } from "./legacy-post-clock.mjs";

export const LEGACY_POST_EVERY_S = 0.2;

/** The old float sum: { add(n) -> post due, reset(), interval: null, pending (samples since the last post) }. */
export function createLegacyPostClock(sampleRate) {
  if (!(sampleRate > 0)) throw new RangeError(`legacy post clock: sampleRate ${sampleRate}`);
  let s = 0; // seconds, summed as the worker summed them
  let n0 = 0; // samples since the last post (reporting only; the decision is the float sum's)
  return {
    interval: null,
    add(n) {
      s += n / sampleRate;
      n0 += n;
      if (s >= LEGACY_POST_EVERY_S) { s = 0; n0 = 0; return true; }
      return false;
    },
    reset() { s = 0; n0 = 0; },
    get pending() { return n0; },
  };
}

const ANNOUNCED = Symbol.for("syrinx.resonance.postClockAnnounced");
const DESCRIBE = {
  new: "new (src/resonance/postClock.js: one post per 200 ms of audio, counted in samples — the worker's)",
  legacy: "legacy (scripts/resonance/legacy-post-clock.mjs: the float sum before 2026-12-14, a post per 9 chunks = 225 ms at 25 ms chunks; "
    + "replica only — the REAL resonance worker still posts every 200 ms, so worker parity checks count the difference)",
};

/**
 * The post clock a harness uses, from --post-clock=new|legacy in argv (default
 * new). createPostClock = src/resonance/postClock.js's factory, imported by the
 * caller. Prints the choice once per process (stderr: stdout stays as it was).
 * Returns { name, create(sampleRate) -> clock }.
 */
export function postClockFromArgv(createPostClock, argv = process.argv) {
  if (typeof createPostClock !== "function") throw new TypeError("postClockFromArgv: pass src/resonance/postClock.js createPostClock");
  if (argv.includes("--post-clock")) throw new Error("--post-clock needs a value: --post-clock=new or --post-clock=legacy");
  const vals = [...new Set(argv.filter((a) => a.startsWith("--post-clock=")).map((a) => a.slice("--post-clock=".length)))];
  if (vals.length > 1) throw new Error(`--post-clock given twice: ${vals.join(", ")}`);
  const name = vals[0] ?? "new";
  if (name !== "new" && name !== "legacy") throw new Error(`--post-clock=${name}: use new or legacy`);
  const seen = (globalThis[ANNOUNCED] ??= new Set()); // a script and the harness it imports both ask: one line
  if (!seen.has(name)) {
    seen.add(name);
    console.error(`post clock: ${DESCRIBE[name]}`);
  }
  return { name, create: name === "legacy" ? createLegacyPostClock : (sampleRate) => createPostClock(sampleRate) };
}
