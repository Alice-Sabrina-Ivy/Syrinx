# Training: are three short things in one go heard, not cut, and is their end noticed? (plan, 2026-12-28)

**State: scored since; result: [training-short-words-2026-12-28.md](training-short-words-2026-12-28.md).** When this was written nothing had been run through the chain; the sets were made and counted (section 1). The ordinary day (not built yet) lets a person say three words or phrases one after the other in one turn: "See. / Key. / Week.", "See you. / Keep it. / It's easy.", "Mm-hm. / Mm-hm, yeah. / Mm-hm, that works." The drawn screens use `sentence({ voiceS: Infinity, maxS: 15 })` of [src/training/mic.js](../src/training/mic.js): the turn is over 2 s after the last voice (`LONG_PAUSE_S`), and under .5 s of voice in all counts as not heard (`LEAST_S` in `ui/useTurn.js`). Answers of the café kind use the same with `maxS: 20`. In free talk the next question comes after 2 s of rest and 6 s of voice since the last one.

That rule was tried on made-up voices only (a voice is on, then off). Here it meets recordings.

## 1. People and sounds

Open recordings only, no closed set. "Look" = seen while a rule is chosen, "score" = the limits count there; by lot (crc32), women and men each half. Tests only.

| set | what | people: women / men | turns |
|---|---|---|---|
| **words** | single words Norwegians said one by one (NST, close microphone: "sikt", "Kine", "men"), filled up with a letter where somebody has only two; .3-1.5 s each | 24 / 29 | 12 each |
| **short** | letters and digits spelled one by one, .1-.5 s each: as short as "See", "Go" | 22 / 22 | 12 each |
| **own** | one word three times in one go, as they said it, with the rests **they made**: .10 / .24 / .48 s (5, 50, 95 of 100), longest .63 | 19 / 22 | 2 rooms |
| **phrases** | 2-4 words of the Norwegians; HINT sentences of 14 Americans (ALLSSTAR); what home readers (Common Voice, the development people of the resonance study) say between two rests of their own; .6-2.1 s | 48 / 52 | 6 each |
| **creaky** | the Americans' sentences in whose last .3 s a phonetician marked .1 s of creak or more | 7 / 6 | 12 each |
| **soft** | AVID: sentences the person was asked to say softly, as much softer than the usual ones as they were | about 12 / 21 | 6 each |
| **hums** | "mm-hm", "mm-hm" + a word, "mm-hm" + a phrase. **Made**, not recorded: two closed-mouth sounds with a breath between, from the mean spectrum of the same person's m, n, ng; 3-10 dB softer than the words | up to 48 / 52 | 6 each |
| **after** | three words, and .2-1.5 s after the last one a noise: breathing, a cough, creaking wood (a chair), keys, steps, a sip, a mouse (ESC-50, folds 1-4) | the Norwegians | 7 each |
| **before** | breathing, a cough, creaking wood or nothing, and .3-1.8 s later three words | the same | 4 each |
| **answers** | one word; one phrase; word, phrase, word with a comma's rests (.12-.5 s) and with thinking (.8-1.6 s); and what Icelanders say in one go in a conversation (Spjallromur, own rests up to 1.8 s) | all of them | 1 each, 126 / 126 of free talk |
| **talk** | a minute or more of sentences (home readers) and of conversation, rests of .3-5 s between them | 26 / 26 and 5 / 5 | - |

Rests between the items, silence from the last sound of one to the first of the next, drawn: *short* .3-.8, *middle* .8-1.3, *long* 1.3-1.8 s, one turn of each. What people do by themselves when three words stand below each other is in **own**; who listens to each word first will rest longer, up to 1.8 s is the lead's guess.

Rooms: *still* (noise at -70 dBFS, the voice about -34), *desk* (a microphone at a desk: low cut, echo, tail, noise 18-30 dB under), *loud* (noise 12 dB under the voice), *quiet* (15 dB softer in the still room: somebody could hear; only turned down, really soft voices are **soft**).

First and last sound: 20 ms levels within 30 dB of the loud ones and 8 dB over the recording's floor (home readers 32 dB; the Americans: the marks), consonants without voice included.

Chain: the real pitch worker with the released pitch network and voice detector and the real hook (`scripts/training/first-visit/log.mjs`), and then **the real `sentence()`**, fed chunk by chunk and message by message through `voice-preview/bridge.js`, on a clock of its own (`scripts/training/short-words/turns.mjs`). Listening begins .6 s before the first sound. No microphone, no loudspeaker, no browser, no phone.

