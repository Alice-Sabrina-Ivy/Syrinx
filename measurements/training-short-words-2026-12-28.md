# Training: three short things in one go are heard and not cut, if the page waits 2.5 s instead of 2 (result, 2026-12-28)

Plan, committed before anything was scored, with four amendments, all made on the "look" people or on the sets: [training-short-words-plan-2026-12-28.md](training-short-words-plan-2026-12-28.md). Public recordings only, women / men apart. The page's own chain (real pitch worker with the released network and voice detector, real hook, `sentence()` of [src/training/mic.js](../src/training/mic.js)) on a clock of its own, in Node: **no microphone, no loudspeaker, no browser, no phone; nobody who practises.** Scripts: `scripts/training/short-words/`.

## In short

- **With 2 s of rest** (the drawn screens): with rests up to 1.3 s nothing was cut. With rests of 1.3 to 1.8 s 6 of 138 turns of women and 8 of 196 of men were over before the third thing was. The limit was missed for men with words, for women and men with phrases, for women with creaky ends and soft voices.
- **With 2.5 s none was cut** (0 of 138, 0 of 196). The page answers 2.5 to 2.6 s after the last sound, never later than 2.9 s when it is still afterwards. That is now `SEVERAL_PAUSE_S`, for `sentence({ voiceS: Infinity, restS: SEVERAL_PAUSE_S, maxS: 15 })`; everything else waits as long as before.
- **The first sound:** .5 s of sound is kept before the first voice instead of .4 (`EDGE_S`). Words that begin without voice lost up to .07 s of it. This one is for every turn of Training; no pitch, level or length of voice in a take changes by it.
- **"Mm-hm" said quietly is not heard at all.** Quiet room, first item: heard in 1 of 30 turns of women and 5 of 25 of men. Said at an ordinary loudness in a still room: 163 of 163. The words on the screen should not begin with it.
- **A noise after the last word holds the turn open** as long as the voice detector takes it for a voice: breathing, a sip, creaking wood, a cough. It is over 2.5 s after the noise, never more than 6.4 s after the last word. So a "Done" belongs on the screen.
- **One word as an answer** often has less than the .5 s of voice below which the page says it heard nothing: 12 of 35. With .3 s it is 3 of 35.
- **The next question** in free talk (2 s of rest, 6 s of voice) comes when it should, but in one case of ten a voice is less than 1.5 s old, mostly because the person begins again in that very moment.

## 1. Three things in one go

Score people: 34 women, 42 men without the hums; the same people come in several sets and rooms, so the turns are not independent. Rests between the things: .3-.8, .8-1.3, 1.3-1.8 s, and in **own** the rests people made themselves (.10 / .26 / .47 s). "Was" is the rule of the drawn screens, 2 s and .4 s, on the same turns.

| | people | turns | cut, rests to 1.3 s | cut, 1.3-1.8 s (was) | begins late (was) | all three heard | answer after, middle and 95 of 100 (was, middle) |
|---|---|---|---|---|---|---|---|
| words | 9 / 16 | 108 / 192 | 0 / 0 | 0 of 36 (0) / 0 of 64 (6) | 0 (0) / 0 (3) | all / all | 2.56, 2.61 (2.06) / 2.53, 2.60 (2.03) s |
| short: letters, digits | 9 / 12 | 106 / 144 | 0 / 0 | 0 of 36 (0) / 0 of 48 (0) | 0 (0) / 1 (1) | all / all but 1 | 2.57, 2.63 (2.07) / 2.57, 2.63 (2.07) |
| own rests | 3 / 10 | 10 / 24 | 0 / 0 | - | 0 / 0 | all / all | 2.59, 2.60 (2.09) / 2.52, 2.58 (2.02) |
| phrases | 21 / 28 | 125 / 168 | 0 / 0 | 0 of 42 (2) / 0 of 56 (2) | 1 (1) / 0 (0) | all / all | 2.54, 2.59 (2.04) / 2.51, 2.59 (2.01) |
| creaky ends | 3 / 3 | 36 / 36 | 0 / 0 | 0 of 12 (2) / 0 of 12 (0) | 0 / 0 | all / all | 2.50, 2.74 (2.00) / 2.50, 2.88 (2.00) |
| soft voices | 6 / 8 | 36 / 48 | 0 / 0 | 0 of 12 (2) / 0 of 16 (0) | 0 / 0 | all / all | 2.56, 2.60 (2.06) / 2.55, 2.63 (2.05) |
| hums | 24 / 31 | 144 / 182 | 0 / 0 (1) | 0 of 48 (2) / 0 of 61 (0) | 29 (29) / 26 (29) | 115 / 157 | 2.54, 2.61 (2.04) / 2.48, 2.60 (1.98) |

