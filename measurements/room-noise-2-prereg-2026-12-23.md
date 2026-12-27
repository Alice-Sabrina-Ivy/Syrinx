# Room noise drawn as a voice, second round: a rule better than the page as it is (plan, 2026-12-23)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

Written before this rule, in any setting, has run on the bench, on a frozen cell or on a cell of the test. Women and men are always read apart.
First round: `room-noise-prereg-2026-12-23.md` (plan), `room-noise-2026-12-23.md` (result: no setting passed). The result of this one goes into `room-noise-2-2026-12-23.md`.

## 1. What is wrong, and what changed since the first round

**The reference is now the page as it is: G0-3** (the voice detector's decision with its 2 s, opening after three hops over .55 among eight). The first round read its limits against G0, the filter of that morning, and half of them against
absolute numbers ("lost at most .5 %"). It asked whether a rule is right everywhere. The page is not right everywhere either; people use the page, not G0. So the question here is: **is it better than the page, for everybody?**

Neither the page nor the first round's rule A is good enough in a room with a steady tone (a computer, a fan) under a quiet voice. Seen again in made sound (section 6):

- a) A draws the tone in the quarter second before nearly every phrase: its score looks .25 s in both directions. The graph shows a dash at the tone, then a deep voice.
- b) One or two knocks for which the detector says .4-.6 for 25-50 ms let A draw seconds of the tone in an empty room.
- c) The page draws the tone for up to 2 s after a phrase. It loses more creak, soft voice and long even notes than A.
- d) A keeps loud uneven machines (saw, aeroplane) longer than the page, because it holds a stretch until the line breaks.

## 2. The rule

`src/audio/voicePieces.js`, one module for the page and the scorer. p = the detector's score, one per 25 ms message, before its 2 s; it describes the sound of .05 s before the message's end. *Over the room*: the mean level of the 75 ms
around the message's pitches against the quietest .2 s of the last 30 s. A line that begins in the first .5 s has no room before it: -50 dB at most, until 1 s of it has been hidden.

1. **A voice is heard** where three of eight scores in a row count; then all of them that count are voice, also the first. A score counts from `score` on in sound 4 dB over the room, from .9 on in sound that is not.
2. **Near a voice.** A pitch is drawn when a voice was heard within .25 s *before* it; or within .25 s *after* it, if its own sound stands 4 dB over the room.
3. **A stretch** (the line without a pause over .05 s) in which a voice was heard for .1 s while it stood over the room is drawn as a whole, however silent the detector becomes, until the line breaks or the sound has been at the room's level for .2 s; and, in Q and W, until the detector has
   heard nothing for 2 s **and** the line is not even: it covers more than a semitone (10-90 %) within .5 s, for .5 s. A held note is even when its score goes out.
4. **Soon after a voice.** A stretch that begins within 1 s of a voice that was *heard* (not of a stretch drawn by 3, as A had it) and stands 15 dB over the room is drawn.
5. **The room's own tones.** Pitches hidden at the room's level (less than 4 dB over it) are remembered for 60 s. Where 1 s of them lies within .6 semitones, a pitch less than 6 dB over the room needs a score of .9 within .05 s. A value clearly louder than the room is never hidden by the memory, and only hidden sound teaches it.
   It replaces A's point 4 (the hum filter's lines), which is gone.
6. **Undecided**: as in the first round, .25 s at most.
7. **Without a decision of the detector** (loading, behind, broken) everything is drawn but the room's own tones, which are then learned from everything at the room's level. Now nothing is hidden then.

**Candidates**, in the order in which they are preferred:

