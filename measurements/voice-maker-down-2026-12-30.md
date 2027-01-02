# The voice maker, going down: what holds it back (2026-12-30)

Plan of the candidates, committed before each was scored: [voice-maker-down-plan-2026-12-30.md](voice-maker-down-plan-2026-12-30.md). Sections 1, 2, 4 and 5 are **looking, not proving**: nothing was chosen there. 33 people of the training corpus (16 women, 17 men of 77 to 124 Hz, a sentence each), so this compares steps and layers and says nothing about strangers. Networks: trials h and e1 of [voice-maker-moved-2026-12-30.md](voice-maker-moved-2026-12-30.md). Scores as there: U = UTMOS less the own recording, D and N 0 = real people of that pitch, 1 = grain engine at +6/+10, AASIST in the same unit. **Nobody has listened.**

**In short**
- **-3/-16 is at its ceiling, and the ceiling is the order's.** A real recording merely played .84 times as fast is exactly -3 semitones / -16 % and perfect in every other way. It already loses .17 (women) and .25 (men) in U. The network loses .05 and .08 more. No training can win much there.
- **What training can mend lies elsewhere: where the pitch falls more than the formants** (-3/0, -3/-5, -6/-10) the voices beat too strongly from pulse to pulse, towards a buzz. The cause was found: the outline is read too blurred for a lower pitch.
- **One correction at use is taken, a small one:** two looks at the recording when the pitch falls or stays.
- More breath going down is nearer to real people but no better in any score and worse in three: not taken.

## 1. What can be reached at -3/-16

| | U women | U men | D women | D men | N women | N men |
|---|---|---|---|---|---|---|
| untouched | 0 | 0 | -.08 | -.07 | .03 | .07 |
| **played .84 times as fast** | **-.17 +- .03** | **-.25 +- .04** | .12 | .05 | **.66** | **1.84** |
| that, given back by the network (h) | -.20 | -.29 | .44 | .50 | .88 | 2.00 |
| network, -3/-16 (h) | -.23 | -.33 | .54 | .61 | .78 | 1.93 |
| grain engine, -3/-16 | -.25 | -.33 | .36 | .34 | .73 | 1.83 |

- So of the network's loss in U about three quarters belong to the order, and N has nothing left to win. D and AASIST do not mind the slowed recording; what D holds against the network is the trace it leaves on every voice, moved or not (.3 to .45), not the move (.1).
- On the nine measuring women, kept sounds: played 1/1.16 times as fast U -.23, D +.09; network h -.31, .65.
- **It is not the tempo:** the network keeps the tempo and loses the same. Played .90 / .95 times as fast: -.08 / -.01 (women), -.08 / .00 (men). Men played 1.16 times as fast lose nothing.
- **Real low voices are not marked down:** 110 people, U 4.0 to 4.1 at every pitch. But people whose formants lie lower than their pitch lets expect are, a little: .07 +- .04 for 10 % (women .14 +- .06).

## 2. Is the order right?

- People follow 1.5 % a semitone, spread 3.8 %. -3/-16 lands 12 % (women) and 13 % (men) under that line, 0/-10 9 %, -2/-12 9 %, -3/-5 on it. One of 110 people is 10 % or more under it.
- **More pitch with it does not help.** Network, women, -16 % with 0 / -3 / -6 / -9 semitones: U -.31 / -.23 / -.26 / -.26, N 1.41 / .78 / .89 / .94; men -.36 / -.33 / -.42 / -.65. -3 is the best partner of -16 %.
- Against the change real people show for the same step, at -3/-16: third formant 5 % too low (1.4 spreads), second and fourth 3 % (.8), first harmonic 1 to 1.7 dB too strong (.6 to 1), all of it in the slowed recording too. One factor for all formants stays good enough.

## 3. The candidates

Voice by voice against the sound without it; + is better in U, - in the others.

| | U | D | N | AASIST | |
|---|---|---|---|---|---|
| **L**, two looks, development (33, five steps) | +.006 +- .002 | -.010 +- .003 | -.025 +- .006 | -.050 +- .016 | |
| confirming (12 other women, 17 other sentences) | +.011 +- .003 | -.015 +- .004 | -.020 +- .008 | -.00 +- .03 | |
| network e1, three steps down | +.005 +- .002 | -.006 +- .003 | -.030 +- .006 | -.01 +- .02 | |
| network e1, 0/-10 and 0/-16 | +.009 +- .002 | -.007 +- .004 | -.022 +- .006 | +.01 +- .03 | **taken**, for falling and for kept pitch |
| **B**, breath rule also down | -.006 +- .003 | +.004 +- .004 | +.020 +- .006 | +.063 +- .020 | **missed** (1 and 2); gap in the breath 1.09 to .67 dB |
| **BL** | +.002 +- .003 | -.005 +- .005 | -.007 +- .007 | +.01 +- .02 | **missed** (1) |
| **S**, less blur, on top of L (e1) | +.002 +- .001 | .000 +- .001 | -.007 +- .004 | +.014 +- .012, men +.06 +- .01 | **missed** (1: surplus beat 23 % smaller, limit a third; 2: AASIST, men). Not confirmed on others |

