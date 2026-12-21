# Low pitch candidates need partials of their own (2026-12-21)

Branch `pitch-floor`. Plan, written first, with one amendment after the first scoring:
[pitch-low-evidence-prereg-2026-12-21.md](pitch-low-evidence-prereg-2026-12-21.md).

**Problem.** The 50 Hz floor ([pitch-floor-2026-12-16.md](pitch-floor-2026-12-16.md)) was measured on clean speech. Over low-frequency noise it let in
false low pitches: a 220 Hz voice over a 90 Hz rumble was decoded at 73 Hz, a third. `tests/dsp/boersma-ac-test.js` had caught it.

**Change** ([boersma-ac.js](../src/dsp/boersma-ac.js) `lowEvidence`, `octaveCostFromHz`).

- A candidate under 75 Hz is dropped unless its own partials stand out: the median prominence of partials 1, 3, 5 (missing in a false half) and that of partials 1, 2, 4, 5
  (missing in a false third) must both be at least 6 dB over the gaps beside them. One that passes gives up 0.06 of its strength.
- The octave cost is counted from 75 Hz, not from the search floor, so candidates from 75 Hz up are exactly those of the 75 Hz floor.

**How it was chosen.** No candidate passed the plan's bars, in either round. Failed: the share at a wrong lower octave (at most 0.3 points over the 75 Hz floor; even the strictest were 0.3-0.5 over in three of the four groups).
At 160-400 Hz what is left comes from the low-pitch guard of 2026-12-16, which lets some half-pitch frames at 80-110 Hz through (without it 0.04 and 0.05 over instead of 0.39 and 0.34,
half of the streams); for women at 75-160 Hz it is false halves this test does not catch. By the amendment's fallback the branch gets the highest score among candidates within 1 point (0.78, 0.40, 0.02, 0.55 over) and not under the
75 Hz floor in frames shown right (equal to a tenth of a point; to a hundredth, women at 160-400 Hz are 0.08 and men 0.03 under).

**Confirmed once on fresh data: every bar met.** Real pitch worker, real voice detector, gate on. 20 other LibriSpeech readers in newly drawn noises (rumble, room, real machines,
10 and 5 dB under the voice), and 20 LibriSpeech men never used for pitch, lowered to 62-70 Hz with Praat.

| in noise, shown right / at a half, third or quarter | floor 75 Hz (main) | floor 50 Hz, before | now |
|---|---|---|---|
| women, 75-160 Hz (n 3,594) | 73.2 / 3.4 % | 65.6 / 15.9 % | 73.1 / 3.8 % |
| women, 160-400 Hz (n 25,440) | 70.3 / 9.8 % | 68.1 / 12.3 % | 70.3 / 10.0 % |
| men, 75-160 Hz (n 22,146) | 80.2 / 0.2 % | 81.4 / 1.9 % | 82.5 / 0.3 % |
| men, 160-400 Hz (n 5,796) | 76.6 / 8.4 % | 75.6 / 9.6 % | 76.2 / 8.9 % |
| **low voices, 50-75 Hz**, clean (n 5,535) | 0.4 % right | 96.8 % | **93.4 %** |
| low voices in noise at 10 dB (n 11,070) | 0.6 % | 82.5 % | 71.8 % |
| low voices, clean: breaks per 10 s of voice | 3.3 | 0.9 | 1.1 |
| low voices, clean: silent frames shown under 75 Hz | 0.0 % | 5.9 % | 2.0 % |

Clean speech at 75-400 Hz: 98.2-99.2 % right, never under the 75 Hz floor (n 9,496). Real sounds without a voice (30 ESC-50 classes), time with a pitch under 110 Hz, gate on, mean / worst class: 0.8 / 9.7 % at the 75 Hz floor,
1.4 / 17.7 % before, 1.1 / 14.4 % now. CPU: 0.375 ms per frame, 0.373 at the 75 Hz floor (Node).

**Cost:** 3 points of the deep voices' frames in quiet, 11 in noise. Speech over loud rumble is no worse than on main, but not better either.

**The drawn line** (added after the confirmation, on the same recordings; nothing was chosen by it). The table above counts posted pitches. Here the real display code draws them, with its smoothing, 0.4 s hold and jump filter:

| drawn right, main -> now | clean | in noise |
|---|---|---|
| low voices, 50-75 Hz | 1.9 -> 90.7 % (n 5,543) | 2.0 -> 75.0 % (n 11,086) |
| the same voices, 75-110 Hz | 79.2 -> 95.1 % (n 1,787) | 76.2 -> 90.0 % (n 3,574) |
| men, 75-160 Hz | 95.2 -> 95.9 % (n 3,699) | 81.6 -> 83.3 % (n 22,194) |
| men, 160-400 Hz | 93.9 -> 94.3 % (n 964) | 70.9 -> 70.4 % (n 5,784) |
| women, 75-160 Hz | 89.8 -> 89.6 % (n 589) | 72.1 -> 71.3 % (n 3,534) |
| women, 160-400 Hz | 95.6 -> 95.5 % (n 4,256) | 68.2 -> 68.1 % (n 25,536) |

So ordinary voices in noise lose 0.2-0.8 points of the drawn line above their lowest range, probably because a false low pitch that lasts long enough to be drawn makes the jump filter wait before it accepts the voice again (not traced here).

**Idea not tried:** comparing the partials with each other (odd against even, multiples of three against the rest, over 12 partials) instead of with the gaps. In a first look at how well it separates
true from false low pitches it kept more true ones in noise (86 against 50 %, n 70) and more false thirds (12 against 3 %, n 153). It needs its own plan.

**Not covered:** creaky voice, where the "true" pitch is itself in doubt between f and 2f; microphones that remove the lowest partials; phones. On the private session recordings (the session oracle with the voice gate,
and its false-voicing rule) the branch draws more of a low voice, slightly less from 110 Hz up, and somewhat more line where no reference tracker hears a voice. Results on the private session recordings are
kept outside this repository.
