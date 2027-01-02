# Voice Shaper: both into their target ranges together (plan, 2026-12-31)

**State: the plan and the counting script, committed before any rule was counted with it, today's included.** Script: [scripts/voice-preview/both-targets.mjs](../scripts/voice-preview/both-targets.mjs). (Seen before: that the script runs, on a stand-in that is no candidate: every place 3 % of the pitch and one step.) No limit is moved after its number has been seen; a miss is called a miss. Semitones and "just heard steps" are for this file and the code only.

## 1. What for

The user, after trying the small presses: the steps are about the right size, but the buttons "More feminine" and "More masculine" should be more aware of how far pitch and resonance are from the target range and adjust. Now one of the two sometimes increases too fast and goes out of its target range while the other one is in the middle of its own.

Three reasons are seen in the code of today ([master.js](../src/voice-preview/master.js) at 1865d195): what a small slider set keeps its distance from the big one's line for good; an answer about where the voice lies that comes after the first press changes nothing on that side; and pitch and resonance go in ten equal parts to their ends, wherever their ranges begin.

**What a rule should do, in words** (from what the user said; decided by the project's lead):

1. A press looks at where both stand and what is left to that side's range. What is further behind goes faster, what is ahead goes slower or waits. Both come into their ranges at about the same press, go on inside together and end well inside. Neither leaves its range at the far end, unless the voice lies out there by itself or a small slider was put there.
2. How large a press is to the ear stays about what it is.
3. No press against its name, none without an effect until that side is used up, nothing moves by itself, also not when the answer comes late.
4. The way back leads over much the same sounds towards the voice as it was said.
5. What was set by hand is where a press starts from, not a distance that is kept for ever.
6. Without an answer the resonance goes along with the pitch as in real people, and never so far that it might leave the range of a typical voice.
7. The big slider dragged is the same way as its buttons.
8. The two buttons are the same for every goal.
9. One rule that can be said in two sentences.

## 2. What is counted, and what a range is

A range is **what the screen draws as a green frame**: `goalOn()` and `soundGoalOn()` of [sliders.js](../src/voice-preview/sliders.js), the feminine ones for "More feminine", the masculine ones for "More masculine", whatever the goal is. The frame of the resonance is counted by the sentence's own reading. While nobody knows that reading there is no frame, and only the pitch is judged.

(`master.js` aims with other factors than the frame is drawn with: it divides the way by .88 down and .89 up, the frame by .95 and 1. So an end lies 8 % further out in the masculine frame than it was aimed at and 12 % in the feminine one: at most 1.1 steps, in frames that are 5 to 6 steps wide. The result says whether that ever takes a voice out.)

In each range a place has a number: 0 where one comes in, .5 its middle, 1 the far end (pitch: equal ways sound equal). **Short**: under 0. **Past**: over 1. A just heard step is 1.95 semitones of pitch or 1.73 of size (4.3 steps of the slider), both together as the root of the squares, as in `master.js`.

**Voices.** 567: own pitch every semitone from 70 to 320 Hz, crossed with own readings every 1.3 steps from far darker than typical men (u -1.5; 0 is the typical man, 1 the typical woman) to far brighter than typical women (2.7), none exactly where another one lies; the lowest pitch from a 5th percentile 2.4, 4.5 or 7 semitones under the middle, as in real sentences. Weights, for shares: how people of VCTK, LibriTTS and EARS lie, one reading a sentence, every person once (201 women: 195.8 Hz, sd 2.34 semitones, u 1.02, sd .295, the two together .34; 187 men: 113.2 Hz, 3.13, .037, .311, .27). Women pressing "More masculine" and men pressing "More feminine" are "from the other side", the others "there already"; men and women count the same. **"Never" means in none of the 567 voices, however rare.**

**When it is known where the voice lies:** from the start; after 1, 3 or 6 presses; never.

**Hands**, each for all voices, both sides and all five times:

- *alone*: one big button until there is no more of that side;
- *there and back*: 1, 2, 3, 5, 8 presses or all of them, as many back, and on to the end of the other side;
- *a small slider first*: Pitch or Resonance, either way, 1 to 8 presses, then a big button to the end;
- *a small slider on the way*: after 3 or 7 presses, 2 or 6 on a small one, either way, then the same or the other big button to the end;
- *dragged* (known from the start, or never): place by place, at once, away and back, let go on "You"; then the button to the end; and with four presses on a small one before;
- *anything*: 12 rounds a voice of 16 moves by lot: big buttons, small buttons, small sliders dragged, the big one dragged; then one side to the end.

## 3. Limits

"Known" rows count what happens from the moment on when it is known where the voice lies.

| | what | limit |
|---|---|---|
| 1 | **a press, or a drag of the big slider, takes pitch or resonance past the far end of its range** (further out than the own voice, or than a small slider or the time before the answer had put it, does not happen either) | never |
| | told: how often the other one is not through its own middle then, which is the complaint word for word | |
| 2 | **the one that is ahead goes on**: it is through the middle of its range, and goes further out while the other one is still short of its own and could go on | never |
| 3 | both have half a just heard step or more to go: by how many presses they come into their ranges apart. Alone: one at the most | 95 % of the voices |
| | alone: three or more | never |
| | after a small slider, on the way too, and when it became known later: one at the most, each of the three | 90 % |
| | ... four or more | never |
| 4 | there is no more of that side, but one of the two is still short of a range that it can reach | never |
| | alone: who came in from outside ends well inside, a tenth of the range or more from both edges | 95 % |
| 5 | the middle press, alone, against today's | 85 to 115 % |
| | the middle press of a voice on a side is between 2/3 and 1.5 times today's for the same voice and side (the user has said that for one voice the size is right, and nobody knows for which) | 90 % |
| | any press by any hands larger than 1.1 times today's largest, alone | never |
| | the big slider dragged from one place to the next: larger than that | never |
| 6 | a press goes against its name, in pitch or resonance | never |
| 7 | a press changes nothing, but the thumb | never |
| | a side is not used up after 40 presses | never |
| 8 | there and back, nothing set by hand, known from the start or never: the way back comes by the own voice, within a quarter of a just heard step | 95 % |
| | ... or passes it by more than half a one | never |
| | every sound on the way back lies within a quarter of a just heard step of the way there | 95 % |
| | ... or one lies more than half a one beside it | never |
| 9 | the thumb goes against the press | never |
| | alone: it is not at its end when the side is used up | never |
| | alone: its largest way with one press is at most twice the mean one | 95 % |
| | there and back: the sound is the own voice, the thumb is not in the middle | never |
| 10 | dragged, nothing set by hand: the sound lies within a quarter of a just heard step of the way of the presses | 95 % of the places |
| | ... or more than half a one beside it | never |
| | at once, or away and back: another sound (more than a quarter) than place by place | never |
| | on towards one side, but back in pitch or resonance | never |
| 11 | never known: the typical man (u 0, 85 to 155 Hz) or the typical woman (u 1, 165 to 255 Hz) is taken past the far end of the resonance's range, on either side | never |
| | never known: past it at the end, who comes from the other side | ≤ 10 % |
| | ... who is there already (today far more, as counted on 2026-12-30: 84 and 86 %) | ≤ 40 % |
| 12 | what stays as it is: a small slider moves only itself; both back at the own voice, or the big thumb let go on "You": the voice as it was said, all three in the middle; whole Hz and steps inside the sliders | always |
| 13 | rule 1 forbids what `HEARD` did, some resonance for a voice that lies at the far edge already, so that a press is heard. Whose whole way is then hardly heard, under .35 of a just heard step: who is there already | ≤ 5 % |
| | who comes from the other side | ≤ 1 % |

Told, without limits: the share of the ways, by hands, in which 1 or 2 happens at all; where the ends lie; how many presses it takes; how far as many presses back are from the own voice, also when it became known on the way; one on and one back after a small slider; how far the thumb goes at once after a late answer; both inside at the end when it became known late or never; whether "This is only a small change." is said where it is one.

**Not limited, because the wishes leave it open:** what the thumb does after a small slider was set by hand, except that it never goes backwards; and whether something set by hand is found again on the way back.

## 4. Which rule is taken

1. Only one that keeps every "never" and "always" of rows 1, 2, 4, 5, 6, 7 and 12.
2. Of those, the one that misses the fewest of the other limits.
3. Of those, the simplest: fewer fields of its own in the voice; then less code without comments (under a tenth of a difference is none); then the higher share in the first line of row 3.
4. If none keeps the first point: nothing is taken by the count alone, and what is missed is said.

Today's rule stands in the same table. The one that is taken is counted **once more on real sentences**, with the same limits and hands: 768 sentences of the 388 people of the weights, two each by lot (drawn before the count, sha256 of the list 21d75444…), each with its own pitch, lowest pitch and reading. Nobody counts a rule on them before. The people are not unknown (their middle and spread are the weights), the single voices are.

## 5. Does the count notice a fault?

`--break=all` counts a rule six more times with a fault put in on purpose. What has to show it: *fast* (the resonance goes one step more than ordered with every press that moves it): rows 1 and 2, more cases; *jump* (one press goes as far as four): row 5; *name* (one press goes the wrong way in the resonance): 6; *silent* (one moves only the thumb): 7; *early* (the side is used up half way): 4; *back* (the way back is first the pitch, then the resonance): 8. For the rule that is taken they are counted again.

## 6. What a rule file has to have

What `session.js` and `ui/Result.jsx` use of `master.js`, pure: `FAR`, `stepOf(voice, which, side)`, `setTo(voice, which, value)`, `letGo(voice, which, held)`, `little(voice, side)`; and if it needs them `START` (its own fields of a new voice) and `pressed(voice, side)`, what a press changes, for a rule whose press can change the sound while the thumb stays. The head of the script says it in full. `session.js` also calls `handOf(voice)` when "Less noise" changes how the sentence is read; that is not counted here and stays with `session-test.js`.

## 7. What this cannot say

Whether it sounds right: nobody hears anything here. "Just heard" is from a study of other people's ears and adds pitch and size as if they were one. The voices are readers of English; nobody who trains their voice. How a finished sound lies beside what was ordered is in the [aimed end's note](voice-shaper-aimed-end-2026-12-30.md). No phone, no page: the page's own checks come with the rule that is built.

