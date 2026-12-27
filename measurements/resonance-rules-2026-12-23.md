# Three rules of the resonance readout: result (2026-12-23)

Plan, its amendment and all limits: [resonance-rules-prereg-2026-12-23.md](resonance-rules-prereg-2026-12-23.md) (each committed before the scores it is about). Weights P1 and pitch candidate 5. Sounds: `scripts/resonance-line/rules_sets.py`; limits and choice: `deciding.mjs`. Women / men everywhere.

| rule | outcome |
|---|---|
| A. an ordinary voice after a louder one is not read | passed, was in the page for a day, and is **switched off again** (2026-12-24, below): the page has both loudness rules, as before |
| B. a start pressed in the first seconds | **nothing passed**, the start stays as it was; one candidate missed one limit in one cell |
| C. "brighter / darker" about a voice that did not change | **nothing passed**, the words stay as they were |

**Who decided:** people of Common Voice and Samromur whom no network had heard and no rule was scored on; 48 + 48 for the choices, 32 + 32 for the amended B. Clips of 3 to 5 s joined to 62 s, perhaps from different days: wrong words are upper estimates.

## A. Whose voice

**Off again since 2026-12-24.** Two people who tried to break the joined page found it worse than the page before when somebody softer talks early on, before the user has given about 10 s of voice, or for 20 s at a stretch. The plan's scenes had the user speak for 22 s first and could not show it: until the pitch line's rule has heard 10 s it refuses nobody, and what it lets in then lowers its bar for everything after.
Replayed on 24 people (EARS, evaluation only; 12 women, 12 men; 8 s of the user, then somebody else in each pause), share of the other voice's time with a value, women / men:

| the other voice, in this order | 14 dB softer, 5 s | 10 dB, 10 s | 18 dB, 20 s | 24 dB, 10 s | 14 dB, 12 s |
|---|---|---|---|---|---|
| both rules (the page now) | 72 / 76 % | 87 / 91 | 5 / 5 | 1 / 0 | 69 / 71 |
| the pitch line's alone | 99 / 99 | 99 / 98 | 97 / 97 | 87 / 90 | 98 / 98 |
| ... with the second rule until the pitch line's knows the user | 72 / 76 | 99 / 98 | 97 / 97 | 87 / 90 | 98 / 98 |
| ... and nothing learned from a much softer voice until then | 99 / 99 | 86 / 97 | 75 / 79 | 92 / 90 | 98 / 98 |

After 25 s of the user first the difference is small (18 dB: 1 / 1 -> 6 / 6 %, 24 dB: 2 / 0 -> 9 / 10 %). In the user's first second back the value is over 6 % off for 37 / 47 -> 71 / 80 % of the time. The last two rows were the ideas for a repair, looked at on these scenes only: neither is one, so no plan was written for them. Loudness cannot tell the two cases apart: "loud, then ordinary" of one person is "the user, then a softer somebody".
**What comes back with it** is the fault in the table below: a value in 87.3 / 82.5 % of the heard time of an acted session instead of 96.6 / 95.5 %, and holes of 10 to 25 s in an ordinary voice after a loud part. Which of the two is worse to live with is a question for the user, not for a limit.

The day's result, as it was written:

`src/resonance-net/ownVoice.js` refused what was 12 dB under the 70th percentile of the last 8 s. Nine-part sessions as loud and soft as those of real actors (30 + 30 people, 267 + 267 parts), a loud stretch of 8 s (30 + 30), another person softer (16 + 16):

| | both rules | the pitch line's alone | limit |
|---|---|---|---|
| own moments refused, acted sessions | 35.1 / 35.7 % | **0.6 / 0.9 %** | half, and 2 % |
| ... after 8 s that were 14 dB louder | 36.7 / 33.5 % | 0.1 / 0.0 % | half |
| a value while the voice is heard, acted; after the loud stretch | 87.3 / 82.5; 89.2 / 90.9 % | 96.6 / 95.5; 95.6 / 94.6 % | |
| parts of a session with one less than 30 % of the time | 6.7 / 12.0 % | 0.0 / 0.7 % | half |
| of what is shown, over 5 % off the person's middle | 3.8 / 2.2 % | 3.7 / 2.1 % | + 3 points |
| another voice shown, 10 dB softer | 89.3 / 88.6 % | 92.6 / 91.3 % | |
| ... 14 dB | 25.8 / 18.3 % | 35.2 / 31.2 % | |
| ... 18 dB | 0.8 / 0.4 % | 20.9 / 15.4 % | mean of the three + 20 points: + 10.9 / 10.2 |
| the user in the 6 s after it: a value; off by (mean of three) | 91.3 / 92.2 %; 3.10 / 2.58 % | 95.5 / 96.2 %; 3.47 / 2.95 % | - 2 points; + 1.5 |
| in turns of 6 s, 14 and 18 dB softer: the other shown | 78.8 / 78.3, 6.0 / 10.2 % | **92.1 / 91.9, 87.0 / 87.6 %** | told, no limit |
| ... the user's own turns: a value; off by | 90.9 / 90.2 %; 2.61 / 2.05 % | 96.8 / 94.4 %; 3.38 / 2.66 % | - 2 points; + 1.5 |

