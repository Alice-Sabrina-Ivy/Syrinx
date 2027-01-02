# The voice maker behind poor microphones (2026-12-30)

Plan and limits, committed before the scores: [voice-maker-poor-microphones-plan-2026-12-30.md](voice-maker-poor-microphones-plan-2026-12-30.md). Network: part A after 134,637 steps. 23 voices it never learned from, each spoiled in up to 23 ways, and 24 people's own poor microphones (Common Voice, CC0, pauses 19 to 34 dB under the voice, not in the training). Nobody has listened; UTMOS is a predictor that likes clean sound.

## 1. In short

- **The background stays steady.** Noise 20 dB under the voice is .2 to .5 dB louder inside the network's voice than in the pauses (the grain engine alone: 1.2 dB softer when the pitch goes up). No clicks at any of the crossings; the level steps there are at most .8 dB larger than on untouched recordings (limit 1), mostly smaller.
- **The one fault that is plainly the network's: a whistle.** Where the top of the outline is empty, the network makes standing tones at multiples of 93.75 Hz (one a frame), strongest at 6000, 5156 and 5906 Hz. Behind the 24 people's own microphones (16 kHz, nothing over 8) it stands 8.4 dB over its surroundings without any move, over 10 dB for 9 of the 24. With the formants moved down it is there for everybody: 5.8 dB untouched, 8 to 11 dB with any noise or room.
- **Two cures at use, without training** (section 3). They take 8.4 dB down to 2.0 and 10.2 to 2.4.
- **A room goes dry while somebody speaks** (hole between the pulses 1.3 to 1.6 dB deeper than recorded; at +6/+10 up to 3 dB deeper than the same move leaves it in an untouched recording), and voices in rooms and behind real poor microphones become rougher (+.9 to +1.2 points of unevenness; grain engine +.4 to +.6). That needs training: a recipe is in section 4.

## 2. What was counted

Tones: highest line of the mean over the people that the recording has not. Hole: depth between two pulses, 1 to 4 kHz, less the recording's. Background: inside the voice less in the pauses. Steps: at the crossings, 90 %. Unevenness: points more than the pulses. In brackets the grain engine alone.

