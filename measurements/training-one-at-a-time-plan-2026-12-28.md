# Training: one short thing at a time, and the next one when this one was said (plan, 2026-12-28)

**State: counted since (section 5, point 4 later, before anything of it was counted); result: [training-one-at-a-time-2026-12-28.md](training-one-at-a-time-2026-12-28.md).** When this was written the sets were made and counted (section 1); nothing of them had been through a rule.

In the ordinary day of Training (not built) the small words of a run are to come one at a time, large: "Tea, please.", "Really?", "See you at eight." The person says it, and the next one appears. The microphone runs on through the whole run, so a step that comes too early cuts no sound; it shows the next words too early. A tap always goes on by hand. When is *one* short thing over? `sentence()` of [src/training/mic.js](../src/training/mic.js) cannot say: it waits 2.5 s where several things are asked for, 2 s where less than 1.9 s of voice was heard.

The rule sees every 25 ms what `createEar` there sees: is a voice heard, the values the pitch line draws, how loud. It says "this one was said", from when to when. It may know how much voice the words should have, and what it has learnt from the words before in the same run.

## 1. People and sounds

Open recordings only, no closed set; women and men each half "look" (seen while the rule is chosen) and half "score" (the limits count there), by the lot of [the plan before this](training-short-words-plan-2026-12-28.md): Norwegians with single words, letters, digits and phrases of up to four words (NST), Americans with the HINT sentences (ALLSSTAR), home readers with what they say between two rests of their own (Common Voice), soft sentences (AVID), noises (ESC-50, folds 1-4; half of the recordings of each kind for each half). Made by `scripts/training/one-at-a-time/make.py` on top of `../short-words/make.py`. Tests only.

| set | what | people, look: women / men | score: women / men | things a person and room |
|---|---|---|---|---|
| **run** | words (.3-1.5 s), letters and digits, phrases, **two pieces with a comma's rest** (.12-.5 s, drawn: "Tea, please"), one word three times **with the rests they made** (.10 / .26 / .47 s), in any order, each up to 3 dB louder or softer than the usual | 34 / 31 (1,036 / 944 things) | 29 / 34 (844 / 1,060) | 5 to 8 |
| **soft** | AVID, sentences the person was asked to say softly | 3 / 10 | 6 / 8 | 4 to 6 |
| **before** | the words stand there and nobody has said them: breathing, a cough, creaking wood (a chair), keys, steps, a sip, a mouse, at most 2 s; the word .4-1.5 s after it | 34 / 31 | 28 / 34 | 1 each |
| **after** | the same noises, at most 3 s, .1-1.5 s after the last sound of a word | 34 / 31 | 28 / 34 | 1 each |
| **again** | the same thing twice, .2-1.5 s between; the first .2-.45 s of it, .15-.8 s of rest, then all of it; two pieces .5-1.1 s apart (a hesitation) | 34 / 31 | 29 / 34 | 2 each |

Rooms as before: *still*, *desk*, *loud* (noise 12 dB under the voice), *quiet* (15 dB softer in the still room). **run** in all four, **soft** in still and desk, the noises in the still room, **again** in one of the four.

**How soon somebody goes on.** The next word can only be read when it stands there. In the laboratory grown-ups begin to say a printed word about half a second after it appears, hardly anybody under .3 s, and a phrase a little later; *that is from memory, not looked up for this plan.* People who practise think of their mouth first; how long, nobody has measured. So the rest between "the next one stands there" and the first sound is **drawn, a guess**: a quarter .3-.5 s (begins at once), half .5-1.2 s (reads, then speaks), a quarter 1.2-2.5 s (thinks first). Because it hangs on the moment of the answer, the streams have 3.2 s of the room between two things, and the scorer takes out of the middle of it what is too much, for every rule its own (**closed loop**). Whether that is right is tested: 24 runs are made again with exactly the rests one rule led to, go through the chain, and have to give the same answers (section 2, P1).

**The chain:** the real pitch worker with the released pitch network and voice detector and the real hook (`scripts/training/first-visit/log.mjs`), in Node. No microphone, no loudspeaker, no browser, no phone. Nobody on this disk says English single words one by one, and nobody here practises.

**The bank.** Both Windows voices (David, Zira) read all 735 short ones and 204 beginnings of the phrase list into files, and these go through the same chain. That compares phrases with each other: which hold little voice, which have a rest inside. It says nothing about people and has no limit.

## 2. Limits

Women and men each. O1-O3 and O5: for each room (all of **run** together) and for each kind of thing (all rooms together; *own rests* women and men together, there are few); **soft** women and men and both rooms together, there are few.

