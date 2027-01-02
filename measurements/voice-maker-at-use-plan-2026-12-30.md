# Voice maker: corrections at use, plan (2026-12-30)

The voice maker is the small network that makes the voiced stretches of a moved voice (first part of its training, about 180,000 steps). On its 23 development voices it costs a man .07 to .10 of the predicted naturalness (UTMOS, distance from his own recording) when nothing is moved, and .2 at every step up. This plan says which corrections that need no training are tried, on whom, and when one is taken.

**Written after looking, before confirming.** Everything under "seen already" was read on the 23 development voices (ten VCTK people held back from the training, one sentence each, and 13 people of EARS, for evaluation only) or on 99 VCTK people. Nothing has been scored on the confirming sounds.

## Seen already, on the development voices

- The joins between network and grain engine: following the level, crossings further in or out, other fades, one level for a whole recording. Nothing gains more than .01; following the level and crossing further inside lose .01 to .08.
- Tilts of 3 dB an octave, 4 dB more or less under 300 Hz and over 4 kHz, extra unevenness of the pulses: nothing gains, half of them lose.
- Consonants moved by nothing or by 16 % instead of by the voice's own 10 %: not better, and the jump of colour between consonant and vowel grows.
- **The pulses only set down half a period late, pitch and everything else as recorded, already costs .07 to .10.** So a good part of the price of "moving" is that pulses and looks at the recording are out of step.
- The recording looked at several times within one period (outline and share of noise, means of the logarithms) instead of once: +.01 to +.03 at every step.
- Everything under 11 kHz from the network, consonants and pauses too: +.02 to +.04 for men when moved.

## Candidates

| | what | why |
|---|---|---|
| A | two looks at the recording, half a period apart, instead of one | see above; four looks are no better than two |
| B | less breath under 1 kHz when the pitch goes up: 3 dB an octave more than today | moved men stand 1.3 to 1.6 dB over real people of that pitch and size in both bands under 1 kHz (99 people, the same ten sentences) |
| C | consonants from the network too, pauses from the recording | see above; feared: soft bursts |

## On whom

- Choosing: the 23 development voices, steps +4/+7, +6/+10, +6/+16, -3/-5, -3/-16 (semitones / per cent), only voices that end under 230 Hz.
- **Confirming, once:** two other sentences of each of the ten held-back VCTK people (20 recordings, taken by a fixed order that has nothing to do with the sound). For the breath: the difference from real people on 17 men and 12 women of VCTK who are not among the 24 and 12 it was read on.

## A candidate is taken if

1. On the development voices the mean change over the men at +4/+7 and +6/+10 is at least +.01, and at least 1.5 times its error. (B: at least -.005, since it is meant for the likeness to real people, not for the predictor.)
2. On the confirming sounds the change over all of them at +4/+7 and +6/+10 together is over 0 by at least its error, and at no step the mean falls by more than .01. (B: no fall over .01 at any step, and the gap to real people under 1 kHz at +6/+10 at least halved.)
3. Middle pitch stays within 5 cents and the outline's typical distance from the order grows by no more than .1 dB at any step (development voices).
4. C only: bursts. In the consonants, the loudest millisecond of a burst (5 to 10.5 kHz) is on average no more than 2 dB lower than the grain engine's, and the 10 ms before it no more than 3 dB louder. Missed: C stays a switch that is off, whatever the predictor says.

A missed limit is reported as missed. UTMOS is a predictor that likes clean sound; nobody has listened to any of this.
