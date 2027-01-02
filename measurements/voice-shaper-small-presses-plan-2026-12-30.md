# Voice Shaper: small presses, only the better sound (plan of the count, 2026-12-30)

Written and committed before any time of the new page is counted. (Seen before: one run of the engine alone in Node, 4 s of speech, a busy computer: 2.2 to 2.9 s an order, four fifths of it the network.)

**Decided by the user, not by this count:** a press on "More masculine" / "More feminine" goes one of ten places, as the buttons of the small sliders do; and only the better sound, the network's, is ever played or saved, at every size of a change. The quick, rougher sound that used to come first is gone. So it is silent for longer after a press, and the next places are made ahead while somebody listens.

**What the count decides:** whether making ahead does what it is for, or has to be changed before the user tries it. No number of the page is chosen from it.

## How it is counted

`scripts/voice-preview/wait.mjs`: the built app with the network, headless Chrome, 402 x 750, a finger, a made-up microphone with the three committed public voices, all the app's networks running, on a desktop. From the press (the click) to the moment the changed sound starts, so the .35 s in which another tap may follow are in it. Every way begins with a new sentence, because a sound is kept once it was made; it begins when the first places of both sides are there, or after 8 s.

1. **Press by press:** ten presses on one button, each 1.5 s after the sound of the one before has begun. Both sides; the big slider, Pitch, Resonance.
2. **Four in a row,** .15 s apart, from the last of them. The same six buttons, twice each.
3. **At once:** the first press .3 s after the result has appeared, both sides of the big slider.
4. **Listened to the end:** ten presses, each .5 s after the sound before has ended. The big slider, both sides.

Beside it the build of the day before (commit 619a9b52), on the small sliders' buttons: there the quick sound comes first; counted are both, and the moment the better one takes over. Its big buttons went to the end with one press and are counted for that one.

If the browser's worker can really be slowed (a phone is some 3 to 6 times slower), 1 and 2 once more like that. If that cannot be shown within a quarter of an hour, it is said that it was not measured.

## Limits

| | |
|---|---|
| Every sound that is played is one that the worker sent as the one sound of its order, and none is made twice for the same setting while it is kept | all |
| Listened to the end, from the second press on: the sound starts within .5 s of the press | 95 % |
| Press by press at 1.5 s: middle / nine of ten | 1.0 s / 2.5 s |
| Four in a row, from the last press: middle / worst | 2.5 s / 4 s |
| At once: worst | 5 s |
| Sounds made that nobody asked for, press by press: at most two more than were heard, for each way | all |

A limit that is missed is reported as missed.

## Addition, 10:51 PM, before the repaired rule is counted

Two reviews of the finished build found that one press on a big button could still jump once a small slider had been set by hand. Counted on the rules as they were (random hands on all six buttons, 20,000 rounds of 14 moves, voices from 75 to 320 Hz): 28,872 of 314,607 presses on a big button go further than an ordinary one, the worst 209 Hz or 15 steps; 12,257 go against their own name; 557 move the thumb and not the sound.

**The rule that is put in their place** (no number is chosen for it): a press takes pitch and resonance each the step that the big slider's line makes there, from wherever the two stand. What was set by hand keeps its distance from that line on every place, also in the middle and on the other side; until now it shrank, was forgotten, or was waited for. Only a finger or the mouse that lets go of the big thumb on "You" still means the voice as it was said.

| Counted with 40,000 rounds of the same hands, buttons only | Limit |
|---|---|
| a press moves the pitch by more than 1.6 semitones (a tenth of the longest way there is, and the rounding to whole Hz) or the resonance by more than one step | none |
| a press goes against its name, in pitch or resonance | none |
| one on and one back is not the same sound | none |
| the thumb moves and the sound does not | none |
| the thumb goes over a place that would have sounded different | none |

**The times once more, on the build that the user gets:** press by press, the big slider and Pitch, two voices, with the limits above. **And on a browser that is really slowed:** one of the reviews showed how, the page's process on one logical processor that it shares with three busy threads. Press by press and four in a row, the build of the day before beside it. There is no limit for that: it is told.
