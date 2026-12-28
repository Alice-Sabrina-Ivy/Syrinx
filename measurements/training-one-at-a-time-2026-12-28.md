# Training: one short thing at a time works with a rest of .9 s; a cough can pass for a word (result, 2026-12-28)

Plan, committed before any rule was counted, with three amendments, all made on the "look" people: [training-one-at-a-time-plan-2026-12-28.md](training-one-at-a-time-plan-2026-12-28.md). Public recordings only, women / men apart. The page's own chain (real pitch worker with the released network and voice detector, real hook) in Node: **no microphone, no loudspeaker, no browser, no phone; nobody who practises, and nobody who says English single words one by one.** The rule: [src/training/oneAtATime.js](../src/training/oneAtATime.js), **on no screen and in no build**. Scripts: `scripts/training/one-at-a-time/`.

## In short

- **A thing is over .9 s after its last voice, once there was a tenth of a second with a pitch.** The next one comes .94 s after the last sound in the middle and within 1.05 s in 95 of 100.
- **Too early:** 4 of 844 things of women, 0 of 1,060 of men. **Not at all:** 6 and 4, all but two of them in the quiet room. Whole runs of 5 to 8 things without a slip: 95 of 100 / 99 of 100.
- **A cough counts as a word** in 32 of 100 when it comes before the word, in 23 of 100 after it; creaking wood after a word in 29. That limit (10) is missed and no rule here holds it. The screen needs a way back.
- **Each word can be cut out of the one recording**, with its first "s" and its last "t".
- **The next thing must not be shown in advance.** Who goes on by themselves .2-.8 s after the last sound gets one answer for two things (89 to 100 of 100).
- All 939 phrases of the bank, read by two Windows voices, are answered, none inside.
- Three things on one screen, or a tap for each word, are not needed as a rule. A tap always works beside it.

## 1. The rule

| | | why this number (look half) |
|---|---|---|
| rest | .9 s after the last voice (detector or line) | .8 s cut 5 of 248 of men's things with a comma's rest and 3 of 272 of women's, .7 s 1.6 % of all things, .6 s 4.1 % |
| least | .1 s with a pitch (the line's values, not the detector's voice) | .2 s left 19 of 108 spelled letters of women and 9 of 84 of men without an answer. Counting any voice instead lets in 59 of 100 coughs before a word instead of 23 |
| too soft | what stays 15 dB under the middle of the things before, from the third on, is no word | breaths, sips, a chair. 12 dB does the same, but of 140 sentences that people were asked to say softly 5 in 100 lie below that, 2 below 15 |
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

**Is the scorer right?** Four checks. On the look half all hold. On the score half one fails: of 59 words emptied of their voice 58 were found as unanswered; before the other one stands a stray voiced moment of the room, .7 s earlier, which got the answer.

## 3. What a person meets, besides

- **Said twice:** a second time up to .7 s after the first is one thing (2 of 40 are not), at .7-.9 s 7 of 18 are not; from .9 s on it is taken for the next thing, always.
- **A false start** and then the whole thing, up to .8 s later: 5 of 126 cut.
- **A hesitation inside** ("Oh … okay"): .5-.7 s 2 of 33 cut, .7-.9 s 14 of 53, .9-1.1 s 37 of 39.
- **Who begins at once:** with everybody starting .1-.2 s after the answer nothing gets worse (look half).
- **A tap** .1 s before to .5 s after the last sound: an answer besides in 0 of 840 / 1 of 1,060; a piece begins late or has some of another word in it in 0.8 / 0.4 %.
- **Very soft words** are passed over from the third on; after a tap their sound is kept, and after two taps the page goes along with the new loudness.

## 4. The bank

David and Zira read 735 short ones and 204 beginnings into files. That compares phrases with each other and says nothing about people. No phrase is without an answer, none is answered inside.

- **Least voice with a pitch** (.17 to .2 s in the thinner of the two): "Eight?", "Soaked.", "Beach?", "Both.", "Bye!", "Soup?", "Toast?", "Hot?", "Soap?". Real people's spelled letters go down to .1 s (2 to 5 of 100), and in the quiet room some have none. These words are the first to go unanswered when somebody speaks softly.
- **Longest rest inside:** "One tomato. All summer." .82 s, the only one with a full stop in the middle: it belongs apart or with a comma. The next ones are ".., thanks." and three things in a row ("Keys, phone, wallet.") with .5 to .55 s; a comma takes .4 s in the middle.
- "Mm-hm" is not in these sets; that it is not heard when said quietly is known ([short words](training-short-words-2026-12-28.md), section 2).

## 5. What is not known

- **How soon people begin to say the next thing** is a guess in the plan (.3 to 2.5 s), and so are the comma's rests (.12 to .5 s) in the women's and men's own pieces put together; only "the rests they made" are real ones (13 people).
- How often somebody at home coughs, sips or shifts a chair within a run. The figures above are per noise, not per run.
- How loudness changes within a run when somebody practises: the pieces were only up to 3 dB louder or softer than the person's usual, which is what readers do (5 of 100 are 3 to 7 dB under their middle).
- English single words, people who practise, whispering, real microphones, phones, noise suppression.

## 6. To run it again

`make.py run soft before after again` makes the sounds (they are not kept), `../first-visit/log.mjs` the chain's messages, `run.mjs --half=score --rules=page` counts, `run.mjs --starts=` and `make.py played --starts=` with `--as-is --same=` is P1, `bank.mjs` the phrases.
