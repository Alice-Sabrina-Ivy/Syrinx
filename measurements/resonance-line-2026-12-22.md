# One resonance line, drawn by the trained network (2026-12-22)

Plan with limits and rules of choice, committed before any candidate was scored: [resonance-line-prereg-2026-12-22.md](resonance-line-prereg-2026-12-22.md). "Before" below = commit 79c2ebe. Public recordings only; closed sets stayed closed, so nothing here is confirmed on fresh voices.
Commands: [scripts/resonance-line/README.md](../scripts/resonance-line/README.md).

**Later the same day** two independent checks of this page found faults in the row beside the line (words, marker, start) and in what is said below about rule E. What was changed, with the new numbers: [resonance-row-2026-12-22.md](resonance-row-2026-12-22.md). Rules A and B stand; **rule E below is no longer the page's**; the reading after a pause
and the end of the line are changed. The exam, the cost and the other checks below are those of the page as it was first built.

**The weights are a stand-in** (N3 of the study's third round). They read a higher pitch a little brighter, and are not the ones to be shown to anybody. The numbers below are for N3; the page takes another file of the same shape without a change of code, and the README lists what is measured again then.

"%" = 100 ln of the formant position. One step of the page's scale (typical man to typical woman) is 18.0 % for N3 and 14.6 % for the shipped reading. Women / men throughout.

## What is on the page now

- One resonance line everywhere: the network's while it runs, the shipped reading when it cannot (no SIMD, no file, a damaged one, too slow, crashed, silent for 3 s) or when Settings → Experimental → "Resonance reader" says so. The change is a break; nothing of one is drawn on the scale of the other. The amber test line, its switch and its speed choice are gone.
- The value is dim and the line stops while the network is not sure, while no moment of the user's voice counted for 0.65 s, or after 0.5 s of voice that does not count.
- "Likely heard as", its pitch-only warning and the hold of the row keep the shipped worker's own posts. In the real hook, with the same messages, their inputs are the same with either reader (`tests/resonance-net/lifecycle-test.js`).

## Is it the network that was judged?

| | result |
|---|---|
| the app's kernel against the float network, 1,800 steps | the surer half: median 0.011 %, worst 0.070 % |
| `readout.js` against the study's `readout.py`, 12 streams, 24,000 steps | the same to 3e-16; shown differs in 0 |
| the real worker against the replay used for all scores below, 6 recordings, 3,900 posts | the same, bit by bit |
| the bench's streams through the page's whole chain at 48 kHz: `live`, 12 streams, 12,000 posts | median 0.02 %, 95 in 100 under 0.19 %, worst 3.1 %; shown differs in 0.2 % of posts, the gate in 2.0 % of steps |
| the same, `switches`, 6 streams, 6,000 posts | median 0.03 %, 95 in 100 under 0.26 %, worst 7.8 %; 0.2 %, 2.1 % |

Two of the twelve `live` streams (a made-up webcam, a very soft voice at 0 dB) never show a value in 40 s, on the bench and on the page alike.

## Creak: the bars set in the plan are met

| | n | as of now, network | ordinary voice | off by, median person / largest | as of now, shipped line | ordinary voice | off by, median / largest |
|---|---|---|---|---|---|---|---|
| simulated creak, women | 10 | 100 % | 100 | 0.1 / 0.7 % | 63.9 % | 96.8 | 0.4 / 2.5 % |
| simulated creak, men | 14 | 99.5 | 99.7 | 0.7 / 2.5 | 32.0 | 95.3 | 3.3 / 34.9 |
| real creak, women | 8 | 99.6 | 98.8 | 1.3 / 3.2 | 80.3 | 86.1 | 1.1 / 5.0 |
| real creak, men | 12 | 99.5 | 96.3 | 1.6 / 3.2 | 73.4 | 85.9 | 4.8 / 21.1 |

"As of now" is a share of the time in which a voice is heard. In real creak the ordinary sentences have other words, so that comparison is looser. The simulation is the one the network was trained with; the real creak is not.

## The rules of the page

- **A, a value that has become old:** 0.5 s. Time lost in one's own voice 0.04 / 0.16 % in creak, 0 elsewhere. After the voice becomes 14 dB softer the value stands as of now for 1.23 / 0.90 s more (middle; one woman and one man much longer: 22 and 5.5 s, because their softer voice still counts at times), at 18 dB 0.68 / 0.68 s. Without
  the 0.65 s it would stand for up to 22 s.
- **B, broken samples:** a sample beyond twice full scale is 0. After 1 or 100 samples of NaN, infinity, 30 or a million the value is within 1 % of the undisturbed run after a second in 36 of 36 places. The first form (limit to full scale) failed in 28 of 36.
- **C, whisper: every candidate failed, so there is no rule.** A whisper is shown as if it were a voice for 88 / 91 % of the time (19 women, 20 men). Asking for a pitch within the last second brings that to 66 / 52 % (limit 10 %), because the pitch network finds a pitch in many whispers, and costs speech and creak almost nothing.
- **D, held vowels:** the shipped worker's verdict dims 0.0 % of reading, styles and creak: kept.
- **E, "brighter / darker than your start":** from 3.5 % on, after 2 s, against the mean of the 5 s before the button.

| 40 women, 40 men | network | shipped line, today's rule |
|---|---|---|
| unchanged voice: wrong words | 9.1 / 8.5 % of the time | 22.5 / 23.6 % |
| changes of the words a minute | 1.4 / 1.4 | 5.6 / 5.2 |
| right words after a change of 6 % | 77.1 / 74.6 % | 69.0 / 66.3 % |
| right words after a change of 12 % | 97.9 / 97.1 %, first after 2.9 s | 90.6 / 84.6 %, first after 3.6 s |

  **Corrected by the check:** these voices were also the ones the rule was chosen on. On 33 women and 33 men who were not, the words are wrong 15.1 / 8.8 % of the time (the limit was 10: failed for women). "97.9 / 97.1 %" counts only from 3 s after the change on; and back at the start the words need about 6 s until they stay right.
- **F, "catching up":** not needed for this line: half of the way after a change of voice in 0.71 / 0.88 s (upper quartile 1.26 / 1.27 s; n 28 / 28), the shipped line 3.0–3.6 s.

**The first value** comes 0.5 / 0.3 s (slowest tenth 1.0 / 0.9 s) after the voice begins (reading, 40 / 40). The shipped line waits until the phone-quality detector has decided, about 4.5 s. The network's value does not wait for it: on a phone-quality microphone it stands for those seconds, then the notice comes. That is a choice of this branch, not a measured rule.

## Is it calm?

| unchanged voice, reading, 40 / 40 | network | shipped |
|---|---|---|
| spread of the value, steps of the scale | 0.09 / 0.10 | 0.11 / 0.12 |
| way of the line, steps a minute | 6.6 / 7.6 | 2.8 / 3.2 |
| turns of 0.1 step or more, a minute | 15.9 / 17.0 | 6.2 / 7.9 |

It strays no further than today's line and moves about twice as much inside that band: smaller, quicker ripples. Nothing was smoothed to hide it; a slower line would lose the quick following.

## What it cannot read

- **Thin, soft, light voices: nothing at all.** The exam's four simulated ones (`soft-light`, 54 s, 2 women and 2 men) never got a value; the network's stated error stays at 9–42 %, it shows from 4.3 % down. The shipped line was live there all the time (whether it was right is not known). Of 160 acted voices of 40 real people, 6 had spoken for
  more than 5 s before the first value and 2 of them never got one; of 80 readers none. The row told such a voice "keep talking…" for as long as it spoke; now, after 5 s of it, it says so ("too quiet or unclear to read" in the first form, "too quiet to read" or "can't be read right now" today). This is what the final weights have to do better: a light voice is what this page is for.
- **A higher pitch reads a little brighter** (the study's finding), **a whisper is read** (rule C), and a video's voice nearly as loud as the user's is read as the user's (exam: a value stands 76 / 50 % of the time in a video alone; before 95 / 98 %).
- **A light voice much softer than the user's deep one** (the check's measurement): 14 dB softer, only 39 / 29 % of its first 18 s are read (shipped reading 38 / 33 %). The page takes a voice that is much softer than the user's for somebody else's, until it has gone on for a while.
- **A video becomes the user's voice after about 20 s** (the check's measurement, 40 streams of 10 people): the marker is live 48 / 57 % of the time at 14 dB under the user, 96 / 89 % at 10 dB, 14 / 21 % at 18 dB. It is the same rule from the other side: both would need to know whose voice it is.