L is sure and small: by itself hardly to be heard. It costs a second reading of outline and breath.

## 4. The buzz, and where it comes from

How strongly the loudness of 2.5 to 6 kHz beats at the voice's own pitch, over a recording of that pitch (recordings 1.17 at 100 Hz, spread of people .22):

| step (under 1 the blur is mended by `refit`) | 0/0 | 0/-16 | -3/-16 | -3/-5 | -3/0 | -6/-10 | -9/-16 |
|---|---|---|---|---|---|---|---|
| blur of the order over that of a real voice of the new pitch | 1.00 | .84 | 1.00 | 1.13 | 1.19 | 1.27 | 1.41 |
| surplus, women / men | .03 / .05 | -.08 / .02 | -.01 / .08 | .09 / .15 | .17 / .18 | .17 / .19 | .23 / .18 |

- Over ten steps the two go together (correlation .98). Every network has it (part A, control, matched judges a little less, trained ears, e1): neither the judges nor the ears mend it, and U and D do not hear it.
- CheapTrick smooths over the pitch it reads. When the pitch falls and the formants do not, the order keeps the old, wider blur: formants too broad, dying away too fast. Going up this is mended (`refit`), going down not. S takes a tenth of the blur's error out (.74 to .66 dB) and a quarter of the surplus beat goes (-.040 +- .003): the cause is real, the filter too weak.
- **The training holds the fault in place.** The loss on a moved voice's outline reads the voice with the new pitch's blur and compares it with an order that has the old one. A perfect voice would be .7 dB off at -3 semitones and 1.5 dB at -6 with formants kept; .2 and .7 dB of it lie beyond the free 1 dB, weight 8. The logged value is .37.

## 5. What was suspected and is not it

- **Too few pieces going down:** 40 % of the moved pieces go down (3,000 steps drawn again), 78 % of them from women, beside 547 different real people; 98 % have a partner who fits. Thin are only landings under 80 Hz (1 %, 40 partners, five of them take 47 %) and women at about -3/-16 (1.2 %, 77 partners).
- **Weaker judges:** with the network standing still the trained ears are right about moved voices in 65.5 % going up and 65.6 % going down (+- .6), the matched judges in 59.0 and 58.1 %.
- **Deep voices as such:** given back, men under 98 Hz lose .02 +- .02 in U, women .01; D .38 against .27 (four people, 2 standard errors). The frame and the field of view do not run out. Only landings under about 70 Hz are bad (men under 98 Hz at -6/-10: -.33 more), where the app does not go.
- Rebuilt voices beat as recordings do. An earlier figure of 1.8 dB was the measure's.

## 6. Which layer going down

Network e1 with two looks less the grain engine:

| | U women / men | D women / men | AASIST women / men |
|---|---|---|---|
| 0/-10 | +.13 / +.02 | -.09 / +.13 | -1.1 / -.8 |
| 0/-16 | +.22 / +.07 | -.28 / +.16 | -1.6 / -.8 |
| -3/0 | +.25 / +.06 | -.28 / +.07 | -1.9 / -.9 |
| -3/-5 | +.22 / +.06 | -.27 / +.12 | -1.6 / -.9 |
| -3/-16 | +.04 / .00 | +.17 / +.29 | -.8 / -.7 |

The network at every step for women but -3/-16, where the two are level in U and disagree in D and AASIST. For men U and AASIST say the network, D the grain engine, at every step. Only a listener can settle -3/-16.

## What follows

1. **Next training:** read the moved voice's outline with the order's blur, and in half of the given back pieces blur the order on purpose while the target stays the recording: real sound then teaches the network to take it out. Tried only for running (200 steps, no broken number); **whether it helps is not known.** The network has to be told the blur, so the app's inputs change too.
2. **-3/-16 is to be judged against the slowed recording**, not against the untouched one. More pieces there would be wasted.
3. **Breath going down stays as it is.** The voices read about 1.1 dB cleaner than real ones from .5 to 4.5 kHz, but .3 to .9 dB of that they show already when nothing is moved, because their pulses sit exactly on the marks they are measured by.
