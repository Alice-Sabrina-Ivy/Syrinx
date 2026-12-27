# Stray pieces of the pitch line: a leap that lasts for a moment (plan, 2026-12-24)

**Replaced on the same evening, before anything was scored on the sounds that decide,** by [calm-line-choice-prereg-2026-12-24.md](calm-line-choice-prereg-2026-12-24.md): a rule of the same kind that is gentler with falls. The settings careful, middle and strong are no longer in the code; `need` and `creak` below asked the same of falls and rises, with plain certainty. *(2026-12-25: neither rule was kept in the app; `calmLine.js` and `calm-line.mjs`, named below, are not in the repository.)*

Written after settings had been tried on practice sound, before any of them has been read on the sounds that decide. Whoever made this rule has not seen those sounds and does not score them. Women and men are always read apart.

## 1. What is wrong

The network's line now and then leaps far away for a moment and comes back, or ends in such a piece. Half of these strays are no longer than 90 ms; women's lie below the voice (93 %), men's below and above it alike. On the exam scenes the page draws 28.0 false jumps a minute for women and 9.3 for men (a false jump: 8 semitones or more between two drawn points no more than .3 s apart where the voice moved less than 4; `scripts/live-check/score.mjs`). In ordinary reading alone it is 7.6 and 9.2.

A quarter of all these jumps (218 of 901 for women, 280 of 1,005 for men in practice) are no strays: the line is right on both sides of them, and the truth has a hole there. A rule on the line cannot take those away without taking away voice.

## 2. The rule (`src/audio/calmLine.js`, off)

Behind the voice filter, before the graph and the number. A value 8 semitones or more from the last one drawn, no more than .3 s after it, is kept back, with what follows it there. It is said, every value at its own moment, as soon as

- the network's certainty (is there a voice, times: how much of what it hears is at this pitch) adds up to `need` s, or
- for `creak` s in all it has given a voice .98 or more, whatever the pitch, or
- .2 s have gone by.

If before that the line comes back, leaps on, or has no pitch for 50 ms, the piece is said without a pitch. The rest of the line is never late. What has been drawn never changes.

| | `need` | `creak` |
|---|---|---|
| careful | .04 s | .0625 s |
| middle | .05 s | .075 s |
| strong | .07 s | .0875 s |

What does not change: the graph's place for every value, the readings beside the line, the "Likely heard as" panel, the resonance. What was left out is a frame without a pitch for the number, the steadiness, the recording, History and the saved figures.

## 3. Practice (chosen on it, so it flatters)

The exam scenes and the natural sounds of the development list: 95 women, 65 min; 149 men, 92 min. `scripts/pitch-net/calm-line.mjs`. Right: within 10 % of the truth, in slow creak 20 %. Creak: right moments of real people's slow creak alone (14 women, 763 moments; 20 men, 928).

| | false jumps a minute, women | men | right, women | men | real slow creak, women | men | a true leap comes later by |
|---|---|---|---|---|---|---|---|
| page | 13.8 | 10.9 | | | | | |
| careful | 8.5 (-38 %; 90 %: 35-42) | 6.6 (-40 %; 35-43) | -.04 | -.08 | -2.1 | -4.1 | 50 ms |
| middle | 7.1 (-49 %; 45-52) | 5.8 (-47 %; 42-51) | -.10 | -.13 | -4.3 | -4.3 | 50, one in ten 75 |
| strong | 5.6 (-60 %; 56-62) | 4.7 (-57 %; 54-60) | -.20 | -.26 | -9.0 | -7.7 | 75, one in ten 75-100 |
| every leap held back .1 s | 6.7 | 5.1 | -.24 | -.26 | -7.6 | -5.4 | 75, one in ten 100 |

- The intervals are over people. Without the person who gives most of it: careful -38 / -39 %, middle -48 / -46 %, strong -59 / -57 %. Nobody has more jumps than before with any of the three; 65 / 70 / 72 of 95 women and 78 / 85 / 93 of 149 men have fewer.
- The creak that goes is short ends of phrases (60-90 ms), and much of it one person's: without the one who loses most, middle -3.2 / -2.8, strong -6.0 / -5.7.
- **True quick changes,** made from 40 other people's own cycles. Running voice that changes between deep and light (514 / 516 changes): with careful none, with middle one, with strong one is gone altogether; the new voice is first right 17-45 ms later for women, 11 for men (median). With pauses between the voices: none of 3,041 gone, 25-55 ms later. Yodels, .12-.6 s a note: 2.1 / 3.3 / 5.8 % of the notes are gone, three of four of them under .2 s. Sung steps up to an octave: nothing changes. Held notes: nothing changes.
- **The number** (1.5 s level): as far from the true level as before (women .55 semitones, men .52-.53, with or without), on the same side of the target as the truth in 95.3-95.4 and 96.2 % of the messages (before 95.5 and 96.2). Steadiness the same to .002 semitones. The lower end of a session's saved pitch range comes 1.6-3.2 Hz up for women, 1.1-1.9 for men, towards the truth's; time on target within .1 point.

