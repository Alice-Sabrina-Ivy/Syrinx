# Voice Shaper: one press goes to the end, its resonance aimed (result, 2026-12-30)

Plan, committed before anything was counted: [voice-shaper-aimed-end-plan-2026-12-30.md](voice-shaper-aimed-end-plan-2026-12-30.md). In the app: [master.js](../src/voice-preview/master.js), [session.js](../src/voice-preview/session.js).

*(Later the same day the user decided that a press goes one of ten places ([small presses](voice-shaper-small-presses-2026-12-30.md)). Where the ends lie is as counted here; "one press" below is now ten, or a drag. Wordings marked "corrected" were put right after somebody else had counted again, section 7.)*

**In short.** One press on "More masculine" or "More feminine" now goes to the end of that side, and the resonance there is chosen for the voice that spoke. Who comes from the other side ends in both bands of that side in 98 % (women) and 99.7 % (men) of the sentences of 272 people who had no part in choosing `HEARD` (corrected: 20 of them, women of EARS, are those on whom the line without a reading had been picked; without EARS it is 98.1 and 99.6 %); with the press of before it was 54 and 56 %. Who is there already is led out of it much less often: past the band 9 and 12 %, before 81 and 78 % (corrected: this said "no longer". Where the pitch has no way left it still happens to 36 % of the women from 235 Hz up and 41 % of the men under 90 Hz, by two steps at the most; before to 92 %). **Three limits are missed**: one very wrong reading in 1,454 sentences, one of 25 women's voices going down that the quality model calls much worse, and the app's gender model says "man" for 76 % of them, not 80.

## The rule

| | |
|---|---|
| Pitch of the end | as before: .7 of the way to 255 or 85 Hz |
| Resonance of the end | so that the finished sound lies at the middle of that side's band, or half way from the own voice to the band's far edge, whichever is further out; divided by what the app's reading shows of a finished sound (.88 down, .89 up; corrected: the sound itself goes all of it, 1.00 by its outline); -21 and +26 % at most |
| At least | half a just heard step together with the pitch (`HEARD`, chosen on 108 VCTK people as the plan says) |
| Without a reading | .0175 a semitone of the pitch's way, at least 10 % |

For 99.6 % of the women's and 97.6 % of the men's sentences from the other side "whichever is further out" is the middle, to the step; for the rest it is one step more (one sentence: two). The three women's voices whose press a listener had called a man get the same Hz and the same % as was listened to; a check in `master-test.js` holds them. The plain formula has no floor: for 15 % of the women and 23 % of the men it is now less resonance than two presses gave before, because they need less.

## 1. On paper (the app's own files; 272 people of LibriTTS and EARS, 1,454 sentences)

| From the other side | women, "More masculine" | men, "More feminine" | limit |
|---|---|---|---|
| middle of the press | 109 Hz, -15 % | 200 Hz, +18 % | |
| both bands | **98.4 %** (before 54.2) | **99.7 %** (before 55.7) | 90 |
| deepest / highest third | 98.8 / 98.0 | 99.6 / 100 | 85 |
| past the far edge | .3 % | 0 % | 3 |
| without a reading, both bands | 85.7 % (past 5.9) | 85.0 % (past 7.9) | 70 |
| lands within two steps of where the right reading would lead | 98.2 % | 98.2 % | 95 |

| There already | women, "More feminine" | men, "More masculine" | limit |
|---|---|---|---|
| middle of the press | 235 Hz, +5 % (before +10) | 95 Hz, -5 % (before -9) | |
| inside the band before, past it afterwards | **8.7 %** (before 81.3) | **12.2 %** (before 77.9) | 15 |
| less than one just heard step in all | 15 % (before 4) | 30 % (before 6) | told |
| no step of resonance, pitch alone | 10 % | 11 % | told |
| "This is only a small change." | 19 % (before 8) | 36 % (before 15) | told |

A reading was there for 99.8 % of the sentences. **The biggest single harm of a wrong reading: 4.76 steps outside the band (limit 3): missed**, by one sentence of a woman who reads aloud with voices: 120 Hz in this sentence, 170 to 268 in her others, and read as a man's. The second worst is 2.0. Without readings the biggest harm would be 6.1 steps and only half of the sentences would land within two steps, so the end stays aimed. On VCTK everything else of the table was kept: the other microphone's truth 99 / 99 % in both bands (limit 85), noise 20 and 10 dB under the voice, 30 dB softer and nothing over 4 kHz 95 to 100 % (limit 80), biggest harm 2.4 steps (limit 4).

The green frame after one press on the button of the own goal: Resonance says "fits your goal" in 91 % (women, feminine), 100 % (men, feminine), 99.6 % (women, masculine) and 87 % (men, masculine); "past your goal" in 5, 0, 0 and 6 %, which are voices that were over the far edge, or nearly, by themselves.

## 2. Finished sounds (the app's own worker, its network; 50 people, one new sentence each, 25 women and 25 men)

