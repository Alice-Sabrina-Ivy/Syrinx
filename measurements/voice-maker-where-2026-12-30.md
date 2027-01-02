# Voice maker: where does the distance sit that is left when a voice is only rebuilt? (2026-12-30)

Network: trial h of [voice-maker-moved-2026-12-30.md](voice-maker-moved-2026-12-30.md), 8,000 steps. Nothing moved (0/0), so the truth is known and can be put back piece by piece. **This was looking, not proving; nothing is chosen here.** Only two questions had a plan ([voice-maker-where-plan-2026-12-30.md](voice-maker-where-plan-2026-12-30.md)): the judges and the carried phase. **Nobody has listened.**

D = our own detector, N = nearest real moments (0 = real people, 1 = grain engine at +6/+10), U = UTMOS. Explored on 24 people of the training whom D was not taught on (36 sounds); a chosen part counted once on the 23 measuring voices. "+-" is one standard error, person by person.

## Result

- **It sits in the phases, not in the sizes.** With the recording's phases and its own sizes the network loses .25 of the .28 by which it lies further away than the recording. With the recording's sizes and its own phases it gains nothing.
- **It sits under 3 kHz.** Everything over 3 kHz together costs .08, 8 to 11 kHz .01.
- **No kind of moment stands out.** Putting the recording back into the edges, vowels, consonants, uneven or quickly gliding stretches alone lowers D in none of the five. This test is weak: seams in time cost as much as what is looked for.
- **The network is not told these phases:** it is given the outline and the pulses, never the recording's phase. Over 1.5 kHz its phases have nothing to do with the recording's (mean cosine .05 and .01; 0 to .5 kHz .71, .5 to 1.5 kHz .34).
- **UTMOS hears no difference at 0/0** (.000 +- .010 on the 23 voices). Whether the ear hears what D hears here is open, and should be asked before much is built on it.

## The cutting itself

