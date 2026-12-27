# Plan: the voice guard at low pitch (2026-12-16)

Written before any candidate was scored. With the floor at 50 Hz ([pitch-floor-2026-12-16.md](pitch-floor-2026-12-16.md)) a 70-76 Hz voice is still
drawn in short dashes. **Cause, measured first:** on 42 low-pitch streams nearly every lost frame had the right pitch and was dropped by
the harmonic voicing guard (50-65 Hz: 42-65 % of frames; 65-80 Hz: 12-20 %; every other stage together 1-10 %). The guard wants a partial 10 dB
over the median of the band from 0.65 to 1.35 times its frequency. An 80 ms Hann window's peak is 50 Hz wide, so under about 100 Hz that band is
filled by the partial itself and its neighbours, and the test cannot be met.
*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

**Change:** for a decoded pitch under 110 Hz only, each partial k is compared with the gaps beside it, the mean power at (k - 1/2) f0 and (k + 1/2) f0.
From 110 Hz up nothing changes. The 4-frame debounce stays. **Candidates:** partials 1-6 or 1-8; ratio 4, 6, 8, 10 dB; at least 2, 3 or 4 partials.

**Data:** the 42 low-pitch streams (14 men lowered to 72 Hz with Praat, 20 EARS men in a low voice; the user's own recordings, kept
outside this repository); the 96 voices and 12 noise clips of the floor study; **ESC-50** (2,000 real sounds in 50 classes, CC BY-NC: evaluation only), without
its human and animal classes for the noise figure.

**Measures**, voice gate on and ignored: A, frames with reference 50-80 Hz shown right, men; B and C as in the floor study; N, share of noise time with a pitch
under 110 Hz, mean over classes and worst class.

**Choose** the highest A with: N at most 1 point above the present guard (mean) and 5 points (worst class) with the gate on, 3 and 10 points with it
ignored; synthetic noise at most 1 point above; B and C within 0.3 points. Ties within 2 points of A go to the lower N.
