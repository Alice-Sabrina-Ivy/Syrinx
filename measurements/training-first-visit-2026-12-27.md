# Training's first visit: when a sentence is over, whether the changed voices are what the page says, and what it may say about a try (result, 2026-12-27)

Plan, committed before anything was scored, with six amendments made on the "look" people only: [training-first-visit-plan-2026-12-27.md](training-first-visit-plan-2026-12-27.md). Public recordings only; women / men apart. The page's own chain (real pitch worker with the released network and voice detector, real hook, `mic.js`, `judge.js`, `shaper.js`, `player.js`) on a clock of its own, in Node: **no microphone, no loudspeaker, no phone.** Scripts: `scripts/training/first-visit/`.

## In short

- **"Your pitch came along" is left out.** For an example of 2 semitones, which is what a first visit copies, one person's sentences differ too much by themselves: a limit that keeps an unchanged voice from being told so tells less than half of the good copies. From 4.5 semitones on it is still missed (below). The page shows the three numbers and lines and lets the ears judge.
- **"It went back to your everyday voice" (own words) is left out:** it held for reading, not for free talk.
- Said, and held on people it was not made on: *louder, or nearer*; *I can't read this one*; *the other way*; *further than the one you heard*; *stayed near your usual voice*, that one only for examples of 4.5 semitones or more; after a single try *louder*, *further*, *couldn't read*.
- **Two usual sentences.** With one, three limits of what is still said are missed (J8 unread, J9 further, J10 further); a third brings nothing that a first visit could use.
- The changed voices are what the page says they are: pitch and formants, every kind of voice.
- A sentence is over 1.1 s after its last voice. That cuts almost nobody and is a little slower than wanted.

## 1. The end of a sentence

By the plan's rule P = 1.1 s: none of the five candidates held both limits on the look people; 1.1 is the shortest that cut at most 1 %. Score people (14 women, 14 men; sentences of 2 to 11 s read at home):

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
