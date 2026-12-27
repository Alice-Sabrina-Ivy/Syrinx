# Resonance engine: build only what the live cue uses (2026-12-14)

Branch `resonance-200ms`, from `main` 414a1e9. Public data only.

User decision 2026-12-14: adopt part 01 of the 2026-12-14 code review. The
resonance worker's engine no longer builds a pitch replica and tables it never
uses. No speed claim is made.

The pre-registration
[resonance-engine-startup-prereg-2026-12-14.md](resonance-engine-startup-prereg-2026-12-14.md)
was committed and pushed with the 200 ms pre-registration and no code
(f7096e3, sha256
af8206a6b92167295990a2f414b58b76ceda4653be29da7ef68554765ee861ec) before any
result was computed.

**Result.** Every guard passes: the base and head engines are bit-identical
in all 285 cases (G1), and the tests pass (G2). Reported, with no bar (M1):
each live engine holds 1,061,760 bytes less in the Dashboard's ("frames")
mode and with `externalF0`, and 595,200 bytes less in the lab's
internal-pitch mode.

## The change (af5ba38)

- **`src/resonance-lab/lab-engine.js`.** `internalPitch = !framesMode &&
  !externalF0`, the condition under which `pitchStep` runs. Only then does the
  engine build the pitch replica: resampler, Boersma detector, path tracker,
  noise notch, harmonic guard and frame buffer. Otherwise these are `null`;
  `pitchStep` is their only user.
- **`src/resonance-lab/vtln.js`, prune mode (the default).** The `MP` and
  `CST` tables get length 0 and are not filled, and `mm` is not summed. Only
  the non-prune scorer reads them. `MUC` (the centred means) is filled in the
  same loop with the same expression as before. Non-prune mode is unchanged.

## G1 Bit-identity: PASS

[scripts/resonance/engine-startup-check.mjs](../scripts/resonance/engine-startup-check.mjs)
ran the base (414a1e9) and head engines in lockstep on 285 cases.

**Inputs**, each at 16, 44.1 and 48 kHz in 25 ms chunks:
- the three committed LibriSpeech lab fixtures;
- the four committed `tests/dsp/data/notch-real/` clips: VocalSet female and
  male long tones, a PVQD crescendo, and an MS-SNSD air conditioner (the only
  clip that makes the internal replica promote a notch line).

**vtln options:**
- the defaults;
- `prune: false`;
- the exact port (prune, realFft and noDither off);
- `coarse: true`.

**Modes:**
- the internal pitch replica;
- frames, fed the real pitch worker's posts with a relay delay of 0, and of
  20 chunks for the defaults;
- `externalF0`, fed the internal 10 ms grid track;
- for the fixtures at 48 kHz, the parity test's own `externalF0` usage.

After every one of 120,096 steps the following were equal
(`deepStrictEqual`):
- the step's return value;
- every `onStamped` call: 14,721 bins, 12,474 with a value;
- every `onGridFrame` call: 216,483 frames, 163,073 voiced, each voiced frame
  with the 512 ring samples the narrowband detector reads there (83.5 M
  samples);
- `snapshot()`.

`gridTrack()` was also equal at the end. No frame was dropped or forced
unvoiced.

**Control.** A run with the head's prune switch flipped failed all 56 of its
cases: 55 at the first bin with a value, and one (`ls_woman_high`, 16 kHz,
`externalF0`, `coarse: true`) at its second bin with a value, after the
first had matched. So the
comparison does see near-exact differences.

**Harness note.** The first run gave both engines the same chunk arrays, and 4
cases failed from about 6 s: the air conditioner at 16 kHz, internal mode,
every vtln option. The cause is in both trees:
- At a 16 kHz capture rate the internal replica's resampler passes the chunk
  through, and the noise notch filters it in place once a line is active.
  The second engine was therefore given notched audio.
- With its own copy of every chunk, as every capture message has its own
  buffer in the app, all 285 cases are identical.
- The engine's 16 kHz rings copy the samples before the notch runs, so its
  outputs do not depend on this.

The PR's G2 check (c) in
[resonance-post-200ms-2026-12-14.md](resonance-post-200ms-2026-12-14.md)
covers this change too: base vs head resonance worker state identical at
every one of 21,579 chunks.

## G2 Tests: PASS

- `tests/resonance/vtln-cpu-exactness-test.js`: 20 / 0.
- `tests/resonance/vtln-production-parity-test.js`: 89 / 0.
- `npm run test:resonance-lab` (with the pnml rows): all parity checks, then
  89 / 0.
- `npm run test:unit`, `npm run lint` and the production build pass (final
  runs in the 200 ms note, G3).
- `scripts/resonance/perf-eval.mjs --only=fixtures` with a head-defaults
  config is bit-identical to the base on every item (fixtures max |du| 0).
  Its accuracy-guard list is empty with fixtures only.

The engine files have not changed since these runs. The later commits on the
branch touch only the resonance worker, its post clock, harnesses, tests and
docs.

## M1 Memory held per live engine (reported)

| Mode | Typed-array bytes requested at construction, base → head | Change |
|---|---|---|
| frames (the Dashboard's worker), 48 kHz | 3,902,320 → 2,840,560 | −1,061,760 |
| `externalF0` | | −1,061,760 |
| internal (the lab), 48 kHz | 3,902,320 → 3,307,120 | −595,200 (`MP` 588,800 + `CST` 6,400) |

- **Same at every rate.** The changes are the same at 16 and 44.1 kHz.
- **Measured another way.** `process.memoryUsage().arrayBuffers`, with 20 live
  engines after garbage collection (48 kHz, median of 5 alternating rounds),
  gives the same: frames 3,902,288 → 2,840,528 bytes per engine, internal
  3,902,288 → 3,307,088.
- **Where the frames-mode saving comes from.** 466,560 bytes are the replica
  no longer built, and 595,200 are the vtln tables.
- **Against the review's estimate.** The review expected −1,055,360 bytes per
  frames-mode engine. Its patch kept `CST` at full size; this change also
  empties it in prune mode, which is 6,400 bytes more.

## M2 Construction time (reported; indicative only)

Node 24, 48 kHz, 3 warm-ups then 11 alternating batches of 10. The shared
machine was 63–77 % busy. Medians per engine:

| Mode | Pre-registered run | Two repeats |
|---|---|---|
| frames | 2.42 → 1.70 ms | 2.46 → 1.77 and 2.80 → 2.26 ms |
| internal | 2.55 → 2.47 ms | 2.69 → 2.68 and 2.66 → 2.62 ms |

Steady-state CPU was not measured: per chunk, the head runs the same code as
the base.

## Deviations from the pre-registration

- **Extra cases beyond the list:**
  - frames mode with a 20-chunk relay delay;
  - the parity test's `externalF0` usage (`ext-x16`);
  - a final `gridTrack()` comparison;
  - the return value of `pushPitchFrame`;
  - the air-conditioner clip.
- **Narrowband ring reads.** The engine's ring is read at the narrowband
  detector's positions in every mode, not only in frames mode, where the
  worker reads it. Both engines make the same reads. The ring computes
  samples on demand, so the internal and `externalF0` modes were not checked
  without these reads.
- **Frames mode ran without the voice gate.** The real pitch worker ran
  without the voice detector, as the Node harnesses run it, so no gate-hidden
  `voiced: false` hops occur.
- **The build** went to a separate output folder
  (`vite build --outDir …`, same config), so another task's `dist/` was not
  overwritten.
