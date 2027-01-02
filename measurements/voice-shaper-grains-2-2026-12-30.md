# The grain engine's known faults, counted on 100 people it was never scored on (counted December 29, 2026)

**Nobody has listened to any of this.** Plan, people, measures and limits: [voice-shaper-grains-2-plan-2026-12-29.md](voice-shaper-grains-2-plan-2026-12-29.md), committed December 29, 10:41 PM, before any of the 100 was put through either engine. One run, that night. The engine is `src/voice-preview/engine/grains.js`; no screen uses it yet. 300 sentences, 19 minutes, 58 women and 42 men of VCTK.

**By its plan it did not pass: 2 of 21 limits are missed.**

- **a2.** Pieces of the old pitch at +6/+10: 23.5 a minute of voice, .75 of the old engine's 31.5; the limit was .7 (people drawn again 2,000 times: .67 to .81). See section 2.
- **g8.** Four of 300 recordings did not come back sample for sample when they were treated as having no voice and only a new pitch was asked for: up to .08 dB softer. They peak over .99, and the last step (`finish.js`) takes such peaks down. The old engine does the same to the same four. Cured after the count, see section 4.

What the plan asked before the new engine may stay is that a and b hold and no g is missed. That is not so to the letter. Every fault is rarer than with the old engine (d by little), and what was to stay is the same within .1 dB and .1 point, except breath over +6 semitones. So nothing measured speaks for going back to the old one; but that is a judgement made after the numbers, not the plan's.

## 1. The count

| | | old | new | limit | |
|---|---|---|---|---|---|
| a1 | clearly voiced time without marks | 1.33 % | .80 % | .65 of the old | holds (.60) |
| a2 | pieces at the old pitch a minute, +6/+10 | 31.5 | 23.5 | .7 of the old | **missed** (.75) |
| a3 | the same, +3/0 | 18.6 | 9.5 | .6 | holds (.51) |
| a4 | the same, -3/-16 | 12.0 | 5.2 | .45 | holds (.43) |
| b1 | a second of the line missing: voiced time at the old pitch, +6/+10; -3/-16 | 39.7; 37.7 % | 2.7; 1.7 % | 3 % | holds |
| b3 | .3 s of every .9 s missing | 22.3; 20.7 % | 2.7; 1.6 % | 3 % | holds |
| c1 | ticks in 57 minutes of versions | 232 | 27 | .2 of the old | holds (.12) |
| d1 | marks an octave off, line as it is | 1.04 % | .96 % | +.1 | holds |
| d2 | line an octave too low a quarter of the time | 1.95 % | 1.93 % | less | holds, by nothing |
| d3 | line an octave too high | 1.86 % | 1.32 % | +.5 | holds |
| e1 | versions at +9 and +12 that fall back to the old pitch | 115 of 200 | 25 of 200 | half | holds |
| e2 | wrong moments of the pitch there | 13.3 % | 10.1 % | no more | holds |
| g1 | letters read otherwise than in the recording | 1.90 % | 1.94 % | +.5 | holds |
| g2 | wrong moments of the pitch | 5.29 % | 4.92 % | +.3 | holds |
| g3 | size of the change of breath | 1.46 dB | 1.46 dB | +.2 | holds |
| g4 | level of 10 ms frames | 2.38 dB | 2.39 dB | +.3 | holds |
| g5 | clicks | 13 | 3 | no more | holds |
| g6 | formants off by | .17 | .18 points | +.1 | holds |
| g7 | the room between the words | +.66 dB | +.67 dB | +.3 | holds |
| g8 | nothing asked for: the recording; no line: no marks, and the recording | | 300; 296 of 300 | all | **missed** |
| g9 | marks and a version, a second of sound | 22 ms | 24 ms | 1.35 of the old | holds |

(b1 and b3 are two lines of the plan each at two steps; 16 sentences are left out of b1, as the plan says, because the hole leaves hardly any line.) Women have more of a than men with either engine: pieces at +6/+10 42.2 to 32.4 a minute, men 15.8 to 10.3.

## 2. What is left, fault by fault