Against the plan, per room (still, desk, loud, quiet), women and men each:

| | held | missed |
|---|---|---|
| W1, W2 cut | everywhere | - |
| W3 begins late, at most 1 % | everywhere but | women, phrases, quiet: 1 of 29 (.1 s of the first sound); men, short, quiet: 1 of 36 (the first letter was not heard); hums, quiet: 29 of 30 and 21 of 25; hums, men, loud: 5 of 48 |
| W4 ends early, W6 .5 s of voice, W7 over within 3 s, W8 never over | everywhere, 0 misses | - |
| W5 all heard, 98 %, quiet and loud 95 % | everywhere but | hums, quiet: 1 of 30 and 5 of 25; hums, men, loud: 43 of 48 |

Items that begin without voice ("s", "k", "t") are as good as the others: 0 of 227 turns late or unheard. A page that begins to listen only .1 s before the first sound does as well.

**Why 1.3 s was not simply 2 s:** a last "t" and a first "s" have no voice, so the page counts a rest longer than the silence is: .03 s in the middle, .3 s for one rest in twenty. With 2 s a silence of 1.8 s would end the turn in 0 to 13 of 100 rests, one of 2 s in 38 to 76. With 2.5 s the same holds for silences of 2.3 and 2.5 s: **who rests longer than about 2.2 s between two things is cut now and then**, and from 2.5 s on mostly. That was worked out from the rests above; section 8 played it.

**Not chosen:** letting the page count what it has heard (over 1.1 s after the third thing). On the look half it answers 1.2 s after the last word instead of 2.6 and noises afterwards hold it open less; but it cuts more turns with hums, and a cough before the first word is counted as a thing: one turn in five was not whole. Not counted on the score half.

## 2. "Mm-hm"

These hums are **made**, not recorded: two closed-mouth sounds with a breath between, from the person's own m, n and ng, 3 to 10 dB softer than their words. First item heard: still 72 of 72 / 91 of 91, desk 27 of 27 / 18 of 18, loud 15 of 15 / 43 of 48, quiet 1 of 30 / 5 of 25. The words of the same people in the same quiet room are all heard. The hum stands about 20 dB over the noise there, anybody would hear it; the voice detector gives it .3 to .45, a voice begins at .55, and without a voice the page draws no pitch. The earlier detector, which runs beside it, had a pitch in all 51 unheard hums of the look half; whether that could be used without letting fans in was not looked at.

What it does to a turn: the first "Mm-hm" is missing from the take, from its sound and from the chart, and nothing says so, since the two others have voice enough.

## 3. Noises

Three words, then .2-1.5 s later a noise from ESC-50 (score half, still room, women and men together). Over within 3 s of the last **word**; the limit is 90 %:

| | n | 2.5 s | 2 s |
|---|---|---|---|
| keys | 28 | 96 % | 100 % |
| mouse | 27 | **89 %** | 93 % |
| steps | 28 | **82 %** | **89 %** |
| breathing | 28 | **75 %** | **86 %** |
| a sip | 28 | **46 %** | **57 %** |
| creaking wood | 28 | **29 %** | **36 %** |

After a cough (27) the turn is over within 3 s of the **cough's** end every time, and so it is after all the others: a noise puts the end off, it does not keep the turn for ever (latest 6.4 s after the last word). None of these turns lost a word.

A noise before the first word (.3-1.8 s before it): all three words were in one turn after breathing 27 of 27, coughing 27 of 27, wood 26 of 27 (limit 95 %, held). Neither a cough nor wood was kept as if it had been the words. (On the look half: one cough of 24, one creak of 27.)

## 4. Answers (`maxS: 20`, 2 s of rest)

One phrase, three things with a comma's rests, with thinking (.8-1.6 s), and what Icelanders say in one go in a conversation (2 women, 2 men): cut 0 of 162 / 0 of 156, over within 3 s all of them. These stay at 2 s.

One word, and how often it has enough voice (limit 95 %):

| at least | women, n 16 | men, n 19 | a cough alone has as much | creaking wood |
|---|---|---|---|---|
| .5 s (now) | **10** | **13** | 56 % | 7 % |
| .3 s | **14** | 18 (94.7 %, **missed** by a hair) | 78 % | 7 % |
| .2 s | 16 | 19 | 85 % | 7 % |

