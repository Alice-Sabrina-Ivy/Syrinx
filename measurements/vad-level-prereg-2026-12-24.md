# At what level the voice detector gets its sound (plan, 2026-12-24)

Written before any candidate has run on a sound that decides. Women and men are read apart. The result goes into [vad-level-2026-12-24.md](vad-level-2026-12-24.md).
*(Edited 2026-12-24 for the public repository: the path of `voiceLevel.mjs` was put right. No number, limit or decision was changed.)*

## 1. The question, and what practice says about today's page

The voice detector (FireRedVAD, `src/dsp/firered-vad.js`) decides whether the pitch line is drawn. It hears the same voice worse when the recording is soft. Should the detector alone get its sound at an even level? The pitch network, the resonance and the level display keep theirs.

Practice, on people and singers that are spent (16 to 24 readers and speakers, 9 singers, made rooms and noises). *Level*: of the voice while it sounds, in dB under full scale. Share of the pitch network's true values that the page's filter hides, %, women / men:

| | -26 | -36 | -46 | -56 | -66 |
|---|---|---|---|---|---|
| talk, clean | .8 / .0 | .9 / .3 | 1.0 / .8 | 4.5 / 5.0 | 13 / 25 |
| talk, made webcam | .1 / .1 | .7 / .3 | 3.6 / 1.2 | 25 / 21 | 60 / 25 |
| soft voice, clean | .0 / .0 | .1 / .3 | 1.6 / 1.0 | 29 / 19 | 83 / 44 |
| deep voice, clean | .1 / .1 | .3 / .7 | 1.8 / 2.1 | 3.7 / 6.0 | 13 / 54 |
| real creak (laryngograph), clean | .0 / .1 | .1 / .2 | .4 / .7 | 3.3 / 5.6 | 20 / 28 |
| real creak, webcam | .0 / .2 | .2 / .6 | 5.3 / 4.4 | 26 / 17 | 49 / 38 |
| long notes, clean | 16 / 19 | 26 / 20 | 32 / 53 | 68 / 86 | 83 / 100 |
| held fry (made), clean | 19 / 12 | 19 / 21 | 44 / 52 | 80 / 91 | 97 / 100 |
| sung fry, clean | 1.7 / 2.5 | 4.6 / 4.9 | 22 / 21 | 53 / 53 | 74 / 73 |
| sung notes, clean | .9 / 1.0 | 8.3 / 1.9 | 26 / 6.7 | 31 / 25 | 43 / 62 |

