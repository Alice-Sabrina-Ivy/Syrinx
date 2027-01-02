# Voice Shaper: the false high sound where a voice ends (plan, 2026-12-30)

**State: the plan, committed before any recording of section 4 was counted.** Result: `voice-shaper-ends-2026-12-30.md`. No limit is moved after its number has been seen; what is added later stands in section 7 with its time. **Nobody here can hear.** These are measurements.

## 1. The fault

A man's sentence ends on "ways" (EARS, public). His voice dies away at 60 to 70 Hz. Behind it stand four more pulse marks, as close together as at 185 to 198 Hz, 21 ms in all and 30 dB under the loud voice; moved to double they sound at 376 Hz.

**It is not his voice, it is the mouth ringing on.** After the last pulse the sound swings at the mouth's lowest resonance (150 to 350 Hz with a nearly closed mouth) and dies away. That swinging repeats as evenly as a voice does, so `pitchMarks()` (`src/voice-preview/engine/grains.js`) takes it for more pulses. It gets in on three ways: by the engine's own look for weak ends that the pitch line has missed (`unheard()`; here), by walking on beyond the line's end, and by the pitch line itself. The first way asks whether a find goes with the voice beside it (`goes()`), but lets everything pass that is near the person's *usual* pitch: he is at 161 Hz mostly, so 190 passed, although the voice right before it was at 60.

## 2. How often (known when this was written)

A jump: the marks in the first or last 40 ms of a stretch are more than 1.4 times as close together as those before (or as wide apart); two marks or more beyond it. "Folds": people with a throat signal (laryngograph), which shows whether the vocal folds close there: *false* = at no more than .4 of the marks, *true* = at .7 or more.

| | recordings | stretches | end, jumps up | beginning, jumps up | end, down | beginning, down |
|---|---|---|---|---|---|---|
| the 23 measuring voices | 23 | 159 | 3 | 8 | 0 | 3 |
| packs (VCTK 80, LibriTTS-R 60, Common Voice 22 and Samrómur Milljón 60; 175 people) | 200 | 1,563 | 21 | 55 | 17 | 15 |
| throat signal, 12 people (PTDB-TUG, ARCTIC, FDA) | 500 | 4,271 | 41 | 76 | 47 | 25 |
| ... of these the folds say false / undecided / true | | | **31 / 8 / 2** | 33 / 24 / 19 | 5 / 10 / 32 | 2 / 6 / 17 |

- **An end that jumps up is nearly always false.** About 1.6 a minute of voice.
- **An end that jumps down is mostly true:** creak. It is left alone.
- **A beginning that jumps up is mixed.** Many voices do start high and loud and fall within 40 ms. Others grow out of nothing at the higher pitch, and a sound that grows is not a mouth ringing on; folds that swing without touching do not show in the throat signal. So it does not say enough there, and beginnings are left alone.
- Beside them, not in the table: short stretches of their own (up to 60 ms) within 50 ms behind a voice and 1.4 times as high or more. 5 of 4,271 in the people with a throat signal; the folds close at no more than 2 of their 6 to 16 marks, in all 5.

## 3. The repair

In `pitchMarks()`, after all marks are found. Nothing else in the engine changes.

1. From the end of a stretch the marks are taken off that (a) lie within the last 60 ms, (b) begin where the marks are suddenly closer together, on the middle more than 1.3 times as close as the seven before (the first one 1.2 times), (c) hold each at least 6 dB less sound than one of the three before, and (d) stand as close together as at 120 Hz or more. Two marks or more, or nothing. A stretch of fewer than four marks before them is left as it is.
2. A stretch of up to 60 ms that begins within 50 ms behind another goes, if it is 1.3 times as high, 120 Hz or more, and its marks hold 6 dB less each.

The marks go, the sound stays: what had marks is then treated as breath and consonants are, at its own time and its own swinging, only with the resonance moved.