.3 s is what the plan counted: missed for both. .2 s would hold, and lets in 85 of 100 coughs; but .5 s lets in 56 of 100 already. What a least costs is one more "say it again", what it saves is a cough taken for an answer.

## 5. The next question in free talk

2 s of rest and 6 s of voice since the last one; Praat says where a voice is.

| | questions | a voice less than 1.5 s before (at most 2 %) | of these: just begun again (.4 s) | the person goes on within .7 s | a long rest brings one within 2.6 s (at least 95 %) |
|---|---|---|---|---|---|
| reading, women / men | 55 / 54 | **10 / 3** | 7 / 0 | 38 / 26 % | 25 of 25 / 36 of 36 |
| conversation, women / men | 18 / 17 | **1** / 0 | 1 / 0 | 33 / 12 % | 5 of 5 / 12 of 12 |

Missed, and no rest mends it: with 2.5 s it was 0 to 6 % on the look half, and then the question comes too late after a quarter to a half of the rests. One person in three goes on by themselves just when it appears. So the question may only stand there: no sound, nothing that asks for an answer now, and it should not take away what stood there before.

## 6. What the sets are, and what they are not

- Single words are Norwegian (NST, close microphone, no sound over 7 kHz), phrases also American (HINT sentences) and English read at home, soft voices from AVID, conversation Icelandic. **Nobody on this disk says English single words one by one**; "See", "Key", "Week" are stood in for by "sikt", "Kine", "men" and spelled letters.
- The rests are put in, but for **own** and the conversation. How long people rest who listen to each word first is not known.
- The first sets had breaths and clicks among the words (amendments 1 to 3). Left out in the end, by a rule made before the score half was read: 5 pieces of score people (52 turns) and 10 of look people (147 turns), 12 dB softer than the rest of their recording or with another text. It does not flatter the page: with the soft pieces put back, 43 more turns of the score half, none is cut, late or unheard.
- The other things "quiet" does (a hand before the mouth, a whisper) are not in it.
- The take of a turn begins early enough now, but the play buttons start .15 s before the first **pitch**: of these turns 9 % (words), 12 % (phrases) and 18 % (soft voices) lose the beginning of their first sound when they are played, 0 to 1 % from .4 s before it (hums 3 %). Changed the same morning: every sound of Training starts .4 s before its first pitch now (`startOf` in `player.js`).

## 7. To run it again

`make.py` makes the sounds (they are not kept), `../first-visit/log.mjs` the network's readings, `turns.mjs --half=score|look [--rule=rest:2 --edge=-.1]` counts; the latter is the rule as it was. The changed module gives the same 2,015 decisions on the score half as the candidate that was counted.

## 8. A second count (the same morning, somebody else, their own code)

It gives the figures of sections 1 to 5 again; 55 streams made and heard anew gave the same messages. New:

- **Longer rests, played.** 702 turns of 117 people with 1.8 to 3.2 s between two things, still room and desk. Cut with 2.5 s, women / men:

| rest | without a breath | with a breath in it |
|---|---|---|
| 1.8-2.2 s | 2 of 57 / 3 of 60 | 1 of 57 / 1 of 60 |
| 2.2-2.6 | 33 of 57 / 37 of 60 | 30 of 57 / 37 of 60 |
| 2.6-3.2 | 57 of 57 / 60 of 60 | 57 of 57 / 59 of 60 |

  A breath is heard as a voice in one rest of five, so it does not hold a turn open. Up to 2.1 s one rest is safe (1 of 354 passes 2.5 s without a voice). **Where the page itself says "stop, breathe in, and go on" 2.5 s are too short:** 3 s cut 3 of 468 turns up to 2.6 s and 162 of 234 beyond, 3.5 s cut 3 of all 702.
- **Who answers at once is not heard from the beginning.** The page listens from .5 s after its own sound has ended. Less than half of the first thing is left, women / men, when somebody begins .2 s too early: one-syllable words 25 / 18 %, words 4 / 4; .3 s: 87 / 92, 40 / 24; .4 s: 100 / 99, 60 / 62, and nothing at all of 67 / 66 % of the one-syllable words. Phrases hardly suffer (6 / 7 % at .4 s). How soon people begin nobody knows.
- **A quiet voice at a webcam** (about -44 dBFS, the noise 12 dB under it): 230 turns of 55 / 60 people, none cut, everything heard.
