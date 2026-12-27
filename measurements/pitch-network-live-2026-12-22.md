# The pitch network draws the live line (2026-12-22)

Plan with three amendments: [pitch-network-live-prereg-2026-12-22.md](pitch-network-live-prereg-2026-12-22.md), each committed before what it decides was scored (what was already recorded: end of B). Public and
synthetic audio only. Baseline for "before": 18477f2.

**Since the four parts were joined the page carries another network, B of the study's second round** ("The joined page", near the end); what follows was measured with the first one. **Its weights are a stand-in**, a state of the training after 12,000 steps. Every number about right and wrong below is this network's, not the finished one's, and parts A
and B are to be decided again with the finished weights (what to run: end of this note).

**In short.** The app's own network runs in the pitch worker beside the autocorrelation detector and draws the line, as it is, two values per 25 ms. In long
**simulated** creak the line has a pitch or a link in 98 % of the voiced moments (before: a pitch in 38 % for men, 57 % for women). **In real creak it still has holes:** of the moments a
phonetician marked in 12 readers it has a pitch or a link in 52 % for women and 61 % for men (before: 21 and 38 % drawn). In simulated creak through a webcam's processing it is worse still. The voice detector no longer
hides anything of it (A: it would blank 36 % of men's held notes). The resonance line keeps the earlier detector's pitch (B: no arm met its bars), so **it still stands
nearly still in long creak**; the best arm was built and stayed off. The formant worker keeps its pitch (C: no difference). "Likely heard as" and its warning are fed as before.

## One thread

Node, 48 kHz, 25 ms chunks, a PC at 80 to 100 %: the network costs 17.3 ms CPU per second of sound, the autocorrelation detector with its filters 28.6, together under
5 % of a core; reading the weight file 4.7 ms, an instance 11.8 ms, 5.2 MB. So it needs no worker of its own. The two do not share the 16 kHz sound: the detector's resampler has
to stay bit for bit what it is, and the network's filter costs 0.5 ms per second.

## The line

*Voiced moments of the development streams, network / earlier detector on the same sound (n = values; the network has two a chunk).*

| Streams | n | within 0.5 semitones | an octave low | no pitch |
|---|---|---|---|---|
| ordinary reading, 40 women | 44,114 / 22,099 | 96.9 / 98.1 | 0.03 / 0.03 | 0.7 / 1.0 |
| ordinary reading, 40 men | 41,886 / 20,914 | 96.8 / 97.5 | 0.04 / 0.01 | 0.3 / 1.4 |
| low voices, 20 women | 23,602 / 11,786 | 94.4 / 96.6 | 0.19 / 0.08 | 1.5 / 2.1 |
| low voices, 34 men | 51,578 / 25,770 | 97.6 / 96.4 | 0.03 / 0.00 | 0.2 / 2.5 |
| light voices, 30 women | 30,940 / 15,478 | 78.7 / 80.0 | 0.06 / 0.08 | 18.1 / 18.2 |
| light voices, 30 men | 30,004 / 14,992 | 80.6 / 81.4 | 0.15 / 0.07 | 16.2 / 16.9 |
| real creak in reading, 8 women | 9,275 / 4,642 | 74.3 / 67.6 | 3.3 / 8.2 | 3.1 / 7.9 |
| real creak in reading, 12 men | 11,424 / 5,726 | 75.9 / 68.0 | 3.2 / 5.2 | 2.4 / 11.3 |
| simulated creak, 26 women | 32,839 / 16,411 | 64.3 / 39.1 | 2.6 / 9.4 | 6.8 / 43.4 |
| simulated creak, 30 men | 38,585 / 19,275 | 60.5 / 25.3 | 3.2 / 1.7 | 6.1 / 62.5 |
| sung fry, 17 men | 7,332 / 3,666 | 80.8 / 69.6 | 8.9 / 1.3 | 0.5 / 18.4 |
| one strong and one weak beat by turns, 13 women | 1,295 / 646 | 71.7 / 62.5 | 24.3 / 33.9 | 0.0 / 0.5 |
| the same, 40 men | 3,439 / 1,727 | 84.8 / 82.2 | 7.9 / 10.2 | 0.1 / 0.9 |

(Light voices: both leave out the part above 400 Hz.) Where the network has no pitch, gaps of up to 150 ms are drawn as the half-strength link: in simulated creak 93.2 / 93.9 % of the
voiced moments (women / men) have a pitch, 4.8 / 4.1 % a link, 2.0 / 2.0 % nothing. In ordinary reading and in women's low voices this network is a little less exact than
the earlier detector. The version line names its known faults: a creaky voice has holes or reads an octave low.

**A very even note can vanish.** In 7 of the 120 held notes (4 of 61 women's, 3 of 59 men's) this network stops hearing the voice after a few seconds, for 5 to 17 s. All seven are synthetic,
without vibrato, six of them breathy; a synthetic vowel of exactly 200 Hz goes after 2.8 s as well. It has probably learnt that a tone without any wobble is a hum. In the 40 clips of
real singing the longest hole is 0.7 s. Over all held notes the network misses 4.4 % for women and 5.0 % for men, the earlier detector 13.5 and 18.0 %.

The public recordings of real creak have no run of it over 0.34 s. A voice that creaks for seconds exists here only as a simulation.

**Real creak that a phonetician marked** (ALLSSTAR, evaluation only; found by an independent check). The table's rows of real creak count only moments whose pitch is known, and the hardest creak has
none. Here nobody knows the pitch, so this says only whether anything is drawn, not whether it is right. Means over 6 women (21.4 s of marked creak) and 6 men (8.3 s):

| | with a pitch, women / men | with a pitch or a bridge, women / men | holes of 0.1 s or more, a second of creak |
|---|---|---|---|
| the network, links up to 150 ms | 43.9 / 50.5 | 52.4 / 61.2 | 1.83 / 1.36 |
| the earlier detector behind the voice gate, gaps up to 400 ms bridged | 25.4 / 23.9 | 56.0 / 66.5 | 1.29 / 1.37 |
| what the earlier detector's display really drew | 12.9 / 15.9 | 21.1 / 38.3 | 2.59 / 2.66 |

More is drawn than before, but the network misses the plan's bar (G1, the second row), and about half of a woman's marked creak has no line. That is the network's own voicing: a
longer link would hide it, not mend it. It goes back to the study.

**Damaged microphones** (the study's sets, G2), network / earlier detector:

| Streams | within 0.5 semitones | more than 3 off | no pitch |
|---|---|---|---|
| simulated creak, 26 women | 50.6 / 30.6 | 12.6 / 9.6 | 21.4 / 56.5 |
| simulated creak, 30 men | 47.6 / 15.8 | 13.5 / 10.2 | 18.0 / 71.4 |
| of it a webcam's processing, 7 women | 34 to 37 / 14 to 18 | | 36 to 37 / 74 to 75 |
| of it a webcam's processing, 9 men | 20 to 36 / 5 to 6 | | 31 to 47 / 84 to 86 |
| ordinary voice, 20 women | 96.0 / 98.1 | 0.9 / 0.2 | 1.0 / 0.9 |
| ordinary voice, 20 men | 96.3 / 97.2 | 1.3 / 0.6 | 0.6 / 1.6 |

In creak it has far more right, and 3 points more far off, where the bar allows 2. In women's ordinary voice it is 2.1 points behind, 2 allowed. (Webcam: two kinds of processing, 3 to 5 streams each.)

## A. The voice detector hides nothing of the network's line

*False line: % of the values without a voice that are shown. G1 never hides, G0 hides as before, G4-0.8 hides what the network is less than 0.8 sure of.*

| Cell (n values) | G1 | G0 | G3 | G2-5 | G2-10 | G4-0.8 | G4-0.9 | G4-0.95 |
|---|---|---|---|---|---|---|---|---|
| alarms (12,600) | 5.4 | 4.5 | 4.5 | 5.3 | 5.4 | 5.0 | 4.7 | 4.5 |
| animals (37,944) | 22.9 | 21.4 | 21.9 | 22.5 | 22.9 | 22.2 | 21.8 | 21.6 |
| coloured noise (23,900) | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| engines (25,406) | 21.3 | 13.4 | 14.6 | 16.0 | 16.8 | 18.2 | 16.8 | 15.8 |
| household (25,494) | 4.0 | 1.4 | 2.1 | 3.1 | 3.8 | 3.3 | 2.6 | 2.1 |
| hum alone (18,612) | 12.0 | 2.1 | 2.1 | 5.2 | 9.5 | 12.0 | 10.1 | 3.9 |
| music alone (30,622) | 2.9 | 0.3 | 0.5 | 0.3 | 1.2 | 1.8 | 1.1 | 0.7 |
| weather (25,484) | 3.2 | 1.0 | 2.1 | 1.6 | 2.2 | 1.3 | 1.1 | 1.0 |
| whisper (31,800) | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| **mean** | **8.0** | **4.9** | 5.3 | 6.0 | 6.9 | 7.1 | 6.5 | 5.5 |

*Hidden voice: % of the network's pitches at voiced moments. Not listed: ordinary, low, light and soft voices, real and simulated creak and
singing, at most 0.02 % under every candidate; speech in noise, over a second talker and with switches, at most 0.43 %.*

| Streams (n) | G1 | G0 | G3 | G2-5 | G2-10 | G4-0.8 | G4-0.9 | G4-0.95 | limit |
|---|---|---|---|---|---|---|---|---|---|
| held notes, 59 men (78,508) | 0 | **36.4** | 36.4 | 30.8 | 22.1 | 0.5 | 1.3 | 2.1 | 1 |
| held notes, 61 women (83,132) | 0 | **7.6** | 7.6 | 3.7 | 0.8 | 0.0 | 0.1 | 0.2 | 1 |
| sung fry, 17 men (7,299) | 0 | 0.2 | 0.1 | 0.2 | 0.2 | 0.0 | 0.0 | 0.1 | 1 |
| weak and strong beats, 13 women (1,295) | 0 | 10.0 | 10.0 | 10.0 | 10.0 | 0.1 | 0.1 | 0.4 | – |
| weak and strong beats, 40 men (3,437) | 0 | 9.8 | 9.8 | 9.8 | 9.8 | 0.9 | 1.6 | 2.1 | – |

G1 and G4-0.8 pass. G4-0.8 takes away 11 % of the false line, less than the fifth the plan asks for: **G1**. In the creak of these streams the detector never said "no voice" (0 of
9,000 to 36,000 values per group), so the case it was reported for is not in them; the held notes decide.

**What it costs.** A line from hum alone is there 12 % of the time instead of 2 %, from engines 21 instead of 13, from music alone 2.9 instead of 0.3. The held notes are the
hum filter's test set (synthetic and looped voices, up to 20 s), harder than singing (0 % hidden in 50 clips under every candidate). "Only show pitch while I'm speaking" works for the
earlier detector as before; Settings says so.

The earlier detector behind its gate has 7.3 % in the mean of the same nine cells (alarms 18.4, animals 16.6, engines 11.4, music 7.8, hum 7.7), so in the mean little is lost: 8.0. But the mean hides single sounds. Five that the gate used to stop (ESC-50, 12 clips of 5 s each that the study did not use; % of the values with a line):

| | the network's line | under G4-0.8 | under G0 | the earlier detector behind its gate |
|---|---|---|---|---|
| creaking doors | 26.8 | 22.7 | 15.3 | 7.6 |
| airplane | 26.4 | 23.7 | 4.4 | 5.7 |
| snoring | 20.4 | 14.7 | 8.1 | 7.3 |
| wind | 12.7 | 9.9 | 1.3 | 1.0 |
| vacuum cleaner | 8.3 | 4.4 | 0.0 | 0.0 |

The independent check also heard 12 other clips of snoring, 32.6 against 5.2 %, and found washing machine, music, laughing, coughing and keyboard no worse than before. The rule stays G1, as planned; with the finished weights
the five count as cells of their own.

**Changed 2026-12-23: the detector hides the network's line too (G0), while "Only show pitch while I'm speaking" is on.** Against the plan's choice above, a disclosed exception. Reason: with the network of the second doubling round (candidate 5) a steady fan or motor tone is drawn about half of the time where this network drew it a tenth.
What G0 costs is in the table: a third of men's and 8 % of women's long, very even, synthetic held notes; no measured creak, sung or spoken voice. Interim: a finer rule (a piece of line is drawn when the detector heard a voice in it) is being measured. Results on the user's own recordings are kept outside this repository.

**Later the same day: it opens for the network's line only after 3 hops of 25 ms at or over .55 among 8** (src/audio/voiceOpening.js; interim too, not planned beforehand). One click over a steady tone had opened it for 2 s. On practice sounds the line hidden rises, against the detector's decision as it is, by .06 points in ordinary speech,
.10-.15 in six sets of creaky and doubled voice, .1-1.1 on held notes, 1.2 in the hardest creak set (3.6 -> 4.8 %); 2 hops would cost .01 / .1 / .8 / .5, 4 hops .16 / .3 / 1.2 / 1.7. The line comes 60 ms behind its sound, so little of a phrase's start is lost.

**The finer rule has been measured (2026-12-23, [room-noise-2026-12-23.md](room-noise-2026-12-23.md)): no setting passed its plan, so the filter stays as it is.** **The third round neither (the same day, [room-noise-3-2026-12-23.md](room-noise-3-2026-12-23.md)): this filter with a memory of the room's tones clears the pauses (16 / 13 % -> 2 / 1.5 %), but loses too much of a voice that is hardly louder than a fan.** **The second rule neither (the same day, [room-noise-2-2026-12-23.md](room-noise-2-2026-12-23.md)):** over a steady tone it clears nearly everything the filter leaves, but it draws more of a saw or an aeroplane; it has taken the first one's place in the code, off. The detector is without a decision for the first 1 to 4 s only. The first: Its best compromise (built, off: `VOICE_PIECES`) clears the pauses over a steady fan and keeps more creak and held voice, but draws more of loud, uneven machines. Mended there: hidden noise no longer counts as a voice for the markers and the voice status.

## B. The resonance line keeps the earlier detector's pitch

*Creak between the same speaker's two ordinary stretches. Supply: voiced time that enters the reading, % of the voiced time in the creak. Place: median over speakers, u, against the own ordinary voice
as read today. H0 today, H2v the network's pitch, F1 the earlier detector's and in creak, where it has none, the network's.*

| Creak | Supply H0 / H2v / F1 | Longest standstill, median, s | Place H0 / H2v / F1 | Spread H0 / H2v / F1 |
|---|---|---|---|---|
| lasting, simulated, 16 women | 53 / 101 / 98 | 0.90 / 0.31 / 0.37 | +0.11 / +0.10 / +0.04 | 0.92 / 1.12 / 1.16 |
| lasting, simulated, 16 men | **32** / 103 / 93 | 1.49 / 0.37 / 0.40 | +0.23 / +0.39 / **+0.32** | 0.78 / 1.41 / 1.42 |
| first simulated set, 10 women | 87 / 114 / 114 | 0.64 / 0.28 / 0.27 | +0.07 / +0.04 / +0.04 | 0.76 / 0.98 / 1.00 |
| first simulated set, 14 men | 41 / 105 / 89 | 1.12 / 0.35 / 0.35 | +0.29 / +0.27 / +0.29 | 0.84 / 0.96 / 0.93 |
| real, in reading, 8 women | 122 / 119 / 128 | 0.23 / 0.24 / 0.20 | -0.11 / -0.13 / -0.12 | 0.99 / 1.26 / 1.03 |
| real, in reading, 12 men | 113 / 118 / 123 | 0.26 / 0.24 / 0.21 | +0.26 / +0.21 / +0.22 | 0.83 / 0.77 / 0.83 |

What the bars said:

- **Part B as planned:** bar 1 (10 points more time moving in real creak) could not be met: today's reading already moves 100 % of the time there, because this creak is short. H0.
- **Amendment 1** (32 new streams of creak that lasts): the network's pitch (H1, H1v, H2, H2v) brings the supply, but the reading then moves more often in animal sounds (29.4 to 31.2 %
  of the time against 23.5, 2 points allowed), less often in men's light voices (91.4 against 93.9), reads men's lasting creak 0.39 to 0.53 u away (0.3 allowed), and in real women's creak supply is 3 points lower. H0.
- **Amendment 2:** F1 leaves ordinary, low and light voices as they are (median difference 0.000 u, 95 % of all moments within 0.09) and brings the supply, but misses two bars: animal sounds 29.7 % against
  23.5, and men's lasting creak +0.32 u, 0.3 allowed. F2 (also under 75 Hz) misses the same by more (36.0 %, +0.36), and simulated men's +0.31. **H0 stays.**

Both misses of F1 hang on this network (what it takes for a voice, and where it reads men's creak). F1 was built, tested and off until 2026-12-24, then taken out of the code (`CREAK_RESONANCE` in `src/audio/pitchPost.js`): a second resonance
worker for the line, so that "Likely heard as" keeps its own input. It costs one more resonance worker (about 36 ms CPU per second of sound).

**What was on the disk before the plans.** The pitch worker's messages of 52 of the 942 streams (the 20 of real creak and 32 ordinary ones of the same corpus) were recorded from 1:55 to 1:58 AM, just before the plan was committed (1:58 AM). They were not
scored until later: the scoring script is of 1:59 AM, the gate's first result of 2:43 AM. The resonance runs of the first low voices began at 3:10 AM, amendment 1 is of 3:11 AM, its result of 3:22 AM. So the order "plan first" holds for every
result, not for every recording.

Because the pitch line now goes on through creak, the resonance row would have called a reading live that gets nothing new. It holds it instead (dim, as in a pause) once its worker had no pitch for 400 ms.

## C. The formant worker keeps the earlier detector's pitch

Real DSP worker, 20 speakers' ordinary and creaky voice, 40 readers. Which pitch it gets changes a formant in 31 of 3,428 frames of creak and 72 of 24,283 others, always a stray pole
between 5,000 and 5,500 Hz (the limit the pitch chooses); every median of F1 and F2 is the same. HNR in creak
against the own ordinary voice: women -0.02 dB with both, men -0.59 and -0.56. **D0.**

## D. A full computer

Replay on a clock of its own, three voices, 0.45 ms a chunk for the network. Order: the learned resonance line, then the pitch network; the voice detector stays.

| Scene | What happens with the network |
|---|---|
| without the network, S1 to S12 | 54 voice and scene pairs, every message as in 18477f2 |
| S1 to S5, S11, S12 | nothing is stopped |
| N1, 600 s, 20 ms network and 10 ms detector a chunk | resonance line off at 8.1 s, network off at 16.1 s; it comes back at 36, 94, 191, 368 and 545 s for about 17 s each |
| N1, voice detector from 40 s on | answers every hop; 2,203 of 23,995 from its hangover without a new score, nearly all in the 17 s after a return |
| N2, no resonance line to stop | network off at the first report, 8.1 s |
| N3, load from 20 to 80 s only | network back at 114.5 s, and it stays |
| latest message, 5 s after a load begins | 131 ms (limit about 155) |

All bars hold.

## E. The page's voiced flag keeps the 0.4 s hold

`pitchVoiced` moves the pitch marker, the resonance row and the dock's voice status. The network's line has no hold, so they blinked at every consonant, about twice as often as before. Changes a minute,
the real hook on the development streams (n streams; V0 as it was, V1 as long as the line's link, V2 400 ms):

| | earlier detector | V0 | V1 | V2 |
|---|---|---|---|---|
| ordinary, 40 women / 40 men | 50 / 58 | 119 / 113 | 46 / 49 | 25 / 27 |
| low, 20 / 34 | 54 / 48 | 102 / 102 | 49 / 46 | 27 / 26 |
| light, 30 / 30 | 54 / 62 | 105 / 98 | **60** / 59 | 30 / 33 |
| real creak, 8 / 12 | 112 / 102 | 156 / 147 | 70 / 67 | 9 / 6 |
| simulated creak, 26 / 30 | 74 / 69 | 123 / 121 | 55 / 55 | 28 / 29 |
| flag up without a voice, mean of nine cells, % of the time | 9.1 | 8.0 | 10.1 | 12.6 |

V1 fails in women's light voices, V2 passes (4.6 points longer up without a voice, 5 allowed): **V2**. The line, the number, the level and the recorded frames are as they were. In the built page, Chrome, 124 s of
reading by 4 women and 4 men: marker 111 changes a minute before, 36 now, 59 with the earlier detector; resonance row 96, 32, 41; voice status 111, 34, 59. 63 s of simulated creak: marker 115, 31, 100. **The price** is the
status word in noise: in the five sounds of part A it says "voice" 30 % of the time instead of 19 (earlier detector 7).

## F. After an audio clock that stood still

The first points after a stop of 0.25 s or more were drawn into the hole, up to 0.3 s before there was sound. They now wait until the placing has decided. App's AudioContext suspended nine times for 0.4 to 3 s, pitches
in the hole: Chrome 6 before, 0 now; Firefox 10 and 0. The first new point comes no later (227 to 286 ms after the restart, before 250 to 311).

## Sessions with both readers

The figures of a session come from the reader with more of the voiced time. History now says so when both took part, and how much that was ("Both pitch readers took part. The figures are from the new network's part, 56 % of the voiced time; ...").

## In the browser

Built app, headless Chrome 159 and a separate Firefox, 84 s of public speech as the microphone, a PC at 60 to 100 %.

**The line in the page is the network's.** Value by value the same as the network run alone over the chunks the page's worker got, no chunk without a message, every
pitch in the graph unchanged:

| Browser, sound | values, all equal | furthest from its moment |
|---|---|---|
| Chrome, 44.1 kHz | 3,218 | 11.0 ms |
| Chrome, 48 kHz (AudioContext) | 1,948 | 1.3 ms |
| Firefox, 48 kHz | 3,242 | 1.3 ms |
| Firefox, 44.1 kHz | 3,246 | 10.6 ms |

**The earlier detector is as before.** `same-session.mjs` against 18477f2, 13 streams in 4 ways each, with the earlier detector chosen and with a network that cannot be loaded:
0 of 52 and 0 of 52 sessions differ, message for message. "Likely heard as" and its warning get the same input in every one.

**How late.** From the sound reaching the page to the graph, ms, Chrome, pulses at 120 and 180 Hz, two runs of a minute each:

| | network: median, 95 %, most | 18477f2: median, 95 %, most |
|---|---|---|
| a pitch (n 7,961 / 4,119) | 140, 160, 214 | 132, 143, 232 |
| the first after silence (n 28 / 28) | 126 and 135 (the two runs), most 335 | 128 and 132, most 147 |
| a step up (n 28 / 28) | 119 and 126, most 140 | 125 and 125, most 163 |
| a step down (n 28 / 28) | 120 and 127, most 148 | 119 and 122, most 143 |

So the two values of a step cost no time against the median and the early tip of the old display. One first pitch of 28 took 335 ms.

**CPU**, ms per second of sound by thread, Chrome, three interleaved runs each, median (range):

| Thread | panel off: 18477f2 | panel off: network | panel on: 18477f2 | panel on: network |
|---|---|---|---|---|
| pitch worker | 104 (99 to 104) | 126 (123 to 127) | 109 (82 to 113) | 117 (113 to 125) |
| page | 115 (112 to 116) | 129 (128 to 131) | 118 (92 to 132) | 120 (109 to 130) |
| resonance worker | 35 | 36 | 36 | 34 |
| formant worker | 9 | 9 | 10 | 9 |
| "Likely heard as" | - | - | 166 (113 to 169) | 141 (135 to 153) |
| together | 260 (258 to 266) | 300 (298 to 301) | 438 (321 to 462) | 415 (403 to 453) |
| GPU process | 173 | 211 | 164 | 199 |

The network costs 21 ms in its worker. The page and the GPU process pay 14 and 38 more, because the graph draws twice as many points (scripts on the page: 3 to 4 ms, one profile each). With the panel on the
runs differ by more than the network costs.

**Faults**, in both browsers. No file, a damaged one, no answer for 60 s, no SIMD, a network that fails again and again: the earlier detector draws all the time and Settings names the reason.
**Switching** the reader every 5 s, 12 times: to the earlier detector within 0.1 s, to the network within 1.1 s, no hole, never back in time.
**Mic off / Start** ten times: the network draws again 1.6 to 2.0 s after each start, one worker of each kind. **Ten minutes:** renderer 386 to 379 MB, page 6.0 to 6.1 MB, the values no later.

**Found on the way: a clock that loses time.** In Chrome's AudioContext path (the way in when there is no track processor; not what Chrome uses normally) the audio clock ran at about two thirds of
the speed from 30 s on, in every run and in 18477f2 as well: a third of the sound is lost. The earlier detector is drawn at "now", so there it did not show; the network's line fell
behind, up to 3 s in runs of 40 s, because the rule for a stopped clock wanted ten messages late by the same. Now the pitch message carries the capture's stamp and a clock that gets later and later
counts too: at most 0.42 s behind. The lost sound itself is an older fault and still there.

**The whole page.** `cue-strip-smoke.mjs` with the network drawing: 108 of 108 checks on the desktop, 102 of 102 on a phone's screen. `voice-gate-smoke.mjs`: 32 of 33, the one it misses (a voice detector's hop under 25 ms while it
catches up) 18477f2 misses too on this full PC, 36 against 27 to 32 ms. Both now choose the earlier detector where they test the voice gate.

## Other readouts in creak

Steadiness leaves uneven beats out, as 18477f2 set up for a network. In simulated creak it therefore shows a number in 17 % of the seconds for women (n 201) and 23 % for men (n 261), the
earlier detector 18 and 14 %; with the uneven beats it would be 46 and 64 %, and the median nearer to the truth's (women 1.35 against 1.48 semitones, men 1.21 against 1.30). In ordinary voice there is no difference.
Not changed here. HNR now also takes the frames of creak, whose values are close to ordinary voice (part C).

## The joined page: network B of the study's second round

The branch with this line, the rules for other voices, the new screens and the page exam, joined. Weights: network B of the study's second round, a finished run of 12,000 steps with the decoder its plan chose (jump 24, limit 3,
voice 2.5, offset .5, pull .5, and hum known to the notch left out). Also a stand-in: the study's last network is still to be trained, by the same recipe.

**Why B and not the first stand-in.** On the study's development sets (right = within a tenth; women / men):

| | first stand-in | B |
|---|---|---|
| selection score | 64.7 | 68.8 |
| guards that must hold, broken | 2 | 1 (light voice, women 81.22 % right, the bar 81.33) |
| sudden drops a minute, the plan's own count | 31.4 | 16.8 |
| real creak, doubled pulses: right (n 854 / 1,188) | 59.9 / 61.6 % | 71.1 / 72.1 % |
| ... an octave low | 18.3 / 22.4 % | 7.3 / 13.1 % |
| real creak, slow and uneven: right (n 1,045 / 1,326) | 36.3 / 44.7 % | 43.0 / 51.9 % |
| simulated slow fry: right | 70.7 / 72.9 % | 68.4 / 68.9 % |
| steady held notes: right | 88.4 / 60.9 % | **77.0 / 49.2 %** (the earlier detector 78.3 / 49.2) |
| hum under the voice: right | 97 / 96 % | 91 / 93 % |

The two last rows are the price of leaving hum out: a long, very even note looks like hum to the notch. Another network of that round scored 69.0, but broke three guards.

**In the app's own kernel**, over the 1,548 development recordings (510 minutes): score 68.7 against the study's 68.8 (90 % interval of the difference -0.6 to +0.2), 17.6 drops a minute, 21 ms of CPU per second of sound. Two of the
41 guards are missed: the one above, and the wrong values in men's ordinary voice (0.86 % against 0.56, 0.30 allowed).

**The whole page in the exam** (`scripts/live-check`, 19 scenes, headless Chrome, the PC 98 to 100 % busy; women / men; one run each):

| | the test page of December 16 (0c73907) | before these four parts (18477f2) | the joined page (99c575f) |
|---|---|---|---|
| goals met | 17 of 37 | 20 of 39 | 27 of 39 |
| real creak, doubled: right (n 239 / 191) | 5 / 27 % | 5 / 27 % | 72 / 84 % |
| real creak, slow: right (n 468 / 513) | 8 / 10 % | 8 / 4 % | 54 / 62 % |
| simulated doubled (n 1,801 / 1,438) | 17 / 25 % | 15 / 35 % | 85 / 86 % |
| simulated slow fry (n 1,061 / 1,125) | 0 / 3 % | 0 / 1 % | 71 / 81 % |
| an octave low in creak (n 3,569 / 3,267) | 18 / 8 % | 13 / 2 % | 4 / 3 % |
| nothing drawn in creak | 45 / 49 % | 66 / 68 % | 4 / 3 % |
| ordinary deep voice (n 2,148 / 5,957) | 91 / 91 % | 95 / 95 % | 99 / 97 % |
| ordinary light voice (n 6,259 / 2,045) | 93 / 96 % | 97 / 96 % | 99 / 100 % |
| speech through a cheap webcam (n 1,162 / 1,029) | 84 / 33 % | 76 / 27 % | 99 / 91 % |
| hum under the voice (n 457 / 470) | 30 / 77 % | 43 / 82 % | 100 / 99 % |
| "Waiting for voice" while somebody speaks | 5.2 / 7.7 % | 4.7 / 8.2 % | 0.2 / 0.2 % |
| the line comes after | 120 ms | 125 ms | 80 ms |
| start mark moves (100 = typical man to woman) | 214 % | 216 % | 0 % |
| sudden drops and back in creak, a minute | 5.2 / 6.2 | 4.4 / 1.8 | **13.1 / 6.2** |
| a video's voice at -18 dB drawn as the user's | 64 / 92 % | 50 / 88 % | **82 / 100 %** |
| line drawn in typing, a dog, a cleaner, s/min | 0.8 | 0.7 | **1.6** |
| page's main thread, ms per second of sound | 163 | 164 | 176 |
| pitch worker | 125 | 130 | 187 |

The scenes come from the development recordings on which the decoder was chosen, and are few: a check of the page, not a test of the network. Bold: worse than before. More drops, because creak where nothing was drawn before is drawn now.
The exam's rule for a number that goes dim was mended after the first scoring (it only saw opacity, the page dims by colour): 1.2 s after the voice, not 5.6; the goal of 1 s is missed either way, no goal changes and the two older pages score as before.
Also missed: the number within 0.5 s of a change of voice (13 / 13 %; middle 0.6 / 0.8 s; the rule that was to mend it missed its limits and is off), resonance halfway within 1.5 s (2.4 / 2.9 s), the guess within 1.5 s, line and number a
semitone apart (the number is a middle of 1.5 s, and below 50 Hz the marker stands at the graph's lower edge), over 150 Hz in a deep voice (4.9 / 0.2 s/min), wobble of one teacher's light voice (3.8 %, goal 3).

**Browsers.** Chrome and a separate Firefox, 24 checks each, all passed: Mic off / Start three times (pitch again after 1.9 to 2.2 s, one worker of each kind, none left after), "Save last minute" after Mic off (60.0 s, and 4.9 s after a short try),
a saved session in History. `cue-strip-smoke.mjs`: desktop 109 of 109, phone 103 of 103. `voice-gate-smoke.mjs`: 32 of 33, the same miss as before.

**The voice rules again, on B's line** (`scripts/voice-rules`, the same streams; the closed people not opened). `OWN_VOICE`, which is on: of its limits one is now missed, by a point: another voice at -18 dB after 20 s of the user, what gets through in the
worst tenth of the men 31.0 % against at most 30 (19.3 with the first stand-in; women 22.4; the middle 2.5 / 2.5; after 50 s of the user 8.3). Every limit about the user's own voice holds (80 practice sessions: nothing lost in the middle, 6.7 % in the worst one).
It passed its plan on the first stand-in and the plan's check belongs to the final network, so it stays on until then and nothing was tuned. The two rules that are off (the number's restart, the voice jump): in the first round again no candidate keeps the false alarms under the limits.

**Pictures** at 1280 x 800, 1920 x 1080 and 448 x 890, a creaky deep voice, a change, a light voice: beside the line lie short loose pieces, at the graph's lower edge (creak under 50 Hz), and an octave off (one to three in 15 s).

Not measured with B: parts A, B, E and G of the plan, and long real held notes in the page.

## With the finished weights

(2026-12-23: the page runs on trial with candidate 5 and the wait at a fall to half, [octave-wait-page-2026-12-23.md](octave-wait-page-2026-12-23.md); of this list only steps 1, 4 (`page-check.mjs`) and 8 are done with it.)

The plan for this round is part A and B as above and G of the plan (amendment 3); no recording with the finished weights before a change to it is committed.

1. Pack the file (`scripts/net-kernel/pack_pitch.py`), put it into `public/pitch-net/`, name, size and sha256 into `src/pitch-net/model.js`; `check_pitch.mjs`.
2. The line and part A, over the study's development list:
   `node scripts/pitch-net/live/record.mjs --list=$DEV --out=$OUT/log --shard=0/2` (and 1/2), `python scripts/pitch-net/live/accuracy.py $DEV $OUT/log`, `python scripts/pitch-net/live/voice_gate.py $DEV $OUT/log`. Same rule: of the candidates that
   pass, the one with the smallest false line, if it takes away a fifth of G1's; else G1.
3. (Its scripts and the second worker were taken out on 2026-12-24.) Part B: `python scripts/pitch-net/live/join.py $DEV $OUT/join`; `record.mjs --list=$OUT/join/join.json --out=$OUT/log`; `resonance.mjs` over both lists with `--arms=H0,F1`;
   `python scripts/pitch-net/live/resonance.py $DEV $OUT/join/join.json $OUT/res`. If F1 holds amendment 2's bars: `CREAK_RESONANCE = true` in `src/audio/pitchPost.js`.
4. `node scripts/live-timing/full-computer.mjs --net=<ms a chunk>` only if the network costs more than 0.45 ms; `scripts/pitch-net/page-check.mjs` in both browsers.
5. Very even held notes: a hole of more than 1 s in the `held` streams (7 of 120 today), and in the singing ones (none).
6. Part G: `python scripts/pitch-net/live/extra.py <ALLSSTAR json> <esc50.zip> $OUT/extra`; `record.mjs --list=$OUT/extra/extra.json --out=$OUT/log`;
   `node scripts/pitch-net/live/flags.mjs --list=$OUT/extra/extra.json --log=$OUT/log --drawn=$OUT/drawn`; `python scripts/pitch-net/live/marked_creak.py $OUT/extra/extra.json $OUT/log $OUT/drawn` (G1);
   `accuracy.py`, the rows `simulated_mics` and `mics_real` (G2); `voice_gate.py $DEV,$OUT/extra/extra.json $OUT/log` (G3, part A with the five sounds). A miss in G1 or G2 goes back to the study.
7. Part E again: `flags.mjs --list=$DEV --log=$OUT/log`.
8. The fault named in `src/utils/buildInfo.js` (now: holes, or an octave low).
