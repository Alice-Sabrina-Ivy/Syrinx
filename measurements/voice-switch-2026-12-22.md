# When the voice jumps to another register: result (2026-12-22)

Plan, its amendment and the limits: [voice-switch-prereg-2026-12-22.md](voice-switch-prereg-2026-12-22.md) (both committed before the scores they are about). Scripts: [scripts/voice-rules/](../scripts/voice-rules/README.md). Stand-in weights of the pitch network.

**Both rules FAILED** and were switched off (`LIVE_RESTART` in `pitchLevel.js`, `VOICE_JUMP` in `voiceJump.js`; taken out of the code on 2026-12-24). 288 rules in two rounds; none keeps the limits, **and none does on a perfect pitch line either**. Better weights can narrow the gap, not close it: within half a second a new voice
and a high word (or a creak at the end of a phrase) of the same voice look alike to anything that only hears the pitch.

**A number over less time follows better than any rule, but not well enough either** (exploration, not planned, nothing chosen; corrected after a review, 2026-12-22): the median of the last 0.6 s instead of 1.5 s is right in time after 72 / 77 % of the switches instead of 23 / 29 % (women / men). **The page shows less of that:** it writes a
new number only five times a second, which leaves 62 / 65 %. And **in creaky voice the shown number would leap by most of an octave 20 / 14 times a minute** instead of 4.4 / 3.2, against the user's wish that fry must not break things. So not with these weights. See below.

## What was counted

211 minutes without a switch (318 recordings: 80 readers; 40 people reading in a usual, high, low and loud voice; ordinary and creaky sentences; 24 recordings of made creak), 608 switches, 363 of them of 9 semitones or more: 65 women's and 97 men's of one person changing voice, 117 between a creaky man
and a light voice, 71 between a creaky woman and a deep one, 13 teachers'. Women / men everywhere. "False" = a restart that moves the number by 2 semitones or more, or a blank, where nobody changed voice; "creaky" = the same in creaky recordings alone (made creak counts only there).

## (a) The number: right within 0.5 s, at most 0.2 false restarts a minute

Limits: false ≤ 0.2 and creaky ≤ 0.5 a minute, right ≥ 90 %.

| rule | pitch from | false a minute | creaky | right within 0.5 s, one person ≥ 9 st | creaky man + light | creaky woman + deep |
|---|---|---|---|---|---|---|
| none (1.5 s median) | network | 0 | 0 | 23 / 29 % | 25 | 27 |
| | perfect line | 0 | 0 | 29 / 24 | 31 | 35 |
| round 1, quickest: 7.5 st 150 ms, 100 after a pause, median | network | 10.1 / 10.3 | 21.7 / 12.7 | 68 / 76 | 80 | 80 |
| | perfect line | 9.8 / 8.5 | 19.4 / 11.6 | 89 / 90 | 87 | 82 |
| the build plan's 9.5 st 200 ms, every | network | 1.9 / 1.5 | 10.6 / 4.3 | 42 / 65 | 68 | 65 |
| | perfect line | 1.5 / 0.8 | 7.3 / 3.4 | 63 / 74 | 75 | 70 |
| the build plan's 9.5 st 400 ms, every, half waits | network | 0.19 / 0.17 | 3.4 / 1.5 | 25 / 35 | 29 | 32 |
| round 2: 9 st, 3 beyond its 6 s, 150 ms after a pause, median | network | 0.72 / 0.72 | 2.1 / 0.8 | 51 / 70 | 72 | 56 |
| | perfect line | 0.47 / 0.59 | 0.9 / 0.5 | 75 / 79 | 74 | 48 |
| round 2, best that keeps the false limits: 7.5 st, 3 beyond its 6 s, 300 ms after a pause, median | perfect line | 0.11 / 0.15 | 0.1 / 0.1 | 54 / 57 | 47 | 38 |
| round 2, the choice by the plan: 7.5 st, 5 beyond its 6 s, 500 ms after a pause, median | network | 0.00 / 0.00 | 0.1 / 0.0 | 25 / 29 | 25 | 27 |

- Round 1 has no rule that keeps the false limits; round 2 has 46, none of them better than no rule by more than 3 points. The second round's idea (beyond everything this voice has done lately) takes away 60 to 90 % of the false alarms at about the same speed, which is not enough.
- 70 % of the false restarts are real: the person's pitch did go 7 semitones or more away. A half-rate value of the network stands next to 5 % of them.
- **The present detector** (the fallback, with its display chain) is behind the network: no rule 19 / 24 %; 9.5 st 200 ms 45 / 58 % at 2.7 / 2.4 false a minute.

### A number over less time (exploration)

| median over | right within 0.5 s: one person, creaky man + light, creaky woman + deep | on a perfect line | time the number is 2 / 4 semitones or more from today's, in voices that do not change | a reader in the middle of a target 3.3 / 7.5 / 10.4 st wide is on it |
|---|---|---|---|---|
| 1.5 s (today) | 23 / 29, 25, 27 % | 29 / 24, 31, 35 % | 0 / 0 % | 64 / 91 / 96, 64 / 90 / 95 % |
| 1.0 s | 43 / 57, 56, 62 | 59 / 63, 56, 62 | 10 / 3 | 59 / 87 / 94, 57 / 86 / 93 |
| 0.75 s | 62 / 72, 75, 80 | 85 / 86, 82, 85 | 16 / 6 | 57 / 86 / 93, 54 / 85 / 93 |
| 0.6 s | 72 / 77, 86, 90 | 95 / 92, 94, 93 | 20 / 7 | 55 / 85 / 93, 53 / 84 / 92 |
| 0.5 s | 72 / 80, 88, 94 | 99 / 96, 97, 97 | 23 / 8 | 54 / 85 / 93, 51 / 83 / 92 |

