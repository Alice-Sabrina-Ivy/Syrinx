# Training: when was a drawn sentence said whole? (plan, 2026-12-28)

**State: written before any candidate was counted; the choice (section 6) before the score half was read; its points 6 and 7 later, each before anything of it was counted (for point 7 the kept answers of both halves were read once more). Scored once since: [training-whole-sentence-2026-12-28.md](training-whole-sentence-2026-12-28.md).** When it was written nothing had been run through the chain; the people were counted only (section 1).

The ordinary day (not built yet) will show one of 535 sentences of 10 to 14 syllables instead of the first visit's one. The page's rule ([src/training/mic.js](../src/training/mic.js)): a turn is over 1.1 s after its last voice once there were **1.9 s** of voice (`VOICE_S`), else after 2 s; a first saying with less than 1.9 s is taken for a half and asked for again, once; a later one with less than **.75** (`PART`) of the person's own everyday saying. Both numbers were made with sentences scaled to twelve syllables of .24 s ([training-first-visit-2026-12-27.md](training-first-visit-2026-12-27.md), 6A). Two machine voices put the 535 at 83 % of the voice of the first visit's sentence.

What a person meets: a whole sentence is asked for again ("you did it wrong", to somebody who did it right); a half passes, and the example is made from it; the turn is over at a comma while they breathe in; the page is silent for 2 s and more after they have ended.

## 1. People and sounds

Open recordings only. "Look" = a rule is chosen there, "score" = the limits count there, once.

| set | what | people: women / men | sentences |
|---|---|---|---|
| **reads** | Common Voice, English, read at home; the text is known, 10 to 14 syllables by the dictionary, at most one comma, no word it does not know. Look: readers the networks were trained with. Score: **only readers no network was trained with.** Both: development people of the resonance study, in their old halves (6 / 8 and 6 / 6; the score ones were read once before, for 1.9 s) | 106 / 108 and 70 / 106 | 353 / 367 and 235 / 397, at most 6 each |
| **room** | the same at a desk, in a loud room (noise 12 dB under the voice) or 15 dB softer, one of the three a person | the same | the same |
| **half** | the same, broken off at the softest moment between 50 and 60 % of its voice (*half*), and at their own longest rest (*comma*) where 30 to 70 % of the voice lies before it | the same | |
| **breath** | the same, their own longest rest made .7-1.1 s and 1.1-1.8 s long, half of them with a breath in it (ESC-50, folds 1-4) | those with a rest | |
| **pairs** | two HINT sentences of an American in a row, as one with a comma; a phonetician marked the creak in the last .3 s | 14 Americans | up to 20 each |
| **again** | the same words by one person, usual / loud / high / low (EARS), 2 to 4.5 s, found by laying the readings over each other | 8 / 8 and 12 / 12 | up to 8 each |
| **avid** | the same words soft / normal / loud (first-visit/make.py, as in 6A) | as in 6A | |
| **machine** | every sentence of reads, by the two voices of Windows, into files | | |

First and last sound as in the short words' plan; the last voice by Praat. Chain: the real pitch worker with the released networks and the real hook (`first-visit/log.mjs`), then the page's own ear (`createEar`). Listening begins .6 s before the first sound. No microphone, no loudspeaker, no browser.

## 2. First: how well does a number foretell the voice?

