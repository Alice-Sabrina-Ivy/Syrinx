# Voice Shaper: where the big slider "More masculine / More feminine" leads (2026-12-30)

Asked for by the user on 2026-12-30: one slider that moves pitch and resonance together, with the two single ones under it. This note is about the sound only: how far it goes, how far one press goes, and what was counted for that. The rules are in `src/voice-preview/master.js`; what is counted in the app itself is in [voice-shaper-big-slider-plan-2026-12-30.md](voice-shaper-big-slider-plan-2026-12-30.md).

Semitones ("st") are the unit of this note, never of the page. "e1" is the voice maker's network that was the best of that day (no file is published), "quick" the grain engine.

**Planned and chosen:** the plan was written before any sound was made and hashed, not committed (sha256 02ac5f65…; with the addition of section 4, 787693dd…). Its limits were not moved. **Two things were chosen after numbers had been seen: that a press goes 8 of the 10 places, and that the ends stay at .7 of the way.** What was missed is in section 3.

## 1. Where the path comes from

1,244 people of public recordings (110 VCTK, 240 LibriTTS, 894 of Common Voice 22 and Samrómur Milljón), each with a middle pitch and a tract size:

| | pitch, middle (VCTK / LibriTTS / Common Voice and Samrómur) | size against the average person |
|---|---|---|
| men | 106 / 112 / 103 Hz | -9 % (-14 to -3) |
| women | 196 / 196 / 228 Hz | +9 % (+2 to +17) |

From the middle man to the middle woman: 10 to 14 st and 19 to 21 % of size; through everybody 1.4 to 1.6 % a semitone, a single person lies 4 to 5 % beside that line.

- **Pitch:** an end lies .7 of the way (equal ways sound equal) from the own pitch to the outer end of the app's own ranges, 255 or 85 Hz; never under what the page allows the voice. .7 brings 106 Hz to 196 and 196 to 109: from the middle man to the middle woman and back.
- **Resonance:** 1.35 % a semitone of that way, at least 10 % at an end.
- Straight between the middle and an end. Ten places to either side.

## 2. What was counted

23 public voices (14 men, nine women), one sentence each, both directions, at 1/3, 1/2, 2/3 and all of the way: 184 sounds with e1 as the app makes them, the quick engine's beside them, and a second line (B, 1.65 % a semitone) at two places. Later .8 of the way and further ends (section 4). UTMOS is less the voice's own recording; D: 0 = real people of that pitch, 1 = the quick engine. "Heard as" is the app's own estimate, which was fitted on listeners' answers.

| | place | Hz (middle) | UTMOS, mean (worst) | the same, quick engine | D | heard as the other kind by more than as the own |
|---|---|---|---|---|---|---|
| men, more feminine | 5 | 150 | -.10 (-.37) | -.30 (-.73) | .72 | 3 of 14 |
| | **8** | 178 | **-.14 (-.48)** | -.38 (-.71) | .89 | **12 of 14** |
| | 10 | 199 | -.22 (-.57) | -.50 (-.74) | .94 | 14 of 14 |
| women, more masculine | 5 | 147 | -.05 (-.22) | -.30 (-.53) | .64 | 2 of 9 |
| | **8** | 123 | **-.15 (-.38)** | -.67 (-1.17) | .86 | **8 of 9** |
| | 10 | 109 | -.19 (-.42) | -1.09 (-1.97) | .99 | 8 of 9 |
| men, more masculine | 10 | 93 | -.16 (-.45) | -.22 (-.38) | .57 | (are already) |
| women, more feminine | 10 | 233 | -.04 (-.19) | -.25 (-.52) | .60 | (are already) |

**The quick engine at large moves.** Going down by 5 to 10 st its mean is -.30 to -1.09, the network's -.05 to -.19; going up by 10, -.50 against -.22. So from 6 st up or 4 down the page waits for the network's sound instead of playing the quick one first (`WAIT_UP`, `WAIT_DOWN`; the two numbers were read off this table, no limit was set for them before).

**The line of size.** B was to be taken only if D came nearer to real people by more than 2 standard errors, or the share at the ends went 10 points further. It did neither (D +.05 ± .02 for men up, -.046 ± .023 for women down, which is 1.997 standard errors; share +3 and 1 points). A stays.

## 3. The limits

| limit of the plan | outcome |
|---|---|
| 1. UTMOS at every place: a group's mean -.32 or better, no voice at -.80 or under | met (-.22, worst -.57) |
| 1. at the first press: mean -.20 or better, no voice under -.50 | met at place 8 (-.15, worst -.48), and where the first press is the whole way (-.16, worst -.45) |
| 2. D 1.13 or less everywhere, .98 or less at the first press, for voices with five other people near them | met by the mean of every group (.99 at the most, .89 at the first press). **Not met by every single voice:** 10 of 192 sounds are over 1.13 (four men going up, two women going down, the worst 1.31), 11 of 23 at place 8 are over .98. The plan does not say which of the two it means |
| 3. pitch: the middle within 10 cents | met (5.1 at the most) |
| 3. at most 7 % of the voiced time lost | **missed by three of 23 voices** (14 of 207 sounds): 81 Hz up to 16.8 %, 107 Hz up to 9.5 %, 110 Hz 7.6 %. The means are 1 to 5 % |
| 4. the whole way at least one just heard step (1.95 st of pitch, 1.73 of size) | **missed by one:** the voice of 81 Hz going down, .95 |
| 4. the first press at least 1.5 of them, or the whole way | met |
| 5. at the ends heard as the other kind: 12 of 14 men, 8 of 9 women | met: 14 and 8 |
| 5. the first press 10 points further for 12 and 8 of them | met at place 8: 14 and 8 (at half the way: 9 and 4) |
| 5. more of the slider never more than 5 points back | met (.4 at the most) |
| 7. how large is a press: the smallest of 1/3, 1/2 and all that keeps 1, 4 and 5 | half was too little by limit 5, so **by the rule a press would be the whole way** |

## 4. What was chosen after the numbers were seen

- **A press goes 8 of the 10 places** (all of them where the whole way is under three just heard steps). .8 was not among the candidates of rule 7. It was added to the plan before it was counted, but after the counts at the other places were known. It keeps the first-press limits, says the other kind for 12 of 14 men and 8 of 9 women, and leaves a second press. By the plan's own rule it would have been 10.
- **The ends stay at .7.** Ends at .85 of the way and at 255 and 85 Hz themselves were counted against the same limits. Men going up miss them: at .85 mean -.33 (limit -.32) and D 1.14 (limit 1.13), at 255 Hz mean -.46, worst -.82. Women going down keep them at both (-.22 and -.23, worst -.42): for them the end could lie further out. It does not, so that one rule holds for everybody.
- **Rough ends of phrases.** One woman of 179 Hz (VCTK p333) can go down to 143 Hz only, because creak at the ends of her phrases counts for how low a voice can be made. Without pitches more than 7 st under the middle she comes to 106 Hz: UTMOS -.33, 3.3 % lost, middle pitch right, 83 % "would say man" instead of 15. One voice; it is a commit of its own and is counted on more of them (plan, part 4).

## 5. Tried and left out

**The sentence's own size**, read by the app's resonance network, to send somebody who is small for their pitch less far. One sentence each of 92 men and 118 women against their size from all their recordings: 2.8 and 2.3 % beside it (standard deviation of the difference); the limit was 2. The path goes on without it.

## 6. What this cannot say

One sentence a voice, clean recordings. **Nobody has listened to these places.** The machine's opinion of quality and of "heard as" has not been compared with an ear there; the only ones listened to so far are three men going up. Women going up and everybody going down rest on the machine alone.