- "Refused" counts single 20 ms moments, soft ends of words too, which cost no value; the rows under it are what one sees. The pictures show holes of 10 to 25 s in an ordinary voice after a laugh or a loud part, now closed.
- **The price:** somebody much softer who takes turns with the user every few seconds is shown nearly all the time, where the second rule held most of it back at 18 dB. The pitch line does the same there, on purpose (a refusal may not last over 12 s of voice). Headphones for videos remain the advice of the "i" text.
- With it both lines go by one answer: what is grey on the pitch line has no resonance, what counts there is read here. While the autocorrelation detector draws the pitch line, that answer does not exist and nobody is refused by either line.
- **The limits for the other voice were loosened in practice, before the plan was committed:** the first draft allowed 10 points more at each loudness, .5 % after a video and 1 % in turns; the try-out with 2 + 2 people missed that, and the plan got the wider ones above. By the first draft the rule would have failed here too (at 18 dB + 20.1 / 15.0 points). What speaks for the change is the weight given to the user's own voice, not a price of nothing.
- Only the loudness of the acted parts is real, not the acted voice; clean voices over one kind of room noise.

## B. The start

Eight candidates let an early start go on listening until it had 8 or 10 s of the voice. The first round chose 8 s. **That round was void:** its scenes had no change of voice while the start was still listening; the pictures showed it. In the amended one (5 to 8 s of voice, 4 %, 500 ms), on the second lot:

| | page | 5 s | 6 s | 7 s | 8 s | limit |
|---|---|---|---|---|---|---|
| wrong words from 30 s on, pressed at 3 to 6 s | 11.5 / 6.9 % | 10.4 / 5.1 | **9.0 / 4.6** | 8.4 / 4.7 | 8.0 / 4.6 | a fifth fewer |
| change of 6 %, 1 to 3 s after the press: right words | 60.5 / 67.9 % | 60.4 / 68.6 | 60.2 / 68.2 | 59.2 / 67.5 | 56.7 / 66.0 | - 2 points |
| ... of 12 % | 92.0 / 96.4 % | 92.1 / 97.1 | 92.0 / 97.0 | 92.0 / 97.1 | 92.0 / 97.1 | - 2 points |
| change of 6 %, 2 to 6 s after it: right words | 59.1 / 67.3 % | 59.4 / 67.6 | 58.8 / 66.7 | 59.4 / 67.2 | 59.4 / 67.4 | - 2 points |
| ... first right word, median | 4.25 / 4.16 s | 4.25 / **5.16** | 4.20 / **5.16** | 4.20 / **4.86** | 4.18 / **4.88** | + 0.5 s |

Every candidate misses the last row, for men; 6 and 7 s keep all other limits. So nothing is changed. The miss is one median of 96 values while the share of right words stays where it was, and on the first lot the same row was + 0.03 s for 6 s; there 6 s had 24 / 35 % fewer wrong words. It looks like a useful rule that was not proved. There is no third lot of women in this pool to ask again.

## C. The words

Eighteen candidates: at least 1.6 to 1.9 times the network's stated error (never under 4 or 4.5 %), 5 % instead of 4.5, 1.5 s instead of 1. None keeps the limits; each one takes right words after a small change along with the wrong ones:

| | page | 5 % | 1.5 s | 1.7 x error, 4.5 %, 1 s | 1.9 x error, 4.5 %, 1 s | limit |
|---|---|---|---|---|---|---|
| wrong words in one voice | 6.8 / 5.7 % | 5.6 / 4.2 | 5.3 / 4.2 | 5.0 / 4.3 | 4.4 / 3.7 | women a quarter fewer |
| right words after 6 % | 55.1 / 67.8 % | 50.3 / 65.8 | 49.4 / 63.8 | 46.7 / 64.1 | 42.0 / 60.0 | - 2 points |
| after 12 % | 96.5 / 98.1 % | 96.3 / 96.8 | 95.1 / 97.0 | 95.7 / 96.0 | 94.6 / 94.7 | - 2 points |

The stated error does tell wrong words from right ones, but a real change of 6 % reads as 4 to 5 % (P1 makes small changes smaller), so it lies in the same place as the wrong ones. No rule about the words can take them apart; steadier or less shrinking weights can.

## In the page

The built page in headless Chrome with a WAV file as its microphone, two of the acted sessions (85 s each), against the replay of the same file, from 5 to 80 s:

| | a value of now: page | replay | replay with both rules (before) | longest hole before | page and replay apart, middle; 95 in 100 under |
|---|---|---|---|---|---|
| a woman (f03) | 99.7 % | 99.7 % | 65.6 % | 24.5 s | 0.12; 0.48 % |
| a man (m02) | 100.0 % | 100.0 % | 69.2 % | 20.8 s | 0.07; 0.22 % |

Both were picked because they had long holes; they are not typical (all 60: 87.3 / 82.5 -> 96.6 / 95.5 %).

## Not measured

Real rooms, phone microphones, and a user whose own light voice is much softer than the deep one, as one session (the pitch line's rule was judged on that: [own-voice-2026-12-22.md](own-voice-2026-12-22.md)).
