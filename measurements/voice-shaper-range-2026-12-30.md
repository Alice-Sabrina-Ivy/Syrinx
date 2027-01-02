# Voice Shaper: how far can the pitch go before a voice stops being one? (2026-12-30)

Plan, committed before anything was counted: [voice-shaper-range-plan-2026-12-30.md](voice-shaper-range-plan-2026-12-30.md). Public voices only. **Nobody has listened yet**; a page for that is made ("How far can it go?", three men, six heights each). UTMOS and D have never been compared with an ear at such steps. Semitones are the unit of this note only; the user sees Hz.

**In short**

- **By the letter of the rule no step up "works" for either engine**, not even the first one: e1 has a standing line at 6000 Hz of 1.54 dB at +6 (limit 1.5), the grain engine lines of the old pitch at -24.7 dB (limit -25). Both are there at the steps the app has had all along and do not grow with the step up to +12. What the rule was made for, a voice that gets worse with the step, is answered by its other points:
- **e1 going up, resonance along with it: good to +10** (UTMOS .09 under its own at +6, limit .10). **At +12 it is .21 under: missed.** But nobody falls apart there (worst voice -.66), and its mean (-.32) is that of the grain engine at +8 (-.35). **From +14 on single voices fall apart** (-.84, then -1.01, -1.50).
- **e1 going up, pitch alone: good to +6** (.08 under). +8 .13, +10 .30, +12 .43 under, and at +12 the first voice falls apart (-.87, the one that ends at 285 Hz). Resonance that goes along is worth .2 at +10 and +12.
- **e1 going down: good to -8**, with and without the resonance (pitch alone with the plan's doubt: D .33 further than at the first step); -10 misses by .05 and .01, -12 by .12 and .13. No voice falls apart down to -12 (worst -.44).
- **The grain engine ends earlier**: up with the resonance +8 at the most (UTMOS; it misses the old pitch by .02 dB there), from +10 on voices fall apart; pitch alone misses at +6 already. **Down it is good to -4 only (pitch alone it misses the old pitch there already); from -8 on voices fall apart, at -12 all five that may go there are 1.3 to 2.1 under their recordings**, where e1 is at -.24. The user hears this engine first.
- **The code allows all of it.** App and measuring make the same sound from -12 to +18, 119 dB or more apart.
- **For the slider: 12 each way, and not more.** Over 12 the machine's opinion is clear; at 12 it says "worse than at 10, still a voice". The ear decides.

## The numbers

23 measuring voices, one sentence each. UTMOS: less that of the person's own recording. "Less the first": less the same engine's own at its first step with the resonance along (+6, -4, +4), the rule's first point, limit -.10. D, N, AASIST: 0 = recordings of real people of that pitch, 1 = the grain engine at +6/+10; (n) = for how many voices at least five other real people stand within 2 semitones; with fewer than half of them it is left out. Going down only voices whose lowest pitch stays at 75 Hz or over: 8, 8, 8, 7, 5 of the 9 women.

**Up, men (14), resonance along with the pitch**

| step | moved to, Hz | e1 UTMOS | less the first | worst | D | N | AASIST | (n) | grain engine UTMOS | less the first | worst | D |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| +6/+8 | 114 to 202 | -.11 | | -.33 | .74 | .74 | -.01 | 14 | -.28 | | -.49 | .95 |
| +8/+11 | 128 to 226 | -.15 | -.04 | -.39 | .88 | .93 | .28 | 14 | -.35 | -.07 | -.59 | 1.13 |
| +10/+14 | 144 to 254 | -.19 | -.09 | -.59 | .96 | 1.10 | .70 | 12 | -.50 | **-.22** | **-.85** | 1.30 |
| +12/+18 | 162 to 285 | -.32 | **-.21** | -.66 | 1.13 | 1.04 | 1.21 | 9 | -.63 | **-.34** | **-.94** | 1.47 |
| +14/+21 | 182 to 320 | -.42 | **-.32** | **-.84** | | | | 6 | -.76 | **-.47** | **-.95** | |
| +16/+24 | 204 to 359 | -.61 | **-.50** | **-1.01** | | | | 4 | -.96 | **-.67** | **-1.30** | |
| +18/+26 | 229 to 403 | -.85 | **-.75** | **-1.50** | | | | 2 | -1.16 | **-.88** | **-1.59** | |

**Up, men, pitch alone**

| step | e1 UTMOS | less the first | worst | D | N | AASIST | grain engine UTMOS | less the first | worst | D |
|---|---|---|---|---|---|---|---|---|---|---|
| +6 | -.19 | -.08 | -.39 | .59 | 1.02 | -.18 | -.42 | **-.13** | -.59 | .88 |
| +8 | -.24 | **-.13** | -.45 | .72 | 1.44 | -.03 | -.48 | **-.19** | -.71 | .99 |
| +10 | -.40 | **-.30** | -.69 | .80 | 1.71 | .42 | -.69 | **-.41** | **-1.00** | 1.22 |
| +12 | -.54 | **-.43** | **-.87** | .96 | 2.07 | .99 | -.84 | **-.56** | **-1.13** | 1.25 |
| +14 | -.78 | **-.67** | **-1.12** | | | | -1.02 | **-.74** | **-1.26** | |
| +16 | -1.03 | **-.92** | **-1.51** | | | | -1.31 | **-1.03** | **-1.67** | |
| +18 | -1.34 | **-1.23** | **-2.00** | | | | -1.65 | **-1.36** | **-2.26** | |

**Down, women**

| step | n | moved to, Hz | e1 UTMOS | less the first | worst | D | N | AASIST | grain engine UTMOS | less the first | worst | D |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| -4/-5 | 8 | 119 to 190 | -.07 | | -.29 | .68 | .33 | 1.90 | -.29 | | -.54 | .86 |
| -6/-8 | 8 | 106 to 169 | -.11 | -.04 | -.30 | .75 | .66 | 2.24 | -.42 | **-.12** | -.51 | .99 |
| -8/-10 | 8 | 94 to 151 | -.16 | -.09 | -.33 | .91 | 1.00 | 2.37 | -.69 | **-.39** | **-.87** | 1.41 |
| -10/-13 | 7 | 84 to 134 | -.22 | **-.15** | -.40 | .97 | 1.09 | 2.46 | -1.15 | **-.84** | **-1.47** | 1.86 |
| -12/-15 | 5 | 95 to 120 | -.24 | **-.22** | -.44 | 1.08 | 1.52 | 2.43 | -1.69 | **-1.39** | **-2.05** | 2.29 |
| -4 | 8 | | -.02 | +.05 | -.21 | .70 | .43 | 1.62 | -.20 | +.09 | -.36 | .84 |
| -6 | 8 | | -.03 | +.04 | -.14 | .83 | .85 | 2.02 | -.32 | -.03 | -.47 | 1.02 |
| -8 | 8 | | -.10 | -.03 | -.25 | 1.01 | 1.36 | 1.95 | -.63 | **-.33** | -.79 | 1.44 |
| -10 | 7 | | -.18 | **-.11** | -.32 | 1.25 | 1.65 | 2.28 | -1.06 | **-.76** | **-1.28** | 1.95 |
| -12 | 5 | | -.25 | **-.23** | -.35 | 1.32 | 2.20 | 2.48 | -1.51 | **-1.21** | **-1.64** | 2.37 |

**Up, women (9), whom nobody stops**: e1 at +4/+6 -.05, +8/+11 -.28 (worst -.58), +12/+18 **-.90 (worst -1.36)**; pitch alone -.10, -.39, -.98. They end at 299 to 478 Hz at +12. The grain engine -.31, -.60, -1.28.

"In doubt" by the plan's D (more than .24 further than at the first step): e1 at +12/+18, at -10/-13 and -12/-15 and, pitch alone, from -8 on.

## The rule's other points

| | limit | e1 | grain engine |
|---|---|---|---|
| middle pitch | 10 cents | 1.4 at most | 3.9 at most |
| voiced time lost | 7 % | +12: 4.6 and 6.5 %. **Missed at +16 and +18, pitch alone** (7.1, 8.1) | kept |
| ripple of the old pitch, to +10 and down | .3 dB | .24 at most | **missed**: .32 at +8/+11, .32 and .33 at +6 and +8 pitch alone, .37 for women at +8/+11, .40 to .85 down with pitch alone |
| the same at -12 (below) | .3 dB | kept, .11 for the worst single voice | kept on the mean, .39 for the worst single voice |
| lines of the old pitch | -25 dB up, -22 down | **missed** at +10/+14 (-24.98), +16 pitch alone (-18), women +4 (-23.4, -23.5) and +8 pitch alone (-22.8) | **missed** at +6/+8 (-24.7), +6 (-21.9) and +16 (-22.7) pitch alone |
| a doubled voice at +12 | +1 dB | -.14 to -.45 | -.10 to -.35 |
| clicks at the seams | 1 % | none | none |
| standing line | 1.5 dB | **missed**: 6000 Hz at +6/+8 (1.54) and +10/+14 (1.90), pitch alone 1.57 to 1.61 to +10; near 6300 Hz 1.8 to 2.5 over the grain engine's at +16 and +18; women up 2.6 and 2.8 at +8/+11 and +12/+18 | see below |

- **6000 Hz** is known ([voice-maker-where-2026-12-30.md](voice-maker-where-2026-12-30.md)): the seam between two of the network's bands, 1.2 dB when it was last counted at +6/+10. With this count, 14 men and other steps, it is over the limit at +6 and +10 and under it at +8 (1.34) and +12. It is a fault of the network, not of the step.
- **Lines under 2 kHz from +12 on (598 to 1945 Hz) are no standing lines.** Voices that high have few harmonics, and over 9 or 14 people their places stand still on the average. The grain engine, which cannot make a standing tone, shows the same ones just as high. The plan had not thought of this; the points are counted as missed all the same.
- **The old pitch at -12:** the usual fit has a column there that is nothing but rounding (sine of whole multiples of pi) and gave numbers from 0 to 139 dB. Read anew with the cosine alone (every second harmonic louder than ordered): e1 .11 dB at the most, the grain engine .39. A known old pitch put in at .30 / .87 / 1.76 dB is read as .28 / .81 / 1.62.
- **Likeness to the own recording** (speaker network, own / best other of the 23): +6 .57 / .23, +8 .42 / .20, +10 .33 / .19, +12 .26 / .18, +14 .20 / .17, +16 .17 / .17. The own person comes first in 14, 14, 10, 10, 8, 6 of 14. Down: -4 .74, -8 .40, -12 .25 (7 of 9). The grain engine is the same within .03.

## What a real larynx loses

- **Real men of EARS speaking high on purpose**, the same text, 20 people, two readings each, less their usual voice: up by 5 to 11 semitones UTMOS +.08 to +.24 (9 readings, 162 to 176 Hz in the middle), by 11 to 13 -.62 (6), by more -1.71 (23, in the middle at 408 Hz); two smaller rises -.30 and -1.05. By pitch, women too: 160 to 200 Hz +.13, 200 to 230 -.25, 230 to 260 -.37, 260 to 290 -.85, 290 to 330 -.51, 330 to 380 -1.23, over 380 -2.06. So **UTMOS takes something off real voices too when they are put on, the higher the more**, and part of what a made voice loses up there may not be the engine's. (People who are that high by nature are not punished: 4.22 for VCTK's over 235 Hz, looked at before the plan.) Lowpitch: men lower themselves by 1 to 3 semitones only, -.22 on the mean; no ceiling for -8 to -12.
- **A recording merely played faster by the resonance's share** loses nothing up to +26 % (-.04 at most), slower -.07 at -5 % to -.26 at -15 %, as much as e1 loses at -12/-15 in all (-.24).
- **Step or height?** (Seen afterwards, not planned.) Among voices moved to 230 to 260 Hz e1 loses .10 at +8, .31 at +12, .42 at +14, .56 at +18; among those at +12 .27 at 160 to 200 Hz, .40 at 260 to 290 (one voice) and .96 at 330 to 380 (women). A straight line through all: .038 a semitone of step, .029 a semitone of height at the same step; pitch alone .071 and .029. Both count, the step more: a limit in Hz alone would not do.