## Cost

CPU time per second of sound, by thread (`scripts/main-thread/mt-cpu.mjs`, 1280 × 800, guess panel on, 20 s after 20 s; 3 rounds × a woman and a man, the two pages in turn; the PC was busy with other work, so the ranges are wide):

| ms | before, middle (range) | now | difference in pairs, middle (range) |
|---|---|---|---|
| main thread | 162 (115–182) | 185 (130–215) | +21 (−22 to +43) |
| pitch worker | 127 (103–138) | 126 (106–143) | 0 (−23 to +20) |
| resonance network | – | 30 (26–33) | +30 (+26 to +33) |
| shipped resonance worker | 35 (26–37) | 32 (29–41) | 0 (−6 to +5) |
| "Likely heard as" | 159 (129–180) | 158 (129–190) | +2 (−41 to +38) |
| all of the page's threads | 497 (382–545) | 543 (431–633) | +51 (−69 to +140) |

The main thread is 13 % up in the middle (limit of the desktop plan: 15 %), with pairs from −14 to +28 %; the exam's own single run says 153 and 153. The download grows by 2.5 MB, once.

**How late:** a post of the network describes sound that left the capture 7 ms before (middle; 95 in 100 under 29 ms, n 749), one comes every 40–50 ms, and it is drawn on the next frame. The newest point of the line is 18 ms old on the graph's own axis (before: 61 ms). What the user notices is the reading's own memory: half-way after a change of voice
in 0.9–1.3 s on the page (before 3.0 s).

