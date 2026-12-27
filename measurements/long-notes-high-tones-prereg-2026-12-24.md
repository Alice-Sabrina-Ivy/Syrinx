# Long notes in a still room, steady tones over 400 Hz: two repairs (plan, 2026-12-24)

Written after a hostile check of the joined page had found both faults and after settings had been tried on that check's sounds, before a sound of the test below was made. Women and men are always read apart. The result goes into `long-notes-high-tones-2026-12-24.md`.

## 1. What is wrong

Two rules that were joined on this day are each worse than the page before in a case that neither plan had among its sounds.

- **The room's memory** (`src/audio/roomMemory.js`) takes the quietest .2 s of the last 10 s for the room. After 10 s of one note without a pause that is the note. When the line then breaks for a moment and the voice detector's score is low, the note is hidden as a tone of the room, for up to 2 s. On the check's made notes (12-24 s, 14 women and 14 men) 1.05 / .86 % of the sung and 1.87 / .70 % of the hummed line are lost (women / men). In real vowels drawn out and in 40 songs nothing.
- **The rule for pitches over 400 Hz** (`src/audio/highPitch.js`): after a phrase the detector still hears a voice for a message or two. If the room has a steady tone over 400 Hz, that one message makes the tone the voice's own unbroken line, and it stands for the detector's 2 s. On the check's sounds the line in the pauses goes from 10.5 / 1.2 to 12.9 / 3.5 % (talk) and from 3.1 / .3 to 4.9 / 2.7 % (light voice).

## 2. The candidates

- **Memory:** the room's level is no more than 6 dB over the quietest .2 s of the last **30 s**, or, second, of the last **60 s**. In both a moment of digital silence is no room (a microphone that starts, a hole in the sound; it made the memory blind for 10 s, and with the longer window would for 30). All else as in setting A.
- **Over 400 Hz:** the unbroken line stands where the detector does not hear it only once it has heard a voice in that line for **1 s** in all, or, second, for **.5 s**.

**The page** they are measured against is the page before both rules: over 400 Hz only what the detector hears in that very message, no memory of the room.

**Choice, literally.** Over 400 Hz: 1 s if limits 2 and 3 hold with it; else .5 s if they hold; else only what is heard, as on the page before. Memory: 30 s if limits 1 and 4 hold with it (together with the choice over 400 Hz); else 60 s if they hold; else the memory is switched off.

## 3. Sounds (made after this plan is committed; `tone_sets.py --seed=20261228 last`)

The 16 women and 16 men of the room noise's fourth round (heard by that study, by none of the settings here; no unused person is spent), and VocalSet's nine women and eleven men.

- **Long notes in a still room,** sung and hummed (low-passed), twice each person: three notes of 10-26 s, one to four breaks of .05-.18 s in each, the level wandering, dying away by 5-18 dB, .8-5 s between them, the room 28-42 dB under them; every third through a made webcam.
- **Talk and light voice over a steady tone of 410-690 Hz,** 8-24 dB under the voice, twice each person, every third through the webcam.
- **Sung scales and arpeggios** on e and o, as recorded and through the webcam (read by the first study over 400 Hz, not by this one). Truth: Praat's two methods where they agree within a semitone.
- **A tone that comes on for good** in a pause of talk, 90-300 Hz, 12-28 dB under the voice, with some 100 s of talk after it.

## 4. Limits (`scripts/pitch-net/long-high-test.mjs`)

1. **Long notes:** of the right values that the page shows at most .1 % are lost, sung and hummed, women and men each; no hole of .5 s or more.
2. **Steady tone over 400 Hz:** a line in the pauses at most 1 point over the page's, talk and light voice, women and men each.
3. **Sung over 400 Hz:** of the network's right values up there, women have at most half as many without a line as on the page, men no more than on the page; as recorded and webcam each. (Without that the rule has no reason to be there.)
4. **The fourth round's ten limits** (`noise4-test.mjs`, 1,367 recordings, 97 readings) still hold.

Reported, not judged: the pauses after a tone has come on, in its first 35 s and later; right values lost there and over the high tone.
Others' laughter and the room's sounds need no new reading: what the candidates show lies between the two rules that were read there (29.8 / 24.8 % and 1.05 % for both).

## 5. Seen before this plan

On the check's sounds and the fourth round's: with 6 dB and 30 s long notes lose 0-.04 % (longest hole .28 s), with 60 s 0-.03 (.21), with 8 dB up to .15 (.78), with 12 dB up to .34 (1.07). The fourth round's 97 readings hold with all of them; what is given up is help in the first half minute or minute after a tone comes on (6.3 / 7.3 -> 9.1 / 9.2 % of the pauses, the page 9.1 / 11.4).
Over 400 Hz with 1 s: pauses 11.4 / 1.4 (talk) and 3.6 / .3 % (light); with .5 s 11.4 / 1.7 and 4.3 / .4. Of singing women's values (a, i, u) 1.3 % have no line with either, .2 with the rule as joined, 5.0 on the page.