## 8. Added on 2026-12-31, 1:05 AM Central, after today's rule had been counted (the plan was committed at 12:53 AM). No limit above was changed

**Today's rule** (`before.mjs`; 567 voices) misses 13 limits: rows 1, 2, 3 (all six), 4, 11 (all three) and 12.

| | today | limit |
|---|---|---|
| 1 past the far end of a range | 371,265 of 7.3 million; in 187,880 of them the other one is not through its own middle | never |
| 2 the one that is ahead goes on | 265,680 | never |
| ways in which 1 or 2 happens at least once: only the big button | 5.9 % | told |
| ... the answer came after 1, 3 or 6 presses | 46.6 % | told |
| ... a small slider first (known from the start: 53.5 %) | 48.0 % | told |
| ... a small slider on the way / there and back / anything | 45.7 / 18.7 / 43.4 % | told |
| 3 alone: they come in one press apart at the most | 49.2 %; middle 2 presses, nine in ten up to 3, worst 8 | 95 % |
| ... after a small slider / on the way / known later | 30.3 / 42.9 / 41.5 % | 90 % |
| ... alone, three or more apart; the others, four or more | 62 of 153 voices and sides; 2,430 of 9,225 | never |
| 4 no more of that side, one still short | 51,556 of 657,336 | never |
| 5 the middle press / the largest | .405 / .908 just heard steps (from the other side .551, there already .219) | - |
| 6 to 10 | kept, all | |
| 11 never known: a typical voice past the far end | 239 of 1,746 | never |
| ... past at the end, from the other side / there already | 18.0 / 70.7 % | 10 / 40 % |
| 12 both small ones back at the own voice, the big one not in the middle | 7 of 1.5 million (it had been dragged to a place that sounds like the middle) | never |

