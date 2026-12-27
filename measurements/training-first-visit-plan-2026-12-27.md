# Training's first visit: when is a sentence over, are the changed voices what the page says, and what may it say about a try? (plan, 2026-12-27)

**State: the plan. Scored since; result: [training-first-visit-2026-12-27.md](training-first-visit-2026-12-27.md).** A finding that misses a limit is left out of the page; no limit is moved after its score has been seen. What the page may say about the *sound* (resonance) has a plan of its own (`training-take-reading-2026-12-27.md`); here it is never a finding.

## 0. People, sounds, the chain

Only people who were open before; no closed set is opened. "Look" = rules are chosen on them, "score" = the limits count on them; by lot (crc32 of the id), before anything was scored.

| set | who | look: women / men | score: women / men |
|---|---|---|---|
| **ears** | EARS, open part: the rainbow text in eight pieces, usual voice, and the same pieces loud (four of them also high and low). Cut at a rest to 2.8-4.8 s | 8 / 8 | 12 / 12 |
| **avid** | AVID, speaker numbers that are no multiple of 3: short sentences, each said soft, normal, loud, very loud in a row, one sitting, one microphone; two neighbours make a take of about 3 s | 3 / 6 | 6 / 12 |
| **creak** | the open AVID speakers' sentences with real creak, and ordinary ones, with the laryngograph's truth | 14 / 14 streams | 8 / 18 streams |
| **long** | ears' people read all eight pieces in one go | 8 / 8 | 12 / 12 |
| **ends** | home readers (development people of the resonance study), single sentences of 2-11 s; first 13 of each of four groups of pitch | 26 / 26 | 26 / 26 |
| **talk** | free talk: Icelanders in web conversations | - | 5 / 5 |

Rooms: still (room noise at -70 dBFS, voice about -34); *at a desk* (low cut 110-220 Hz, the desk's echo, a tail of .2-.5 s, noise 18-30 dB under the voice); *loud* (room noise 12 dB under the voice).

Every sound goes through the page's own chain: the real pitch worker with the released pitch network and voice detector, the real hook (`scripts/training/first-visit/log.mjs`), then `src/training/mic.js` and `judge.js` as the page ships them. Not through a microphone, a loudspeaker or a browser.

**Nobody on this disk says one sentence several times in the same way.** So a "second saying" is made: another piece of the same person in the same way, minus what that piece's words do on average in the other people of the same sex (their middle pitch and level against each person's own middle). What the words do in this one voice stays in it, so it scatters more than a real second saying would, and the limits are harder than the page. What is missing in it: getting used to the task, drift over a visit, wanting to please the page. No limit can cover that.

## 1. When is a sentence over?

The page ends a sentence P seconds after the last voice (detector or pitch line) once there were 1.2 s of voice, a shorter one after 2 s. Candidates P = 0.7, 0.9, 1.1, 1.3, 1.5. The shortest that holds both limits on the look people, women and men each, in all three rooms, is taken and scored.

The true end is where the recording's level last lies within 32 dB of its loud moments. **Cut** = the page ends before 0.15 s before the true end (stricter than "before the last word"; pauses inside a sentence are what cuts).

| | limit, women and men each, each room |
|---|---|
| E1 sentences cut | at most 1 % |
| E2 end known within 1.5 s of the true end | at least 95 % |

If no P holds both: the shortest that holds E1, and E2 is reported as missed. Free talk is over by the amount of voice (20 s), not by a pause; reported: how long 20 s of voice take, and how often a P would have ended a piece of free talk (no limit).

## 2. Are the versions what the page says?

`src/training/shaper.js` with Voice Shaper's own engine. Voices, all open: the 8 deepest and the 8 lightest of ears and of the home readers together, the 8 thinnest (least energy under 1 kHz against the whole, of those not yet taken), 10 with real creak (AVID, mostly creaky pieces), women and men as they fall. From each one take. Steps: 0/0, +2/+8, +4/+12, +6/+16, 0/+10, 0/-10, -2/-12, -3/-16, +3/0, -3/0.

