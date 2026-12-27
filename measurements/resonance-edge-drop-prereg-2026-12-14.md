# Resonance cue: sudden drops to the end of the scale — pre-registration (2026-12-14)

Committed before any candidate result is computed (CLAUDE.md hard rule 3).
Branch `resonance-floor-drop` from `main` 1b37120. Public data only.

## Report

User, 2026-12-14: repeating "test 1 2 3" at about the same pitch and
resonance, the resonance line sometimes falls to the very bottom of the
Pitch & Resonance graph and stays there for seconds. A second person saw the
same at the same computer.

## What was computed before this file was committed (shipped code only, S0)

No candidate was run. The real pitch worker + FireRedVAD and the resonance
chain (lab engine in frames mode, narrowband detector, `resonanceCue.js`,
200 ms posts) ran over ~75 s loops of "one two three" per speaker:

- **AudioMNIST, clean (60 speakers):** the loop alone does not cause it. No
  woman is ever at the bottom edge; the men who are read dark all the time.
- **Added noise, room echo, low-pass, small spectral tilts:** no drops.
- **Noise suppression:** drops. With a spectral gate, 12 of 12 women and 4
  of 4 men have posts at the bottom edge (64–80 % of women's posts); with
  ffmpeg's `afftdn` on pink noise at 15 dB, 4 of 12 and 3 of 4.
- **Speech Commands (467 speakers, their own microphones):** 54 speakers
  have posts at the bottom edge, some jumping between a normal reading and
  the edge, as in the report.
- **Why:** in failing streams the log envelope in vtln's 800–5000 Hz band
  spans a median 42–58 dB per frame (34–42 dB in healthy ones; ~80 dB after a
  spectral gate). The reference model is a Gaussian mixture on log power
  trained on LibriSpeech. It has no tolerance for such valleys, so the warp
  that explains them best wins, usually the darkest one, and the argmax
  stops at the end of the ±0.24 search range. That end value is then
  treated as an ordinary reading, and the restart rule follows it in ~1.5 s
  of voiced speech.

## Candidates (25, fixed)

In `vtln.js`, per voiced frame; x = the 92 band values (natural-log power),
m = their maximum:

- **F30 F35 F40 F45** — soft floor: x ← ln(e^(x−m) + 10^(−R/10)), R dB
  under the frame's own band peak (the effect of a faint noise floor).
- **H35 H40** — hard floor: x ← max(x, m − R).
- **Z2.5 Z3.5 Z5** — each band point's squared z-score in the mixture is
  capped at zc².
- **C10 C20 C40** — each frame's likelihood curve is cut at c nats below its
  own maximum before the 100-frame sum.

In the cue:

- **E80** — a bin whose argmax is an end of the search range is "no value",
  unless ≥ 80 % of the valued bins of the last 5 s of voiced time (at least
  20 of them, this one included) sit at the same end.

Combinations: F35+C20, F40+C20, F35+Z3.5, F40+Z3.5, Z3.5+C20; and F35+E80,
F40+E80, Z3.5+E80, C20+E80, F40+C20+E80, F40+Z3.5+E80. S0 is the 25th entry.

## Data

| set | dev | confirmation (run once: S0 and the pick) |
|---|---|---|
| **SC** Speech Commands v0.02 (CC BY 4.0), speakers with ≥ 2 takes of each of one / two / three, looped ~75 s; group "higher" = median F0 > 165 Hz, else "lower" | even positions by speaker id within each group | odd positions |
| **MN** AudioMNIST (MIT), clean loops | odd positions by id within each sex | even positions |
| **MNS** the MN speakers (all women of the split, its first 6 men), suppressed: sg_20, sg_10, pink_15+sg_10, pink_15+afftdn | as MN | as MN, plus pink_15 + DeepFilterNet 3 (a suppressor no candidate was tuned on) |
| **LS** LibriSpeech (CC BY 4.0), 10 men + 10 women: 150 s unchanged reading; 54 s WORLD renders N, ±6 %, ±12 % formants, ±4 st pitch only; switches N-U10-N, N-D10-N (18 s segments) | dev-clean, first 10 + 10 | train-clean-100, next 10 + 10 by id after the readers used on 2026-11-01 |

S0's results on the SC, MN and some MNS speakers of both halves were seen
(above). No candidate has been run on any of them.

## Measures

Posts count when the position is decided, `fill` ≥ 1 and u is not null.

- **edge %**: posts with `clamp` ≠ 0. **exc %**: posts with
  |u − the stream's own median u| ≥ 0.8 (the same words in the same voice, so
  an excursion is an error).
- **T** (lower is better) = the mean of six ratios candidate / S0: SC edge %
  and SC exc % for the higher and the lower group, MNS edge % for women and
  men. (DeepFilterNet 3 is reported, not in T.)

**Target:** T ≤ 0.50 on dev, every one of the six ratios ≤ 0.80.
Confirmation: T ≤ 0.60, every ratio ≤ 0.90.

**Guards**, each for men and women separately, dev and confirmation:

- G1 same scale on clean speech (LS long): per reader, the change of the
  median u against S0: |mean signed change| ≤ 0.10 u, q90 of |change|
  ≤ 0.25 u. (The bands and the reference are not refitted.)
- G2 men–women separation (LS long): AUC of single posts ≥ S0 − 0.01.
- G3 formant response (LS renders): mean change of the stream median for
  ±6 % and ±12 % between 0.85 and 1.20 × S0's; every sign S0 gets right stays
  right, except at most one reader-variant per sex.
- G4 steadiness on an unchanged voice (LS long): median over readers of the
  SD of u ≤ 1.05 × S0.
- G5 speed: median T50 of the 12 % switches, up and down, ≤ S0 + 0.3 s.
- G6 pitch leak (LS ±4 st): median |change of the stream median of uPlain|
  ≤ S0 + 0.05 u (the pitch-only warning's input).
- G7 coverage: share of posts with a reading ≥ S0 − 3 points on LS long, SC
  and MN.
- G8 CPU: resonance chain in Node ≤ 1.10 × S0 (the pick only).

**Selection:** of the candidates that meet the target and every guard on
dev, the lowest T; a candidate with fewer parts within 0.05 of it wins. The
pick goes to the confirmation set once. If no candidate passes dev, or the
pick fails confirmation, nothing ships from this plan: STOP and report to the
user.

The private session recordings are checked after the pick, for S0 and the
pick only. Those results stay outside this repository.