| | voice missed / from nothing, % | tones 0/0, +6/+10, -3/-16, dB | hole 0/0, +6/+10 | background 0/0, +6/+10 | steps +6/+10 | unevenness +6/+10 | UTMOS 0/0, +6/+10 (grains) |
|---|---|---|---|---|---|---|---|
| untouched | - | 2.0, 3.0, 5.8 | +0.4, -3.2 | -, - | 3.6 (1.7) | +0.2 (+0.2) | -0.07, -0.22 (-0.29) |
| room .25 s | 1 / 16 | 3.5, 4.9, 9.8 | +1.3, -1.0 | -, - | 2.7 (1.6) | +0.8 (+0.5) | +0.00, -0.23 (-0.29) |
| room .45 s | 1 / 25 | 3.5, 4.1, 10.7 | +1.6, -0.3 | -, - | 3.2 (1.6) | +0.9 (+0.6) | +0.25, -0.04 (-0.29) |
| real rooms (band to 8 kHz) | 2 / 18 | 4.7, 7.9, 9.7 | +0.1, -1.8 | -, - | 2.6 (2.1) | +0.6 (+0.3) | -0.17, -0.30 (-0.29) |
| fan 30 dB | 3 / 1 | 1.8, 3.1, 8.2 | +0.3, -2.8 | +0.2, +0.4 | 2.9 (1.6) | +0.2 (+0.2) | -0.06, -0.20 (-0.25) |
| fan 20 dB | 5 / 1 | 1.7, 2.5, 10.0 | +0.1, -2.4 | +0.2, +0.5 | 2.6 (1.4) | +0.3 (+0.1) | -0.05, -0.22 (-0.24) |
| fan 12 dB | 7 / 2 | 2.3, 2.4, 11.0 | +0.6, -0.8 | +0.2, +0.1 | 2.2 (1.6) | +0.5 (-0.2) | +0.01, -0.11 (-0.11) |
| street 12 dB | 6 / 4 | 1.9, 2.3, 9.6 | +0.6, -0.9 | +0.1, -0.1 | 2.8 (1.6) | +0.5 (-0.2) | +0.00, -0.14 (-0.14) |
| cheap microphone | 4 / 1 | 2.0, 3.0, 4.0 | +0.8, -2.8 | -, - | 2.7 (2.0) | +0.2 (+0.2) | -0.15, -0.28 (-0.31) |
| high-pass 150 Hz | 4 / 2 | 1.9, 2.7, 4.7 | +0.8, -2.7 | -, - | 2.7 (1.9) | +0.2 (+0.1) | -0.10, -0.23 (-0.23) |
| automatic gain | 3 / 2 | 1.9, 2.9, 8.4 | +0.2, -2.9 | -, - | 3.0 (1.7) | +0.2 (+0.2) | -0.05, -0.19 (-0.23) |
| browser's suppression, fan 20 | 5 / 2 | 1.9, 2.7, 8.6 | +0.4, -2.5 | -, - | 2.9 (1.9) | +0.4 (+0.2) | -0.00, -0.15 (-0.22) |
| DeepFilterNet 3, fan 20 | 3 / 3 | 2.0, 3.1, 4.9 | +1.0, -2.6 | -, - | 3.5 (1.9) | +0.3 (+0.2) | -0.02, -0.15 (-0.29) |
| mp3 48 | 1 / 1 | 4.7, 3.9, 4.5 | +0.2, -2.9 | -, - | 3.7 (1.8) | +0.2 (+0.2) | -0.08, -0.23 (-0.30) |
| Opus 16 | 2 / 1 | 1.8, 2.4, 6.3 | +0.5, -3.1 | -, - | 2.3 (1.7) | +0.3 (+0.2) | -0.01, -0.17 (-0.29) |
| clipped | 0 / 1 | 2.1, 2.5, 6.7 | +0.9, -2.6 | -, - | 3.9 (1.9) | +0.2 (+0.2) | +0.01, -0.22 (-0.43) |
| very quiet | 5 / 1 | 1.6, 3.1, 9.4 | -0.0, -2.8 | +0.2, +0.5 | 2.9 (1.5) | +0.3 (+0.1) | -0.05, -0.20 (-0.24) |
| **webcam** | 3 / 20 | 3.9, 3.8, 9.9 | +1.6, -0.3 | -, - | 1.9 (2.0) | +1.2 (+0.6) | +0.21, -0.09 (-0.31) |
| **phone** | 4 / 15 | 2.8, 3.6, 8.6 | +1.3, -1.0 | -, - | 1.7 (2.5) | +0.9 (+0.6) | +0.28, +0.05 (-0.29) |
| **worst** | 3 / 24 | 11.2, 5.4, 8.2 | +1.0, +0.9 | -, - | 1.6 (2.1) | +1.2 (+0.6) | -0.03, -0.01 (+0.04) |
| **24 people's own** | - | 8.4, 9.4, 8.0 | -0.8, -2.0 | -, - | 2.2 (2.1) | +1.2 (+0.4) | -0.01, -0.33 (-0.37) |

Not counted, for want of time: the made-up room of .6 s alone, WebRTC's suppression over the fan at 12 dB, the street at 20 dB, 44.1 kHz.

Ranked by the plan's limits (multiple of the limit; the same number on untouched recordings taken off):

