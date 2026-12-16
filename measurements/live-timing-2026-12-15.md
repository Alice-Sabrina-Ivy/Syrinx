# Pitch pairing, silence in the resonance reading, prompt resonance display (2026-12-15)

Branch `live-timing`, from `main` b64ddc2. Public data only. Plan:
[live-timing-prereg-2026-12-15.md](live-timing-prereg-2026-12-15.md), committed (f61471a)
before any result of a changed version. Scripts: `scripts/live-timing/`.

**Result.** All three changes do what they were made for. Some limits are missed, most by
little; they are listed under each part and nothing was tuned to remove them.

**Decision 2026-12-15:** all three are adopted with the misses below known, part B included.
With them comes the pitch line's early tip
([early-tip-2026-12-15.md](early-tip-2026-12-15.md)), which also shrinks part A's Firefox miss.

| Part | Before | After | Limits missed |
|---|---|---|---|
| A. A display frame uses its own chunk's pitch, once | pitch one 25 ms chunk behind in practically every frame | 22–24 ms fresher | accuracy in Firefox by up to 0.05 points, false painting in one of 36 cells by 0.03, accuracy in artificial stalls |
| B. Silence is not resonance evidence | a pause moved the start by up to 0.43 u; "settling" never came back | typically 0, at most 0.12 u; comes back every time | on fresh readers: women's start (one reader), one 6 s pause; the pitch-only warning for one man |
| C. A new resonance reading shows when it arrives | 102–148 ms median wait, 95th percentile 228–249 ms | 8–9 ms, 11 ms | none |

## A. Each display frame uses its own chunk's pitch, once

Change: `src/audio/hopPairing.js`, `triggerTime` on the pitch post, `repeat` in
`src/audio/pitchGate.js`.

**What the browsers do now.** In nine 60 s runs of the built app, a frame's own pitch reached
the page after the frame in 99.7–100 % of frames, so the frame drew the chunk before it.

| | own pitch after the frame, median / 95th / 99th / max ms | later than 20 ms | post used again |
|---|---|---|---|
| Chrome, default capture | 1.5–1.8 / 2.8–3.1 / 3.4–3.9 / 10.8 | 0 of 6,964 | 0–0.04 % |
| Chrome, AudioContext | 1.5–1.7 / 2.7–3.2 / 3.5–4.6 / 24.1 | 1 of 5,707 | 0 % |
| Firefox | 3 / 5–6 / 10–14 / 41 | 12 of 6,958 | 0.34–0.39 % |

**Replay** over PTDB-TUG and FDA with the voice gate on. "Own delay" scores each version at the
delay it normally has; "fixed time" scores both against what was said 120 ms before the frame
(the delay of the new version), which is what a viewer sees.

| Schedule, women / men | within 5 %, own delay | within 5 %, fixed time |
|---|---|---|
| PTDB, Chrome run 1 | 92.42 → 92.36 / 81.20 → 81.13 | 80.75 → 92.36 / 63.46 → 81.13 |
| PTDB, Firefox run 3 (worst) | 92.27 → 92.14 / 81.15 → 81.00 | 80.66 → 92.14 / 63.46 → 81.00 |
| FDA, Chrome run 1 | 87.13 → 87.13 / 83.66 → 83.66 | 79.40 → 87.13 / 70.50 → 83.66 |
| FDA, Firefox run 3 (worst) | 87.09 → 86.97 / 83.57 → 83.43 | 79.40 → 86.97 / 70.36 → 83.43 |

| Bar | Result |
|---|---|
| A1 same display in any message order | **met**: 0 differences (pitch first, analysis first, alternating, 0–15 ms delays) |
| A2 pitch ≥ 15 ms fresher | **met**: 22–24 ms at the median; 95th percentile 21–24 ms lower |
| A3 within 5 % ≥ now − 0.1 points; false painting ≤ now + 0.1 | Chrome: accuracy met (worst −0.07). **Missed in Firefox**: −0.15 (PTDB women and men), −0.14 and −0.12 (FDA). False painting **missed in one cell**: FDA men, Chrome run 2, 63.07 → 63.20 %; FDA women fall by 0.3–0.4 |
| A4 stalls | recorded again from a used post: **met**, 0 (now up to 3,057 in the alternating order, 171 in stalls). Accuracy at own delay **missed**: −0.06 to −2.0 points. At the fixed time it is 6–17 points better |
| A5 slow pitch worker | **met**: painted frames 1.000–1.002 of now; nothing waits after the first 4 late posts |
| A6 frames that hit the 20 ms wait | **met**: Chrome ≤ 0.08 %, Firefox ≤ 0.40 % |
| A7 tests | **met**: `tests/audio/hop-pairing-test.js` |

Why accuracy dips in Firefox: the old one-chunk delay also worked as a buffer. When a post comes
more than 20 ms late, its frame now goes without a new detection; before, the next frame still
used it. Stalls lose more because a repeated post no longer confirms the start of a word (A7).

With the pitch post always first, the order the session oracle uses, both versions score the same
in every column, so its published tables still hold.