- **a. Weak beginnings and ends.** Counted after the run: pieces *outside* the marks, which is what fault a is about, went from 16.2 to 7.1 a minute at +6/+10, from 14.0 to 5.4 at +3/0, from 11.9 to 5.1 at -3/-16. *Inside* marked voice there are 15.3 and 16.4 at +6/+10, 4.6 and 4.2 at +3/0, none at -3/-16: not weak ends, but pulses used twice, and doubled voices. The longest piece is still 90 ms.
- **b. Holes in the line.** Cured as long as the line knows the voice at all. If the whole sentence falls into the hole there is no line, and the recording stays as it is, on purpose.
- **c. Ticks.** Nearly gone. Of the 27 that are left two, in one sentence, are 7 and 9 dB under the loudest top of their recording, the others 16 dB or more. (The loudest with the old engine: 2 dB under.)
- **d. The octave.** Hardly a cure on these people, except for a line that is too high. A line that is too low for a whole word is still often believed.
- **e. Over +6.** The old pitch is mostly gone at +9 (1 instead of 18 versions of 100) and less so at +12 (24 instead of 97). It costs breath: the voice is 4.4 dB clearer than the recording, before 2.0. If the slider ends at +6, none of it matters.

## 3. The voice maker, fed with these marks

Its own exam, 23 voices, the file after 2 card hours of its training (step 90,563), once with the old engine's marks and once with the counted engine's. All of the plan's conditions hold, so not worse; and not better either. These voices were seen while the engine was changed.

| | 0/0 | +6/+10 | -3/-16 |
|---|---|---|---|
| called natural (UTMOS, against the recording), men | -.09 / -.07 | -.21 / -.22 | -.43 / -.44 |
| women (8, 2, 9 voices) | -.04 / -.05 | -.17 / -.08 | -.37 / -.37 |
| pitch lost, % | 2.4 / 2.4 | 2.4 / 2.3 | 1.9 / 2.3 |
| 95 % of the pitch within, cents | 41 / 41 | 39 / 39 | 41 / 41 |

The two limits that its exam misses it misses with either engine's marks. One voice (p237) lies further from its marks at 0/0 (76 instead of 56 cents): the new marks also stand on the uneven pulses of a creak in its last word, which the old ones passed over.

An evening of the marks in doubled voices was tried before the plan and dropped because of this exam (pitch lost in a doubled word: 14 % of that speaker's voice instead of 3).

## 4. Changed after the count

One line: without any marks, and with only a new pitch asked for, `reshape()` returns the recording. All 300 come back sample for sample now. 160 of the counted versions made again are the same to the last bit. The file is now sha256 `6b8d0ede58461196...` (line ends LF), the counted one was `c9983e02e6c64da7...`.

## 5. What this does not say

- Clean studio voices, read sentences. Creaky, deep and thin voices, phones and noisy rooms: only the people it was tuned on.
- **Somebody else in the room.** On known people, with another voice 12 dB softer mixed in, the new engine puts marks on 11 s of 91 outside the speaker's own voice, the old one on 2.4: it finds that voice in the pauses and moves it too. A steady hum at 50 or 60 Hz does not do that (.2 s), a tone at 200 Hz does with either engine (7 s).
- The shortest pieces (20 ms) are found in only 5 to 20 % by the ruler, with both engines alike.

## 6. Corrected later (December 30, 12:50 AM)

A second look at this change found what the note above does not say. What was done about it: [voice-shaper-grains-3-2026-12-30.md](voice-shaper-grains-3-2026-12-30.md).

- **All of it was counted at 48 kHz. At 44.1 kHz the engine was broken:** 37 of 100 other sentences got marks in the silence between the words. Repaired.
- **Machines, knocks and whispers in a pause** were taken for voice far more often than with the old engine. Partly cured.
- **a1 flatters.** Its ruler listens to the microphone and counts the mouth ringing on as voice. Against a throat signal (330 sentences, 23 people) the surely voiced time without marks went only from 1.56 to 1.45 %. The cure for holes in the line (b) is not touched by this.
- **d is better than its rows say.** Where a voice beats strongly and weakly in turn, the new engine sets a mark on every pulse, and the ruler (Praat) reads half the pitch and calls that wrong. Seen in the wave at 10 of 11 such places that were drawn large. Against the throat signal marks twice as far apart went from .46 to .21 %. So nobody should tune the engine to that ruler.
- **The pitch line of the count is the pitch network's.** With Voice Shaper's own 25 ms track the gain is there too, except in creaky voices at +6/+10.
