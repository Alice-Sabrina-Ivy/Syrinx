# Room noise drawn as a voice: a rule for "Only show pitch while I'm speaking" (plan, 2026-12-23)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

Written before the rule, in any setting, has run on the bench, on a frozen cell or on an evaluation noise. Women and men are always read apart.
The result goes into `room-noise-2026-12-23.md`.

## 1. What is wrong

The pitch network (candidate 5, no hum veto) draws steady noise, a fan or a hum, as if it were a voice. Since 11:50 AM the voice detector's decision hides its
line too (**G0**, `pitch-network-live-2026-12-22.md` A). Two faults: the decision goes on for 2 s after the last voice, so noise stands in every pause and for 2 s after every
sentence; and long, very even notes go blank, because the detector stops hearing a voice in them.

## 2. The rule

`src/audio/voicePieces.js`, one module for the page and for the scorer. The detector's **score** p (0-1, one per 25 ms message, before its 2 s) is asked where the line is.
t = the end of a message's sound; a score describes the sound of t - .05 s.

1. **Near a voice.** A pitch at time v is drawn when some score >= `score` lies within `around` of it: |t - .05 - v| <= `around`.
2. **A stretch** is the line without a pause over .05 s. Once scores >= `score` have come for .1 s in it while the sound stood over the room, all of it is drawn, from the moment the
   sound stood over the room, however silent the detector becomes; until the line breaks, or the sound has been at the room's level for .2 s.
3. **Soon after a voice.** A stretch that begins within 1 s of the last voice (a score, or a stretch drawn by 2) and stands 15 dB over the room is drawn like 2, without a score of its own.
4. **On a hum.** In sound that does not stand over the room a pitch on a line of the hum filter, or on twice that line (`dsp/noise-notch.js`; it knows a line after ~5.5 s), needs a score >= .9 within .05 s.
5. **Undecided.** A score may still come, so a pitch is kept back until 1-4 say yes, or until `around` is over, or until a later pitch is drawn. Then it is drawn at its own time or never.
   Until then nothing is on the screen in its place, as in a pause.

*Over the room*: the mean level of the 75 ms around the message's pitches is 4 dB or more over the quietest .2 s of the last 30 s (a stretch drawn by 2 is not its own room: nothing is forgotten while it
lasts). A line that begins in the first .5 s has no room before it: then the room is taken as -50 dB at most. No decision of the detector (loading, unavailable, too slow) or
the setting off: nothing is hidden, as now.

**Candidates**, in the order in which they are preferred:

| | `score` | `around` |
|---|---|---|
| **A** | .4 | .25 s |
| **B** | .35 | .25 s |
| **C** | .5 | .25 s |

Everything else is fixed as above. **Choice: the first of A, B, C that holds every limit of section 4.** None: nothing is chosen, and the note names the best compromise and its price.
For information, never chosen: A without point 4 (is the hum filter worth anything on top?), A without point 3.

Beside them: **raw** (no filter), **G0**, and **G0-3** = G0 as the page has it since 12:13 PM (it opens only after three hops over .55 among eight). "The interim" in the limits is G0.

## 3. Cells

Old ones: the bench's 1,548 streams; the frozen even-doubling cells (`old`, `new`, `mic`, `fall`). Candidate 5's posts for them are stored; no candidate has been laid over them.

New ones, `scripts/pitch/net/pause_sets.py`, the bench's 40 readers, .5-1.5 min each of sound that its ordinary cells do not use. Made before this plan was committed; only their number and length were read:
talk over a made fan and over a made motor (40 each, 12-34 dB under the voice, never still), single words, soft words (18 dB softer, 8-18 dB over the room), soft light words (40 each), and
talk behind four gates (160) for the notice. `household`: all clips of ESC-50's folds 1-4 without human sounds that the bench leaves out, and talk over twelve steady kinds of them. **It is made and scored last**, with what has been chosen
only (or, if nothing is, with the compromise).

## 4. Limits

"Drawn" and "lost" are read on the line as it stands in the end, the first point and the delay on the line as it stood live (`voice-pieces.mjs`: `decided`, `live`, `said`).

1. **Noise alone**: share of the values drawn, in each of the bench's cells animals, engines, weather and water, household, alarms and bells, coloured noise, hum alone, music alone: at most the interim's. (Whisper: reported.)
2. **Pauses**: share of the values drawn where the truth has no voice, from .15 s after the voice on. In talk over a fan, talk over a motor, and the bench's voice in noise (its 12 kinds together): at most half the
   interim's; the part from .15 to .5 s alone: at most .8 of the interim's. In every other cell with a voice: at most the interim's.
3. **First point**: starts of voice after .3 s and more without one, from the truth's first frame to the message with which the first pitch is shown; starts that raw does not show within .3 s are left out. Median at most .05 s and 90 % at most .1 s later than the interim, in
   ordinary speech (with switches), light, soft, low voice, single words, talk over a fan or motor, voice in noise.
