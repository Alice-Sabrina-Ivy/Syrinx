# Training: one short thing at a time. The page hears the end of a word, but it can run ahead of the person (result, 2026-12-28)

Plan, committed before any rule was counted, with four additions: [training-one-at-a-time-plan-2026-12-28.md](training-one-at-a-time-plan-2026-12-28.md). Public recordings only, women / men apart. The page's own chain (real pitch worker with the released network and voice detector, real hook) in Node: **no microphone, no loudspeaker, no browser, no phone; nobody who practises, and nobody who says English single words one by one.** The rule: [src/training/oneAtATime.js](../src/training/oneAtATime.js), **on no screen and in no build**. Scripts: `scripts/training/one-at-a-time/`. A second person counted all of it again with a counter of their own and played runs as they may go at home (section 4).

## In short

What goes wrong:

- **The page can run ahead.** The next words come although these were not said: after an "um" and a second or two of thinking in 52 of 66, after a laugh in the middle of a word in 49 of 72, after a rest of .5 to .9 s inside a phrase in 10 of 72; and a cough by itself is enough in 52 of 127. From then on the page is one ahead, and the sound of one word stands under another. No rule here holds that. **No screen may use this without a way back that is always in sight.** How often it happens in a run nobody knows.
- **Whispered words mostly get no answer:** 59 of 80 (12 people). Nor do many light, breathy ones far from the microphone: 35 of 63 / 22 of 83 (made voices).
- **Limits missed on the score half:** a noise counts as a word: a cough before it in 32 and after it in 23 of 100, creaking wood after it in 29, a sip after it in 11 (limit 10); women's spelled letters without an answer 2 of 80 (limit 2 %); runs played for real agree in 97.8 %, not in 98.
- **The letters look better than they are:** some with hardly any voice had been left out of the sets. With them about 4 in 100 go unanswered, not 2.

What works, for words that are said without any of that:

- **A thing is over .9 s after its last voice, once there was a tenth of a second with a pitch.** The next one comes .94 s after the last sound in the middle and within 1.05 s in 95 of 100.
- **Too early:** 4 of 844 things of women (two women), 0 of 1,060 of men. **Not at all:** 6 and 4, all but two of them in the quiet room. Whole runs of 5 to 8 things without a slip: 95 of 100 / 99 of 100.
- **Whoever gets much softer in the middle of a run taps once,** and is heard from then on (new; before, one run in five needed two taps or more).
- **Each word can be cut out of the one recording**, with its first "s" and its last "t".
- **The next thing must not be shown in advance.** Who goes on by themselves .2-.8 s after the last sound gets one answer for two things (89 to 100 of 100).
- Every small word of the bank, read by two Windows voices, is answered, none inside.
- Three things on one screen, or a tap for each word, are not needed as a rule. A tap always works beside it.

## 1. The rule

| | | why this number (look half) |
|---|---|---|
| rest | .9 s after the last voice (detector or line) | .8 s cut 5 of 248 of men's things with a comma's rest and 3 of 272 of women's, .7 s 1.6 % of all things, .6 s 4.1 % |
| least | .1 s with a pitch (the line's values, not the detector's voice) | .2 s left 19 of 108 spelled letters of women and 9 of 84 of men without an answer. Counting any voice instead lets in 59 of 100 coughs before a word instead of 23 |
| too soft | what stays 15 dB under the middle of the things before, from the third on, is no word | breaths, sips, a chair. 12 dB does the same, but of 140 sentences that people were asked to say softly 5 in 100 lie below that, 2 below 15. **After a tap on something that was passed over for this, loudness decides nothing any more in this run** (addition 4) |
| after a tap | a voice still on its way belongs to the thing before, until .1 s without one | without it 3.9 / 2.5 % of the taps brought an answer besides |

Tried and left out: how much voice the words should have (it answers half-said things later, but keeps no cough away, and with a share that does something 95 of 100 come later than 1.2 s), the person's own pace, and "a voice within .3 s of the answer still belongs to the thing before". The last one held every limit, and only because the plan has nobody begin so soon: with everybody beginning .2-.3 s after the answer 15 of 100 things had none. So **the bank does not have to carry a number for each phrase.**

## 2. The limits, score half, counted once

63 people of the score half; the same people come in several rooms, so the things are not independent. "Sooner" is the next one before the last sound of this one.

