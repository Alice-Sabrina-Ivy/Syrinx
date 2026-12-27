# Pre-registration: the pitch network draws the live line (2026-12-22)

Committed before any candidate below was scored. Public and synthetic audio only.

**What is fixed already** (the merged plan of 2026-12-21, not chosen here): the network's line is drawn as it is, both values of a
step, without median, 400 ms hold, paint gate or early tip; gaps up to 150 ms are drawn as the half-strength link; the autocorrelation
detector keeps running and keeps feeding "Likely heard as" and its warning.

**Seen before this was written:** what one second of sound costs (network 17 ms, autocorrelation detector 29 ms, on a full PC), and how far a
network started in the middle of speech differs from one that ran before (3 to 7 % of the values in the first half second, 4 clips). From
earlier work on the detector: the voice detector was seen to say "no voice" in creak. None of the numbers asked for below.

**The weights are a stand-in**, a state of the training on the way (12,000 steps). It reads some stretches of deep voice an octave
low. So every choice here is made again, by the same rules, with the finished network; the results say what the live path does with this one.

**Sound:** the pitch study's public development set (its confirmation half is not opened). Truth: the rate of the vocal folds every
10 ms, 0 = no voice, undecided stretches left out. Through the real pitch worker with the real FireRedVAD, 48 kHz, 25 ms chunks. Real creak:
12 men, 8 women (AVID, laryngograph). Women and men apart wherever there is a voice.

## A. Does the voice gate still hide anything useful?

Today the page hides the line while the voice detector says "no voice" (2 s after the last voice). The network has a voicing of its own.

| Candidate | The page hides a value of the network |
|---|---|
| G0 | while the detector says "no voice", as today |
| G1 | never |
| G2-5, G2-10 | only when the detector's last "voice" is more than 5 s / 10 s old (instead of 2 s) |
| G3 | as G0, but not where the network says that the folds beat unevenly (creak) |
| G4-0.8, -0.9, -0.95 | as G0, but only values whose certainty is below 0.8 / 0.9 / 0.95 |

*False line:* of the values at moments without a voice, the share that is shown; per cell: alarms, animals, coloured noise, engines, household,
hum alone, weather, whisper, music alone. *Hidden voice:* of the values at moments with a voice where the network has a pitch, the share
that is not shown.

**A candidate passes** when it hides at most 1 % of the voice in each of real creak, sung fry, simulated creak, low, light and soft voices,
held notes and singing, and at most 0.5 % in ordinary reading, each for women and for men where the set has both.
**Choice:** of those that pass, the one with the smallest false line (mean of the nine cells). It has to take away at least a fifth of G1's,
else G1. Within a tenth of the best the simpler one wins, in the order G1, G0, G3, G2, G4.

## B. The resonance line's pitch

The shipped resonance reading needs a pitch: without one it stands still, and its spectra are cut to the length of the period. Today it
gets the autocorrelation detector's, which has mostly none in creak.

| Arm | Pitch for the resonance worker |
|---|---|
| H0 | the autocorrelation detector's, unvoiced while the detector says "no voice", as today |
| H1 | the network's (the value whose moment is the hop's own), hidden as chosen in A |
| H1v | the same, but unvoiced while the detector says "no voice", as today |
| H2, H2v | as H1, H1v, values the analysis cannot take (up to 47 Hz, `F0_FLOOR` in `vtln.js`: it falls back to 500) an octave up |

*Streams.* Creak: each of the 20 speakers' ordinary voice, creak, ordinary voice, joined with 0.5 s of silence; the same with the 24 simulated
ones (the reader's own two ordinary cuts around it). Ordinary: 40 readers, their two cuts joined; the low and the light set. No voice: the nine
cells of A. All through the real resonance worker.

*Read* from its posts, every 200 ms. **Moving:** a position is there and speech entered it within the last second. *Live share:* of the
voiced time from 10 s on, the share in which it moves. *Place:* the middle of the shown position in a part, from 5 s after its start on.

**H1, H1v, H2 or H2v is adopted when**
1. *creak, live:* the live share in real creak is at least 10 points above H0's (women and men together), and nowhere (real, simulated; women,
   men) more than 2 points below;