**Ordinary talk at ordinary levels (to -46) loses nothing worth naming,** and its first value comes at most 13 ms late in the median. Talk loses a lot at -56 and softer. Held notes and fry lose a lot from -46 on, and some at every level.
The recordings of sung fry themselves lie near -42 dB. How loud a voice reaches this app from real microphones is not known here (the readers' corpora are levelled).

Without a voice the same holds the other way round. Noise at -26 dB draws a line in 0 to 37 % of its values (engines most), at -56 in 0 to 5 %. Somebody talking across the room, behind a door or on a television, alone, is drawn like the user down to -46 (67-72 %), at -56 in 39, 3.5 and 4.4 %.
So **softness protects**: a rule that brings every sound to one level (tried in practice, by the loudest sound of the last seconds) finds nearly every voice, and lets in 96 % of the people next door at every level. It is not a candidate.

## 2. The candidates (`scripts/pitch-net/voiceLevel.mjs`, committed with this plan, not used by the page)

A gain on the sound is a constant added to the detector's logarithmic bands, so a gain costs nothing.

- **own: a slow gain by the user's own voice.** Learned is the loud end of the sound in which the detector is sure of a voice (score .8 or more, .2 s of it in all); a gain brings it to -30 dB (28 dB at most, for a voice at -58), growing by .5 dB per 25 ms and only while the detector is sure. What is 8 dB softer than that voice gets less, 14 dB softer nothing: the room and the people in it. A voice whose loud end is under -58 dB gets less, under -64 none.
  Never a gain under 0, none before the first voice; a shout takes it away within a second, a knock does nothing. Costs no measurable time.
- **held: a second look at a held pitch.** While the pitch network has held a pitch for .5 s (within a semitone, or all of it under 90 Hz: fry wanders), all of it 12 dB over the quiet of the room, and the detector says no, the last 1.5 s are asked again at an even level (its .5 s to -26 dB, at most 30 dB). A yes (.55, for the line three in .2 s as now) lasts as long as the pitch goes on, without the 2 s. A pitch that stays within a twentieth of a semitone is no voice.
  Costs a second pass of the model, only then: about 10 ms at its start and .85 ms per 25 ms on this desktop, four to ten times that on a phone (not measured).
- **both**: own, and held where own still says no.

**Choice, literally:** a candidate passes if it holds every limit of section 4. If *both* passes, it is built. Else, if *own* and *held* both pass, the one that hides less in the mean of the four numbers of limit 1. Else the one that passes. Else nothing changes on the page.

## 3. What decides (made after this plan is committed; `scripts/pitch/net/level_sets.py --seed=20261227`)

- **People:** 12 women and 12 men of Common Voice and Samromur whom no network here was trained on and no study here has heard (claimed before a recording was opened). Each: seven kinds of voice and held fry in a still room; one take of talk, two long notes, two stretches of fry 8-18 dB softer, talk; both clean and through the made webcam. The seven kinds over a tone, talk over made and recorded machines. Somebody else across the room, behind a door, on a television: alone, and in the user's pauses (14-26 dB under the user).
- **Singers:** VocalSet female5-9, male3, 7-11, the vowels e and o, sung fry and plain notes, clean and webcam. Earlier studies have read them at their own level, for other rules; none at another level, and no candidate here has heard them.
- **Nobody there:** new draws of still rooms, a tone and knocks, fans, engines, knocks and keys, machines that go on and off; the pauses of 96 readers' real microphones (brought up to the same level, so what they contain is louder than it was); MUSAN's noises (from second 22 on) and music that practice has not heard; ESC-50 folds 3 and 4 without its human sounds (household, animals, machines).
- Every sound at -26, -36, -46, -56 and -66 dB, through the page's own modules (`scripts/pitch-net/vad-level.mjs`). The pitch network (candidate 5) reads each recording once: its values hardly depend on the level (practice: .2 to .8 % of them differ 20 to 40 dB lower).
- Made creak and fry are simulated. Real creak cannot be tested again: its speakers are spent.

## 4. Limits (`scripts/pitch/net/vadlevel_test.py`)

*Hidden*: of the network's true values. *Drawn*: of the network's values where nobody (or somebody else) speaks. Kinds are averaged with equal weight, clean and webcam pooled.

1. **It helps.** At -46 and -56 together, women and men each: fry (held, held softer after talk, sung) and held notes (alone, after talk, sung) are hidden at most three quarters as often as on the page. (4 numbers)
2. **No voice is worse off, at any level.** Mean of the talk kinds: at most .3 points more hidden than on the page; mean of held notes and fry: at most 1 point more. (women, men; five levels)
3. **Sounds without a person draw no more,** at any level: each kind at most 3 points more than on the page, the mean of the kinds at most 1.
4. **Other people are not let in more,** at any level: each of the three, alone and in the user's pauses, at most 3 points more.
5. **No more tone after a phrase,** at any level: over a tone or a machine, from .15 s after a voice on, mean of the kinds at most 1 point more. (women, men)

Reported, no limit: every kind by itself, how long the filter is open, the delay of the first value.

## 5. Seen before this plan

Everything in section 1; about forty variants of the two rules, simulated from the detector's scores at six levels on the practice cells; then the three above, run exactly on them. There every limit held but the four of limit 1 for *own*:

| limit 1, hidden, women / men | page | own | held | both |
|---|---|---|---|---|
| fry | 71 / 71 | 63 / 60 | 50 / 44 | 45 / 39 |
| held notes | 58 / 58 | 44 / 46 | 25 / 29 | 21 / 26 |

The largest costs seen: across the room, alone, at -56: 37 -> 40 (*own*, *both*); engines at -46: 28 -> 29, at -56: 5 -> 6; household sounds at -56: 0 -> 1 to 2, machines that go on: 5 -> 7 (*held*, simulated). *own* hardly helps a note that nobody spoke before, *held* does nothing for talk.
The limits were written from what a user would notice and before the last settings; none was moved to fit a candidate.
