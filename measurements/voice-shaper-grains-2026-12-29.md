# Changed voices out of the recording itself, instead of WORLD: counted on people it was not made on (2026-12-29)

**Nobody has listened to any of this.** Plan, limits and what was changed before the count: [voice-shaper-grains-plan-2026-12-29.md](voice-shaper-grains-plan-2026-12-29.md) (committed 1:31 PM, amended 2:33 PM, first new person scored after that). Counted once. The engine is `src/voice-preview/engine/grains.js` with sha256 `2b7a5885ab240103...` (line ends LF); the page does not use it yet.

**By the plan's own rule it did not pass.** For women and men in a still room two limits are missed: A2 for women (3.2 % wrong moments, limit 3; WORLD 3.3) and "breath nearer to the recording than WORLD in 75 % of versions" (71 / 62 %). Everything else asked of these two rows held. In the other rows 12 limits are missed; in six of them WORLD is as far off or farther, in four it is nearer. For such a result the plan says: the engine goes back, or the user decides.

**What the numbers show all the same:** on 652 pairs of versions (86 takes of 56 people) the new engine is nearer to the recording than WORLD in the level (10 ms frames move by 1.4 to 3.0 dB, WORLD's by 2.3 to 5.6), in the room between the words, in the peaks of the wave (not for deep voices), in the letters a recogniser reads (fewer changed in all eight rows), and there and back again (49 of 49 takes). At the pitch it is ahead for men, light, thin and creaky voices and level with WORLD for the rest. Far up it is worse: women from +9 semitones, everybody at +12.

## 1. The count

New engine / WORLD as the page uses it (`shaper.js` with the real worker). In brackets the limit. "Missed" is about the new engine. Steps: +2/+8, +4/+12, +6/+16, 0/+10, 0/-10, -2/-12, -3/-16, +3/0, -3/0 (semitones / percent); the noisy takes five of them.

| | women | men | noisy women | noisy men | deep | light | thin | creaky |
|---|---|---|---|---|---|---|---|---|
| people, versions | 16, 144 | 11, 97 | 16, 80 | 11, 53 | 8, 64 | 8, 72 | 6, 52 | 10, 90 |
| **A1** pitch within .3 semitone, % of versions (95) | 100.0 / 100.0 | 100.0 / 100.0 | 100.0 / 100.0 | 100.0 / 100.0 | 100.0 / 100.0 | 100.0 / 100.0 | 100.0 / 100.0 | 100.0 / 90.0 |
| **A2** wrong moments, % (3; noisy, deep, thin, creaky 6; not over WORLD) | 3.2 **missed** / 3.3 | 2.2 / 3.3 | 4.6 / 4.8 | 4.0 **missed** / 3.7 | 6.2 **missed** / 6.4 | 4.0 **missed** / 6.0 | 5.1 / 8.4 | 15.6 **missed** / 24.1 |
| **A3** falls back, % of versions (5; not over WORLD) | 0.0 / 0.0 | 0.0 / 0.0 | 3.1 **missed** / 1.6 | 0.0 / 6.8 | 3.1 / 6.2 | 1.8 / 1.8 | 0.0 / 0.0 | 7.1 **missed** / 10.0 |
| **A4** formants within 4 points, % (90) | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 |
| A4 to the right side, % (99) | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 |
| **A5** network within 4 points, % (90) | 95 / 94 | 99 / 100 | 89 **missed** / 94 | 100 / 100 | 96 / 96 | 55 **missed** / 55 | 93 / 93 | 94 / 97 |
| A5 to the right side, % (99) | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 |
| A5 only the pitch moved: reads 2 % or less, % (95) | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 69 **missed** / 81 | 100 / 100 | 100 / 100 |
| **A6** clicks a second (.1) | 0.01 / 0.01 | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.01 / 0.00 | 0.00 / 0.00 | 0.00 / 0.00 | 0.01 / 0.03 |
| **A7** letters read otherwise, % (WORLD + 1) | 1.2 / 1.5 | 0.4 / 1.8 | 4.8 / 8.3 | 8.6 / 14.7 | 5.9 / 10.2 | 11.2 / 17.4 | 3.2 / 4.1 | 2.0 / 6.3 |
| consonants alone, % | 1.1 / 1.4 | 0.4 / 1.7 | 4.7 / 7.8 | 7.7 / 13.4 | 5.0 / 9.9 | 11.1 / 16.3 | 2.7 / 3.5 | 2.2 / 5.5 |
| **A8** loudness within 1 dB, % (95) | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 |
| **B1** breath, size of the change, dB (1.5) | 1.12 / 1.45 | 1.24 / 1.11 | 0.74 / 3.41 | 0.95 / 2.47 | 0.95 / 1.86 | 0.71 / 2.83 | 0.84 / 1.79 | 0.88 / 2.00 |
| B1 nearer than WORLD, % (75) | 71 **missed** | 62 **missed** | 100 | 91 | 89 | 93 | 92 | 82 |
| **B2** peaks, size of the change (.3) | 0.06 / 0.36 | 0.11 / 0.84 | 0.05 / 0.31 | 0.14 / 0.58 | 0.23 / 0.18 | 0.04 / 0.16 | 0.14 / 0.25 | 0.06 / 0.41 |
| B2 nearer than WORLD, % (75) | 94 | 95 | 82 | 88 | 47 **missed** | 89 | 74 **missed** | 89 |
| **B4** level change, dB (3) | 1.76 / 3.43 | 2.27 / 3.88 | 1.53 / 2.28 | 2.02 / 2.71 | 2.94 / 5.08 | 1.43 / 3.21 | 1.84 / 3.53 | 3.03 **missed** / 5.64 |
| **B5** room within 3 dB, % (95) | 100 / 85 | 100 / 90 | 100 / 94 | 100 / 87 | 100 / 89 | 100 / 57 | 100 / 68 | 100 / 81 |
| **B6** ms a second of sound (WORLD) | 28 / 53 | 28 / 48 | 26 / 49 | 26 / 37 | 28 / 72 | 27 / 52 | 26 / 51 | 30 / 78 |
| **B3** there and back, distance, dB | 2.59 / 4.55 | 2.27 / 4.22 | - | - | 2.74 / 4.96 | 3.23 / 5.76 | 2.70 / 5.25 | 2.63 / 4.94 |
| B3 nearer than WORLD, % of takes (90) | 100 (n 16) | 100 (n 10) | - | - | 100 (n 2) | 100 (n 8) | 100 (n 4) | 100 (n 9) |
| there and back, breath | 0.63 / 1.66 | 0.67 / 0.74 | - | - | 0.40 / 2.42 | 0.61 / 3.58 | 0.74 / 2.08 | 0.97 / 2.98 |
| there and back, peaks | 0.41 / 0.81 | 0.57 / 1.47 | - | - | 0.59 / 0.64 | 0.32 / 0.34 | 0.44 / 0.66 | 0.33 / 0.76 |
| there and back, wrong moments | 2.29 / 3.51 | 1.66 / 3.88 | - | - | 11.17 / 9.54 | 3.37 / 6.11 | 3.72 / 8.60 | 16.42 / 24.90 |
| there and back, letters | 1.37 / 2.51 | 0.29 / 6.48 | - | - | 3.27 / 32.14 | 10.24 / 23.85 | 1.28 / 7.09 | 2.67 / 7.11 |

*Sure moments* are those where two of Praat's methods agree about the recording. *Letters read otherwise*: against what the recogniser reads in the recording itself. *There and back* could be made for 49 of the 59 takes; for the others 75 Hz stops the way down. The four lines under B3 have no limit.

90 % intervals (people drawn again 2,000 times), new / WORLD. A2: women 2.1 to 4.7 / 1.9 to 5.4; men 1.8 to 2.7 / 2.7 to 3.9; noisy women 3.4 to 6.0 / 3.0 to 6.9; noisy men 3.0 to 5.1 / 2.7 to 4.8; deep 3.3 to 9.3 / 3.8 to 9.2; light 2.7 to 5.5 / 4.2 to 7.8; thin 3.8 to 6.5 / 5.2 to 12.0; creaky 12.6 to 19.4 / 16.8 to 33.6. A7: women .3 to 2.4 / .5 to 2.8; men 0 to .8 / .6 to 3.4; noisy women 2.8 to 7.2 / 5.5 to 11.9; noisy men 5.2 to 12.4 / 10.4 to 19.5; deep 3.1 to 9.2 / 5.8 to 15.4; light 6.3 to 16.1 / 9.7 to 25.4; thin 1.2 to 5.7 / 1.7 to 7.1; creaky .9 to 3.4 / 3.5 to 9.6. Person by person, new minus WORLD: A2 women -.1 [-.8, .4], men -1.0 [-1.5, -.5], noisy women -.2 [-1.3, .7], noisy men +.3 [-.7, 1.3], deep -.1 [-1.4, 1.2], light -2.0 [-3.0, -1.0], thin -3.3 [-6.5, -.3], creaky -8.5 [-14.3, -3.9]; A7 women -.3 [-.8, .1], men -1.5 [-2.7, -.5], noisy women -3.6 [-5.5, -2.0], noisy men -6.1 [-8.9, -3.4], deep -4.3 [-6.7, -1.9], light -6.2 [-10.2, -2.6], thin -.9 [-1.6, -.1], creaky -4.3 [-7.3, -1.8]. So the miss of the noisy men against WORLD is inside the scatter.

### What was missed

| limit | row | new engine | WORLD |
|---|---|---|---|
| **A2** at most 3 % | **women** | 3.2 | 3.3 |
| **B1** nearer in 75 % | **women, men** | 71, 62 | |
| A2 not over WORLD | noisy men | 4.0 | 3.7 |
| A2 at most 6 % | deep | 6.2 | 6.4 |
| A2 at most 3 % | light | 4.0 | 6.0 |
| A2 at most 6 % | creaky | 15.6 | 24.1 |
| A3 not over WORLD | noisy women | 3.1 | 1.6 |
| A3 at most 5 % | creaky | 7.1 | 10.0 |
| A5 within 4 points in 90 % | noisy women | 89 | 94 |
| A5 within 4 points in 90 % | light | 55 | 55 |
| A5 only pitch, 2 % or less in 95 % | light | 69 | 81 |
| B2 nearer in 75 % | deep, thin | 47, 74 | |
| B4 at most 3 dB | creaky | 3.03 | 5.64 |

### What lies behind them (looked at after the count; it changes no miss)

- **A2, the pitch.** Nearly all wrong moments are "Praat cannot read it any more", few are the old pitch (women .35 %, men .12 %, creaky 2.5 %). A part is a quarrel about the recording: where the vocal folds beat alternately strong and weak, Praat reads the recording an octave under the page's line, and both engines follow the line. That is 20 % of the sure moments of the creaky voices, 1.6 % of the women's, .4 % of the men's. Without those moments A2 is, new / WORLD: women 2.1 / 1.9, men 2.1 / 2.9, noisy women 3.5 / 2.9, noisy men 3.7 / 3.3, deep 3.6 / 3.3, light 2.9 / 4.6, thin 3.1 / 6.1, creaky 6.2 / 6.7. Seen this way WORLD holds the pitch slightly better for noisy and deep voices: it makes an even tone where the recording is rough, and the new engine keeps the roughness.
- **B1, breath.** Going up the new engine is nearer in 99 % of all pairs, going down in 63 %. When the pitch goes down it makes the voice 1.2 dB breathier (-3/0); WORLD takes about 1.6 dB of breath out of a voice even when nothing is changed, and that cancels it. On the made-up voices with a known answer the right change at -3/0 is -1.1 dB (new engine -.5, WORLD +2.1).
- **A5, light voices.** The network reads +16 % as +31 / +27 % for voices around 255 Hz that go 6 semitones up, with either engine; Praat finds the +16 %. The ruler, more likely than the engine; it said so of WORLD on December 27, too.

### Every step (without the noisy takes)

| step asked for | versions | A2, % | A3, % | A5 within, % | A7, % | B1, dB | B2 | B4, dB |
|---|---|---|---|---|---|---|---|---|
| -3/-16 | 59 | 6.6 / 8.2 | 0 / 0 | 93 / 97 | 3.9 / 6.2 | -0.45 / 0.58 | 0.03 / 0.55 | 2.49 / 4.58 |
| -3/+0 | 47 | 8.0 / 8.9 | 0 / 0 | 100 / 96 | 2.4 / 6.4 | -1.23 / -0.11 | 0.50 / 1.33 | 2.52 / 4.12 |
| -2/-12 | 59 | 5.4 / 8.0 | 2 / 0 | 98 / 98 | 2.7 / 5.3 | -0.05 / 0.91 | 0.06 / 0.53 | 2.34 / 4.42 |
| +0/-10 | 59 | 2.4 / 8.2 | 0 / 0 | 98 / 97 | 2.9 / 4.8 | 0.75 / 1.48 | 0.11 / 0.27 | 1.29 / 4.39 |
| +0/+10 | 59 | 3.0 / 8.3 | 0 / 0 | 93 / 93 | 2.6 / 6.6 | 0.14 / 1.20 | 0.43 / 0.99 | 0.97 / 4.17 |
| +2/+8 | 59 | 5.5 / 7.5 | 2 / 3 | 93 / 93 | 2.8 / 5.9 | 1.03 / 2.43 | 0.05 / 0.50 | 2.42 / 4.12 |
| +3/+0 | 59 | 7.3 / 8.3 | 0 / 0 | 92 / 98 | 2.5 / 4.8 | 1.43 / 2.50 | 0.02 / 0.11 | 2.77 / 4.08 |
| +4/+12 | 59 | 7.3 / 8.2 | 3 / 2 | 83 / 83 | 4.5 / 6.5 | 1.64 / 2.98 | 0.12 / 0.22 | 2.47 / 3.91 |
| +6/+16 | 59 | 7.7 / 8.2 | 5 / 12 | 71 / 73 | 5.7 / 7.1 | 1.87 / 3.71 | -0.02 / 0.06 | 2.48 / 3.93 |

B1 and B2 with their sign: + is less breath, more peaks.

## 2. The five worst cases

By the plan's rule: value divided by limit, one a person. Seen as wave, spectrogram and marks.

1. **A creaky woman, 182 Hz, +3/0 and +6/16: 58.8 % of the sure moments wrong** (limit 6; WORLD 72.1). In two stretches of .2 s her pulses are uneven, in part every second one weaker. In the longer one Praat reads the recording at about 95 Hz, the page's line says 191. The new engine sets each pulse down once or twice, the alternation is broken, and the two methods no longer agree on any pitch; WORLD makes an even tone out of it, an octave over what Praat had read. Mostly the ruler; that the voice stays rough is the engine's.
2. **A woman, 158 Hz, +6/+16: 19.2 %** (limit 3; WORLD 19.2). The same at the start of a word, .15 s long: line 317 Hz, Praat half of it. Both engines follow the line. The ruler. She alone makes .9 of the women's 3.2 %.
3. **A light voice, 255 Hz, +6/+16: the network reads +41 % instead of +16** (WORLD +40). Praat: +16.5. The ruler.
4. **A creaky man, 124 Hz, +6/+16: 25.8 %** (limit 6; WORLD 25.8). In two stretches of .1 s the wave repeats only after two periods of the page's line (likeness after one period .1 to .2, after two .9): the line is an octave high there, or the voice is doubled. The engine checks its octave once for a whole stretch of voice, not inside it, and so sets the pulses down in a wrong order. WORLD follows the line as well. With the check switched off it is 20.3 %, so a fifth of it is the check's fault.
5. **Another light voice, 259 Hz, +6/+16: the network reads +33 %** (WORLD +29). As 3.

Three more that are the engine's own, found on the way:

- **Ticks where there is no pulse.** A pulse that is used twice takes its sound over 4 kHz from the pulse before. At the end of a word in slow creak the one before is loud and the second place is empty: a faint tick over 4 kHz stands there alone, 20 to 30 ms after the last pulse. The guard against it (3 dB) compares a stretch that has the loud pulse in it, too. The count found 11 clicks in all versions of the new engine; with the borrowing switched off 5 are left, and those are creaky pulses that now stand at another time.
- **The deepest voice (70 Hz), +4/+12: 23.1 % wrong, WORLD 9.8.** In one stretch the octave check decides that half the period fits as well and puts the marks twice as close as the pulses are. That explains 3 points (20.2 % without the check); the rest I could not explain. In all takes such double marks stand in 3.5 % of this man's moments, .6 and .3 % of two others', nowhere else.
- **Voice without a line keeps the old pitch** (section 4: a second without a line). In real takes the page's line is missing for .1 % of the sure moments of women and men, 1.6 % of light voices'.

## 3. Far steps, as Voice Shaper's sliders allow them

The 27 still takes with Voice Shaper's own pitch track; what was made after the 75 Hz limit, where three or more takes had it. No limits.

| | takes x steps | A2 wrong, % | of it old pitch | A3 falls back, % of versions | A7 letters, % | B1 breath, dB | B2 peaks | B4 level, dB |
|---|---|---|---|---|---|---|---|---|
| women -12/-21 | 9 | 7.2 / 6.9 | 0.0 / 0.1 | 0 / 0 | 2.1 / 5.1 | -5.62 / -4.99 | +2.11 / +3.22 | 2.69 / 4.46 |
| women -12/+0 | 9 | 7.8 / 7.4 | 0.0 / 0.1 | 0 / 0 | 1.0 / 1.1 | -6.31 / -5.59 | +2.68 / +5.19 | 2.51 / 4.56 |
| women -6/+0 | 13 | 6.1 / 6.2 | 0.7 / 0.3 | 0 / 8 | 0.9 / 1.3 | -3.66 / -2.38 | +0.90 / +2.51 | 1.96 / 3.36 |
| women -5/-21 | 3 | 9.0 / 10.7 | 2.6 / 2.6 | 0 / 0 | 0.0 / 3.3 | -1.74 / -0.60 | +0.13 / +0.34 | 2.49 / 4.76 |
| women -5/+0 | 3 | 8.8 / 11.4 | 1.9 / 3.0 | 0 / 0 | 0.0 / 13.3 | -2.89 / -1.24 | +0.77 / +1.42 | 2.03 / 4.53 |
| women +0/-21 | 16 | 2.4 / 5.8 | 0.0 / 0.0 | 0 / 0 | 0.7 / 2.0 | +1.18 / +1.04 | -0.13 / -0.08 | 1.52 / 3.85 |
| women +0/+26 | 16 | 2.7 / 5.4 | 0.0 / 0.0 | 0 / 0 | 3.5 / 4.8 | -0.64 / +0.49 | +0.71 / +1.67 | 1.04 / 3.21 |
| women +6/+0 | 16 | 5.4 / 6.5 | 0.5 / 0.1 | 0 / 6 | 1.4 / 1.6 | +1.47 / +3.59 | -0.44 / -0.21 | 2.09 / 3.38 |
| women +9/+0 | 16 | 9.6 / 7.2 | 0.4 / 0.1 | 31 / 0 | 2.4 / 1.8 | +1.24 / +4.68 | -0.59 / -0.44 | 5.20 / 5.35 |
| women +12/+0 | 16 | 18.6 / 10.1 | 3.7 / 0.1 | 100 / 31 | 3.2 / 4.1 | +0.86 / +5.50 | -0.69 / -0.53 | 9.09 / 8.56 |
| women +12/+26 | 16 | 10.8 / 7.5 | 2.0 / 0.2 | 100 / 19 | 4.9 / 6.6 | +1.95 / +5.88 | -0.55 / -0.39 | 3.72 / 4.36 |
| men -5/-21 | 3 | 5.8 / 7.1 | 0.0 / 0.0 | 0 / 0 | 0.0 / 0.0 | -1.97 / -1.01 | +0.17 / +1.24 | 2.77 / 5.14 |
| men -5/+0 | 3 | 7.5 / 8.4 | 0.0 / 0.0 | 0 / 0 | 0.0 / 9.2 | -3.14 / -1.81 | +0.81 / +2.57 | 2.81 / 4.85 |
| men -4/-21 | 3 | 6.2 / 7.0 | 1.0 / 0.0 | 0 / 0 | 3.9 / 3.4 | -1.39 / -1.14 | +0.00 / +1.07 | 2.38 / 4.55 |
| men -4/+0 | 3 | 7.2 / 7.8 | 1.2 / 0.0 | 0 / 0 | 1.0 / 3.4 | -2.24 / -1.77 | +0.60 / +2.30 | 2.38 / 4.64 |
| men +0/-21 | 11 | 0.9 / 5.6 | 0.0 / 0.0 | 0 / 0 | 0.8 / 2.8 | +1.27 / +0.83 | -0.03 / +0.29 | 1.51 / 4.11 |
| men +0/+26 | 11 | 1.9 / 4.5 | 0.0 / 0.0 | 0 / 0 | 1.9 / 4.0 | -0.76 / -0.06 | +0.76 / +2.45 | 0.93 / 3.55 |
| men +6/+0 | 11 | 4.0 / 5.3 | 0.3 / 0.0 | 0 / 0 | 0.3 / 1.5 | +2.04 / +3.76 | -0.33 / -0.02 | 2.46 / 3.58 |
| men +9/+0 | 11 | 6.0 / 6.1 | 0.3 / 0.0 | 9 / 0 | 0.0 / 3.1 | +2.64 / +5.67 | -0.65 / -0.33 | 3.82 / 3.83 |
| men +12/+0 | 11 | 9.9 / 6.0 | 0.1 / 0.0 | 100 / 0 | 0.1 / 3.3 | +3.32 / +7.62 | -0.82 / -0.54 | 5.84 / 5.46 |
| men +12/+26 | 11 | 9.1 / 5.7 | 0.4 / 0.0 | 91 / 9 | 1.0 / 4.5 | +2.75 / +6.83 | -0.55 / -0.20 | 3.49 / 3.49 |

A1 and A4 hold at every step. A2 stays under 3 % only while the pitch stays (formants alone: 1 to 3 % over the whole slider, WORLD 4 to 6). **To +6 and down to -6 the new engine is as good as WORLD or better, but both are at 4 to 11 %. At +9 it is worse for women, at +12 for everybody** (women 18.6 %, WORLD 10.1): every pulse is used twice, the pairs differ, and the voice repeats after the old period again. (The short ruler of A3 cannot tell that apart from an octave: it also says so in 31 % of WORLD's women. Praat's 3.7 % at the old pitch can.) The level flutters as much as WORLD's there (9 dB). Down to -12 both are alike, 7 to 8 %, and both far from the recording in breath (-6 dB) and peaks.

## 4. Trying to break it

Three women and three men, +4/+12 and -3/-16, against the spoiled recording itself.

| | takes x steps | A2 wrong, % | of it old pitch | A3 falls back, % of versions | A7 letters, % | B1 breath, dB | B2 peaks | B4 level, dB |
|---|---|---|---|---|---|---|---|---|
| nothing spoiled | 12 | 2.6 / 3.1 | 0.4 / 0.3 | 0 / 0 | 3.9 / 4.4 | +0.45 / +1.57 | +0.04 / +0.61 | 2.08 / 3.57 |
| 44.1 kHz | 12 | 2.6 / 2.7 | 0.4 / 0.4 | 0 / 0 | 3.7 / 4.4 | +0.46 / +1.56 | +0.04 / +0.59 | 2.08 / 3.52 |
| line an octave high, a quarter of every second | 12 | 3.1 / 23.8 | 0.4 / 8.3 | 0 / 42 | 4.1 / 7.2 | +0.41 / +0.93 | +0.04 / +0.39 | 2.08 / 3.76 |
| line an octave low, a quarter of every second | 12 | 2.9 / 13.1 | 0.1 / 3.8 | 0 / 33 | 4.3 / 4.4 | +0.75 / +1.03 | +0.06 / +0.44 | 1.93 / 4.58 |
| line 40 ms late | 12 | 3.0 / 14.9 | 0.3 / 0.6 | 0 / 8 | 3.8 / 4.6 | +0.50 / +1.04 | +0.04 / +0.61 | 2.05 / 4.24 |
| line missing for a second | 12 / 10 | 28.5 / 30.9 | 25.3 / 0.5 | 0 / 20 | 3.5 / 9.5 | +0.45 / -3.04 | +0.04 / +0.56 | 1.96 / 4.30 |
| one short word | 12 | 6.5 / - | 4.1 / - | 0 / - | 13.0 / - | +0.37 / - | +0.04 / - | 1.41 / - |
| a mouth click in a vowel | 12 | 2.6 / 3.0 | 0.4 / 0.3 | 0 / 0 | 4.2 / 4.2 | +0.45 / +1.53 | +0.04 / +0.61 | 2.08 / 3.59 |
| another voice, 12 dB softer | 12 | 7.3 / 7.9 | 0.7 / 0.9 | 8 / 0 | 13.8 / 18.1 | +0.50 / +1.94 | +0.04 / +0.55 | 1.83 / 2.73 |
| clipped by 12 dB | 12 | 3.3 / 3.4 | 0.3 / 0.3 | 0 / 0 | 3.4 / 7.0 | +0.52 / +1.61 | +0.03 / +0.86 | 2.01 / 3.80 |
| speaking high (205 to 447 Hz) | 12 | 4.2 / 4.3 | 1.3 / 0.1 | 0 / 8 | 4.4 / 9.0 | +0.30 / +2.07 | +0.00 / +0.12 | 1.38 / 2.93 |
| mains hum, 20 dB under the voice | 12 | 19.0 / 19.9 | 8.5 / 0.3 | 0 / 17 | 3.7 / 3.6 | +0.41 / +1.90 | +0.02 / +0.69 | 1.92 / 2.67 |
| speaking loud | 12 | 1.9 / 2.7 | 0.1 / 0.2 | 0 / 0 | 4.4 / 5.8 | +0.23 / +1.15 | +0.06 / +0.49 | 1.78 / 3.14 |
| speaking low | 12 | 3.0 / 3.4 | 0.5 / 0.4 | 0 / 0 | 3.3 / 5.2 | +0.51 / +1.44 | +0.04 / +0.61 | 2.03 / 4.50 |
| nothing over 3.8 kHz | 12 | 2.4 / 2.1 | 0.3 / 0.3 | 0 / 0 | 4.2 / 5.8 | +0.58 / +1.71 | +0.04 / +0.61 | 2.22 / 3.82 |
| 30 dB too quiet, 16 bits | 8 / 6 | 8.8 / 13.8 | 5.9 / 0.1 | 0 / 17 | 1.3 / 4.3 | +0.58 / +0.90 | +0.08 / +0.85 | 2.06 / 3.71 |
| whine at 6 kHz | 12 | 2.1 / 2.1 | 0.3 / 0.3 | 0 / 0 | 3.4 / 2.8 | +0.56 / +1.43 | +0.04 / +0.59 | 2.00 / 3.40 |

- **A bad pitch line hurts WORLD and not the new engine:** an octave off for a quarter of every second, or 40 ms late. It finds the pulses in the sound itself.
- **A line that is missing for a second is the case that breaks it:** the voice stays at its old pitch for that second (25 % of the sure moments) and then jumps. WORLD makes breath of it (30 % without any pitch), and of one of the six takes nothing at all.
- **One short word** (.5 s of voice): the new engine works; WORLD's worker says "no voice" and makes nothing.
- **Hum:** between the words it stays as it is (within .5 dB; four fifths of the 19 % wrong moments are the hum itself in the rests, which should not move); while somebody speaks its line falls by 3 to 7 dB, so it pumps a little. WORLD takes 16 to 20 dB off it in the rests.
- **A whine at 6 kHz** moves with the formants while somebody speaks (WORLD the same), and gets no louder.
- **A recording with nothing over 3.8 kHz** made brighter: what comes in over 5.2 kHz lies 51 to 61 dB under the voice, up from 61 to 65, with both engines. The 40 dB that the engine's author feared did not come at +12 %.
- **A mouth click in a vowel** stands there once at -3, as it should; at +4 it comes back several times in two of the five takes where it stood clear (WORLD: in all five).
- Too quiet, clipped, 44.1 kHz, another voice, loud, high and low speech: no new fault.

## 5. Time

In Node on this PC, while it was in use, middle of all: 28 ms for a version of one second of sound (6 with only the pitch moved), once 6 ms for the marks. WORLD: 53 ms a version, and 172 ms once to take the recording apart. An 8 s recording: about .3 s to the first version against 1.8 s. Not measured in a browser or on a phone.

## 6. What this count cannot say

- Whether it *sounds* better. Every measure is a distance to the recording, and "nearer is better" was a choice. A listener may prefer WORLD's even tone on a rough voice.
- **Clicks inside vowels:** the ruler finds them only when they are nearly as loud as the voice (plan, section 6).
- Real microphones and phones. The noisy room was made by a computer. The home readers' recordings end at 8 kHz.
- 56 people, reading aloud; six to sixteen in a row. Three of them are in two rows with different sentences.
- WORLD's "as you said it" (0/0) is itself 3.8 dB from the recording, with 1.6 dB less breath and .7 more peaks. The new engine gives the recording back, sample for sample.

## 7. Verdict

Up to 6 semitones the new engine does what is asked of it about as well as WORLD or better (pitch, formants, letters, loudness), and it leaves much more of the recording as it was. By the plan it did not pass: two limits missed for women and men, by little, so it has to be decided by ear, not by this count. Before a release: the borrowed ticks, the octave check, a line that is missing inside a sentence, and either sliders that stop at 6 semitones or a cure for what happens above.

**Where the count left the plan:** the list of the worst cases needs a divisor for A7, which the plan does not give (I took 10 points; none of the five came in by it); the chain's own check "the network drew 90 % of the hops" was lowered to 60 % for the spoiled recordings only, because a hum keeps the earlier detector drawing longer.

The scripts are not in the repository. Recordings: EARS, Common Voice, AVID; none of them, and nothing made of them, is in it either.