**Keeping the shipped worker** costs those 32 ms a second. It is still needed for: the pitch-only warning (its limits were measured on this reading's `u`, `uPlain` and start), "phone-quality audio" (its detector sits in that engine), "needs running speech" (the utterance gate with the engine's own envelopes), the row's K4 hold, and the
fallback. To drop it, the warning would have to be measured again with the network's value (false alarms and catches on fresh readers, as in `heard-as-pitch-only-warning-2026-10-07.md`), the two detectors moved and shown to be the same, and the fallback started only when it is needed (then the first seconds after a failure have no line).

**When the PC is full:** the network of the resonance gives way first, then the pitch network, the voice detector never (`tests/audio/load-control-test.js`, simulated); while it pauses the shipped reading draws. Not tried on the page with a truly full PC.

## The page exam

`scripts/live-check`, all 19 scenes, the same hour: before (79c2ebe) with the PC 57–84 % busy, now 76–92 %. 27 and 29 of 37 goals. In a cell: women \| men \| teachers. Pitch rows differ only by chance: nothing of the pitch line was changed, and its drops in creak vary this much between two plays of one page.

| | goal | before: women / men / teachers | now: women / men / teachers | |
|---|---|---|---|---|
| right, real creak, doubled pulses (%) | at least 60 | 68.2 \| 81.7 \| – | 69.9 \| 78.5 \| – | pass |
| right, real creak, slow and irregular (%) | at least 55 | 50.2 \| 58.9 \| – | 48.5 \| 55.9 \| – | **fail** |
| right, simulated creak, doubled (%) | at least 75 | 85.2 \| 86.9 \| – | 84.8 \| 86.2 \| – | pass |
| right, simulated creak, slow fry (%) | at least 65 | 67.1 \| 75 \| – | 69.9 \| 75.5 \| – | pass |
| right, ordinary deep voice (%) | at least 90 | 98.6 \| 97.3 \| 99.6 | 98.6 \| 96.4 \| 99.6 | pass |
| right, ordinary light voice (%) | at least 90 | 99.5 \| 99.5 \| 96.7 | 99.4 \| 99.4 \| 96.7 | pass |
| right, thin and soft light voice (%) | at least 90 | 99.7 \| 98.3 \| – | 99.5 \| 98.2 \| – | pass |
| an octave low, creaky moments (%) | at most 5 | 3.95 \| 1.99 \| – | 4.01 \| 2.3 \| – | pass |
| an octave low, ordinary voice (%) | at most 5 | 0.05 \| 0.19 \| 0 | 0.05 \| 0.15 \| 0 | pass |
| an octave high, creaky moments (%) |  | 5.41 \| 3.37 \| – | 4.46 \| 3 \| – |  |
| elsewhere, creaky moments (%) |  | 12.7 \| 12.8 \| – | 13.2 \| 14 \| – |  |
| nothing drawn, ordinary voice (%) |  | 0.23 \| 0.14 \| 0.05 | 0.23 \| 0.12 \| 0.05 |  |
| nothing drawn, creaky moments (%) | at most 5 more than in ordinary voice | 3.78 \| 3.7 \| – | 3.7 \| 3.4 \| – | pass |
| over 150 Hz while the voice is under 130 (s/min) | 0 | 4.71 \| 0.13 \| 0.04 | 4.79 \| 0.16 \| 0.04 | **fail** |
| sudden drops and back, creaky voice (/min) | at most 2 | 13.1 \| 7.13 \| – | 17.4 \| 8.02 \| – | **fail** |
| sudden drops and back, ordinary voice (/min) | at most 2 | 1.43 \| 0 \| 0 | 1.43 \| 0 \| 0 | pass |
| jumps the voice did not make, creaky / ordinary (/min) |  | 93.3 / 5.7 \| 60.6 / 20.2 \| – / 6.3 | 91.5 / 5.7 \| 57.9 / 21.7 \| – / 6.3 |  |
| holes, creaky / ordinary (/min) |  | 14.8 / 2.1 \| 12.5 / 0 \| – / 7.9 | 14.8 / 2.1 \| 9.8 / 0 \| – / 7.9 |  |
| right, cheap webcam: ordinary / creaky (%) |  | 99.1 / 70 \| 90.7 / 72.7 \| – | 99.1 / 69.5 \| 92.4 / 73.6 \| – |  |
| right, held notes, steps and slides (%) | at least 90 | 100 \| 100 \| – all 100 | 100 \| 100 \| – all 100 | pass |
| right, hum under the voice (%) |  | 100 \| 98.7 \| – | 100 \| 98.9 \| – |  |
| "Waiting for voice" while somebody speaks (%) | 0 | 0.21 \| 0.27 \| 0 | 0.07 \| 0.13 \| 0 | pass |
| number right within 0.5 s (%) | at least 90 | 25 \| 12.5 \| 0 | 12.5 \| 12.5 \| 16.7 | **fail** |
| number right after (middle / slowest) (s) |  | 0.61 / 0.86 s \| 0.72 / 1.06 s \| 0.74 / 1.08 s | 0.57 / 0.86 s \| 0.69 / 1.00 s \| 0.81 / 1.06 s |  |
| line right after (middle / slowest) (s) |  | 0 / 0.29 s \| 0 / 0.10 s \| 0 / 0 s | 0 / 0.29 s \| 0 / 0.10 s \| 0 / 0 s |  |
| resonance halfway after (middle) (s) | at most 1.5 | 2.95 \| 3.01 \| 2.95 | 1.3 \| 0.85 \| 1.12 | **fail** → pass |
| resonance halfway (slowest) (s) |  | 4.8 \| 5.7 \| 3.69 | 2.5 \| 2.69 \| 1.53 |  |
| guess no longer tells the old voice within 1.5 s (%) | at least 80 | 100 \| 100 \| 100 | 100 \| 100 \| 100 | pass |
| guess tells the old voice for (middle / longest) (s) |  | 0.24 / 0.47 s \| 0.69 / 0.76 s \| 0.69 / 0.76 s | 0.37 / 0.47 s \| 0.73 / 0.95 s \| 0.67 / 0.73 s |  |
| first point of the line after a pause (middle) (s) | at most 0.2 | 0.11 \| 0.1 \| 0.1 | 0.11 \| 0.1 \| 0.11 | pass |
| live in the light voice (%) | at least 50, or the page says why not | 65.8 \| 77 \| 68 | 76.8 \| 53.4 \| 95 | pass |
| live in the deep voice (%) |  | 55 \| 56.5 \| 56.6 | 96.7 \| 94.5 \| 95.5 |  |
| live in the creaky voice (%) |  | 67.7 \| 60.1 \| – | 95.9 \| 95.5 \| – |  |
| wobble in one light voice (%) | at most 3 | 1.31 \| 1.18 \| 3.43 | 1.28 \| 1.51 \| 1.23 | **fail** → pass |
| wobble in one deep or creaky voice (%) | at most 3 | 1.55 \| 2.07 \| 2.49 | 1.4 \| 1.35 \| 1 | pass |
| swings there and back (over half of man to woman), light voice | 0 | 0 \| 0 \| 0 | 0 \| 0 \| 0 | pass |
| resonance lines in one graph | 1 | 1 | 1 | pass |
| line end, number, marker over 1 semitone apart for over 0.5 s (%) | 0 | 33.9 \| 42.1 \| 32.6 | 34.1 \| 44.3 \| 36.8 | **fail** |
| the longest such time (s) |  | 3.45 \| 5.1 \| 1.9 | 4.1 \| 5 \| 1.9 |  |
| line drawn in a silent room (s/min) | 0 | 0.03 | 0.04 | pass |
| line drawn in noise (typing, knocks, cleaner, storm, dog) (s/min) | 0 | 1.58 | 1.64 | **fail** |
| line drawn in hum (s/min) | 0 | 0.17 | 0.21 | pass |
| line drawn in music without singing (s/min) | 0 | 0 | 0 | pass |
| line drawn in whisper (s/min) | 0 | 0 | 0 | pass |
| after the voice: number at full strength (s) | at most 1 | 1.29 | 1.25 | **fail** |
| after the voice: its judging word (s) | at most 1 | 0 | 0 | pass |
| after the voice: resonance line goes on (s) | at most 1 | 0.97 | 0.55 | pass |
| after the voice: dimmed number / dimmed resonance marker (s) |  | 5.64 s / 5.64 s | 5.60 s / 5.60 s |  |
| after the voice: the guess stays (s) |  | 5.89 | 5.8 |  |
| a video's voice drawn as the user's, -18 dB (%) | at most 10 | 82.4 \| 100 \| – | 78.1 \| 100 \| – | **fail** |
| a video's voice drawn as the user's, -14 dB (%) |  | 97.5 \| 100 \| – | 97.8 \| 100 \| – |  |
| a video's voice drawn as the user's, -10 dB (%) |  | 98.4 \| 100 \| – | 98.4 \| 100 \| – |  |
| a video alone, all levels: a number / resonance / a guess stands (%) |  | 97.0 / 95.2 / 85.7 \| 97.6 / 97.6 / 100 \| – | 93.5 / 76.3 / 81.7 \| 97.6 / 50 / 100 \| – |  |
| speaking over a video: right (%) |  | 97.5 \| 96.6 \| – | 96.8 \| 96.5 \| – |  |
| speaking over a video: the video's pitch (%) |  | 5.13 \| 4.92 \| – | 5.41 \| 4.92 \| – |  |
| errors | 0 | 0 | 0 | pass |
| workers, microphone, sound still on after Mic off | 0 | 0 | 0 | pass |
| other hosts than the models' asked | 0 | 0 | 0 | pass |
| the line lies late by (ms) |  | 80 | 80 |  |
| main thread, per second of sound (ms) |  | 153 | 153 |  |
| net-worker (the resonance network), per second of sound (ms) |  | – | 29.2 |  |
| gender-worker, per second of sound (ms) |  | 159 | 195 |  |
| pitch-worker, per second of sound (ms) |  | 134 | 152 |  |
| resonance-worker, per second of sound (ms) |  | 27.5 | 31.2 |  |
| dsp-worker, per second of sound (ms) |  | 10.4 | 11.8 |  |

