# A lower pitch floor: 50 Hz (2026-12-16)

Plan, written first: [pitch-floor-prereg-2026-12-16.md](pitch-floor-prereg-2026-12-16.md). Tool:
[floor-study.py](../scripts/session-oracle/floor-study.py). **Why:** deep voices were partly missing from the pitch trace.

The real pitch worker with the real voice detector, gate on, detector floor and chart floor moved together. Reference: Praat AC and CC with a 40 Hz
floor where they agree within 5 %. Men: 20 LibriSpeech, 20 EARS speakers in their normal and in a low voice. Women: 20 LibriSpeech. 45 s each.

| floor, Hz | A: 50-75 Hz shown right, men (n 1,204) | B: 75-400 Hz right, men / women | C: shown at half, men / women | shown under 75 Hz where the reference is silent, men / women |
|---|---|---|---|---|
| 75 (until now) | 2.5 % | 97.64 / 98.33 % | 0.01 / 0.03 % | 0 / 0 |
| 65 | 50.6 % | 97.63 / 98.31 % | 0.01 / 0.04 % | 0.38 / 0.12 % |
| 60 | 56.3 % | 97.62 / 98.31 % | 0.01 / 0.05 % | 0.54 / 0.89 % |
| 55 | 63.4 % | 97.59 / 98.29 % | 0.02 / 0.07 % | 0.66 / 1.02 % |
| **50** | **76.2 %** | 97.55 / 98.30 % | 0.03 / 0.08 % | 0.75 / 1.14 % |

**D, noise only:** pink, brown and room noise, 50 and 60 Hz hum with harmonics, hum in a room, at -50 and -35 dBFS: 0.0 % with a pitch at every
floor. With the voice gate ignored: at most 0.3 % at 50 Hz (at 75 Hz the 60 Hz hum gave 5.0 %, at 370 Hz).

**By the plan's rule: 50 Hz** (highest A; B down 0.09 / 0.03 points, C up 0.02 / 0.05, D unchanged). On the user's own recordings, kept outside
this repository, the lower floor helped too.

**Added 2026-12-21:** this study had no speech in noise, and there the 50 Hz floor showed voices of 75-400 Hz at a half or a third of their pitch. Repaired in
[pitch-low-evidence-2026-12-21.md](pitch-low-evidence-2026-12-21.md); the numbers above are from before that.

## Not covered

- Hum together with speech, or in the voice gate's 2 s after speech.
- Creaky voice ends of phrases now draw as low pitch (part of the last column).
- HNR, Voice Shaper and "Likely heard as" under 75 Hz: done on 2026-12-21, [pitch-floor-consumers-2026-12-21.md](pitch-floor-consumers-2026-12-21.md).
  The Dashboard's pitch meter starts at 50 Hz since 2026-12-16.

## Before a merge

**Done 2026-12-21** ([pitch-floor-consumers-2026-12-21.md](pitch-floor-consumers-2026-12-21.md), "Tests"). As it was on 2026-12-16: six unit-test scripts fail on this branch. Three state the old edge (`training-direction-test`, `boersma-ac-test`, `noise-notch-test`). Three compare
with results stored under the old floor (`heard-as-equivalence-test`, the lab's `parity-test`, `vtln-cpu-exactness-test`); the first needs the
"Likely heard as" calibration checked again (scripts/heard-as).

**Added 2026-12-24:** the choice rests in part on evaluation-only recordings; which, and what choosing again would take: [rules-chosen-on-evaluation-data-2026-12-24.md](rules-chosen-on-evaluation-data-2026-12-24.md).
