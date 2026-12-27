# Plan: a lower pitch floor (2026-12-16)

Written before any candidate was run. **Why:** deep voices are partly filtered out of the pitch trace (2026-12-16). Detector search
floor and display floor are both 75 Hz (raised from 60 on 2026-06-10, because pitches under the chart's 75 Hz edge were drawn below it).
*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

**Candidates:** floor 75 (now), 65, 60, 55, 50 Hz, for the detector (`minPitchHz`) and the chart (`PITCH_DISPLAY_RANGE.low`) together, so nothing
can be drawn under the chart. Nothing else changes. The real pitch worker with the real voice detector, gate on.

**Reference:** Praat autocorrelation and cross-correlation with a 40 Hz floor, frames where the two agree within 5 %.

**Data:** men only for the low range (LibriSpeech dev-clean 20, EARS low and normal voices 20 + 20); women (LibriSpeech 20) as a check;
noise-only clips: pink, brown, room noise, 50 and 60 Hz hum with harmonics, at -50 and -35 dBFS, 30 s each. The user's own recordings are scored
too and kept outside this repository.

**Measures:** A, frames with reference 50-75 Hz shown right (within 5 %); B, frames 75-400 Hz shown right, men and women; C, frames
shown at about half the reference; D, share of noise-only time with a pitch.

**Choose** the candidate with the highest A among those with: B at most 0.3 points below now for men and for women; C at most 0.3 points above now;
D at most 1 point above now on every noise clip, 60 Hz hum included. Ties within 2 points of A go to the higher floor.
