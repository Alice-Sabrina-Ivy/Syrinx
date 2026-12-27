# Network P1 in the page (2026-12-22)

The resonance line now draws from **P1**, the choice of the attack in the study's fourth round, instead of the stand-in N3. **P1 is in the page as a named exception:** no network of that round kept every limit of its plan, and nobody unknown had confirmed it when this was written (since then: checked once on closed people, partly passed, [closed-check-2026-12-26.md](closed-check-2026-12-26.md)). Plan for the two new rules, with two addenda, committed before any candidate was scored: [resonance-p1-prereg-2026-12-22.md](resonance-p1-prereg-2026-12-22.md).
Public recordings only, women / men throughout. "%" beside a size = 100 ln of the formant position; one step of P1's scale is 14.5 % (N3: 18.0). "Of now" = the value stands for the voice of this moment.

## The swap

By [scripts/resonance-line/README.md](../scripts/resonance-line/README.md). The file `resonance-p1-a.bin` (sha256 `863675ca…`) is the one its header tool makes; it is not in the repository.

| is it the network that was judged? | |
|---|---|
| the page's kernel against the study's float answers, 4,800 steps | median .017 %, largest .31 % where it is sure, .61 % anywhere |
| `readout.js` against `readout.py`, 8,000 steps | 5e-10 |
| the whole chain against the study's int8 answers, 12 streams and 6 with switches, 18,000 posts | median .02 %, 95 of 100 under .14 and .19 %, largest 1.97 %; shown at other moments .1 % |
| the real worker against the replay used below, 3,900 posts | no difference |

**Constants the plans' own rules choose differently for P1.** The rules of the line stay; of the row's seven, four moved. All seven were run again at the end and name what the page has.

| | N3 | P1 | what decided |
|---|---|---|---|
| after a pause of 1.5 s, `RETURN.afresh` | starts afresh | **keeps** what was heard; a value after .5 s | afresh misses the plan's limit in the same voice (2.02 / 1.65 % off, limit 1.96 / 1.68). Keeping: another voice's first 2 s 3.68 / 3.26 % off, the same voice's 1.62 / 1.39 |
| "can't be read right now", `unreadS` | 1.5 s | **1 s** | said .47 / .14 times a minute in turns with pauses, limit .5 |
| "keep talking…", `talkS` | 1 s | **.75 s** | flashes before 9.0 / 8.6 % of the first values, limit 10 |
| "Set start", `wholeMs` | 2 s | **3 s** | 3.18 / 2.76 % off after a change (2 s: 3.39 / 3.02) |
| the words, `sayMs`, `backMs` | 1.5 s, 1 s | **1 s, 0** | 526 of 810 candidates keep all five limits; see B |

- **Whisper:** still no rule keeps its limits; it is read and shown (90 / 92 % of the time).
- **Creak:** of now in 100 / 99.6 % of real and 99.8 / 99.8 % of simulated creak, .3 to .9 % off the same voice without it in the median.
- **"Catching up" is an open question.** The line plan says: no such words if the reading is half-way within 1.0 s. P1 needs 1.01 / 1.09 s where the same person changes (n 20 / 20), .94 / .91 where the person does. By the plan the words come back, with a half-life of 1.5 s and 7 semitones, which keep their limits (said within 2 s after 80 / 94 % of the changes; wrongly at most 1.7 % of the time). They would be new on the screen, so they are not built.

## A. No first value from one vowel: missed its last look, off

A value was to be shown only once the sound had been varied enough since the start or since a pause of 7 s: how much of the spectrum's shape above 400 Hz (its four slowest cosine components) is change. Fresh voices: LibriSpeech train-other-500 (72 readers for the choice, 48 for the last look) and home recordings of held vowels and counting from Coswara (68 and 47 people); both CC BY 4.0, in no training here, never used before. The sung vowels are those held ones with a computed melody.

