# Training's first visit: when a sentence is over, whether the changed voices are what the page says, and what it may say about a try (result, 2026-12-27)

Plan, committed before anything was scored, with eleven amendments, the first ten made on the "look" people only: [training-first-visit-plan-2026-12-27.md](training-first-visit-plan-2026-12-27.md). Public recordings only; women / men apart. The page's own chain (real pitch worker with the released network and voice detector, real hook, `mic.js`, `judge.js`, `shaper.js`, `player.js`) on a clock of its own, in Node: **no microphone, no loudspeaker, no phone.** Scripts: `scripts/training/first-visit/`.

**Sections 1 to 5 are the first round. What changed after three people had gone through the built page is in section 6, and it wins.**

## In short

- **"Your pitch came along" is left out.** For an example of 2 semitones, which is what a first visit copies, one person's sentences differ too much by themselves: a limit that keeps an unchanged voice from being told so tells less than half of the good copies. From 4.5 semitones on it is still missed (below). The page shows the three numbers and lines and lets the ears judge.
- **"It went back to your everyday voice" (own words) is left out:** it held for reading, not for free talk.
- Said, and held on people it was not made on: after a single try *louder, or nearer*; *further than the one you heard*; *couldn't read*. On the last screen, since section 6: the last try is *higher* or *lower* than before, from 1.5 semitones on. (*The other way* and *stayed near your usual voice*, over three tries, held too, but are gone: the screen shows and plays the last try only.)
- **Two usual sentences.** With one, three limits of what is still said are missed (J8 unread, J9 further, J10 further); a third brings nothing that a first visit could use.
- The changed voices are what the page says they are: pitch and formants, every kind of voice.
- A sentence is over 1.1 s after its last voice. That cuts almost nobody and is a little slower than wanted.

## 1. The end of a sentence

By the plan's rule P = 1.1 s: none of the five candidates held both limits on the look people; 1.1 is the shortest that cut at most 1 %. Score people (28 of 52: 14 women, 14 men; the logs of the others were not there yet, and this was not said; all 52 are in section 6; sentences of 2 to 11 s read at home):

| | cut before the last voiced sound (at most 1 %) | known within 1.5 s (at least 95 %) |
|---|---|---|
| still, n 112 / 112 | 0.9 / 0 % | **84.7 / 86.6 %** |
| at a desk, n 56 / 56 | **1.8** / 0 % | **89.1 / 87.5 %** |
| loud room, n 56 / 56 | 0 / 0 % | **92.9 / 94.6 %** |

Missed: E2 everywhere; E1 for women at a desk by one sentence of 56, the same sentence that is cut in the still room, with a rest of over 1.5 s in it. The page answers 1.2 to 1.3 s after the last voice (middle), 95 of 100 within 1.5 to 2.1 s; it never missed an end. For comparison P = 0.9 on the same people: cut 0.9 / 0.9, 1.8 / 0, 0 / 1.8 %, in time 92.8 to 100 %.

Free talk (5 + 5 people, 105 pieces): a rest of 1.1 s inside a piece in 22.9 % of them, so free talk is over by the amount of voice. 20 s of voice take 25 to 37 s, one person 70 s: that one meets the limit of 60 s.

## 2. The changed voices

34 people (8 deep, all men; 8 light, all women; 8 thin, 4 / 4; 10 with real creak, 5 / 5), 297 changed versions, against "as you said it" of the same take.

| | limit | result |
|---|---|---|
| V1 pitch moved as said (Praat) | .3 st in 95 % | 100 %, most .02 st, every kind |
| V2 formants moved as said (Praat, Burg) | 4 points in 90 %, right side 99 % | 100 %, 100 %, every kind |
| V3 at Voice Shaper's lowest pitch the page says what was made | always | yes: a deep voice asked for -2/-12 gets, and is told, 0/-12 |
| V4 equal loudness as played | 1 dB in 95 % | **missed at first: 80.1 %** (creaky 59, deep 81, thin 86), at most 4.2 dB softer. A voice with high peaks cannot reach -20 LUFS without clipping. All sounds are now at -24 LUFS: the highest of -20 to -25 that holds on the odd half of the voices (98.8 %); the even half, not used for it: **95.2 %**, one voice still up to 2.9 dB off |

