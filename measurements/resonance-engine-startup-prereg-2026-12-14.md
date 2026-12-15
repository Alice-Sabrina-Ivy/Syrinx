# Resonance engine: build only what the live cue uses — pre-registration (2026-12-14)

Committed before any result of the change is computed (CLAUDE.md hard rule 3:
`src/resonance-lab/lab-engine.js` and `src/resonance-lab/vtln.js` are cue-strip
modules). Results go to
[resonance-engine-startup-2026-12-14.md](resonance-engine-startup-2026-12-14.md).

**Decision (2026-12-14):** adopt part 01 of the 2026-12-14 code review — the
resonance worker's engine stops building tables and a pitch replica it never
uses. Adopted if the guards pass; no speed claim is made.

## Finding (from the review, before this note)

- In `pitchSource: "frames"` (the Dashboard's resonance worker) and with
  `externalF0` (tests), `createLabEngine` still builds the production pitch
  replica — resampler, Boersma detector, path tracker, noise notch, harmonic
  guard, frame buffer — although only `pitchStep` uses them, and `pitchStep`
  runs only when neither is set.
- In prune mode (the default) `createVtln` fills the `MP` table and the `mm`
  sum behind `CST`, which only the non-prune scorer reads.
- Both are held for the engine's lifetime (closures); the review counted
  3,902,320 → 2,846,960 typed-array bytes per frames-mode engine.

## The change (one candidate)

- `lab-engine.js`: build the replica only when `!framesMode && !externalF0`
  (the same condition `pitchStep` runs under); otherwise those names are null.
  Comments say that `pitchStep` must stay their only user.
- `vtln.js`, prune mode: `MP` and `CST` get length 0 and are not filled, `mm`
  is not summed, and `MUC` (the centred means) is filled in the same loop with
  the same expression. Non-prune mode is unchanged.

## Guards (all must pass)

- **G1 Bit-identity.** Base and head engines on the same input give equal
  outputs (`===` / `deepStrictEqual`): every stamped bin (`onStamped`), every
  grid frame (`onGridFrame`), and `snapshot()` after every chunk. Modes:
  `pitchSource` internal, frames (pitch frames from the real pitch worker),
  and `externalF0`. vtln options: defaults; `prune: false`; all three
  near-exact switches off (the exact port); `coarse: true`. Inputs: the three
  committed lab fixtures and the committed notch-real public voices, at 16,
  44.1 and 48 kHz.
- **G2 Tests.** `tests/resonance/vtln-cpu-exactness-test.js`,
  `tests/resonance/vtln-production-parity-test.js`, `npm run
  test:resonance-lab` (with the pnml row), `npm run test:unit`, `npm run lint`,
  `npm run build`; and `scripts/resonance/perf-eval.mjs --only=fixtures` with a
  head-defaults config reports the head bit-identical to the base.

## Reported (no bar)

- **M1 Memory held per live engine:** typed-array bytes requested at
  construction, and `process.memoryUsage().arrayBuffers` with 20 live engines
  after garbage collection, base vs head, frames and internal modes.
  Expected from the review: −1,055,360 bytes per frames-mode engine.
- **M2 Construction time** in Node, alternating base / head — reported only;
  this shared machine's timing is too noisy for a claim.
- Steady-state CPU is unchanged by construction (the per-chunk work is the
  same code); not measured.