So with nothing but the big buttons the complaint is seldom (5.9 %). It comes from what was set by hand before and from the answer that comes late: there it is every second way. At 118 Hz (u -.05), "Brighter" three times and then "More feminine": the resonance is in its range after the first press, the pitch after the seventh.

**The other factors of the aim matter little.** They put the end .1 to .7 of a step further out than the frame's own would (most 1.1): for who comes from the other side at .56 to .60 of the range instead of .46 to .47. Nobody from the other side is taken out by it; of those who are there already 1.1 % (women) and .5 % (men).

**Faults are noticed.** Put into today's rule, each of the six shows where section 5 says, with one exception: *fast* gives fewer cases in rows 1 and 2, not more (266,020 and 209,990), because today's rule has so many by itself; in the share of the ways it shows (alone 5.9 to 14.0 %, there and back 18.7 to 26.5 %). So they were put into a rule that keeps these rows, too (next paragraph). There, with 2 rounds, from none: *fast* 19,639 in row 1 and 78 in row 2, *jump* 345,592 in row 5, *name* 453,659 in 6, *silent* 398,644 in 7, *early* 161,099 in 4, *back* 506 and 1,583 in 8.

**Can the limits be kept together?** To know that, a rough rule was written after the count above. It is no candidate and not in the repository. With 4 rounds of *anything* it keeps every row but 13, except for single cases in 3 (16 of 19,675) and 10 (2 of 6,804; 73 of 2,268). Two of the three were looked at and are faults of that rule: it brings a voice that lies out of the range by itself back to where it lies, instead of stopping at the edge, and it loses its place on a side on which nothing is left to do. Only **row 13 can't be kept together with row 1**: for 6.4 % of those who are there already no way of .35 of a just heard step is left at all inside the two ranges (mostly men with a deep voice), and the limit is 5 %. That was a wrong guess in this plan. The limit stays where it is, every rule that keeps row 1 misses it, so it tells no two rules apart; the script now prints the 6.4 % below it.

