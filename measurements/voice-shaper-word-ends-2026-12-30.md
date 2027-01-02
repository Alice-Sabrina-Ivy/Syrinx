# Voice Shaper: what stands behind a word has the old pitch (counted 2026-12-30 / 31)

**Result: not in the app.** A repair was built and counted against a known truth. It takes away about two thirds of the fault, and no new fault was found in what it puts there. But on people it was not chosen on it misses three limits of its [plan](voice-shaper-word-ends-plan-2026-12-30.md), two of them narrowly, and by the plan it then stays out. The engine is as it was before. To take it in all the same would be a decision of the user, with the three missed limits beside it.

The fault: in a room the echo of a word still sounds behind it. The engine moves the pitch only between the pulse marks of a voice, so behind the words of a changed voice the room still hums at the pitch of the recorded one, for some 200 ms and nearly all under 600 Hz.

**All numbers here are of the second count, 2026-12-31.** In the first one the network's part of every sound was not quite the app's ("What the reviews found", 1). Nothing of the result changed by it.

## The second group

24 people of VCTK (12 men moved up, 12 women moved down, far and half the way) in four rooms; 6 singers, 6 people told to speak low, 6 people at 44.1 kHz, 24 people's own microphones. The truth is the clean voice moved by the app with the same room laid over it afterwards. Men up / women down.

| | what | limit | counted | |
|---|---|---|---|---|
| 1 | ends with the old pitch (today 38.5 / 28.7 %, truth 2.5 / 3.6 %) | 10 % | **12.0 / 10.9 %** (53 of 442, 45 of 414) | **missed, both** |
| | louder than 15 dB under the voice (today 2.3 / 1.9 %) | 1.5 % | 0 / .5 % | kept |
| 1b | time at the old pitch over the truth's | a third of today's | 28 / 29 % | kept |
| 2 | the new pitch where the truth has none, more than today: rooms; fan, hum, second voice | 3 points | 1.6 / .4; .5 / 1.2 | kept |
| 3 | level behind an end as today: over 3 kHz within .5 dB; 100 to 1800 Hz within 1.5 | 95 % of ends | 100 / 99.9; 98.6 / 99.0 % | kept |
| 4 | what differs in the voice itself | -60 dB | -86 dB at the most | kept |
| 5 | clean recordings: time moved | 1.5 % of the voice | .9 / 1.0 % | kept |
| 5b | fan, hum, second voice: from the truth against today, middle person | 0 dB | -.25 / -.01 dB | kept |
| 6 | a sentence that loses .8 or more on UTMOS | none | none of 480; worst -.17 | kept |
| 7 | rooms: people for whom it is nearer to the truth | two thirds | 12 of 12 / **7 of 12** | **missed, women** |
| 8 | time of an order | +3 % | not settled: the steps that changed take 58 to 91 ms more, 1.7 to 3.1 % of an order of about 3 s; whole orders vary by more than that | open |
| 9 | 2 semitones and 4 %: from the truth against today, middle person | +.1 dB | -.25 / **+.1025 dB** | **missed, women** |
| | low voices; singers; 44.1 kHz | +.1 dB | -.42 / +.03; -.52 / .00; -.72 / -.18 dB | kept |

Limit 9 was written for one press (1 semitone). There the repair does nothing, by its own rule, so nothing can be missed; the 2 semitones stand in its place, as the plan says.

**How near a miss it is.** With the 12 people drawn anew by chance the ends with the old pitch lie between 10.2 and 13.8 % for men and between 7.8 and 13.9 % for women (5th to 95th of 100): the men's miss is one, the women's may be chance. Most of what is left is soft: the middle one of these ends lies 32 / 33 dB under the voice (today 26 / 30), and of those louder than 25 dB under it 4 of 442 and 2 of 414 are left (today 75 and 27).

**With a fan, a hum or a second voice** the old pitch stays more often behind men's words: 42 of 104 ends today, 27 with the repair, 6 in the truth (fan 13, 8, 0 of 42; hum 18, 10, 0 of 30; second voice 11, 9, 6 of 32). Women: 15, 7 and 4 of 102.

**One of the four rooms was no new one.** "Hand" is the same office, meeting room and kitchen as "near" of the first group, with the phone held as for a call instead of hands-free, and it is where the repair does best (5.9 / 8.3 %). "Medium" and "mediumfar" are one pair of rooms at two distances. Without it: 14.2 / 12.1 % (46 of 324, 34 of 282; truth 3.4 / 5.0). So on rooms that are really new limit 1 is missed by more. The small room is the worst: half of today's excess is left there (51 / 47 %), a fifth to a quarter elsewhere (28 % at the most).