*Pitch track:* the earlier detector's (what Voice Shaper uses) or the released network's line. On half of the voices (odd ones of each kind) the one whose 0/0 version has more moments within 5 % of the original's pitch (Praat, both methods agreeing on the original) is taken; within half a point the earlier detector stays.

Measured by rulers the page does not use, against the 0/0 version of the same take: pitch by Praat (median over the moments voiced in both), formants 1 to 4 by Praat (Burg; the middle of their ratios), and the released resonance network as a second ruler.

| | limit, each kind of voice |
|---|---|
| V1 pitch moved as the page says ("what was made") | within .3 st in 95 % of versions |
| V2 formants moved as said | within 4 points in 90 %, to the right side in 99 % |
| V3 where Voice Shaper stops (lowest pitch 75 Hz) the page says what was made, not what was asked | always |
| V4 loudness against the usual sentence as the player plays them | within 1 dB in 95 % |

Misses are named by kind; if creaky voices miss V1, the page keeps the version but the note says so. Reported: seconds until the first version and until all, on this PC in Node.

## 3. What may the page say?

A take's **middle pitch** m (semitones) = one of: the median of the line's values; the median of the values with an even beat; the mean of the middle 60 % of them. The one with the least scatter over a person's second sayings on the look people (the worse of women and men) is taken; within 3 % the first named.

**D** = mean m of the tries - mean m of the usual sentences (1, 2 or 3 of them); **L** the same in dB (mean power over the moments with a pitch). want = what the example was moved by.

**In this order**, for three tries:

