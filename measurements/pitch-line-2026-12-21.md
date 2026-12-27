# The drawn pitch line: logarithmic axis, held values shown as what they are (2026-12-21)

Public data only. This is about drawing: the detector, the smoothing, the paint gate, the
level, the readouts and everything saved are unchanged.

**Result.** The live graph drew guesses as if they were readings. 28.7 % of its painted points were values the
detector had not just measured, most of them the 400 ms hold's bridge, drawn as a solid flat line that ended in
a cliff. Now the line is solid through readings only and crosses such stretches as a half-strength link from the
last reading to the next. Solid flat stretches of 100 ms and
more: 66.0 a minute before, none now. Solid jumps of 3 semitones or more within one 25 ms step: 39.2 a minute before,
19.5 now. Both pitch graphs (live and History) stand on a logarithmic axis, so a semitone is as tall for a deep voice
as for a high one. Main-thread cost: at most about 1 % more, within the run spread (§5). §2 and §3 include what a review
of the first version changed the same day: late messages, the open end of the line, the red link.

## 1. The axis

`src/utils/pitchAxis.js`: 50 to 400 Hz, logarithmic, grid at 50, 75, 100, 150, 200, 300, 400.

| | linear, before | logarithmic |
|---|---|---|
| height of a semitone at 60 / 120 / 240 Hz (share of the plot) | 1.0 / 2.0 / 4.1 % | 2.8 / 2.8 / 2.8 % |
| band 85-155 Hz | 20 % of the plot | 29 % |
| band 165-255 Hz | 26 % | 21 % |

`PITCH_DISPLAY_RANGE` keeps its meaning (the range the detector reports; the pitch worker and the hum filter read
it). The pitch meter already had a logarithmic scale of its own (50 to 320 Hz); `createPitchAxis` gives the same
numbers for it to the last bit (test), but the meter itself is not touched. Where a plot is too low for all seven
labels only the octaves are labelled (under 80 px of plot with 10 px labels; History has 86, the smallest phone
graph 118).

## 2. What is a guess

40 LibriSpeech dev-clean readers (20 women, 20 men), 60 s each, through the real pitch worker, voice gate and
hook (`scripts/session-oracle/lib`):

| | women | men | all |
|---|---|---|---|
| painted points | 37,432 | 35,189 | 72,621 |
| marked `held` | 28.1 % | 29.2 % | 28.7 % |
| ... the 400 ms hold's bridge | 24.4 % | 25.8 % | 25.1 % |
| ... an old value on the first detection after a hold | 3.7 % | 3.5 % | 3.6 % |
| links drawn, per minute | 87.5 | 75.5 | 81.5 |
| link length, median / top tenth | 125 / 225 ms | 150 / 225 ms | 150 / 225 ms |
| link height, median / top tenth | 1.3 / 4.5 st | 1.6 / 5.4 st | 1.4 / 5.0 st |
| holds the voice did not come back from (no longer drawn), per minute | 22.2 | 26.1 | 24.1 |
| solid flat stretches of 100 ms and more, per minute | 67.4 -> 0.0 | 64.7 -> 0.0 | 66.0 -> 0.0 |
| solid jumps of 3 st and more in one 25 ms step, per minute | 37.1 -> 19.0 | 41.3 -> 20.0 | 39.2 -> 19.5 |

The 19.5 jumps a minute that stay solid have a reading at both ends.

- **The hold.** While the detector hears no pitch the hook repeats the last value for up to 400 ms
  (`pitchGate.js`). Those points now carry `held: true`.
- **The first detection after a hold.** The display median still holds two values from before the gap, so it
  almost always answers with one of them, not with what was just heard. On 40 sung clips (vocadito) that was the case
  in 339 of 368 first detections after a hold of two or more frames; the shown value was off the detector's own by 1.7
  semitones (median) and 4.6 (top tenth). This is where the cliffs came from: flat hold, one more old value, jump.
  Such a point is marked `held` too. After a single missed frame the old value is only the median's ordinary lag of
  one step and stays a reading.
- **A late message is not a dropout.** Each frame waits up to 20 ms for the pitch message of its own chunk (`hopPairing.js`);
  on a busy computer some come later, and the frame then repeats the last value although the voice went on. The first
  version of this change marked those frames held too, and a steady voice came out as a string of links. `heldMark.js`
  now leaves a frame a reading when the last message had a pitch, for up to three frames in a row (75 ms); after that the
  worker has stalled and the value is held. Real hook and real hop pairing on a simulated clock, 400 frames of a voice
  heard throughout except for a dropout of 6 frames:

  | pitch messages | frames without one | voice marked held, first version | now |
  |---|---|---|---|
  | 3 ms after the frame | 0 | 0 | 0 |
  | 15 to 35 ms after | 95 | 86 | 0 |
  | 15 to 55 ms after | 111 | 117 | 0 |
  | 25 ms after, audio in 40 ms buffers | 151 | 140 | 0 |

- **Left as it is:** when the detector hears only single frames between dropouts, the median answers each time with an older
  value, so all of that stretch is held (3.3 to 5.7 % of the detections in four sets of public recordings, 95 minutes,
  and 0.5 to 1.1 times a minute the voice stops after one such detection, which is then not drawn). Two ways out were
  looked at. Counting a value heard since the last drawn reading as a reading adds 0.3 to 0.9 solid jumps a minute and saves 0.1 to
  0.3 such detections. Drawing the detector's own value goes around the median, whose job is to keep a single wrong
  detection off the screen: 35 to 46 % of these detections lie 3 semitones or more from the last reading.
- The recorded frames do not carry the mark; a held frame was and is saved as unvoiced.

## 3. How it is drawn (`src/components/pitchLine.js`)