## Does the code allow it?

- `whole.py`, the app's JavaScript against the measuring's Python, a man of 101 Hz and the highest woman (239 Hz), +6/+10, +12, +14, +16, +18 with the resonance, +18 without, -12: **-119.3 dB at the worst (limit -100): kept**, pulses and grain sounds number for number. A first run with the app's packed 8-bit file gave -34 to -42 dB: that is the packing (measured before: -39 to -41 on other sounds), the plan's limit means the 32-bit file.
- **Read:** in `grains.js`, `maker.js`, `maker-inputs.js`, `maker-top.js`, `maker-net.js` and the new screen's worker nothing depends on the size of the step in a way that ends at 10 or 12. The one clamp in semitones (`maker-inputs.js`, +-6) is the melody's own movement within three frames. Blending of neighbouring pulses in the grain engine runs from +6 to +9 (the plan said 7.5 to 9.5: an old number) and stays whole above. Less breath for a higher voice goes on in a straight line: at +18 12 dB under 500 Hz. e1 is told the step and has practised up to about 9; above it is told numbers it never saw.
- `ST_MAX` 12, `ST_FLOOR` -12 (`controls.js`, with `clampSt`) stand for the old card's presets and `vp-worker.js` only; the new slider has its own number.
- **Time**, one thread of a half-busy desktop, ms per second of sound: grain engine 32 to 42 at +6, 60 to 71 at +10 to +14, 75 to 88 at +16 and +18, 23 to 31 going down. **Limit 1.5 times the +6: missed** (1.5 to 2.2 at +10 to +14, 1.8 and 2.8 at +18). Most of it is the blending, which begins over +6, not the reach: for a sentence of 5 s .16 to .21 s become .3 to .44. The whole way (network) 271 to 317 at +6, 307 to 373 at +12 to +18: 1.4 times at the worst, kept.

