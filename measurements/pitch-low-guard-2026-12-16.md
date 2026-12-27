# Deep voices keep their pitch: the voice guard at low pitch (2026-12-16)

Plan, written first: [pitch-low-guard-prereg-2026-12-16.md](pitch-low-guard-prereg-2026-12-16.md). Tool:
[low-guard-study.py](../scripts/session-oracle/low-guard-study.py).

**Problem.** With the floor at 50 Hz ([pitch-floor-2026-12-16.md](pitch-floor-2026-12-16.md)) a real voice at 70-76 Hz was drawn in short dashes. The detector
found the right pitch; the harmonic voicing guard then dropped it. It wants a partial 10 dB over the median of 0.65-1.35 times its frequency, and an
80 ms window cannot separate partials 72 Hz apart that way.

**Change.** A decoded pitch under 110 Hz that the guard refuses is asked again: at least 4 of partials 1-6 must stand 10 dB over the gaps beside
them (`lowHarmonics` in [boersma-ac.js](../src/dsp/boersma-ac.js)), same 4-frame debounce. The answer counts **only while the voice detector hears a voice**.
From 110 Hz up, and without the detector, nothing changes.

**Deviation from the plan, made after scoring.** As planned (the new test at all times) all 24 candidates failed one bar: with the voice gate ignored, mains
hum was drawn for the ~5 s until the hum filter catches it (17.9 % of a 30 s clip against 0.3 %). Tying the new test to the voice detector removes that.
Of the candidates within 2 points of the best it is the one that lets through the least noise (6 partials, 10 dB, 4 needed).

**Result**, the real pitch worker, voice gate on, reference as in the floor study:

| | present guard | new |
|---|---|---|
| men, 50-65 Hz shown right (n 2,330) | 57.0 % | **95.1 %** |
| men, 65-80 Hz (n 5,399) | 80.0 % | **97.3 %** |
| men, 80-100 Hz (n 9,958) | 95.4 % | 98.7 % |
| men, 100-400 Hz (n 24,681) | 98.0 % | 98.3 % |
| women, 100-400 Hz (n 17,151) | 98.4 % | 98.4 % |
| breaks inside a voiced stretch, men lowered to 72 Hz, per 10 s of voice | 15.7 | **2.8** |
| real sounds (ESC-50, 30 non-human classes): time with a pitch under 110 Hz, mean / worst class | 1.1 / 15.3 % | 1.4 / 17.7 % |
| the same, gate ignored | 4.0 / 23.8 % | 4.2 / 26.3 % |
| synthetic noise and hum, gate on / ignored, worst | 0.0 / 0.3 % | 0.0 / 0.3 % |

14 of the 34 men were lowered to 72 Hz with Praat (a steady, healthy low voice, not creak); 20 are EARS speakers asked for a low voice. On the user's own
recordings, kept outside this repository, the result was the same. The Dashboard's pitch meter now starts at 50 Hz too.

**Not covered:** creaky voice, hum together with speech, phones. The lab tab reads the app's own posted pitch
since 2026-12-21 ([pitch-floor-consumers-2026-12-21.md](pitch-floor-consumers-2026-12-21.md)); its copy of the pitch chain, used by the Node harnesses, has no voice detector and so no such guard.

**Added 2026-12-24:** the choice rests in part on evaluation-only recordings; which, and what choosing again would take: [rules-chosen-on-evaluation-data-2026-12-24.md](rules-chosen-on-evaluation-data-2026-12-24.md).