**Changed after the first replay, before these tables:** frames are also held before the first
post, for at most a second (the first post of a session was lost; A1 had 4 + 30 differences, all
at a file's start). The replay itself had three faults: every file replayed the start of the
recorded schedule, so one late message counted in each file; the two versions were scored over
slightly different stretches; and the fake microphone's drift on Chrome's AudioContext path was
taken for delay.

## B. Silence is not resonance evidence

Change: `EVIDENCE` in `src/resonance/resonanceCue.js`. Only a bin whose value entered the
readout adds a start sample or restarts the 10 s clock; during a longer silence `sinceResumeS`
reads 0 at once.

**Choice (dev, 40 readers, 480 pauses).** All three candidates pass B1–B5; K and F have the
lowest B1 figure, and the plan's order puts K first.

| Women / men | Start moved by a pause: median, 95th, max u | "settling" after ≥ 15 s | after 6 s | false "brighter / darker" |
|---|---|---|---|---|
| S0 (now) | 0.038, 0.192, 0.282 / 0.037, 0.203, 0.277 | 0 of 360 | 0 of 120 | 13.1 / 16.7 % |
| **K** | 0.000, 0.011, 0.034 / 0.000, 0.011, 0.014 | 360 of 360 | 0 of 120 | 12.9 / 16.1 % |
| F | as K | 360 of 360 | 0 of 120 | 12.9 / 16.1 % |
| V | 0.000, 0.016, 0.042 / 0.000, 0.009, 0.015 | 360 of 360 | 0 of 120 | 12.8 / 16.2 % |

**Confirmation (once, 20 readers of train-other-500, 240 pauses).**

| Women / men | S0 | K | Bar |
|---|---|---|---|
| B1 start moved by a pause, median / 95th / max | 0.034, 0.281, 0.431 / 0.042, 0.209, 0.389 | 0.000, **0.059**, **0.119** / 0.000, 0.010, 0.075 | 0.01 / 0.05 / 0.10: **missed for women** |
| B2 "settling" after ≥ 15 s | 0 of 180 | 180 of 180 | met |
| B2 never after 6 s | 0 of 60 | **1 of 60** | **missed** |
| B3 \|start − long-run value\|, 90th percentile | 0.323 / 0.261 | **0.521** / 0.237 | S0 + 0.05: **missed for women** |
| B3 false start words | 21.5 / 18.3 % | 21.5 / 15.6 % | met |
| B3 first word / start complete, median s | 8.2, 31.0 / 11.8, 38.8 | 8.4, 31.0 / 11.8, 38.8 | met |
| B4 other fields differ | | 0 | met |
| B5 more "settling" | | 0 % | met |

- The women's misses come from one reader, 3867. Her readings swing so much in the first 30 s
  that the median falls on either side (0.29 now, 0.05 with K, long-run 0.61). For 18 of the 20
  readers the start differs by ≤ 0.03 u between the rules; for 4019 it is 0.14 u closer to the
  long-run value.
- The 6 s pause that settled (4019) fell into a gap of the reader's own, so the voice was away
  for 7.7 s, and the bins either side of it gave no value that entered the readout: 10 s went by
  without one.

**B6, the pitch-only warning: missed.** 80 sessions of 40 test-clean readers, replayed as in
[resonance-post-200ms-2026-12-14.md](resonance-post-200ms-2026-12-14.md) §5. On or off differs on
17 of 38,322 eligible updates.

| | Now | New | Bar |
|---|---|---|---|
| Hits within 10 s, men's voices raised (within 15 s: 0.981 → 0.925) | 0.942 | **0.886** | \|Δ\| ≤ 0.03 |
| Hits within 10 s, women's voices lowered | 0.881 | 0.881 | met |
| False alarms, men / women (reader-balanced) | 0.29 / 0.09 % | 0.36 / 0.09 % | met |
| Highest reader, men / women | 4.1 / 1.0 % | **5.5** / 1.0 % | ≤ 5 % |

The start moved by 0.003 u (median; at most 0.051), which tips a few updates over the warning's
fixed 0.6 u limit. Reader 2830's warning is off at the updates that counted in three of four
timings (start 0.650 → 0.666); reader 672 has the extra false alarms. The warning's baseline here
is already different from its published one: the resonance changes of 14 and 15 December were
never replayed against it (0.962 before them, 0.942 now).

## C. A new resonance reading shows when it arrives

Change: `subscribeResonance` in the hook; the cue strip swaps the reading on the next animation
frame, the graph adds a point.

| Bar | Result |
|---|---|
| C1 arrival to display ≤ 25 ms median, ≤ 50 ms 95th | **met**: 7.6–8.7 and 10.7–10.8 ms (now 102–128 and 231–249, default capture) |
| C2 main thread ≤ now + 5 % | **met**: 76–88 against 95–109 ms per audio second in five pairs. Not a saving: the DSP worker, whose code did not change, came out lower as well. Against the pitch worker in the same run the main thread is 1.26–1.29 times now, 1.23–1.29 after |
| C3 hold, trails, screen-reader text | **met**: `scripts/main-thread/visual-check.mjs` 33 / 33, 720 ticks identical |
| C4 cleared at once on stop, overload, error | **met** by construction (one setter, `tests/audio/cue-strip-wiring-test.js`) |
| C5 pitch trace redraws | **met**: 60 a second, 99th percentile gap 17.2–17.6 ms now, 17.2–17.5 after |

The reading itself still follows the voice over seconds (5 s of voiced time, half-life 2.5 s).

## Checks

Lint, all unit scripts, `npm run test:resonance-lab` (89), build, cue strip smoke phone 97 / 97
and desktop 103 / 103. Not measured: phones (timing, CPU, how often the 20 ms wait runs out),
Safari.
