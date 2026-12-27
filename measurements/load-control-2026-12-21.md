# What stops when the computer is full (2026-12-21, corrected 2026-12-22)

Plan: [load-control-prereg-2026-12-21.md](load-control-prereg-2026-12-21.md) (247570e; amendment 1, d528b1b;
after a review amendments 2, 06285af, and 3, 1d98d19), each committed before the results it is about, but for what
amendment 3 says about itself. Base 48c48d8. Public and synthetic audio only.

**Result.** The voice detector steps aside while the sound has waited more than **0.1 s** for the pitch worker, and
comes back by itself; it is no longer switched off for the session. One stop of 0.7 s used to be enough for that.
Hops it skips in sound without a voice stay hidden for **0.2 s** after its last "no". The page stops the resonance
network first when the pitch or DSP worker stays behind. **One cost, below:** on a device a little too slow
for the detector the line stays about 0.12 s behind for as long as that lasts. The old rule gave the detector up
there and was then on time.

**The first version was wrong** (7921c07; this note said "in no scene are the pitch messages later"). It added up
how long each chunk took, and missed the time between two chunks. With 0.3 ms of that a chunk and a detector of
30 ms a call it was 7.3 s late after 10 minutes and still falling behind, and reported 0.08 s. After a sleep of the
computer it did without the detector for as long as the sleep had been. Now the wait of each chunk is measured.

## 1. The voice detector (part A)

`scripts/live-timing/full-computer.mjs`: the real pitch worker and the real model on a clock of its own, given
costs. Three voices (one woman, two men), 120 s; S7, S10 and S13 600 s. "Late" = a post minus the end of its chunk.
"Low pitches lost" = hops without a pitch that have one in S1, because only the detector can confirm it. "Now" =
LIMIT 0.1 s, KEEP 0.2 s.

| Scene | Rule | Longest late | > 0.25 s late | > 0.1 s late | Hops decided | Back after | Low pitches lost |
|---|---|---|---|---|---|---|---|
| S1 no load | both | 2 ms | 0.0 s | 0.0 s | 100.0 % | - | 0 |
| S2 one stop of 0.7 s | old | 702 ms | 0.5 s | 0.6 s | 9.9 % | never | 3-73 |
| | **now** | 702 ms | 0.5 s | 0.6 s | 100.0 % | 0.0 s | 0 |
| S3 eight of 0.7 s | old | 702 ms | 3.8 s | 5.0 s | 9.9 % | never | 3-73 |
| | **now** | 702 ms | 3.8 s | 5.0 s | 100.0 % | 0.0 s | 0 |
| S4 one of 3 s | old | 3002 ms | 2.8 s | 3.0 s | 9.9 % | never | 3-73 |
| | **now** | 3002 ms | 2.8 s | 3.0 s | 99.1-99.2 % | 0.0 s | 0 |
| S5 one of 10 s | old | 10002 ms | 10.0 s | 10.2 s | 9.9 % | never | 3-73 |
| | **now** | 10002 ms | 10.0 s | 10.2 s | 93.1 % | 0.0 s | 0-3 |
| S6 full PC | old | 407 ms | 1.6 s | 12.0 s | 100.0 % | - | 0 |
| | **now** | 405 ms | 1.1 s | 10.7 s | 100.0 % | - | 0-1 |
| S7-15, S7-24 | both | 16, 25 ms | 0.0 s | 0.0 s | 100.0 % | - | 0 |
| S7-30 | old | 528 ms | 1.5 s | 2.3 s | 0.3 % | never | 26-466 |
| | **now** | 131 ms | 0.0 s | 599.7 s | 100.0 % | - | 0 |
| S7-40 | old | 529 ms | 0.7 s | 1.1 s | 0.1 % | never | 26-468 |
| | **now** | 141 ms | 0.0 s | 599.9 s | 100.0 % | - | 0 |
| S7-60 | old | 560 ms | 0.5 s | 0.7 s | 0.0 % | never | 26-468 |
| | **now** | 161 ms | 0.0 s | 47.8 s | 8.0 % | - | 25-421 |
| S8 detector x 40 for 60 s | old | 544 ms | 0.6 s | 0.9 s | 17.0 % | never | 3-69 |
| | **now** | 157 ms | 0.0 s | 16.5 s | 49.9 % | 16.5 s | 3-38 |
| S9 model after 20 s | both | 6 ms | 0.0 s | 0.0 s | 83.3 % | - | 1-7 |
| S10 S7-30, 0.3 ms outside | old | 553 ms | 1.6 s | 2.3 s | 0.3 % | never | 26-466 |
| | **now** | 131 ms | 0.0 s | 599.7 s | 100.0 % | - | 0 |
| S11 sleep of 10 s, 120 s | old | (the sleep) | 0.0 s | 0.0 s | 9.9 % | never | 3-73 |
| | **now** | (the sleep) | 0.0 s | 0.0 s | 100.0 % | 0.0 s | 0 |
| S12 page stuck for 3 s | old | 2977 ms | 3.0 s | 3.1 s | 100.0 % | 0.0 s | 0 |
| | **now** | 2977 ms | 2.9 s | 3.0 s | 100.0 % | 0.0 s | 0 |
| S13 model holds it up 0.4 s | old | 901 ms | 2.8 s | 2.9 s | 0.3 % | never | 26-468 |
| | **now** | 376 ms | 0.1 s | 599.0 s | 99.8 % | 1.1 s | 0-2 |

