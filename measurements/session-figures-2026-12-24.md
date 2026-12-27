# A saved session's figures leave out what the page hid (result, 2026-12-24)

Plan and limits: [session-figures-prereg-2026-12-24.md](session-figures-prereg-2026-12-24.md), committed before the rule was coded. **All limits hold; the rule is in** (`isCounted` in `src/utils/sessionStats.js`; new rows say `figuresFrom: "shown"`). The limits asked about readers; held notes and hums lose real voice by it (below).

120 sessions of 60 s, 24 readers (12 women, 12 men), through the real workers with both networks and the real hook. Mean distance from the same reader's session alone, without the rule -> with it:

| | average pitch, st | time on target, points | range low / high, st | voiced time, s | counted frames taken out |
|---|---|---|---|---|---|
| **women** alone | .00 -> .01 | .0 -> .1 | .00 -> .00 / .00 -> .01 | .0 -> .1 | .2 % |
| tone, 10 dB under the voice | .19 -> .17 | 4.3 -> 4.0 | .56 -> .56 / .27 -> .29 | 1.8 -> 1.7 | 1.4 % |
| tone, 20 dB under | .22 -> .13 | 4.6 -> 2.6 | .80 -> .51 / .18 -> .11 | 2.3 -> 1.1 | 4.7 % |
| another voice, 12 dB under | 3.31 -> 3.30 | 30.3 -> 30.2 | 9.20 -> 9.18 / 1.14 -> 1.14 | 18.4 -> 18.3 | .1 % |
| another voice, 20 dB under | 2.91 -> 2.91 | 27.9 -> 27.8 | 9.07 -> 9.07 / .98 -> .98 | 15.9 -> 15.9 | .1 % |
| **men** alone | .00 -> .01 | .0 -> .2 | .00 -> .00 / .00 -> .02 | .0 -> .0 | .1 % |
| tone, 10 dB under | .25 -> .24 | 2.2 -> 2.2 | .89 -> .88 / .57 -> .57 | 1.4 -> 1.1 | .9 % |
| tone, 20 dB under | .21 -> .12 | 1.7 -> 1.2 | .29 -> .27 / .40 -> .22 | 2.0 -> 1.5 | 2.1 % |
| another voice, 12 dB under | 4.88 -> 4.88 | 34.4 -> 34.6 | 1.70 -> 1.70 / 6.84 -> 6.83 | 18.0 -> 17.9 | .1 % |
| another voice, 20 dB under | 4.19 -> 4.18 | 30.8 -> 30.8 | 1.25 -> 1.25 / 6.50 -> 6.50 | 14.9 -> 14.8 | .2 % |

| limit | women | men |
|---|---|---|
| 1. alone: mean change < .1 st and < 1 point | .008 st, .08 points (largest .079 st, 1 point) | .014 st, .17 points (largest .150 st, 2 points) |
| 2. over a tone: nearer in both | .202 -> .152 st, 4.46 -> 3.29 points | .231 -> .183 st, 1.92 -> 1.67 points |
| 3. beside another voice: not farther by more than .02 st and .2 points | 3.112 -> 3.106 st, 29.08 -> 29.00 points | 4.534 -> 4.531 st, 32.58 -> **32.67** points |

What this says:

- Over a tone the average pitch is a quarter (women) and a fifth (men) nearer, and the figures agree with what the page showed. What stays wrong is what the page still draws of the tone: the 2 s after a voice, and a tone only 10 dB under it.
- **Beside another voice the rule does nothing, and the figures are far off** (3 and 4.5 semitones, about 30 points). The other voice there is drawn as the user's, and what is drawn counts: the own-voice rule (`src/audio/ownVoice.js`) refuses nothing before it has heard 10 s of the user's voice, and in these sessions the other voice talks first, so its softness is taken for the user's own. It refused 0 to 3 % of what had a pitch in the reader's pauses.
- **Looked at afterwards, without a limit:** the same with the other voice starting only at second 21, after the reader's first 15 s (7.6 to 11.1 s of voice). Refused in the pauses: 7 to 16 % at 12 dB under the reader, 33 to 41 % at 20 dB. The figures stay far off: women 2.52 / 1.73 semitones and 24 / 17 points (12 / 20 dB), men 3.81 / 2.48 semitones and 26 / 18 points, the same with the rule and without. So a session of a minute beside a video on the speakers does not measure one person; "use headphones for videos" in the pitch line's text is the answer the page has.
- The men's time on target there is .09 points farther with the rule, inside the limit, which asked for "not farther" and not for "nearer".

## What the rule costs: held notes and hums (added 2026-12-25)

The study above has readers only, and its limits say nothing about held voice. The rule leaves out what the voice detector does not hear, and that is not only the room: **long held notes and hums lose real voice in the saved figures**, as they lose it in the line. Found by a later check: sessions of 60 to 80 s through the real workers and the real hook, the network's line, the same frames with and without the rule.

| | n | voiced time left out | average pitch, time on target |
|---|---|---|---|
| long notes sung, woman | 1 recording | 14.8 of 54.8 s, 27 % | pitch moves .5 Hz at most in these four |
| long notes sung, man | 1 | 19.8 of 56.9 s, 35 % | |
| long notes hummed, woman | 1 | 1.8 of 58.6 s, 3 % | |
| long notes hummed, man | 1 | **43.8 of 65.8 s, 67 %** | |
| held vowels made by computer, women | 10 | 47.1 -> 36.8 s | on target unchanged |
| held vowels made by computer, men | 10 | 47.0 -> 31.3 s | **.84 st on average, 1.95 at most; 11.3 points on average, 29 at most** (one 60 -> 89 %, one 58 -> 32 %) |
| scales sung (VocalSet), women | 9 | .6 % | |
| scales sung (VocalSet), men | 11 | .1 % | |
| the same scales low-passed to a hum, women | 9 | 4.8 % on average, 21.7 at most | |
| the same scales low-passed to a hum, men | 11 | 3.8 % on average, 18.1 at most | |

One recording for each long note says little about other voices, and vowels made by computer may be harder for the detector than real ones. A session of long notes or hums can so be saved with a third to two thirds less voice than there was. Another rule (for example: count hidden moments of an unbroken line in which a voice was heard) needs a plan of its own, with held and hummed notes among its limits.

**"Shown" is not to the letter what is drawn, with the earlier detector.** `isCounted` leaves out what the voice filter hides, not the leaps that the earlier detector's paint gate keeps off the line; those still count, as they always did. In one session each about a tenth of the counted moments is not drawn: a woman 93 of 932 (saved average 246.8 Hz, of the drawn line alone 252.1; the range from 128 Hz, not 194), a man 86 of 860 (141.0 and 138.1 Hz). With the network's line the saved figures and the drawn line agreed in every session looked at.

Not tested: real rooms, headsets and webcams; sessions in which the voice filter is switched on or off on the way; the earlier detector's line. Nothing was tuned, so readers of earlier studies were used.

## Commands

```
node scripts/live-timing/session-figures.mjs --make=$SCRATCH/sess --list=<readers.json>
node scripts/live-timing/same-session.mjs --frames=$SCRATCH/sess/frames --list=$SCRATCH/sess/sessions.json --sec=60 --reader=net
node scripts/live-timing/session-figures.mjs --make=$SCRATCH/sess --list=<readers.json> --later      # then the line above with later.json
node scripts/live-timing/session-figures.mjs --score=$SCRATCH/sess/frames --table
```

The table is made with the rule's code; "without the rule" = the same frames with their `voiceGate` taken off.
