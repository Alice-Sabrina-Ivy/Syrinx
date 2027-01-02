# Voice Shaper: one press goes to the end, its resonance aimed (plan, 2026-12-30)

**State: the plan, committed before anything of section 4 was counted.** Result: `voice-shaper-aimed-end-2026-12-30.md`. No limit is moved after its number has been seen; a miss is called a miss. Semitones are for this file and the code only; the page says Hz and words.

## 1. Why

One press on "More masculine" went to place 8 of 10 (a woman of 210 Hz: 127 Hz, resonance -11 %). Four women moved like that were heard as "a woman" or "either". Asked blind, with other people's voices: pitch as in that press and resonance **aimed** at the middle of men: either, either, a man. Pitch at the slider's end, 108 to 112 Hz, and the same resonance: **a man, three of three; two called "real", one "almost"**. One listener, three voices a kind; a published study with 19 listeners says the same of both parts together (Fuller et al. 2014: nine in ten "man" near 111 Hz with the voice made larger by a factor of 1.2). Upwards nobody has listened. There only machines speak for it, and that the same rule should hold on both sides.

Decided by the project's lead on 2026-12-30: that second kind is built, on both sides, for everybody.

## 2. What is known before this plan (no limit is set on these)

- The scale is the resonance network's own, from its weight file (ln): men's band -.115 to +.004, middle -.051; women's +.032 to +.164, middle +.094. One step of the slider: .023.
- On paper, with other code, one sentence a person: resonance not aimed, at the first press, 50 % of 197 women end in both bands of the men and 62 % of 176 men in both of the women; aimed 97 and 88 % (the men there at the first press's pitch, which 52 % of the deep ones do not bring into the band).
- **How far a finished sound really goes**, of what was ordered (the 108 voices of the [frame's note](voice-shaper-resonance-goal-2026-12-30.md), both parts moved, the app's better sound): women down .86 (188 sounds), men up **.89** (124; at the end alone .89, 62), women up 1.02, men down 1.01; the rest scatters by half a step, women up by .8.
- 25 women at that end, other sentences: UTMOS -.28 in the mean against the recording, **three of 25 at -.8 or worse** (none, three at -.5 or worse, with today's press). Nothing broken was seen in their pictures, and nobody has heard them.
- Who is there already: one press today takes 70 % of the women out of the women's resonance band at its far end, and 56 % of the men out of the men's.

## 3. The rule

1. **One press goes to place 10**, on both sides, for everybody. Dragging keeps every place; the places lie on the straight way from the own voice to the end (the end already held to the slider's own ends, -21 and +26 %). Pitch there as before: .7 of the way to 255 or 85 Hz.
2. **Where the resonance of the end should lie** (`home`, the reading of this very sentence): **at the middle of that side's band, or half way from the own voice to the band's far edge, whichever is further out.** So who comes from the other side comes to the middle; who is at the middle already goes on by half of what is left and stays inside; who is over the far edge already does not go on. The way there is divided by what a sound really goes: **down .88** (what was listened to; .86 is measured here and a third of a step away), **up .89** (the count with the most voices, both parts moved; the .95 of an earlier one came from 14 men).
3. **It has to be heard.** Pitch and resonance together make at least HEARD just heard steps (1.95 semitones and 1.73 of size, Gaudrain and Baskent 2018), the resonance giving what the pitch does not. HEARD is chosen in section 4.1 from 1, .5 and 0 (0: only the band counts).
4. **Without a reading** (no network, the sentence says too little, the answer is not there yet): .0175 a semitone of the pitch's way, the distance of real people, at least 10 %, the same ends.
5. "This is only a small change. The small sliders can go further." stands after a press whose whole way is under 1.1 just heard steps (until now: whose pitch goes by less than a semitone).
6. **When the answer comes.** The two sounds made ahead are ordered when the reading is there, or the worker says that there will be none, at the latest **2 s** after the screen; a reading that comes later than that orders them anew, as long as nothing has been pressed. Somebody who presses first is not kept waiting: that press goes by 4. **The aim of the big slider changes only while it stands in the middle, or when a press takes it over to the other side**: no thumb and no sound changes by itself.

## 4. What is counted

"From the other side": women who press "More masculine", men who press "More feminine". "There already": women who press "More feminine", men who press "More masculine". Whether somebody is a woman or a man here is what the collections say of their readers.

### 4.1 On paper, with the app's own files (`master.js`, `place.js`, the pitch network)

Every sentence is once the one sentence; the truth is the mean of the same person's others; where the finished sound lands = truth + what was ordered times the number of section 2.

- **Development, for HEARD alone:** VCTK, 108 people, two microphones, 21 sentences each. **Taken: the largest HEARD with which at most 15 % of those whose true place is inside the band of the side they press for are past its far edge afterwards, women and men each.** If even 0 misses that: 0, and it is said.
- **Test: people on whom no number of the rule was chosen:** LibriTTS (231 people, 5 sentences each) and EARS (40 people, 8 each).

Limits, on the test people, women and men each:

| | | limit |
|---|---|---|
| 1 | from the other side: pitch and resonance both in the bands of that side | ≥ 90 % |
| | the deepest and the highest third of each | ≥ 85 % |
| 2 | from the other side: past the band's far edge | ≤ 3 % |
| 3 | there already, inside the band before: past it afterwards | ≤ 15 % |
| 4 | a press is heard: whole way at least HEARD, less .15 for the whole steps | everybody |
| 5 | a wrong reading: lands within two steps of where the right one would have led | ≥ 95 % |
| | the biggest single harm: further outside the band than with the right reading, by | ≤ 3 steps |
| 6 | without a reading, from the other side: both bands | ≥ 70 % |
| 7 | the other microphone's truth (VCTK), from the other side: both bands | ≥ 85 % |
| | spoiled sentences (VCTK; noise 20 and 10 dB under the voice, 30 dB softer, nothing over 4 kHz), each kind: both bands | ≥ 80 % |
| | the biggest single harm in all of these | ≤ 4 steps |

Told beside it, without limits: today's press on the same people; who gets less than one just heard step; how often the reading is missing.

### 4.2 Finished sounds: the app's own worker with its network

The ten VCTK people held back from the network's training and the 40 of EARS (it has never learned from them): one sentence or piece each, drawn by lot (seed 20261230), none that was counted or listened to before. For both buttons: aimed, without a reading, and the press of before (commit b6dfc658).

| | | limit |
|---|---|---|
| 8 | from the other side, aimed: the finished sound itself reads inside the band, women and men each | ≥ 85 % |
| | past it | ≤ 5 % |
| 9 | there already, own voice inside: the finished sound past the band | ≤ 15 % |
| 10 | UTMOS, an alarm for coarse damage only, against the recording, each of the four groups: mean | -.32 or better |
| | a voice at -.80 or worse | none |
| 11 | middle pitch of the finished sound, read by the app's pitch network, beside what was ordered | ≤ 3 %, every one |
| | voiced time lost, mean | ≤ 7 % |
| 12 | new short flashes over 6 kHz, that border moved with the resonance: in how many voices more than with the press of before | ≤ 1 |
| 13 | the app's gender model, women pressing "More masculine": at -3.11 or lower (what the one listener called "a man") | ≥ 80 % |
| | over -1.06 (what was called "a woman") | none |

Row 13 for men pressing "More feminine" is told as a hint: nobody has listened there. **Row 10 will probably be missed for women going down** (section 2). Then every voice at -.80 or worse is looked at (picture, pitch, lost time, flashes) and told; the press stays, because it was taken by ear, unless one of them is broken, not only different. Missed in a group that nobody has listened to: the press of before is put beside it, and if the new one has more voices at -.80 or worse than that, by more than one, the end of that side goes back to what keeps it.

### 4.3 Waiting (`scripts/voice-preview/wait.mjs`, the built app, three voices, three rounds; the build of before beside it)

| | | limit |
|---|---|---|
| 14 | the reading is there after the screen | told |
| 15 | both aimed sounds are there after the screen | ≤ 6 s, every one |
| 16 | a press on one that is there | ≤ 150 ms |
| 17 | a press .3 s after the screen, before the reading: the first sound, middle | not over .25 s longer than before |
| | none over | 4.3 s |
| 18 | no resonance network: the first order goes out | as soon as that is known |
| | a server that never answers | 2.0 to 2.3 s |
| 19 | a press before the reading, then the reading comes: thumbs and sound | unchanged |

### 4.4 The page

`voice-preview-smoke.mjs`, all parts, five widths, with the network; "walk" and "goal" at 402 px also without it. All as wanted; a check is changed only where section 3 changes what is right, and the result says which.

## 5. If something is missed

1, 2, 5, 7, 8 on a side: that side's end is not aimed, and goes by 4 (without a reading) if that keeps more. 3 and 9: said; HEARD is not chosen a second time. 6: the numbers are said, the rule stays (there is nothing better to go by). 11, 12: that side goes back to the press of before. 13: said; it is a machine. 14 to 19: repaired and counted again once, both counts told.

## 6. What this cannot say

Whether somebody hears a woman or a man: one listener has judged three voices going down, nobody any going up. Readers who read aloud in English, in quiet rooms; nobody who trains their voice. No phone.

## 7. Added on 2026-12-30, 5:15 PM Central, after the development people, before anything of the test people was looked at

**HEARD = .5**, by the rule of 4.1 (108 VCTK people, 4,536 sentences). Of those whose true place is inside the band, past it after the press: women 21.3 / 12.1 / 7.4 % with HEARD 1 / .5 / 0, men 23.9 / 9.4 / 7.1 % (the press of before: 73 and 75 %). The largest with 15 % or less for both is .5: a semitone of pitch, or 5 % of the resonance, or something of each. All other limits of 4.1 that VCTK can show are kept with it.

*(Added after the count, 2026-12-30, evening; nothing above was changed. Corrections: 20 of the 272 test people are the EARS women of section 2. Section 7 was committed at 5:13 PM. More in section 7 of the [result](voice-shaper-aimed-end-2026-12-30.md).)*