Recording and network counted again: D .10 and .38, N -.05 and .14 (known: .10 and .39, -.05 and .11; here every cut of a voice keeps the recording's pitch track). Bands and moments add up to the whole (1e-16).
A cut costs something by itself when the two sides differ in phase. Control: the recording, its voiced part under 11 kHz turned by 90 degrees, which should change little for an ear, cut in the same way. Whole, it costs D .02 (23 voices) and .11 (training people): **D also hears phases that may not matter.**

## 23 voices, 0/0

| | D | less the network |
|---|---|---|
| recording | .10 | -.28 +- .02 |
| network | .38 | |
| recording's sizes, network's phases (windows of 11 / 43 ms) | .37 / .43 | -.01 / +.04 |
| **network's sizes, recording's phases (11 / 43 ms)** | **.14 / .13** | **-.25 +- .02** |
| network with the recording's loudness in 17 bands, followed at 30 / 3 / 1 ms | .39 / .42 / .46 | +.01 / +.04 / +.08 |

| band, kHz | only this one from the network: D over the recording's | the same cut with the turned recording | the recording back in this one: D less the network's |
|---|---|---|---|
| 0-.5 | +.24 | +.12 | +.13 |
| .5-1.5 | +.34 | +.22 | +.15 |
| 1.5-3 | +.17 | +.05 | +.02 |
| 3-5 | +.05 | .00 | -.02 |
| 5-8 | +.04 | .00 | -.03 |
| 8-11 | +.01 | .00 | .00 |
| all under 3 | +.23 | | |
| all over 3 | +.08 | | |

Under 1.5 kHz the cut alone costs half or more, so the three low bands cannot be ranked among each other: what counts is how their phases go together.

| moment (share of the voiced time) | only here the network: over the recording | turned recording | the recording back: less the network |
|---|---|---|---|
| first and last 50 ms (33 %) | +.16 | +.28 | .00 |
| vowels (29 %) | +.24 | +.39 | +.08 |
| voiced consonants (24 %) | +.21 | +.30 | +.06 |
| uneven, creaky (11 %) | +.13 | +.15 | +.03 |
| quick glides (3 %) | +.08 | +.13 | +.06 |

With a turned recording every one of these cuts costs more than with the network, so the five cannot be ranked. The training people say the same (recording -.08, network .22, network's sizes with the recording's phases -.02); there the edges are the one moment that gives a little back (-.06 +- .02).

## What is wrong with the phases (training people)

| | D |
|---|---|
| recording / network | -.08 / .22 |
| network, the recording's phases under 1.5 / 3 / 5 / 11 kHz | .18 / .04 / .00 / -.02 |
| recording with the network's phase error, only what stays the same over the whole voice | .01 |
| .. what changes more slowly than 300 / 100 / 30 ms | .10 / .17 / .19 |
| network, only the slow part of the error put right (whole voice / 300 / 100 / 30 ms) | .28 / .32 / .32 / .26 |
| network, only the quick part put right (quicker than 30 ms) | .22 |

A phase curve that stands still for a whole voice is nearly free. One that drifts within a syllable costs as much as the whole network. Slow and quick part have to be right together.

**The network is too even.** From pulse to pulse the phase of its harmonics jumps by 15 % (.5 to 1.5 kHz), 22 % (1.5 to 3) and 23 % (3 to 5) less than the recording's, their size only by 4 to 6 % less. Part A, the control and all trials, e1 with the ears at 15 included, have the same numbers within two points: **no training so far has touched this.** Making the recording as even (its unrepeated part 4 dB weaker) costs D .08 of the .30; putting chance jumps into the network makes it worse (+.02 to +.21). So evenness is a part, a quarter at most, and chance is no cure.

**The drawn hiss is thrown away.** Two drawings give the same sound but for -50 dB (under .5 kHz) to -23 dB (over 8 kHz); already so at step 49,236 of part A. The network makes its breath itself, always the same for the same input.

## 8 to 11 kHz (D and UTMOS hear nothing over 8)

| recording / network | 1.5-3 | 3-5 | 5-8 | 8-11 kHz |
|---|---|---|---|---|
| level, dB apart | .0 | .0 | -.1 | -.1 |
| beat of the noise with the pulses (first harmonic) | .95 / .95 | 1.03 / 1.08 | .82 / .85 | .88 / .92 |
| loud against soft inside a period, dB | 9.7 / 9.5 | 11.0 / 10.9 | 9.0 / 7.9 | 9.2 / 8.2 |
| jump of level from period to period, dB | 1.46 / 1.37 | 1.72 / 1.62 | 1.83 / 1.64 | 1.79 / 1.58 |
| likeness of a period's shape to the next | .71 / .72 | .65 / .68 | .48 / .50 | **.45 / .56** |

It beats as strongly as it should, but too much alike from period to period, and from 5 kHz on the contrast inside a period is 1 dB too small.

## The line at 6000 Hz

- It comes from the free part (M3): there it says something constant beside the sound, in trial h with the same phase in every voice. The constant share is largest at 6000 and 5906 Hz, .20 and .17 of M3's size at +6/+10. 6000 Hz is the seam between the second and third of the four bands of 64 bins in which the network draws; each band knows only four bins of its neighbour. A constant value in an even bin is a standing tone, because the frame rate is 93.75 Hz. That the seam is the cause is a guess: the seams at 3000 and 9000 Hz show no such line.
- **Moving the frame grid against the sound does not help:** the tone hangs on the grid, not on the sound, and training pieces begin at any sample already.
- **Taking M3's mean over 33 voiced frames away (no weights) removes it:** 23 voices, 1.18 to .00 dB at +6/+10, .78 to -.22 at 0/0 (recordings -.05). The same for e1: .93 to -.17. Price: .1 (under 3 kHz) to .4 dB (over 8) less level. Best as a layer in the training, so that the network makes up for that; its effect on D, U and pitch has not been counted.

## +6/+10 and -3/-16, a band at a time from the grain engine (training people)

| | +6/+10, 12 men | -3/-16, 12 women |
|---|---|---|
| network / grain engine, D | 1.05 / 1.18 | .67 / .53 |
| one band under 3 kHz from the grain engine | +.10 to +.31 | +.06 to +.15 |
| 3-5 / 5-8 / 8-11 | +.03 / .00 / .00 | .00 / -.02 / .00 |

No band is worth taking from it. Over 3 kHz it hardly matters to D, N or UTMOS who makes the sound. Men moved up are too even as well: 12 to 20 % less phase jump than women's recordings (another, slightly higher pitch: a hint only).

## A person's own phase as an input (planned, then counted)

Pulses that carry the recording's own phase, smoothed over 120 Hz and one frame, moved with the formants. Plain vocoder, the network before it has learned anything, training people:

| | without: D, U | with | D | U |
|---|---|---|---|---|
| 0/0 (looked at before the plan) | 1.93, 3.16 | 1.42, 3.42 | -.51 | +.25 |
| +6/+10, men | 2.27, 3.22 | 2.02, 3.32 | -.25 +- .04 | +.10 +- .02 |
| -3/-16, women | 2.20, 3.01 | 1.68, 3.23 | -.52 +- .05 | +.22 +- .06 |

The plan's condition for a trial is met. **What speaks against it:** trial h, which has never seen such pulses, gets worse with them (.22 to .36), so it has to be learned; and that phase alone, with nothing unrepeated left, is far too smooth (network's sizes with it under 3 kHz: .77).