On the look half, before any rule: the voice the page counts, `v`, against four numbers of the sentence, `N`: **F** none (1 for all), **Y** its syllables, **D** the sounds by the dictionary (`voiceS` of the phrase list's tool), **V** the middle of the two machine voices, by the same chain. Said: the spread of ln(v / N) in all, between people, and within a person, women and men; how much of the spread the sentence explains, how much the person. And whether two or one of the person's earlier sentences foretell the next (**k**).

## 3. Limits

Women and men each, still room and the other rooms together, unless it says otherwise.

| | | limit | 6A |
|---|---|---|---|
| **H1** a whole sentence is asked for again | first saying | at most 5 % | 5 |
| **H2** the same in every group: the fifth of the people who are fastest (by their *other* sentences); the 15 dB softer ones; the pairs that end in creak; the fifth of the sentences with the least and with the most voice by the machine voices | women and men together | at most 5 %, the fastest 10 | - |
| **H3** people asked again in more than one of four sentences (of three or more) | together | at most 5 % | - |
| **P1** a half passes as whole (*half*) | | at most 10 % | 10 |
| **P2** the same for the fifth of the people who are slowest, and the fifth of the sentences with the most voice | together | at most 10 %, the slowest 20 | - |
| **C1** over before the last voice, as they read it | each room | at most 1 % | 1 |
| **C2** over at the comma: rests .7-1.1 s / 1.1-1.8 s | | at most 1 / 5 % | - |
| **W1** answer later than 2 s after the last voice | whole sentences | at most 5 % | - |
| **W2** answer within 1.5 s | | at least 95 %, 6A's; missed there. Where it is missed here too, at least as many as with today's rule | 95 |
| **L1** a later saying of the same words, louder, softer, higher or lower, called a part | again, avid | at most 5 % | 5 |
| **L2** half of it (half the voice) called so | | at least 90 % | 90 |

Reported without a limit: two thirds of a sentence passing; *comma* passing, by where the comma is; how much later than today the page answers (5, 50, 95 of 100).

The old rule (1.9 s, .75, 2 s) is counted beside every limit, and whatever **it** misses is said.

Is the scorer right? It has to miss P1 when the whole sentences are given as halves, H1 with a lower limit of 3 s, C2 with 0 s, and W1 with every message's voice held .5 s longer.

## 4. Candidates and how one is chosen

Two numbers a sentence: **A**, below it the page asks again; **E**, from it on a rest of 1.1 s ends the turn, below it a rest of `R`. Today A = E = 1.9 s, R = 2 s.

1. **A = a x N**, `a` in steps of .05 of the middle of v / N (F: steps of .1 s), for N = F, Y, D, V, each also times the person's own k from their one or two sentences before in the visit. For every N the `a` whose worst of H1 / 5 and P1 / 10 (women, men) is smallest.
2. **Which N:** the first in the order F, Y, D, V, then with k, that holds H1, H2, H3, P1 and P2 on the look half. If none does, the one that misses the fewest; a later one takes the place of an earlier one only when its worst ratio to a limit is a fifth smaller. Simple wins, because a number a line has to be made for every new line.
3. **E and R:** with that N, E = e x N, `e` from `a` upward in the same steps, R 2 or 1.75 s: the pair that holds C1, C2, W1 and W2; of several the one that cuts the fewest at the comma, then the smallest e. If none holds all, the one that misses the fewest, C2 before W2.
4. **From the second saying on:** A = p x the person's own first saying, `p` .5 to .85 in steps of .05: .75 stays if it holds L1 and L2 on the look half, else the p with the smallest worst ratio. E = the larger of A and e / a times it.
5. The first visit keeps its sentence, 1.9 s and .75.

Counted on the score half once, with what was chosen. What is missed is said and not mended there.

## 5. What was known when this was written

6A chose 1.9 s from 170 sentences brought to twelve syllables; ten-syllable ones have a sixth less. The machine voices give the 535 between 1.9 and 3 s, middle 2.45, and speak them all at one speed. A half has to lie more than two spreads from a whole for H1 and P1 to hold together: possible when the spread of ln(v / N) is under .24. The likely miss of today's rule is H1 for fast readers and short sentences; the likely miss of any rule is W2, whose 1.1 s of rest and .1-.2 s of delay leave .2 s.

Not covered: people who practise; sentences said rather than read (these readers have read a strange sentence off a screen, as the page will ask of them); real broken-off sentences, whose last word is usually longer than a cut one; phones; real microphones.

## 6. Amendments

Points 1 to 5: all made on the look half, before the score half was read, and committed together at 12:14 PM. (Points 2 to 4 first carried clock times of their own, up to 12:35 PM. Those were guessed, not read from a clock, and are taken out.)

1. *(Section 2, and faults of the scorer.)* Spread of ln(v / N), 720 sentences of 106 women and 108 men: no number .199, syllables .170, dictionary .167, machine voices **.147**; between people .11 to .12 with every number, within one person .159, .123, .127, **.100**. The machine voices know most of a sentence, and nobody knows how fast somebody talks. v is 1.105 times the machine voices' number in the middle, 1.008 times the dictionary's, .223 s a syllable; these four factors are fixed now, so that the score half does not bring its own. The machine voices' number is taken in tenths of a second, as a line of the list will carry it. A broken-off half has .53 of the voice of its whole (middle; .43 to .62 for 90 of 100), since the detector holds on a little.
2. *(Step 2: which number.)* With V in tenths, without k: F misses 7 limits (worst ratio 2.9), Y 5 (1.3), D 5 (1.7), V one (P2, the slowest fifth, 22.9 % of 20). By the letter the first to hold all of them is Y with k from the two sentences before. **It is not taken:** a visit as it is drawn has one drawn sentence, so there is none before it; k would have to be remembered from another day, which is a decision about what the device keeps, and these readers' sentences come from one sitting. So: **V, a = .70.** Y and V with k from two sentences are counted beside it, to say what remembering would bring.
3. *(Step 3: E and R.)* No pair holds everything. 2 s of rest cannot answer within 2 s of the last voice, 1.75 s cut 6 to 7 % of the long breaths: **R 1.8 and 1.9 s are added.** Fewest limits missed, C2 kept: **e = .90, R = 1.8 s** (cut at a long breath 2.9 / 4.4 %, later than 2 s 4.5 / 5.2 %, later than 1.5 s 29 / 34 %). In words: over after 1.1 s once there was as much voice as the machine voices need, else after 1.8 s. What it costs is that every third whole sentence is answered .6 s later than now. The other end, counted beside it: e = .75, R = 2 s (long breath 8.7 / 11.7 %, later than 1.5 s 6.4 / 8.0 %). How often such a breath comes is the other side of it: of these 720 sentences none has a rest of 1.1 s in it, four have one of .7 s.
4. *(Step 4: later sayings.)* p = .75 holds (called a part 2.5 / 1.2 %, half passes 0): it stays. e / a times it would be .96 of one's own, and a quarter to a third would wait; the ratio of two sayings spreads less than a first one, so **over from .85 of one's own, else after 1.8 s** (long breath, made up from two sets, 2.0 / 4.2 %; later than 2 s 5.1 / 0 %).
5. **Counted now, once, on the score half:** V .70 / .90 / 1.8 s / .75 / .85; beside it today's rule, e = .75 with 2 s, syllables without k, and Y and V with k from two sentences.
6. *(1:16 PM, after the score half and after a second person had counted it again. Nothing of this addition is counted yet.)* **Nobody has begun yet.** Somebody clears the throat, breathes in, reads, and then speaks. A second count with 52 readers of the score half: with 1.8 s or more between the cough and the sentence the turn was over before they had begun in 26 of 28, with the number of the sentence and with today's rule alike; the page would have said "That was only a part", and that is the one time it asks. Its proposal: what ends with less voice than a share `b` of the sentence's number was no turn. It is forgotten, nothing is said, and the page goes on listening as if nothing had been heard. For a later saying the same share of one's own first one.
   - **Sets.** *cough*, new: a cough (ESC-50, folds 1-4, at most 2 s, -8 to 4 dB to the voice), 1.2 to 3.2 s, then a whole sentence of a reader of **reads**; and the same with a laugh (-8 to 2 dB), which holds more voice. Look: 60 women and 60 men of the look half and every second recording; score: up to 60 and 60 of the score half **without the 52 of the second count**, and the other recordings. Still room or desk. And **half**, **reads**, **room**, **again**, **avid** as they are.
   - **B1** the turn is over before the sentence has begun, a cough 1.8 s or more before it: at most 10 %, women / men. The laugh: said, without a limit.
   - **B2** a half (**half**) is forgotten without a word: at most 5 %, women / men.
   - **B3** a whole sentence is forgotten: at most .5 %, first sayings and later ones, women / men.
   - **B4** the whole sentence after a cough is called a part: at most 5 %, women and men together.
   - **Candidates:** `b` .3, .35, .4, .45, .5. The smallest that holds B1 to B3 on the look half; if none does, the one that misses the fewest, B3 before B2 before B1.
   - Counted once on the score half. Beside it the first visit's rule (1.9 s) with the same share: 1.9 s is .775 of a number of 2.45 s, so `b` x 2.45 s.
   - What is known already: .4 came out of those 52 readers and of coughs of both halves, and 3.0 % of the 1,352 halves of both halves lie under it. So the choice is not blind; the people of the score half and their coughs are new to it.
   - *(1:22 PM, look half, 60 women and 60 men; the score half's coughs have not been through the chain yet.)* None holds everything. B1 for `b` .3, .35, .4, .45, .5: 18.6 / 39.6, 9.3 / 20.8, 7.0 / 16.7, 4.7 / 12.5, 4.7 / 8.3 %; B2 .6 / .3, 1.7 / .8, 3.4 / 2.2, **8.8 / 8.7**, **17.0 / 23.4** %; B3 holds everywhere. Up to .4 only B1 is missed (at .35 and .4 by men alone; which cough somebody got is a draw among 16 recordings), at .45 B2 and men's B1, at .5 B2 alone, and B2 goes before B1. (This sentence first said that from .45 on both are missed.) The plan did not say which of several with the same misses; taken is the one that misses B1 by least: **`b` = .4**. For the first visit's rule .4 already forgets too many halves (5.7 / 7.1 %), .35 does not (3.1 / 1.6; B1 9.3 / 20.8): **.35 x 2.45 = .86 s** beside it. Counted now on the score half, once: these two, and without the rule.
7. *(1:42 PM, before anything of it is counted.)* **The first visit gets the rule of addition 6, .86 s, but once a turn.** As counted it forgets every time, for ever: whoever is hardly heard (a wrong microphone, a whisper) would wait before a page that says nothing, where it says today that it hears nothing, and after three times what can be done. So only the first noise of a turn is forgiven; what comes after it is answered as today. The number stays .86. To count, on the kept answers of both halves: B1 to B4 with one forgiving a turn. **It stays at one if B1 for a cough is at most 5 points worse than without that bound, for women and for men of both halves; else two are tried, and that is written here.**
   - *(Counted, look and score half, with one, two and any number a turn: the same figures to the last digit, B1 9.3 / 20.8 and 5.7 / 20.9 %.)* **It stays at one.** Beside it, not counted and not chosen by any figure: not after "I didn't hear you" (then every try is answered, as today), not after "only a part" either; Done brings back what was let go; never more than is asked for from a whole one; where only the first words are asked for, the same share of their 0.95 s (counted afterwards: section 5 of the result); and after "That was only a part" so little voice is asked for again, too, where it was taken for the sentence (seen in the built page; 0 of 1,713 whole sentences have so little).
