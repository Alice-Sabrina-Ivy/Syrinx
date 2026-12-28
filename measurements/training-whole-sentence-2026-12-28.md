# Training: when a drawn sentence is whole. A number for each sentence helps; a laugh or a cough still fools it (result, 2026-12-28)

Plan, committed before anything was counted, with seven additions: [training-whole-sentence-plan-2026-12-28.md](training-whole-sentence-plan-2026-12-28.md). Public recordings only, women / men apart. The page's own chain (real pitch worker with the released networks, real hook, the page's ear, `createEar` of [src/training/mic.js](../src/training/mic.js)) in Node: **no microphone, no loudspeaker, no browser, no phone; nobody who practises.** Scripts: `scripts/training/whole-sentence/`. **No screen uses any of this, but for the rule against a cough (end of section 5).** A second person counted the first sayings again with a counter of their own and put sentences together as they may go at home (section 5).

## In short

What goes wrong, today and with the new rule alike:

- **Half a sentence passes as whole as soon as anything else in the turn has a voice.** Half and then a laugh: 25 of 26 / 19 of 26. Half and .3 to .6 s more voice, an "um" or a false start: 54 / 46 %. The good figures below hold for somebody who breaks off and is silent. So the page must not promise that it notices a half, and people have to hear their sentence, and be able to say it again, before it becomes their "Before".
- **A cough before the sentence ends the turn before anybody has begun:** 74 / 79 % where they take 1.8 s or more to begin, and the page then says that it heard nothing, or only a part. **The first visit did it, too** (66 / 67 %; repaired on 2026-12-28, 5.7 / **20.9** % on other people, end of section 5). New: what has less voice than .4 of the sentence's number is forgotten and the page listens on. On other people that leaves 0 of 35 / **13 of 43** (limit 10 %: missed for men; which cough somebody got was a draw among 16 recordings). A laugh before it still ends the turn in 17 of 29 / 22 of 42.
- **Limits missed on the score half:** voices 15 dB softer (5.6 % asked again, limit 5), men answered later than 2 s (7.3 %, limit 5), men cut at a long breath (5.1 %, limit 5), one sentence of 88 cut at a desk (women, limit 1 %), an answer within 1.5 s (27 / 36 % later; today 9 / 10, limit 5).
- **About every third whole sentence is answered after 1.9 s instead of 1.2 s;** 12 of 176 people wait like that after every sentence. What this buys, that a long breath does not end the turn, is there only if people who practise breathe longer than readers do: the long breaths were put in, no reader made one (0 of 1,352 rested 1.1 s).
- **Whispered sentences** (made) are called only a part in 7 of 26 / 12 of 26.

What works, for a sentence said without any of that:

