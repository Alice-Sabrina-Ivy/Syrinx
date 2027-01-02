# The voice maker, going down: two corrections at use (plan, 2026-12-30)

**State: the plan, committed before a candidate was scored.** Result: `voice-maker-down-2026-12-30.md`. Network: the short trial h (8,000 steps, trained ears) of [voice-maker-moved-2026-12-30.md](voice-maker-moved-2026-12-30.md). What is chosen here is an order at use and, if it holds, the order of the next training; never a new switch for the user.

## What was seen before (looking, nothing chosen)

33 people of the training corpus (16 women, 17 men, one sentence each), the change a move makes against the change that 99 real people show for the same step in pitch and size:
- When the pitch goes down, real voices do not repeat from pulse to pulse as well as higher ones: 1.4 / 1.6 / 1.0 / .7 / .5 dB more breath for 3 semitones in the bands to .5, 1, 2, 3, 4.5 kHz. The order has this rule for going up only; going down the breath stays "as it is". The network's voices moved down are 1 to 1.6 dB too clean there (about one spread of real people), and in 2.5 to 6 kHz their loudness within a period falls 3 dB deeper than a real voice of that pitch would (1.8 dB when only rebuilt): towards a buzz.
- Two looks at the recording instead of one gained .013 +- .007 (-3/-5) and .019 +- .006 (-3/-16) UTMOS in an older network ([voice-maker-at-use-2026-12-30.md](voice-maker-at-use-2026-12-30.md)); the correction was dropped because it brought nothing going up.

## Candidates

| | |
|---|---|
| 0 | the app's sound as it is |
| B | the rule for the breath also going down: the training's numbers (5.3 / 6.5 / 4.4 / 3.0 / 2.1 / 1.5 / .5 / .3 dB an octave in the 8 bands), more breath instead of less |
| L | two looks a quarter of a pulse before and after, only when the pitch goes down or stays |
| BL | both |

## On whom, what

- **Development:** the 33 people above, steps -3/0, -3/-5, -2/-12, -3/-16, -6/-10.
- **Confirming**, once, only for the candidate that is chosen: 12 other women, and another sentence of each of the 17 men, the same steps.
- They are people of the training: this can compare orders for one network, it says nothing about how good the network is for strangers. The 23 measuring voices are not used.
- Scores: U (UTMOS less the own recording), D, N, AASIST, each a mean over the five steps for a person, then over people; +- is one standard error of the voice by voice difference from 0. And the gap to real people's breath, .5 to 4.5 kHz (mean size over the four bands, over the sexes).

## How the choice is made

A candidate is **taken** if, on the development voices,
1. U or D is better by more than 3 standard errors;
2. none of U, D, N, AASIST is worse by more than 2 standard errors, over everybody and for women and men alone;
3. with B in it: the gap in the breath is at least a third smaller;
and on the confirming voices
4. the score that spoke for it is better by more than 1 standard error, and none is worse by more than 2.

Several: the one with the best U, and if two lie closer than 1 standard error, the simpler one (B, then L, then BL). None: that is said, and the order stays.
A candidate that fails 1 but keeps 2, 3 and 4 (no score worse) is reported as "nearer to real people in the breath, no gain in the scores": an open question for ears, not taken.

## Added later

**4:50 AM, after the choice (L held on the development and on the confirming voices, with network h): does it hold with another network?** Since 4:43 AM the long run goes on with the weights of trial e1. So L once more with e1, on the 33 development people, at -3/0, -3/-5, -3/-16 and, not measured so far, at the steps that leave the pitch alone, 0/-10 and 0/-16. L **stays taken** if over the three steps down U is better and none of U, D, N, AASIST is worse by more than 2 standard errors. For 0/-10 and 0/-16 it is taken only if there, over both, the same holds; else L is for falling pitch only.

**4:51 AM, a cause was found by looking, and one more candidate comes out of it: S (sharper).**
- **Corrected from above:** "1.8 dB deeper within a period when only rebuilt" was mostly the measure, which trusts the exact places of the pulse marks. Measured without that (how strongly the envelope of 2.5 to 6 kHz beats at the voice's own pitch, windows of four periods, recordings 1.17 at 100 Hz, -.24 an octave, spread of people .22), a rebuilt voice beats as a recording does (+.03 / +.05 women / men). A voice moved down beats too strongly, by +.17 / +.18 at -3/0 and +.17 / +.19 at -6/-10, not at -3/-16.
- **What it goes with:** over ten steps it follows one number, by how much the order's outline is blurrier than that of a real voice of the new pitch (correlation .98). The outline is read with a blur as wide as the recording's own pitch. If the pitch falls more than the formants, that blur is too wide for the new voice: its formants are broad and die away too fast between two pulses. The rule that mends this exists for the other direction only.
- **S:** where the pitch falls more than the formants, the blur is taken out again as far as the reading allows (full up to a quefrency of .6 of the old period, nothing over .9, at most three times). Always together with L, against L alone, network e1, the 33 development people, -3/0, -3/-5, -6/-10 (-3/-16 is not touched by it).
- **Taken** if (1) the surplus beat, mean over the three steps and all people, is at least a third smaller; (2) none of U, D, N, AASIST is worse by more than 2 standard errors, over everybody and for women and men alone; (3) the ripple of the old pitch stays under .3 dB and the outline within 2 dB at every step; (4) on the confirming voices, used here for the second time, the same three hold.
- U, D and N do not hear the beat (over the voices no relation beyond chance), so a gain in them is not asked for; whether an ear hears it, only a listener can say.