**On the page** (a new number every 200 ms; the first version of this note left that out), same material, and how restless the shown number is (steps of 9 semitones or more a minute; reading 33 + 33 min, real creak 3.9 + 4.7 min):

| median over | right within 0.5 s, as shown: one person, creaky man + light, creaky woman + deep | big steps in reading | in real creak |
|---|---|---|---|
| 1.5 s (today) | 15 / 21, 16, 21 % | 0.4 / 0.9 | 4.4 / 3.2 |
| 1.0 s | 29 / 44, 39, 43 | 1.4 / 2.2 | 8.7 / 6.2 |
| 0.75 s | 49 / 58, 56, 64 | 2.0 / 2.8 | 17 / 11 |
| 0.6 s | 62 / 65, 73, 78 | 2.6 / 3.2 | 20 / 14 |
| 0.5 s | 67 / 70, 78, 86 | 3.4 / 3.8 | 23 / 15 |

If a shorter number is ever tried: write it at once when it changes by much instead of at the next 200 ms, and look at it in creak with the final weights.

With a perfect line 0.6 s meets the 90 %. The price is a livelier number, and less time on target: 3 to 6 points on the wider targets, 9 / 11 on the narrow middle one. It is another number, not a restart, so the plan's false-restart limit does not say whether that is too lively; somebody has to look at it. It would be for the live number only: the saved
figures and their 1.5 s stay. Present detector: 0.6 s gives 71 / 70 %.

## (b) "Another voice has just begun", for the dome and the resonance row

Limits: false ≤ 1.1 a minute, in creaky recordings too, blanked within 1.5 s ≥ 80 %.

| rule | pitch from | false a minute | creaky | blanked within 1.5 s, one person ≥ 9 st | creaky man + light | creaky woman + deep |
|---|---|---|---|---|---|---|
| round 1: 9 st 300 ms, every, half waits | network | 0.72 [0.40, 1.07] / 0.53 [0.35, 0.73] | **2.5** / 0.6 | **66** [53, 78] / **73** [62, 85] | 74 | 75 |
| | perfect line | 0.66 / 0.32 | 1.7 / 0.3 | 68 / 89 | 69 | 63 |
| round 2, the choice by the plan: 7.5 st, 1 beyond its 6 s, 500 ms, median | network | 0.50 [0.27, 0.77] / 0.54 [0.34, 0.77] | 0.6 / 0.6 | **60** [47, 71] / **66** [51, 82] | 68 | 37 |
| round 2: 7.5 st, 1 beyond its 6 s, 300 ms after a pause, median | network | 0.93 [0.62, 1.28] / 0.89 [0.62, 1.20] | **1.6** / 0.7 | **69** [56, 81] / **75** [65, 86] | 83 | 51 |
| | perfect line | 0.59 / 0.58 | 0.9 / 0.5 | **72** / 84 | 78 | 39 |

- No rule of round 1 keeps the false limits. In round 2 the chosen one misses the 80 % by 20 / 14 points. On a perfect line the best one misses it for women only, by 8.
- **If somebody decides to have a rule all the same**, the last one is the best trade: under 1.1 a minute **in reading aloud**, 7 of 10 switches, median 0.85 / 0.50 s after the new voice's first sound. A miss leaves the dome as it is today; a false blank costs 3 to 4 s of dome, 0.9 x 3.5 s = 5 % of the time.
  **When people talk freely it is worse** (added after a review; the note had counted readers only): 1.77 [1.29, 2.25] / 1.50 [0.87, 2.22] a minute (EARS, 20 + 20 people, 33 min each, women / men; in none of the 109 had the pitch really moved 7 semitones), 1.8 in singing (vocadito, 14 min), 2.7 in men's ordinary sentences of AVID
  (10 min; one man 9 times in 31 s), 5 to 8 in laughter and acted moods. So it stays off.
  Switches of 5 to 9 semitones: 24 / 32 %. The three teachers' switches: 19 of 19.
- **Present detector:** the same rule 1.6 / 1.3 false a minute, 71 / 79 %: over the limit.

**How long the resonance row describes the voice before** (`dimMs`, for whoever dims it): shipped line half of the way after 3.3 s in the median, **upper quartile 4.3 s, so 4500 ms** (88 switches that moved it by 0.6 u or more; in turns of 6 s, so the slowest never got there). The learned line: 1.2 s, **1.7 s, so 1750 ms** (289 switches).

## Not opened, not checked

- The 66 fresh readers were not used for this question (nothing had passed), and the 23 closed people were not opened. Both are there when the final weights come; `scripts/voice-rules/all.sh` scores every rule of both rounds again.
- All switches are cut together from recordings, with 0.1 to 1 s of silence between: how people change their voice in the middle of a word is not in here. One person's switches are actors' (EARS), whose melody is livelier than most.
- Nothing was run in a browser.
