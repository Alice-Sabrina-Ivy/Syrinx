# Room noise drawn as a voice: result (2026-12-23)

Plan, limits and what was seen before them: [room-noise-prereg-2026-12-23.md](room-noise-prereg-2026-12-23.md). Network: candidate 5. "Lost" and "drawn" are shares of the line's values; women / men.
G0 = the voice detector's decision hides the line (the plan's "interim"); G0-3 = the same, opening only after three hops, which is what the page runs; raw = no filter.

**In short.**
- **The rule: no setting passes. Nothing changes in the page's voice filter.** A misses 29 of the plan's 154 limits, C 30, B 31. The module, its wiring and its tests stayed switched off and were taken out of the code on 2026-12-24.
- **The best compromise is A** (score .4 within .25 s). Over a steady fan or motor it clears the pauses (.5-2 s: 24.6 -> .7 % drawn for women, 17.8 -> 1.0 for men), hides about half as much creaky voice as G0 (frozen cells 3.3 / 1.6 against 6.5 / 4.0 %) and far less of long, even notes (men 10 against 36 points). Its price: more of loud, uneven machines (aeroplane, helicopter,
  saw) and creaking doors stays on the graph, alone (engines 20.2 against 15.1 %) and while somebody talks over them (pauses, women: 7.1 against 3.3 %).
- **The notice "Something is cutting quiet sounds out": N1 passes every limit and is in the app.** It counts only silences inside speech.

## 1. The rule

| | raw | G0 | G0-3 (page) | **A** | B | C |
|---|---|---|---|---|---|---|
| **Drawn without a voice, %** | | | | | | |
| talk over a fan, pauses .15 s and more | 1.9 / 2.5 | 1.3 / 2.1 | 1.3 / 2.1 | **.3 / .3** | | |
| talk over a motor, the same | 33.8 / 36.5 | 12.0 / 8.6 | 11.8 / 8.4 | **1.1 / 1.2** | | |
| hum alone | 12.5 | .35 | .19 | .01 | | |
| music alone | 4.5 | .75 | .73 | .74 | .94 | |
| engines alone (ESC-50) | 27.1 | 15.1 | 14.6 | **20.2** | 21.0 | 19.8 |
| animals alone | 24.3 | 22.5 | 21.9 | **23.6** | 23.8 | 23.3 |
| household sounds alone (a creaking door) | 6.5 | 1.3 | 1.2 | **2.8** | 3.0 | 2.8 |
| alarms and bells alone | 8.0 | 5.5 | 5.5 | **6.3** | 6.4 | 6.3 |
| **True line lost, %** | | | | | | |
| ordinary speech, real creak, low voice, singing, single words | 0 | 0 | 0-.14 | 0 | 0 | 0 |
| soft light words | 0 | .2 / 1.5 | 2.2 / 3.8 | .04 / **1.0** | .04 / .8 | - / 1.6 |
| soft words | 0 | 2.2 / 3.3 | 3.9 / 6.1 | 1.7 / 2.3 | .7 / 2.2 | 2.5 / - |
| frozen creak cells, clean | 0 | 6.5 / 4.0 | 7.4 / 4.6 | **3.3 / 1.6** | 2.6 / 1.1 | 4.5 / 2.3 |
| the same, webcam and room | 0 | 11.3 / 13.5 | 13.3 / 15.0 | **5.2 / 4.4** | 4.5 / 3.5 | 6.9 / 6.8 |
| **Long even notes, right within 3 %: points under raw** | | | | | | |
| held notes of the bench (61 / 59) | 0 | 9.5 / 36.4 | - | .5 / **10.4** | .1 / 7.6 | - / 14.1 |
| H1, H2 (29 / 28) | 0 | 2.6 / 4.4 | - | **1.1 / 2.9** | .8 / 2.4 | 1.6 / 3.6 |
| H1 through a webcam (20 / 20) | 0 | 5.3 / 17.4 | - | **2.6 / 9.7** | 2.5 / 8.3 | 3.2 / 13.1 |

