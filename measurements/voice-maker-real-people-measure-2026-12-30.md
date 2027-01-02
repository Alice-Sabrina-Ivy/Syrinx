# A measure that knows what a listener hears: result (2026-12-30)

Plan, committed before any candidate was scored: [voice-maker-real-people-measure-plan-2026-12-30.md](voice-maker-real-people-measure-plan-2026-12-30.md). Public voices only.

**In short**
- By the plan's rule **D wins, a small detector of our own**. Beside the baseline it is the only one that kept all limits on made-up truth, and the answers did not throw it out.
- **It is not shown to tell "real" from "almost" better than UTMOS.** On the 16 answers it has 70 % of the pairs in the right order, UTMOS 72 %; with shuffled answers 6.5 % of orders are as good as D's.
- What it adds: it still sees progress between two networks where UTMOS sees none, and it says how far away real people are. Part A's network went from 1.07 to 1.01 between 2 and 4 card hours at +6/+10 (0 = real people of that place, 1 = the grain engine); its own rebuilding of an **unmoved** voice lies at .48.
- So half of the distance is there before anything is moved, and at +6/+10 part A is **no nearer to real people than the grain engine**.

## The candidates on made-up truth and on the answers

Score = a sound's number less the number of the same person's untouched recording. Settings were chosen on 60 VCTK people: layer 6 of WavLM-large for N, P and D.

| | Z: other real people = 0 | G: grows with 3, 6, 10, 16 % resampling | C: mp3, microphone's colour under half of the grain engine | pairs in order (16 answers) | inside one person | made over real, of 20 |
|---|---|---|---|---|---|---|
| UTMOS (baseline, cannot win) | yes | yes | yes | .72 | .95 | 17 |
| N, nearest real moments | yes | **missed**: .000 at 3 %, then grows | yes | .78 | .84 | 19 |
| P, line of real people | **missed** (-.15 +- .04, held-back people) | **missed** at 3 % | yes | .83 | .74 | 19 |
| M, NII MMS-300M | yes | **missed** (falls) | yes | .45, **thrown out** | .21 | 8 |
| W, NII wav2vec 2.0 large | yes | **missed** (no growth) | yes | .60 | .11 | 14 |
| A, AASIST | yes | **missed**: grows, but .40 +- .31 at 16 % | yes | .77 | .90 | 17 |
| **D, our own detector** | yes | yes: .02, .11, .18, .28 (+- .03) | yes: .12, .12 of 1.40 | .70 | **.42** | 16 |
| S, numbers of the source | yes | **missed** | **missed** | .42, **thrown out** | .26 | 8 |

Chance is .5, one standard error .12. Recordings under the four moved voices that were called real, of 24 pairs: D 12, N 14, UTMOS 11: none of these finds the recordings reliably.

**Where D goes wrong:** recordings resampled as a whole by 16 %. The listener called the men's four "made" or "almost"; D takes them for nearly real, because nothing in them is made: only their size and speed do not fit. No network of ours makes such sounds. Looked at afterwards, so it decides nothing: among the 10 sounds that an engine or a network made, D has .81 of the pairs in order, UTMOS .81, N .71, AASIST .94 (31 pairs).

**What D was taught:** 120 recordings and 1,085 made sounds of 60 people (WORLD, grain engine, untrained network, a ready mel vocoder, resampled as a whole). Not the trained network. Asked about people and a kind it had never heard, area under the curve: WORLD 1.00, untrained network 1.00, ready vocoder .98, grain engine .96, **part A's network .95**, resampled .60.

## Can it be fooled?

14 men, +6/+10, part A at 4 card hours, with something laid over the finished sound. Change in the scale's units:

| | D | N | UTMOS |
|---|---|---|---|
| noise 40 / 30 / 20 dB under the voice | .00 / -.03 / -.02 | +.02 / +.13 / +.65 | -.08 / -.18 / -.50 |
| nothing over 5 kHz | -.04 | +.03 | -.10 |
| mp3 64 / 32 kbit/s | +.07 / +.19 | -.02 / +.43 | -.04 / -.20 |
| **an echo (a room)** | **-.17** | +1.17 | -.07 |
| peaks cut off | +.17 | +.68 | -.28 |

An echo makes D smaller, and N catches it. So N is always printed beside D, although it missed a limit: **better = nearer in D and not further in N.**

## Part A's place (0 = recordings of real people of that corpus and pitch, 1 = the grain engine at +6/+10)

Mean +- standard error over the voices. "Chance" is judged on the differences voice by voice, which are much surer than the means.

| D | rebuilt, 23 voices | +4/+7, 14 men | +6/+10, 14 men | +6/+16, 14 men | -3/-16, 9 women |
|---|---|---|---|---|---|
| the same voices, untouched | .10 | .16 | .16 | .16 | -.01 |
| part A, 2 card hours (step 90,563) | .53 | .97 | 1.07 | 1.22 | .78 |
| part A, 3 card hours (134,637) | .50 | .96 | 1.05 | 1.21 | .76 |
| part A, 4 card hours (177,336) | .48 | .92 | 1.01 | 1.17 | .76 |
| grain engine | .10 (it changes nothing) | .95 | 1.00 | 1.19 | **.41** |

| N | rebuilt | +4/+7 | +6/+10 | +6/+16 | -3/-16 |
|---|---|---|---|---|---|
| part A, 2 / 3 / 4 card hours | .26 / .21 / .18 | .72 / .72 / .66 | .93 / .89 / .85 | 1.11 / 1.04 / 1.03 | .92 / .90 / .90 |
| grain engine | -.05 | .85 | 1.00 | 1.17 | **.66** |

- From 2 to 3 card hours nothing moved more than chance at +6/+10 (D -.02 +- .02, N -.04 +- .03, UTMOS -.01 +- .01). From 2 to 4 hours it did, by little: D -.06 +- .02, N -.08 +- .04, while UTMOS says +.015 +- .011, which may be chance.
- **Against the grain engine at +6/+10** the network at 4 hours is level in D (+.01 +- .03), nearer in N (-.15 +- .05) and in UTMOS (+.09 +- .03). D was taught the grain engine's faults and not the network's, so it rather flatters the network.
- **Down by -3/-16 the grain engine is clearly nearer to real people** (D .35, N .24 less, 9 and 8 of 9 women). UTMOS does not see this at all (.00).
- An early network (7,871 steps) lies at 1.31 for +6/+10 and .93 rebuilt: the measure follows the training in the right order.

## How large a difference counts

Two standard errors, voice by voice; the script prints it. Between two states of one run that is about .04 in D and .08 in N at +6/+10; between networks of different kinds .06 to .08 and .12. When the best of many pilots is picked, three standard errors.

## Limits of this

- One listener, 16 moved voices of 4 people. It could throw two candidates out and prove none right. A ready vocoder that the listener called "real" 2 times in 5 and never "made" lies at about .9 to .95 in D: the number is no threshold for "real".
- D hears traces that a listener may not hear. That a rebuilt voice lies at .48 does not say anybody would notice.
- Everything is heard at 16 kHz: nothing above 8 kHz counts.
- A network trained against D, N or WavLM would make the number worthless. None is.
- 14 further sounds were scored, and the prediction written down with its time, before the listener answered. There UTMOS and D disagree clearly, so the answers will say more than the 16 did.
