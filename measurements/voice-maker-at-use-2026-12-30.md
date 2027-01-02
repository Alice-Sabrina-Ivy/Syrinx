# Voice maker: what still differs between a moved voice and a real one, and what corrections at use are worth (2026-12-30)

Plan: [voice-maker-at-use-plan-2026-12-30.md](voice-maker-at-use-plan-2026-12-30.md), committed before the confirming sounds were scored. Network: first part of the training, step 177,336 (joins and halves of a step: step 134,637). UTMOS = predicted naturalness less that of the same person's recording; it likes clean sound and hears nothing over 8 kHz. **Nobody has listened to any of this.**

## Result

- **On average a moved voice already lies where real people of its new pitch and size lie.** Outline, tilt, breath, unevenness, melody and formants are within about one spread of real people for men at +4/+7 and +6/+10. The missing naturalness is not in these averages.
- **About half or more of what moving adds seems to come from pulses that no longer fall where the recording's fell.** The same pitch, the same everything, only the pulses set down half a period late, costs men .07 to .09; a step up of +6/+10 adds .12 to .15 to what giving back costs. The network has learned from pulses that always sat exactly on what it was shown.
- **Of three corrections at use one is taken by the plan's rules (less breath under 1 kHz), and it changes the likeness to real people, not the predictor.** Two looks at the recording missed by a hair, consonants from the network missed clearly.
- **The lever is the training.** A lesson of 4,000 steps in which the looks at the recording slide against its pulses gave men +.02 at +4/+7 and +6/+10 and +.04 at both steps down; 21,400 more steps of the training as it is gave +.01, .00, -.02 and .00.

## What a step costs (14 men, development voices)

| | network | grain engine |
|---|---|---|
| given back | -.10 | 0 |
| pitch +2, formants kept | -.23 | -.26 |
| pitch +6, formants kept | -.34 | -.42 |
| formants +10 %, pitch kept | -.13 | -.12 |
| +6 / +10 % | -.22 | -.29 |
| the recording merely played 1.10 or 1.16 times as fast | .00 | |

Real people of 70 to 260 Hz are all scored alike (4.05 to 4.15; 99 VCTK people): the predictor holds nothing against a higher voice as such.

| pulses, pitch as recorded, everything under 11 kHz from the network | men |
|---|---|
| in place | -.10 |
| a quarter of a period late | -.13 |
| half a period late | -.17 |
| a whole period late | -.16 |

The price of half a period (men): .080 / .078 / .076 / .091 (+-.017) at steps 49,236 / 90,563 / 134,637 / 177,336. It does not go away with more training of the same kind.

## The lesson (tried, not planned beforehand)

From step 182,467 of the first part, 4,000 steps, everything as in that training. In three of four pieces outline and breath are read up to half a period beside the frame, at a place that slides by -.5 to +.6 periods from pulse to pulse, as in a moved voice; pulses and target stay the recording's own. Change of UTMOS against the start, development voices, mean of two drawings of the breath:

| | men, lesson | men, 21,400 steps as before | women, lesson |
|---|---|---|---|
| in place | +.022 +- .007 | -.007 +- .004 | -.011 +- .007 |
| half a period late | +.033 +- .013 | +.009 +- .011 | +.010 +- .005 |
| +4/+7 | +.025 +- .005 | +.009 +- .006 | +.013 +- .014 (4) |
| +6/+10 | +.021 +- .004 | +.001 +- .003 | -.003 +- .022 (2) |
| +6/+16 | +.013 +- .008 | -.005 +- .006 | +.007 +- .009 (2) |
| -3/-5 | +.043 +- .016 | -.022 +- .013 | +.036 +- .020 |
| -3/-16 | +.039 +- .013 | +.004 +- .013 | +.011 +- .007 |

One lesson, one start, and the same 23 voices the idea came from: not confirmed on others. The price of half a period fell only from .094 to .083, so most of the gain is not that price; what else the lesson teaches is not known. Two looks at use still add +.011 to +.026 after it.

## 1. The joins

Fifteen ways, four steps. Nothing gains more than .01 at +6/+10 except the network everywhere (+.03).

| +6/+10, men | change of UTMOS | level step at the crossings (90 %) |
|---|---|---|
| as it is | | 3.4 dB |
| follows the level, 40 ms | -.027 +- .011 | 2.0 |
| crossing 10 / 20 ms further inside (the ends from the grains) | -.034 / -.049 | 2.0 / 1.7 |
| crossing 10 / 20 ms outside | +.001 / -.004 | 3.9 / 6.0 |
| fade 3 / 16 / 30 ms instead of 8 | +.001 / -.012 / -.059 | 3.5 / 3.4 / 3.4 |
| one level for the whole recording | +.005 +- .005 | 3.4 |