- **A number that goes with the sentence**, how much voice two machine voices need for it (tenths of a second, one number a line). It explains 45 % of the differences between what people need, syllables or the dictionary's sounds 27 to 30 %. How fast somebody talks it cannot know.
- **First saying:** asked again under .775 of that number. A whole sentence is asked for again in **1.9 / 2.3 %** (today's 1.9 s: 4.5 / 4.4 %), a half with silence after it passes in **6.8 / 4.5 %** (today **12.3** / 8.3 %, limit 10: missed).
- **Today's rule leans on the sentence:** of the fifth with the least voice 15 % of the whole ones are asked again, of the fifth with the most voice 27 % of the halves pass. With the number 2 to 3 and 5 %.
- **When it is over:** a rest of 1.1 s once there was as much voice as the machine voices need, else 1.8 s (not 2). A long breath at the comma, 1.1 to 1.8 s, then ends the turn in 4.4 / **5.1 %** instead of 20 / 18 %.
- **From the second saying on** the person's own first one counts, as now: a part under .75 of it. New: over from .85 of it.
- **Two steps off the plan**, both written down before the score half was read: by the letter of its choosing rule the winner was the number of syllables together with the person's two earlier sentences, which a visit does not have (section 4); and the rest of 1.8 s was not among the plan's two (2 and 1.75), but added after the look half had shown that neither holds.

## 1. How well does a number foretell the voice of real people?

720 sentences of 106 women and 108 men (look) and 632 of 70 and 106 (score), 10 to 14 syllables, read once each at home. In the middle 2.7 s of voice (90 of 100: 1.9 to 3.8 s), .22 s a syllable. Spread of ln(voice / number), look / score:

| number of the sentence | in all | between people | within one person |
|---|---|---|---|
| none | .199 / .201 | .120 / .125 | .159 / .157 |
| syllables | .170 / .171 | .117 / .112 | .123 / .129 |
| its sounds, by the dictionary | .167 / .168 | .108 / .113 | .127 / .124 |
| **two machine voices** | **.147 / .149** | .108 / .114 | **.100 / .096** |

People need 1.1 times the machine voices' time. The dictionary is no better than counting syllables. What is left is the person as much as chance: two sentences said before would take a good part of it away (section 4).

A half (broken off at the softest moment between 50 and 60 % of the voice) has .53 of the whole one's voice as the page counts it: the detector holds on a little.

## 2. Limits

Score half, counted once: 176 people no network was trained with (12 of them were read once before, for the 1.9 s). Whole sentences in a still room and in one other room each.

| | limit | **chosen** (.70, .90 of 1.1 x the number, 1.8 s) | today (1.9 s, 2 s) |
|---|---|---|---|
| **H1** whole, asked again, n 470 / 794 | 5 | 1.9 / 2.3 | 4.5 / 4.4 |
| **H2** the fastest fifth of the people, n 254 | 10 | 7.1 | **11.4** |
| 15 dB softer, n 233 | 5 | **5.6** | **8.6** |
| ends in creak, n 27 | 5 | 0 | 0 |
| the fifth of the sentences with the least voice, n 338 | 5 | 2.4 | **15.4** |
| with the most, n 264 | 5 | 2.7 | 0 |
| **H3** people asked in more than one of four, n 136 | 5 | 2.9 | 4.4 |
| **P1** half, passes, n 235 / 397 | 10 | 6.8 / 4.5 | **12.3** / 8.3 |
| **P2** the slowest fifth, n 127 | 20 | 17.3 | **23.6** |
| the sentences with the most voice, n 132 | 10 | 5.3 | **27.3** |
| **C1** cut as they read it: still, desk, loud, 15 dB softer | 1 | .4, **1.1**, 0, 0 / .3, 0, 0, 0 | the same |
| **C2** cut at a rest of .7-1.1 s, n 122 / 220 | 1 | .8 / 0 | .8 / **1.8** |
| of 1.1-1.8 s, n 137 / 234 | 5 | 4.4 / **5.1** | **20.4 / 17.9** |
| **W1** answer later than 2 s, n 468 / 793 | 5 | 3.8 / **7.3** | 4.3 / 4.4 |
| **W2** later than 1.5 s | 5, or no more than today | **27.4 / 35.8** | **9.2 / 9.8** |

People drawn anew (90 of 100): whole asked again .4 to 4.1 / 1.3 to 3.6 % against 2.4 to 6.8 / 2.5 to 6.8 today; halves 3.7 to 10.4 / 2.3 to 7.2 against 9.1 to 16.4 / 5.6 to 11.2. The answer comes after 1.23 / 1.30 s in the middle (today 1.20 / 1.21), 95 of 100 within 1.96 / 2.05.

Other candidates, same half: syllables, .70: asked again 2.8 / 3.4 %, halves 8.5 / 8.6, but the least voice 7.4, the most 16.7 and the softer ones 6.4 (three limits missed).

**The 535 sentences of the phrase list are more alike than these** (machine voices 2.1 to 2.8 s for 90 of 100). With the readers' sentences weighed like the list: asked again 2.3 / 2.1 % (today 3.6 / 3.6), halves pass 6.6 / 4.1 (today **10.1** / 6.0). So one lower limit of 1.9 s for all would nearly do for the list as it is; the number is what keeps it right for its shortest and longest sentences, and for new ones.

Not in the limits: who breaks off at a rest of their own passes in 14.3 / 11.5 %, and where more than half of the voice lay before that rest in 33 / 20 % (n 21 / 54). Two thirds of a sentence pass in 41 / 35 %. In the list 46 of 298 sentences with a comma have over .6 of their voice before it: whoever stops there is often taken to be done.

## 3. When it is over: patient or prompt

The same lower limit, two ways to end the turn (score):

| | over after 1.1 s from | else after | cut at a rest of 1.1-1.8 s | later than 1.5 s | later than 2 s |
|---|---|---|---|---|---|
| **chosen: patient** | .90 | 1.8 s | 4.4 / 5.1 % | 27 / 36 % | 3.8 / 7.3 % |
| prompt | .75 | 2 s | 11.7 / 9.4 | 8 / 11 | 3.2 / 4.9 |
| today | 1.9 s | 2 s | 20.4 / 17.9 | 9 / 10 | 4.3 / 4.4 |

The plan put a cut before an answer that comes late, so the patient one is the choice. The rests were put in; the readers' own: over .7 s in 4 of 1,352 sentences, over 1.1 s in none. Whether people who practise, and are told to breathe at a comma, do it more often nobody has measured. Both work with the number in the list. The second counter would begin with the prompt one, until real beginners show long breaths: with the patient one 119 of 176 people wait over 1.5 s at least once and 12 every time, today 58 and 1. Of the 18 sentences that are still cut at such a breath 10 then pass as whole and 8 are called a part. The choice of the plan stands here, because changing it now would be choosing on the score half.

## 4. The person's own

- **Later sayings** (same words louder, higher, lower, softer: 243 pairs of 24 people, 206 of 18): under .75 of the first one .8 / 0 and 0 / 1.4 %, half of them passes .8 / 0 and 0 / 0 %: held. .75 stays.
- A changed voice needs hardly more or less voice than the usual one: high 1.01 / 1.02 times in the middle, low 1.09 / 1.08, loud 1.03 / 1.08, soft (AVID) 1.02 / .96.
- **Over from .85 of one's own**, else after 1.8 s: later than 2 s 1.6 / 0 %, than 1.5 s 8.9 / 4.2 %. A long breath at the comma (made up from two sets) ends it in **7.2 / 5.4 %** (limit 5: missed; look half 2.0 / 4.2).
- **What remembering would bring:** with two earlier sentences of the same person the number becomes theirs. Asked again .9 / 2.0 %, halves pass 2.1 / 1.3 %, the slowest fifth 1.6 instead of 17.3 %. Not taken: a visit has one drawn sentence, so it would have to be kept from day to day, and these readers' sentences come from one sitting. It would be the next step if the page still says "only a part" to the wrong people.

## 5. Counted a second time, and as it may go at home

The second counter wrote their own from the plan's text: every figure of the first sayings that was counted again is the same to the digit, and so is the choice of .70 on the look half. Not counted again: the later sayings, and what remembering would bring.

52 readers of the score half (26 / 26), their own sentences put together as somebody at home might say them; still room or webcam:

| | with the number | today's rule |
|---|---|---|
| half a sentence, then a laugh: taken as whole | **25 of 26 / 19 of 26** | 25 / 19 |
| a cough, 1.8 s or more, the sentence: over before they begin | **26 of 28** | 26 of 28 |
| a whole sentence called a part: after an "um" | 0 / 0 | 0 / 0 |
| after a false start | 0 / 0 | 0 / 1 |
| in two halves with a breath of .6 to 1.8 s | 0 / 0 | 1 / 1 |
| dying away, 18 dB softer at its end | 0 / 2 | 2 / 1 |
| light and breathy (made) | 0 / 1 | 3 / 1 |
| whispered (made) | 7 / 12 | 6 / 14 |

**Nobody has begun yet** (addition 6). What ends with less voice than `b` of the sentence's number was no turn: it is forgotten, nothing is said, the page listens on. Chosen on 60 / 60 people of the look half, `b` = .4; counted once on 44 / 60 of the score half who are not among the 52, with other recordings of coughs, 1.8 s or more before the sentence:

| women / men | without | **.4 of the number** | the first visit's 1.9 s, without | with .86 s |
|---|---|---|---|---|
| **B1** cough: over before they begin (limit 10), n 35 / 43 | 74.3 / 79.1 | 0 / **30.2** | 65.7 / 67.4 | 5.7 / **20.9** |
| the same, look half, n 43 / 48 | 90.7 / 95.8 | 7.0 / **16.7** | 83.7 / 91.7 | 9.3 / **20.8** |
| a laugh, n 29 / 42 | 93.1 / 92.9 | 58.6 / 52.4 | 93.1 / 85.7 | 62.1 / 59.5 |
| **B2** a half is forgotten without a word (5), n 235 / 397 | - | 3.4 / 3.0 | - | 1.3 / 3.3 |
| **B3** a whole one is forgotten (.5), first and later sayings, n 652 / 1,061 | - | 0 / 0 | - | 0 / 0 |
| **B4** the sentence after a cough is called a part (5), together | 7.3 | 2.2 | **17.6** | **7.5** |

**B1 is missed for men.** On the look half only .5 held it, and .5 forgets 17 / 23 % of the halves: some coughs have as much voice as half a sentence. The .4 is in the list's rule all the same, because it takes more than three of four such coughs away (60 of 78 without it, 13 with it); the price is that three halves in 100 get no answer, and the line for somebody who is not heard has to come then.

**The first visit has the rule since the afternoon of 2026-12-28**, with .86 s (`BEGUN_S` in [mic.js](../src/training/mic.js)) and once (addition 7 of the plan), as long as the page has not asked again: somebody who is hardly heard is told so from the second time on. On the kept answers of both halves once a turn, twice, and without a bound give the same figures to the last digit: no cough and no laugh here was forgotten twice. So the last column of the table is what it does, and **B1 stays missed for men (20.9 %, limit 10) and B4 (7.5 %, limit 5)**; a laugh still ends the turn in more than half. Where only the first words are asked for, the share is the same (.43 s), and it helps less: a cough still ends 48.6 / 53.5 % of those turns (without the rule 71.4 / 72.1; look half 27.9 / 68.8 for 83.7 / 91.7).

**What it costs somebody of whom hardly anything is heard** (under .86 s of voice in the whole sentence: 0 of 1,713 whole sentences of the score half, but 10 of 36 pairs of really whispered pieces and 2 of 52 made whispers). Before, the page said "I didn't hear you" or "only a part" 1.5 to 2.2 s after them; now "I haven't heard the sentence yet. It is your turn." 6 s after them, the first time only. From .5 s of voice on, their second try used to be taken for the sentence, often without one value of pitch in it; now it is not, unless they press Done, and after the fourth try the page stops and asks for the microphone. (The first version of the rule let a noise go in every turn after "only a part", which made that six tries and up to a minute, and lost what had been let go when Done came later: found by two reviewers, repaired the same afternoon.)

## 6. What is in the list, and how to use it

Every line of `say`, `open` and `ends` carries the machine voices' number in tenths. `whole.js` beside it turns it into what `sentence()` and `useSentence()` ask for: `least` .775 x it, `voiceS` .995 x it, `restS` 1.8; after the first saying .75 and .85 of the person's own; and `begunS` .4 x it (.4 of the person's own), under which a turn that ends was none. (Rounded from .70 and .90 of 1.105 x the number. Two roundings were tried after the count, on both halves: .77 and 1 moves a few more sentences and would have brought the long breath under its limit, 3.6 / 4.3 %; taken was the pair that counts like the rule that was counted, but for one sentence in 470 and one in 397. The table is the counted rule's.) `useSentence()` cannot pass `restS` on yet, and passes the first visit's `begunS` only (`sentence()` takes any). A new sentence has to be spoken into a file once; the tool that writes the list stops without its number. The first visit keeps its sentence, 1.9 s and .75.

## 7. What this cannot tell

People who practise. Speech that is not read. Real broken-off sentences: a last word before a stop is longer than one cut out of the middle, so real halves pass a little more often. Truly soft voices saying a sentence for the first time (here they were turned down, or had a first saying of their own). Creaky ends are 27 pairs of short sentences. Accents are those of Common Voice's readers. Other languages. Real microphones, phones, gain control. Real ums, a real laugh in one's own sentence, and how often any of it happens.

## 8. To run it again

`make.py texts`, `number.mjs`, `make.py people`, then the sets; `../first-visit/log.mjs`; `voices.mjs list`, `speak.ps1`, `make.py machine`, `voices.mjs take`; `count.mjs --half=look foretell right choose ends later`, `--half=score --rule=V,.7,.9,1.8,.75,.85 limits sure`; `make.py cough` and `count.mjs --cough=<set>,<log> begun` for addition 6. The second counter's scripts are not in the repository. The sounds are not kept, the networks' answers are.
