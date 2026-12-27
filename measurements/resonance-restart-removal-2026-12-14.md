# Resonance cue: the restart rule is removed (2026-12-14)

Branch `resonance-no-restart` from `main` de8ce66 (after PR #114). Public data
only. Pre-registration:
[resonance-restart-removal-prereg-2026-12-14.md](resonance-restart-removal-prereg-2026-12-14.md),
committed 4193762 before the run.

**Result: every check holds; the rule is removed** (user decision 2026-12-14).
On 220 people no study had used, big jumps on an unchanged voice fall from 53 to
6. After a real change the line gets halfway 0.5–1.2 s later and 90 % of the
way 2.0–3.0 s later.

## 1. Why

The rule (2026-10-21) compared the median of the last 5 s of voiced speech with
that of the last 1.5 s. When they differed by ≥ 0.6 u on 4 bins in a row it threw
away everything older than 1.5 s. Then it was worth it: the plain 5 s median needed
~6 s to follow a change, the rule ~3 s.

Since 2026-10-26 recent bins weigh more, which does much of the same job without
throwing anything away. What was left of the rule was mostly its cost: a few odd
bins could swing the line, and after the edge rule (PR #114) most remaining big
jumps came with a restart.

## 2. Results (one run)

S0 = with the rule, R = without; both with the edge rule and the 2.5 s weighting.
200 Speech Commands speakers (100 per pitch group; median F0 above / up to 165 Hz),
20 LibriSpeech readers. T50 / T90 = time until the line is 50 / 90 % of the way
to its new level; "unclear" = events with no clear step.

| check | S0 | R | bar | |
|---|---|---|---|---|
| R1 jumps ≥ 0.8 u, digits, higher / lower | 12 / 36 | 0 / 6 | pooled ≤ 0.5 ×, each ≤ S0 | pass |
| R2 time ≥ 0.8 u off, digits, higher | 0.24 % | 0.04 % | ≤ S0 | pass |
| R2 time ≥ 0.8 u off, digits, lower | 0.27 % | 0.19 % | ≤ S0 | pass |
| R2 SD, readers, women | 0.147 | 0.147 | ≤ 1.02 × | pass |
| R2 time ≥ 0.5 u off, readers, women | 2.63 % | 1.47 % | ≤ S0 | pass |
| (no bar) jumps ≥ 0.8 u, readers, women | 3 | 0 | | |
| R3 level, women: mean, q90 of the change | 0 | -0.003, 0.006 | ≤ 0.05, ≤ 0.10 | pass |
| R4 false start words, women | 9.1 % | 8.1 % | ≤ S0 + 1 pt | pass |
| R2 SD, readers, men | 0.142 | 0.142 | ≤ 1.02 × | pass |
| R2 time ≥ 0.5 u off, readers, men | 1.24 % | 0.37 % | ≤ S0 | pass |
| (no bar) jumps ≥ 0.8 u, readers, men | 2 | 0 | | |
| R3 level, men: mean, q90 of the change | 0 | 0.000, 0.002 | ≤ 0.05, ≤ 0.10 | pass |
| R4 false start words, men | 10.8 % | 9.9 % | ≤ S0 + 1 pt | pass |
| R5 12 % up, women: T50 / T90 | 3.0 / 3.8 s (0 unclear) | 3.9 / 6.5 s (0 unclear) | + 1.2, + 4.0 s | pass |
| R5 12 % up, men: T50 / T90 | 3.9 / 4.6 s (1 unclear) | 4.4 / 6.6 s (1 unclear) | + 1.2, + 4.0 s | pass |
| R5 12 % down, women: T50 / T90 | 3.4 / 4.8 s (0 unclear) | 3.9 / 6.8 s (0 unclear) | + 1.2, + 4.0 s | pass |
| R5 12 % down, men: T50 / T90 | 3.5 / 4.1 s (1 unclear) | 4.7 / 7.1 s (1 unclear) | + 1.2, + 4.0 s | pass |
| R5 6 % up, women: T50 / T90 | 4.2 / 5.7 s (0 unclear) | 4.3 / 6.3 s (0 unclear) | T50 + 0.5 s | pass |
| R5 6 % up, men: T50 / T90 | 3.8 / 7.3 s (0 unclear) | 3.8 / 7.6 s (0 unclear) | T50 + 0.5 s | pass |
| R5 6 % down, women: T50 / T90 | 3.9 / 6.8 s (0 unclear) | 3.9 / 6.9 s (0 unclear) | T50 + 0.5 s | pass |
| R5 6 % down, men: T50 / T90 | 3.8 / 6.5 s (2 unclear) | 4.2 / 7.2 s (2 unclear) | T50 + 0.5 s | pass |
| R6 untouched fields, posts that differ | 113431 posts | 0 | 0 | pass |
| R7 sudden falls, digits, higher | 0 | 0 | ≤ S0 | pass |
| R7 sudden falls, digits, lower | 0 | 0 | ≤ S0 | pass |

- **Men, 12 % down** is the slowest case and sits on the bar (3.5 → 4.7 s).
- **6 % changes** hardly change: the rule rarely fired on them.
- The SD on an unchanged voice does not move. The gain is in the rare large
  excursions, not in the ordinary small movement.
- A jump counts as ≥ 0.8 u between two posts 200 ms apart, so a slower movement
  over the same distance is not counted. The time spent far from the voice's own
  level does not have that bias, and it falls too, by 30–85 %.

On the private session recordings the jumps fell by about three quarters as well.
Results on the private session recordings are kept outside this repository.

## 3. What changed

- `resonanceCue.js`: `RESTART` and `createRestartReadout` are gone;
  `createShownReadout` is the weighted median of the whole 5 s window. The
  snapshot has no `restarts` field. `uPlain`, the start and the pitch-only
  warning's input are unchanged (R6).
- The app's resonance worker equals arm R on all 113,431 posts of the run.
- The resonance info text no longer says the line catches up in about 3 s. It
  says about 4 to 5 s to halfway and about 7 s to settle.
- `scripts/resonance/restart-readout.mjs` holds the old code, verbatim, for the
  2026-10 study harnesses.
- Tests: `shown-ewm-test.js` checks that the whole window counts after a large
  change; `switch-restart-test.js` is deleted, its checks on the warning's input
  moved there.

## 4. Limits

- Steps are rendered from one reader's speech at once; real changes are slower.
- Looped single words on people's own microphones, not conversation.
- The comparison was not repeated by hand on the user's webcam.

Reproduce: `scripts/resonance/edge/` (`prep.py sc2`, `faster-prep.py` and
`faster-streams.mjs` with tag `fresh`, `restart.mjs list / run / eval`) at 7860d44,
the last commit with the rule.
