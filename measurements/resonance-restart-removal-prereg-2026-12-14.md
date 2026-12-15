# Resonance cue: removing the restart rule — pre-registration (2026-12-14)

Committed before the run on fresh speakers. Branch `resonance-no-restart`
from `main` after PR #114.

**User decision 2026-12-14:** remove the restart rule (`RESTART`: when the
1.5 s and 5 s medians differ by ≥ 0.6 u on 4 bins in a row, keep only the last
1.5 s), in its own PR. It was added on 2026-10-21 to follow a change sooner.
The weighting of recent bins (2026-10-26) and the edge rule (2026-12-14) came later.

## Seen before this file

A diagnostic on streams already used by the edge-drop study, both arms with the
edge rule and the 2.5 s weighting:

| | with the rule | without |
|---|---|---|
| jumps ≥ 0.8 u between two posts, all "one two three" loops | 219 | 50 |
| the same, 40 LibriSpeech readers, unchanged voice | 16 | 0 |
| 12 % step, halfway (women up / men up / women down / men down) | 3.4 / 3.1 / 3.4 / 3.8 s | 3.9 / 3.8 / 3.6 / 4.7 s |
| 12 % step, 90 % | 3.6 / 4.4 / 4.6 / 6.3 s | 6.6 / 7.0 / 6.3 / 6.9 s |

So the direction is known. This run checks it on people no study has used.

## Data (fresh)

- **Digits:** Speech Commands v0.02 speakers with at least one take of each of
  one / two / three who are not among the edge-drop study's 467; the first 100
  by speaker id in each pitch group (median F0 above / up to 165 Hz). ~75 s loops.
- **Readers:** LibriSpeech train-clean-100, the next 10 men and 10 women by id
  after those used so far: 150 s unchanged reading, and switches N-X-N for
  ±12 % and ±6 % formants (18 s segments).

Arms: **S0** = `main` (restart, edge rule, 2.5 s weighting); **R** = the same with
`restart: null, halfLifeS: 2.5`. One run.

## Must hold for R (each pitch group, men and women, each direction)

- R1 jumps ≥ 0.8 u between two posts, digits: pooled ≤ 0.5 × S0, neither group
  above S0.
- R2 steadiness: digits, share of time ≥ 0.8 u from the stream's own median ≤ S0;
  readers, SD ≤ 1.02 × S0 and share of time ≥ 0.5 u from the median ≤ S0.
- R3 same level (readers): per reader, the change of the median u: |mean|
  ≤ 0.05 u, q90 ≤ 0.10 u.
- R4 start words (readers, unchanged voice): share of time more than 0.3 u from
  `shownStartU` ("brighter / darker than your start") ≤ S0 + 1 point.
- R5 speed, the accepted cost: T50 of 12 % steps ≤ S0 + 1.2 s and T90
  ≤ S0 + 4.0 s; T50 of 6 % steps ≤ S0 + 0.5 s.
- R6 untouched: `uPlain`, `fill`, `voicedS`, `n`, `startU`, `shownStartU` equal at
  every post (the pitch-only warning's input).
- R7 sudden falls to the bottom, digits (the edge-drop study's definition) ≤ S0.

All hold → remove the rule and open the PR. Any miss → report to the user
before opening it.