2. *creak, right:* the place in creak minus the same speaker's place in ordinary voice under H0, median over the speakers: at most 0.3 u
   away from 0 (the row's own "about where you started"), women and men, real and simulated;
3. *creak, steady:* the spread (standard deviation) in creak is at most 1.5 times that of the same speakers' ordinary parts under H0, median;
4. *ordinary, low and light voices*, women and men each: median difference from H0 at the same moment at most 0.1 u, spread at most 1.06 times H0's,
   first position at most 0.5 s later (median), live share at most 2 points lower;
5. *no voice:* in none of the nine cells it moves in more than 2 points more of the time than under H0.

Several pass: the highest live share in real creak; within 1 point the first of the table. None passes: H0 stays, and the note says what failed.
"Likely heard as" and its warning keep a reading under H0 in every case.

## C. The formant worker's pitch

It picks the upper limit for the formants (5,000 Hz under 140 Hz, else 5,500) and the length of the HNR frame. D0: the autocorrelation
detector's pitch, as today; D1: the network's. Real DSP worker, the 20 speakers' ordinary and creaky streams and the 40 readers.
**D1 is adopted when** F1 and F2 in creak come closer to the same speaker's ordinary voice (|log ratio| of the medians, median over the
speakers) by at least 2 % for women or men, get worse by more than 1 % for neither, and change by at most 1 % in ordinary reading. HNR is reported.

## D. A full computer

Order: the resonance network goes first, then the pitch network, the voice detector never (merged plan). The page stops a reader when the pitch or
the DSP worker is more than 0.25 s behind (`measurements/load-control-2026-12-21.md`), but the detector already gives up hops at 0.1 s, and pauses when that
was more than half of the last 10 s. With the network in the same worker the detector would go first.

**Rule, no new number.** While the network runs, the worker does not pause its detector: where it would, it tells the page
(`load` with `short: true`), and the page stops the next reader of the order as if the worker were behind. The detector's count then starts anew. Without the
network everything is as before. And the page passes over readers that do not run.

**Replay:** `scripts/live-timing/full-computer.mjs`, the network's cost given per chunk (0.45 ms; S6's factors on it too), three voices. New
scenes, each 600 s: N1 network 20 ms, detector 10 ms a chunk; N2 the same with the resonance network off; N3 network 20 ms from 20 to 80 s only.
**Bars:** without the network every scene as before, message for message; with it no stop in S1 to S5, S11, S12; N1: resonance
network, then pitch network stop, and from 40 s on the detector decides at least 95 % of the hops outside of the 15 s after the network's return; N2:
the pitch network goes at the first word; N3: after 80 s the network comes back and stays; no post later than today's rule allows (0.1 s + one
call + the network's step + 25 ms) from 5 s after the start of the load on.

## Amendment 1, part B (2026-12-22, committed before anything below was scored)

**What was seen:** part B's creak streams and the 40 readers, all arms. Bar 1 cannot be met by anything: in the public real creak H0 already moves 100 % of the
time (its creak comes in runs of at most 0.34 s between ordinary voice, so some pitch arrives every second), in the simulated creak 92.4 %.
By part B alone H0 stays, and the note says so. Not looked at: how much speech enters the reading, the low and light voices, the no-voice cells.

**Why a second look:** the case this part is for is a voice that creaks for seconds, where the old detector says nothing. Among the public material only the
simulator has it, and "moving within the last second" does not see a reading that lives on one value a second.

**Streams:** the 32 simulated ones that part B did not use (16 doubled, 16 fry; 8 women and 8 men each, 30 s of creak), between the reader's own two ordinary cuts.
*Supply:* the voiced time that entered the reading in the creak part, in % of the voiced time there. *Standstill:* the longest voiced time in
the creak part in which nothing entered.

**An arm is adopted when**
1. supply in these 32 is at least 10 points above H0's, for women and for men, and the median standstill is not longer; in part B's real and simulated
   creak supply is nowhere (women, men) more than 2 points lower;
2. bars 2 and 3 hold here and on part B's streams;
3. bars 4 and 5 hold as written.

Several pass: the highest supply in the 32, within 1 point the first of the table. None: H0.

## Amendment 2, part B (2026-12-22, committed before the arms below were run)

**What was seen:** part B completely and amendment 1's measures on part B's own streams; the 32 new streams not yet. With the network's pitch the reading gets far more
of the simulated creak (supply in men 105 % against 41 %), but no arm holds the bars elsewhere: with this stand-in the reading moves more often in animal sounds
(+6 to +8 points, limit 2) and less often in men's light voices (-2.5, limit 2), and real women's supply is 3.2 points lower (limit 2; both above
118 % of the voiced time). By the plan and amendment 1 H0 stays. The network is wanted for the creak only, so two more arms use it only there:

| Arm | Pitch for the line's resonance worker |
|---|---|
| F1 | the autocorrelation detector's, as H0; where it has none, the network's if that says the folds beat unevenly |
| F2 | the same, also where the network's pitch is under 75 Hz (`LOW_VOICE_HZ`, the limit the HNR frame has) |

