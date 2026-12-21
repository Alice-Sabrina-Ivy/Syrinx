# The 50 Hz pitch floor: what reads the pitch (2026-12-21)

Branch `pitch-floor`. The pitch worker posts 50-75 Hz since 2026-12-16 ([pitch-floor-2026-12-16.md](pitch-floor-2026-12-16.md)). This note checks everything that
still assumed 75 Hz, with the detector as of [pitch-low-evidence-2026-12-21.md](pitch-low-evidence-2026-12-21.md). Public data only. "Main" is cfbce00.

## HNR: wrong under 75 Hz, repaired

The search ended at 75 Hz, so the real period of a lower voice was never tried. **Synthetic voices** of 50-74 Hz with a true HNR of 5, 15 and 25 dB read about 0 dB or nothing.
**Change** ([hnr.js](../src/dsp/hnr.js), [dsp-worker.js](../src/dsp/dsp-worker.js)): while the posted pitch is under 75 Hz, a 100 ms frame (the whole ring) and a 50 Hz search floor. Then the error is at most 0.8 dB (50-74 Hz, 44.1 and 48 kHz).
Every other reading is the same code with the same numbers.

34 low voices (14 LibriSpeech men lowered to 72 Hz with Praat, 20 EARS men in a low voice), difference to Praat's autocorrelation HNR with a 48 Hz floor, median / mean absolute:

| pitch | n | before | now |
|---|---|---|---|
| 50-60 Hz | 340 | -8.4 / 9.0 dB | -0.0 / 0.5 dB |
| 60-70 Hz | 1,225 | -11.5 / 12.3 dB | -0.1 / 0.5 dB |
| 70-75 Hz | 718 | -11.0 / 11.5 dB | -0.1 / 0.5 dB |

## Voice Shaper: wrong envelope under 70 Hz, repaired

At 48 kHz WORLD's usual FFT (2048) takes no pitch under 70.4 Hz: it analyses such a frame as if it were 500 Hz, without saying so. Those frames were unvoiced before the floor moved, and got
that envelope after. **Change** ([preview.js](../src/voice-preview/engine/preview.js) `lowVoice`): a recording with at least 5 % of its voiced hops under the limit gets the larger FFT (4096);
stray lower hops are left unvoiced, as on main. All other recordings render bit for bit as before (`parity-test.js`).

The unchanged rebuild against the recording, 8 s each, frames under 71 Hz (17 low voices, n 1,107):

| | spectral distance (40 mel bands to 8 kHz) | HNR minus the recording's |
|---|---|---|
| main (those frames unvoiced) | 5.7 dB | -6.9 dB |
| 50 Hz floor, unrepaired | 6.2 dB | -0.6 dB |
| now | **2.6 dB** (better in 17 of 17) | +0.2 dB |

Cost, for these recordings only: about 20 % more time for analysis and first render (3.5 against 2.9 s on a busy PC, Node) and twice the memory. 7 of 100 eight-second pieces by 20 ordinary male readers get it.

The pitch slider's lower end keeps the voice's 5th percentile at 75 Hz or above. Creaky phrase ends, posted now, would have pulled that percentile down and switched lowering off in 23 of those 100
pieces instead of 13. The percentile now counts pitches from 75 Hz up only: 13 to 14, and the mean lowest setting is -3.4 semitones (main -3.5, unrepaired -3.2). The 75 Hz limit itself stays.

## "Likely heard as": the constants hold; very low voices are hidden now

The documented check (scripts/heard-as/README.md) with the bars of [heard-as-voiced-windows-2026-10-08.md](heard-as-voiced-windows-2026-10-08.md) part A, the branch's chain (with the pitch
worker's own voice detector, new option `--firered`) against main's. Same classifier, speech detector and constants.

| check | result | bar |
|---|---|---|
| Palette of Voices, change of the share, mean absolute | heard as man 0.32 points (n 187), as woman 0.12 (n 53) | 1.0 |
| its error against the listeners, main -> branch | 6.09 -> 5.95 / 7.07 -> 7.08 points | at most +0.5 |
| stimuli without a reading | 0 of 240 | 5 % |
| live panel, mean change of eta, 40 dev-clean readers, women / men | +0.011 / +0.036 | 0.225 |
| the same, 40 train-other-500 readers | +0.005 / +0.048 | 0.225 |

