# Plan: how good can live resonance get on a desktop? (2026-12-15)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

From `main` b64ddc2. Written before any candidate was run. Public data only.

**Question (user, 2026-12-15):** does designing for phones limit how fast and how accurate the resonance line
can be on a desktop? Explore it on a test branch.

**What is known.** A 12 % formant change shows halfway after ~4-5 s. Almost all of that is averaging, because
each reading moves with the vowel being said; computing takes a few percent of one core. 55 faster settings of
the present readout all paid with more movement on an unchanged voice
([resonance-faster-2026-10-26.md](resonance-faster-2026-10-26.md)). So a faster line needs a better reading per
second of speech, not a shorter average.

## 1. Measures

All per sex. Units: **percent of formant change**. Every method's output is divided by its own response
(level at +12 % minus level at -12 %, halved, = 12 %), so a method with a squeezed scale gains nothing.

- **Wobble:** SD of the shown value over 90 s of unchanged reading, from 15 s on; median over readers.
- **T50 / T90:** time after a change until the shown value is 50 / 90 % of the way between the settled levels
  before and after. Changes of 6 and 12 %, up and down, at 24 s of a 48 s stream. An event that never gets
  there counts as infinite. Medians over readers.
- **Speed at equal wobble (the headline):** each method's averaging length is varied, and T50 / T90 are read
  off where its wobble equals the shipped readout's, for women and men separately.

The shipped readout (S0) is the real pitch worker with the real voice detector, and the real resonance worker.

## 2. Data

- **Training** (learned candidates only): LibriSpeech train-clean-100 and -360. No reader of either set below.
- **Dev:** LibriSpeech dev-clean, 20 women + 20 men. The shipped method's own model was fitted on these
  readers, which favours it, not the candidates.
- **Confirmation:** 20 women + 20 men from train-other-500 shards 7, 33 and 51 (used in no earlier resonance
  study). Opened once, for one pick.
- **Changes** are rendered with Praat "Change gender" (pitch kept). No learned candidate may train on Praat
  renderings. WORLD renderings of the 12 % changes are a second, reported check.

## 3. Candidates

1. S0, and S0 with other averaging lengths.
2. PN: the neural readout already in the Resonance lab, with trailing averages.
3. Learned readouts trained for this job: a causal network on a log-frequency spectrum that gives, every
   10-20 ms, a resonance value and how sure it is; the line is the certainty-weighted average. Training changes
   formants, pitch and tempo independently, and adds noise, room sound and microphone / soft-voice filtering.
   Small (any device) and large (desktop).
4. A large pretrained speech model with a trained head: the ceiling, whatever it costs.

Cost is reported, never a reason to drop a candidate: A <= 30 ms, B <= 300 ms of CPU per second of audio,
C = needs a graphics card.

## 4. Guards, women and men each

- G1 **Direction and size:** the sign of the 6 % change is right for >= 95 % of readers; the 6 % change reads as
  35-65 % of the 12 % one.
- G2 **Pitch:** +/-4 semitones with formants kept moves the level by <= 3 %, or no more than S0.
- G3 **Soft voices, noise, microphones:** mean level error over soft, steep, noise at 12 dB, and steep + noise at
  6 dB (the conditions of [resonance-faint-voice-2026-12-15.md](resonance-faint-voice-2026-12-15.md)) no worse
  than S0.
- G4 **Same thing measured:** correlation, within a sex, with hand-measured formant size on the Hillenbrand
  speakers no more than 0.05 below S0's estimator.
- G5 **Real voices, no rendering:** women above men (AUC) no more than 0.01 below S0; a reader's level from
  one half of the speech agrees with the other half at least as well as S0's.

## 5. Decision

- Dev is for exploring: any number of rounds, all reported.
- Pick = among candidates that pass every guard, the lowest mean log ratio to S0 of T50 and T90 at equal wobble
  over 6 / 12 %, up / down, women / men.
- The pick runs once on the confirmation readers.
- **Clear win:** ratio <= 0.6 for women and for men there, all guards kept. **Useful:** <= 0.8. Otherwise: no.
- Then, by class: A means phones were never the limit and every device could have it; B or C means the desktop
  can do what a phone cannot.

Nothing in `src/` that the shipped line uses changes in this study.
