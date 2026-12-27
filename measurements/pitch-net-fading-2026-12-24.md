# Second closures that come and go: three more networks, none taken (2026-12-24)

Plan: [amendment 16](pitch-net-prereg-2026-12-21.md) with its part 2; both were committed before a frozen cell was read. Values are women; men. *Page* is candidate 5 of round 2 with its decoder `j24-l6-v2.5-o0.5-p0.5`. Public and synthetic sound only; the closed sets were not opened.

**Nothing is taken. Candidate 5 stays in the page** (2,505,452 bytes, sha256 `7f58a49a3c5d318236360d0aab2539ee3a9d2c613b454343251ecfdd7c8a116b`). By section 6 of the amendment this way (more made twins from the same start) is closed.

## In short

- Doubled voice in **read speech** falls to half a little less often. In **held vowels, which is what one practises with, it falls more often**: women 14.9 → 16.3 % of the time (candidate 8) and 15.4 (candidate 9), in a room 10.8 → 12.7 and 12.1; men the same in clean sound, in a room 10.7 → 11.6.
- **Practice people could not show this.** They have read speech with a laryngograph and made voice, but no real held doubled vowel. On them both candidates looked like a tenth less time at half with nothing broken.
- What does work, for a later round: holding a network to the page's answers where these are right costs far less elsewhere for the same help (last section).

## What was trained

All from candidate 5, 12,000 steps, 29 to 32 minutes each, loss falling to the end, no step skipped.

| | sound (shards: old mix / fading twins / laryngograph / held notes) | share and lean, chosen on practice people | time at half there | frozen cells |
|---|---|---|---|---|
| 7 | 1,280 / 320 / 48 / 320 | none of twelve keeps "harm" (fewest broken: 2) | | not scored, by the plan |
| 8 careful | 1,600 / 160 / 48 / 320 | .3, 0 | x .904 | scored once |
| 9 | mean of the weights of 7 and 8 | .3, 0 | x .906 | scored once |

The openings and reflections in the twins were to stop men's slow voice with an echo or a soft opening from being shown at twice. They did not: on practice people candidate 7 alone 2.7 → 9.5 %, mostly soft openings (3.5 → 13.2) and not echoes (1.9 → 5.7).

## Frozen cells

| limit of amendment 16 | page | 8 | 9 |
|---|---|---|---|
| **help** kept, of 12 | 5 | **2** | **2** |
| real held vowels at half, clean (140; 90 people, 140; 86 s) | 14.9; 10.3 | 16.3; 10.4 | 15.4; 10.4 |
| - in a room | 10.8; 10.7 | 12.7; 11.6 | 12.1; 11.6 |
| - surely less in how many of the four (at least 3) | | 0 | 0 |
| - pieces a minute, the four together (at most x .9) | | x 1.11 | x 1.11 |
| real doubled speech at half, together (17 people, 29 s) | 12.9 | 11.7 | 11.8 |
| made doubled voice at half, 14 values (at most x .85) | | x .98 | x .96 |
| **harm** missed, of 118 | 0 | 2 | 1 |
| - all slow voice at twice, clean | .17; .31 | **.18**; .28 | .17; .28 |
| - webcam | 2.90; 5.17 | 2.76; 4.92 | 2.73; 4.72 |
| - room | 1.34; 2.18 | 1.28; 1.81 | 1.20; 1.69 |
| - ordinary running voice through a webcam at twice, men (at most .1 more) | .66 | **.98** | **1.00** |
| the 92 old limits missed | 0 | 0 | 0 |
| guards of the bench missed, of the 39 the page keeps | 0 | 1 | 1 |
| - animals shown as a voice (earlier detector 17.1; at most 6 more) | 22.8 | 23.2 | 23.2 |
| - the two it misses: men's ordinary speech wrong; women as recorded right | 1.00; 97.32 | 1.04; 97.28 | 1.05; 97.29 |
| selection score against the page (90 % interval) | | +.1 (-.2 to +.3) | .0 (-.2 to +.3) |
| hum alone after 5 s, as in the app (at most 5) | .41 | .54 | .60 |
| reported: limits of the cure missed, of 48 | 17 | 18 | 17 |

- **The rise in held vowels is real for women**: paired 90 % interval +.3 to +2.8 points clean and +.8 to +3.1 in a room (candidate 8), -.1 to +1.2 and +.5 to +2.1 (candidate 9). It comes from few people: with candidate 8, 16 of 140 women have more than 2 points more, 6 have less, 118 are the same.
- What got better is small: women's doubled speech 14.7 → 13.2 (interval -2.9 to -.7, 22 s), the low part of leaps, men's slow voice in a room.
- The rise in men's ordinary voice through a webcam is two of twenty readers (+1.35 and +.78 s of about 31 s each).
- Candidate 8 is packed for the page's kernel and says the same as its export there (check passed). It was not run in 8 bits over the whole bench, since it failed.

*Thirty pictures* (3 s each, natural voices, candidate 8 beside the page). 15 at random: the two lines are the same but for one piece of about .05 s. 15 worst: five held vowels of women fall to half for .2 to .6 s where the page is right; one man's even vowel jumps to twice for .15 s, another's slow voice too; vowels that are at half on the page for over a second stay there.

## Why practice misjudged it

1. **No real held doubled vowel among the practice cells.** Section 5 let natural doubled *speech* stand in for them. The two moved in opposite directions, so this stand-in must not choose again.
2. **Ten of the sixteen people behind the natural practice speech were trained on** (said in section 8). It is not the main cause: the three women kept out gained as much (11.2 → 9.1 % for candidate 8, 33 s). The three men kept out did not (5.2 → 7.2 %, 4 s, one piece more).
3. A suspicion, not shown: 320 shards of held *ordinary* notes from readers' own cycles, new in both candidates, teach that a held natural note with a small difference between neighbouring cycles is one closure a cycle. That is what a lightly doubled vowel looks like. The trials without them (A, B) broke 30 and 40 limits of harm on practice people.

## A fifth trial, practice only, never a candidate

Candidate 7's sound and seed, with one more loss: where the page's network has the right octave, the new one is held to its scores (`train.py --keep=<pt>:3:1`). Alone, without a blend, lean 0:

| on practice people | time at half | limits of harm broken |
|---|---|---|
| 7 | x .751 | 19 |
| 8 | x .775 | 16 |
| mean of 7 and 8 | x .758 | 15 |
| 7 held to the page | x .754 | **4** |

Men's slow voice with a soft opening or an echo is still among the four (2.7 → 6.5 %). It has not been scored on a frozen cell, and point 1 above holds for it too: whether it helps held vowels is unknown.

## What to do before the next training

1. First a practice set of real held vowels, doubled and ordinary, of people who are neither trained on nor in a frozen cell. Without it every choice of sound, share and lean is blind to the case that matters most. None is known on this disk under a licence for training; whether a part of the evaluation-only vowels may *choose* (never train) is a decision to be taken and written down first.
2. Then hold to the page's network from the start, and try the held ordinary notes with and without.
3. If no such set can be had, stop training for this fault: five trials and three candidates on made sound have not moved it.
