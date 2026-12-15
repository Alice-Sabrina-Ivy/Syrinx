# Resonance worker: a state post every 200 ms of audio — pre-registration (2026-12-14)

Committed before any result of the change is computed (CLAUDE.md hard rule 3:
`src/resonance/resonance-worker.js` is a cue-strip module). Results go to
[resonance-post-200ms-2026-12-14.md](resonance-post-200ms-2026-12-14.md).

**Decision (2026-12-14):** the worker posts every 200 ms of audio, as its
docs always said — the resonance cue needed less latency, even a small
improvement. The change is adopted whatever the disclosure measurements below
show, as long as the correctness guards (G1–G4, M1) pass; the disclosure bars
(D1, D2) decide only whether the change pauses for a second decision before
the pull request.

## Finding (from a code review on 2026-12-14, before this note)

- The worker adds `x.length / sampleRate` per chunk to a float
  (`sinceLastPostS`) and posts when it reaches `POST_EVERY_S` = 0.2. Eight
  additions of 0.025 give 0.19999999999999998, so it posts on the **9th**
  chunk: every **225 ms** at the default 25 ms chunks. At 44.1 kHz the capture
  paths send `Math.floor(44100 × 0.025)` = 1102 samples (8 chunks =
  0.19991 s), so 225 ms there too. The overshoot is discarded at each post.
  Unchanged since the worker was added (539398f, 2026-10-07); CLAUDE.md and the
  worker's header say "every 200 ms of audio".
- Seven study harnesses copy the same float sum:
  `scripts/resonance/faster.mjs`, `faster-cpu.mjs`, `start-reference.mjs`,
  `switch-asymmetry.mjs`, `switch-cand.mjs`, `mobile/chain.mjs`,
  `mobile/timing-drops.mjs`. `mobile/pause-report.mjs` states the real
  cadence ("one post per 9 chunks = 225 ms") and is hashed in
  `mobile/narrow-freeze.json`; it stays unedited.
- Every timing figure measured through the worker or those copies sits on the
  225 ms grid (e.g. the narrowband first dot 4.05 s = 18 × 0.225 s,
  [resonance-narrowband-2026-10-19.md](resonance-narrowband-2026-10-19.md)),
  and the pitch-only warning's committed fixtures hold resonance posts on the
  225 ms grid (902 of 902 in `tests/ml/fixtures/pitch-only-golden.json`).

## The change (one candidate)

- New `src/resonance/postClock.js` (no imports):
  `createPostClock(sampleRate, everyS = 0.2)` counts samples;
  interval = `Math.round(everyS × sampleRate)` (9600 at 48 kHz, 8820 at
  44.1 kHz, 3200 at 16 kHz). `add(n)` returns true when a post is due and keeps
  the remainder past the interval; `reset()` starts a full interval (init, and
  a forced post).
- The worker counts under exactly the conditions it counted before (same
  place in `onChunk`, nothing while in error back-off or overloaded), and a
  forced post (the overload notice) still resets the count. Post contents are
  untouched.
- The seven harness copies import the same module, so they cannot drift
  again. A measurement-only legacy clock under `scripts/resonance/`
  reproduces the old schedule where a re-run must reproduce a committed
  figure (D2).

## Data

Public only: the three committed LibriSpeech lab fixtures
(`tests/resonance-lab/fixtures/`), the committed public voices in
`tests/dsp/data/notch-real/`, LibriSpeech test-clean (CC BY 4.0; D1, browser
smokes), and the K4 confirmation noise list
(`scripts/resonance/mobile/narrow-confirm-noise-list.json`, sha256-checked;
D2). Nothing from the private session recordings.

## Correctness guards (all must pass; a miss stops the change)

- **G1 Schedule (Node, the real worker).** 60 s of audio per condition at 16,
  44.1 and 48 kHz, with the capture paths' chunk `Math.floor(0.025 × sr)` and
  with irregular chunks (5–50 ms). Every post falls no earlier than its 200 ms
  mark and less than one chunk after it; 300 posts per 60 s at 16 / 48 kHz and
  with chunks dividing the interval; at 44.1 kHz with 1102-sample chunks the
  first post is at chunk 9 and the count is 299 or 300.
- **G2 Contents unchanged.** The real worker of each tree is also run with an
  every-chunk post (a load hook sets the interval to one chunk, in memory
  only). (a) Every head post equals the head every-chunk snapshot at its
  chunk; (b) every base post equals the base every-chunk snapshot at its
  chunk; (c) the base and head every-chunk snapshots are equal at every chunk
  (`deepStrictEqual`, excluding nothing). Inputs: the three fixtures looped to
  60 s, and the notch-real voices, at 44.1 and 48 kHz, with pitch hints from
  the real pitch worker relayed per chunk as the hook relays them.
- **G3 Tests.** `npm run lint`, `npm run test:unit` (including the worker
  recovery, narrowband and overload tests, and a new post-clock test),
  `npm run test:resonance-lab` and `npm run build` pass.
- **G4 Replicas.** Each of the seven copies imports `createPostClock`
  (a source test asserts it). Where a copy can run on public data available
  here, its own parity check against the real worker reports no mismatch
  (`faster.mjs` "worker parity N/N", `switch-asymmetry.mjs` parityBad 0,
  `mobile/chain.mjs` mismatch 0). Copies that cannot run are listed.
