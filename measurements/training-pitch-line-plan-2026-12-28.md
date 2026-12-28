# What may the page say about pitch in a visit about the mouth? And: once more in the everyday voice, and the ear question (plan, 2026-12-28)

**State: scored; the result is in [training-pitch-line-2026-12-28.md](training-pitch-line-2026-12-28.md).** This is the plan, committed before anything was scored; what was added later stands in section 5 with its time. No limit is moved after its score has been seen; a rule that misses is left out or said for what it is. What the page says today and where its numbers come from: [training-first-visit-2026-12-27.md](training-first-visit-2026-12-27.md).

In an ordinary visit about the mouth somebody says one sentence twice in the everyday voice, hears it brighter (or darker) at the same pitch, practises, and says it again. Then "Before", "Example" and "You, now" stand there. May a line under them say *higher*, *lower* or *about as high as before*? The pitch was to be left alone. Who reads "higher" thinks "I did it wrong", or worse, "it worked".

## 0. People and sounds

Open people only, all used before for other questions; no closed set is opened. Women / men throughout.

| set | who | what for |
|---|---|---|
| **avid** | AVID, 34 speakers whose number is no multiple of 3 (first 240 s of each recording): each sentence soft, normal, loud, very loud, one after the other. Which stretch is which sentence was found by the level the corpus gives for each of its files (`make.py`); a stretch more than 1.5 dB off is not used. Two neighbouring sentences make a take. Who has fewer than 4 takes in all three ways falls out | the same words again |
| **ears** | EARS, 20 / 20: eight passages in the usual, a loud, a low and a high voice. Pieces of 3 to 4.5 s, the same words found in each by lining up the spectra in time | the same words again; people who really went high or low |
| **ends** | 26 / 26 home readers, up to eight sentences each on their own microphones | other words |
| **teachers** | three teachers of feminine voices: two sentences at three pitches, each with three settings of the mouth and three of weight | a mouth that changed while the pitch was to stay |
| **creak** | 20 people of avid, their creakiest neighbouring sentences | the ear question |