## How often the fault is there without a made-up room

In 60 people's own microphones (Common Voice; 24 of the second group and 36 a review took), today / with the repair:

| | men up | women down |
|---|---|---|
| the 24 | 2 / 1 of 80 ends | 7 / 3 of 64 |
| the 36 | 16 / 8 of 96 | 16 / 7 of 88 |
| **all 60** | **10 / 5 %** of 176 | **15 / 7 %** of 152 |

So it is behind **about one end in eight** (41 of 328), in 19 of the 60 people. The first version of this note had only the 24 and called it rare; that was wrong. Some of these ends are a low hum of the recording and not an echo. In the rooms above, where the microphone is far away or the room rings, it is every third end.

## What the measures cannot see

`old()` and `places()` look for the old period within 6 % of the word's last one, and the repair acts only there. An echo that still holds the melody from earlier in the word is neither moved nor counted. `wide.py` holds Praat's pitch of the changed sound against the recording's at the same moment, whatever it is. Ends with the recorded pitch for 25 ms or longer, far and half, men up / women down:

| | pitch of the echo within 6 % of the word's last | within 25 % |
|---|---|---|
| second group, today | 33 / 17 % | 39 / 23 % |
| with the repair | 7 / .3 % | **14 / 6 %** |
| the truth | .6 / .9 % | .8 / 1.8 % |
| third group (below), today | 23 / 31 % | 29 / 43 % |
| with the repair | 3 / 3 % | **8 / 12 %** |
| the truth, and another place in the same room | 0 / 0 % | 0 / 0 % |

The share that is taken away is about the same by both measures. But of what is left, half (men, second group) to nearly all (women) lies where the measures of the plan are blind. With a fan, a hum or a second voice in the second group: 41 / 17 % of the ends today, 22 / 13 % with the repair, 0 / 5 % in the truth.

## A third group, not planned

A review counted the same version on 20 other people in three other rooms (REVERB large, AIR stairway, REVERB simulated room 2). Counted again here with `sets.py third`: **every limit that was missed above is kept.** Old pitch 4.4 / 3.7 % (8 of 182, 5 of 134; today 20.9 / 32.8, truth 3.3 / 2.2), 23 / 24 % of today's time, nearer to the truth for 10 of 10 and 8 of 10 people, at 2 semitones -.07 / +.01 dB. Both groups together: 9.8 / 9.1 %.

That does not stand in for the second group: it was taken after the result was known, and it has fewer than the plan's 150 ends for women. It says that the repair helps in other rooms too, and how much a count like this depends on the rooms.

## What was tried

First group, for choosing: 23 people of EARS, four rooms, fan, hum, second voice. Today 37.2 / 34.5 % of the ends have the old pitch.

| round | what | what came of it |
|---|---|---|
| 1 | the echo under 900 or 1800 Hz set down again in grains at the new period, until the sound rises by 6 dB or is as soft as the still moments (C18, C9, C18a, C9a) | 9 to 10 / 16 to 20 %. Where it moved the echo the old pitch was gone; most of the rest lay behind the place where it stopped |
| 2 | no such stops, only the likeness of the recording after one old period (D35, D50, F35, F50); 251 of 437 sounds counted, in the first count only | 6 to 7 / 1 to 2 %, but it gave a hum and a second person a new pitch (hum 10 %, second voice 11 / 7 % of the ends) and was too soft |
| 3 | 6 dB over the still moments, the period has to be found near the old one, powers instead of shares, nothing moved right before the next voice (G5, G6) | 8.9 / 7.0 % (G5); the *voice* differed by up to -53 dB (limit -60), because the join measures its level from what is around it |
| 4 | G5's echo laid over the sound after the join (H5) | the same numbers, nothing differs in the voice |
| built in | the same, with a tenth of the work ("app") | 9.1 / 7.0 %, limits 1 to 7 kept on this group |

Counted again with the right sound (rounds 1, 3, 4 and the built-in version, all 437 sounds) every candidate has the same share of ends with the old pitch as before, to the tenth, and misses and keeps the same limits. So the choice is the same, and so is the step from which it acts (at 2 semitones it is nearer to the truth than today by .12 / .10 dB).

The whole gain of the choice did not carry over: 9.1 / 7.0 % became 12.0 / 10.9 %, and 9 of 9 women nearer to the truth became 7 of 12. That is what a second group is for.