4. **True line lost**: of raw's pitches within 10 % of the truth, the share that is hidden: at most .5 % in real creak, sung fry, simulated creak, alternate cycles, the frozen creak cells together (clean; webcam and room together), ordinary speech, switches,
   light, soft, low, singing, single words, soft light words; no more than the interim's in voice in noise and in soft words. *Soft words are an exception made here*: in practice the detector never hears about one such word in twenty-five, no
   setting came under 2.7 % for men, and the interim loses 4.9 %. They are read against .5 % too and the answer is written down.
5. **Late**: of those pitches, the share that is not shown with its own message: at most 1 % in the cells of 4.
6. **Long even notes**: the bench's held notes and the frozen cells H1, H2: share of the frames within 3 % of the truth at most 1 point under raw's. H1 through the webcam and in the room: the same.
7. **Guards**: none of the bench's blocking guards that raw behind the interim keeps is lost. None of the 92 + 48 limits of the even-doubling cells that raw keeps is lost.
8. **Last, for the chosen one**: household noises alone, all kinds together and each of the five groups: at most the interim's share; pauses in talk over them at most half the interim's; true line lost at most .5 %.

A cell of fewer than five persons is reported, not judged. A share is read as it is computed, to .01 point.

## 5. The notice "Something is cutting quiet sounds out"

Now (`src/dsp/cutMic.js`): five and more runs of dead silence and .6 s of it among the last 20 s; it goes 3 s after the last. Silence in a pause counts like silence in a word, so it stands through
long pauses in which nothing is lost, and stays when somebody begins to talk.

**N1**: a cut counts only inside speech. It is a run of dead silence of at most 1 s, with a score >= .4 within .3 s before its start and again within .3 s after its end. The notice stands while three such cuts lie in the last 20 s and
the youngest is at most 5 s old. **N2**: a cut is a run that begins within .15 s after a score >= .4, whatever follows; the rest as N1. Without a decision of the detector: as now. The words stay.

Cells: the four gates (40 readers each: 3 s pause, 12 s of talk, 25 s pause, 15 s, 8 s pause, 8 s; knocks and clicks all through). Limits, women and men together:
(a) *chops* (12-20 dB under the voice): it comes within 10 s of talk in the median, no later than now; it stands for at least half of the talk after the first 10 s of talk.
(b) In the last 20 s of the 25 s pause it never stands, in any gate. (c) In the first 5 s after that pause it stands at most half as long as now, *nibbles* and *pauses* read, *chops* reported.
(d) *pauses* (only silence is cut): it comes in at most 5 % of the streams; *none*, and every recording of the bench's `mics` "clean" and `ordinary` cells: never.
**Choice: N1 if it holds all, else N2, else nothing.**

## 6. What was seen before this plan

Practice sound only: 40 readers who are neither in training nor in a frozen cell or the bench, made voices from them, noises and music from the training part of MUSAN (the network was trained on those too, so their
raw share is low), made fans and hums. 1,934 streams, 15.5 h.

- *The score at the start of a voice.* First pitch to first score over .55: median 0, 90 % .02 s, 99 % .05 s in running speech; held notes .07 s, 95 % .10 s; one of 168 notes never. Creak end to end: hardly later. In long notes it goes out for up to 20 s.
- *After a voice* the score stays high for .10-.15 s in the median, 95 % .32 s.
- *Noise touches the voice.* Where a fan is near the voice's pitch the line slides over to it without a pause and mostly by less than a semitone. So a piece cannot end by a leap alone; what ends it is the level (point 2) and the hum filter's line (point 4). A
  rule of pauses and leaps alone left 29 % of the values in pauses of 2 s and more over a near hum (G0 23, raw 63).
- *The rule* (`score` .4, `around` .2; G0; raw), values drawn: over a fan in pauses of .5-2 s 1.3 / 24.8 / 24.9 %, .15-.5 s 3.2 / 10.6 / 10.6, 2 s and more 2.1 / 2.2 / 75; fan alone .2 / 1.8 / 32; MUSAN noise .9 / .8 / 5.1, music .8 / .8 / 2.9.
  Lost: hummed notes 0 (women), 0 (men) against 21 and 27 % with G0; men's held notes 2.8 against 26 %; soft light talk .2 and .5 %; soft words .9 and 4.0 % against 3.5 and 4.9; running talk 0.
- *`score`* .5 instead of .4 loses more soft voice (men 1.1 %) and draws a little less noise (.8 %); .35 the other way round. `around` .3 draws more in pauses, .15 loses soft voice. The other constants change little between half and twice their value.
- Without point 4: fan alone 1.8 %, pauses over a fan of 2 s and more 5.4 %. Without the level: 20 and 32 % in pauses.
- *The notice* on gated talk of the same readers: N1 comes after 5.0 s of talk in the median (now 6.3), 0 % in the last 20 s of a long pause (now 58).

A rule of this kind had been looked at on the user's own recordings, kept outside this repository, before this work began, and parted noise from voice there; no number of it was used.

## 7. Order

This plan, the module, the makers; the scorer; then A, B, C on the bench and the frozen cells; the choice; the notice; the page; household noises and the page's own noise scenes; the note.
