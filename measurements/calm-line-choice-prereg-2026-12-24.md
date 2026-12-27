# A calmer pitch line: four candidates and what decides between them (plan, 2026-12-24)

Written and committed before any of the four was drawn or scored on the sounds that decide. It replaces the plan of the same evening ([calm-line-prereg-2026-12-24.md](calm-line-prereg-2026-12-24.md): careful, middle, strong), whose candidates were never scored there. Women and men are always read apart.

*(2026-12-25: result in [calm-line-choice-2026-12-24.md](calm-line-choice-2026-12-24.md): none passed. The rule's code, `calmLine.js`, was not kept in the app.)*

## 1. The question

The page's line leaps away for a moment and comes back, or ends in a short piece far from the voice. Can it draw fewer false leaps without losing what a voice really does? Three looks came before this plan:

- **Most leaps the exam counts as false are real.** Compared with the closures of the vocal folds (laryngograph, [scripts/line-truth/](../scripts/line-truth/README.md)), about a third of them are clearly false, half show creak and uneven low voice, the rest cannot be decided. So the exam's own rule does not decide here.
- **A rule on the finished line** (careful, middle, strong) took away 40-60 % of them, and with them one in five short true falls into creak.
- **Dearer leaps in the decoder** (a study of its own, not kept here) help women mostly by one step of look-ahead at a leap.

## 2. The candidates (`SETTINGS` in `src/audio/calmLine.js`, all off)

One rule, four settings, the strongest first. Behind the voice filter: a value 8 semitones or more from the last one drawn, no more than .3 s after it, is kept back with what follows it there, until it is known what it is. It is said, each value at its own moment, once there is enough evidence for it, or after .2 s. If before that the line comes back, leaps on, or has no pitch for 45 ms, the piece is left out: it counts as "no pitch" for the graph, the number, steadiness, colour, recordings and History alike. What has been drawn never changes, and the rest of the line is never late.

Evidence, either of two: *certainty* (2 conf - 1, for rises and falls to the fourth power, times 12.5 ms a value, added up) or *voice* (seconds in which the network gives a voice .98 or more, whatever the pitch).

| | a rise | a fall | a fall that lies under 80 Hz (more than half of its values; plain certainty) |
|---|---|---|---|
| A | .05 or .1 s | .05 or .05 s | .012 or .0375 s |
| B | .03 or .0875 s | .05 or .05 s | .012 or .0375 s |
| C | .02 or .0875 s | .05 or .05 s | .012 or .0375 s |
| D | .02 or .0875 s | .05 or .0375 s | .006 or .0375 s |

**Why falls and rises differ.** The earlier rule asked the same of both. What it lost were ends of phrases: 230 Hz, then 80-110 Hz for 50-100 ms, then nothing; the folds do that, and the network is sure of a voice there but not of the pitch. Among falls to 75-130 Hz "sure of a voice" tells true from false (area under the curve .83-.84 for women, certainty .68-.73), among rises certainty does (.85-.91, voice .64-.81).

**The decoder's look-ahead is left out.** Behind it the line rule gained nothing for women (-56 % false jumps instead of -55 with an earlier strong setting) and 7 points for men (-44 instead of -37), who need no gain here; it would bring a new kernel and a change's first value 10-20 ms later.

## 3. Practice (chosen on it, so it flatters)

Three practice sets: laryngograph recordings (AVID development speakers, nine ds005403 people), a twin of the deciding set made by the same script from people it does not contain, and the exam's scenes. 76 women, 36.8 min of voice with a known pitch; 81 men, 38.7 min. The development recordings (51 women, 32.7 min; 65 men, 39.6 min) were read once afterwards, with the four settings as they stand.

| women / men | false jumps a minute | sudden drops a minute | right % | short pieces the voice did, still drawn, % | ...that the folds confirm, % | true jumps a minute | a true change is there after s, middle, nine of ten | development recordings: false jumps a minute | ...short pieces still drawn, % |
|---|---|---|---|---|---|---|---|---|---|
| page | 7.5 / 5.3 | 2.0 / 0.8 | 94.97 / 95.43 | 100 / 100 | 100 / 100 | 12.7 / 13.2 | 0.08, 0.11 / 0.08, 0.12 | 10.9 / 7.3 | 100 / 100 |
| A | 3.9 (-47 %) / 3.4 (-36 %) | 0.8 / 0.5 | 94.80 / 95.18 | 88 / 88 | 88 / 87 | 10.5 / 10.5 | 0.09, 0.16 / 0.09, 0.17 | 6.5 (-40 %) / 3.9 (-47 %) | 93 / 92 |
| B | 4.2 (-44 %) / 3.6 (-31 %) | 0.8 / 0.5 | 94.87 / 95.30 | 91 / 92 | 89 / 92 | 11.0 / 11.2 | 0.09, 0.16 / 0.09, 0.16 | 7.1 (-35 %) / 4.4 (-39 %) | 96 / 94 |
| C | 4.3 (-43 %) / 3.8 (-28 %) | 0.9 / 0.6 | 94.90 / 95.34 | 92 / 93 | 91 / 92 | 11.3 / 11.4 | 0.09, 0.16 / 0.09, 0.16 | 7.2 (-34 %) / 4.7 (-35 %) | 97 / 94 |
| D | 4.7 (-38 %) / 4.0 (-25 %) | 1.0 / 0.6 | 94.92 / 95.35 | 95 / 96 | 95 / 98 | 11.7 / 11.9 | 0.09, 0.16 / 0.09, 0.15 | 7.8 (-29 %) / 5.1 (-31 %) | 98 / 94 |

- Without the person who gives most of it the fall is 44 / 41 / 40 / 34 % (women) and 34 / 29 / 27 / 23 % (men). Nobody gets more false jumps with A, B or C, one man with D.
- Two people in three have no false jump less: the gain sits in 21-26 of 76 women and 20-23 of 81 men, most of it where a second talker is heard.
- "Short pieces the voice did": pieces of the page's line, 40 ms to .3 s, beside a leap, that the folds (or the truth) confirm. With the earlier settings careful and middle 78 and 67 % of the women's and 74 and 69 % of the men's stayed among those the folds confirm. The meter's own count (steps of 8 semitones in the truth itself) does not see most of them, because a phrase glides down into creak. Both are limits below.

## 4. Limits, on the deciding set

The set: `scripts/line-truth/deciding-set.json` (113 recordings, 56 women, 57 men, frozen before any line was scored on it). The meter: `scripts/line-truth/meter.mjs`. The limits as code: `scripts/line-truth/limits.mjs`, committed with this plan. Against the page as it is (this branch with the rule off), the same sounds cut into the same 25 ms, women and men each:

1. **False jumps a minute**: women down by a third or more, men not up. The same without the person who gives most of the difference.
2. **Sudden drops and back**: not more of them.
3. **Right pitch**: at most .5 points lower over everything and in every kind of recording with more than 2 min of known voice, 1 point in the others.
4. **True short pieces**: at least 90 % of what the page draws. Read five ways: the truth's own short pieces, all and real creak alone; the page's short pieces that the voice did, all and those the folds confirm; and the right moments in creak. A count of which the page draws fewer than 20 is told, not judged (so are ends of phrases, creak inside words and leaps, each alone, under 20).
5. **A true change of register**: at the middle at most .1 s later than on the page and not later than in the live version; nine of ten not later than in the live version; at most one more that never comes. Between a deep and a light voice of the same recording: at the middle at most .1 s later than now.
6. **The ordinary line** (more than .3 s after a leap): not later by more than 10 ms, at the middle and at 99 of 100.
7. **Where nobody speaks**: not more seconds with a line, and no reading that the page does not draw.
8. **The readings beside the line**: number within a semitone, no number, and its side of the three targets at most .3 points worse; steadiness off by at most .01 semitones more; a recording's saved median and range off by at most .05 semitones more, its time on target by at most .3 points more.

Told and not judged: true jumps and undecided jumps a minute, the exam's own count, 90 % intervals over people.

## 5. The choice, literally

All four are drawn and scored once. The first of A, B, C, D that holds every limit for women and for men is switched on. **If none does, the answer is NOTHING:** the rule stays off and the page as it is, and the note says what was missing and by how much. The whole table is told either way.

## 6. What was known before

- I have read the first report on the deciding set: what kinds of recording are in it, how much the page and the live version draw wrong there, and that among its laryngograph pieces up to 100 ms true ones outnumber false ones. None of the constants was set by it, but the shape of the rule (gentler with falls) was found after it, on practice sound.
- `limits.mjs` was tried on half of the practice recordings, drawn by the page's whole code with each setting (75 recordings; women 17, men 19 min of known voice). D held every limit there. B and C missed one, among women's pieces that the folds confirm (59 and 60 of 67, 88 and 89.6 %). A missed the same, both sexes, and limit 3 in two kinds of men's voice (deep and light, song). A stands for the strong end of the curve.
- The deciding set has little real creak: the page draws 39 (women) and 33 (men) of its true creak pieces, by the first report. One piece is 3 points there.
- The rule changes nothing for a voice drawn by the earlier detector (while the network loads, or without it).