1. A try without voice falls out. A try 6 dB or more over the usual sentences falls out as *louder*; with fewer than two tries left and one of them louder: **louder**.
2. A take is *unread* when its share of voice that cannot be read is above U. Fewer than two readable tries left, or no readable usual sentence: **unread**.
3. want 0: **nopitch**. No claim.
4. Louder speech is higher by itself. Of a D that lies on the side to which L pushes, c x |L| is taken off first (D').
5. D' at least T to the wanted side: **came**; D at least want + 3: **beyond** instead. D' at least T to the other side: **other**. |D| at most S: **stayed**. Else: **unsure**.

*One take after a try:* **unheard** (under .5 s of voice), **louder** (6 dB), **unread**, **far** (3 or more semitones past what was asked for, or 3 to either side when nothing was asked for), else **fine**.

*Chosen on the look people*, for 1, 2, 3 usual sentences apart:
- c of 0, .1, .2, .3, .4, .5 and T of .8, .9 ... 2.0: the pairs at which unchanged voices, and voices that are only louder, are told "came" or "other" in at most 4 % (women and men, ears and avid, both rooms, each); of those the pair that tells most copies of +2 and of -2 "came"; within 1 point the smaller c, then the smaller T.
- S: the largest of .2, .3 ... 1.2 at which copies of +-2 are told "stayed" in at most 2 %; always under T.
- *Share that cannot be read:* values with an uneven beat; the same plus holes (voice heard, no value) longer than .1, .15 or .2 s; over all values, or values and holes. U of .1, .15 ... .6. The pair that calls most of the mostly creaky pieces (uneven beat by the laryngograph in at least half of their voice) unread while at most 4 % of ordinary takes are.

| | limit on the score people, women and men each (ears and avid together; both rooms together) |
|---|---|
| J1 an unchanged voice told "came" | at most 5 % |
| J2 an unchanged voice told "other" or "beyond" | at most 5 % |
| J3 only louder (same words, same person: loud against usual, normal against soft, loud against normal) told "came" | at most 5 % |
| J4 only nearer (half the distance to the microphone, in a room) told "came", "other" or "beyond" | at most 5 % |
| J5 a perfect copy (second sayings moved by exactly 2 or 3 up or down) told "came" | at least 90 % |
| J6 a perfect copy told "stayed" / "other" / "beyond" | at most 5 / 1 / 5 % |
| J7 mostly creaky tries told "came", "stayed", "other" or "beyond" | at most 5 % |
| J8 ordinary tries told "unread" / "louder" | at most 5 / 5 % |
| J9 after one try, a perfect copy told "far" / "louder" / "unread" | at most 5 % each |
| J10 five semitones too far told "beyond", after one try "far" | at least 90 % each |

J5 is also counted with the example itself as the try (the literal copy): 100 %. **The number of usual sentences the page asks for is the smallest of 1, 2, 3 at which J1 to J6 hold.** A key that misses its own limits is left out: "came" (J1, J3, J4, J5), "stayed" (J6), "other" (J2, J4), "beyond" (J2, J10), "far", "louder" (J8, J9); what it would have said becomes "unsure" or "fine".

Reported without a limit: what real people who were asked to speak high, low or loud (ears) are told at want +2 and -2; other words without the correction of section 0; one try, two tries; the worst person.

### Her voice today (usualVoice)

"Around N Hz" = the middle pitch of the talk. *little* under X seconds of values with an even beat: X = the smallest of 1, 2, 3, 5, 8 at which, on the look people's long readings, the first X seconds lie within 1.5 st of the middle of all the rest in 95 %. Limit on the score people, and on free talk: within 1.5 st in at least 90 %, women and men each. And against Praat on the same sound: within .5 st in 95 %.

### Two voices (compareVoices)

One take of each. **apart** = 3 or more semitones between their middles; **close** = less; **unread** = less than .8 s of values with an even beat in one of them. (A creaky deep voice must still be answered here: over 3 semitones apart the share of creak matters less.) Limits: the same voice told "apart" at most 5 %; 5 semitones apart told so in at least 95 %; mostly creaky pieces against the same person's ordinary ones moved up by 6: "apart" in at least 90 %, and the number within 1.5 st in 90 %.

### Own words in the trained voice (ownWords)

A window of 2.5 s of values, step .5 s, is **back** when its middle lies at least B semitones from the trained sentence's towards the everyday one's and nearer to the everyday one. B = the smallest of 2.5, 3 ... 6 at which talks that stay the same are told "back" in at most 4 % (look people's long readings, 25 s from anywhere; the "trained" and "everyday" sentences are another piece of theirs, moved apart by 5, 7, 9). Nothing is said unless the two voices are at least B + 1 apart. Limits, long readings of the score people and free talk: a voice that stays told "back" in at most 5 %; one that goes back for 6 s told so in at least 90 %, with the place found (half of it covered); one that is back all the time told "stayed" in at most 1 %. If no B does it the finding is left out.

## 4. Is the scorer right?

On the look people, before the score people are run: unchanged tries moved by +2 without telling the scorer must miss J1; copies with their sign turned must miss J5; tries of another person of the same sex must miss J1 or J2; a perfect reader (no scatter) must pass everything.

## 5. Counting

For a person and a case every draw takes 3 tries and k usual sentences without using one piece twice; 60 draws; the person's share is one number; a figure is the mean over people, with 90 % intervals from people drawn again 2000 times. One stream is one sitting.

## 6. What was known when this was written

The level and pitch of loud reading against usual (ears: +8.7 / +8.8 dB, +3.4 / +4.2 st, women / men); that 95 of 100 pairs of usual sentences with other words lie within 2.9 st; that Voice Shaper's versions read by the network lie within .04 st of the asked pitch, and +10 % reads +10.3 / +8.9, -10 % reads -8.9 / -11.0; that halving the distance to a microphone gives about 6 dB. P = 0.9, "twice", 6 dB and "3 semitones" are the lead's guesses or rules and were not measured before. Two conversations were run through the chain to see that it runs; nothing was counted.

## 7. Amendments, before any "score" person was run

1. *(1:09 AM, after the first look at look people.)* **The true end of a sentence** by level was wrong: in 12 of 13 sentences that seemed cut at P = 0.9, nothing was spoken after the page's end; the recording ends with a click or a breath. The true end is now the end of the last stretch of 50 ms or more that Praat hears as voiced (both methods), in the still recording. Cut = the page ends before it. E2 counts from it, too (stricter than before for a sentence that ends without voice).
2. **Pitch tracks of section 2.** With the network running, what Voice Shaper gets is the network's pitch as well, not the earlier detector's. The two candidates are therefore: the values the line draws (12.5 ms, two to a step), or every posted value, also where the line hides it (as Voice Shaper's own tab takes them). Within half a point the drawn ones are taken: the page then changes what it shows.
3. **avid.** The lists of sentences found in two speakers' recordings need not be the same sentences. The words' part of a piece is taken from the same person's three other loudnesses of the same words, each against that loudness's own middle.
4. *(1:26 AM.)* **"Mostly creaky" does not exist among the real pieces:** the creakiest of the look people's 171 has 42 % of its voice uneven. Two things take its place. *Nearly all creak:* the uneven and slow stretches of a person's real sentences (laryngograph, 60 ms or more) put one after the other to takes of 1.2 to 1.8 s (`make.py fry`); U is chosen on these, and J7's limit counts for them. *A quarter creak or more:* the real pieces, reported.
5. *(1:34 AM, after the look people's whole choosing run; no score person has been read by `findings.mjs`.)* **What the look people show: for an example of 2 semitones no pair of c and T does it.** The search of section 3 found none for 1, 2 or 3 usual sentences. One second saying scatters by 1.2 / 1.1 st in ears (women / men), so three tries against two usual sentences scatter by about 1.1; with c = .5 an unchanged voice is told "came" in 3 / 2 % at T = 1.8, but then only 47 / 47 % of the copies of 2 are told so. In avid, where the same person's other loudnesses give the words' part, the men's scatter is .65 and it is still not enough: 2 % (unchanged) and 9 % (only louder) at T = 1.0 with 87 % of the copies. (avid's look women have at most four pieces: they count with one usual sentence only.) Taking ears' words from the same person's loud reading instead was tried and is worse (1.6 / 1.3 st); nothing changes there.
   So **"came" and "stayed" are left out for small examples**, and the limits stay as they are. New in the choice, on the look people as before:
   - T goes on to 3.0 (the grid ended at 2.0 without a pair).
   - **W**, the smallest example for which the page says "came" or "stayed": the smallest of 2, 2.5 ... 6 at which at least 92 % of the copies of +W and of -W are told "came" and at most 2 % "stayed", in the same cells. For each c the smallest T that keeps the false ones in 4 %; of the pairs the one with the smallest W, then the smaller c. Under W what would have been "came" or "stayed" is "unsure".
   - Usual sentences: the number with the smallest W; at a tie the smaller number.
   - J1 to J4 are counted with examples of 2 and of W, J5 and J6 with copies of W and W + 1. "Other" and "beyond" need no W; J6's "other" and "beyond" are counted with copies of 2, 3, W and W + 1, J10 with 2 and W.
   - m is the mean of the middle 60 % (scatter 5 % under the median's). Unread: all four shares find all 12 nearly creaky takes; of those the one that calls the fewest ordinary takes unread (1.1 %): uneven values and holes over .1 s, U = .40.
6. *(1:55 AM, the choice on the look people is done; still no score person read.)* What goes into `judge.js`, and what the other three findings showed:
   - **Three tries against usual sentences:** with one usual sentence no pair works for an example of 6 semitones or less: "came" and "stayed" are never said then. Two: c = .4, T = 2.6, W = 4.5, S = 2.0. Three: c = .5, T = 2.6, W = 4.5, S = 2.1. So **two usual sentences**; three gain nothing.
   - **Her voice today:** no X of 1 to 8 s brings the first X seconds within 1.5 st of the rest for 95 % of the 8 + 8 people (7 of 8 women and of men from 3 s on). The longest, X = 8 s, is taken. If the score people miss their 90 % too, the number may only be said of the seconds that were heard, not of "your voice today".
   - **Two voices:** at 3 semitones the look people already miss: the same voice with other words is told "apart" in 11 / 11 %, 5 semitones apart told so in 80 / 89 %. The limit of 3 stays and is scored. If it misses, the number may only be said of the two sentences on the screen, which is a measurement, and nothing about the two voices.
   - **Own words:** for two voices 5 or 7 semitones apart no B works. New: the least distance between the two voices, the smallest of 7, 7.5, 8, 8.5, 9, 10, 12 at which a B of 5 to 7 keeps the false ones in 4 % and finds 90 %: **8 semitones, B = 6** (2.0 / 3.1 % told "back" though they stayed; 100 / 98 % found). Nearer to each other than that: nothing is said. Scored at 8, 10 and 12.
7. *(4:19 PM, after three people had gone through the built page with public voices. Written before anything of it was run.)* Five rules are new or change. "Look" chooses, "score" counts, as before; what misses its limit is not said, or the old rule stays. **Everything the page says about the group of three tries goes** (compareSentence: came, stayed, other, beyond, unsure): it judged three tries while the screen shows and plays the last one.
   - **A. Was that the whole sentence?** A cough and half a sentence counted. The page's sentence has 12 syllables, 6 before its comma. *How much voice is that?* The long readings (known text, seconds of voice of each piece by the page's own count / its syllables) times 12, and times 6 for a half. **X** = the value of 1.2, 1.3 ... 2.4 s with the fewest wrong ones on the look people (whole sentences under X plus halves of X or more; at a tie the smaller). Under X the page waits 2 s instead of 1.1 for more, and then asks for the whole sentence; the second short one in a row counts, for whoever speaks fast. *A try* is a part when it has less than **Y** of the usual sentence's voice: Y = the largest of .5, .55 ... .75 at which at most 2 % of the same words said by the same person in another way (ears: usual, loud, high, low) are called so. Limits: whole sentences under X at most 5 %, halves under X at least 90 %; the same words told "a part" at most 5 %, half of them at least 90 %. E1 (cut) is counted again with X and has to hold as before.
   - **B. The number beside a take** (middle pitch). A creaky one lay 3.5 semitones under Praat. Candidates: all values, as now (N0); only the values of stretches that are drawn, .0625 s or longer (N1); N1 without the values with an uneven beat (N2); each with no number from **U** = .4, .3 or .2 of unreadable voice on. Truth: the laryngograph's rate in the creaky people's sentences, its middle over all voiced moments and over the ordinary ones only; an error is the distance to the nearer of the two, none between them. Taken: of those that leave at most 5 % of the look people's ordinary sentences (ears) without a number, the one with the fewest numbers over 1 semitone off; within 2 points the one named first. Limits: at least 90 % of the numbers within 1 semitone; ordinary sentences without a number at most 5 %. If the rule changes, J8, J9 and J10 (one try) are counted again and have to hold as they did.
   - **C. Somebody else talks beside the user,** softer (a television, another room): sentences ended seconds late, and the number moved by 2 semitones and more. A moment counts as the user's voice, for the end of the sentence and for its seconds, only when its level (the loudest of the last .1 s) lies within **D** of the loud part so far (what a fifth of the voiced moments exceed); the same, in a second column, for the values that make the number. D = 10, 12, 15, 18, 21 dB or none. New set *beside*: the home readers' sentences in a still room, another reader of the same half beside them (a woman's and a man's voice in turn), 12 and 20 dB softer, from the sentence's beginning until 5 s after its end; and once from 2 s before it. Taken: the largest D at which, on the look people, 90 % of the sentences beside a voice 12 dB softer are over within 2.5 s of their true end; for the number the largest at which 90 % lie within 1 semitone of the same sentence alone. Limits on the score people: the same two; E1 at most 1 % and not worse than without D; numbers of sentences without anybody else moved by more than .5 semitone in at most 5 %.
   - **D. What is said about the last try.** Only what the two sounds are that stand there: "Before" (the sentence the voices were made of) and "Last try": N semitones higher or lower, to halves; under 1 "about as high as". Nothing about whether it "came along". Limits: the difference as the page says it against Praat's on the same two sounds within 1 semitone in at least 95 %; "higher" or "lower" where Praat has the opposite, or less than .3, in at most 2 %. Said with it: how far two sentences of one voice lie apart by chance: **Z** = the whole number nearest to what 80 % of the look people's pairs of second sayings stay under; on the score people 70 to 95 % of the pairs have to lie within Z.
   - **E. One's own words** are drawn against the middle of the opening *talk*, not of the sentence: talk against talk. Limit: of unchanged readers (the long readings: the first 20 s of voice as the talk, later 20 s as own words) at most 5 % lie more than 2 semitones from their line. Reported: the same against the sentence, as it was. Without a number for the talk there is no line.

   Not measured, because nothing is claimed by it: after 8 s without any voice the page asks whether the right microphone is on.
8. *(4:26 PM, before anything of amendment 7 was scored.)* The texts of the long readings are not on the disk. A takes the home readers' sentences instead (Common Voice, with their texts; those of 8 to 18 syllables, counted by a simple rule; seconds of voice by the page's own count, still room), and for Y the AVID sentences, which the same person says softly, normally and loudly (against the normal one). B's laryngograph numbers and Praat's for D are the mean without the highest and the lowest fifth, as the page takes it.
9. *(5:17 PM, after the look half of A, B and D had been run once, before any score half.)* Two faults of the scorer, not of a rule. **B:** the creaky people's sentences lie side by side in their set, without a rest, and every take began .6 s before its sentence, inside the one before; it now begins with its own. **D:** Praat looked no higher than 500 Hz, and people asked for a high voice read at up to 600: up to 11 semitones "wrong" in sentences where the page was right. Praat's ceiling is 800 Hz for those sentences now, 500 for all others as before; a take in which nothing was heard is no pair (the page gives it no number). Everything else stays. Chosen on the look half already, and not touched by this: **X = 1.9 s, Y = .75.**
10. *(5:50 PM, after the look half of C, before its score half.)* **C as planned is not used:** beside a voice 12 dB softer no D brings 90 % (best, 10 dB: over in time 74.7 / 68.8 %, the number within 1 semitone 53.3 / 28.6 %). The end of a sentence stays without it, also for a softer neighbour: at 15 dB sentences beside a voice 20 dB softer would be over in time (96.0 / 92.2 %), but 1.0 / 1.9 % at a desk were cut, more than allowed. Whoever has a television on presses Done, and "You don't hear me well" says so. **For the number only, a smaller claim:** a voice 20 dB softer, another room. Without anything it lies within 1 semitone in 28.0 / 27.3 %. Taken: the largest D at which 90 % of the look people's sentences, women's and men's together, lie within 1 semitone: **12 dB** (96.0 / 89.6 %). Limits on the score people: 90 % together and 85 % of women's and of men's; sentences with nobody else moved by more than .5 semitone in at most 5 %; and B, D, J8, J9 and J10 hold with it wherever they hold without it. If one is missed, it goes.
11. *(5:52 PM, after D's score half had been read.)* **D missed both limits:** the difference as the page says it lay within 1 semitone of Praat's in 84.4 / 86.8 % of the score people's pairs (limit 95), "higher" or "lower" was wrong in 4.1 / 2.3 % (limit 2). Nearly all of it is one thing: the page counts the low, creaky ends of a sentence, Praat calls them no voice, so the page's number lies 1 to 3 semitones lower where somebody creaks. Which of the two is "the" pitch of a sentence nobody can say; so **the number of semitones goes from the sentence.** What stays: "Your last try was higher (lower) than before", from **T** semitones on; under T only that the two lie close together. T = the smallest of 1.5, 2, 2.5, 3 at which, on the look people, at most 2 % of women's and of men's are wrong (Praat has the opposite, or less than .3); the score people have to hold the same limit. They have been read once already, for T = 1; a larger T can only take claims away. If it is missed, the next larger T that holds there is taken and called what it is, chosen on them. Z stays (chosen 2 on the look half; score 77.5 / 81.6 % of the pairs within 2).
