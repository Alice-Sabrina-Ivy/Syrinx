# Resonance worker: a state post every 200 ms of audio (2026-12-14)

Branch `resonance-200ms`, from `main` 414a1e9. Public data only. User
decision 2026-12-14: the resonance worker posts every 200 ms of audio, as its
docs always said ("resonance needed less latency anyway, even if it's a small
improvement").

The pre-registration
[resonance-post-200ms-prereg-2026-12-14.md](resonance-post-200ms-prereg-2026-12-14.md)
was committed and pushed with the engine startup pre-registration and no
code (f7096e3, sha256
3b5a7198b4bbe2d0543d992f1db79e2a0475adeb0356a49fc7e5d218d8d4e120) before
any result of the change was computed.

**Result.** Every correctness guard passes (G1–G4, M1). Both disclosure
measurements are inside their bars, so the change did not pause:
- D1: the pitch-only warning gives the same hits and false alarms at 200 ms as
  at 225 ms.
- D2: the K4 resonance-row hold's closest cell is unchanged.

Posts are 200 ms apart instead of 225 ms. At 44.1 kHz one interval in about
275 is 224.9 ms, where the clock carries its remainder. The newest resonance
post seen at a cue-strip tick is about 12.7 ms younger on average (M2). Ages
are counted on the audio clock from the end of the posting chunk; worker
processing and relay time are not included.

## 1. What was wrong

The worker added each chunk's `length / sampleRate` to a float and posted when
the sum reached 0.2 s. Eight 25 ms chunks sum to 0.19999999999999998, so it
posted on the 9th chunk: every **225 ms**, at every capture rate (the 44.1 kHz
capture chunk is `Math.floor(44100 × 0.025)` = 1102 samples, and 8 of them
make 0.19991 s). Each post also discarded the overshoot.

- This had been so since the worker was added (539398f, 2026-10-07), while
  CLAUDE.md and the worker's header said "every 200 ms of audio".
- Seven study harnesses copied the same float sum (§2), so their figures
  matched the worker post for post, on the 225 ms grid.
- `scripts/resonance/mobile/pause-report.mjs` (lines 14–15) already said "one
  post per 9 chunks = 225 ms". It is hashed in `narrow-freeze.json` and stays
  unedited.

## 2. The change

- **`src/resonance/postClock.js` (new, no imports).**
  `createPostClock(sampleRate, everyS = 0.2)` counts samples. Its interval is
  `Math.round(everyS × sampleRate)`: 9600 at 48 kHz, 8820 at 44.1 kHz, 3200 at
  16 kHz. `add(n)` returns true when a post is due and keeps the remainder past
  the whole intervals. `reset()` starts a full interval.
  - The result: a post every 8 chunks at 16 / 48 kHz, and every 200 ms on
    average at 44.1 kHz (8 chunks, with a 9th about once in 275 posts).
- **`resonance-worker.js` (77e94aa).**
  - The clock counts in the same place, and under the same conditions, as the
    float sum did. Nothing is counted while backing off from an error or an
    overload, before the engine is ready, or for an empty chunk.
  - The overload notice's forced post still resets the count.
  - Post contents are untouched.
- **The seven harness copies** now import the same clock:
  - `scripts/resonance/faster.mjs`, `faster-cpu.mjs`, `start-reference.mjs`,
    `switch-asymmetry.mjs` and `switch-cand.mjs`;
  - `mobile/chain.mjs` and `mobile/timing-drops.mjs`.

  `--post-clock=legacy` selects the old schedule. It comes from a
  measurement-only module, `scripts/resonance/legacy-post-clock.mjs`, which
  reproduces the float sum decision for decision. Each process prints its
  clock once on stderr.
- **`mobile/sbs/sbs-replay.mjs`.**
  - Before: it inferred the live worker's start from the median gap between
    its first posts. With the sample clock at 44.1 kHz that started the replay
    one chunk late, and 0 of 295 posts landed on their live chunk in a
    synthetic log.
  - Now: it starts where a fresh copy of the replayed tree's own clock first
    posts on the live first post's chunk.
  - After the review (§8), that start is kept only if the clock, run on from
    it, reproduces the gaps between the first live posts. Otherwise the median
    gap decides, as before. This covers a live log from the other app
    version, which would otherwise start one chunk off at 48 kHz.
- **Tests.**
  - `tests/resonance/post-clock-test.js` (new): the clock at every capture
    rate, irregular chunks, the old float sum's 266 posts per minute.
  - `tests/resonance/post-clock-replicas-test.js` (new):
    - every copy imports the clock;
    - no float-sum post throttle remains under `scripts/` or `src/`, apart
      from the legacy clock's own;
    - the legacy clock's 266 vs 300 posts;
    - the K4 report code still matches its freeze;
    - the replay start rule.
  - `tests/resonance/resonance-worker-recovery-test.js`:
    - five posts in 1 s at 48 kHz;
    - five posts in 41 chunks of 1102 samples at 44.1 kHz;
    - a bad sample rate gives a load error.
- **Two `src` changes after the measurements, from the review (§8).** The
  `sbs-replay.mjs` gap check above, and its two test cases, also came after
  them.
  - The worker creates its clock inside init's `try`. A bad sample rate is now
    a load error with a status instead of an unhandled rejection. Before
    `ready`, no chunk is counted either way.
  - A comment correction in `postClock.js`.

  G1, G2 and M2 were re-run on the final `src`, and their summaries are
  identical to the first run.

## 3. Correctness guards

### G1 Schedule (Node, the real worker): PASS

[scripts/resonance/post-clock-check.mjs](../scripts/resonance/post-clock-check.mjs)
ran the real resonance worker of both trees:
- Input: 60 s of public speech, the three committed LibriSpeech lab fixtures
  in turn, four times.
- Pitch hints: from the real pitch worker without the voice detector (voice
  gate off), relayed after each chunk as the hook relays them.
- Chunking: the capture paths' chunks (400 / 1102 / 1200 samples), and seeded
  irregular chunks of 5–50 ms.

| Condition | Head (200 ms clock) | Base (float sum) |
|---|---|---|
| 16 kHz, 400-sample chunks | 300 posts, first at chunk 8, all on their mark, 200.000 ms | 266, first at chunk 9, 225.000 ms |
| 16 kHz, irregular | 300, latest 45.6 ms after the mark, mean 199.865 ms | 276, mean 217.0 ms |
| 44.1 kHz, 1102-sample chunks | 300, first at chunk 9, latest 24.9 ms after the mark, mean 199.917 ms (177.1–224.9) | 266, first at chunk 9, 224.898 ms |
| 44.1 kHz, irregular | 300, latest 48.3 ms after the mark, mean 199.945 ms | 277, mean 216.6 ms |
| 48 kHz, 1200-sample chunks | 300, first at chunk 8, all on their mark, 200.000 ms | 266, first at chunk 9, 225.000 ms |
| 48 kHz, irregular | 300, latest 47.9 ms after the mark, mean 199.918 ms | 275, mean 217.8 ms |

Every head post falls at or after its 200 ms mark and less than one of its own
chunks later. No run posted an overload or error status.

In the 44.1 kHz capture-chunk condition the 60 s ends on a 98-sample chunk,
which completes the 300th interval. With whole chunks only the count is 299,
as in the unit test. Both counts are within the bar.

### G2 Contents unchanged: PASS

Each tree's worker was also run with a post at every chunk. That copy was
made in memory by a module load hook on a second import of the worker; no
file was edited.

There were 14 conditions, all at 44.1 and 48 kHz in capture chunks:
- each of the three fixtures looped to 60 s;
- the three in turn (60 s);
- the three public held voices of `tests/dsp/data/notch-real/` at their own
  length.

| Check | Mismatches |
|---|---|
| (a) each head post vs the head every-chunk snapshot at its chunk | 0 / 2,694 |
| (b) each base post vs the base every-chunk snapshot at its chunk | 0 / 2,388 |
| (c) base vs head every-chunk snapshots, every chunk (`deepStrictEqual`, whole message, nothing excluded) | 0 / 21,579 |

The posts carry a position in 2,411 of the 2,694 head posts, with verdicts
stale / silent / warming / score / pause / sustained. As a sensitivity check,
1,992 of the 2,694 head posts (and 1,829 of the 2,388 base posts) differ
from the snapshot one chunk earlier, so the comparison can see a difference.

The two trees' engines also differ by the engine startup change
([resonance-engine-startup-2026-12-14.md](resonance-engine-startup-2026-12-14.md)),
so (c) covers that change too. The same checks on the G1-only conditions
(16 kHz, irregular chunks) also found nothing: 0 / 1,200, 0 / 1,094 and
0 / 8,958. These were not pre-registered.

### G3 Tests: PASS

Run on the final tree:
- `npm run lint` clean;
- `npm run test:unit` 81 / 81 scripts, including the worker recovery,
  narrowband and overload tests and the two new post-clock tests;
- `npm run test:resonance-lab` all parity checks, then 89 / 0;
- `npm run build` clean.

### G4 Replicas: PASS

Each of the seven copies imports `createPostClock`
(`post-clock-replicas-test.js` part (a); the whole test passes 36 / 36).
Parity against the real head resonance worker ran at 48 kHz with 1200-sample
chunks, on public LibriSpeech test-clean (for `mobile/chain.mjs`, D2's 191
public noise streams):

| Copy | Own parity check |
|---|---|
| `faster.mjs bins --worker` | 2,580 / 2,580 posts equal (6 streams, 516 s) |
| `switch-asymmetry.mjs` | parityBad 0 on every stream and arm (2,160 posts); 0 with `--cand=c2-h3.0` (1,080). parityBad counts worker posts the replica misses or gets wrong, not extra replica posts (a one-way check, as before); under `--post-clock=legacy` it reports 240 of 270 per arm |
| `start-reference.mjs cue --worker` | 0 mismatches in 2,047 posts (409 s). This check compares each worker post with the replica's state at that chunk, so it cannot see the schedule (it also gives 0 with `--post-clock=legacy`); a trace of the replica shows it posting every 0.2 s, 1,011 posts on a 202 s stream, as the worker does |
| `mobile/chain.mjs --worker` | 0 mismatches in 57,300 posts (D2's 191 streams) |
| `mobile/timing-drops.mjs` (no check of its own) | a one-off comparison on its no-loss stream: 2,700 / 2,700 posts equal |
| `switch-cand.mjs` (no check of its own) | recorded mode: dot and row state equal the worker's on 8,640 / 8,640 chunks |
| `faster-cpu.mjs` | timing only; runs |

Two further checks on the harness copies:
- With `--post-clock=legacy`, `mobile/chain.mjs` reproduces the base tree's
  chain output exactly on 60 s of the fixtures: the same 266 posts, 399
  bins and detector values.
- `switch-cand.mjs`'s replay mode cannot check today's worker under either
  clock (about 90 % of posts unmatched). It rebuilds the plain 5 s median,
  while the worker shows the restart and the E-ewm2.5 weighted median. This
  is not new.

### M1 In the built app: PASS

Headless Chrome 158 ran the built app with the fake microphone playing
100.7 s of LibriSpeech test-clean (readers 121 then 1089, 48 kHz WAV), using
`scripts/resonance/mobile/timing-run.mjs` with 60 s per run. Intervals are in
audio time, from the worker-side chunk count; the capture `contextTime`
agrees. `scripts/resonance/mobile/timing-post-intervals.mjs` (new) computes
both.

| Condition | Head mean (bar 195–205 ms) | Head min / max | Base mean = max |
|---|---|---|---|
| default rate: 44.1 kHz, MSTP, 1102-sample chunks; 3 runs per tree | 199.99 ms | 199.91 / 224.90 ms | 224.90 ms |
| 48 kHz: `?sr=48000&capture=audiocontext`, 1200-sample chunks; 2 runs per tree | 200.00 ms | 200.00 / 200.00 ms | 225.00 ms |

- **The one head interval of 224.90 ms** is the clock carrying its remainder:
  a 9th chunk once, at post 275. Replaying the clock's arithmetic reproduces
  every interval in all three head runs at that rate.
- **48 kHz needs the AudioContext path.** `?sr=48000` alone leaves Chrome's
  fake device at 44.1 kHz on the MSTP path, so one run per tree under it
  counts as a 44.1 kHz run.
- **Wall-clock arrival on the page** follows the audio schedule: head mean
  200.0 ms, base 224.9 ms.

## 4. Effect (M2, reported, no bar)

This uses G2's post times, each at the end of its chunk on the audio clock.
The cue strip's 250 ms ticks were placed at phases 0 / 62.5 / 125 / 187.5 ms,
8,584 ticks per arm. The table gives the age of the newest post at a tick:

| | Base mean / max | Head mean / max |
|---|---|---|
| pooled (a post exactly at the tick counts as seen) | 109.0 / 224.8 ms | 96.3 / 199.9 ms |
| pooled (not yet seen) | 115.2 / 225.0 ms | 102.6 / 200.0 ms |
| 44.1 kHz | 111.8 / 224.8 ms | 98.9 / 199.9 ms |
| 48 kHz (seen / not yet seen) | 106.2 / 212.5 · 118.6 / 225.0 ms | 93.6 / 187.5 · 106.1 / 200.0 ms |

The newest post is 12.5–12.9 ms younger on average, and the oldest seen at a
tick falls by 25 ms. At 44.1 kHz the one 224.9 ms interval in about 275
(Result, M1) can still leave a post up to 224.9 ms old; none of M2's ticks
fell in its last 25 ms. This matches the arithmetic: a mean of about 112 → 100 ms, a
max of 225 → 200 ms. The two tie conventions bracket it.

Main-thread and resonance-worker CPU in Chrome
(`scripts/resonance/chrome-cpu.mjs`, panel off, three alternating pairs, all
runs at real time) did not change beyond run-to-run spread:

| Thread | Base | Head |
|---|---|---|
| Main | 104.2 / 104.6 / 105.7 ms per audio s | 103.5 / 105.7 / 103.1 |
| Resonance worker | 13.5 / 13.4 / 13.3 | 13.7 / 13.5 / 13.2 |

Timing on this shared desktop is indicative only.

## 5. D1 — the pitch-only warning: within every bar

This is a paired replay of `src/ml/pitch-only-warning.js` (A40 + KP8-3 + DS10
with KS-Q5), identical except for when the resonance posts come. The harness
is [scripts/heard-as/pitch-only/cadence/](../scripts/heard-as/pitch-only/cadence/README.md).

**Sessions.** All 40 LibriSpeech test-clean readers (20 women, 20 men), two
sessions each: 80 sessions, 21,719 s of audio.
- `natL`: the first ≥ 300 s of natural reading.
- `hcsL-PO`: the first ≥ 170 s natural, then the next ≥ 40 s with only the
  pitch moved, × 1.7041 up for men and ÷ 1.7041 for women. The shift was made
  through WORLD (pyworld 0.3.5) with the envelope unchanged, and started
  175.5–193.5 s into the session.

test-clean is listed in CLAUDE.md as used (not fresh). That does not matter
here: D1 compares two post schedules on the same audio, not a rule on new
speakers.

**Chain.** Cached per session:
- the real pitch worker with the real FireRedVAD voice gate;
- the gender worker's chain exactly as `scripts/heard-as/chain.mjs replay()`
  runs it (utterance gate, Silero, the q8-v2 classifier every 450 ms);
- the real head resonance worker made to post at every chunk.

The 225 ms and 200 ms arms take that worker's state at the legacy clock's
chunks and the new clock's chunks. A hook and panel emulation (the 2 s update
and the 250 ms first-reading check, phases 0 / 500 / 1000 / 1500 ms) drove
the real heard-as aggregator and the real warning.

Chain checks, all zero:
- the pitch posts equal the worker's without the detector (868,382 posts);
- the emulated gender worker equals `replay()`;
- the shipped head worker's 108,555 posts at 200 ms equal the every-chunk log
  at their chunk;
- the base tree's 96,501 posts at 225 ms equal it too.

| Outcome | 225 ms | 200 ms | Δ | Bar on \|Δ\| |
|---|---|---|---|---|
| Hits within 10 s, male base | 0.9615 | 0.9615 | 0 | ≤ 0.03 |
| Hits within 10 s, female base | 0.8805 | 0.8805 | 0 | ≤ 0.03 |
| Natural false alarms, men, reader-balanced | 0.3025 % | 0.3025 % | +0.0001 pp | ≤ 0.3 pp |
| Natural false alarms, men, update-weighted | 0.2946 % (33 / 11,201) | 0.2946 % (33 / 11,202) | −0.00003 pp | ≤ 0.3 pp |
| Natural false alarms, women, reader-balanced | 0.0692 % | 0.0691 % | −0.0001 pp | ≤ 0.3 pp |
| Natural false alarms, women, update-weighted | 0.0700 % (8 / 11,421) | 0.0700 % (8 / 11,424) | −0.00002 pp | ≤ 0.3 pp |
| Per-reader maximum, men (natL_672) | 4.393 % | 4.393 % | 0 | ≤ 5 pp |
| Per-reader maximum, women (natL_1284) | 1.214 % | 1.212 % | −0.002 pp | ≤ 5 pp |

Reported, with no bar:
- **Hits within 15 s:** 1.000 male base and 0.926 female base, in both arms.
  The median first warning came 6.9 s (men) and 7.7 s (women) after the
  shift.
- **On / off identity.** The warning's on / off was the same in both arms on
  38,254 of the 38,259 updates eligible in either arm, and on all 22,630
  natural-reading updates eligible in either arm. The 5 differences are in two pitch-shifted
  sessions and change no hit and no false alarm.
- **Late switch-on at 60 s:** hits within 10 s were identical in both arms
  (13 / 14 men, 15 / 17 women). Natural false alarms were the same count in
  both arms: men 8 warned updates (0.3213 % reader-balanced in both; 8 of
  2,472 vs 8 of 2,471 eligible updates), women 2 of 2,491 (0.08 %). The
  per-reader maxima were 4.80 % (natL_672) and 1.63 % (natL_1284) in both
  arms.

The failure set is the same in both arms by construction: the panel's
estimate never reads resonance. It held 13–14 of 20 men and 16–17 of 20 women
per phase.

The hit and false-alarm figures of the warning's app-cadence studies
(§8.5–§8.9 of its note) were measured at the worker's real 225 ms cadence;
the earlier studies fed the resonance state on 2 s ticks (apart from §8.4's
24-session review re-check, fed at the live cadence), and §8.9's memory
bound used a simulated session with states every 200 ms. The committed
fixture `tests/ml/fixtures/pitch-only-golden.json` has 902 resonance events,
all following 225 ms posts: each event's time is a multiple of 225 ms (301)
or 50 ms before one (601), and every gap between consecutive events is a
multiple of 225 ms ± 50 ms (888 of 888).

## 6. D2 — the K4 resonance-row hold: within every bar

This re-runs the K4 confirmation cell closest to its bar:
"speech-free L1 −48, cold" in
[resonance-row-hold-narrow-2026-11-01.md](resonance-row-hold-narrow-2026-11-01.md),
"Confirmation results (2026-11-01)" › "Noise guards (§9)". The cell is 160
public noise clips, each a 60 s noise-only stream from a cold start. Every
clip was rebuilt from the committed list and sha256-checked.

The chain is the one the confirmation used:
- `narrow-confirm-chain.mjs`;
- `pause-row.mjs`, with the real DSP worker and the real hook;
- `narrow-report.mjs --set=fresh --arms=BASE,K4`, whose frozen-code check
  passes (17 items).

It ran once per clock.

| | (a) legacy 225 ms clock | (b) 200 ms clock | Bar on (b) |
|---|---|---|---|
| BASE → K4 drawn | 3.83 → 3.95 % | 3.83 → 3.95 % | |
| Δ drawn | +0.117 | +0.117 | ≤ +1.00 |
| Δ not idle | +0.117 | +0.117 | ≤ +2.00 |
| Largest per-clip excess | +14.17 (fs__873562) | +14.17 (fs__873562) | no clip > +15.00 |
| "Keep talking…" Δ | +0.00 | +0.00 | (K4's own guard ≤ +0.5) |

**(a) reproduces the note.** Every K4 value in the published row is
reproduced at its rounding: BASE 3.83, Δ drawn +0.12, Δ not idle +0.12,
"keep talking…" +0.00, largest clip +14.17 on fs__873562. The unrounded
values (+0.116927, +0.116927, +14.166667) are within 0.0033 of the
published ones. The row's C1 columns were not re-run (`--arms=BASE,K4`).

**Paired, (b) vs (a).**
- K4's excess over BASE is the same on all 160 clips.
- The new clock moves the drawn time of BASE and K4 together on 9 clips, by
  0.25–0.5 s each.
- Under each clock, wherever both BASE and K4 draw, the thumb's position is
  the same (K4's own G2: 0 differences on 49,225 / 49,263 render points).
- The talker cell came out of the same run (31 clips, information only): Δ
  +0.97 / +0.97 and the largest clip +5.92 under both clocks, as published.

Worker parity:
- The 200 ms replica equals the real head resonance worker on 57,300 of
  57,300 posts.
- Against the legacy replica the same check counts 767 mismatches per
  stream: 500 chunks where only one side posts, plus 267 worker posts with
  no replica post. A stream has 300 worker posts and 266 replica posts, so
  this counts mismatches, not posts; all of it is the schedule difference.
  (Counted afterwards by a one-off script on the legacy run's cached pitch
  messages, with `chain.mjs`'s own parity function.)
- At the chunks where both clocks post, the two replicas are equal in every
  field.

The other six K4 cells were not re-run, as pre-registered.

## 7. Browser checks

All on the head build in headless desktop Chrome, on a shared machine.

- **`scripts/cue-strip-smoke.mjs`:**
  - desktop 116 / 116 and phone 111 / 111, with `--pitch-only`;
  - without the pitch-only part these are 103 and 97 checks, the same counts
    as the 2026-10-28 and 2026-11-01 runs;
  - inputs: LibriSpeech test-clean readers 121 and 61 (25 utterances each),
    and D1's `hcsL_4970_PO` / `hcsL_908_PO` for the pitch-only part;
  - the warning came 8.1 s (woman) and 8.4–8.5 s (man) after the shift, never
    before it, and stayed on 76 / 76 samples.
- **`--pitch-only-late`:** not run; its §8.8 jobs were never committed.
- **`scripts/resonance-lab/lab-layout-smoke.mjs --panel=0`:** 78 / 78, run in
  two parts (33 + 45) to stay under a 10-minute command limit.
- **`scripts/voice-gate-smoke.mjs`:** 32 / 33 on head, and 32 / 33 on base
  too. On both trees the same check fails: "catch-up after the model loads:
  every hop's detector time < 25 ms". Head maxima were 26.1 / 27.1 ms, base
  29.4 / 28.1 ms. This is the open first-use catch-up issue
  ([voice-gate-catchup-2026-10-21.md](voice-gate-catchup-2026-10-21.md)) in
  the pitch worker's voice detector, which this change does not touch.

## 8. Code review

An adversarial review of the branch found no correctness defect in `src`.

**Overload and error paths.** It drove the real base and head workers with
the same simulated CPU load at 48 and 44.1 kHz:
- Both tripped the overload guard on the same chunk, made one forced post
  there, and resumed on the same chunk.
- With the third state post made to throw (at 48 kHz base at chunk 26, head
  at chunk 23; at 44.1 kHz 26 and 24, since their posts fall on different
  chunks), both posted an error and were ready again 81 chunks later
  (48 kHz: 107 and 104; 44.1 kHz: 107 and 105). At 48 kHz the head's next
  post came one full interval (8 chunks) after it resumed: the throwing post
  had used up its interval. At 44.1 kHz it came 8 chunks after resuming,
  with the 1090-sample remainder carried.

**Engine.** It confirmed the engine change on 36 more base-vs-head cases,
outside the 285 of the engine startup check
([resonance-engine-startup-2026-12-14.md](resonance-engine-startup-2026-12-14.md)).

**Findings and what was done.**
- **`sbs-replay.mjs`'s start with a live log from the other app version**
  (one chunk off at 48 kHz): fixed (§2), with a test for both directions.
- **A bad init sample rate** threw before any status: the clock is now made
  inside the `try`, with a test.
- **The `postClock.js` comment** on chunks of two or more intervals:
  corrected.
- **`switch-asymmetry.mjs`'s parity check counts one direction only**
  (as before; left as is). `parityBad` counts worker posts with a missing or
  different replica post, not replica posts on chunks where the worker did
  not post, so G4's "parityBad 0" for that copy cannot see a replica that
  posts on extra chunks. `faster.mjs` and `mobile/chain.mjs` count both
  directions; `start-reference.mjs`'s check cannot see the schedule at all
  (G4).
- **Coverage (left as is).** No committed test drives the overload path
  through the real worker, and the recovery test does not check where the
  next post falls after a throwing post. The review's one-off driver checked
  both (above).
- **Re-analysing old runs (left as a note).** Records do not store the
  clock, so re-analysing runs from before 2026-12-14 needs
  `--post-clock=legacy`. That applies to `switch-cand.mjs` replays of old
  `switch-asymmetry` runs. `sbs-predict.mjs` is different: it compares fresh
  `--worker` children (its own shard processes, which run `chain.mjs`'s
  replica on the 200 ms clock because the launcher does not pass the flag
  on) with base runs cached at 225 ms, so the two grids mix until those
  base runs are regenerated.

  Launchers that spawn harness children with fixed arguments do not pass the
  flag on: `channel-queue.mjs`, `distance-queue.mjs`, `sbs/sbs-predict.mjs`,
  `sbs/sbs-analyze.mjs` and the shell queues. Each child prints its clock on
  stderr (`sbs-predict.mjs` shows a child's stderr only when it fails).

## 9. Not re-measured

Every other committed figure measured at 225 ms posts got a dated note
instead of a re-run, as pre-registered. The pre-registration listed figures,
not notes; three notes below hold figures it did not list and got the same
dated note: resonance-cue-cpu-2026-10-07.md (posts per second),
resonance-row-hold-2026-10-28.md (`mobile/chain.mjs` strip replays) and
resonance-phone-vs-desktop-2026-10-28.md (`mobile/chain.mjs` and browser
runs). Times there would move by up to one
post (≤ 0.225 s; −12.5 ms on average), and shares slightly. The dated notes
are in:
- [resonance-faster-2026-10-26.md](resonance-faster-2026-10-26.md): the posting
  stage's mean wait was 0.1125 s, not 0.1, and U3 would have saved ~62 ms;
- [resonance-switch-asymmetry-2026-10-21.md](resonance-switch-asymmetry-2026-10-21.md);
- [resonance-start-reference-2026-10-26.md](resonance-start-reference-2026-10-26.md);
- [noise-detector-tryout-resonance-2026-10-21.md](noise-detector-tryout-resonance-2026-10-21.md);
- [voice-gate-resonance-row-2026-10-21.md](voice-gate-resonance-row-2026-10-21.md);
- [resonance-narrowband-2026-10-19.md](resonance-narrowband-2026-10-19.md):
  the first dot at 4.05 s = 18 × 0.225 s;
- [resonance-cue-cpu-2026-10-07.md](resonance-cue-cpu-2026-10-07.md): 4.44
  posts / s;
- [resonance-row-hold-narrow-2026-11-01.md](resonance-row-hold-narrow-2026-11-01.md):
  D2, and the other six cells not re-run;
- [heard-as-pitch-only-warning-2026-10-07.md](heard-as-pitch-only-warning-2026-10-07.md):
  D1;
- [resonance-row-hold-2026-10-28.md](resonance-row-hold-2026-10-28.md): the
  C1 hold's strip replay;
- [resonance-phone-vs-desktop-2026-10-28.md](resonance-phone-vs-desktop-2026-10-28.md):
  the T50 / T90 switch times and the browser runs.

## 10. Deviations from the pre-registration

**G1**
- The pre-registration does not name G1's audio: it was 60 s of real speech
  (the three fixtures in turn) with the real pitch worker's hints.
- Each condition is exactly 60 s, so the last chunk is cut to fit (§3, G1).

**G2**
- The every-chunk copy makes the clock always due, instead of setting the
  interval to one chunk. The effect is the same: one post per chunk, checked
  in both trees.
- A fourth input was added: the three fixtures in turn.
- The notch-real voices ran at their own length, not looped.

**G4**
- Every parity check ran at 48 kHz with 1200-sample chunks only.
- `switch-asymmetry.mjs`'s source was built from `faster-prep.py`'s 54 s
  clips in (chapter, utterance) order; the resonance-lab r1 manifests are not
  available here.
- `start-reference.mjs`'s own worker check cannot see a schedule
  difference, so a trace run (`--log`) was added to show the replica's post
  times.
- `timing-drops.mjs`'s input was rebuilt by a one-off copy of
  `timing-wav.mjs`'s splicing (`timing-wav.mjs` reads the dev-split list).

**M1**
- 48 kHz needed the AudioContext capture path (§3, M1).
- `timing-run.mjs` starts the app with the "Likely heard as" panel on, its
  default. The schedule counts audio only.
- The 44.1 kHz rows have three runs per tree, because the MSTP runs that
  asked for 48 kHz got 44.1 kHz.

**D1**
- The late switch-on at 60 s follows §8.8's definition: models ready at
  64.05 s.
- The performance clock was frozen in the pitch and resonance stages, so
  FireRedVAD's "slow" switch-off and the overload guard cannot fire: a device
  that keeps up.
- ML messages arrive in the chunk of their decision, with no inference delay
  (the §8.5 harness used 50 ms).
- With the panel on from the start, the classifier, Silero and FireRedVAD
  were ready before the first chunk, and the panel's timers ran on the audio
  clock.

**D2**
- The runner has no class filter, so all 191 clips ran. The talker cell came
  out as a by-product, information only.
- 133 Freesound previews were fetched only up to ~68 s, by HTTP range, because
  the CDN was slow. Only the 60 s clip used was checked, against its listed
  sha256.

**Browser checks**
- `cue-strip-smoke --pitch-only` ran one voice per run.
- `lab-layout-smoke` ran in two parts.
- The base comparison for the voice-gate smoke served `build/dist-base`
  through a local one-off wrapper.

**Tests**
- During the measurements `test:unit` was run file by file through a wrapper,
  to stay under a 10-minute command limit. G3 above is the final
  `npm run test:unit`.