| | `score` | point 3 ends in an uneven line |
|---|---|---|
| **P** | .4 | no (two constants fewer) |
| **Q** | .4 | yes |
| **W** | .55 (the detector's own threshold) | yes |

**Choice: the first of P, Q, W that holds every limit of section 4.** None: nothing is chosen, and the note names the best compromise and its price. Beside them: raw (no filter), G0, G0-3, and A for information.

## 3. Cells

**Old:** the bench (1,548 streams), the frozen even-doubling cells (`old`, `new`, `mic`, `fall`), the first round's `pause` cells (talk over a fan and a motor, words). A, B, C, G0 and G0-3 have been read on them and I know those results; this rule has not.

**Fresh**, `scripts/pitch/net/tone_sets.py` (committed before this plan; the sound is being made while I write, only number and length will be read): 58 people whom no other cell has, 29 women and 29 men: the 51 of the pack's held-out Common Voice and Samromur readers that the bench does not use
(many languages, their own microphones), and seven LibriSpeech readers kept out of training.
- over a tone, seven kinds of voice (talk, deep, creaky, soft, light, single words, long notes): 5 s of the room first, pauses of .3-5 s; the tone 90-300 Hz, one to three partials, 1-4 % slow wobble, 10-30 dB under the voice, one in three near the voice's own pitch; knocks, clicks, keys, a chair, thumps; every third through a made webcam;
- talk over a made fan or motor, and over a recorded noise (MUSAN), 12-34 dB under the voice, 6 s of it first;
- nobody: the tone and knocks (60 streams of 45 s), MUSAN's noises of 10 s and more that my practice did not use, and music.

MUSAN was in the network's training: it draws less of these noises than of others, for every rule alike. The "creaky" streams are simulated creak (every second pulse late and weaker, or left out). The new seeds differ from those of the practice.

**Last:** `household` (ESC-50, first round), for what has been chosen or for the compromise: reported against G0-3 and A, nothing hangs on it. (The bench's own engines, animals, household and alarms are ESC-50 too and are judged.)

## 4. Limits

How a value, a pause, a start are read: `noise_test.py`. All limits: `noise2_test.py`. "The page" = G0-3. "No more" allows .05 points for rounding and chance. A cell of fewer than five persons is reported.

1. **Noise alone**, share of the values drawn, each kind of the bench's `silence` cells, music alone, and the fresh "nobody" cells: at most 1 point over the page; and the mean of all kinds no more than the page's.
   *Why 1 point:* where the detector does take a sound for a voice, the rule draws the .1-.2 s from its beginning on that the page swallows while it waits for three hops. That is the price of not losing beginnings; in sounds of 5 s it can come to a point. It is .6 s of line in a minute.
2. **Pauses** of .15 s and more: over a steady tone or machine (seven kinds of voice over a tone, talk over a made and a recorded machine, over a fan, over a motor) at most half the page's share (where the page has less than 1 %: no more). In every other cell with a voice: no more.
   The bench's "voice in noise" is among the others: the first round showed that most of what stands there is the voices' own soft ends.
3. **The quarter second before a voice**, more than .3 s after the last one: no more than the page, in the cells of 2 with a noise, and in voice in noise. (In a quiet room what stands there is the beginning of the voice itself; reported.)
4. **True line lost**: no more than the page in any cell. In creak (real, sung, simulated, alternate cycles, the frozen creak cells clean and through webcam and room, creaky over a tone) and in long even notes (held notes, H1 and H2, H1 through webcam and room, notes over a tone): at most two thirds of the page's
   share where the page loses 1 % or more; and in the long notes the share right within 3 % no smaller than the page's.
5. **First point** after a pause of .3 s and more: at most .05 s later than the page in the median, .1 s at 90 %, in ordinary speech with switches, light, soft, low, words, talk over a fan or motor, voice in noise and every fresh cell.
6. **Guards**: no blocking guard of the bench and none of the 92 + 48 limits of the even-doubling cells fails that the page's line does not fail.

Reported, not judged: values shown late (by up to .25 s, at their own time), the parts of the pauses, `household`.

**The fallback (point 7)** is judged by itself, because the detector is rarely without a decision: the chosen setting's module, blind all the time, against raw. It is built in if it draws at most half of raw's values in the empty room with a tone and in the pauses of the seven kinds over a tone, and loses at most .5 % of the true line in
every cell of the bench with a voice but voice in noise, women and men. Else, without a decision, nothing is hidden, as now.
How often the detector has no decision is measured in the built page (Chrome, page and workers at full speed and slowed 4 and 6 times).

## 5. What it cannot do

Voices the detector never hears (breathy synthetic notes) stay lost: no rule that asks it can keep them. A machine that it takes for a voice (a saw, a creaking door) is drawn, as on the page.

## 6. What was seen before this plan

I know the first round's results on all old cells for raw, G0, G0-3, A, B, C. Faults a) to c) were first seen on the user's own recordings, kept outside this repository; no number of it was used here. The rule was shaped on practice sound only: the 40 readers of the first round's practice, made voices from them, 1-4 % tones and
knocks, made engines, noises and music from MUSAN's training part. 

Practice, 40 readers of the first round, % of the 12.5 ms values (raw / the page / A / P / Q / W):

| | raw | page | A | P | Q | W |
|---|---|---|---|---|---|---|
| over a tone, nobody near: drawn | 39.7 | 2.4 | 2.5 | .5 | .5 | .4 |
| ... the quarter second before a voice | 36.0 | 15.7 | 25.2 | 5.0 | 5.0 | 4.9 |
| ... pauses of .15-.5 s | 18.1 | 17.8 | 8.2 | 1.6 | 1.6 | 1.6 |
| ... pauses of .5-2 s | 33.2 | 32.3 | .9 | .3 | .3 | .3 |
| ... true line lost, women / men | 0 / 0 | 5.4 / 5.3 | 2.0 / .03 | 2.7 / 1.0 | 2.7 / 1.0 | 3.0 / 1.2 |
| ... long notes right within 3 %, women / men | 90.0 / 97.5 | 77.1 / 83.0 | 84.8 / 97.5 | 83.5 / 94.8 | 83.5 / 94.8 | 82.8 / 94.7 |
| held notes, speech over a hum: lost, women / men | 0 / 0 | 3.8 / 9.8 | .9 / .07 | 1.0 / .14 | 1.0 / .14 | 1.0 / .4 |
| simulated long slow creak: lost, women / men | 0 / 0 | 5.8 / 3.8 | 0 / .4 | .7 / .5 | .7 / .5 | 1.9 / .6 |
| made drones / revs / saw, alone | 99 / 88 / 72 | 12 / 27 / 72 | 83 / 51 / 72 | 42 / 34 / 69 | 42 / 29 / 69 | 17 / 26 / 69 |
| MUSAN's training noises / music, alone | 5.8 / 3.1 | 1.2 / .6 | 1.5 / .8 | 1.4 / .4 | 1.4 / .4 | 1.3 / .3 |

What this says about the limits: P and Q can miss limit 1 in the bench's engines (drones); W is there for that, and may miss limit 4 in creak or in soft voice, where a score of .4-.55 is all there is. Speech over a loud hum at the voice's own pitch lost 1.2 % of men's line (the page .55): a value at the hum's pitch
and at its level is the hum for any rule that knows it; it can miss limit 4 over a tone.

Tried on the same practice and dropped, all within a few tenths of a point: two instead of three scores, 3 of 12, `around` .2 and .3, `heard` .2, 2 and 3 dB instead of 4, .4 and 1 s instead of .2 s at the room's level, the memory with an octave, with 2 s, with .4 or 1 semitone, giving way 4-5 dB over the room, or to a score of .7-.8; the hum filter's
lines beside it; a stretch that ends 2 or 4 s after the last score whatever the line does (loses the notes); an evenness of .6 semitones (loses slow creak that steps between two rates, 3.7 instead of .7 %).

The fallback, blind all the time: over a tone nobody near 7.3 % (raw 39.7), .5-2 s 4.0 (33.2), true line lost .15 / .17 %; simulated creak 0; speech in a hum as loud as itself and at its pitch 9.6 % (women).

## 7. Order

This plan, the module, the scorers; the fresh cells and their hash; P, Q, W with G0, G0-3 and A on everything; the choice; the fallback; household; the built page (how often no decision; one exam beside the page as it is); the note. The setting stays off in the app until it is decided to switch it on.