- **The exam scenes alone** (25 women, 25 men, 6 and 5 min): 28.0 / 9.3 a minute become 17.8 / 6.7 (careful), 15.5 / 5.8 (middle), 13.8 / 5.6 (strong). Men gain less there: careful -27 % (90 %: 17-38), middle -37 % (28-50), strong -39 % (29-54); of ten jumps of the man with most, seven stay.

**Signs that were tried.** Area under the curve for "is this leap true?", first four values, women / men (1,264 / 1,738 leaps): the network's certainty .90 / .88; the earlier detector agrees .80 / .80; even pulses .79 / .73; upward .76 / .64; level against the line .74 / .71; sure of a voice .72 / .71; the voice detector's score .71 / .73; the old pitch is no longer the network's second choice .65 / .69; the piece goes on from the line, the line was falling, near an octave: .41-.55, nothing. Among leaps of like certainty "sure of a voice" helps most where certainty is low, and that is slow creak. The earlier detector and the level, put into the rule, only moved it along the same curve.

## 4. Limits, on the deciding sounds

For women and for men, each:

1. At least 30 % fewer false jumps a minute; without the person who gives most of it at least 25 %.
2. At most .3 points of the right moments lost.
3. Real slow creak: at most 5 points of its right moments lost.
4. True changes between a deep and a light voice that last .2 s or more: at most 1 % gone altogether; the new voice first right at most 50 ms later at the median and 100 ms at the 90 % point.
5. Held and sung notes: at most .1 point of the right moments lost.
6. The number's distance from the true level at most .02 semitones more; its side of the target right at most .3 points less often.

**Choice, literally:** the strongest of the three that holds all six; none: the rule stays off and the page as it is.

Limits 2-6 were set knowing the practice figures: middle holds them there, strong does not (3; and 4 by 5 ms, with pauses between the voices). A limit for which the deciding sounds have fewer than 100 moments or 20 changes is reported, not judged.

## 5. Not known

- Nothing was heard by a person, and the user's own recordings were not opened.
- Creak under 50 Hz lies off the chart and was not judged.
- The truth of the practice sounds comes from other pitch readers and from laryngographs; where it is undecided a stray cannot be told from a voice, and those moments are not counted.

## 6. Added on the same evening, after sections 1-5 were committed

By the maker of the rule, still without having read a deciding sound. Candidates, limits and choice stay as they are.

**A price that section 3 does not show: true drops into creak.** Its "right moments" are those from 55 Hz up, so a fall into slower creak was not counted either way. Counted now, in practice, on real people's creak and the exam scenes: the line falls by 8 semitones or more and the voice is there (two values or more within 3 semitones of the truth); 197 such drops of 33 women, 145 of 35 men; 178 and 111 of them reach the chart.

| still on the line | women | men | real people's creak alone, women (100) | men (68) | creak of 28-55 Hz right, women | men |
|---|---|---|---|---|---|---|
| page | 100 % | 100 % | 100 % | 100 % | 65.2 % | 61.5 % |
| careful | 91 | 83 | 89 | 78 | 62.8 | 57.9 |
| middle | 85 | 79 | 80 | 74 | 62.3 | 56.5 |
| strong | 75 | 73 | 69 | 66 | 60.4 | 54.9 |
| every leap held back .1 s | 79 | 77 | 74 | 72 | 62.6 | 57.5 |

What goes is short: half of the lost ones last 60-75 ms, no longer than most strays. No single person makes it (the most with middle: 7 of 29 and 6 of 13). Twelve other settings of `need`, `creak` and `voice` lie near the same curve: whoever wants to keep 90 % of the men's true drops gets 7.6 false jumps a minute or more for them, instead of middle's 5.8. **No limit above covers this. It has to be read on the deciding sounds (`calm-line.mjs --figures`, "true drops") and told beside the choice.**

**The built page,** Chrome, exam scenes, today's page and middle one after the other: eight scenes, two of the women's twice: false jumps 97 and 65 (women 63 and 43, men 34 and 22), sudden drops and back 13 and 6, no error. The right moments of one scene differ by up to 2 points between two runs of the same page, so the price cannot be read there. In Node, with the real worker, hook and network on 20 s of eight scenes, the two lines are the same but for the pieces left out; in the ordinary reading (a scene of women, a scene of men) nothing is.