| | n (people) | O1 sooner, at most 2 % | O2 after the last sound: 5, 50, 95 of 100 | O3 not within 2.5 s, 2 % (quiet 5) | O5 begins late / ends early / another word in it |
|---|---|---|---|---|---|
| women, still | 211 (29) | 0.9 | .71 .94 1.01 | 0 | 0 / 0 / 0 |
| women, desk | 211 | 0.5 | .73 .96 1.05 | 0.5 | 0 / 0 / 0 |
| women, loud | 211 | 0 | .64 .94 1.01 | 0 | 0 / 0 / 0 |
| women, quiet | 211 | 0.5 | .70 .94 1.00 | 2.4 | 0.5 / 0 / 0 |
| men, still | 265 (34) | 0 | .74 .93 1.00 | 0.4 | 0 / 0 / 0 |
| men, desk | 265 | 0 | .73 .94 1.04 | 0 | 0 / 0 / 0 |
| men, loud | 265 | 0 | .69 .91 1.00 | 0 | 0 / 0 / 0 |
| men, quiet | 265 | 0 | .68 .92 .99 | 1.1 | 0.4 / 0 / 0 |
| words, women / men | 84 (13) / 172 (17) | 0 / 0 | .77 .96 1.00 / .75 .93 1.00 | 1.2 / 1.2 | 0 / 0 |
| letters, digits | 80 (11) / 116 (15) | 0 / 0 | .86 .96 1.04 / .85 .97 1.02 | **2.5** / 1.7 | 0 / 0 |
| phrases | 436 (26) / 460 (26) | 0 / 0 | .69 .94 1.02 / .70 .92 1.03 | 0.7 / 0 | 0.2 / 0 |
| a comma's rest | 232 (29) / 272 (34) | 1.7 / 0 | .69 .94 1.05 / .68 .91 1.01 | 0 / 0 | 0 / 0.4 |
| the rests they made | 52 (13) | 0 | .86 .93 .98 | 0 | 0 |
| soft voices | 164 (14) | 0 | .81 .96 1.02 | 0 | 0 |

**Missed: O3 for women's letters**, 2 of 80, one letter of one woman in two rooms. O6, whole runs in still, desk and loud (at least 85 %): 95.4 % of 87 / 99.0 % of 102.

The four that came too early are things of two women, 3 to 3.7 s long, with a comma's rest of .29 to .42 s. What stands around that rest had no voice for .6 to .7 s more ("Klipp ut", a last syllable that is only breath), so the page heard .9 to 1.1 s without one. What was still said of them then passed for the next thing in three of the four: **one slip makes two.**

O4, an answer that nobody asked for, women and men together (at most 10 % of each kind):

| n 62 each | the noise before the word | after the word | plain rest, before / after |
|---|---|---|---|
| a cough | **32 %** | **23 %** | 32 / 23 |
| creaking wood | 3 | **29** | 6 / 44 |
| a sip | 2 | **11** | 2 / 16 |
| breathing | 0 | 5 | 0 / 6 |
| a mouse | 2 | 2 | 2 / 6 |
| keys, steps | 0, 0 | 0, 2 | 0, 0 / 0, 5 |

Women / men: a cough before 8 of 28 / 12 of 34, after 7 of 28 / 7 of 34; wood after 10 of 28 / 8 of 34; a sip after 3 of 28 / 4 of 34. A noise straight after the word also puts its own answer off: after a cough half of them come later than 1.5 s (latest 5 of 100: 2.8 s, after wood 3.7 s).

**P1, played for real.** 24 runs (177 things) made again with exactly the rests the rule had led to (mostly 1.2 to 3.2 s between two things) and put through the chain: 175 of 179 answers at most .05 s from the counted ones, 97.8 %, **a hair under the 98 that were wanted**. Three came .075 to .1 s later, one was an answer more, in a thing that had been cut in both.