- **LIMIT 0.1 s** passes every guard and bar in all 54 cells (18 scenes, three voices). 0.25 s and 0.5 s fail in S8
  with every voice (16.4 and 17.2 s more than 0.25 s late, the old rule 0.6 s) and were not run in the others.
- **It does not fall behind.** S7-30, S7-40, S10: the median of the last minute is that of the second one (116, 121,
  116 ms). S13: from 5 s after the model's arrival at most 131 ms.
- **KEEP 0.2 s.** Of the hops without a score that the full run calls "no voice" it hides, all voices together,
  S6 100 % (of 46), S7-30 100 % (314), S7-40 100 % (637), S8 100 % (70); 0.1 s hides 67 % in S6. Voice hidden, worst
  voice: 0.11 % (S6). **This is by amendment 3, written after two voices' counts had been seen:** in S8 every KEEP
  failed as first planned (0.66 and 0.70 %, limit 0.5 %), because after a pause the detector has no hangover from
  before. The check it asked for, once, on five fresh streams (two women, two men, noise) **passed**: S6 93 % (of
  365; the four voices 61 of 61, the noise 280 of 304), S7-30, S7-40 and S8 100 % (4,527, 9,247, 485); voice hidden
  at most 0.11 % (S6). In the noise, where that limit does not apply, 9 of the 2,728 hops the detector takes for a voice.
- **What KEEP costs in S8,** nothing left out: 57-59 of 4,700 voice hops hidden (1.2 %) instead of 26, all but one or two in
  the 1.4 s after the first pause, in a silence of the speaker that the full run still bridges. It changes no time
  and no pitch (42 cells with and without it).
- **Noise alone** shows what it is for: without KEEP the detector says nothing on 6 % (S6), 17 % (S7-30) and 35 %
  (S7-40) of the hops, single dots on the graph; with it on 0.5 %, 0 and 0.
- **Decisions the hangover makes** (rule 2): 0 of 77,697 went against the full run.
- **Cost.** At 30 ms a call (a chunk is 25 ms) the old rule gave up after 2.7 s and the line was on time from then
  on. Now nearly every hop is decided, and the line is 0.12 s late (at most 0.13 s) for as long as the device
  is that slow. At 60 ms a call the detector pauses for up to 160 s at a time and works 8 s in between, up to 0.16 s late.
- **Not in the scenes** (tests only): a pause is 20 s again after 5 quiet minutes; a model call that fails starts the
  detector afresh, the fourth within a minute ends it. A model that cannot be loaded stays off until the next start.

## 2. The optional readers (part B)

LIMIT 0.1 s, all three voices: no stop in S1-S5, S11 and S12. (The first version stopped the network for 21 s after
S4 and S5: it reported once per second of audio, now it is per second of time.) S8p (the pitch part itself at 30 ms a chunk
for 60 s): the resonance network stops first (after 3.1 s), the pitch network next (3.1 s later); both run again
14-17 s after the load, last stopped first.

Not seen here: whether stopping the network helps. The scene gives the costs, so nothing gets cheaper, and the
line falls 12 s behind in S8p: no rule here can help a pitch part that is itself too slow.

## 3. In the browsers (part C)

**This version,** 2026-12-21, Chrome 159 (headless) and a separate Firefox, a public clip through a replaced microphone, one
run each, PC at 77-99 % load. Late = the pitch post minus the DSP post of the same chunk: no clock enters it, and a stop
of the page, which holds up both, does not count.

