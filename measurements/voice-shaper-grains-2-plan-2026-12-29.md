# The grain engine's known faults: are they cured, on people it was never scored on? (plan, 2026-12-29)

**State: the plan, committed before anybody of section 1 was put through either engine.** Result: `voice-shaper-grains-2-2026-12-30.md`. No limit is moved after its number has been seen; what is added later stands in section 6 with its time.

The engine of Voice Shaper that keeps the recording (`src/voice-preview/engine/grains.js`, used by no screen yet) was counted on 56 people ([voice-shaper-grains-2026-12-29.md](voice-shaper-grains-2026-12-29.md)). That count and a look at single places left five faults:

- **a.** Weak beginnings and ends of voice that get no pulse marks keep the old pitch beside the new one, for 20 to 100 ms.
- **b.** Where the pitch line is missing inside a sentence the voice stays at the old pitch.
- **c.** Ticks over 4 kHz where a pulse is used twice at the end of a word: its top was borrowed from the pulse before, and that one was still loud.
- **d.** Whether the line is an octave off was judged once for a whole stretch, at its middle.
- **e.** Over +6 semitones every pulse is used twice, and the pairs are heard as the old pitch.

What was changed: where the line says nothing the engine looks for the voice itself (clearly repeating, louder than the room, within an octave of this voice's usual pitch); the octave is judged point by point, on the best path over the whole line, and by the voice's usual pitch where the wave leaves it open; a borrowed top follows the loudness of the pulse's own from sample to sample; over +6 semitones (wholly from +9) a grain lies between two pulses, made of four with the noise of one. **Nobody here can hear.** These are measurements.

## 0. What was known when this was written

The changes were found and tuned on 122 recordings of people already seen: the 13 public voices, the 56 of the count, ten speakers of VCTK that the voice maker's exam holds back. Old engine against new on them (tuning, no proof):

| | old | new |
|---|---|---|
| clearly voiced time without marks | .93 % | .48 % |
| pieces at the old pitch a minute of voice, +6/+10; +3/0; -3/-16 | 26.3; 15.2; 11.4 | 16.7; 7.8; 4.0 |
| a second of the line missing: voiced time at the old pitch, +6/+10 | 25.9 % | 2.6 % |
| .3 s of every .9 s missing | 21.5 % | 2.6 % |
| ticks, three steps, 24 minutes of versions | 73 | 3 |
| marks an octave off, line as it is; an octave low / high a quarter of the time | 1.87; 2.98; 2.89 % | 1.82; 2.30; 2.95 % |
| versions that fall back to the old pitch at +9; +12 | 29; 94 % | 5; 19 % |
| breath against the recording at +9; +12 | +1.8; +1.9 dB | +3.8; +4.2 dB |

(The rows +9 and +12 were taken before three later changes to a, c and d; the pieces and the holes before the last of them.) So d is a small gain, and none with a line that is too high; e costs breath. Also tried and left out: evening the time and the shape of the pulses in a doubled voice. It took the old pitch out of creaky voices (8 % to 2 % of their time at +6), but the voice maker then lost a doubled word of one speaker (pitch lost in 14 instead of 3 % of his voice).

What is counted: the new engine is `grains.js` with sha256 `c9983e02e6c64da7...`, the old one `2b7a5885ab240103...` (line ends LF).

## 1. Whose voices

VCTK (48 kHz, a clean room, read sentences, CC BY 4.0): all speakers but the ten held back for the voice maker, 100 people, 58 women and 42 men. The engine had only made marks for them, as input for the network's training; no version of theirs was ever scored or looked at. Three sentences each: of those of 3.2 to 5 s the first three by crc32 of "grains-2" and the sentence's name. Nobody is replaced, no sentence is looked at first. a to d are counted on all three, e and g on the first. (The counting program was tried on the ten held-back speakers. The first draft of this plan took one sentence each, from the least noisy quarter; on those ten that left almost nothing to count, 2 pieces with either engine.) The pitch line is the app's own network's (`src/pitch-net/`), in chunks of 25 ms.

**Lines spoiled on purpose**, the same sentences: *hole1* the second in the middle of the line is missing; *hole3* .3 s of every .9 s; *low* / *high* a quarter of every second an octave too low / high. A sentence of which a hole leaves less than a quarter of the line is left out there and named: that is no hole in a line but no line, and without a line the engine leaves a recording alone on purpose.

Clean studio voices: this says nothing about a phone's microphone, a noisy room or creaky voices; for those there are only the people of section 0.

## 2. How it is measured, and whether the measure sees it

- **Old pitch, pieces (a, b).** Every 5 ms where the *recording* clearly repeats (Praat with a low threshold, and its own wave alike after that period, .7 or more; not over 35 dB under the loud voice, 6 dB over the room): is the version more alike after one *old* period or after one *new* one? "Old": .6 or more, and .1 more than after the new. A piece is 20 ms or longer. The ruler knows nothing of the engine's marks. *Checked:* a made-up voice made anew at the new pitch has 0 pieces; pieces of the unmoved voice laid into it, and into real versions, are found in 5 to 20 % at 20 ms, 62 to 85 % at 30, 98 to 100 % from 40 on. So the shortest are undercounted, with both engines alike.
- **Without marks (a, b).** The same moments, more than 5 ms from any mark. Ringing of the mouth after the last pulse can count as voice here; the new engine leaves it alone on purpose.
- **Ticks (c).** 1 ms over 4 kHz that is 6 dB over everything the recording has within 8 ms, and 6 dB over the same engine without borrowed tops. *Checked:* a tick laid in where the recording is 10 dB or more softer is found every time, down to 35 dB under the loudest top; none is found where none was laid in.
- **Octave (d).** Where two methods of Praat agree about the recording's pitch: do the marks stand twice as close or twice as far (8 to 16 semitones off)? *Checked:* with every second mark taken out, or one put in between, in 27.1 % of the time, it finds 26.7 and 26.6 %.
- **Falls back, wrong moments, breath, level, clicks, formants, room (e, g).** The scorer of the first count, unchanged (its measures A2, A3, B1, B4, A6, A4, B5); letters as in its A7.

Steps (semitones / percent): +6/+10, +3/0, -3/-16; ticks +3/0, +4/+12, +6/+10; e +9/0 and +12/0.

## 3. Limits

| | limit |
|---|---|
| a1 clearly voiced time without marks | at most .65 of the old engine's |
| a2, a3, a4 pieces at the old pitch a minute of voice, at +6/+10, +3/0, -3/-16 | at most .7, .6, .45 of the old |
| b1, b3 voiced time at the old pitch with *hole1*, *hole3*, at +6/+10 and at -3/-16 | at most 3 % |
| c1 ticks | at most .2 of the old |
| d1 marks an octave off, the line as it is | no more than .1 point over the old |
| d2, d3 the same, line too *low*; too *high* | less than before; no more than .5 point over the old |
| e1 versions at +9 and +12 that fall back to the old pitch | at most half |
| e2 wrong moments of the pitch there | no more than before. Breath is reported: it will be worse |
| g1 letters a speech recogniser reads otherwise than in the recording | no more than .5 point over the old |
| g2 wrong moments of the pitch | no more than .3 point over the old |
| g3 size of the change of breath; g4 level of 10 ms frames | no more than .2 dB; .3 dB over the old |
| g5 clicks; g6 formants | no more than before; no more than .1 point further off |
| g7 the room between the words | no more than .3 dB further off |
| g8 nothing asked for: the recording sample for sample; no line: no marks, and the recording | all |
| g9 time for marks and a version | at most 1.35 of the old |

g1 to g7 over the three steps +6/+10, +3/0, -3/-16 together.

## 4. How it is decided

If a and b hold and no g is missed, the new engine stays. If a g is missed, what causes it is taken out or named, and the limit stays missed in the note. c, d and e stand each by itself: a missed one is named, and what it cures may be taken out again without another count, since every one of them has a switch of its own in the code. One run. The recordings are used up by it.

## 5. The voice maker is fed with these marks

With the newest file of its running training: its own exam (23 voices, ten of them held back from its training) at 0/0, +6/+10 and -3/-16, once with the old engine's marks and once with the new. "Not worse" is: no limit of that exam that holds with the old marks is missed with the new ones; how natural it is called (UTMOS) at most .05 lower, in men and in women; pitch lost at most .5 point more; 95 % of its pitch at most 3 cents wider. These 23 were seen while the engine was changed: a check, no proof.

## 6. Added later

Nothing yet.