**Nobody on this disk says one sentence twice in the same way.** (AVID's second session is just that, all 25 sentences once more, but only the first 240 s of its recordings were ever fetched.) So a "second saying" is one of the same words in another way, without what that way does to this person: its middle pitch and level less the mean difference between that way and the usual one over the person's *other* takes. avid: soft, normal, loud. ears: usual, loud, low. The rest is this person's scatter over the same words, plus whatever loudness or lowness does to one sentence more than to another. So it scatters more than a real second saying would, and the limits are harder than the page. Missing: what practising for two minutes does by itself.

The page's own chain, as before: real pitch worker, network and voice detector, real hook (`first-visit/log.mjs`), `mic.js`, the middle pitch of `judge.js`. Still room, and a microphone at a desk.

**By lot** (crc32 of "pitch line" and the id, by sex, within each set, every other one): half of the people *choose*, the other half *count*.

## 1. The line

a, b: the middles of the two everyday sentences (semitones), b the one that stands there as "Before"; t: the try. First, as now: 6 dB or more over the everyday ones: **louder**; not readable: **unread**. 6 dB or more softer: a voice falls by itself then, so *lower* and *about as high* are not said.

- **higher / lower:** |t - mean(a, b)| at least T + c |a - b|, c one of 0, .25, .5 (.5 is: T away from *both* sentences). With only one readable everyday sentence: |t - a| at least T1.
- **about as high as before:** |t - mean(a, b)| at most S; with one readable sentence nothing.
- else nothing is said about the pitch.

Compared with it: the rule of today (t against b alone, from 1.5 on), and against b alone with its own T.

*A person's deals:* every take, every order of three different ways as first sentence, second sentence, try. A person's share is one number, a figure the mean over people, 90 % intervals from people drawn again 2,000 times. Shares are of the deals that are neither louder nor unread; these two are given apart.

| cell | what is tried |
|---|---|
| unchanged | as it is, still and at a desk |
| only the mouth | the try's *sound* made 10 % brighter and 10 % darker by a computer, pitch as it was, and through the chain again |
| really moved | the try's pitch 2, 3, 4 semitones up and down |

| limit, women and men each | |
|---|---|
| L1 unchanged, told *higher* or *lower* (both together), each room | at most 5 % |
| L2 only the mouth, the same | at most 5 % |
| L3 moved by 2, 3 or 4, told the other side | at most 1 % |
| L4 moved by 3, told so, up and down, each room | at least 90 % |
| L5 moved by 2 told *about as high*; by 3 | at most 5 %; 1 % |

**Choosing** (first half, avid and ears together, each person once): for each c the smallest T of 1.0, 1.1 .. 4.0 with L1 and L2 at 4 % or less in every cell, for women and for men. Of these the c with the highest worst cell of L4; within 2 points the smaller c. T1 the same way. S: the largest of .3, .4 .. 2.0, under T, with L5 at 4 % and .5 %.

**If L4 cannot be held on the first half:** (1) the same with one side only, the one the exercise pulls to (brighter: *higher*, darker: *lower*); L1 and L2 then count that side alone, each side apart. (2) If that misses, too: W, the smallest of 3.5, 4, 4.5, 5 semitones that is found in 90 %, takes the place of the 3 and is called what it is. (3) If nothing of 5 or less does it, only *louder*, *nearer* and *unread* stay. L1, L2, L3 are never traded.

*Shown without a limit:* other words (ears' usual passages raw, all three different; the home readers); each set alone; how often *about as high* comes for somebody unchanged; loud speech as it was said (normal, normal, loud); real people: ears high and low against usual, teachers from one mouth to another, with Praat as the truth (both methods agreeing): told the side Praat has the opposite of, or under .3 semitone; those who moved 3 or more by Praat, found.
*The moved values:* that a voice really made 2, 3 or 4 semitones higher or lower reads so on the page is checked with the changed voices of section 3: within .3 semitone in 95 %.

**Is the scorer right?** On the first half, before the second is counted: tries moved by 2 without telling must miss L1; moves with their sign turned must miss L3 and L4; people without scatter must pass everything.

## 2. "Once more, in your everyday voice"

Asked when the two everyday sentences lie X or more apart. Deals of two and, with a third, of three different ways as above.

| limit, women and men each | |
|---|---|
| O1 asked though both were the everyday voice | at most 5 % |
| O2 one of the two said in another voice, 5 semitones higher or lower: asked | at least 90 % |

X: the smallest of 2, 2.5 .. 6 with O1 at 4 % or less on the first half, still and at a desk. If O2 misses, the smallest difference that is noticed in 90 % is given.
*Does the third sentence help?* Afterwards the two of the three that lie nearest to each other count. avid has four ways, so four sayings: first, second, third, try (very loud as one of them). Among the deals in which the page would ask: how often is somebody unchanged then told *higher* or *lower*, and a move of 3 found, with the first two sentences, and with the nearest two of three? Once where nothing was wrong, once where the first or the second was 5 semitones off. It helps if the wrong ones fall by at least a third and nothing else gets worse by more than 5 points.

## 3. The ear question

"Which one is brighter?" plays the person's sentence with the sound 10 % up, and with the pitch 2 semitones up. "Which one is darker?": 10 % down against 2 semitones down; where the voice cannot go down by 2 (Voice Shaper keeps the lowest tones above 75 Hz), against the sentence as it was. Made with the page's `shaper.js` and Voice Shaper's own engine; everything is measured against 0/0, the same take through the same engine.

Voices: one take of each of the 40 of ears and the 52 home readers: the 12 lightest, the 12 deepest, the rest "usual"; and the 20 creaky ones. Odd voices of each kind choose if a size has to change, even ones count; all if none changes.

| limit, each kind of voice | |
|---|---|
| E1 the sound one: formants 1 to 4 (Praat) moved by 10 within 3 points, to the right side | 90 %, all |
| E1 its pitch (Praat) moved by less than .3 semitone | 95 % |
| E2 the pitch one: pitch moved by 2 within .3 semitone; formants moved by less than 3 points | 95 %; 90 % |
| E3 the two as the player plays them: within 1 dB (the page's ruler, BS.1770) | 95 % |
| E4 no buzz gives it away: harmonics-to-noise ratio and cepstral peak (Praat) of the two differ, in the middle of the voices, by at most 1 dB; and neither is the noisier one by over 1 dB in more than a quarter more of the voices than the other | held |
| E5 "that one is brighter" (darker): the sound one lies above (under) the pitch one by Praat's formants, by the shift of the smooth spectrum (`ruler` of `take-reading/make.py`), and by sharpness, an ear's measure of brightness (loudness over 24 bands, weighted towards the high ones, after DIN 45692; own code, checked with narrow noises) | 95 % each |

A miss of E5 means the answer the page calls right is not right for that voice: then the smallest of 12, 15 % (or the largest of 1.5, 1 semitone) that holds is taken. *Counted without a limit:* which share of women and men cannot be taken 2 semitones lower, and from which everyday pitch on; what their question is worth (the same rulers, -10 % against 0/0 and against +2 semitones); how much sharper 2 semitones alone make a voice.

**Not measured by any of this:** whether a beginner hears the difference, and whether being asked helps.

## 4. What was seen before this was written

The first visit's numbers: one sentence of a person scatters by 1.1 / 1.0 semitones around the person's middle with other words (ears), .65 for avid's men, the words' part taken off through the other loudnesses; two sentences of one voice lie within 2 semitones in 76 / 79 %. Voice Shaper's versions at +-3 semitones and at +-10 % were within limits for 34 voices. For this plan avid's sentences were located (levels only: 50 of 100 lie within .1 to 1.2 dB of the corpus's own) and counted; no pitch of anybody was looked at. 11 women and 20 men have enough.

## 5. Amendments

1. *(3:27 AM.)* **Who is there.** avid: 11 / 20 people, 5 / 10 of them choose, 6 / 10 count (three women have too few takes; the lot was thrown before that was known); the readings of one choosing woman are mostly unreadable. ears 10 / 10 and 10 / 10. ends: 52 / 52 home readers, not 26 / 26. Praat's harmonics-to-noise ratio (E4) leaves out moments in which it hears no voice; seen on two voices, before anything was judged.
2. **What the first half says.** One of the same words in another way scatters by .70 / .67 semitones in avid and 1.06 / 1.07 in ears.
   - *Both sides* (*higher* and *lower*): the best pair (c .25, T 2.5) finds a move of 3 in 59 % (worst cell). L4 cannot be held.
   - *"About as high as before"*: no S; already at .3 a move of 2 is told so in 4.7 % and one of 3 in 1.9 %. **Left out.**
   - *One side only* (step 1): *higher* c 0 / .25 / .5 -> T 2.2 / 1.9 / 1.7, a move of 3 found in 78 / 79 / 78 %; *lower* T 2.4 / 2.1 / 1.9, 70 / 72 / 70 %. Missed as well. By the rule for c: **c = .25, 1.9 up, 2.1 down; against one sentence alone 2.6.**
   - *W* (step 2): the smallest change found in 90 % is **4 semitones** (93.4 / 90.5 %). So L4 is counted at 4, and the 90 % at 3 the plan asked for are **missed**. 3 and 2 are shown beside it.
   - L1, L2 and L3 count one side at a time: *higher* in a visit about brighter, *lower* in one about darker. L5 falls away with its finding.
3. **"Once more":** X is looked for in tenths, as T is (halves were too coarse: 3 gives 4.4 %, 3.5 gives 2.6 %). **X = 3.2** (4.0 %; one voice 5 semitones off noticed in 91 %).
4. **How hard is this test?** Loud and low speech bring a scatter of their own, which nobody has who says a sentence twice in the usual way. With three ways the usual one's own share can be told apart (half of: variance of usual less loud, plus usual less low, minus loud less low). On the first half: avid .46 to .57 / .31 to .61, ears .80 / .85 semitones, against the .7 and 1.07 the limits are chosen on. Reported for the second half too, without a limit: what the page's rule would do to somebody who scatters like that. Nothing is chosen by it.

*1 to 4 were committed (c2549a04) before anybody of the second half was counted. What follows was written after that count (3:27 AM).*

5. *(3:31 AM.)* **The rule of amendment 2 missed on the second half:** unchanged men told *higher* 6.1 / 5.6 % (limit 5), after a change of the mouth alone *lower* 5.3 %, and a move of 4 found in 88.9 / 86.5 % of men (limit 90). It is not used. "Once more" from 3.2 missed as well: men asked for nothing 6.2 / 6.5 % (limit 5), 5 semitones noticed in 87.2 % (limit 90).
6. *(3:31 AM.)* **What takes their place was picked with the second half in sight, so this half is no clean check of it.**
   - *higher* and *lower*, either side, from **3 semitones** off the middle of both everyday sentences: the `far` the page has had for a pitch that was to be left alone since the first visit. The number was written down before any person was read and fits none of them; the step from 1.9 to 3 is what was decided late. With one readable everyday sentence **3.5**: the smallest half semitone with at most 5 % told wrongly in every cell of both halves.
   - "Once more" from **3.5**: the smallest tenth with at most 5 % asked for nothing in every cell of both halves.
   - L4 is shown at 5 semitones, the first whole number found in 90 % on both halves. **The 90 % at 3 that were asked for are missed and stay missed: a true 3 is told every second time.**
   - Both are to be counted once more on people who took no part here, before a screen relies on them.
7. *(3:58 AM, after the ear question's report had been read once.)* No size of section 3 changes: E5 holds for every voice, so all voices count and nobody chooses. E4 is missed by the harmonics-to-noise ratio; the plan has no other step for that, so it is reported as missed. One check was added afterwards and decides nothing: the same steps of pitch made by Praat's overlap-add (`ear.py other`), to see how much of the noise is our machine's.
8. *(6:18 AM, after a second count by somebody else, before anything of 8 and 9 was scored with the changed rule.)* **The hint after a try looks at loudness one way only.** "Your pitch moved too. Leave it alone, only the mouth moves." (`afterTry`, the pitch was to be left alone, 3 semitones) also comes when somebody says the two everyday sentences loudly and then tries softly. A voice falls by itself then, and advice about the mouth does not help. The second count saw it on both halves together (31 / 40 people, women / men): told so at the same loudness 7 / 6 %, with a try 3 to 6 dB softer 19 / 32 %, 6 to 9 dB softer 45 / 64 %. So this is no blind test, and no number is chosen by it:
   - **The rule:** where the pitch was to be left alone, a try that is lower and **6 dB or more softer** than the everyday sentences gets no hint. It is the check section 1 has for *lower*, and the first visit's for its falling examples. It only takes a hint away. "Lower than the one you heard. Half of that is enough." stays: whoever goes too far down does so softly, too.
   - **Limit H1:** people who really go down must still hear it. EARS, the low voice against two everyday sentences of the same words: of the takes that lie 3 semitones or more below by Praat and get the hint today, at least 90 % still get it, women and men each. If not, the rule is not put in, and the note says what the hint does.
   - *Shown without a limit:* what is left of the hint after loud everyday sentences; the same by how much softer the try is; and what 3 and 4.5 dB instead of 6 would do to both (for a later decision, not chosen here).
9. *(The same time.)* **The three numbers of amendment 6 on people who had no part in them:** the 88 / 88 home readers of [training-came-along-2026-12-27.md](training-came-along-2026-12-27.md), ten sentences each, other words every time, without the page's voice filter. Limits L1 to L3, O1 and O2 as in sections 1 and 2, with the page's own functions. The second count has done it once with its own code and says that all hold but O2; whatever comes out, 3, 3.5 and 3.5 stay as they are, and a miss is written down as one.