Looked at on real speech at phone size (414 px, 2x and 3x) and desktop size (704 px, 1x): a man and a woman reading, a
very deep voice, a creaky voice with many dropouts, one speaker switching between two registers.

| drawing of a held stretch | seen |
|---|---|
| solid at the held value (before) | plateaus and cliffs; looks like short sung notes |
| straight dotted link | honest, but the line looks torn: at 1.4 px per 50 ms a short dropout is one stray dot |
| thin link (1.25 px) | joined, but reads as wire between beads |
| link in the line's width at 38 % | on the green band nearly invisible: gaps again |
| **link in the line's width and colour at 50 %** | one line, with visibly quieter stretches: taken |

- The link runs from reading to reading, so it slopes where the voice moved.
- Its strength follows the colour, because the off-target red is darker: 0.5 for green and for the neutral line, 0.62 for red.
  Contrast on the plot / on the target band: 3.5 / 3.5, 3.4 / 3.3 and 3.3 / 3.2 (red at 0.5: 2.5 / 2.5, it read as a gap).
- **While a hold is running nothing is added:** line and dot stop at the last reading, and the link appears with the next one.
  The first version drew a dim flat tail to "now". It was taken back when the voice had stopped (26 times a minute in 40
  readers, 7 of them 200 ms or longer), swung into a slope when the voice came back elsewhere, and dimmed the dot about 100
  times a minute. Seen side by side as film strips (100 ms a picture, a reader, a deep and a creaky voice, desktop and
  phone size), the line that only grows was clearly the calmer one. Its price: during a dropout the end of the line
  stands still for up to 400 ms (17 px on a 1280 px wide Dashboard).
- A single reading between two dropouts is a dot of the line's width. One that nothing joins is not drawn, as before this
  change (a canvas drops a line of no length). Separate pieces of 25 or 50 ms: 1.8 a minute before, 2.9 now
  (40 readers), 1.8 and 2.4 in 42 creaky recordings; they are readings whose hold is no longer drawn.
- An octave-class jump and a pause are never joined, as before.

## 4. Labels and cents

- Labels beside the graphs: contrast 6.3:1 (was 2.6:1); on the resonance graph's band 5.3:1.
- Resonance graph: the "start" line struck through "darker" or "brighter" when the start lay at that end, and the
  readings covered its name. The line now begins after the word, and "start" stands right of the plot at its height.
- Cents next to the note are shown only while the steadiness reading is under 0.25 semitones: then 95 % of the last
  second lies within the half semitone that belongs to the note. In reading aloud the steadiness was never under 0.35
  (40 readers, 48,412 readings, lowest hundredth 0.61); ordinary people holding "ah" (40 healthy speakers, Saarbruecken
  Voice Database) were at 0.15 in the median and had cents 45 % of the time a pitch was shown, sung phrases
  (vocadito, 40 clips) 2 %. The place of the cents stays reserved, so nothing beside them moves.

## 5. Checks

- **Nothing else changed.** 40 other public readers (LibriSpeech train-other-500, 48 s each, 76,760 frames) through the real pitch
  worker, voice gate and hook, before and after: painted points, every field of the readout state and the recorded
  frames are identical. The early tip is left out where it would have shown an old value (1,892 of 39,916) and is the
  same otherwise.
- **Nothing else changed in the picture:** with the axis, the held links and the label colour set back, the new code
  draws the same pixels as the commit before it: 24 captures (no target / feminine, 1x / 3x), at most 8 pixels
  visibly different, all in the first capture at the left edge, where the line now runs off the plot instead of
  stopping at its last point. The first version was also drawn in Firefox: the same picture as Chrome's.
- **Late messages in the built app** (Firefox, every pitch message held back by another 30 ms, a woman reading, both builds at
  the same moment): 35 to 54 links in view from 16 to 44 s in the first version, 22 to 26 now; the same sound without
  any late message has 24 in the median (computed from the real chain).
- **Main thread**, built app, headless desktop Chrome, public speech, both builds at the same moment (the machine was
  fully busy, so compare only within a pair):

  | main thread, ms per second of audio | before (median of 4 runs) | after (4 runs) | difference within a pair, median (all four) |
  |---|---|---|---|
  | desktop, woman | 172.4 | 174.6 | +1.9 (+1.3 ... +3.0) |
  | desktop, man | 170.3 | 168.7 | -1.0 (-3.1 ... +0.7) |
  | phone size, woman | 169.7 | 170.6 | +0.6 (-1.4 ... +1.2) |
  | phone size, man | 176.7 | 179.3 | +0.4 (-2.6 ... +5.2) |

  All 16 pairs: median +0.5 %, from -1.8 to +3.0 %; lower after the change in 6 of 16. The first version had +0.2 %
  (16 pairs) and +1.5 % (8 pairs, run again for the review). One graph draw with 15 s of speech (8 runs each, median
  before -> after): 52 -> 60 microseconds without a target at 1x and at 3x, 68 -> 72 and 64 -> 68 with one, that is up to half
  a millisecond more per second of audio.
- **Tests:** `tests/audio/pitch-axis-test.js` (axis, label and link contrast), `tests/audio/pitch-line-test.js` (on a canvas that
  records: the drawing, the real component, History's graph against its own labels, the start line of the resonance
  graph), `tests/audio/display-hook-test.js` (the marks, through the real hook and with late messages). Of 25 faults
  put into the code one at a time these scripts noticed all 25.

## 6. Not covered

- The line is only as good as the detector. Creaky voices still get wrong or missing pitch; the links make that calmer
  to look at, not right.
- History still shows held stretches as gaps (those frames are saved as unvoiced), so it looks more broken than the
  live line did.
- Not looked at on a real phone, and how late pitch messages come there is not known: the figures in §2 are a simulation.
- Joining History's gaps in the same way would need the mark in the recorded frames.