## Which judge hears it (planned, stopped, missed)

One drawing instead of two, three judges instead of seven: it took ten times the card time expected beside the running training. Right answers on 20 unseen people: sizes under 3 kHz 59.5 +- 1.4 %, real and imaginary part under 3 kHz **57.9 +- 1.7 %**, sizes from 3 to 11 kHz 66.2 +- 2.5 %. **A fresh judge that sees phases does not hear them after 1,500 steps**, so nothing speaks for one; and judges of this kind hear most where D hears nothing.

The loss that is there already does hear phases (distance of what HuBERT hears: network .182, with the recording's phases .095, with its sizes .154). In the long run it has stood at .224 to .229 from step 4,100 to 32,800: it reads as if the network had nothing more to learn from it with what it is given (a guess; the weights of the losses were changed once in between).

## What follows for the training, most promising first

1. **Give the network the recording's own phase** on the pulses. Six maps stay six, the weights and the file stay as large. Let it rise from 0 over the first 2,000 steps.
2. **With it, a loss that hears phases drift**, only for pieces that have an original, under 3 to 4 kHz: how well the phase difference to the recording holds still over the piece (windows of 11 ms; a constant curve is free). Now .86, .80, .50 (0-.5, .5-1.5, 1.5-3 kHz; 1 = holds). Without 1 it asks for something the network cannot know.
3. **M3 without its standing part**, as a layer.
4. **Phase jumps from pulse to pulse** as a number to be met, as for the breath. Worth .08 at most.
5. **Hiss that is really drawn:** compare two drawings of the same piece and reward their difference.

Not worth an hour now: another weight of the HuBERT distance, a judge for a kind of moment or for the top, sizes and loudness in any form.

## Limits of all this

- One network, one detector. The cuts were made with h; of e1, which has won since, only the evenness and the line were counted. D and N are relatives of each other and of the ears that taught h.
- D hears harmless phase changes too (.02 to .11 for a quarter turn). A part of the .28 may be nothing a person hears.
- Sizes and phases cannot be parted cleanly: overlapping windows carry each other's information. Two window lengths say the same.
- Putting back pieces is not additive: every seam costs. The shares are orders of size.
- How things lie at a move was only seen from the side; there is no truth there.