The numbers were chosen on the 500 recordings of section 2. 1.2 to 1.5 and 4 to 10 dB were tried: from 1.25 up the share of false ones hardly changes, under it it falls. The 120 Hz are the mouth's: of ten places below that the folds close at about half of the marks (creak), over 220 Hz at 6 to 10 %. With these numbers, on those 500: 64 places, 286 marks, 1.45 s of 19.3 minutes; false 91 %, true none; the folds close at 11 % of the marks. Of the 31 false ends of the table 7 are left: their first pulses are as loud as the voice.

A second ruler says less: Praat finds a voice in the throat signal in 26 % of the time taken. It looks at 54 ms at once, so it hears a voice for some 20 ms beyond its last pulse; how much of the 26 % is that is not known. The longest such pieces were looked at: in two the voice before was read at half its pitch, and the first pulses taken are real.

## 4. On what it is counted

Before this plan was committed nothing of T and P was looked at or counted for this; their pitch lines were made. 330 sentences of T's and section 2's people were in an earlier check of this engine.

- **T:** 590 sentences of 13 *other* people with a throat signal (F01, F04, F05, F08, F10, M01, M04, M08, M09, M10 of PTDB-TUG, jmk and slt of ARCTIC, sb of FDA), 56 minutes.
- **P:** 200 sentences of 175 *other* people of the packs (80, 60, 60 as above, picked by crc32).
- **M:** the 23 measuring voices, seen before: 14 men to double pitch with the resonance along (+12 / +18 %), nine women down (-8 / -10 %), through the whole app's sound with the network e1.

## 5. Limits

| | | limit |
|---|---|---|
| a | T: ends that jump up (section 2's count) and are false | at most half of today's are left |
| b1 | T: places taken: mostly false (.4) | at least 80 % |
| b2 | T: places taken: mostly true (.7) | at most 5 % |
| b3 | T: marks taken at which the folds close | at most 20 % |
| c1 | T: surely voiced time without marks | at most .05 points more (section 2's people: .04, Praat's ruler) |
| c2 | T and P: marked time taken | at most .4 % of it (there .13 %) |
| d1 | T, P, M: every stretch that loses nothing | the same marks, number for number |
| d2 | P: every recording that loses nothing, grain engine at +12/+18 and -8/-10 | the same sound, bit for bit |
| e1 | P, +12/+18, the app's sound: places where the strongest swing under 1 kHz is over 1.35 times the recording's | at most 20 % (today's share is said beside it) |
| e2 | the level there against the recording's, on the middle | within 3 dB |
| e3 | new ends with a flash over 6 kHz that neither the recording nor today's sound has (8 dB over both within 10 ms, and less than 50 dB under the voice) | at most 1 in 30 |
| f1 | M: called natural (UTMOS), mean change of the 14 men, of the nine women | each not worse than -.01 |
| f2 | P: the same over the changed recordings at +12/+18 | mean not worse than -.01 |
| g | the app's JavaScript against the measuring's Python | the same pulses; -100 dB or better |
| h | the sentence of section 1 | no marks over 100 Hz in its last word's last 40 ms |

## 6. How it is decided

All limits hold: the repair goes in. If a, b, c, d, g or h is missed it stays out and the fault is described instead. If only one of e or f is missed, the miss is looked at and named, and it stays out as well unless the reason is a fault of the ruler that can be shown on the recording itself. One run. T and P are used up by it.

Deep falls (a voice at half its pitch at the end of a sentence, moved along) are another question and are not touched.

## 7. Added later

- 2026-12-30, 11:46 AM, after the count: limit a is missed, the repair stays out ([result](voice-shaper-ends-2026-12-30.md)). e and f2 were not counted any more.
- Correction to section 3: with the rule 10 false ends are counted, not 7: 7 of the 31, and three that count as such only after the cut. The 7 were counted on only the 39 recordings that had such an end before; the count on all 500 was ready at 10:58 AM, four minutes after this plan was committed. No limit was changed.
- After a second look, same day: section 1 is wrong about the cause. In that sentence the sound behind the last pulse grows again, by 15 dB, so the mouth does not merely ring on. And the rule of section 3 takes real voice, which none of the limits of section 5 shows ([result](voice-shaper-ends-2026-12-30.md), last section).