## For the slider

**12 each way.** Up: at 12 the quality is under the plan's limit, but no voice falls apart as long as the resonance goes along, and that is the grain engine's level at +8, which the app has had. 14 is the first step where one does. Down: -12 misses by the same .12, no voice falls apart; the 75 Hz rule ends the men's way down after 0 to 8 semitones anyway.

- **What would make 12 better:** the resonance along with the pitch (.2 UTMOS at +10 and +12); now somebody who moves the pitch alone gets the worse half of these tables.
- **Going down by more than about 6 the quick version should not be played first** (-.69 at -8, -1.15 at -10, -1.69 at -12, where e1 has -.16, -.22, -.24). Waiting for the network costs about a third of a second per second of sound on this desktop. To be decided.
- **A network that practises 9 to 18 semitones** is planned ([voice-maker-far-plan-2026-12-30.md](voice-maker-far-plan-2026-12-30.md)). These tables are its starting line; more than 12 is a question for after it.

## Not done

- No ear yet. The listening page has rising order, which invites a late "stop": its answer is an upper limit. It has no woman and nothing going down.
- Men going down were not counted (the 75 Hz rule leaves them little).
- D for women going up only at +4 (six of nine voices have real people beside them): e1 .50, pitch alone .37.
- Whether e1 does better over +9 when it is told 9 instead of the true step.
- Phones; other sentences than one a voice; poor microphones at large steps.
