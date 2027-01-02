# Voice Shaper: both into their target ranges together (result, 2026-12-31)

Plan: [voice-shaper-both-targets-plan-2026-12-31.md](voice-shaper-both-targets-plan-2026-12-31.md), committed before any rule was counted; its section 9, for the repair, before the repaired rule was written. In the app: [master.js](../src/voice-preview/master.js), [session.js](../src/voice-preview/session.js). Count: [both-targets.mjs](../scripts/voice-preview/both-targets.mjs), 12 rounds. Semitones and "just heard steps" are for this file and the code only.

**In short.** The user had seen pitch or resonance go out of its target range while the other one was in the middle of its own. A press on "More feminine" or "More masculine" now goes one small step from where both stand: first both to where that side's range begins, so that they come in together, then on together to a good place well inside; what is there already waits. With made-up hands no press takes one of the two past a far edge, or lets it run ahead, in 7.3 million presses; before, that happened in 6 % of the ways with nothing but the big buttons, and in about half of those after a small slider or a late answer about where the voice lies. A press is as large as before.

A first build of the same day was looked at by two reviews, which found four faults in it. They are repaired and counted anew ([below](#what-two-reviews-found)). **Limits missed on the grid: three**, all known in their cause: row 13 (6.4 %, 5 allowed), one line of row 15 (on the way back over "You" the resonance can stand still for longer than its share) and row 16 (the big thumb crosses four places or more with .35 % of the presses, where a side has only a step or two to offer). On real sentences row 13 is kept, and the size of a press is over its limit by a hair in 8 of 6.4 million cases. **Nobody has listened to it.**

## The reported case, before and now

A public deep voice, 147 Hz, goal "more feminine", in the built app: "Brighter" three times, then "More feminine" to the end. In brackets what stands in its green frame, P the pitch, R the resonance; the second number is the place of the Resonance slider.

| press | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| before | 147 / 3 (R) | 153 / 4 (R) | 159 / 4 (R) | 165 / 5 (P R) | 171 / 5 (P R) | 178 / 6 (P R) | 185 / 7 (P R) | 192 / 7 (P R) | 200 / 8 (P R) | 208 / 8 (P R) | **216 / 9 (P), R past it** |
| now | 147 / 3 (R) | 153 / 3 (R) | 159 / 3 (R) | 165 / 3 (P R) | 171 / 3 (P R) | 178 / 3 (P R) | 185 / 4 (P R) | 192 / 4 (P R) | 200 / 5 (P R) | 208 / 5 (P R) | 216 / 6 (P R) |

## Which rule, and why

Three were written apart from each other and counted side by side. All three kept every limit of the plan's section 3 but row 13.

| | path | share | line | before |
|---|---|---|---|---|
| limits missed | 1 (row 13: 6.9 %) | 1 (6.4 %) | 1 (6.4 %) | 13 |
| alone, both come in within one press (limit 95 %) | 97.6 % | 97.5 % | 100 % | 49.2 % |
| code without comments, characters | 4452 | 4315 | 5063 | 3445 |
| not limited: the big thumb dragged on by one place after a small slider, the largest step (just heard steps) | **4.6** | .80 | .90 | .78 |

By the plan's rule of choice "line" is out (over a tenth more code), "path" and "share" are the same in code, and "path" has the higher share in row 3, by a tenth of a percent. So "path" was built, with two things from the others: from "share", that a drag is made of presses and that the resonance ends where it was aimed on 2026-12-30; from "line", that both come in with the same press.

## What two reviews found

Both used hands and voices of their own, one of them the built app. Each fault was seen again before it was repaired, and each repair has a check that fails without it.

| fault of the first build | how often | now |
|---|---|---|
| **The resonance stands still while the pitch goes**, after one tap on a small slider or a late answer: every press started from the whole step that is shown, and what was earned of the next one was lost | 3 steps or more to go: still for three presses or more in 10.8 % after one tap, 6.6 % after a late answer; a review: 39 % after one tap on Pitch against the way, worst 8 | a press goes on from exactly where the last one ended (`part`, a second number in the voice): .8 / 0 %; the review's count 2 %, worst 3 |
| **The big thumb leaps**: one ordinary press took it over all the places that were left, or from one side over "You" to the other | four places or more: 38,782 of 3.6 million presses, worst 17 | three at the most (`LEAP`) once something was set by hand; to "You" at once where that is what sounds; and where the voice stands as with nothing set by hand, places that sound alike are passed over as before: 13,182, worst 11 |
| **On the way back over "You"** after a small slider the two were not brought in together | the own voice in that range: within one press 46.5 %, worst 9 apart | first both to where the range begins, then home: 99.5 %, never four or more |
| The next sound of the other big button was not made ahead after a press on one that has nothing left | | it is |

**And the counting had left out two things without saying so.** Row 3 "a small slider on the way" stood here with 100 %, but only for going on the same way; with those that turn round it was 85.5 %, under its limit of 90. Row 2 "never" lets the one that is ahead go on when it goes home to an own voice that lies further out; the plan allows that in row 1 only. Both have lines of their own now (rows 14 and "told"). The script for the repair had left out something, too: in row 16 the presses that pass over places that sound alike. The plan's words do not allow that. It was noticed after the counts; they were run again with it, the same rule and the same draws, and the number of every other limit stayed the same.

Smaller things: the line on the screen could say "The small sliders can go further" when both were at their ends; a check that could never fail is gone; the resonance keeps to the whole step it has passed all along the way, not only up to the range (one rounding instead of two).

## The repaired rule

| | limit | before | first build | now |
|---|---|---|---|---|
| 1 a press past the far end of a range | never | 371,265 | 0 | **0** |
| 2 the one that is ahead goes on | never | 265,680 | 0 | **0** |
| told: or goes home to an own voice that lies further out | | 345,301 | 89,478 | 72,560 (.04 %) |
| ways with 1 or 2: only the big buttons / answer late / small slider first / on the way | told | 5.9 / 46.6 / 48.0 / 45.7 % | 0 | 0 |
| 3 both come in within one press: alone / small slider first / on the way, the same side / answer late | 95 / 90 / 90 / 90 % | 49.2 / 30.3 / 42.9 / 41.5 % | 100 % each | **100 % each** |
| 14 ... turned round after a small slider, the own voice in that range | 90 % | 29.7 % | 46.5 % | **99.5 %** |
| ... four presses or more apart / row 2 to the letter | never | 330 / 33,061 | 258 / 7,935 | **0 / 0** |
| told: turned round, wherever the own voice lies | | 28.2 % | 82.5 % | 92.4 % |
| 15 the resonance does not move with the first three presses or more: alone / one tap first / answer late | 5 % each | 0 / 0 / 0 % | 0 / 10.8 / 6.6 % | **0 / .8 / 0 %** |
| **... it stands still for longer than its share** | never | 1,391 | 13,299 | **9,363, missed** |
| ... of these on to the side where the thumb stands / on the way over "You" | told | 0 / 1,391 | 3,082 / 10,217 | 8 of 22,028 / 9,355 of 21,034 |
| **16 the thumb goes four places or more with a press** | never | 26,323 | 38,782 | **13,182 (.35 %), missed** |
| ... of these where places that sound alike are passed over | told | 3,131 | 9,917 | 13,182 |
| 4 no more of that side, one still short | never | 51,556 | 0 | **0** |
| who came in ends well inside | 95 % | 99.9 % | 99.9 % | 99.9 % |
| 5 the middle press against before | 85 to 115 % | | 102.4 % | 102.9 % |
| ... for one voice between 2/3 and 1.5 times | 90 % | | 99.6 % | 99.6 % |
| ... larger than allowed (.999), by any hands, or dragged | never | 0 | 0 | 0 (alone the largest is .975) |
| 6, 7 against its name; without an effect | never | 0 | 0 | 0 |
| 8, 10 the way back is the way there; dragged is pressed | 95 %, never | kept | kept | 100 %, 0 |
| 9 the thumb, nothing set by hand | | kept | kept | kept |
| 11 answer never comes: a typical voice past the far end | never | 239 | 0 | 0 |
| ... past at the end, from the other side / there already | 10 / 40 % | 18.0 / 70.7 % | 3.5 / 33.7 % | 3.2 / 33.3 % |
| 12 what stays as it is | always | 7 cases | 0 | 0 |
| **13 there already, and hardly a way left that is heard** | 5 % | 0 % | 6.4 % | **6.4 %, missed** |

**Row 13** cannot be kept together with row 1: for those 6.4 % (mostly deep men on "More masculine") no such way exists inside the two ranges. Before, they were taken out of a range so that something was heard. The line on the screen says that it is only a small change.

**Row 15, the way over "You"**: the limit was written for a straight way. This one bends: it leads over the voice as it was said, and who has only the pitch to bring home hears only that until they are there. To keep the limit the way would have to go past the own voice.

**Row 16**: who lies in a side's range already may have one or two steps to go there. Then most of the ten places sound alike, a press goes on to the next one that does not, and the thumb with it: from "You" straight to the end, at the most. That was so before; the buttons would otherwise do nothing for several presses.

Both inside at the end, who comes from the other side / who is there already: known 99.9 / 91.5 %, known later 99.9 / 85.8 %, never known 79.6 / 64.0 %.

**Faults are noticed** (`--break=all`, 2 rounds): *fast* 22,128 in row 1 and 8,393 in row 2, *jump* 328,489 in row 5, *name* 441,941 in 6, *silent* 371,213 in 7, *early* 168,888 in 4, *back* 2,675 in 8, all from none; *forget* 13.0 % instead of .8 % in row 15, *leap* 253,820 instead of 12,453 in 16. And of 29 faults put into the app's own code one at a time `master-test.js` or `session-test.js` notices every one.

**Counted once more** by a second program in another language, from the rule's words: of 14,931 presses by lot 9 differ, by one Hz of rounding and what follows from it.

**With hands of the reviews' own** (50,000 through the real session with a made-up worker, own pitch 70 to 330 Hz; 0 against its name, 0 jumps at an own pitch of 70 Hz or more): nothing new; with "Less noise" switched on or off in between, 6 of 755,000 moves were off by a Hz or changed nothing. Where one of the two is only a fraction of a step short after a small slider, it can come in a few presses before the other one (2 % of such ways; row 3 counts from half a just heard step on).

### On real sentences

The first build was counted on 768 sentences, and twice, because the first count had missed a limit and a number was changed for it. The repaired rule was counted **once**, on 746 others (374 people; section 9 of the plan). Kept: every row but 15 and 16 (as above; 16: 5,828 presses, .12 %) and two lines of row 5, by a hair: 8 of 6.4 million presses were larger than allowed (worst .94; .924 allowed, 1.1 times the largest of the old rule on these people) and one of 149,200 dragged places (.93). Nothing was changed for that. Row 13: 4.4 %. Row 14: 99.3 %. Row 15: 0 / 1.4 / 0 %. Both inside at the end: known 99.7 / 90.9 %, known later 99.7 / 86.6 %, never known 80.0 / 64.9 %.

## In the built app

`node scripts/voice-preview-smoke.mjs --models=…`, every part at five widths (360 to 1440), with the voice maker's file, without it, damaged and without an answer: 2,096 checks, none failed. Part `both` goes press by press with public voices: nothing before, one or both small sliders before, one tap the other way, round from the other side, an answer that comes after one, three or six presses. Both frames are green at the end, neither is ever past its goal or leaves it, both come in with the same press or one apart, the resonance comes along, the big thumb goes three places at the most. On the build of 2026-12-30 15 of the checks that this part had at first failed; on the first build two of the new ones do.

The next press's sound is still made ahead ([wait.mjs](../scripts/voice-preview/wait.mjs), the big slider press by press, three voices, both sides, 52 presses): from the press to its sound .37 s, nine in ten .37, worst .40; none made twice, no strange sound.

## What it costs

- **What was set by hand is not found again.** It is where the next press starts from. When the big thumb is on the other side, pressing back leads to the voice as it was said, not to that setting; when only the small sliders were moved (the thumb still on "You"), the presses go straight to that side's range and may pass beside the own voice. One press on and one back is up to half a just heard step beside where it stood (nine in ten under .52). Until now it was the same to the Hz.
- **The big thumb may stay while the sound changes**, after a small slider or a late answer: there is more to go then than the thumb has places. With 6 % of those presses, two in a row at the most in nine of ten ways; at the worst 17 in a row here and 22 with the reviews' hands, when Pitch was dragged far away while the thumb was at its end. Then the line says: "The slider is at its end. The button can go further." It never goes backwards.
- **A side may be used up before the thumb is at its end** (after a small slider it goes three places at the most). The button is spent then, and the next press says: "There is no more on this side. The small sliders can go further."
- **Dragged to the end at once after a small slider** the big thumb may be there before the voice is: one is still short of its range in 10 % of a review's 900 cases. The same line says that the button goes further.
- **Who lies in that side's range already, or past it, can drag the big thumb a while without hearing anything**: four places or more in 6 % of 898 real sentences over 200 Hz on "More feminine" (none before), in 1 % of 1,598 at 85 to 155 Hz on "More masculine". A press passes over such places.
- **What was set past a frame by hand stays there**: no press goes against its name. The word beside the slider says "past your goal".
- Who listens for the resonance alone hears less of it after "Brighter": it waits for the pitch.
- Nothing by hand, there and back: the way back is the way there, so the two can come into the other side's range apart (14 % of a review's ways by more than one press).

## What this cannot say

Whether it sounds right. "Just heard" is from a study of other people's ears. The voices are readers of English; nobody who trains their voice. No phone, no Safari, no Firefox.
