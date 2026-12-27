# Room noise drawn as a voice, fourth round: a milder memory of the room (plan, 2026-12-24)

Written before either setting has run on a sound of the test, and before a sound of it was made. Women and men are always read apart. The rounds before: `room-noise-2026-12-23.md`, `-2-`, `-3-`.
The result goes into `room-noise-4-2026-12-24.md`.

## 1. What is wrong

The page's filter for the network's line (the voice detector's decision with its 2 s, open after three hops over .55 among eight) goes on for 2 s after a voice. In a room with the steady tone of a computer or a fan the line goes on along that tone.
Round 3's memory of the room (M) took the tone away, but in talk that is hardly louder than a fan it lost 1.3 / 2.7 points of the true line more than the page. A milder one, looked at afterwards, did not. This round decides about a milder one. No rule that keeps a line longer is in it.

## 2. The two settings

`src/audio/roomMemory.js`, its header says the rule in words. Against M of round 3:

| | M | **A** | **B** |
|---|---|---|---|
| hidden on a tone of the room: less than .. dB over the room | 6 | 5 | 4 |
| unless the detector's score is at least | .7 | .4 | .3 |
| or a louder value of the same line was within | .1 s | .2 s | .2 s |
| the room's level: the quietest .2 s of the last | 30 s | 10 s | 10 s |
| an unbroken line in which the detector has heard a voice, no more than 6 dB softer than there: never hidden, never learned | - | yes | yes |

The last line is new: a note that is held or hummed on along with the fan, or that began with the very first sound, was taken for the room now and then. The 10 s make the memory follow sooner when a fan is switched on or the microphone changes.
**The page** it is measured against is the page as it will be: the filter above, the pitch up to 700 Hz, over 400 Hz only while the detector hears a voice in that very message (branch `dn-high-option`).

**Choice, literally: A if it holds all ten limits; else B if it holds all ten; else nothing changes.**

## 3. Sounds (made after this plan is committed; `scripts/pitch/net/tone_sets.py --seed=20261226`)

**People:** 16 women and 16 men out of Common Voice and Samromur whom no network was trained on and no study here has read; the 160 people of the resonance rules' round are counted out too, so only 59 women were left before this round. Every room, tone and webcam is drawn anew. The recorded noises behind the talk are MUSAN's, from second 22 on, as in round 3 (they were in the networks' training).

- **over a tone:** talk, deep, creaky, soft, light, single words, long notes, each person twice: a clean microphone in one room, a made webcam in another. The tone 90-300 Hz, 10-30 dB under the voice, one in three near the voice's pitch; knocks and keys. Talk over a made and over a recorded machine, 12-34 dB over it;
- **in a still room:** the same seven and held fry;
- **in loud noise:** talk 0-10 dB over a tone, a made fan, a recorded noise; notes held and notes hummed on the very pitch of a tone, 0-6 dB over it;
- **on the tone's pitch:** notes held and hummed (low-passed) within .3 semitones of the tone, 6-25 dB over it, half of them glide onto it from 3-7 semitones away, one of four 12-20 s long;
- **a room that changes** in a pause of talk near the tone's pitch: the tone is switched off, switched on, runs at another speed; the microphone changes (webcam or not, 6-15 dB); nothing comes for a minute (the clock runs on). Only what follows is judged. And a voice from the very first moment on;
- **voices over 400 Hz** (talk moved up, notes) **and under 60 Hz** (held fry), over a tone and in a still room;
- **a detector that says nothing** for the first 0-2 s and for 2-6 s every 10-30 s, by lot: the same recordings once more with these holes;
- **nobody:** 60 rooms with a tone and knocks (reported).

"Creaky", "fry", "hummed" and the webcam are made from real voices, not recorded so.

## 4. Limits (`scripts/pitch-net/noise4-test.mjs`; reference: the page on the same sounds)

A share is of all values of 12.5 ms. *Lost* = of the network's values within 10 % of the truth, those that are not shown. *Pause* = from .15 s after the voice until the next one, the moments before the next phrase included.

1. **Tone in the pauses, by kind of voice:** talk, deep, creaky, soft, light over a tone, both rooms together: at most half of the page's, where the page draws at least 5 %.
2. **The same, by microphone:** the mean of the five kinds, clean and webcam: at most half, where the page draws at least 5 %.
3. **Still room:** lost at most .1 points over the page in each of the eight kinds.
4. **Loud noise:** lost, mean of the five kinds at most 1 point over the page, one kind at most 1.5.
5. **Over a tone or machine:** lost, mean of the nine kinds at most .1 over the page, one kind .3.
6. **On the tone's own pitch** (6-25 dB over it): no note that the page draws within 1.5 s comes more than .3 s later than on the page; lost at most .3 over.
7. **After the room has changed, and at a start:** lost, mean of the six at most .1 over the page, one .3.
8. **Over 400 and under 60 Hz:** lost at most .1 over the page in a still room, .3 over a tone.
9. **With a detector that falls silent:** lost, mean of all kinds with a voice outside loud noise, at most .1 over the page; the same in the 2 s after each hole.
10. **It only takes away:** not one value is shown that the page hides.

Reported, not judged: pauses of words, notes, machines and loud noise, and after the changes; the empty rooms; notes on a loud tone that come later.
Whatever is chosen goes into the page only if the page itself then passes its own checks (unit tests, smokes, the exam of `scripts/live-check` no worse than without it).

## 5. Seen before this plan

The settings were found on sounds that decide nothing now: round 2's and 3's cells, the bench and older practice, and 6 hours of the new scenes made from round 3's people. About 40 settings were looked at. On them, page -> A, B:

| % | women | men |
|---|---|---|
| pauses, mean of the five kinds over a tone | 18.9 -> 3.3, 3.9 | 17.4 -> 3.0, 3.6 |
| pauses, words over a tone | 33.7 -> 5.8, 7.4 | 29.2 -> 4.5, 5.9 |
| pauses after the tone is switched on; another microphone | 22.2; 12.3 -> 17.5; 6.2, 17.5; 6.3 | 16.0; 17.9 -> 9.2; 10.9, 9.8; 11.6 |
| lost, talk in a loud fan | 1.02 -> 1.36, 1.26 | 1.10 -> 1.77, 1.49 |
| lost, notes held; hummed on a loud tone | +.24; +.24, +.14; +.16 | +.14; +.17, +.01; +.07 |
| lost, any other kind: largest rise | +.08, +.05 | +.04, +.04 |
| notes on the tone's pitch, later by over .3 s | 0 of 180 | 0 of 184 |

Without the new last line of section 2 notes of 12-20 s on the tone's pitch lost .5 / .6 points more than on the page, and a note that began with the sound 2-3 points. With it nothing.
All limits held on these sounds, for A and for B. The nearest: A in a loud fan, men, +.67 of 1.5.
A room window of 30 s gives no help at all for half a minute after a change; 10 s is still slow there.