**Changed in the script since the plan was committed**, nothing of it in what a limit is held against: two more told lines (the 6.4 %; a small slider first, known from the start), and a told line that had left out every zero.

**Counted once more** by a second program in another language, written from the words of the notes and of this plan, for the two hands that matter most: alone 5.9 %, 49.2 %, 62 of 153, .405, .908; a small slider first, known from the start, 53.5 %. The same in every digit.

The 768 real sentences have not been counted with any rule.

## 9. The repair: added on 2026-12-31 after two reviews of the built rule, committed before the repaired rule was written or counted. No limit above was changed

**What the reviews found in the first build** ([result note](voice-shaper-both-targets-2026-12-31.md)), each looked at again and true:

- After one tap on a small slider, or an answer that comes late, **the resonance stands still for the first presses** while the pitch goes: every press starts from the whole step that is shown, and what was earned of the next one is lost. (Seen for one voice: 106 Hz, "Lower" once, then "More feminine": five presses of pitch alone.)
- **The big thumb can leap**: where little is left of a side, one ordinary press takes it over all the places that are left, or from one side over "You" to the other.
- **On the way back over "You"**, after something was set by hand, the two are not brought in together: the presses go straight to the own voice, and the range that lies on the way is not looked at.
- The counting left two things out without saying so: the ways that turn round after a small slider in row 3, and in row 2 the one that goes on because its own voice lies further out.

**What the repaired rule should do.** (a) A press goes on from exactly where the last one ended, fractions of a step included. (b) The thumb goes three places at the most with a press; only where the sound becomes the voice as it was said it goes to "You" at once, because that is what "You" means. A side may then be used up before the thumb is at its end. (c) Back from the other side: first both to where the range of the side that is pressed begins, if the own voice lies behind that, then on together to the own voice. With nothing set by hand the way back stays the way there (rows 8 and 10).

**New limits**, for hands that have set something, or an answer that came late, and with the hands and voices of section 2:

| | what | limit |
|---|---|---|
| 14 | turned round after a small slider on the way, the own voice in the range of the side that is pressed, both with half a just heard step or more to go: they come in one press apart at the most | 90 % |
| | ... four or more | never |
| | ... row 2 to the letter (nothing beyond the middle while the other one is short, own voice or not); where the voice stands on the line with nothing by hand it goes back along that line | never |
| | told: the same wherever the own voice lies (where it is itself short of the range, the way over it cannot bring both in together); row 2 to the letter for all hands | |
| 15 | the resonance has three steps or more to its range: it does not move with the first three presses or more. Only the big buttons / one press on a small slider first / answer late, each | ≤ 5 % |
| | the resonance stands still for longer than its share (presses to coming in, divided by the steps it has to go) and one press more | never |
| 16 | a press moves the big thumb by four places or more, but for "You" as above | never |
| | told: how often it does so to "You"; how often the thumb stays, how long in a row, and how often for ten presses or more | |

All limits of section 3 hold for the repaired rule as before; row 13 is missed by every rule that keeps row 1 (section 8). Two more faults are put in on purpose: *forget* (the fractions are lost again) has to show in row 15, *leap* (one press takes the thumb to its end) in row 16. The first build (34d080a5) stands in the table beside it.

**Real sentences.** The 768 have been counted twice already and are not unseen any more. The repaired rule is counted once on 746 others of 374 people, by lot from the same 3,717 (none of the 768; two a person where there are two; drawn before the count, sha256 of the list bd379a10…), with the same limits. The reviews have looked at all 3,717 with one question of their own (how long the resonance stands still), so for row 15 none of them is unseen; for the other rows they are.
