# The pitch over 400 Hz, second look (plan, 2026-12-23)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

Written before any sound of section 3 was made or read. Women and men apart. The result goes into `pitch-high-2-2026-12-23.md`. First look: [plan](pitch-high-prereg-2026-12-23.md), [result](pitch-high-2026-12-23.md).

## 1. Why again

The first plan did not pass: 700 Hz broke two limits (noise; one very hoarse man), and the answer to it, a stricter voice filter over 400 Hz, was found on the sounds that had decided. The user then chose that a pitch outside the scale leaves the chart
(no line along the edge any more), with a setting "Extended pitch range" (30-700 Hz), and it was decided to take 700 Hz with the stricter filter on this branch, because without it the number is 2-3 semitones too low for a high voice. This is the test of that decision on sounds it was not made on.

## 2. Candidates

| | over 400 Hz a value of the line stands |
|---|---|
| **K** | never (the page before) |
| **H** | while the voice detector itself hears a voice in that very message (as built) |
| **R** | as H, or while the line has not broken since a message in which it did: no more than one value missing, no step over 1 semitone from value to value; not longer than the detector's decision (2 s after its last voice) |

Values up to 400 Hz are the same in all three, to the last bit.

**Where R comes from (practice, sounds of the first look):** what H takes from singing women is one vowel, "e", in the middle of a line that has gone on for 1.6-5 s. Four settings were tried (one / three / eleven values missing; 1, 2, 4 semitones); the strictest gives back nearly everything.

**Seen before this plan,** all on the sounds of the first look, K / no filter / H / R:

| | K | no filter | H | R |
|---|---|---|---|---|
| singing women (85 s over 400 Hz): no line, % | 99.9 | 1.5 | 7.4 | 1.8 |
| their breaks a minute | 26.7 | 2.0 | 6.4 | 2.2 |
| the number missing or over 1 semitone off where the voice's own level is over 350 Hz, %: singing women / men | 75.3 / 71.9 | 8.3 / 9.0 | 12.6 / 9.0 | 8.4 / 9.0 |
| the same, a high reading voice, women / men | 68.2 / 89.9 | 15.2 / 13.0 | 15.2 / 13.0 | 15.2 / 13.0 |
| noise after a phrase, 53 kinds: the number shows something K does not, % of the time | | 4.5 | 2.9 | 3.1 |
| animals (cat, dog and hen a quarter of the time) | | 11.8 | 8.6 | 9.1 |
| alarms and bells | | 6.1 | 2.4 | 2.4 |
| household / engines / weather / people without a voice | | .8 / 1.5 / .6 / 1.3 | .7 / .7 / .1 / 1.2 | .7 / .8 / .1 / 1.2 |

So H and R would hold the limits below on those sounds. The question is whether that repeats. Not seen: anything with nobody speaking, laughter of others, how H and R do in voices other than the 40 people and 18 singers.

## 3. Sounds

`scripts/pitch/net/high2_test.py sets` makes them, `scripts/pitch-net/high-voice.mjs` runs them through the real pitch worker with the voice detector (kernel without a limit), `scripts/pitch-net/high-page.mjs` feeds its messages to the REAL hook (`useAudioPipeline.js`), once per candidate, and keeps what the page gets: its states five times a second, the graph's points, the frames a session saves.

| | what | read before? |
|---|---|---|
| **noise after a phrase** | ESC-50 folds 1-4, the last 8 clips of each kind, each .15 s after a phrase, so that the filter is still open; laughter and crying babies: 24 clips; 16 made whistles, 16 beeps, 16 two-tone and sweeping alarms | never over 400 Hz. An earlier study of pauses ran the network over many of these clips with the limit at 400, and the networks were not trained on them |
| **noise, nobody speaks** | the same clips, each after 3.2 s of silence | as above |
| **singers** | VocalSet, plain scales and arpeggios on a, i, u, 9 women and 9 men | the fault hunt had the network's strongest score on them, never the filter. The same singers as in practice, other vowels |
| **singers, webcam** | the same as a webcam at a desk hears them (`mic_sets.py`: low cut, one echo, room noise) | no |
| **vowels** | Saarbruecken voice database, open part: everybody whose LARYNX signal goes over 400 Hz for .1 s in a high or gliding vowel and whom the hunt did not hear: 27 women, 14 men, a phrase and up to six vowels each. Chosen without the microphone's sound | vowels read by the doubling study, limit at 400 |
| **hoarse and ill** | the same database, 40 women and 40 men drawn by a hash, larynx signal never over 400 Hz: a phrase and five vowels | the same |

No unused person of the scarce pool (Common Voice, Samromur) is needed: in ordinary speech .1 % of the voice is over 400 Hz. Children and calling: nothing unread on this disk.

**Truth:** singers: SwiftF0 where Praat's autocorrelation or cross-correlation says the same within a semitone (as in the first look). Voice database: the larynx signal's pitch where one of Praat's two of the microphone says the same.

## 4. Limits

A candidate holds the plan if it holds all five. "The number" is the median of the last 1.5 s as the page shows it, live or dim; the meter's marker and its words come from the same value, so one count stands for the three. **Shows something new:** a number where K shows none, or one more than a semitone from K's. The graph is counted with the wide scale (on the normal one nothing over 400 Hz is drawn).

1. **The room** (household, engines, weather and water, hiss, people without a voice; mean over the kinds; after a phrase and with nobody speaking): the number shows something new at most 1 % of the time, and the wide graph has a line over 400 Hz at most 1 % of the time.
2. **Animals; alarms, bells and beeps; laughter of others** (each group, mean over its kinds, both cells): the number shows something new at most 10 % of the time, or a quarter of the time K itself shows a number there if that is more; the line on the wide graph over 400 Hz likewise.
3. **High voices** (singers, singers through a webcam, vowels; each with 20 s or more of the voice's own level over 350 Hz): the number is missing or more than 1 semitone off at most half as often as with K.
4. **Voices that never go there** (hoarse and ill, women and men): the number shows something new that is not the voice's own level within a semitone, at most .5 % of the time.
5. **Saved figures** of recordings with 1 s and more over 400 Hz: the middle error of the highest pitch and of the middle pitch not larger than with K.

Reported, not judged: whistles and crying babies (they have that pitch, and a voice the page cannot know from the user's), breaks, the line's holes, time in a goal's band, the hoarse man of the first look.

**Choice.**
- H holds all, R does not: H stays. R holds all, H does not: R.
- Both hold all: R only if there is something to give back and it does: in *singers*, *singers, webcam* or *vowels*, for women or for men with 5 s or more over 400 Hz, H leaves no line for 3 % or more of that time and R at most half of that; and R shows something new in at most .5 points more of the time than H in the mean of all judged kinds (each cell). Otherwise H.
- Neither: the page goes back to K for both settings, and the note says what that costs.