The two goals won are the resonance's: half-way after a change, and the wobble in the teachers' light voice. One number is worse: live in men's light voice 77 → 53 %, all of it the two thin soft voices above. The exam ran on the page as it was before three changes of words and one of a trail (a voice that cannot be read, a held vowel without a voice, the version line, no streak beside the phone notice); three scenes played again on the finished page (`teachers`, `quiet`, `soft-light`) show them and the
same numbers (half-way 1.07 s, live 97 / 96 % in the teachers' voices).

## Other checks on the built page

- **Ways back** (`scripts/resonance-line/page-check.mjs`, Chrome 159 and a separate Firefox): no file, a damaged one, no answer for a minute, no SIMD, a network that keeps failing, a worker that falls silent: each time the shipped reading draws, Settings says why, no uncaught error. The reader changed 8 (Firefox 4) times: the network draws again after 0.2–3.7 s,
  one worker of each kind. Mic off and Start 8 (4) times: the first value 1.1–1.3 s (1.3–2.2 s) after Start, no worker left.
- **`cue-strip-smoke.mjs`**, five window sizes in both layouts: all checks pass but one in two of the ten runs, a button's hit area ("Set start" in short landscape, steadiness at 360 px in "Two meters": 42 px instead of 44). The page before fails the same two in the same way. With the earlier reading chosen (desktop): 110 of 110.
- **`voice-gate-smoke.mjs`:** 32 of 33. The one that fails is a time limit in the pitch worker (25 ms a hop while it catches up after its model has loaded): 27–34 ms in five runs on the full PC, 24 and 25 ms in two runs of the page before in the same hour. The worker's file is the same, byte by byte, so it is the PC. The smoke now asks for the earlier reading, because
  its checks are about that one's hints; with the network the row stays empty in the noise that the earlier reading took for a voice with the gate off.
- The files of the pitch, DSP, resonance and "Likely heard as" workers are the same, byte by byte, in both builds.
- Unit scripts 116 of 116, lint and build clean.

## Not checked

A real microphone and the user's own voice; phones; Safari; a truly full PC with the page's own order of giving way; whether a reading is *right* in the exam's scenes (no truth there); fresh voices for the rules chosen here.