A blank means not copied here, "-" not computed or not over its limit. All limits: `noise_test.py`.

**First point of the line after a pause** (482 / 499 starts in speech; 1,730 / 2,028 more in nine other cells): the same as G0's in the median everywhere; at 90 % at most .03 s later (men's soft words). Within 1 s nothing comes at 10 of 245 of men's soft words (G0 6) and 5 of 231 soft light ones (3). Undecided values stay off the graph
.23 s at most; .1-.4 % of the values of creak and talk, 1.3 % of men's soft words (limit 1) come later than their own message.

**Bench guards**: raw behind G0 fails 3 of 41; A, B and C each fail those less one and three more, all "no voice: shown" (all, animals, engines). No single voice is ruined. **The 92 + 48 limits of the doubled-voice cells**: raw loses none of the 92 that must not break, G0 12, A 7, B 5, C 9; and each of the four one of the 48 of the cure that raw keeps (men's even doubled vowels, right).

### Where it fails, and why

- *Sounds the detector takes for a voice.* A chainsaw scores 1.0, a creaking door .99. G0 needs .55 and lets go 2 s after the last such moment; the rule takes the whole piece and keeps it until the line breaks. That is what holds a sung note, and it holds a saw as well.
  I know nothing yet that tells the two apart, and did not search for it after the test.
- *Voices the detector never hears.* Ten of the bench's 120 held notes lose more than .1 s, nine of them breathy synthetic men's notes at 120 Hz: three never score .4, five for at most .6 s in 16-32 s. No rule that asks the detector can keep them. The same in the frozen cells: whole notes of 3 to 12 s.
- *A limit I set wrongly.* "Pauses in the bench's voice in noise at most half of G0" cannot be met: the truth comes from the clean recording and misses soft ends of voice; the same speakers without noise have 3.7-3.9 % there, raw. A draws 6.2 / 4.7 there, G0 6.7 / 4.8. It counts as missed, as written.
- *Small ones*: pauses of men's switches 3.7 against 3.4 %, soft voice (women) 1.19 against 1.11, voice in noise lost (women) .05 against .00.

### Household noises, last (A only)

80 min of clips the bench does not use, and 27 min of talk over twelve steady kinds (40 readers). Alone: all 10.8 % drawn (G0 9.4); engines 15.6 / 9.8, animals 21.5 / 21.0, alarms 4.0 / 3.0, household 2.1 / 1.7, weather and water 2.3 / 2.3. Pauses in talk over them: women 7.1 % (G0 3.3, raw 9.3), men 3.7 (3.4, 7.7); true
line lost 0. Of the 40, three carry it: a helicopter (60 %, G0 19) and two aeroplanes (32 and 29 %, G0 14 and 12). In five A draws clearly less than G0 (an engine 5 against 19 %, another helicopter 7 against 15, wind 1 against 5), in four 1 to 2 points more, in the rest the same. 7 of its 10 limits missed.

**The page itself**, seven scenes of the live check, the same page without and with A: line in household noise .1 and .3 s a minute, in music 1.9 and 6.1 (14 s of music), hum 0 and 0, whisper 0 and 0; right in speech, creak and held notes within 3 points of each other, both ways; first point .10 and .09 s; 21 of 31 goals both times.

### What the parts are worth (information, not a choice)

- *The hum filter's lines (point 4)*: yes, on top of the rest. Without them the pauses over a motor hold 4.3 / 3.7 % instead of 1.1 / 1.2, hum alone .18 instead of .01. They cost nothing measurable.
- *The second after a voice (point 3)*: without it engines alone fall to 16.8 %, household to 1.7, alarms to 3.9, animals to 22.3 (under G0); but the line loses .6 / .5 % at changes of voice (.1 / .1 with it) and .8 / 2.3 % through bad microphones (.1 / .8). Whoever wants less noise begins there.

## 2. The notice

| gate (40 readers each) | | first after, s of talk (90 %) | stands, % of the talk after its first 10 s | last 20 s of a 25 s pause | first 5 s after it |
|---|---|---|---|---|---|
| chops words | before | 5.8 (12.0) | 74.7 | 58.9 | 35.8 |
| | **N1** | 4.9 (18.1) | 69.5 | **0** | 25.1 |
| | N2 | 4.3 (10.3) | 74.2 | .3 | 28.1 |
| nibbles at quiet ends | before | 12.0 (35.0) | 36.4 | 46.7 | 26.2 |
| | **N1** | 21.8 (never in 14 of 40) | 22.0 | **0** | 0 |
| cuts pauses only | before | 35.0 (never in 16) | 6.0 | 27.6 | 22.0 |
| | **N1** | never | 0 | **0** | 0 |

Never without a gate (40 streams) and in 114 whole recordings, before and after. N1 holds every limit and is taken. **Its price:** where only the quiet ends of words are cut it comes later or not at all; two of 40 chopped voices never get it in 35 s of talk (one before). On the bench's own bad microphones (12 s
each) it comes in 11 of 34 recordings behind a real RNNoise (23 before), 14 of 34 behind a hard gate (14), 5-6 of 8 and 18-21 of 34 behind a made webcam (6, 21-27). A suppressor that leaves a little noise instead of nothing is not seen by either rule.

