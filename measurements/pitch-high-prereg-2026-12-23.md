# The pitch line over 400 Hz (plan, 2026-12-23)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

Written before the network without its limit has been read on any recording of section 3. Women and men are always read apart. The result goes into `pitch-high-2026-12-23.md`.

## 1. What is wrong

The line breaks off whenever a voice goes over 400 Hz: calling, laughing, a high exercise, singing. The network hears those pitches. `CEILING 400` in `scripts/net-kernel/path.h` (and `decode.py`) posts them as "no pitch", as the autocorrelation detector before it did.

**(Superseded the same evening: no line is drawn along an edge any more, a pitch outside the scale leaves the chart; `last-fixes-2026-12-22.md`.)** **Decided beforehand (to be shown to the user on the test page), not part of this study:** the charts keep their scale, 50-400 Hz. A higher pitch runs along the upper edge, as one under 50 Hz runs along the lower edge, and the number says the true value. Nothing else on the screen changes.
Open is only **up to which pitch** the line goes on, and whether it does harm.

## 2. The rule and the candidates

Only the constant changes. The decoder decides its state before the limit is asked, so the path, and every value under 400 Hz, must stay the same to the last bit (checked, not assumed).

| | the line goes up to |
|---|---|
| **A** | 600 Hz |
| **B** | 700 Hz |

The network's own scale ends at 942 Hz.

**Who gets the pitch over 400 Hz:** line, number, note, steadiness, meter and its words (over a goal's band = "lower", as today), the own-voice rule, History, last minute, session figures, export.
**Who gets "no pitch" there, as before:** all readers that were measured up to 400 Hz: formants, "Likely heard as" and its warning, the earlier resonance reading, the lab, Voice Shaper (they read the autocorrelation detector's posts, which keep their limit), and the learned resonance line's hint
with the two counts of "voice on the line, none for the reading".

**Seen before this plan.** The fault hunt of today: the network's strongest score against other trackers in 146 recordings with voice over 400 Hz (right within 1 semitone in 94-98 % up to 700 Hz, never at half), and how long the line breaks there today (table in section 4). By me today: 108 of the hunt's singer recordings
and 40 songs without the limit: over 400 Hz drawn 98-100 % (women, 129 s), 90-97 % (men, 18 s), right 99.9-100 %, highest note about 650 Hz; and 12 of them moved up by a vocoder: right to 940 Hz. No other recording has been read over 400 Hz, no noise and no ordinary speech at all.

## 3. Sounds

`scripts/pitch/net/high_test.py` makes them, `scripts/pitch-net/high-voice.mjs` runs them through the page's chain: the real pitch worker with the voice detector, a kernel without a limit, the opening rule, the own-voice rule once per candidate.

| | what | seen? |
|---|---|---|
| **high** | the reading passage in a high voice, sentences 1-3 and 5-8, 20 women and 20 men (EARS, the people used before), each after a sentence in the usual voice and with one between | no (the hunt had sentence 4) |
| **loud** | the same with sentences 1-4 and 6-8 read loudly | no (the hunt had 5) |
| **singers** | VocalSet, plain scales and arpeggios on e and o, 9 women and 9 men | no (the hunt had a, i, u) |
| **practice** | the hunt's sessions of 17 styles, the same 40 people; its laughing, angry, agreeing and singing parts are read as **calling** | the network's strongest score where the voice is over 400 Hz |
| **speech** | the hunt's ordinary speech: Common Voice, Samromur, Norwegian (close), free talk, reading, single words, web conversation, telephone, hoarse voices | only under 400 Hz |
| **noise** | ESC-50 folds 1-4, 16 clips of each kind that the bench did not use, each .15 s after a phrase of speech, so that the filter is still open for 2 s of its 5 s; made whistles and beeps (400-950 Hz), hiss, s-sounds, breath, the same way; 20 whispered streams | no |

**Truth** (every 10 ms): SwiftF0 where Praat's autocorrelation or cross-correlation says the same within a semitone, all three allowed up to 1,150 Hz. Voice = that, within 30 dB of the recording's loud moments.
**Drawn** = as on the page: not hidden by the filter.

## 4. Limits

Each for A and for B, women and men apart (noise, animals: together). A cell with under 5 s of voice over 400 Hz is reported, not judged.

1. **No line** while the voice is over 400 Hz: at most 10 % of that time in *high*, *loud*, *singers* and *calling* (now: all of it).
2. **Breaks:** holes of 30 ms and more where the voice is over 330 Hz, per minute of voice: at most a quarter of today's in the same four.
3. **Right within 1 semitone:** at least 95 % of what is drawn where the voice is over 400 Hz, half or double at most 1 %.
4. **Ordinary speech, stray bits:** pieces over 400 Hz (two values or more) with no tracker within 1 semitone of them in half of their time: at most .5 per minute of voice and .05 s per minute, in each group of *speech* with 5 minutes of voice or more.
5. **Noise,** share of the noise's time with a line, over today's: at most +1 point in the mean of all kinds, +2 in each group (animals; engines; alarms and bells; weather and water; household; people without a voice; whistles and beeps), +.3 in hiss, s-sounds, breath and whisper together.
   Reported beside it: alone (the filter closed) and without the filter.
6. **Under 400 Hz:** every value of the line the same as today, to the last bit, on all of *practice* and *speech*.
7. **Own voice drawn grey** in *high* and *practice*: at most .1 s per minute of voice more than today.
8. **The number** (median of the last 1.5 s) where the voice's own 1.5 s level is over 350 Hz: its middle error in *high* and *singers* not larger than today.
9. **Kernel:** at most 3 % more time per second of sound, at most 500 bytes more.

**Choice.** B if it holds every limit and leaves less time without a line than A by at least 1 point in one of the cells of limit 1, for women or for men; else A if it holds every limit; else B if it does; else nothing changes, and the note names the limit that was missed and its price.