## 2. Limits

Women and men each, each room, over the three rests together unless it says otherwise.

| | limit |
|---|---|
| W1 over before the last item is over: rests of their own (own); .3-1.3 s; | at most 2 % |
| W2 the same with rests of 1.3-1.8 s | at most 5 % |
| W3 the kept sound begins more than 20 ms after the first sound | at most 1 % |
| W4 the kept sound ends before the last one is over | at most 2 % |
| W5 all three items heard (a voice in each, up to .1 s after it) | at least 98 % still and desk, 95 % quiet and loud |
| W6 .5 s of voice or more in the turn | at least 98 %, 95 % quiet and loud |
| W7 over within 3 s of the last sound (the rule itself takes 2) | at least 95 % |
| W8 not over 5 s after it | at most 1 % |
| N1 with breathing, wood, keys, steps, a sip, a mouse after the last word: over within 3 s of it | at least 90 % each kind, women and men together |
| N2 a cough after it: over within 3 s of the cough's end | at least 90 % |
| N3 a noise before the first word: the turn that has the words has all of them (when the noise counts as a turn of its own and is over before the first word, the page asks again and the next turn counts; a noise that is kept as if it were the words is a miss) | at least 95 % each kind |
| A1 answers, `maxS` 20: one word has .5 s of voice | at least 95 % |
| A2 one phrase, commas, thinking, free talk: over before the end | at most 2 % each |
| A3 the same: over within 3 s | at least 95 % |
| Q1 the next question comes while somebody talks: a voice (Praat) less than 1.5 s before it | at most 2 % of the questions |
| Q2 a rest of 2.6 s or more with 6.5 s of voice since the last question brings one within 2.6 s of the last voice | at least 95 % |

W1-W8 count for words, short, phrases, creaky, soft and hums each; creaky and soft with women and men together where one of them has under 20 turns. W3 and W5 also for the items alone whose first voice comes .08 s or more after their first sound ("See", "Keep").

Reported without a limit: how long after the last sound the page answers (5, 50, 95 of 100); how much voice the page counts; the same turns with listening begun .1 s before the first sound; how often a person goes on within .7 s after a question has come.

Is the scorer right? It has to miss W1 or W2 on **phrases** with the sentence's own rule (1.1 s after 1.9 s of voice); W3 and W4 with every true edge moved by .5 s outward; W5 when the third item's messages are emptied of their voice.

## 3. If a limit is missed

Look at the look half, choose there, count on the score half once. In this order, the first that holds all of W1-W8 on the look half:

1. **A longer rest**: 2.25, 2.5, 2.75 or 3 s instead of 2, for this kind of turn only (the smallest that holds W1 and W2). W7 stays at 3 s.
2. **The page counts what it hears**, since it knows how many things it asked for: P s (1.1, 1.3, 1.5) after the voice once it has heard as many stretches of voice as it asked for, each at least .1 s long, with rests of at least G s (.3, .4, .5) between them; before that R s (2.5, 3, 3.5).
3. **By design, in words for the screen**: a "Done" that is always there, two things instead of three. Counted: the same turns with their first two items only.

If W5 or W6 is missed only for the quiet or the loud room, the rule stays and the screen has to say what helps. If N1, N2 or N3 are missed: a "Done", and what the page keeps of the noise is said here. A1: a smaller least (.3 or .2 s of voice) for answers, the largest of the two that holds; and how often a noise of **before** then counts as an answer.

## 4. What was known when this was written

The page's sentence rule (1.1 s) answered 1.2-1.3 s after the last voice in the middle and within 1.5 s in 79-87 % ([training-first-visit-2026-12-27.md](training-first-visit-2026-12-27.md)); so 2 s should answer at about 2.2 s, and W7 has room. A final "k" and a first "s" add up to .3 s without voice to a rest, so rests near 1.8 s may well be cut: W2 is the likely miss. The Norwegian recordings are a copy without sound over 7 kHz. The sets were looked at as pictures (a few turns), no turn was put through the chain. Not covered: beginners who practise; English single words said one by one (nobody on this disk says them); real hums; real microphones.

## 5. Amendments