Both unvoiced while the voice detector says "no voice", as H0; the network's values up to 47 Hz an octave up, as H2.
Bars and choice as in amendment 1. Neither passes: H0, and the question waits for the finished network.

## Amendment 3 (2026-12-22, after an independent check; committed before anything below was scored)

### E. The page's voiced flag

`pitchVoiced` moves the pitch marker, the resonance row and the dock's voice status. With the network it falls at every moment without a pitch, the earlier detector's display
holds it for 400 ms.

**What was seen:** one 64 s scene of read speech in the page: 96 changes of the voice status a minute with the network, 62 with the earlier detector; and a replay of that
scene's messages, 83 changes with the flag as it is, 33 with it kept for 150 ms, 24 with 400 ms. Nothing on other streams.

| Candidate | While the network draws, the flag stays up |
|---|---|
| V0 | with a pitch only, as now |
| V1 | as long as the line itself goes on: with a pitch or one of its links (`LINK_S`, 150 ms from the last pitch) |
| V2 | 400 ms after the last pitch (`PITCH_HOLD_MAX_MS`) |

The line, the number, the level, steadiness and the recorded frames are the same under all three.

*Measure:* the real hook fed with the recorded messages of the development streams (`record.mjs`), its state read as the page gets it (at most every 200 ms); the earlier detector on the
same messages, with its voice gate. Changes of the flag a minute, over all minutes of a set, women and men apart; in the nine cells without a voice the share of the time the flag is up.
**A candidate passes** when (1) in ordinary reading, low and light voices, women and men each, it changes at most as often as with the earlier detector, and in real and simulated creak
less often than V0; (2) in the mean of the nine cells it is up at most 5 points more of the time than V0. **Choice:** the shortest that passes. None: V1 if it halves V0's changes in
ordinary reading, because it says what the line shows; else V0.

### F. After an audio clock that stood still

No new number. The placing already starts afresh when ten messages in a row say that the audio clock is 0.25 s or more behind (`RUN`, `STOOD_MS`). Until it has decided, points are now
drawn 0.3 s into the hole. They are to wait for the decision instead, and then all lie at the new place.

### G. The round with the finished weights

Parts A and B as above. The independent check showed what they do not cover, so three more checks belong to that round. **The plan for them is this one: no recording with the finished
weights before it is committed.** Women and men apart.

1. **Real creak marked by a phonetician** (ALLSSTAR, 6 women, 6 men; evaluation only). There is no true pitch, so this counts whether anything is drawn. *Share* of the marked moments with a
   pitch or a link; *holes:* pieces of 0.1 s or more without either, per second of marked creak. **Holds when** the share is at least that of the earlier display (its pitch behind the
   voice gate, held for 400 ms) and the holes are not more. The stand-in weights miss it (52 against 56 % for women, 61 against 67 % for men, holes 1.67 against 1.29 and 1.36 against 1.37;
   from the check, to be repeated).
2. **Simulated creak through damaged microphones** (the study's `simulated_mics`). **Holds when** the values within half a semitone are at least 15 points
   more than the earlier detector's, and the values more than 3 semitones off are not more by over 2 points.
   *Corrected the same day, before any recording with the finished weights:* `mics_real` stood here as well. It is ordinary voice, not creak, and the earlier detector has 97 to 98 % of it
   right, so 15 points more cannot be. There the bar is 2 points for both: at most 2 fewer within half a semitone, at most 2 more over 3 semitones off.
3. **Sounds the voice gate used to hide**, each its own cell in part A: snoring, wind, vacuum cleaner, airplane, creaking doors (ESC-50 clips the study did not use). They count in the mean of the
   cells. A cell in which the line is there more than 10 points more of the time than the earlier detector's behind its gate is named in the note and in the page's known faults.

A miss in 1 or 2 is a fault of the network: it goes back to the study (more quiet creak at the end of phrases in the training), and is not covered up by a longer link.

**How G1 is read** (added the same day, before any recording with the finished weights). The earlier display's share is its pitch behind the voice gate, with gaps of up to 400 ms *between two pitches*
counted as drawn; read this way the check's figures repeat (52.4 against 56.0 % for women, 61.2 against 66.5 % for men; holes 1.83 against 1.29 and 1.36 against 1.37, pieces of exactly 0.1 s included).
What that display really drew is less, because its rules for onsets and jumps take more away: 21 % for women, 38 % for men. The stricter figure stays the bar. Scripts:
`scripts/pitch-net/live/extra.py` and `marked_creak.py`; G2 with `accuracy.py`, G3 with `voice_gate.py` over both lists.