Without the voice detector (loading, failed, too slow) the notice works as before. The help sheet's words follow the old, wider sign. The words are unchanged.

## 3. In the app

*(2026-12-24: `voicePieces.js`, its seam in the hook and in `lineFeed.js`, `voice-pieces-test.js` and `voice-pieces.mjs` were taken out when the room memory of round 4 came in, `room-noise-4-2026-12-24.md`; they are in commit 752829e.)*

- `src/dsp/cutMic.js` with the detector's score, `tests/dsp/cut-mic-test.js`. The answer now comes in the chunk's turn, some milliseconds later than before.
- **A fault of the interim, mended:** while the filter hid a noise the page still counted it as a voice ("voiced" flags true in 80 of 80 states of a hidden stretch): the markers and the voice status behaved as if somebody spoke. They now go .4 s after the last pitch the filter lets through.
- `src/audio/voicePieces.js` (off), `lineFeed.js` (values can wait for a verdict and are then drawn at their own time), the hook and the worker's `hum` field; `tests/audio/voice-pieces-test.js` drives the real hook with it. To switch it on: `VOICE_PIECES = RULE`.
  With it on, a recorded frame whose pitch was still undecided is marked as not painted (.3 % of the bench's values, .5 % of talk over noise), and recorded pitch is never filtered, as now.

## 4. Data and commands

The bench (1,548 streams), the frozen doubled-voice cells (8,554) and true falls (1,963); new cells by `scripts/pitch/net/pause_sets.py` from the bench's 40 readers: talk over noise and words (200 streams, 117 min, hash 30e66a6c0246157a), gates (160, 222 min, d98acf11ebc4c038), household (160, 107 min, d491c1f27802bbe1; ESC-50 folds 1-4,
evaluation only).

```
node scripts/net-kernel/run_pitch.mjs --file=<pitch-c5.bin> --list=<rows> --out=<raw>/<list>
node scripts/pitch-net/voice-feed.mjs --list=<rows> --out=<feed>/<list>
node scripts/pitch-net/voice-pieces.mjs --list=<rows> --posts=<raw>/<list> --feed=<feed>/<list> --out=<lines>/A/<list> --rule=page      # G0, G0-3, or JSON
python -I scripts/pitch/net/noise_test.py --lists=bench=..,pause=..,old=..,new=..,mic=..,fall=.. --raw=<raw> --lines=<lines> --names=A,B,C cells       # guards, last
node scripts/pitch-net/cut-notice.mjs --gates=<gates.json> --gate-feed=.. --whole=<bench rows> --whole-feed=..
```

Results on private recordings are kept outside this repository; none was used here.