1. *(2:00 AM, after 49 of the 212 streams of **words** had been through the chain and 16 of them, look people's, had been read once to try the scorer; no score person was read.)* **The sets had pieces in them that are no words:** breaths, clicks and the noise at the beginning of a recording, brought to the level of a voice. A third of the turns had one, so nothing of that reading counts. Now a piece is one only with .08 s of voice in which Praat's two methods agree, and at most 15 dB under the rest of its recording; a tick or a breath that stands alone before a word is not its first sound, and nothing more than .35 s from any voice belongs to it. Numbers now: words 24 / 29 people, short 20 / 22, own 15 / 18 takes, rests of their own .10 / .26 / .47 s, longest .58. All sets are made anew, all streams run anew. No limit and no rule was touched.
2. *(2:39 AM, after the look half of own, short, phrases and words; no score person was read.)* **A second fault of the sets:** one reader's piece of noise had .08 s in which Praat's two methods agree and stood in four phrase turns. A piece now needs a voice in a quarter of its length, too; turns made before that have such a piece are left out by the scorer (`make.py said`), in both halves alike.
   **What the look half shows of the page's rule:** everything holds but two things. W2, rests of 1.3-1.8 s: cut in 8 % of the turns with phrases and 9 % with words (short items: none); the page counts a rest .03 s longer than its silence in the middle, .3 s longer in one of twenty. So section 3, step 1 is taken as written: 2.25, 2.5, 2.75, 3 s. W3, the first sound: missing by up to .07 s in 3 of 39 turns of men in the quiet room, words that begin without voice; the sound kept before the first voice is .4 s (`EDGE_S`). New, chosen like the rest: **.5 or .6 s, the smaller one that holds W3 in every cell of the look half.** Both are counted on the score half once, together, when all sets are there.
3. *(2:41 AM, before any set was read again.)* The quarter of amendment 2 is taken back: it did not catch that noise (Praat hears a hum in it) and would have thrown out real words with much "s" and "t" in them ("sikt", "utsatt"). What sets the noise apart is its level in its own recording, 14 dB under the speech beside it. So: **a piece is at most 12 dB under the rest of its recording** (it was 15), for the sets still to be made as for the others (`make.py level`). A noise that stays in all the same counts against the page; whatever was not heard is looked at as a picture at the end, and said.
4. *(3:40 AM, after the look half of every set; no score person was read.)* **The choice.**
   - **Left out by the scorer, in both halves alike:** a clip that has another text (a piece of a Norwegian of more than 5 s: thirteen letters spelled where one word was looked for) and a piece in which Praat finds no voice at all (one, in **soft**: noise).
   - **Rest: 2.5 s** for several things in one go. 2.25 s still cuts 2 of 10 long-rest turns of men with words in the loud room; 2.5 s cuts none in words, short, own, phrases, creaky and soft. What it still cuts is hums in the quiet and the loud room, and that is not the rest: the closed-mouth sound was not heard, and 3 s does not mend it.
   - **Sound kept at both ends (`EDGE_S`): .5 s.** To the letter neither .5 nor .6 holds W3 in every cell, because of turns whose first item was not heard at all; of the turns whose first item was heard .5 s leaves none with a late beginning, so .6 has nothing to add.
   - **"Mm-hm" said quietly is not heard**: in the quiet room the first item of hums is missed in 30 of 31 (women) and 17 of 21 turns (men). The voice detector gives it .3-.45, a voice is .55, so the page draws nothing there. In the still room at an ordinary loudness every one is heard. As section 3 says, the rule stays and the words on the screen have to change.
   - **Answers** stay at 2 s: nothing was cut there. **One word (A1):** .5 s of voice is there in 9 of 17 answers of women and of men, .3 s in 16 of 17 each, .2 s in 16 and 17 of 17. To the letter neither holds; .3 is what is counted, .2 is told beside it, since three coughs in four reach .2 s and four in ten .3 s.
   - **The next question** is counted with 2 s and 6 s as the design has it. Q1 is missed on the look half (5 to 11 %; about half of these questions come in the very moment in which the person begins again, which no rest can know). The plan has no other rule for it, and none is made up here.
   - Not chosen: counting what was heard (step 2). It would answer 1.2 s after the last word instead of 2.6 and hold N1, but a cough before the first word makes it cut one turn in five. It is not counted on the score half.
   - **Counted now, once:** the sets of W1-W8, after and before with 2.5 s and .5 s; answers with 2 s and .5 s; talk with 2 s and 6 s. The page's rule as it was (2 s, .4 s) is counted beside it, for the "before" column only.
