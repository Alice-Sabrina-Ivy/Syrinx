# Long held notes and hums stay on the pitch line (result, 2026-12-25)

Plan, committed before the sounds were made and scored: [held-notes-prereg-2026-12-25.md](held-notes-prereg-2026-12-25.md) (8e851193). Scored once: 1840 recordings, 21.1 h, 12 women and 12 men no study here had heard before (one woman's recording gave too few phrases for three sets: the sessions, the tones that begin, the sounds after talk), at -26 / -36 / -46 dBFS. **All three settings hold every limit; A, which helps most, was in the page** until the [second round](#second-round-hums-without-a-word-before-them-result-2026-12-26) below, whose rule is there now ([src/audio/heldLine.js](../src/audio/heldLine.js), its header has it).

## 1. What it gives

Right values of the network's line that are not shown, %:

| | women: page | A | B | C | men: page | A | B | C |
|---|---|---|---|---|---|---|---|---|
| hums, -26 | 51.6 | 20.5 | 21.3 | 23.0 | 58.4 | 23.9 | 24.3 | 29.4 |
| hums, -36 | 71.0 | 28.3 | 35.0 | 35.9 | 63.7 | 23.9 | 25.4 | 30.0 |
| hums, -46 (reported) | 87.7 | 82.2 | 82.7 | 83.5 | 80.5 | 69.7 | 69.5 | 73.0 |
| sung notes, -26 | 12.5 | 5.5 | 6.4 | 6.6 | 25.1 | 8.1 | 7.4 | 9.0 |
| sung notes, -36 | 31.4 | 11.7 | 13.3 | 14.1 | 34.2 | 10.1 | 9.8 | 11.3 |
| sung notes, -46 (reported) | 63.8 | 55.5 | 56.1 | 56.2 | 61.4 | 44.3 | 41.9 | 45.4 |
| held fry, -26 / -36 (reported) | 29 / 36 | 5 / 9 | 7 / 11 | 8 / 14 | 35 / 42 | 21 / 25 | 22 / 25 | 23 / 30 |
| lip trills (reported) | 41 / 48 | 19 / 29 | 34 / 36 | 34 / 36 | 58 / 55 | 38 / 38 | 46 / 45 | 46 / 45 |
| through a straw (reported) | 29 / 49 | 11 / 14 | 8 / 14 | 11 / 16 | 49 / 47 | 12 / 12 | 12 / 12 | 13 / 13 |

| | A | B | C | limit |
|---|---|---|---|---|
| share of the page's loss that stays, -26 and -36 together: hums women / men, sung women / men | .40 / .39 / .39 / .31 | .46 / .41 / .45 / .29 | .48 / .49 / .47 / .34 | .5 each |
| mean of the four (the choice: the smallest, .02 counts as equal) | **.372** | .401 | .445 | |
| notes over 3 s whose longest hole is under .5 s, %, -26 / -36: hums, women (page 31 / 11) | 66 / 56 | 68 / 54 | 64 / 49 | over half, together |
| ... hums, men (page 23 / 16) | 64 / 63 | 68 / 64 | 60 / 58 | |
| ... sung, women (page 83 / 56) and men (63 / 48) | 91 / 79, 87 / 84 | 91 / 79, 88 / 83 | 90 / 77, 86 / 82 | |

## 2. What it costs

Points more of a line where nobody speaks, over the page, -26 / -36 / -46:

| | page draws, % | A | B | C | limit |
|---|---|---|---|---|---|
| instruments that play long notes right after talk (72 min) | 28.7 / 15.5 / 4.8 | +.77 / .71 / .10 | +.63 / .36 / .01 | +.62 / .36 / .01 | 1 |
| machines that start up after talk (48 min) | 20.6 / 14.6 / 8.5 | +.24 / .32 / .02 | the same | the same | 1 |
| the other 38 groups | 0 to 75 | at most +.04 | at most +.01 | at most +.01 | 1; .5 in the pauses |

The other groups: tones of 75-400 Hz that begin while somebody speaks or as a phrase ends, near and far from the voice's pitch; fans, music and recorded noises after talk; the same, instruments, still rooms and real microphones' pauses with nobody there; a television, somebody across the room or behind a door, alone and in the user's pauses; the pauses of talk in still rooms, over tones and over machines. No value that the page shows is taken away (limits 2 and 7; the rule cannot). Single cases are longer than the averages: a saxophone stood for 12 s more, a shakuhachi and a violin for 8 s, an engine for 7 s.

**Not among these sounds, and dearer** (a hostile check afterwards, 24 other people, its sounds are not in the repo; 0-10 dB softer than the voice; points more at -26 / -36 / -46): a fan that starts under a *held* note, within a semitone of its pitch: +17 / 17 / 12, an uneven one +12 / 16 / 21, recorded machines (17 clips) +10 / 10 / 8, each up to 18 s in one go; somebody else's long hum .5-5 s after the user's, within 4.5 semitones: +17 / 12 / 4, up to 17 s; their sung note +6 / 4 / 3. A steady tone there adds nothing, nor does a fan that ran from the start; one switched on 2-8 s before the note adds 0-13. A fan that ran on for 75 s went after at most 23 s and did not come back when the user talked again. "It lives" (.8 cents) stops clean tones only: every recorded machine with an unbroken line moved more than that.

The fourth round's test (`noise4-test.mjs`): 96 of its 97 readings with all three; the 97th says that nothing may be shown that the page hides, which is what this rule does. `long-high-test.mjs`: every limit, with all three.

## 3. What stays lost, and what this does not show

- **Every held sound here is made**, from twelve natural cycles of a reader: there are no real hums, straws or lip trills on this computer. In the few real long tones at hand (six recordings of 9-13 s) the rule saves little: 19.6 -> 17.9 % lost.
- **In recordings like a practice session** (phrases, two hums, phrases, two sung notes) it helps men as above, women less: hums 47 / 66 -> 33 / 40 % at -26 / -36, sung notes 15 / 34 -> 10 / 25 % (men 52 / 58 -> 26 / 28, 28 / 30 -> 11 / 9). In the four or five long notes in a row of the other set it is 53 / 73 -> 16 / 24 for women's hums: a hum in a row takes over what was heard of the one before.
- Of the notes over 3 s that lose half a second or more on the page, at least half of the loss comes back in 61 / 70 % of the hums (women / men; 221 and 232 of them) and 62 / 71 % of the sung notes (86 and 131). The commonest reasons for the rest: the detector heard less than half a second in all, or the note began less than .7 s after the last pitch (in women's sung notes and sessions the commoner one).
- **Nothing comes back without a pause of .7 s before the note** (the same check): not in hums that grow out of talk (30 / 32 % lost, women / men, all of it in the hum, .7 % in the talk), nor in those that begin .2-.6 s after it. After .8-3 s the first hum after talk loses 25 -> 17 % (women) and 44 -> 27 % (men) at -26 and -36 together, less help than in the rows of notes above.
- **At -46 dBFS** it helps little: the detector hears next to nothing there.
- Whoever begins with humming gets no help until half a second of moving voice was heard. After a hole of more than .05 s the line needs half a second to stand again. After 20 s without the detector it ends.
- An instrument played with breath or bow, right after talk, gets a longer line than before.

## 4. In the page

One place decides: the hook asks `heldLine.js` for every value of the network's line, with the room memory's own level. What goes by it: the line, the last minute's line, number, word, note, steadiness, and the recorded frame (`painted`, `voiceGate: "held"`), so History and the saved pitch figures too; since the page was joined (the same day, after the checks below) the HNR readout and the dock's voice status as well, which until then showed a dash and "Waiting for voice..." beside a line that went on. A session's F2, tilt and HNR leave such frames out (the HNR of a hum is far over that of speech: with it a session's average rose by .6-2.9 dB in four made sessions). What does not: the resonance row, "Likely heard as", the hints to the workers: they keep `pitchVoiced`; the line has its own flags and values (state `line`, points `stands`). With the setting off, without a decision, or with the earlier detector's line, nothing is different.

## 5. Checks of the built page (1497e4a5 against c2fb92c3)

- **The page's module gives the scored table again**, number for number.
- **Replays through the real workers and the real hook:** 44 streams of talk with the network and 44 with the earlier detector are the same message for message, and no value stands in them. 9 streams of held notes, four ways each (36): only hidden values became shown (29,565 points of the line, 15,104 frames). In one of the 36 the steadiness also stood for five frames just before the microphone was turned off.
- **Saved figures**, 23 made sessions of about 90 s (seven phrases, two hums, two sung notes), counted voice against the true 52.2 / 53.7 s (women / men): women 35.6 -> 39.4 s, men 37.0 -> 47.6 s. The mean pitch comes nearer to the true one: off by .73 -> .64 semitones for women, .82 -> .55 for men. **The median pitch does so for women (.98 -> .90) but not for men (1.27 -> 1.74):** where one of two long notes comes back and the other does not, the median can move away. That is one session of the twelve (true 101 Hz, 118 -> 178); without it 1.13 -> .99. Over the men's 48 session recordings at -26 and -36 the change is +.11 semitones, 95 % from -.50 to +.92: no difference is shown. In 6 of 11 women's and 3 of 12 men's sessions nothing changed. F2 and HNR are the same in all.
- **The exam** (20 scenes, 25 min, both pages): 30 of 42 goals met by both, the same ones. Nothing in it asks for this rule. Single readings differ a little both ways, a few in creaky voice for the worse (sudden drops and back 12.4 -> 13.4 a minute for women, 3.1 -> 4.1 for men; slow irregular creak right 39.1 -> 35.8 % for women, 43.6 -> 44.1 for men). Each page was run once here. Checked afterwards, when the page was joined: 18 of the 20 scenes (the two at 44.1 kHz left out) replayed through the real workers and the real hook, four ways each: no value stands in any of them, and the page with the rule and the one without are told the same. So these differences are from run to run.
- **The same hum, played three times to each page:** without the rule a number stood 19 / 59 / 20 % of the time, with it 100 / 100 / 100 %. The detector hears one and the same hum differently from run to run. That is no promise for every hum: another one stood 17 % of the time in one run of the page with the rule and all the time in the next.
- **Processor time:** pitch worker 122 -> 121 ms, main thread 126 -> 125 ms per second of sound (one run each, no difference to be seen). The rule alone, in Node: under .05 ms in talk and silence, .45 ms in a hum.
- Cue-strip smoke in the rows layout 113 (desktop) and 107 (phone) checks, voice-gate smoke 33: all passed.

Not checked: a phone, a real microphone, a real person's hum, straw or lip trill.

# Second round: hums without a word before them (result, 2026-12-26)

Plan, committed before the sounds were made and scored: [held-notes-2-prereg-2026-12-25.md](held-notes-2-prereg-2026-12-25.md) (6c620499; one sentence of it was put right before the scoring, 0b96940a). Scored once: 3799 recordings, 46.9 h, 11 women and 24 men whom no study here had heard. **Only C holds every limit, and is in the page since.** A and B miss one each, by little. Sections 1 to 5 above are about the rule as it was for a day.

People often hum without talking first, and begin with an open mouth. Then the first rule gave nothing: it waited for talk, and took the closing of the mouth for the note's end. Now a line whose mouth has closed, or of which the detector was sure for half a second, is a voice's as well; what else changed is in the plan's section 2 and in the header of [heldLine.js](../src/audio/heldLine.js).

## 6. What it gives

Right values of the network's line that are not shown, %, at -26 / -36 / -46 dBFS (of a hum that begins open: in its closed part):

| | women: page alone | first rule | now | men: page alone | first rule | now |
|---|---|---|---|---|---|---|
| **nobody has talked:** low hums that begin open, in a row | 54 / 63 / 72 | the same | 10 / 16 / 32 | 48 / 60 / 73 | the same | 12 / 16 / 30 |
| ... light ones | 47 / 65 / 76 | the same | 9 / 14 / 42 | 50 / 67 / 79 | the same | 9 / 16 / 50 |
| ... one alone, low | 48 / 59 / 68 | the same | 1 / 1 / 21 | 51 / 62 / 72 | the same | 15 / 19 / 39 |
| ... one alone, light | 58 / 64 / 81 | the same | 13 / 13 / 66 | 45 / 65 / 80 | the same | 16 / 25 / 60 |
| ... that open or close on the way, low | 36 / 55 / 73 | the same | 17 / 36 / 57 | 31 / 54 / 71 | the same | 19 / 39 / 55 |
| ... that open or close on the way, light | 31 / 71 / 88 | the same | 14 / 53 / 80 | 36 / 71 / 89 | the same | 23 / 58 / 83 |
| ... closed from the first moment on, low | 38 / 39 / 74 | 37 / 38 / 71 | 14 / 17 / 71 | 39 / 42 / 75 | 38 / 41 / 75 | 15 / 22 / 71 |
| ... closed from the first moment on, light | 32 / 56 / 98 | the same | 15 / 46 / 98 | 33 / 52 / 95 | 32 / 51 / 95 | 19 / 39 / 95 |
| ... sung, low | 23 / 27 / 55 | the same | 6 / 12 / 47 | 20 / 25 / 64 | the same | 9 / 16 / 59 |
| ... sung, light | 15 / 31 / 76 | the same | 7 / 17 / 74 | 16 / 37 / 84 | 15 / 37 / 84 | 8 / 25 / 83 |
| **after talk:** hums that begin open, low | 46 / 57 / 67 | 46 / 57 / 66 | 19 / 20 / 30 | 46 / 61 / 72 | 46 / 61 / 71 | 10 / 16 / 33 |
| ... light | 57 / 67 / 78 | the same | 8 / 9 / 45 | 51 / 65 / 80 | 51 / 65 / 79 | 9 / 11 / 46 |
| ... the first plan's hums | 42 / 60 / 86 | 18 / 23 / 79 | 18 / 25 / 75 | 52 / 62 / 79 | 22 / 23 / 63 | 20 / 22 / 64 |
| ... the first plan's sung notes | 19 / 31 / 67 | 9 / 14 / 52 | 7 / 10 / 51 | 22 / 29 / 59 | 9 / 13 / 42 | 10 / 13 / 42 |

| | first rule | A | B | C | limit |
|---|---|---|---|---|---|
| share of the page's loss that stays, -26 and -36 together: closed part of low hums that begin open, nobody has talked, women / men | 1.00 / 1.00 | .20 / .27 | .20 / .26 | .20 / .26 | .5 |
| ... the first plan's hums | .41 / .40 | .44 / .40 | .43 / .40 | .43 / .37 | .05 over the first rule |
| ... the first plan's sung notes | .48 / .43 | .37 / .46 | .36 / .45 | .35 / .43 | .05 over the first rule |
| hums and notes over 3 s that come and go four times or more, %, women / men (page alone 1.1 / 1.3) | 3.9 / 7.2 | .6 / .8 | .6 / .8 | .8 / 1.0 | the page's |

## 7. What it costs

Points more of a line, over the page alone, where the user is silent:

| | page draws, % | first rule | A | B | C | limit |
|---|---|---|---|---|---|---|
| a machine takes over the user's note, -26 and -36 together | 34.3 / 24.0 | 16.5 | 7.4 | 7.7 | 7.6 | 11.0 |
| somebody else's long hum right after it, the same | 49.7 / 30.6 | 19.6 | **13.8** | 12.5 | 11.4 | 13.1 |
| **nobody has talked**, -26 / -36 / -46: bowed notes | 34 / 30 / 14 | 0 | 2.4 / 2.1 / 1.8 | 2.7 / 2.5 / 1.8 | the same | 6 |
| ... blown notes | 89 / 76 / 21 | 0 | .7 / 1.6 / 0 | .7 / 1.6 / .2 | the same | 6 |
| ... the first plan's instruments | 41 / 33 / 13 | 0 | 3.1 / 1.8 / 0 | 3.9 / 2.7 / 0 | 3.8 / 2.5 / 0 | 6 |
| ... a television that sings | 93 / 87 / 61 | .6 / .8 / .1 | 2.2 / 3.6 / 1.5 | 2.2 / 3.6 / 1.5 | 1.9 / 3.4 / 1.5 | 6 |
| ... engines on one pitch | 28 / 24 / 18 | 0 | .4 / 0 / .6 | .9 / 0 / .6 | the same | 6 |
| ... somebody else hums across the room | 65 / 54 / 26 | 1.1 / 1.4 / 0 | 15.3 / 19.8 / 19.3 | 15.7 / **20.01** / 19.7 | 15.3 / 19.8 / 19.7 | 20 |

**Why the price without talk is taken.** The page alone already draws a line for such an instrument a quarter to nine tenths of the time at -26 and -36 dBFS, because the detector takes it for a voice; the rule makes some of these lines longer, by 6 s at the most here (and one of 288 recordings of a machine that starts up, by 21 s). Somebody who hums into a tool for the voice and sees nothing is worse off. All other groups of the first plan stay within its limits (the dearest, a tone that begins near the voice's pitch while somebody speaks: +.3 / .6 / .7), and `long-high-test.mjs` and `noise4-test.mjs` hold as before.

**Close calls.** Somebody else who hums across the room costs C 19.8 of the 20 points allowed, and B 20.01; somebody else's hum after the user's costs C 11.4 of 13.1. With other people these could have gone the other way. Nothing in the sound tells such a hum from the user's own from further away.

**Dearer than these sounds show** (a hostile check of the built page afterwards, 2026-12-26; its sounds are made and not in the repo):

- *Somebody who hums back:* 9-11 s, 2-10 dB softer, .5-2 s after the user's note, within 4 semitones, -36 dBFS (18 hums for women and for men). A line stood 36 / 49 % of their hum with the first rule and stands 68 / 82 % now, up to 10.8 s in one go, and it is grey for only 6 / 0 % of it.
- *A fan on the note's pitch:* 12 made fans and engines, 40 s long, within half a semitone of the note and 3-9 dB softer. Four (2 of 6 after a woman's note, 2 of 6 after a man's) kept a line for 39-40 s, all that was played. The rule keeps nothing there: the detector itself takes the fan for a voice, so the 20 s after which the rule ends do not count.
- *A few long notes hold for less time than with the first rule.* Of 240 hums, notes and slides each, 64 / 57 (women / men) get over 20 points more line and 5 / 5 over 20 points less, among them notes of two men that fall from 100 to 25-30 %. Men's long notes at -36 in all: 93 -> 85 % (18 notes); women's 94 -> 95 %.

## 8. What stays

- **A hum closed from the first moment on that is softer than the talk** (the same check: 5-7 s, after four phrases and a pause; 12 women's and 12 men's hums a cell). Share of the hum with a coloured line, %, women / men:

  | hum softer than the talk by | 3 dB | 8 dB | 13 dB | 18 dB |
  |---|---|---|---|---|
  | talk at -26 dBFS | 86 / 91 | 85 / 91 | 61 / 61 | 21 / 42 |
  | talk at -36 | 79 / 86 | 47 / 88 | 15 / 29 | 1 / 1 |
  | nobody has talked, softer than -36 by | 68 / 83 | 43 / 70 | 0 / 40 | 0 / 0 |

- **What takes over a held note is halved, not gone.** A machine on the note's pitch adds more than 5 s of line in 15 % of the cases where it starts under the note's end (30 % with the first rule) and in 3 % where it starts after it (2 %); somebody else's long hum does in 17 % (28 %). The longest are as long as before: 18 s and 15 s.
- **Hums that grow out of talk** or begin .2-.6 s after it get a little back: lost 36 / 44 -> 24 / 34 % (women) and 36 / 42 -> 26 / 33 % (men) at -26 / -36 straight out of talk, 37 / 48 -> 28 / 42 and 34 / 42 -> 28 / 38 % just after it. More would have drawn fans after talk as well.
- **At -46 dBFS** a third to a half of the hums that begin open is still lost, and most of the others.
- Women's hums of the first plan come out a little worse than with the first rule (.43 against .41 of the page's loss), men's a little better (.37 against .40).
- **The network's own line** (not changed here) lies an octave too high in 2.2 % of the values of women's and 3.7 % of men's low hums (85-130 Hz), nearly always up; in light ones it is an octave off in .1 and 1.0 %. Of the low hums less than 18 dB over the room 5-9 % are off for more than a tenth of their length (4 and .5 % of louder ones, men and women), from 16 of the 24 men and 7 of the 11 women. The rule draws these values like the others.
- **There is no real hum in the test:** the closed part is made from the same reader's m, n and ng. The detector is sure of the vowel (score .9 to 1) and stops hearing them half a second after the mouth has closed (under .2).

On one private recording of real hums, made without talking first, the rule kept the low hums to their end where the first rule lost them; a very quiet one is still drawn an octave high in part. Results on private recordings are kept outside this repository.

## 9. Checks of the page

- The page's module gives both scored tables again, byte for byte.
- Talk through the real workers and the real hook, the page before against the page now, four ways each: 53 streams with the network and 18 with the earlier detector, every message the same, no value stands in them.
- 32 made recordings of open hums without talk (4 women, 4 men), the same way: of the closed parts 47-54 % were drawn in rows, 91-96 % are now; one alone 41-65 -> 81-100 %.
- The rule alone, in Node: about 1 ms per second of sound in talk, .4 ms in a hum (first rule .1 and under .1).

The scorer does not print the hums that grow out of talk, which the plan had promised to report; they were counted on their own. Not checked: a built page in a browser, a phone, a real microphone.