| Aimed (the press of before) | women down | men up | women up | men down | limit |
|---|---|---|---|---|---|
| the sound itself reads inside the band | **100 %** (56) | **100 %** (72) | | | 85 |
| past it | 0 (0) | 0 (0) | 0 of 22 (68 %) | 0 of 19 (79 %) | 5 / 15 |
| UTMOS against the recording, mean | -.29 (-.27) | -.17 (-.13) | -.10 (-.12) | -.03 (-.13) | -.32 |
| worst; at -.8 or worse | **-1.06; 1** (-.91; 1) | -.65; 0 (-.44; 0) | -.70; 0 (-.78; 0) | -.17; 0 (-.45; 0) | none |
| pitch beside what was ordered, most | 2.5 % | 1.7 % | 1.2 % | 1.4 % | 3 |
| voiced time lost, mean | 2.4 % | 2.5 % | 2.1 % | 2.2 % | 7 |
| voices with new short flashes over 6 kHz | 0 (0) | 0 (0) | 0 (0) | 0 (0) | +1 |
| the app's gender model: "man" / "woman" | **76** / 0 % (24 / 44) | 0 / 100 % (4 / 88) | 0 / 100 | 100 / 0 | 80 / 0 |

- **UTMOS, missed for one woman going down.** The press of before had the same voice at -.91. In her picture nothing is broken: every harmonic is there, 2 % of the voiced time is lost, the pitch is right, no flashes. As the plan says, the press stays: it was taken by ear. In an earlier count of other sentences it was three of 25. Nobody has listened to these voices.
- **The gender model, missed by one voice** (19 of 25; 20 were wanted). Six lie between, the nearest to "woman" at -1.3; none is called a woman, with the press of before eleven were. It is a machine that learned from other people's readings.
- For men going up and for both "there already" the machine says what was wanted. That is a hint: **nobody has listened to a voice going up.** The numbers for coarse damage are no worse than before there.
- Without a reading: 88 % inside the band on both sides, 8 (women down) and 12 % (men up) past it.

## 3. Waiting (`wait.mjs --by=press`, a desktop 25 % busy, three voices, three rounds; the build of before at the same time)

| | now | before | limit |
|---|---|---|---|
| it is known where the voice lies | .11 s after the screen (.08 to .17) | 1.1 s | told |
| both sounds are there, middle; longest | 2.9; 3.3 s | 3.1; 3.3 s | 6 s |
| a press on one that is there | 5 to 25 ms | 6 to 25 ms | 150 ms |
| a press .3 s after the screen: first sound | 1.20 s (1.08 to 1.73) | 1.18 s (.01 to 1.59) | +.25 s, none over 4.3 |
| no resonance network: the sounds are asked for | .02 to .05 s | | at once |
| its server never answers | 1.99 to 2.01 s | | 2.0 to 2.3 |

The reading comes sooner than before because it no longer shares the worker with a sound. So on this computer nobody can press before it. With the answer held back by a second: the press goes by the longer line, its sound is there after 1.40 s (four presses), no thumb and no sound changes when the answer comes, the other side is then made aimed. On a slow computer or a phone the answer will take longer; **neither is measured**.

## 4. The page

`voice-preview-smoke.mjs`, all parts, at 360, 402, 448, 1024 and 1440 px, with the network; "walk" and "goal" at 402 px without the model host, "walk" without the voice maker's network and with a damaged one: all as wanted ("goal" at the second run: a new check of its own had not reckoned with a voice that lies over 255 Hz by itself; the page was right). Changed because the rule is another one: a press leads to 10 of 10, the second one only plays once more; who is in the goal's frame already stays in it (until now the check wanted "past your goal"). New: dragging back to a place in between.

Fifteen parts of the rule, each taken out once in a copy of the code: the unit tests notice every one.

## 5. What this changes for somebody who uses it

- After one press the pressed button is the pale, dashed one at once: there is no more of that side. Until now that came with the second press.
- Somebody who is there already hears less than before, and is told more often that it is only a small change.
- "New sentence" and Back, "Less noise" on and off, and Reset make the two sounds ahead anew, by the reading of the sentence that is then used.

## 6. Limits

One listener, three women's voices down, none up. Readers who read English aloud, most in quiet rooms; nobody who trains their voice, no children. "Man" and "woman" are what the collections say of their readers. The collections' numbers of how far a sound goes come from the same network that says where a voice lies. No phone.

## 7. Counted again by somebody else (evening of 2026-12-30)

With the rule written anew from the plan's words, and 1,167 sentences and 134 finished sounds that nobody had counted before. The rule, the paper numbers and the order of the work were confirmed. What did not hold, or was said wrongly:

- **The mean of UTMOS for women going down is over its limit on 20 fresh women:** -.35 (allowed -.32; the press of before -.25). Together with this note's 25 and 15 deep-voiced or dark ones: -.27 against -.23. Nobody at -.8 or worse, and nothing torn in the pictures of the worst.
- **"Pitch within 3 %, every one" does not hold on new people:** 8 of 134 sounds, with the press of before 6 of 134. Where both have a pitch at the same moment it is right to .6 %; the middle is taken over other moments.
- **The very wrong reading comes again** about as often: one man of 1,167 sentences ends 4.4 steps outside (allowed 3; before 3.4). Of 5,242 presses 6 end more than one step further out than with the press of before.
- Another voice in the room that goes on after the sentence pulls the reading by two steps or more in up to 55 %; both bands are then reached by 45 to 60 % (before: 15 %).
- The plan's row 4, "a press is heard", has a limit of .35 of a just heard step: that is less than most people hear. By the table above 15 and 30 % of those who are there already get less than one step in all. And its section 7 gives 5:15 PM; the commit is from 5:13 PM, before the test people were counted.