- **M1 In the built app** (Chrome, `scripts/resonance/mobile/timing-run.mjs`,
  base and head `dist`, the fake microphone at its default rate and at 48 kHz,
  60 s): the head's mean interval between state posts must be within
  195–205 ms. Base and head mean / max intervals are reported.

## Effect measured (reported, no bar)

- **M2 Freshness at the cue strip's 250 ms ticks:** mean and max age of the
  newest post at a tick, base vs head, from G2's post times at four tick
  phases (0 / 62.5 / 125 / 187.5 ms). Expected from the arithmetic: mean about
  112 → 100 ms, max 225 → 200 ms.

## Disclosure measurements (bars decide only whether the change pauses)

- **D1 Pitch-only warning** (`src/ml/pitch-only-warning.js`, the shipped
  A40 + KP8-3 + DS10 with KS-Q5). Paired replay, identical in every input
  except the times of the resonance posts.
  - Sessions: LibriSpeech test-clean, all 40 readers (20 F / 20 M), assembled
    as `scripts/heard-as/pitch-only/build_jobs.py` assembles its sets: `natL`
    = the first ≥ 300 s of a reader's utterances in corpus order (natural);
    `hcsL-PO` = the first ≥ 170 s natural, then the next ≥ 40 s pitch only
    (F0 × 1.7041 for men, ÷ 1.7041 for women, envelope unchanged). Pitch
    engine: WORLD as in `build_jobs.py` if pyworld installs here, else Praat
    PSOLA through parselmouth; the results name the engine (both arms get the
    same audio, so the engine does not bias the comparison).
  - Chain, cached once per session: the real pitch worker with FireRedVAD
    (voice gate on, as shipped), and the gender worker's chain (utterance
    gate, Silero speech detector, the q8-v2 classifier every 450 ms). The real
    resonance worker (head tree) is logged at every chunk; the posts at
    225 ms (the old schedule, legacy clock) and at 200 ms (the new clock) are
    taken from that log (G2 (c) shows the per-chunk state does not depend on
    the schedule). Hook and panel emulation — panel update every 2 s plus its
    250 ms first-reading check, phases 0 / 500 / 1000 / 1500 ms — drive the
    real heard-as aggregator and the real warning module; within a chunk the
    order is pitch → ML → resonance.
  - Outcomes, with the warning note's §8.6 / Appendix I §4 definitions:
    failure set (shown estimate vs listener share ≥ 20 points; identical in
    both arms, since the panel does not read resonance), hits within 10 s and
    15 s per base sex, natural false alarms per sex (reader-balanced and
    update-weighted), the per-reader maximum, and the share of eligible
    updates whose on / off is the same in both arms.
  - Bars (Δ = 200 ms − 225 ms): |Δ hits within 10 s| ≤ 0.03 per base sex;
    |Δ natural false alarms| ≤ 0.3 points per sex, both weightings;
    |Δ per-reader maximum| ≤ 5 points. Any miss pauses the change before the
    pull request for a decision.
  - Also reported, no bar: the late switch-on at T60 (panel phase 0), hits and
    natural false alarms.
  - If the chain cannot be rebuilt faithfully, D1 is reported as not measured
    and the change pauses for a decision.
- **D2 K4 resonance-row hold** — the bar closest to failing in
  [resonance-row-hold-narrow-2026-11-01.md](resonance-row-hold-narrow-2026-11-01.md)
  ("Confirmation results (2026-11-01)", "Noise guards (§9)", cell
  "speech-free L1 −48, cold", 160 clips: largest per-clip excess +14.17,
  fs__873562, bar +15.00). Re-run that cell, BASE and
  K4 arms, with (a) the legacy 225 ms clock and (b) the 200 ms clock.
  - (a) must reproduce the note's pooled Δ drawn / Δ not idle (+0.12 /
    +0.12) and the largest per-clip excess (+14.17, fs__873562) within ±0.01
    points; if it does not, the difference is reported and (a) vs (b) is read
    as a paired comparison only.
  - Bars on (b): K4's own — no clip over +15.00; pooled Δ drawn ≤ +1.00;
    Δ not idle ≤ +2.00. A miss pauses the change for a decision.
  - The other K4 cells are not re-run (stated in the results).

## Browser checks (regression, pass / fail as each smoke defines)

`scripts/voice-gate-smoke.mjs`; `scripts/cue-strip-smoke.mjs` at the desktop
and phone viewports, inputs rebuilt from LibriSpeech test-clean readers as
`scripts/cue-strip-smoke-wavs.mjs` expects, and `--pitch-only` from D1's
stimuli if their format fits (`--pitch-only-late` cannot run: its §8.8 jobs
were never committed); `scripts/resonance-lab/lab-layout-smoke.mjs
--panel=0`; `scripts/resonance/chrome-cpu.mjs` main thread, base vs head, three
alternating pairs (reported, no bar — timing on this shared machine is noisy).

## Not re-measured (stated in advance)

Every other committed figure measured at 225 ms posts gets a dated line in its
note instead of a re-run: the narrowband first-dot and live times, the shown
start medians, the resonance-faster latency budget and the E-ewm2.5 guard
outcomes, the voice-gate resonance-row shares, the restart figures, and the
other K4 cells. Times among them would move by up to one post (≤ 0.225 s),
shares slightly.
