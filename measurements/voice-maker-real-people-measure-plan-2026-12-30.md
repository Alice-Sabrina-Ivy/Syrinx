# A measure that knows what a listener hears: how far do moved voices lie from real people? (plan, 2026-12-30)

**State: the plan, committed before any candidate was scored.** Result: `voice-maker-real-people-measure-2026-12-30.md` (when it exists). No limit is moved after its score has been seen; what is added later stands in section 7.

## 0. Why, and what was known when this was written

The voice maker (a small network that makes the voiced stretches of a moved voice) is judged by UTMOS, a published guess at how natural a sound is. It rewards clean sound and does not tell "real" from "almost". Wanted: one number that says how far a set of moved voices lies from **recordings of real people of the pitch and size they were moved to**, and that shares nothing with the judges the network is trained against.

One listener has answered blind, on two pages, for 22 sounds of 4 people of EARS (3 men, 1 woman): "real", "almost" or "made".

| | made | almost | real |
|---|---|---|---|
| the 6 untouched recordings | 0 | 0 | 6 |
| the 16 moved voices | 5 | 7 | 4 |

The 16 were made in five ways: recording resampled as a whole (length repaired or not), an early grain engine with the rest resampled, the grain engine, a ready vocoder network (its licence allows listening only). A third page with 14 sounds is not answered; its sounds are scored and the prediction is written down with its time before the answers come.

Seen before this plan: UTMOS of these sounds (it is the baseline here), and what the ready detectors below say about three untouched recordings (whether they run at all). Nothing else.

## 1. Sounds

- **Real people:** VCTK (100 people of the training part, 4 sentences each), EARS (the 40 people of its open part, 4 readings each, evaluation only), the ten held-back people of VCTK (4 sentences each).
- **The place** of a sound: its corpus and its middle pitch (Praat). Its real people: the 10 people of the same corpus whose own middle pitch is nearest, the speaker left out.
- **Kinds of making, for teaching:** 60 of the 100 VCTK people, 2 sentences, 2 steps each (men 0/0 to +6/+16, women 0/0 to -3/-16 and +4/+7; semitones / per cent of the formants): WORLD, the grain engine, the plain vocoder (the network untrained), the network of part A (2 card hours), a ready mel vocoder (Vocos), the recording resampled as a whole.
- **Made-up truth:** the 23 measuring voices (10 held-back people, 13 of EARS; 14 men up, 9 women down): untouched; resampled as a whole by 3, 6, 10, 16 %; as mp3 (64 kbit/s); with a microphone's colour (a smooth random equaliser, up to 6 dB either way).

Everything at 16 kHz, at one loudness. The top above 8 kHz is not looked at (over 11 kHz a moved voice is the person's own sound anyway).

## 2. Candidates. Each comes to the answers with ONE number for a sound, higher = further from real people

| | what | settings, and how they are chosen |
|---|---|---|
| U | UTMOS, turned round. The baseline; it cannot win | none |
| N | **nearest people:** every moment of voice against the moments of voice of its 10 real people, inner layer of WavLM-large; mean distance (1 - cosine) to the 4 nearest | layer 3, 6, 9, 12 or 18 |
| P | **the line of real people:** mean of the moments in the same layers; what real people of that corpus have at that pitch (a curve over log pitch) is taken off; distance of the rest in units of how people differ | layer; 16 or 48 directions |
| M, W | two published detectors of made speech (NII AntiDeepfake, MMS-300M and wav2vec 2.0 large): log odds of "made" | none |
| A | AASIST, a published detector | none |
| D | **a detector of our own:** a straight line through mean and spread of WavLM's inner layers, taught on real people against the kinds of making above, both sides with random equaliser and some as mp3 | layer, and how strongly it is held back |
| S | **the source of the voice:** H1-H2, H1-A3, tilt, harmonics to noise in 3 bands, jitter, shimmer; distance from the line of real people as in P | none |

Settings are chosen on VCTK's 60 people alone, never on the answers: the setting with the largest mean area under the curve, made against real, for people AND a kind left out of the teaching (D: every kind in turn; N and P need no teaching).

**D is never asked about a kind it was taught:** for the answers and the made-up truth it is taught without the grain engine and without resampled recordings where these are what is asked about. The one that is used later on is taught **without the network of part A**, or it would know that network's own faults and flatter every other.

## 3. Made-up truth: a candidate must keep all of these

Score of a sound = its number less the number of the same person's untouched recording.

| | limit |
|---|---|
| Z, zero | recordings of the ten held-back people, and of EARS' people, against recordings of other people at the same place: mean difference within 2 standard errors of 0 (people counted, not sounds). For D: people it was not taught on |
| G, grows | resampled by 3, 6, 10, 16 %: the mean over the 23 voices grows at every step, and at 16 % lies more than 2 standard errors over 0 |
| C, colour | mp3 and microphone's colour, each: mean score under half of what the grain engine gets at +6/+10 (men) |

## 4. The answers: they can only throw a candidate out

16 answers of one listener prove nothing. Order of the 16 moved voices, made > almost > real, share of pairs in the right order (83 pairs; .5 = chance; one standard error of chance is about .13 to .15).

- **Thrown out:** under .60, or fewer than 14 of the 20 pairs made / real in the right order.
- The 6 recordings are counted apart: how many of them lie under how many of the 4 moved voices that were called real. This is reported and decides nothing: a measure that only finds the recordings is worth little.
- Also reported: the same share inside each person alone.

## 5. Which one wins

Of those that keep Z, G and C and are not thrown out: the largest share of right pairs. Within .05 of each other: the one that tells two sounds apart with less chance, that is, the larger mean score / standard error over the men for the grain engine at +6/+10. If none keeps everything, that is said, and the one that misses least is used with its faults named; the gate on which it failed is written beside every number it gives.

## 6. Then

The winner gives one line for a network: recordings of real people of that place (the goal), the network, the grain engine, beside UTMOS, for +6/+10, +6/+16 (men) and -3/-16 (women). Part A at 2 and 3 card hours is measured with it. A difference between two networks counts when it is more than 2 standard errors of the difference over the same voices.

## 7. Added later

- Sounds with less than .4 s of voice are left out (3 of the 600 real ones, 1 of the 1,446 for teaching). Noticed when the first attempt to choose a setting stopped at a reading without any voice; no answer and no made-up truth had been scored.
- After the scores: whether the winner can be fooled (noise, echo, mp3, clipping laid over a network's sound), and the order among the 10 sounds that an engine or a network made. Both only described, they decide nothing.