| Run | Browser | Median late, every 10 s from 10 s on | Longest from 10 s on | Decisions from 10 s on | Detector |
|---|---|---|---|---|---|
| Untouched, 60 s | Chrome / Firefox | 2-3 / 3-4 ms | 15 / 41 ms | 100 / 100 % | runs |
| 8 freezes of 0.7 s | Chrome / Firefox | 3 / 3-4 ms | 22 / 34 ms | 100 / 100 % | runs |
| 15 s at idle priority | Chrome / Firefox | 3-5 / 4 ms | 778 / 398 ms | 100 / 100 % | runs |
| Detector 30 ms longer a call, 185 s | Chrome / Firefox | **117-118 / 117-119 ms** | 144 / 295 ms | 100 / 100 % | runs |
| The whole browser stopped for 4 s, ten times | Chrome | 2-3 ms | 41 ms, and the stops | 100 % | runs, decides at once |

**Bars passed:** the slow detector (at most 180 ms; last 10 s against the second: 0 and +1 ms), the detector at the end of every
run, and 100 % of the hops decided in the 2 s before each next stop (at least 90 %). The page stopped no network.
In the review's run of the first version the same slow detector in Chrome was 0.41 s late at the start and 0.98 s after
3 minutes.

**The first version against the old one** (7921c07 and 48c48d8), side by side at 90-100 % load, 60 s. One pair each as
planned; the 15 s at idle priority were repeated (Chrome 8 pairs, Firefox 3; not in the plan). **"Late" here is against
the quickest post within 2 s: it shows a moment of lateness, not a line that is late all the time or more and more.**

| Run | Build | Detector switched off | Decisions in the last 5 s | > 0.25 s late |
|---|---|---|---|---|
| Chrome, untouched | old / first | no / no | 100 / 100 % | 0 / 0 s |
| Chrome, 8 freezes of 0.7 s | old | **at 13 s, for good (682 ms)** | 0 % | 0 s |
| | first | no | 100 % | 0 s |
| Chrome, 15 s at idle priority | old | 2 of 8, for good | 0 % in those 2 | 5.7, 3.5, six times 0 s |
| | first | 0 of 8 | 100 % in all | 6.8, 2.1, 1.9, 1.7, four times 0 s |
| Firefox, untouched | old / first | no / no | 100 / 100 % | 0 / 0 s |
| Firefox, 8 freezes of 0.7 s | old | **at 21 s, for good (681 ms)** | 0 % | 16.0 s |
| | first | no | 100 % | 16.0 s |
| Firefox, 15 s at idle priority | old | 2 of 3, for good | 0 % in those 2 | 10.1, 5.3, 6.8 s |
| | first | 0 of 3 | 100 % in all | 11.9, 5.5, 8.8 s |

- **So yes, it still happened** before this change: a page freeze of 0.7 s took the detector away for the rest of
  the session in both browsers, and with it the hiding of noise and the low pitches only it can confirm.
- **Lateness at idle priority.** Added up, the first version was later than the old one (Chrome 12.5 against 9.2 s in 8
  pairs, Firefox 26.2 against 22.2 s in 3). The late stretches of both begin with the worker standing still for 0.2-5 s
  within one chunk. The pairs are too few to exclude a small difference. This version was not run against the old one.
- **The page stopped the resonance network** in 3 of the 8 Chrome and 1 of the 3 Firefox runs at idle priority, and in no
  other run. It came back after 20-21 s each time.

## 4. What is new in the code

- The capture (`src/audio/captureSource.js`, `public/capture-processor.js`) writes into every chunk when it was sent: `sentAt`.
- `src/audio/loadControl.js`: `createBehind` (how long a chunk has waited when its turn comes; every worker reports it
  once a second) and `createLoadControl` (who stops, who comes back). In the hook's order there is only the resonance
  network so far; "pitch network" joins it when there is one.
- `src/dsp/pitch-worker.js`, `src/dsp/firered-vad.js` (`KEEP_S`), `src/resonance/overloadGuard.js` (`calmS`, off for the
  shipped resonance worker): rules 1-6. Tests: `tests/dsp/pitch-worker-vad-test.js` (on a clock of its own, so a full PC
  cannot make it fail), `tests/dsp/firered-vad-gate-test.js`, `tests/audio/load-control-test.js`,
  `tests/resonance/overload-guard-test.js`, `tests/resonance-net/worker-test.js`.
- The resonance worker and the gender worker report too, but nothing is stopped for them.
- **A session without load is unchanged:** `scripts/live-timing/same-session.mjs` against 48c48d8 on 49 streams (voices, creak,
  noise, hum), each four ways: 196 runs, 0 differences in what the workers post and the page shows, records and sends.

**Not checked:** phones, Safari, a real sleep of the computer (the browser was stopped instead).