| | limit |
|---|---|
| **O1** the next one comes before the last sound of this one | at most 2 % of the things |
| **O2** the next one comes so long after the last sound | middle between .6 and 1.0 s, 95 of 100 within 1.2 s |
| **O3** it does not come within 2.5 s after the last sound (then the person taps) | at most 2 %; quiet room 5 % |
| **O4** it comes though nobody said it: a noise before the word, or a second step for a word with a noise after it | at most 10 % of the noises of each kind, women and men together, **before** and **after** each |
| **O5** the marks: a word's own piece begins more than 20 ms after its first sound; ends more than 20 ms before its last; has some of another word in it | at most 2 %; 2 %; 1 % |
| **O6** a whole run (5 to 8 things) with one answer for each, none early, none twice | at least 85 % in still, desk and loud together |
| **P1** the runs that were played for real: the same steps, at most .05 s apart | at least 98 % |

Told without a limit: how long after the last sound for 5, 50, 95 of 100; **again**, by the length of the rest; what happens to somebody who does not wait for the page (the next thing .2-.8 s after the last sound); how late the answer is after a noise that comes behind the word.

A cough is the likely miss of O4: 85 of 100 have .2 s of voice, 56 of 100 half a second ([result of the short words](training-short-words-2026-12-28.md), section 4), and one word in twelve has under .3 s. If only O4 is missed, the rule stays and the screen has to have a way back; how often it is needed is said.

**Is the scorer right?** It has to miss O1 with a rest of .2 s; to find each word whose messages are emptied of their voice (every tenth) under O3 and no other in a run without misses; to miss O5 when every true edge is moved .6 s outward; to find no step for a noise whose messages are emptied.

## 3. The candidates, and how one is chosen

Counted on the look half, in this order. Each later step only when the one before misses something.

1. **A rest.** It was said once there were V s of voice, and it is over P s after the last. P .6, .7, .8, .9; V .1, .15, .2, .3; V counted on moments with a voice (detector or line) or on moments with a pitch (the line only). A voice of less than V s is forgotten after P s. 32 of them.
   Of those that hold O1, O2, O3 and O5 in every cell: the smallest sum of (O1, share of all things) + (O3, all things) + (O4, mean over the kinds, before and after); whatever lies within .5 points of it counts as equal, and then the shorter rest wins, then the larger V, then "a voice". If none holds them all: the one with the fewest missed cells.
2. **Additions to it**, one after the other, in this order. One stays only if it takes away a missed limit, or at least a third of the O4 steps or of the runs that fail O6, and no limit is newly missed.
   - *A, the tail:* a voice that begins within .3 s after the step belongs to the word before; nobody can have read the next one yet. Counting begins again after it.
   - *D, too soft:* what stays 12 or 15 dB under the middle of the words before in this run (their loudest tenth of a second) is no word. From the third word on.
   - *E, as much as expected:* as long as less than S (.4 or .6) of the voice that the words should have was heard, it waits Q (1.2 or 1.5 s) instead of P. What they should have: a line through the syllables, laid on the look half's own words before any rule of this kind is counted. Home readers have no text here: for them it is the true amount times a scatter as wide as that of the others around the line.
   - *L, the person's pace:* E, times what the words before had for what they should have (middle, .6 to 1.6), from the third word on.
3. **If a limit still gives:** which one, and what the screen has to do: a tap for each word, or three on one screen with 2.5 s.

The chosen one is counted **once** on the score half, with the plain rest beside it if something was added.

## 4. What was known when this was written

A last "t" and a first "s" have no voice: the page counts a rest .03 s longer than the silence is in the middle, .3 s longer for one in twenty. So a comma's rest of .5 s can look like .8 s to the page, and .6 s of rest will probably cut some. The page answered .05 s after its rest was over (2.06 s for 2 s). In the quiet room every word was heard, a hum was not: "Mm-hm" is not in these sets, and a run must not ask for it alone. 12 of 35 single words had under .5 s of voice, 3 under .3, none under .2. No candidate has been counted; The sets were made and counted; 15 people's were made once before that to try the maker.

## 5. Amendments