**Softer in the middle of a run** (addition 4: chosen on the look half, counted once on the score half; a person's usual run for three things, then their quiet one). Things without an answer, and runs in which more than one tap was needed for them (at most 5 %), women / men:

| softer by | before: things, runs with two taps or more | now |
|---|---|---|
| 10 dB | 1 of 206 / 0 of 262, 0 / 0 % | the same |
| 12 dB | 6 / 9, 3.4 / 2.9 % | 5 / 7, 0 / 0 % |
| 15 dB | 31 / 32, **20.7 / 20.6 %** | 24 / 24, 0 / 0 % |

So whoever goes on 15 dB softer still taps once in 24 of 29 / 24 of 34 runs. Of the 2,998 things of all sets not one is answered at another moment than before. 20 dB instead of 15 would have let in creaking wood before the word in 12 instead of 6 of 100 and a sip after it in 14 instead of 6, no such rule at all 12 and 22 (look half).

**Is the scorer right?** Four checks. On the look half all hold. On the score half one fails: of 59 words emptied of their voice 58 were found as unanswered; before the other one stands a stray voiced moment of the room, .7 s earlier, which got the answer.

## 3. What a person meets, besides

- **Said twice:** a second time up to .7 s after the first is one thing (2 of 40 are not), at .7-.9 s 7 of 18 are not; from .9 s on it is taken for the next thing, always.
- **A false start** and then the whole thing, up to .8 s later: 5 of 126 cut.
- **A hesitation inside** ("Oh … okay"): .5-.7 s 2 of 33 cut, .7-.9 s 14 of 53, .9-1.1 s 37 of 39.
- **Who begins at once:** with everybody starting .1-.2 s after the answer nothing gets worse (look half).
- **A tap** .1 s before to .5 s after the last sound: an answer besides in 0 of 840 / 1 of 1,060; a piece begins late or has some of another word in it in 0.8 / 0.4 %.
- **Very soft words** are passed over from the third on; a tap keeps their sound, and from that tap on they are answered.

## 4. Counted a second time, and as it may go at home

The second counter wrote its own rule and scorer from the plan's text: the same figures (4 to 6 of 844 too early, by how the reading times fall). 28 streams made anew and sent through the chain gave the same answers to the last digit. On the score half .8 s of rest would again have cut women's commas (6 to 7 of 232).

36 people (18 / 18) in a still room and at a webcam, their own pieces put together the way somebody at home might say them. The "um" is made from their own voice, laughter and coughs are other people's (ESC-50):

| | the next words come before these were said, women / men |
|---|---|
| "um", then .95 to 1.8 s of thinking | **26 of 32 / 26 of 34** |
| the same, .15 to .6 s | 0 / 0 |
| half the word, a laugh, then the word | **25 of 36 / 24 of 36** |
| a rest of .5 to .9 s inside | 4 of 36 / 6 of 36 |
| a word said twice, .4 to .9 s apart | 2 of 36 / 7 of 36 |
| a laugh after the word | 0 / 0; but the answer comes after 3 s in the middle, and 0 of 36 / 5 of 36 bring one too many |

- **What a way back can do.** Where the page had run ahead after an "um" or a laugh, the word itself still got a whole mark of its own in 97 of 101. So whoever taps back before they have finished the word need not say it again; whoever taps later does, for the mark has gone to the next words. After a rest inside a phrase only its second half has a mark.
- **A cough by itself** has enough in 24 of 65 (look) and 28 of 62 (score). In section 2 it is 32 of 100 because the word came .4 to 1.5 s after it, and many coughs melted into the word. There are at most 16 recordings of it a half, and as few of wood and of sips.
- **Creaky words** (AVID, 20 people): 152 of 152 answered, after .98 s in the middle. Only 7 of them were creaky for more than .4 of their length.
- **Real whispers** (EARS, 12 people): no answer in 19 of 38 / 40 of 42. Counting any voice instead of a pitch leaves 26 of 80, but then a cough has enough in 78 of 100.
- **Light and breathy** (made, 4 semitones up): a still room, 8 dB softer: 0 of 146 without an answer; at arm's length with noise, 18 dB under the usual: 35 of 63 / 22 of 83.
- **Left out by the maker of the sets** for too little voice: 26 of 555 spelled letters and 9 words and phrases. 17 of these 35 get no answer, 11 of them letters.
- Waiting longer while less voice than expected was heard had been dropped on sets without any "um". It could help at most 25 of these 66: a plan of its own, if somebody wants it.
- The score half's people had been counted the evening before with another rule ([short words](training-short-words-2026-12-28.md)). Whether that matters nobody has measured.

## 5. The bank

David and Zira read 735 short ones and 204 beginnings into files; later, when the list had grown, all 1,068 of them once more, with the same result. That compares phrases with each other and says nothing about people. No phrase is without an answer, none is answered inside.

- **Least voice with a pitch** (.17 to .2 s in the thinner of the two): "Eight?", "Soaked.", "Beach?", "Both.", "Bye!", "Soup?", "Toast?", "Hot?", "Soap?". Real people's spelled letters go down to .1 s (2 to 5 of 100), and in the quiet room some have none. These words are the first to go unanswered when somebody speaks softly.
- **Longest rest inside:** "One tomato. All summer." .82 s, the only one with a full stop in the middle: it has a comma now. The next ones are ".., thanks." and three things in a row ("Keys, phone, wallet.") with .5 to .55 s; a comma takes .4 s in the middle.
- "Mm-hm" is not in these sets; that it is not heard when said quietly is known ([short words](training-short-words-2026-12-28.md), section 2).

## 6. What is not known

- **How soon people begin to say the next thing** is a guess in the plan (.3 to 2.5 s), and so are the comma's rests (.12 to .5 s) in the women's and men's own pieces put together; only "the rests they made" are real ones (13 people).
- How often somebody at home says "um", laughs, coughs, sips or shifts a chair within a run. The figures above are per noise, not per run.
- How loudness changes within a run when somebody practises: the pieces were only up to 3 dB louder or softer than the person's usual, which is what readers do (5 of 100 are 3 to 7 dB under their middle).
- Real ums, a real laugh in one's own word, English single words, people who practise, real microphones, phones, noise suppression.

## 7. To run it again

`make.py run soft before after again` makes the sounds (they are not kept), `../first-visit/log.mjs` the chain's messages, `run.mjs --half=score --rules=page` counts, `run.mjs --starts=` and `make.py played --starts=` with `--as-is --same=` is P1, `--softer` the person who gets softer, `bank.mjs` the phrases. The second counter's scripts are not in the repository.