| | what | how much | where it arises |
|---|---|---|---|
| 1 | tones | 3.1 x (worst chain, 0/0), 2.1 to 2.3 x (people's own microphones, every step up and 0/0), 1.3 to 1.6 x (rooms, noise, quiet at -3/-16) | **inputs**: an outline that falls off a cliff was never shown with a loss on it. The grain engine has none of it |
| 2 | echo taken for voice | 3 to 5 x: 15 to 25 % more voice than in the dry recording | **marks**. No fault by itself: the echo of a moved voice has to move too, and the grain engine does the same |
| 3 | dry voice in a wet room | hole 1.1 to 2.1 x at +4/+7 and +6/+10 | **inputs and training**: nothing tells the network of a room but the noisiness, and it never heard one |
| 4 | UTMOS lost by the network's move | 1.1 to 1.6 x: people's own (-.16 more than untouched at +4/+7), rooms with a band to 8 kHz, cheap microphone | partly 1 (the cure gives .04 to .07 back) |
| 5 | voice missed in noise | 1.0 to 1.3 x: 5 % behind a fan at 20 dB and when very quiet, 7 % at 12 dB; it keeps its old pitch | **marks** |

Outline, harmonics to noise, background, level steps and an octave off (at most 2.0 %, the phone chain: just on the limit) kept their limits in every kind counted. Pictures were looked at for a webcam, the worst chain, two rooms, a fan at 12 dB and one person's own microphone: nothing was seen that the numbers do not say. The unevenness had no limit in the plan. How the background moves behind an automatic gain or a suppressor was not measured (the noise is not known there).

## 3. Two cures at use

**a. Formants down:** the outline is never read from over 11.2 kHz of the recording, so it goes on level instead of ending; the crossing throws that part away as before. One line in `warp()`. **Confirmed on 15 other voices, all limits kept:**

| | line without / with | UTMOS | outline |
|---|---|---|---|
| untouched, -3/-5 | 5.5 / 3.6 dB | +.012 | +.03 dB |
| untouched, -3/-16 | 6.4 / 3.3 | +.017 | +.03 |
| fan 20, -3/-5 | 8.5 / 2.7 | +.024 | +.04 |
| fan 20, -3/-16 | 10.2 / 2.4 | -.010 | +.04 |

**b. A recording whose own top is empty:** its upper end is read; for the network only, what lies under the end is laid over it with phases by chance; the crossing lies 300 Hz under the end. The 23 untouched voices are not changed by a single bit. **Limits missed in 2 of 9 places:**

| line without / with, dB | 0/0 | +6/+10 | -3/-16 |
|---|---|---|---|
| 24 people's own | 8.4 / 2.0 | 9.4 / **6.8, missed** (limit 4.5) | 8.0 / 2.8 |
| worst chain, 15 voices | 11.5 / 3.9 | 5.5 / **5.5, missed** | 5.0 / 3.3 |
| mp3, 15 voices | 4.7 / 3.4 | 4.3 / 4.3 | 3.4 / 3.4 |

- The 6.8 dB stand at 9316 Hz, at the edge of the counted range, and the grain engine has the same line there (the recording's own falling end). Under 8.3 kHz it is 9.4 without and 2.8 with. That was looked up after the miss.
- The worst chain at +6/+10 is not cured: moved up, its end lies over 12 kHz and the outline has no cliff. These tones have another cause, not found.
- **A steady tone over the end hides it.** The end is the highest place where anything is loud enough, however lonely. 23 voices cut at 7.6 kHz: all 23 are read as ending at 7.7 kHz; with a faint whine at 11.6 kHz, 45 dB under the voice, all 23 count as whole and are not filled. The network is then shown the empty top as before this cure. Found later the same day, not repaired: no real recording with such a tone is known here, and another rule needs a plan first.
- UTMOS of the people's own microphones: +.036, +.069, +.061. Outline at most .03 dB worse, pitch, harmonics to noise within the limits.

Proposed: a. for certain, b. as well, although it missed.

**Decided by the project the same day, knowing these numbers: both are taken, b. in spite of its two missed limits.** Both are in the app's engine (`maker-inputs.js`, `maker-top.js`, `maker.js`) and in the code everything is measured with from now on. The app has chance numbers of its own for b.; on the same 24 people the line is then 2.0 / 6.8 / 2.8 dB at 0/0, +6/+10 and -3/-16, as with the numbers it was scored with. It takes 30 ms for 5 s of sound where the top is empty and 16 ms where it is not, of about 1.7 s.

## 4. A recipe for the training

Rooms, noise, colour, high-pass, empty top, automatic gain, suppressor, clipping, real Opus and mp3, 16 bits, in this order, all made up from random numbers (no recording in it). 4 to 6 ms for a piece of .7 s. The same spoiled sound is input and target.

- **It does not shift the wave against its marks:** the app's own pulse places on the spoiled sound lie 0 to 1 % of a period from those on the untouched one, for each stage alone. For single voices up to 11 % behind a high-pass and 4 % behind a coloured microphone, as with real ones.
- **It looks like real poor microphones** (the same counts as were made of 5,142 people's own):

| | 10 / 50 / 90 % of 5,142 people | recipe on VCTK | VCTK as it is |
|---|---|---|---|
| pauses under the voice, dB | -53 / -40 / -31 | -49 / -38 / -29 | -45 / -39 / -35 |
| 4.5 to 6.5 kHz against 2.5 to 3.5, dB | -19 / -10 / -2 | -20 / -9 / -3 | -17 / -10 / -4 |
| 6.8 to 7.8 kHz against 2.5 to 3.5, dB | -34 / -21 / -10 | -32 / -18 / -10 | -29 / -20 / -13 |
| lowest partial under the strongest, dB | -13 / -3 / 0 | -9 / -1 / 0 | -3 / 0 / 0 |

  Too rarely as thin below as real ones; a little too often shut to exact silence (2 % of the sounds have over a quarter of it).
- Whether training with it helps has not been measured.