The last 10 ms of a voice are .5 dB too quiet at +6/+10, 1.5 dB when nothing is moved. Where the network hands over does not show in the predictor below 8 kHz; the crossing at 11 kHz cannot be judged with it.

## 2. The source

24 men and 12 women of VCTK moved, against a line (pitch, size) through 99 people, the same sentences aligned sound by sound. Men at +6/+10, less real people of 152 Hz and that size:

| | difference | in spreads of real people |
|---|---|---|
| H1-H2, formants taken out | +1.6 dB | 1.0 |
| H1-A1 | +2.0 dB | 1.1 |
| H1-A3 (tilt) | +.2 dB | .1 |
| breath 0-.5, .5-1 kHz | +1.4, +1.6 dB | 1.0, 1.1 |
| breath 1 to 4.5 kHz | +.2 to -.7 dB | .2 to .9 |
| outline, any third of an octave to 5 kHz | -1.1 to +1.9 dB | .7 at most |
| strength from pulse to pulse | +.06 dB | 1.0 |

The tilt of a moved man is that of real people of his new pitch and size; his first harmonic is a little strong. Tilts laid on the outline gain nothing (-3 dB an octave: .00, +3: -.09; +-4 dB under 300 Hz: -.02 / -.04).

## 3. The formants

Women over men, same sounds: F1 +17 %, F2 +15 %, F3 +13 %, F4 +15 %. By size the parts of the outline move by 1.1 (250 to 900 Hz), .86, .88 and .91 of one common factor. For a step of 10 % that is 11 % below 900 Hz and 9 % above: 1 to 2 points, where people of one size differ by 3 to 5. **One factor is good enough.**

## 4. The consonants

They are scaled by the same factor as the vowels, and that is right: the middle of s and sh moves with a person's size by .89 of the vowels' factor (all 99 people; among the men alone no such line is to be seen). Left where they were, or moved by 16 % instead of 10: UTMOS -.005 / -.015, and the jump of colour from vowel to consonant differs from the recording's by 4.8 / 3.8 dB instead of 3.2 (the grain engine alone 3.1).

## 5. The melody

Not too regular: period to period -.04 points against real people of that pitch (spread .5), range -.5 semitones (spread 2.7), faster movements +.09 semitones (spread .16). More unevenness costs a little (.3 / .6 / 1 % of a period: -.004 / -.005 / -.011), smoothing over three periods costs .03.

## The three candidates

Development voices, men, +4/+7 and +6/+10 together; confirming: two other sentences of each of the ten held-back people (12 of the 20 end under 230 Hz).

| | development | confirming | down (all 20; -3/-5, -3/-16) | the plan's rules |
|---|---|---|---|---|
| A two looks | +.013 +- .007 | +.0035 +- .0036 | +.013 +- .007, +.019 +- .006 | **missed** (2: must be over its error) |
| B less breath under 1 kHz | +.003 +- .002 | .000 +- .003 | not used | **taken** |
| C consonants from the network (measured with A) | +.030 +- .014 (alone +.015 +- .010) | -.003 +- .017 | -.019 +- .019, +.029 +- .016 | **missed** (2, and bursts 6.3 dB too soft, limit 2) |

- B: gap to real people under 1 kHz at +6/+10, on 29 people it was not read on: 1.4 dB, then .6. Of the four single numbers one stays over the half (women under 500 Hz, 1.5 to .9 dB).
- Pitch and outline: middle pitch within 1.4 cents everywhere, the outline's distance not larger in any case. Measured for A, A + B and A + B + C, not for B alone.
- Unevenly good: the held-back VCTK people lose .11 / .15 at the two steps, the development set, two thirds of it public voices from elsewhere, .18 / .20.

## Tried beside the plan

- Looking at the recording at the same place inside its pulse as the new voice (jumps by up to a period): -.055 +- .020.
- The network over the grain engine's moved sound, whose pulses are the new ones: -.07 to -.09 for men going up.
- Men down by -3/-5 and -3/-16: the grain engine is ahead of the network by .08 and .06.

## Limits of all this

- UTMOS moves by .03 for nothing on a single voice, and rewards clean sound. The gains here are small beside what an ear needs.
- A line through people says where the middle lies, not whether one voice is believable as a whole. Averages over a voice cannot see what happens within a period.
- H1-H2 and the formants are read by Praat with a ceiling that follows the expected size.
- Written before the confirming: the order of the candidates and all limits. Not written before: the lesson.