| | choice, without | choice, with | last look, without | last look, with | limit |
|---|---|---|---|---|---|
| a held vowel shows a value, % of the tries | 28.1 / 45.1 | 3.4 / 1.0 | 33.8 / 25.9 | 1.4 / **6.9** | 5 |
| ... with a melody | 24.7 / 46.1 | 2.2 / .0 | 23.9 / 25.9 | **7.0** / 1.7 | 5 |
| ... after counting and 10 s of pause | 60.7 / 75.5 | 3.4 / 1.0 | 59.2 / 50.0 | 1.4 / **6.9** | 5 |
| tries of each kind | 89 / 102 | | 71 / 58 | | |
| first value, readers: median, slowest tenth | .56 / .56, 1.46 / 1.68 s | .62 / .58, 1.64 / 1.80 | .56 / .54, 1.34 / 1.62 | .58 / .60, 1.38 / 1.86 | +.2, +.6 |
| first value, slow counting: median | 1.56 / .96 s | 1.56 / 1.05 | 1.38 / 1.70 | **1.84** / 1.70 | +.2 |

- **By the plan it is not kept**, for two reasons: four of 58 and five of 71 tries where 5 % is allowed, and slow counting .46 s later for women. The fault it was made for would still have become three to 40 times rarer. The code (`variety.js`) was taken out on 2026-12-24. All people named for the last look are used up.
- Without it, what a vowel shows is over 5 % from the same person's counting in 8 to 33 % of that time; the attack's trained singers were worse.
- Waiting alone does not help: after 3 s of voice still 17 to 35 % of the tries, and speech gets its first value 3.3 s later.
- 100 of 351 candidates kept every limit in the choice. Its known weakness there: counting right after a held vowel got its first value after 2.68 / 1.62 s instead of 1.39 / 1.07, a tenth of the women none at all; running speech after a vowel .85 / .74 s instead of .55 / .52.
- A vowel after 2.5 s of pause was never the rule's business: the reading that speech gave goes on (85 / 97 % of the tries, over 5 % off in 5.0 / 12.7 % of that time).

## B. The words that let go sooner: nothing better than step 1

4,050 candidates on the 36 / 36 fresh readers; seven keep all five limits and none of them drops the old word sooner than the page does with the constants above. So the page keeps its rule.

**Corrected 2026-12-23** (an independent check found it): the columns called "before" compared P1 with P1 under N3's word constants. Nobody ever had that page. The page before this one was N3 with those constants; it is the last column, on the same last look, both pages with their real workers (P1 comes out there as here, within .4 points).

| | choice: P1, N3's word constants | P1, now | last look (24 / 24): P1, N3's word constants | P1, now | the page before: N3 |
|---|---|---|---|---|---|
| wrong words, unchanged voice | 3.9 / 3.4 % | 4.0 / 3.3 | 4.7 / 4.5 | 4.2 / 4.3 | 7.1 / 7.2 |
| wrong words, turns in which only the pitch changes | 2.0 / 3.4 % | 2.7 / 3.9 | 5.7 / 3.1 | 5.5 / 4.0 | not scored |
| right after a change of 6 %, from 3 s on | 69.8 / 61.7 % | 65.8 / 62.3 | 69.9 / 69.7 | 67.7 / 68.8 | 67.2 / 73.3 |
| right after a change of 12 % | 99.6 / 95.9 % | 99.0 / 95.9 | 97.1 / 98.1 | 96.9 / 97.3 | 95.8 / 97.7 |
| back in the first voice: the old word stands, of the first 5 s | 50.9 / 49.0 % | **36.0 / 33.8** | 50.5 / 50.2 | **36.8 / 34.0** | 42.2 / 45.7 |
| ... median | 2.28 / 2.24 s | 1.54 / 1.44 | 2.20 / 2.26 | 1.48 / 1.44 | not scored |
| changes of the words a minute, unchanged voice | .8 / .8 | 1.3 / 1.1 | .8 / 1.1 | 1.7 / 2.0 | 1.5 / 2.2 |

