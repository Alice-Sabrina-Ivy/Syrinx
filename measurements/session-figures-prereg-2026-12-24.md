# A saved session's figures leave out what the page hid (plan, 2026-12-24)

Written before the rule was coded and before any session of the test was made or scored. Women and men are always read apart. The result goes into `session-figures-2026-12-24.md`.

## 1. What is wrong

While the voice filter ("Only show pitch while I'm speaking") hears no voice, or the pitch is the room's own steady tone (`src/audio/roomMemory.js`), the page shows nothing: no line, no number, and a gap in History. The recorded frame keeps `voiced` and `f0`, and `computeSummaryStats` counts it: average pitch, range, time on target and voiced time of a session can come from a fan. An earlier check with a tone in the pauses found the middle pitch off by a median .59 / .36 semitones (women / men).

## 2. The rule

A frame counts in the figures if it is `voiced`, has an `f0`, and its `voiceGate` is not `"hidden"`. There is nothing to choose in it.

- `"hidden"` = the switch was on, and the voice filter or the memory of the room said no at that moment. With the switch off nothing is hidden, so everything counts.
- Somebody else's voice (`own: false`) is recorded as not voiced already: it counts nowhere, as before.
- A frame without a decision (the detector was loading, off, or not there; every session before 2026-10-21) counts as before.
- What the line shows counts, creak too. A moment that only the earlier detector's paint gate left out of the line (the first frames of a word, a jump of an octave) counts as before: the voice was heard there.
- It holds for every figure: pitch (average, middle, range, spread), time on target and the 1.5 s level it is judged on, voiced time, formants, tilt, HNR, and which detector the figures are from. History colours its line by the same level.
- The frames are saved unchanged. Saved sessions keep their figures. New rows say `figuresFrom: "shown"`. The repair of a session that was cut off uses the same function.

## 3. Sessions

24 readers of LibriSpeech dev-clean, 12 women and 12 men (the lowest reader numbers of each; all used in earlier studies, which does not matter here: nothing is tuned). A session is 60 s at 48 kHz: 6 s of room, 15 s of reading, 8 s of room, 15 s, 8 s of room, 8 s. Each reader's reading is set to -25 dBFS, the room is low-passed noise 45 dB below it. Per reader five sessions:

- **alone**
- **tone 10**, **tone 20**: a steady tone (four partials) of 100-300 Hz, by lot per reader, through the whole session, 10 and 20 dB under the reading
- **voice 12**, **voice 20**: another reader of the other sex talks from second 2 to the end, 12 and 20 dB under the reading

Played through the real pitch worker with both networks and the voice detector, the real DSP worker and the real hook (`scripts/live-timing/same-session.mjs --frames`), recorded as the Dashboard records them; the figures of the same frames with the rule and without it. Goal: more feminine for the women, more masculine for the men.

## 4. Limits, for women and for men each

The truth of a reader is their session alone, with the figures as they were until now.

1. **Alone:** the mean over the readers of |change| is under .1 semitone in average pitch and under 1 point in time on target.
2. **Over a tone** (both levels together): the mean distance from the truth, in average pitch (semitones) and in time on target (points), is smaller with the rule than without.
3. **Beside another voice** (both levels together): the same two distances are not larger than without, by no more than .02 semitones and .2 points. (Smaller is hoped for, not asked: the other voice is mostly left out already.)

If one is missed, the figures stay as they are.

Reported: range, voiced time, share of the counted frames that the rule takes away, the largest change of a reader alone.