The formant search has to widen with what was asked for (Praat's upper limit times 1 + percent); with a fixed one it says so in 80 %.

The released resonance network as a second ruler (238 versions with a resonance change): all to the right side, within 4 points in 90 %, but only 70 % for light voices, where it reads 1.15 times what was made (+16 % reads +21 % for women). With only the pitch moved by 3 semitones it reads .3 % (middle; most 1.9 %).

Pitch track: with the values the line draws 92.5 % of the original's moments keep their pitch within 5 %, with every posted value 86.6 % (odd voices; even ones 92.3 / 86.1): the drawn ones are used.

In Chrome with all models (headless, this PC): all four versions there about 2 s after the second sentence was over, the screen between included (two visits). In Node one changed voice after 1.0 s, three after 1.6 s (middle), the slowest first one 4 s with other work running.

## 3. What is said about a try

Look people chose (16 of ears, 9 of avid): middle pitch = the mean without the highest and lowest fifth; a second saying scatters by 1.1 / 1.0 st around a person's middle. *Unread* above 40 % of uneven values and holes over .1 s. With two usual sentences: .4 st taken off for each dB louder, came and other from 2.6 st, stayed within 2.0 st, came and stayed only for examples from 4.5 st. The scorer's four checks held (section 4 of the plan).

Score people: 24 of ears, 18 of avid; n = people with enough sentences. Two usual sentences, three tries, mean over people [90 % interval]:

| | limit | women | men | |
|---|---|---|---|---|
| J1 unchanged, "came" | ≤ 5 % | 0.7 [0.1, 1.7] n 15 | 0.2 [0, 0.7] n 22 | held |
| J2 unchanged, "other" or "beyond" | ≤ 5 | 0.8 [0.1, 1.8] | 0.2 [0, 0.7] | held |
| J3 loud against usual, "came" or "beyond" | ≤ 5 | 0.4 [0, 1.3] | 1.7 [0.3, 3.4] | held |
| J3 normal against soft, same | ≤ 5 | 0 n 3 | 0 n 10 | held |
| J4 only nearer: "came", "other", "beyond" | ≤ 5 | 1.3 [0.3, 2.5] n 12 | 2.5 [0.3, 4.7] n 12 | held |
| J5 a perfect copy of 4.5 st, "came" | ≥ 90 | **84.3** [74.8, 93.0] | 90.6 [83.1, 96.1] | **missed** |
| J5 a perfect copy of 5.5 st, "came" | ≥ 90 | **89.1** [79.3, 97.8] | 92.6 [85.2, 98.1] | **missed** |
| J5 the example itself as the try | 100 | **90.6** | **93.6** | **missed** |
| J6 a perfect copy, "stayed" / "other" / "beyond" | ≤ 5 / 1 / 5 | 1.7 / 0 / 0.6 | 0.9 / 0 / 0.3 | held |
| J7 nearly all creak, anything about the pitch | ≤ 5 | 0 n 2 | 0 n 4 (9 takes in all) | held, few |
| J8 ordinary tries, "unread" / "louder" | ≤ 5 / 5 | 1.8 / 0 | 3.3 / 0 | held |
| J9 one try, a copy, "far" / "louder" / "unread" | ≤ 5 each | 3.4 / 0.1 / 4.9 | 1.1 / 0 / 3.7 | held |
| J9 one try, pitch to be left alone and unchanged, "far" | ≤ 5 | 4.6 [1.6, 8.2] | 1.8 [0.5, 3.6] | held |
| J10 5 st too far, "beyond" | ≥ 90 | 93.7 | 95.1 | held |
| J10 the same after one try, "far" | ≥ 90 | **87.7** [82.7, 92.6] | 91.1 | **missed**: a hint that does not come |

*Three* usual sentences: J5 at 4.5 and 5.5 st 93.8 / 92.9 and 97.5 / 94.9 %, but the example itself 92.9 / 94.2 instead of 100 %, so "came" misses there too. *One:* never "came" or "stayed"; J8 unread 5.5 / 4.3, J9 far 7.1 / 2.8, J10 88.3 / 92.3 and 83.9 / 88.6 %.

**Found beside the plan's cases: much softer tries.** Usual sentences said loud and tries said normally (8.7 dB softer) were told "came" for an example downward in 11.2 / 17.4 %: a softer voice falls by itself, and more than .4 st a dB. Since then nothing is said when the tries are 6 dB or more softer. That rule was added after the score was seen; it can only take claims away (0.1 / 1.6 % now, nothing else in the table moved by more than .1).

Also seen: pieces with a quarter of real creak or more (22 pieces, 2 women, 4 men): unread 13, louder 3, stayed 5, unsure 1. Readers asked for a *high* voice (moved 10.3 / 13.9 st) were told louder 14, further 7, unsure 3 of 24; for a *low* one (-2.1 / -0.5 st) unsure 22 of 24; for a *loud* one louder 18, unsure 6.

**Why the numbers are what they are.** Nobody on hand says one sentence several times the same way. A "second saying" is another sentence of the same person with the words' part taken off as well as others' readings tell it, so it scatters more than a real one would. With real repeated sentences "came" could well hold for 2 semitones; nobody knows. That needs people who say one sentence five times, twenty or so, and is the one measurement that would bring the finding back.

## 4. The other three

- **Her voice today.** The first 8 s of readable voice lie within 1.5 st of all the rest: reading 91.7 / 91.7 % (n 12 / 12, limit 90), free talk 100 / **60 %** (n 5 / 5): **missed.** Against Praat within .5 st: reading **91.7 / 75 %**, free talk 100 / **80 %** (limit 95): **missed**, most 1.2 st. The pitch itself is not the reason: on the same moments the two agree within .25 st for 32 of 34 people (the others .5 and .65); Praat leaves more of the low, uneven moments out. So the number is right for the seconds that were heard, give or take a semitone, and may be said of those: not "your voice today".
- **Two voices.** The same voice with other words, one sentence each, "apart" (3 st): **7.7 / 9.2 %** (limit 5); 5 st apart told so **84.6 / 87.9 %** (limit 95): **missed.** The number is a measurement of the two sentences on the screen and may be said of those, not of the two voices. A creaky everyday voice is mostly "unread" (68 to 100 %; one person each), and where a number came it was over 1.5 st off.
- **Own words.** Voices 8 semitones apart: a voice that stays told "back" 4.9 / 0 % in reading, **7.5 / 13.3 %** in free talk (limit 5); 6 s back found in 100 / 97.2 and 95.2 / **82.7 %** (limit 90); all the time in the old voice told "stayed" 0 / 0 and 0 / **3.3 %** (limit 1). **Left out.**

## 5. What this cannot tell

No real repeated sentences; readers, not people who are practising; no drift over a visit; no microphone, loudspeaker or phone, no gain control; made-up rooms; avid's women are three with enough sentences. The people of ears speak American English, those of the free talk Icelandic.

## 6. The second round: five rules (amendments 7 to 11)

Same recordings, same chain; "look" chose, "score" counts, women / men. Scorer: `rules.mjs`, `ends.mjs`, `findings.mjs`.

**A. Was that the whole sentence?** A cough, or half of the sentence, counted. How much voice twelve syllables have: 170 sentences of 42 look people, .24 / .23 s a syllable (middle). With **1.9 s** the fewest are wrong, and a try is "a part" under **.75** of the usual sentence's voice.

| score people | limit | women / men |
|---|---|---|
| a whole sentence has less than 1.9 s | ≤ 5 % | 3.1 / 1.0 % (n 97 / 97; 22 + 24 people), held |
| half of it has less | ≥ 90 | 95.9 / 97.9, held |
| the same words said softly or loudly, called "a part" | ≤ 5 | 1.7 / .7 (n 116 / 296; 6 + 12 people), held |
| half of them, called so | ≥ 90 | 100 / 99.7, held |

The end of a sentence with it, **all 52 score people**: cut in a still room .5 / .5 % (n 208 / 208), at a desk 1.0 / 0, loud 0 / 1.0 (n 104 / 104): held, as with 1.2 s. Within 1.5 s: 83.1 / 80.7, 87.4 / 78.8, 85.6 / 87.4 %: **missed** as before, and up to 4 points less often than with 1.2 s.

**B. The number beside a take** stays the middle of all values, none from .4 of unreadable voice on: without uneven stretches *more* of the creaky look people's numbers were over 1 semitone off (9.2 / 2.5 % instead of 6.0 / 2.0); a stricter limit leaves over 5 % of ordinary sentences without a number. Against the laryngograph, creaky people's sentences (score, n 105 / 278): within 1 semitone 92.4 / 94.6 % (limit 90), most 6.9 off; against Praat, ordinary ones (n 191 / 189) 92.7 / 95.2 %; without a number .5 / 1.6 % (limit 5): held.

**C. Somebody else talks beside the user** (another reader, 5 s longer). **As planned, missed on the look people already and not used:** beside a voice 12 dB softer, a television in the same room, the page notices the end of 8 / 6 % of the sentences within 2.5 s (score), and the lowest limit tried would bring 75 / 69 (look). The user has to press Done. For the *number* alone, and a voice 20 dB softer (another room), what is 12 dB softer than the loud part of the turn is left out:

| score people | limit | without | with |
|---|---|---|---|
| within 1 semitone of the same sentence alone, n 78 / 78 | ≥ 85 each, 90 together | 38.5 / 28.2 % | 100 / 92.3 %, 96.2 together: held |
| nobody else there, moved by more than .5 semitone, n 208 / 208 | ≤ 5 | | 1.0 / 2.4 %: held |
| beside a voice 12 dB softer, within 1 semitone | none | 25.6 / 23.1 % | 35.9 / 34.6 % |

**D. The last try beside "Before".** "About 2½ semitones higher" **missed:** within 1 semitone of Praat's difference in 84.4 / 86.8 % (limit 95; 1305 / 1271 pairs, 12 + 12 people), the wrong side in 4.1 / 2.3 % (limit 2). The page counts the low, creaky end of a sentence, Praat calls it no voice; where somebody creaks the two differ by 1 to 3. So no number of semitones is said. *Higher* or *lower* from **1.5** on, the smallest that held on the look people (wrong .7 / 0 %): score **1.9 / .3 %** (limit 2; n 791 / 776), held. These people had been read once before, for 1 semitone. Two sentences of one voice lie within 2 semitones in 76 / 79 % (score); an unchanged voice is told "close together" in 58 / 67 %, else higher or lower, and the line under it says that one try can land there by chance.

**One try, counted again** with all of this (score, n 17 / 24 people): unread 4.7 / **5.2 %** (limit 5), louder 0 / 0; a perfect copy told "far" 2.5 / 1.1, louder .4 / 0, unread 4.9 / 4.8; the pitch to be left alone, told "far" 4.9 / 1.8 (all ≤ 5): held but for .2 points (men, unread). Five semitones too far, told so: **86.4 / 89.0 %** (limit 90), on the last screen **85.6 / 87.5**: missed; a hint that does not come.

**E. One's own words against the first talk** instead of the sentence. An unchanged reader's later 20 s lie more than 2 semitones from it in 5.0 / **8.6 %** (score, limit 5; n 140 / 116 pieces of 12 + 12 people; look 9.5 / 6.8), 95 of 100 within 2.4: **missed for men.** Against the sentence, as it was, 9.3 / 17.2 %. So the line of the talk is the better of the two and is drawn, with its number; nothing is said about how one's own words lie to it.

Not measured: whether 8 s without a voice are the right time to ask about the microphone. And whether a beginner is helped by any of this.