- **Against the page before:** fewer wrong words in an unchanged voice, the old word stands 5 to 12 points shorter; after 6 % men get the right word 4.5 points less often.
- **The price of the row plan's own choice for P1:** up to 4 points fewer right words after a small change, and the words change more often.
- **After 6 % the right word does not settle as well:** in the last 1.2 s of 22 s in the changed voice it stands 76.3 / 77.1 % of the time, on the page before 83.9 / 91.5. With another set of readers (16 / 16) the old word stood 34.6 / 32.1 % of the first 5 s, before 32.3 / 38.9: not shorter for women.
- **What P1 does worse than N3, from the same check** (women / men): after a pause the next voice arrives later. With pauses of .9 s between counted numbers the first value comes after 5.15 / 4.08 s instead of 3.10 / 3.13. A lone vowel after 10 s of pause shows a value in 75 / 77.5 % of the tries instead of 32.5 / 30. Small changes (6 %) together with a higher pitch are called "brighter" in 58.7 / 65.9 instead of 83.7 / 86.4 % of the time. In simulated creak of men wrong words stand about 20 instead of 9 % of the time, in five of twelve men; in real creak not: after the same person's ordinary sentences, with the start set in those (8 / 12 people of AVID), a word stands 7.6 / 1.7 % of the time, in the sentences themselves 6.4 / 5.5.
- **The attack's 3.5 % to say and 2 % to drop fails here:** wrong words 7.4 to 9.1 / 6.6 to 8.9 % in an unchanged voice, and the old word stands longer (42 to 56 %).
- **Closest miss:** 4.5 % after 1 s, 7 % after .3 s, back under 3 % after .5 s or at .4 of the farthest value: the old word stands 28.0 / 25.5 %, wrong words 4.2 / 3.6 %, right after 12 % 98.1 / 95.5 %. Over the limits by .3 and .9 points.

## Why a light voice is not read