**The constants stay.** Listener shares here are the mean of the file's three listener groups; main's error, 6.31 points over all 240, matches the 6.33 on record.

**Voices under the tested range.** The panel gives no guess under 81 Hz. Until now a 72 Hz voice got one anyway: only its higher frames were posted, so its pitch read 1.27 times too high, which leans toward "would say
woman". 14 men lowered to 72 Hz: shown in 34 % of updates before and 13 % now; 77 % now say "Outside the range it was tested on". This is most of what "P1" in
[heard-as-low-pitch-and-pauses-2026-10-21.md](heard-as-low-pitch-and-pauses-2026-10-21.md) asked for. The panel's "More" text says so.
20 EARS men in a low voice (above 80 Hz for the most part): 92 % before and now.

## Resonance cue

It takes the posted pitch for its frames. The real resonance worker with both chains, gate on, 45 s each:

| | n | position, median u | change per voice, mean / largest | first value after |
|---|---|---|---|---|
| women reading | 20 | 1.04 -> 1.05 | +0.003 / +0.02 | 4.7 -> 4.7 s |
| men reading | 20 | -0.07 -> -0.07 | -0.008 / -0.05 | 5.4 -> 5.3 s |
| men, low voice (EARS) | 20 | -0.68 -> -0.68 | +0.013 / +0.10 | 4.9 -> 4.8 s |
| men lowered to 72 Hz | 14 | 0.05 -> -0.01 | -0.077 / -0.20 | 14.2 -> 6.7 s |

The typical bands ([cue-bands.json](../public/resonance-lab/cue-bands.json)) therefore stay. Deep voices get their marker twice as fast.

## Hum filter

Its voice timing covers lines from the display floor up, so 50-75 Hz now too. With the edge at 75 Hz, synthetic held notes at 58, 62 and 66 Hz from the start of the stream, and
one of two at 75 Hz, were filtered out after 5.5 s; now none of six is within 16 s. Cost: a machine whose 50-75 Hz line wobbles like a voice is
filtered after 20 s instead of 5 s. In 312 real machine recordings (ESC-50, looped to 30 s) that was 1, of 25 with a line in that range.

## Resonance lab

The lab tab ran its own copy of the pitch chain, which has no voice detector and so none of the low-pitch guard. It reads the app's posted pitch now, as the Dashboard's cue does (same values to the last bit for
its three audio measures, `vtln-production-parity-test.js`). The copy stays for the Node harnesses. In the built app
(headless Chrome, public speech through the fake microphone) `lab-smoke.mjs` passes, the weight view included.

## Tests

Nine scripts failed on the branch: the six of the 2026-12-16 note, `cue-strip-model-test`, `hum-check-test` (the session oracle's shim did not know the two new names, so no oracle run worked) and,
on a busy PC only, `pitch-worker-vad-test` (its 10 ms model has 15 ms of slack per hop; it passes alone, unchanged).

- **Old edge stated:** `cue-strip-model-test`, `training-direction-test`, `noise-notch-test`, one check of `boersma-ac-test`.
- **A real fault:** the rumble check of `boersma-ac-test`, see [pitch-low-evidence-2026-12-21.md](pitch-low-evidence-2026-12-21.md).
- **Stored results:** `vtln-cpu-exactness-test` keeps its golden values; the file now holds the pitch track they were made with, so the pitch detector no longer touches them. The lab's `parity-test`: pitch tracks refreshed with
  `scripts/resonance-lab/refresh_prodf0.mjs`, which reproduces the old ones on main exactly (29 of 1,500 frames newly voiced, 4 no longer, none at another pitch). `heard-as-equivalence-test`: regenerated with `make_golden.mjs` after the check above (scored windows,
  logits and speech probabilities identical; 12 of 585 pitch frames newly voiced, 2 no longer).

## Not checked

The pitch-only warning's rates; phones; a real deep voice in Voice Shaper by ear; formants (they use the pitch only to pick a rate and a ceiling, the same under 75 Hz as at 75). Voice Shaper re-tracks a noise-reduced recording without the voice
detector, so there a deep voice still loses frames to the old guard, as on main.