1. *(10:30 AM, after a fifth of **run**'s look half had been through one rule, P .7 and V .1, to try the scorer: 1 % early, none unanswered. No other rule was counted, no score person read.)* **The tap was forgotten.** Somebody who taps as soon as the word is said still has a voice on its way: the line is .09 s late, and a last vowel may go on. That must not count for the next word. So: after a tap a voice that goes on belongs to the word before until there were G s without one; G .1, .15, .25. Counted with a tap .1 s before to .5 s after the last sound of every thing, on the rule that is chosen; limit: an answer besides, at most 2 % of the taps, women and men each; the smallest G that holds.
2. *(11:02 AM, after the look half of all sets; no score person read, their streams are not through the chain yet.)*
   - **The rest, by step 1:** P .9 s, V .1 s counted on moments with a pitch. Only four of the 32 hold every cell: P .9 with V .1 (either way of counting), .15 or a miss of one letter; .8 s cuts 5 of 248 things of men with a comma's rest. The sum of this one is the smallest (10.1, the next 11.4). The noises' first words, before which there is no noise, had been among the kinds of O4; they are out, the order is the same with them.
   - **Additions, by step 2:** *A* stays: a noise of breathing after the word gave a second answer in 10.8 %, with it 7.7. *D* stays: sips and creaking wood come under 10 % with 12 as with 15 dB. The plan did not say which of the two: **15**, because of 140 sentences that people were asked to say softly 5 in 100 lie more than 12 dB under the same person's usual ones and 2 more than 15 (AVID, look half), and a soft word that is not answered is worse than a sip that is. *E* goes: .4 with 1.2 s takes away no limit and less than a third, the others make 95 of 100 later than 1.2 s. *L* went with it. The cough stays over 10 % with all of them.
   - **A fault in how A was written:** its tail ended only after P s without a voice, so somebody who began the next word soon was taken for the tail. It ends after G, like the voice after a tap; one number for both. To the limit of amendment 1 comes: the next word's own piece loses its beginning, or has some of another word in it, after at most 2 % of the taps.
   - **G: .1 s**, the smallest, holds: after a tap an answer besides in 0.2 / 0 %, a wrong beginning in 0.2 / 0.6 % (women / men); .15 and .25 are the same.
   - **Counted now on the score half, once:** P .9, V .1 on moments with a pitch, A .3, D 15, G .1; beside it the plain rest (P .9, V .1, the same moments); then the 24 runs played for real, and the taps.
3. *(11:05 AM, look half only; the score half's streams are not through the chain yet.)* **A goes again.** It costs nothing in these sets only because the plan has nobody begin sooner than .3 s after the answer, and that is a guess. With everybody beginning .2-.3 s after it 15 % of the things had no answer at all, with .1-.2 s 31 %; without A none more than otherwise (0.5 %). A run may ask for the same words twice, and then nobody has to read first. What A had brought: a breath after the word (10.8 to 7.7 %; D alone 1.5 %) and creaking wood after it (with D 16.9 to under 10 %). So creaking wood after the word stays over its limit on the look half, beside the cough.
   A plain defect mended with it: what was passed over as too short or too soft had no mark when the person then tapped, so it could not have been played; and somebody who goes on very softly would have had to tap to the end. Its mark is kept, and its loudness counts after the tap.
   **Counted now on the score half, once:** P .9, V .1 on moments with a pitch, D 15, G .1, as src/training/oneAtATime.js has it; the plain rest beside it.
4. *(1:16 PM, after the score half and after a second person had counted both again. Nothing of this addition is counted yet.)* **Somebody who gets softer in the middle of a run.** The second count put the first three things of a person's usual run in front of their quiet one: from 15 dB on a quarter of the things had no answer (73 of 281 / 77 of 306, both halves together), each needed a tap of its own, and the plan had not asked for that. Three ways, the first that holds both limits is taken: *T*, a tap on something that was passed over as too soft switches the loudness rule off for the rest of the run; *W*, 20 dB instead of 15; *N*, no loudness rule. Streams: the first three things of **run**, still, then what the same person has in **run**, quiet, as it is (15 dB softer), and with 3 and 5 dB added to the loudness the rule sees (12, 10). A tap 2.5 s after the last sound of whatever had no answer.
   - **S1** runs in which two or more things have to be tapped although they had .1 s of pitch: at most 5 %, women / men, at 10, 12 and 15 dB.
   - **S2** a noise counts as a word: no kind, before or after the word, more than 2 points over the rule as it is.
   - The limits O1, O2, O3 and O5 on **run** and **soft** as they were: nothing newly missed.
   Chosen on the look half, counted once on the score half. The second count has seen both halves with the rule as it is, none with T, W or N.
   - *(1:25 PM, look half, 34 women and 31 men; the score half has not been counted with any of the three.)* As the rule is, 15 dB softer from the fourth thing on: 38 of 255 / 38 of 232 things without an answer, two taps or more in 29 / 39 % of the runs; 12 dB softer in 2.9 / 6.5 %, 10 dB in none. *T*: one tap and never a second (0 / 0 % at 10, 12 and 15 dB); the noises, O1, O2, O3 and O5 the same as before to the digit. It is the first in the order and holds: **taken.** *W* would let in creaking wood before the word in 12.3 instead of 6.2 % and a sip after it in 13.8 instead of 6.2 (S2 missed), *N* more. Counted now on the score half, once: src/training/oneAtATime.js with T in it.