Share of the heard time without a value of now, by the first cause (`why.mjs`; replay, page's rules; the 12 dB rule was out of the page from 2026-12-23 to 24, [resonance-rules-2026-12-23.md](resonance-rules-2026-12-23.md)).

| | of now | detector | taken for another's (12 dB) | network not sure | of what it withholds as unsure, over 5 % off |
|---|---|---|---|---|---|
| exam, light turns after deep ones (two women, two men, two teachers) | 76.7 / 100 / 100 % | 0 | .1 / 0 / 0 | **23.2** / 0 / 0 | not known |
| light turns after deep ones, 6 / 6 readers | 93.7 / 84.6 % | 0 | 0 / .5 | **6.3 / 14.9** | 10 / 21 % |
| few strong partials, upper part 12 dB over the room, 48 / 48 streams | 82 / 84 % | 1 / 2 | 1 / 1 | **16 / 12** | 2 % / too few |
| ... 6 dB | 78 / 79 | 1 / 2 | 1 / 1 | **20 / 17** | 12 / 35 |
| ... 0 dB | 59 / 58 | 2 / 3 | 1 / 1 | **39 / 37** | 18 / 18 |
| only noise above 600 or 1000 Hz, 12 dB | 70 / 70 | 2 / 3 | 0 / 2 | **27 / 24** | 43 / 41 |
| ... 0 dB | 34 / 32 | 5 / 5 | 0 / 1 | **61 / 62** | 64 / 35 |
| four thin, soft voices of the exam | 0 / 0 % | 0 | 3 / 2 | **97 / 98** | 100 / 70 % |
| a reader 14 dB softer after ordinary voice, 40 / 40 | 86.4 / 84.8 % | 0 | **10.0 / 11.5** | .3 / .1 | (the loudness rule's: 4 / 3 %) |
| ... 18 dB softer | 17.1 / 16.9 | 0 | **73 / 74** | 1 / 0 | (the loudness rule's: 6 / 1 %) |

- **The network's own certainty is the cause** in every light voice, not the detector and not the loudness rule. The loudness rule matters only when the light voice is at least 14 dB softer than the voice before, and what it then withholds is right.
- **Withheld values are partly right.** With few strong partials they are about as good as the shown ones; with only noise above, and in the four thin voices (5 to 29 % too dark), they are wrong and silence is right.
- **What is shown in a light voice after a deep one is too dark** (8.3 / 3.3 % in the middle, 6 / 6 readers): small changes look smaller than they are.
- A limit 1.25 times as wide (nothing chosen, it needs a plan of its own): the exam's light turns 94.5 % for women, the readers' 99.0 / 92.4, few strong partials at 0 dB 76 / 75; shown values over 5 % off grow by 0 to 5 points there, by up to 8 with only noise above. The four thin voices stay silent.

## In the page

Dec 22, PC 76 to 96 % busy by other work. Page exam, all 19 scenes, both pages within 20 minutes (resonance lines; women / men / teachers):

| | N3 | P1 |
|---|---|---|
| goals met | 29 of 37 | 28 of 37 |
| live in the light voice (the four thin ones count) | 77 / 55 / 100 % | 72 / 55 / 100 |
| live in the deep, the creaky voice | 96 / 95 / 97, 97 / 96 | 91 / 95 / 97, 97 / 97 |
| half-way after a change | .76 / .90 / 1.05 s | **never** / 1.11 / 1.20 |
| wobble in a light, a deep or creaky voice | 1.2 / 1.4 / 1.2, 1.3 / 1.3 / 1.1 % | .7 / 1.1 / .8, 1.3 / 1.1 / .8 |

- **The lost goal is the women's change.** One woman's light voice gets no value until her first light turn ends, twice (the network's certainty again). The other's deep and light voice lie .18 to .35 steps apart (N3: .33 to .52); from .35 on the exam counts a change.
  Five scenes with women were played twice more on both pages: P1 never and 2.37 s, N3 .71 and .73 s. So it is no accident.
- The other missed goals are the pitch line's or the video's. Two of them change sides from run to run on either page: women's creak an octave low 6.2, 3.7, 4.0 % (N3 3.4, 3.4, 5.7; limit 5), a line drawn in noises .6 to 2.7 s a minute on both.
- The text of the "i", the known faults in Settings and this note say what is true of P1; N3's sentence about pitch is gone. No text got longer.
- The page has changed since: [resonance-now-2026-12-23.md](resonance-now-2026-12-23.md).

| check of the finished page | |
|---|---|
| unit scripts, lint, build | 117 of 117; clean; done |
| `page-check.mjs`: every way back to the earlier reading | Chrome 29 of 29, Firefox 29 of 29 |
| `cue-strip-smoke.mjs`, five sizes, both layouts | all pass in eight of ten; the other two miss one check each, as with N3: a hit area (landscape rows: "Set start" covered at a corner; 360 px meters: 42 px wide instead of 44) |
| `voice-gate-smoke.mjs` | 32 of 33; the detector's longest step while it catches up took 38.6 ms, limit 25 (N3's page on this full PC: 25 to 34, once under it) |
| CPU per second of sound, three runs with a woman's and three with a man's voice, page with N3 in turn, middle values | network of the resonance 32 / 30 ms (N3 30 / 32), pitch 139 / 128 (129 / 140), main thread 198 / 184 (183 / 206) |

## Not checked

- Real people who change voice and size by themselves, with the truth known; the user's own voice; phones; Safari.
- Unknown people for the network itself: the study's closed sets stay closed.
- Real singing for rule A: no free recordings of people nobody had used were found, so the melody is computed.
- The row plan's confirmation cannot be repeated with these constants: its readers are used up. The last look above scored the words on 24 / 24 new ones; the start, dim and the pauses have only the voices they were chosen on.