## What is left, and where

Moments with the old pitch that the truth does not have, second group, far, by what the repair decided there (men 751, women 536; first count):

| | men | women |
|---|---|---|
| the recording is not alike enough after one old period | 208 | 169 |
| it is alike, but at another period (over 6 % away) | 146 | 158 |
| more than 37 dB under the loud voice | 209 | 46 |
| it was being moved, and some of the old one is left | 179 | 132 |
| behind the place where it ends | 9 | 31 |

No single rule holds the rest, so there is no small correction that would obviously do it. For women moved down the distance to the truth hardly changes at all (-.03 dB, men -.42): there the made-up echo is about as far from the true one as the old one was. A review found why in its pictures and counts: often the echo loses its pitch instead of getting the new one (the new one stands behind 13 % of the women's ends, 22 % in the truth; men 23 and 29 %). It found no buzz, no chirp, no doubled voice and no new steps of level.

## Where this departed from its own plan

- After round 1 the plan's rule was to build the reserve (an echo made anew). Changed stop rules were tried instead, for the reason given there; the reserve was never built.
- The plan called round 3 the last. Round 4 broke that. It changed only how the echo is joined in.
- H5 had been chosen when its time was measured (330 ms, over a tenth of an order). The version that was built in decides at a few places otherwise, so it was counted anew on the first group. A count of H5 on the second group had begun; it was stopped and its numbers were deleted unread.
- Limit 5 on the first group: the script first counted every sample touched, 1.3 / 1.6 %, over the limit for women. Counted by shares, as for every other candidate, it is .8 / 1.0 %.
- The 44.1 kHz count stopped at first, because voice and room noise were one sample apart in length; that was put right and it was run again.
- The second group was counted three times: once by the plan, by a review, and here, each time the same version and nothing chosen from it.

## What the reviews found (2026-12-31)

1. **The network was never told the step.** `render.mjs` handed it over as a copy that had lost what its file says of itself; the app tells it. So every sound of the first count held a voice that the app does not make; in the two orders that were looked at the difference lay 21 dB under the sound. The script is repaired, compares itself with the app's sound sample for sample, and `tests/voice-preview/word-ends-render-test.js` fails without the repair. Counted again it is the same to a few tenths, because behind the words the sound is the grain engine's and not the network's. Not counted again: round 2, the table of what is left, the time of an order, and the plan's table of the measures.
2. The people's own microphones, the room "hand", the blind spot of the measures, the fan, the hum and the second voice: above, where they belong.
3. **Two of the 24 people were not new to the day**, against what the plan says: p245 and p276 had been in a look of the same day at slow phones. It timed them; nothing of this repair was fitted to them.
4. The plan's first line says that it was committed before any candidate was built. Before any was *scored* is what can be shown: the four candidates' code was committed 68 seconds after it.
5. The version that was counted has gaps in its tests: five things could be changed in it without a test noticing (how much louder the echo may be made at the most, how long before the end it is prepared, whether it lies over the grain engine's last pulse, whether the voice's own last pulses are in it, how fine its level follows). Whoever brings it back writes those tests first.

## If somebody goes on

- **The first two groups are used up, and the third one is known.** Another attempt needs other people and other rooms ([who is used](README.md)).
- It needs a wider measure (`wide.py`) and a repair that follows the echo's own pitch. Round 2 had one that followed it (F35, F50). It was dropped because it "brought nothing over D and touches more", and that was judged by measures that could not have seen the gain; it also gave hums and other people a new pitch.
- The version that was counted, with its tests, is in the history: commits `49c87c5b` (engine) and `eeba9903` (tests). `candidates.mjs` has it as `app`; over these recordings its sound differs from the engine's by less than .0001, over made-up ones by up to .0004.
- Not tried: an echo made anew (reserve E of the plan); taking the echo away before the voice is moved.

## Scripts

`scripts/voice-preview/word-ends/`: `sets.py` (people and rooms), `render.mjs` (the app's sound and what the network made), `try.mjs` with `candidates.mjs`, `count.py` with `measure.py` (every limit, `table`), `wide.py`, `coarse.py` (UTMOS).

The recordings only ever measured; nothing of them is in the repo or the app. EARS: CC BY-NC 4.0. VCTK 0.92 and vocadito: CC BY 4.0. Common Voice 22: CC0. The rooms are those of AIR and of the REVERB challenge in RIRS_NOISES (OpenSLR 28): Apache 2.0.
