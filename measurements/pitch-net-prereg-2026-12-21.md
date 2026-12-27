# Plan: a small network for the live pitch line, in and out of vocal fry (2026-12-21)

Written before any network of this study was trained or scored. This is the second version: a review of the first (commit eaeec4d), the same day and
also before any training, found bars that a broken line could pass. What changed is listed at the end.
*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed. The path of `score.py` was put right.)*

**User decision, 2026-12-21:** the pitch graph shows the real pitch in and out of vocal fry; fry must not break anything. So: one line, the rate at which the vocal folds close. In ordinary voice
that is the usual pitch. In period doubling (every second closure weak) the line stays at the full rate. In single-pulse fry it goes down to the slow rate. No gap and no special mode because of
fry, never the ringing of a formant, never a jump to a multiple. It must look like a line: jumps count as much as right values.

**Two closures close together.** Two closures count as one pulse when the second follows within 7 ms and within 0.55 of the intervals around it (a double pulse: the line shows the rate of the pairs). Otherwise each
counts. The laryngograph truth and the creak simulator both work this way.

## Why a network

Real creak with laryngograph truth, development half (AVID, 12 men and 8 women; frames of 10 ms, no speaker counts for more than 100 per cell), scored by `scripts/pitch/net/score.py`. SwiftF0, RMVPE and FCPE are shown only where the truth
has voice; they look at sound from after the moment. "Look" and "step" are explained under Scores: 0 = as calm as the truth itself.

| | right (within 10 %) | half | ringing | none | look, a minute | step, semitones | follow |
|---|---|---|---|---|---|---|---|
| **men, doubled** (n 1,188) | | | | | | | |
| truth, one value per 25 / 12.5 ms | 92 / 97 | 0 | 0 | 2 / 1 | 0 | 0 | |
| this branch's worker | 14 | 47 | 0 | 18 | 183 | +1.2 | |
| SwiftF0 / RMVPE / FCPE | 31 / 37 / 29 | 38 / 32 / 43 | 1 / 0 / 0 | 2 | 192 / 169 / 156 | +2.1 / 2.2 / 1.5 | |
| **women, doubled** (n 854) | | | | | | | |
| truth, 25 / 12.5 ms | 83 / 93 | 0 | 0 | 2 / 0 | 0 | 0 | |
| worker | 11 | 55 | 1 | 4 | 196 | +0.7 | |
| SwiftF0 / RMVPE / FCPE | 29 / 12 / 9 | 32 / 54 / 61 | 2 / 2 / 1 | 2 | 122 / 149 / 70 | +1.5 / 0.6 / 0.0 | |
| **men, slow and irregular** (n 1,326) | | | | | | | |
| truth, 25 / 12.5 ms | 96 (88) / 99 (98) | 0 | 1 / 0 | 2 / 1 | 0 | 0 | .96 / .99 |
| worker | 21 (13) | 4 | 10 | 55 | 77 | +0.2 | -.22 |
| SwiftF0 / RMVPE / FCPE | 32 (20) / 38 (23) / 42 (27) | 8 / 7 / 5 | 30 / 23 / 21 | 2 | 122 / 35 / 23 | +3.0 / 0.6 / 0.5 | -.36 / -.19 / -.14 |
| told the kind of creak, then a constant | **76** (39) | 0 | 5 | 2 | 15 | -0.6 | .17 |
| **women, slow and irregular** (n 1,045) | | | | | | | |
| truth, 25 / 12.5 ms | 92 (82) / 97 (93) | 0 | 2 / 0 | 2 / 1 | 0 | 0 | .88 / .97 |
| worker | 20 (14) | 1 | 25 | 46 | 72 | +1.2 | -.61 |
| SwiftF0 / RMVPE / FCPE | 29 (17) / 28 (18) / 33 (19) | 1 | 47 / 47 / 38 | 2 | 25 / 3 / 0 | +3.0 / 1.9 / 0.9 | -.49 / -.31 / -.31 |
| told the kind of creak, then a constant | **68** (42) | 0 | 8 | 2 | 29 | +0.1 | .06 |

- No tracker follows slow creak: where the pulses speed up, the trackers' values go down (follow is negative for all of them).
- **"Right within 20 %" alone proves nothing in slow creak.** A line that is told which kind of creak it is and then shows a constant (men 50 Hz slow, 64 Hz slow and irregular, 0.6 x the speaker's usual rate irregular; women 45, 64, 0.4 x;
  constants fitted on these same frames) is right in 76 / 68 %. Only "within 10 %" and "follow" show that it hears nothing. It is in every table from here on.
- Two values per 25 ms instead of one raise what a perfect line can score by 6 to 10 points in doubled voice.

## Measured first (truth only, no detector)

- **How slow real creak is.** In the creakiest sentences of 26 men and 24 women, 15.2 / 9.2 % of the creak time lies under 50 Hz (2.4 / 1.3 % of all voiced time), 5.0 / 3.6 % under 40 Hz, 0.7 / 0.6 % under 30 Hz
  (n 7,506 / 6,337 frames of 10 ms). Stretches under 50 Hz last 60-70 ms (median), 160 ms at most. **So the network posts down to 30 Hz.** The chart may keep its 50 Hz edge if it draws such values on the edge instead of
  leaving a gap; the number shows the real value.
- **How much delay is needed.** A perfect pulse finder that knows the closures up to L ms after the moment, within 20 % in slow creak, men / women: L 0: 45 / 40 %, 20: 75 / 66, 40: 91 / 83,
  65: 97 / 90, 90: 97 / 91. **So the final value uses all of the allowed 90 ms** (77.5 ms for the value in between).
- **Doubled voice against single pulses.** With the strong pulses at the same rate, small classifiers on one moment are right in 73-79 % (chance 50 %; 8,594 simulated frames of other readers) and 73-78 % (1,124 real frames).
  The voice before a creak run decides it for women and not for men: against the 250 ms before, the strong pulses of a doubled run lie 1.09 octaves lower and slow runs 1.92 in women (338 and 126 runs, AUC .92), but 1.07 and 1.05 in men
  (325 and 257 runs, AUC .51). **So the base network gets the pulses' fine timing as an input**, and men's doubled and slow creak are reported on their own everywhere.
- **The voice detector is not the cause of today's gaps:** on the real creak looked at it says "no voice" in 0-1 % of the frames.
- **Today's display rules are.** The truth itself, sent through this branch's median of three, 400 ms hold and paint gate: in slow and irregular creak 56 % (men, n 531 values) and 38 % (women, n 420) of the values are drawn,
  39 and 20 % drawn and right; in doubled voice 74 and 60 % drawn and right; in ordinary voice 78 and 74 %.
- **The truth was checked where it looked an octave high:** 91 frames of four held-out men lie over 1.35 x the speaker's usual rate. In all 11 of the 14 stretches viewed each counted closure is a separate contact in the laryngograph trace. No correction.
- **What the simulator's labels contain.** In 7.0 % of its doubled frames (n 25,050) the weak pulse is under a fifth of the strong one. Such a sound does not contain the labelled rate; those frames get no pitch weight in training and a row of their own in tests.

## The network

Causal, one step per 25 ms of 16 kHz sound, about 1.6 M weights (int8 in the browser). Input per step: two spectra (128 and 48 ms) and four autocorrelations (128 ms whitened, 80 ms, 48 ms, and of the envelope above 700 Hz) on one
logarithmic pitch axis, 30-942 Hz, 36 steps per octave, stacked at the partials and half partials of every candidate pitch; band levels; the level of four bands every 2.5 ms. Small convolutions along the pitch axis (16, 24, 32, 48
channels), then five gated blocks with a memory of 3 s. Output for five moments, 90, 77.5, 65, 52.5 and 40 ms before the newest sound: a probability per pitch and one for voice. The decoder finds the best path and posts **two values per
step, for the sound 90 and 77.5 ms ago**; so the look-ahead is at most 90 ms and the decoder adds none. A right pitch in periodic sound is refined on the autocorrelation. Above 400 Hz it is posted as unvoiced, as today.

**CPU, measured with random weights in the int8 kernel** (Node, one thread, development PC at 91-97 % load, two runs, process CPU time per second of sound): this shape 12.2 and 13.3 ms; the first version's wider stem (24, 32, 48, 64) 17.9 and 26.5; the learned resonance network
in the same runs 8.3 and 10.7. The same C code with 32-bit weights gives PyTorch's output to five decimals; int8 changes scores by at most 0.022. The features are not in C yet: their Fourier transforms take 7 ms in the repo's JavaScript.

## What is drawn

A line made by a decoder needs no second opinion. For the network's posts the display uses **no median, no 400 ms hold and no paint gate**: every posted value is drawn, neighbouring values are joined whatever the step between them (a step down into fry is real), and
only a missing value is a gap. Values of 30-50 Hz are drawn on the chart's bottom edge. A test sends the truth through the display code: at least 90 % of the values must be drawn, unchanged, in every creak cell. These rules are frozen
together with the network, and the outcome is decided on the drawn line. If the worker's detector runs instead (fallback), its display rules stay as they are.

## Baselines, all in the same scorer

1. The pitch worker of this branch, unchanged, with its voice detector; as posted and as drawn today.
2. SwiftF0 and RMVPE with the decoder of this study (their outputs per pitch, the same decoder settings to choose from, the same voice detector). Both use more sound after the moment than a live line may.
3. A flat line at each recording's own median rate, and the line that is told the kind of creak (constants above, never fitted again). These two are no detectors: they are printed, and a network must beat them where the outcome says so.

Their results on the development sets, and the truth's own scores, are added here (amendment 1) before the first network is scored.

## Data

**Training:** LibriSpeech (CC BY 4.0), Common Voice 22 English (CC0), Samromur (CC BY 4.0), CMU ARCTIC speakers bdl and jmk with laryngograph (free for any use); real noise and music without singing from MUSAN, only files whose own licence is
public domain, CC0 or CC BY, and none that is also in ESC-50; creak, held notes, voice switches, hum and bad microphones are made by simulators. No reader of a test set below is in it, and nothing else is trained on.

**Development** (used as often as needed; every scoring is counted in the results note):

| set | what | truth |
|---|---|---|
| real creak, development half | AVID, 12 men and 8 women with creak, 20 and 14 with ordinary sentences | laryngograph |
| real sustained fry | VocalSet "vocal fry", singers male1 and male4; Saarbruecken voice database, part "Diplophonie" (5 speakers; closures that alternate) | two pulse pickers that agree within 8 % (an octave doubt remains); laryngograph |
| simulated creak | LibriSpeech dev-clean readers: the three existing lists, and new ones with as many women as men (sustained doubled, sustained fry), clean and through bad microphones | known pulses |
| second creak maker | written apart from the simulator and never used in training: natural recordings with every second period weakened, and natural periods spaced out | known periods |
| ordinary speech | dev-clean, 20 women and 20 men, each also cut 12 ms later | Praat AC and CC where they agree within 5 % |
| bad microphones | 34 voices x 14 kinds: simulated webcam with noise suppression (three strengths), suppressors, gates, codec, low cut, gain control, and four real suppression programs | the clean recording's |
| bad microphones, as recorded | 20 women and 20 men of Common Voice and Samromur kept out of training, with a weak first partial or hard noise gates | Praat where its methods agree; the look score everywhere |
| lowest register | 14 men lowered to 72 Hz, 20 EARS men in a low voice | Praat |
| light voice | 10 women and 10 men at 160-330 Hz with a flute-like source, soft, over room noise; EARS high voices as they are | the clean recording's |
| soft ordinary voice | 80-130 and 165-220 Hz, 10 to 20 dB softer over the same room noise | the clean recording's |
| speech in noise and hum | rumble, room and real machines at 10 and 5 dB; hum and fan lines 20, 10 and 0 dB under the voice; 10 women, 10 men | the clean recording's |
| other sound | a second talker 10 and 20 dB under the voice; music 15 dB under it; music alone; whisper | the main voice's; none |
| no voice | ESC-50 folds 1-4 without human sounds in five groups (animals, engines, alarms and bells, weather and water, household), coloured noise, hum and fans alone (30 s each) | none |
| held notes | 120 runs of the held-note suite (scripts/notch-adversarial), up to 30 s | synthetic |
| singing, above 400 Hz | vocadito; 10 women raised to 420-800 Hz | annotation / known shift |
| voice switches | a deep and a high voice in turn every 3 s; one speaker in ordinary voice moving 0.8-1.2 octaves up and down with gaps of 0-400 ms; clean and through the webcam | Praat |

**Confirmation, closed until one final network, its decoder and the display rules are frozen; scored once:**

1. Real creak, held-out half: ARCTIC slt, AVID held-out speakers, PTDB-TUG: 12 men, 16 women, and their ordinary sentences (with FDA). Known trackers and small test networks of an earlier study have been
   run on it; nothing here was chosen by it. PTDB-TUG and FDA are not used in this study's development at all (the worker was tuned on them in earlier studies).
2. Real sustained fry: VocalSet male3 and male11; Saarbruecken part "Taschenfaltenstimme". A group with under 3 speakers or 10 s of the kind is reported without a bar.
3. Saarbruecken voice database, healthy speakers: vowels at low, normal and high pitch and one sentence, with laryngograph. One vowel each of the archive's first 40 speakers was used in the study of the drawn line, with today's
   detector: those 40 are left out. At most 100 women and 100 men of the other 647, drawn by a fixed seed. The program that makes the truth is written and tested on "Mutationsfistelstimme" and "Diplophonie" and then not changed.
   Only totals are reported, since these are patients and private people.
4. Common Voice archive 10, never opened: 20 women and 20 men, at least 4 under 95 Hz and 4 over 220 Hz; clean, through newly drawn bad microphones, with newly drawn simulated creak and with the second creak maker.
5. ESC-50 fold 5, no voice.

Private recordings are run through the frozen network as an alarm. They can send it back (that uses up a round); they never choose between networks. Their results are kept outside this repository.

## Scores (`scripts/pitch/net/score.py`)

Values with their time stamps as posted, the voice detector's gate on; no lag is tuned. Read every 10 ms along the straight line the chart draws. Frames with undecided truth are left out, except in the look score. In real creak a speaker counts for at most 100 frames per cell.

- **right**: within 6 % (speech, doubled voice, bad microphones), 20 % (slow, irregular and single-pulse creak; within 10 % beside it), 3 % (held notes, singing, vowels).
- **half / double** within 8 %. **ringing**: over 1.35 times the truth, not the double. **other** wrong values. **none**: nothing shown in voice.
- **look**, everything a viewer sees around the creak (300 ms on each side, undecided frames included), a minute of shown line: jumps of 8 semitones and more, also across pauses up to 300 ms; steps of 4-8 semitones, counted half; breaks of one value up to 300 ms; islands
  shorter than 100 ms. From each the truth's own number is taken off (its undecided frames bridged), not below 0. For scale: the truth with a random error of up to +-10 % on every value has 14-23, with +-19 % 155-186; the worker in ordinary AVID sentences 21-26.
- **step**: mean distance of values 25 ms apart inside creak, minus the truth's.
- **follow**, slow creak: correlation of ln(line) with ln(truth) after each speaker's mean is taken off. A constant has 0.
- **false voicing**: share of the time with a pitch where there is no voice, with and without the gate. **Edges**: how long the line runs on after the last voiced frame and how late it starts, median and slowest tenth.
- Also reported: cents error of right values, the first (early) answer's agreement with the final one, the same scores with one value per 25 ms.

**One number per cell:** Q = right - 0.5 x wrong - 0.1 x look (wrong = half + double + ringing + other; look up to 500). In everyday speech the look score is taken over all of the speech.

**Cells, for women and for men separately.** Creak, with weights: real doubled 2, real slow and irregular 2, real sustained 2 (where there are 3 speakers or more; else left out), second creak maker 1, simulated doubled 1, simulated fry 1, simulated creak
through bad microphones 1. Everyday, equal weights: ordinary speech, bad microphones, lowest register (women: 120-165 Hz), light voice, noise, hum under the voice.

**Selection score** = the smaller of the women's and the men's value of (creak + everyday) / 2. A network can be chosen only if it keeps the guards and its Q beats every detector among the baselines in **every** creak cell, women and men.
One network is better than another when the 90 % interval of the difference (same speakers drawn for both) lies above 0; otherwise the calmer one (look) is taken, then the cheaper.

## Guards (against this branch's worker, women and men each)

| | limit |
|---|---|
| ordinary speech, clean (both cuts pooled) | right at most 0.5 points under, wrong at most 0.3 over; jumps and holes at most 3 a minute over |
| natural voices at 200-400 Hz, clean | right at most 0.5 under, wrong octave at most 0.1 over; jumps at most 3 over |
| 50-75 Hz, clean | right at most 1 point under |
| soft ordinary voice | right not under |
| bad microphones, as recorded | right at most 1 under; look not over |
| no voice, gate on | false voicing at most 0.5 points over (mean), 3 over (any of the five groups) |
| noise, gate ignored; hum alone, gate ignored (first 5 s, and the rest) | false voicing at most 1 point over |
| hum under the voice | right at most 0.5 under; values on the hum's line or its octaves at most 0.5 over |
| second talker, music, whisper | share of values that follow the other sound, or shown in whisper: at most 1 point over |
| held notes, up to 30 s | right at most 1 under, holes at most 3 a minute over |
| singing | right at most 0.5 under |
| above 400 Hz | shown under 400 Hz: at most 0.5 points over |
| pauses and edges in clean speech | false voicing at most 1 point over; run-on and late start at most 25 ms over, median and slowest tenth |
| voice switches | median time to the new voice at most 25 ms over; share still an octave off after 300 ms at most 1 point over |
| fine pitch | median error of right values at most 2 cents over; on steady synthetic notes the 1 s spread at most 0.05 semitones |
| cost and delay | 25 ms of CPU per second of sound with its features and decoder (int8, one thread, Node on the development PC, not under load); value at most 90 ms old; int8 at most 0.3 points of score under 32-bit |

A guard fails on its point value; its 90 % interval is printed beside it, and where it is wider than twice the limit the note says that the set was too small to tell. The 3 a minute are about two standard errors: today's worker differs from itself by 1.6 jumps and 1.2-1.4 holes
(standard errors, 20 readers) when the same speech is cut 12 ms later.

## Rounds

- **Round 1**, at most 4 networks, same data: the base network; the same without the fine timing; the same with the wider stem (24, 32, 48, 64; it can only be chosen if it keeps the cost limit); the base trained through the decoder (sequence loss).
- **Round 2**, at most 3 networks, from this list only: the share of any kind of training data up to doubled or halved; rougher simulated creak; a noise-floor input; a shorter or longer memory; combinations of round 1's winners.
- **Round 3**, at most 2 networks, same list. Then at most one longer run of the winner (same data recipe, no new choice).
- At most 24,000 steps of 48 x 8 s each. Networks are judged at the end of training, not at their best moment.
- Decoder: 72 fixed settings (jump cost 6, 12 or 24 per octave; its limit 3 or 6; voice on/off cost 1 or 2.5; voicing offset -0.5, 0 or 0.5; pull toward the last posted value 0 or 0.5), chosen by the same score among those that keep the guards, for the baselines too.
  Then once, for the chosen setting: with and without the present hum detector's veto.
- **Stop** when a network can be chosen and the success values below are met on the development sets; or when a round brings no network that is better in the sense above; or after round 3. A network that breaks a guard cannot be chosen, whatever its score.
- A change of this plan is an amendment here, dated, before the scoring it concerns.

## Outcome, decided on the confirmation sets, on the drawn line

**Success**, all of these for women and for men:

| | doubled, real | slow and irregular, real | sustained: new simulated creak and second maker |
|---|---|---|---|
| right | at least 60 % | at least 55 %, and within 10 % more often than the line that is told the kind | doubled at least 75 %, fry at least 65 % |
| wrong in one way | half at most 20 % | ringing at most 12 % | |
| follow | | at least .5 | |
| look, step | at most 60 a minute; at most +0.5 semitones | the same | at most 40; +0.5 |
| against every detector and the flat line | more right | more right | more right |

and every guard that has data in the confirmation sets holds: ordinary speech, bad microphones (right not under the worker), light and low voices, all three pitches of the vowels, no voice. The real sustained groups are reported beside it (men: right at least 60 % within 20 %
if the group is large enough).

Each value is called **met**, **missed**, or **undecided** when its 90 % interval (speakers drawn anew) contains the bar. The headline goes by the point values and names every undecided one. Expected intervals for "right": men +-14 points (doubled) and +-8 (slow and irregular), women +-5 and +-9.

**Partial success:** the guards hold, a success value is missed, and in each of the four real creak cells the network has more right values, fewer half and ringing values together and a lower look score than the detector with the best Q there. The network may go to the test
branch, the note says which value was missed, and the user decides. **Failure:** anything else. Then the worker stays as it is, and the confirmation sets are spent.

## What even a success would not show

- Women's sustained fry: no real recording with truth. In VocalSet the two pulse pickers agree in 9-56 % of the time for the nine women (83-93 % for four of the eleven men).
- The real creak with laryngograph comes in runs of 80 ms (median), from close and clean microphones. A new recording that nobody developed against, and the user looking at the line, stay necessary.
- The webcam simulator cannot be published yet, so the training data cannot be rebuilt from this repository alone.

## Changed after the review of the first version

1. Jumps were counted one way in the table and another way in the bar, and 59-82 % of the jumps a viewer sees near creak were not counted at all. New: the look score, one definition everywhere.
2. Success is decided on the drawn line; the display rules for the network are part of the plan.
3. Slow creak: "within 10 %", "follow" and the line that is told the kind, because a constant passed the old bar. Scatter: the step value, half jumps.
4. The fine timing is in the base network. New switch tests for one speaker moving an octave in ordinary voice.
5. Guards that today's worker would fail against itself by chance, or that no detector can reach (5 % false voicing without the gate; the worker has 15.7 % on 320 ESC-50 clips), now compare with the worker.
6. A smaller stem in the base network, after timing the exact shape in the kernel. Two values per step instead of one.
7. New sets: real sustained fry, a second creak maker, bad microphones as recorded, soft ordinary voice, a second talker, music, whisper, voice edges. Real creak has at least half of the creak score.
8. Speakers' weights are capped, intervals stand beside every bar, and networks are compared by paired intervals instead of a fixed 1 point.

## Amendment 1, 2026-12-21, evening (before any network of this study was trained or scored)

Where this differs from the text above, this wins.

- **Training damage.** Only general kinds: ordinary suppressors, gates, low cuts, gain control, codecs, and a new "cheap microphone" (a low cut at 80-250 Hz, one lift of 0-12 dB anywhere from 200 to 4,000 Hz, noise at -5 to +20 dB
  against the voice, then in most cases an ordinary suppressor). The simulated webcam is **not** used in training, alone or inside a mixture; it stays a test. The reason is that its ranges were fitted to one recording. On 14 deep men
  through the present worker the cheap microphone at -5 to +5 dB does as much harm (right / wrong / nothing 23 / 12 / 65 %) as the simulated webcam (24 / 12 / 64 %). Whether training on it carries over to the webcam is unknown.
- **Shape frozen:** stem 16 / 24 / 32 / 48, width 256, five blocks, fine timing in, input taken before the hum notch.
- **Rounds.** Round 1: the base, and the base trained through the decoder. Round 2: at most two networks, from the list above. 12,000 steps each, then one final run of the winner of at most 24,000 steps with the same recipe. The small
  proof-of-concept network of the diagnosis is scored as one more baseline. No round 3.
- **Blocking guards**, for women and for men: ordinary clean speech; wrong octave at 200-400 Hz; 50-75 Hz; soft ordinary voice; light voice (right not under the worker); second talker; no voice; held notes and hum; bad microphones as
  recorded; voice switches; cost and delay. All others are reported. A blocking guard fails when its value is past twice its limit, or past its limit with a 90 % interval that excludes "no change".
- **Per voice.** On clean, soft, light and 50-75 Hz speech no single voice may lose more than 5 points of right or gain more than 5 points of wrong. (The worker differs from itself on the same voice, cut 12 ms later, by at most 2.1 points; 40 voices.)
  An exception needs a saved picture which shows that the voice's reference is wrong. The reason is that a group interval does not see one or two ruined voices out of twenty.
- **Hard moments.** Each guard prints how much of its time has no decided reference and how often network and worker disagree there; 20 such moments are looked at before the freeze.
- **Gaps up to 150 ms** in the drawn line: left open or drawn as the page's half-strength link, whichever has the lower look score on the development sets. Chosen once, then frozen.
- **Success on the confirmation sets:** the guards hold, and in each real creak cell (doubled; slow and irregular; women; men) the network has more right values than the worker with a paired 90 % interval above zero, more right values than
  every other detector, fewer half and ringing values than the worker, and a look score of at most 60. The bars of the outcome table (60 / 20 %, 55 / 12 %, follow .5) become targets that are reported as met or missed: the men's doubled
  truth in the closed half is only about 7 s long, too little to decide a bar.
- **Damage success:** the guards hold and right values at 80-120 Hz on damaged microphones rise by at least 15 points without more wrong ones, but a creak cell fails. The network may then go to the test page and the user decides.
  Reported target on the simulated webcam: 40 % right (worker 24 %).
- **Failure:** the worker stays, with its own display rules.

## Amendment 2, 2026-12-21, 8:20 PM (before any network of this study was trained or scored)

The user compared today's line with the small proof-of-concept network on a deep, creaky voice and chose the new line: a steady line at the rate of the folds. The fault they named is its **sudden drops** to about half and back.
So the drops get a number of their own; until now they were only part of "half" and of the look score.

- **drops**: a stretch of the shown line that starts and ends with a step of 8 semitones or more in opposite directions, less than 1 s apart, while the truth moves less than 4 semitones; downward and upward ones counted apart, a minute of voice.
  Reported in every table for every creak cell, for ordinary speech and for deep voices (80-120 Hz), with the share of the time spent in them.
- **Choice.** Among networks and decoder settings whose 90 % interval of the selection score's difference contains 0, the one with fewer drops is taken (before "the calmer one").
- **Target, reported as met or missed:** at most 2 drops a minute in doubled voice and in deep ordinary speech, women and men.
- **Not allowed as a cure:** hiding the stretch or holding the last value. A drop that is replaced by nothing or by an old value counts as "none" or by its truth, as before, and true single-pulse fry still has to go down to its real slow rate.


## Amendment 3, 2026-12-21, night (before any network of this study was scored)

The bench is built: `scripts/pitch/net/bench.py`, one command from a checkpoint to the tables below (`score.py`, the definition of the scores, moved there from `scripts/pitch-net/`; `bench_test.py` checks that the bench's sums give
exactly its numbers). Where this differs from the text above, this wins.

**Correction.** The worker rows of the table under "Why a network" come from a run of the worker before this branch's 50 Hz floor (the new bench gives the same numbers from that run). This branch's worker, unchanged, on the same frames:

| | right (within 10 %) | half | ringing | other wrong | none | look | step | follow |
|---|---|---|---|---|---|---|---|---|
| men, doubled (n 1,188) | 20 | 35 | 0 | 24 | 21 | 142 | +2.2 | |
| women, doubled (n 854) | 11 | 55 | 1 | 27 | 5 | 203 | +0.4 | |
| men, slow and irregular (n 1,326) | 17 (11) | 3 | 9 | 9 | 62 | 42 | +0.8 | -.38 |
| women, slow and irregular (n 1,045) | 13 (10) | 1 | 28 | 7 | 52 | 101 | +1.0 | -.58 |

**How the plan is read where it left room:**

- Cells that mix kinds of creak (sustained, second creak maker, bad microphones) use each frame's own tolerance: 6 % doubled, 20 % slow and irregular.
- Simulated doubled frames whose weak pulse is under a fifth of the strong one are in no scored cell, only in a row of their own.
- Jumps and holes in the guards are counted over the truth's own number at the same spacing, not below 0. The true line itself has 244 holes a minute in ordinary speech, the worker 160, because it runs on through short pauses; without this the
  truth would break the guard.
- "Not under the worker" (limit 0) is read literally: any lower value fails, whatever its interval.
- Per voice: a voice with less than a second of decided reference in that kind of speech is not judged.
- Gaps up to 150 ms as links: jumps and drops are counted before linking (a link would hide them), breaks and islands after it.
- The bad-microphone recordings are used for their first 12 s. Two of the 510 had stretches of 15 and 40 ms without a valid number; these are silence now.
- Saarbruecken vowels: the laryngograph program took its noise level from the recording's quiet moments. A sustained vowel has none, so it found **no closure in any vowel**. It now takes the noise from the same person's sentence, and fills in weak
  closures at high pitch too. This also concerns the closed set 3, which was not opened. "Diplophonie" then gives 5.5 s of alternating closures from three men and 5.2 s from one woman (a fifth speaker's laryngograph signal is too weak), so the women's
  sustained cell stays out of their score, as the plan says for under three speakers.
- **Drops** (amendment 2). The truth is read from the value before the first step to the value after the second. A step belongs to one stretch only; in a chain of steps the stretch that is off the truth by 4 semitones or more is the drop,
  not the good piece between two of them. A stretch that is itself right counts only where the truth is decided on both sides of it (it may have moved there otherwise). A pause over 300 ms ends the line, so also the stretch.
  Printed for every cell; "deep ordinary speech" is clean ordinary and low speech where the truth is 80-120 Hz, a row of its own. "Fewer drops" is one number: down and up together, a minute of voice, mean of doubled voice and deep
  ordinary speech, women and men. The doubled cells are short (men 0.20 min, women 0.14 min): one single drop there is 5 or 7 a minute, so the target of 2 a minute means none at all.
- **A reference that was an octave low.** One deep voice of the 50-75 Hz set (300 values; RMVPE and the small network "ruined" it by the same 31 points) reads as a doubled voice there: partials at 100, 200 and 300 Hz, the odd ones 9 dB under the even ones,
  while Praat says 47-74 Hz. By this study's truth (every closure counts) the higher value is right, so the guard rewarded the very drops of amendment 2. Rule, from the sound alone: a voice whose odd partials
  lie 5 dB or more under their even neighbours at its values under 75 Hz (median of ten or more) gets these values undecided. It takes 300 values of that voice, 11 of a second one and the same voice in the microphone set; the next voices with ten or
  more values lie at -3 dB and above. The constants of the trackers were chosen before this correction and not again.
- Trackers: their voice score is zero at their own recommended threshold (SwiftF0 .5, RMVPE .03); the decoder's voicing offset moves it from there.

**What the bench gives to lines whose quality is known** (all 1,548 streams, 510 min; `bench_test.py --sets --base`):

| line | selection score | women: creak, everyday | men: creak, everyday | blocking guards broken (of 41), voices ruined |
|---|---|---|---|---|
| truth, every 12.5 ms | 97.2 | 95.5, 98.9 | 98.2, 99.0 | 0, 0 |
| truth, 25 ms late | 65.4 | 54.4, 76.3 | 64.7, 72.4 | 13, 132 |
| truth, 50 ms late | 36.2 | 28.7, 43.7 | 41.4, 36.6 | 17, 136 |
| truth, 100 ms late | 11.8 | 8.0, 15.6 | 24.8, 8.6 | 17, 136 |
| truth, each value off by up to 10 % | 67.9 | 74.8, 61.0 | 76.8, 60.7 | 15, 136 |
| truth, nothing shown in creak | 28.1 | -42.8, 98.9 | -38.8, 99.0 | 0, 0 |
| truth, doubled voice an octave down | 52.1 | 7.2, 98.9 | 5.3, 99.0 | 0, 0 |
| truth, its values shuffled | -71.6 | -79.2, -64.0 | -60.7, -64.9 | 23, 136 |
| flat line, every 12.5 ms | -12.2 | -20.0, -4.5 | 0.0, -6.1 | 19, 136 |
| nothing shown at all | 0.0 | 0.0, 0.0 | 0.0, 0.0 | 15, 136 |

The guards do not look at creak: a line that is silent or an octave down there breaks none of them. Only the scores of the creak cells see it.

A finder of the true pulses (mean interval in 80 ms, 20 ms of them after the moment) gets, women / men: doubled 65 / 74 % right, slow and irregular 45 / 64, simulated doubled 84 / 86, simulated fry 80 / 82; look 13-54 in the real cells and up to 153 in the
simulated ones; 0 / 15 drops a minute in doubled voice. Creak intervals are irregular, so a window of one length does not reach the truth: these numbers are a guide to what is possible, not a ceiling.

**Baselines** (right / all wrong kinds together / look / Q; "as drawn" = today's worker after the page's own median, hold and paint gate). Decoder settings chosen by the plan's procedure on these sets: SwiftF0 j12-l6-v2.5-o0.5-p0.5, RMVPE j6-l6-v2.5-o0.5-p0.5,
small network j6-l3-v2.5-o0.5-p0.5, each with the hum veto. All three sit at the edge of the 72 settings (largest voice cost, largest voicing offset).

**Women**

| | n frames, speakers | truth | worker | as drawn | SwiftF0 | RMVPE | small net | flat |
|---|---|---|---|---|---|---|---|---|
| doubled, real (2) | 854, 8 | 93 / 7 / 0 / 89 | 11 / 84 / 203 / -51 | 13 / 38 / 32 / -9 | 36 / 46 / 100 / 3 | 23 / 76 / 95 / -24 | 19 / 57 / 241 / -34 | 26 / 72 / 0 / -10 |
| slow and irregular, real (2) | 1,045, 8 | 97 / 2 / 0 / 96 | 13 / 35 / 101 / -14 | 7 / 58 / 0 / -22 | 7 / 8 / 144 / -12 | 15 / 23 / 77 / -4 | 6 / 7 / 190 / -17 | 1 / 97 / 0 / -48 |
| sustained, real (2) | 520, 1 | 98 / 2 / 0 / 97 | 24 / 76 / 95 / -23 | 23 / 63 / 50 / -14 | 35 / 63 / 35 / 0 | 56 / 44 / 15 / 32 | 14 / 81 / 162 / -42 | 85 / 15 / 0 / 77 |
| second creak maker (1) | 11,870, 10 | 99 / 0 / 0 / 98 | 33 / 26 / 72 / 13 | 26 / 39 / 0 / 6 | 41 / 13 / 0 / 35 | 30 / 31 / 0 / 14 | 30 / 27 / 44 / 12 | 30 / 68 / 0 / -4 |
| doubled, simulated (1) | 11,625, 17 | 98 / 1 / 0 / 98 | 12 / 37 / 279 / -34 | 13 / 45 / 0 / -9 | 13 / 27 / 137 / -14 | 21 / 45 / 34 / -5 | 24 / 27 / 210 / -10 | 25 / 73 / 0 / -11 |
| fry, simulated (1) | 12,427, 17 | 98 / 1 / 0 / 98 | 4 / 8 / 189 / -19 | 3 / 40 / 0 / -17 | 4 / 1 / 80 / -5 | 7 / 8 / 24 / 0 | 4 / 2 / 155 / -12 | 24 / 74 / 0 / -13 |
| simulated, bad microphones (1) | 24,052, 17 | 98 / 1 / 0 / 98 | 4 / 16 / 343 / -38 | 5 / 32 / 0 / -11 | 2 / 5 / 121 / -13 | 6 / 13 / 36 / -4 | 5 / 6 / 189 / -17 | 24 / 73 / 0 / -12 |
| ordinary speech | 55,381, 20 | 99 / 0 / 0 / 99 | 98 / 0 / 55 / 93 | 88 / 9 / 9 / 82 | 94 / 1 / 2 / 93 | 98 / 1 / 3 / 97 | 98 / 0 / 9 / 97 | 31 / 65 / 0 / -1 |
| bad microphones | 81,774, 10 | 99 / 0 / 0 / 99 | 87 / 4 / 77 / 77 | 76 / 13 / 19 / 68 | 66 / 0 / 8 / 65 | 91 / 2 / 0 / 90 | 83 / 1 / 0 / 83 | 29 / 68 / 0 / -5 |
| lowest register | 9,197, 20 | 99 / 0 / 0 / 99 | 99 / 1 / 82 / 90 | 86 / 9 / 6 / 81 | 97 / 1 / 0 / 96 | 98 / 1 / 2 / 98 | 98 / 0 / 2 / 98 | 34 / 64 / 0 / 2 |
| light voice | 39,521, 30 | 99 / 0 / 0 / 99 | 81 / 1 / 33 / 78 | 71 / 17 / 2 / 62 | 77 / 1 / 35 / 73 | 81 / 2 / 0 / 80 | 81 / 3 / 19 / 77 | 27 / 71 / 0 / -8 |
| noise | 26,799, 10 | 99 / 0 / 0 / 99 | 83 / 7 / 103 / 70 | 73 / 18 / 23 / 62 | 86 / 4 / 16 / 82 | 97 / 2 / 2 / 96 | 83 / 2 / 51 / 77 | 28 / 68 / 0 / -6 |
| hum under the voice | 26,799, 10 | 99 / 0 / 0 / 99 | 77 / 13 / 150 / 56 | 66 / 23 / 32 / 51 | 43 / 20 / 30 / 29 | 91 / 2 / 0 / 91 | 62 / 11 / 137 / 43 | 28 / 68 / 0 / -6 |
| deep ordinary speech, 80-120 Hz | 2,844, 23 | 98 / 1 / 0 / 98 | 94 / 3 / 101 / 82 | 72 / 15 / 0 / 64 | 86 / 7 / 0 / 83 | 94 / 6 / 0 / 91 | 89 / 5 / 12 / 86 | 21 / 75 / 0 / -16 |
| 80-120 Hz, bad microphones | 98, 4 | 86 / 0 / 0 / 86 | 43 / 22 / 191 / 13 | 11 / 65 / 0 / -21 | 6 / 24 / 0 / -6 | 15 / 65 / 0 / -17 | 11 / 28 / 0 / -3 | 0 / 71 / 0 / -36 |

**Men**

| | n frames, speakers | truth | worker | as drawn | SwiftF0 | RMVPE | small net | flat |
|---|---|---|---|---|---|---|---|---|
| doubled, real (2) | 1,188, 12 | 97 / 2 / 0 / 96 | 20 / 59 / 142 / -24 | 28 / 34 / 0 / 12 | 33 / 45 / 105 / -0 | 51 / 40 / 54 / 25 | 38 / 31 / 50 / 17 | 28 / 69 / 0 / -6 |
| slow and irregular, real (2) | 1,326, 12 | 99 / 0 / 0 / 99 | 17 / 21 / 42 / 2 | 19 / 49 / 0 / -6 | 15 / 11 / 54 / 4 | 22 / 17 / 0 / 13 | 16 / 7 / 40 / 8 | 11 / 87 / 0 / -32 |
| sustained, real (2) | 9,866, 5 | 99 / 1 / 0 / 98 | 39 / 35 / 109 / 10 | 38 / 23 / 61 / 21 | 48 / 25 / 53 / 30 | 59 / 24 / 25 / 44 | 47 / 26 / 66 / 27 | 61 / 38 / 0 / 41 |
| second creak maker (1) | 13,120, 10 | 99 / 0 / 0 / 99 | 41 / 12 / 91 / 26 | 34 / 32 / 0 / 18 | 44 / 9 / 6 / 38 | 53 / 11 / 0 / 48 | 42 / 8 / 29 / 35 | 33 / 65 / 0 / 0 |
| doubled, simulated (1) | 18,992, 19 | 99 / 0 / 0 / 99 | 14 / 13 / 480 / -40 | 21 / 29 / 0 / 6 | 18 / 8 / 118 / 3 | 39 / 11 / 32 / 31 | 30 / 3 / 174 / 11 | 35 / 63 / 0 / 3 |
| fry, simulated (1) | 14,596, 19 | 99 / 0 / 0 / 99 | 3 / 9 / 344 / -36 | 3 / 30 / 0 / -12 | 2 / 1 / 70 / -6 | 8 / 8 / 35 / 0 | 2 / 1 / 114 / -10 | 28 / 70 / 0 / -7 |
| simulated, bad microphones (1) | 33,588, 19 | 99 / 0 / 0 / 99 | 5 / 12 / 599 / -51 | 7 / 21 / 0 / -3 | 4 / 2 / 109 / -7 | 11 / 8 / 68 / -0 | 9 / 1 / 186 / -10 | 32 / 66 / 0 / -1 |
| ordinary speech | 52,573, 20 | 99 / 0 / 0 / 99 | 98 / 1 / 56 / 92 | 82 / 13 / 14 / 74 | 95 / 1 / 0 / 94 | 98 / 2 / 0 / 97 | 98 / 0 / 0 / 98 | 25 / 72 / 0 / -11 |
| bad microphones | 182,630, 24 | 99 / 0 / 0 / 99 | 62 / 7 / 171 / 41 | 52 / 17 / 19 / 42 | 57 / 1 / 3 / 56 | 68 / 5 / 7 / 65 | 64 / 1 / 16 / 61 | 35 / 62 / 0 / 4 |
| lowest register | 64,498, 34 | 99 / 0 / 0 / 99 | 97 / 1 / 72 / 89 | 84 / 12 / 11 / 77 | 96 / 1 / 0 / 96 | 98 / 1 / 5 / 97 | 96 / 0 / 0 / 96 | 34 / 63 / 0 / 3 |
| light voice | 38,818, 30 | 99 / 0 / 0 / 99 | 83 / 1 / 41 / 78 | 69 / 19 / 6 / 59 | 80 / 1 / 10 / 78 | 83 / 2 / 0 / 82 | 82 / 3 / 8 / 80 | 29 / 69 / 0 / -6 |
| noise | 27,510, 10 | 99 / 0 / 0 / 99 | 78 / 3 / 98 / 66 | 64 / 22 / 12 / 52 | 88 / 2 / 8 / 86 | 96 / 3 / 3 / 94 | 79 / 1 / 5 / 79 | 24 / 73 / 0 / -12 |
| hum under the voice | 27,510, 10 | 99 / 0 / 0 / 99 | 80 / 10 / 105 / 65 | 64 / 25 / 29 / 48 | 47 / 24 / 36 / 31 | 90 / 4 / 2 / 88 | 71 / 7 / 80 / 60 | 24 / 73 / 0 / -12 |
| deep ordinary speech, 80-120 Hz | 59,089, 53 | 99 / 0 / 0 / 99 | 98 / 0 / 64 / 92 | 86 / 11 / 12 / 79 | 97 / 1 / 0 / 96 | 99 / 1 / 0 / 98 | 98 / 0 / 0 / 98 | 35 / 62 / 0 / 4 |
| 80-120 Hz, bad microphones | 107,520, 24 | 99 / 0 / 0 / 99 | 63 / 7 / 173 / 43 | 56 / 15 / 21 / 47 | 58 / 1 / 5 / 57 | 69 / 4 / 6 / 66 | 65 / 1 / 19 / 62 | 42 / 55 / 0 / 15 |
| deep men, webcam | 7,722, 14 | 99 / 0 / 0 / 99 | 15 / 11 / 826 / -40 | 11 / 11 / 91 / -4 | 8 / 0 / 172 / -9 | 14 / 2 / 127 / -0 | 26 / 0 / 160 / 10 | 40 / 58 / 0 / 11 |

| selection score | the smaller of the two means | women, creak | women, everyday | men, creak | men, everyday |
|---|---|---|---|---|---|
| truth | 97.2 | 95.5 | 98.9 | 98.2 | 99.0 |
| worker | 25.5 | -26.2 | 77.1 | -12.4 | 71.9 |
| as drawn | 28.0 | -11.6 | 67.6 | 6.2 | 58.7 |
| SwiftF0 | 35.8 | -1.7 | 73.3 | 9.7 | 73.5 |
| RMVPE | 42.7 | -6.4 | 91.8 | 24.4 | 87.1 |
| small net | 31.5 | -16.1 | 79.1 | 13.2 | 78.9 |
| flat | -11.9 | -19.6 | -4.2 | 0.2 | -5.8 |

| | min of voice | truth | worker | as drawn | SwiftF0 | RMVPE | small net | flat |
|---|---|---|---|---|---|---|---|---|
| doubled, real, women | 0.1 | 0 + 0 (0 %) | 119 + 0 (17 %) | 21 + 0 (2 %) | 14 + 7 (1 %) | 77 + 7 (11 %) | 105 + 0 (12 %) | 0 + 0 (0 %) |
| doubled, real, men | 0.2 | 0 + 0 (0 %) | 182 + 15 (21 %) | 45 + 0 (4 %) | 61 + 0 (8 %) | 66 + 5 (9 %) | 51 + 0 (5 %) | 0 + 0 (0 %) |
| slow and irregular, real, women | 0.2 | 0 + 0 (0 %) | 11 + 11 (1 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 6 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) |
| slow and irregular, real, men | 0.2 | 0 + 0 (0 %) | 18 + 5 (1 %) | 0 + 0 (0 %) | 5 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) |
| sustained, real, women | 0.1 | 0 + 0 (0 %) | 92 + 0 (21 %) | 0 + 12 (1 %) | 35 + 0 (20 %) | 23 + 0 (10 %) | 69 + 0 (18 %) | 0 + 0 (0 %) |
| sustained, real, men | 1.6 | 0 + 0 (0 %) | 10 + 8 (2 %) | 2 + 1 (0 %) | 4 + 1 (1 %) | 3 + 0 (1 %) | 3 + 2 (1 %) | 0 + 0 (0 %) |
| second creak maker, women | 2.0 | 0 + 0 (0 %) | 48 + 1 (11 %) | 12 + 1 (3 %) | 8 + 0 (2 %) | 18 + 2 (5 %) | 32 + 3 (6 %) | 0 + 0 (0 %) |
| second creak maker, men | 2.2 | 0 + 0 (0 %) | 20 + 0 (3 %) | 5 + 0 (1 %) | 3 + 1 (1 %) | 1 + 1 (0 %) | 3 + 3 (1 %) | 0 + 0 (0 %) |
| doubled, simulated, women | 1.9 | 0 + 0 (0 %) | 39 + 8 (9 %) | 6 + 2 (2 %) | 10 + 2 (5 %) | 17 + 2 (7 %) | 14 + 3 (6 %) | 0 + 0 (0 %) |
| doubled, simulated, men | 3.2 | 0 + 0 (0 %) | 9 + 6 (2 %) | 3 + 1 (1 %) | 2 + 1 (1 %) | 2 + 1 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) |
| fry, simulated, women | 2.1 | 0 + 0 (0 %) | 1 + 1 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) |
| fry, simulated, men | 2.4 | 0 + 0 (0 %) | 1 + 1 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) |
| ordinary speech, women | 9.2 | 0 + 0 (0 %) | 2 + 1 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) |
| ordinary speech, men | 8.8 | 0 + 0 (0 %) | 0 + 1 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) |
| deep ordinary speech, 80-120 Hz, women | 0.5 | 0 + 0 (0 %) | 11 + 6 (2 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 8 (0 %) | 0 + 0 (0 %) |
| deep ordinary speech, 80-120 Hz, men | 9.8 | 0 + 0 (0 %) | 2 + 1 (0 %) | 0 + 1 (0 %) | 1 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) |
| 80-120 Hz, bad microphones, women | 0.0 | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) | 0 + 0 (0 %) |
| 80-120 Hz, bad microphones, men | 17.9 | 0 + 0 (0 %) | 3 + 16 (2 %) | 0 + 2 (0 %) | 0 + 0 (0 %) | 0 + 1 (0 %) | 0 + 1 (0 %) | 0 + 0 (0 %) |
| the number of the choice | | 0.0 | 84.0 | 16.9 | 20.5 | 38.8 | 41.1 | 0.0 |

Drops in the last table: down + up a minute of voice (share of the time in them).

## Amendment 4, 2026-12-22, 12:10 AM (before round 1 was scored)

**An unfinished run.** The first base network stopped at step 4,100 of 12,000 because another program filled the graphics card. Its state then was run over the quick set (selection score 59.0 with the middle decoder setting;
the worker 28.1, RMVPE 44.3 there) and its raw scores were read. It is no candidate and chose nothing, but it showed the two faults below. Round 1 starts again from step 0.

**A fault in the training labels, corrected for every network from here on.** Moments in which none of the three label methods hears a voice were "no voice" at full weight. On the real creak of the development half these methods hear
nothing in 64 % of slow creak (n 1,161 frames), 38 % of slow irregular (681), 32 % of irregular (529), 7 % of doubled and 3 % of ordinary voice. LibriSpeech and Common Voice readers creak too, so the training speech itself taught that creak
is silence; the unfinished network showed nothing in 25 % of real slow and irregular creak and in 26-52 % of the part under 55 Hz (men 26 and 37 %, women 52 and 44 %, for under 40 and 40-55 Hz). Now such a moment gets no weight when it lies within 250 ms of voice, is less than 30 dB under the
recording's loud parts and 6 dB over its quietest tenth, and has 8 dB more below 1.2 kHz than above 2.5 kHz: this finds 77 % of the missed real creak and 5 % of true silence (`unheard()` in `gen.py`). The constants were chosen on AVID's development half.

**What round 2's "rougher simulated creak" means.** The simulated creak was compared with the real creak of the development half (AVID, 20 speakers):

| | real | simulated so far | changed |
|---|---|---|---|
| slow and irregular: rate, 5 / 50 / 95 %, women; men (Hz) | 34 / 64 / 106; 32 / 61 / 103 | 27 / 43 / 72; 26 / 39 / 66 | 30 / 62 / 135; 29 / 47 / 91 |
| its rate's change per 10 ms, upper quarter | 10 %; 9 % | 4 %; 3 % | 7 %; 5 % |
| its level under the recording's loud parts, median | 16; 18 dB | 12; 9 dB | 14; 13 dB |
| fall of the sound between pulses, 1-3 kHz, median | 24; 21 dB | 13; 15 dB | 18; 20 dB |
| women's doubled voice: rate, 5 / 50 / 95 % | 126 / 190 / 263 | 69 / 127 / 347 | 80 / 181 / 350 |
| doubled voice, first partial against the louder of the next three, median: over 150 Hz; under | +6; +4 dB | -3; -14 dB | +8; -1 dB |

The last line is the largest difference: the simulated pulses had only the click of the closure and not the smooth part of the glottal pulse, and the unfinished network, right in 81-83 % of simulated doubled voice, was right in 57-68 % of the real
one. "Changed" is `gen.py --rough` with a copy of the simulator whose low lift reaches up to the voice's own rate. Shares with it: creak 45 -> 62 % of the speech clips, doubled styles 35 -> 45 % of these, recordings with a
laryngograph 3 -> 6 %. The second creak maker, which no training uses, stays the independent check.

**Amount.** 1,600 shards (114 h) per data set instead of 2,240, made while the card is shared; the unfinished run showed no gap between training and left-out readers. A batch is worked off in two halves (same loss and gradient, less memory).

## Amendment 5, 2026-12-22, 1:45 AM (the base of round 1 is scored; before the sequence-loss network and before any network of round 2)

**What the base gets wrong.** On the development sets (selection score 64.7; RMVPE 42.7, the worker as drawn 28.0) its largest fault is the named one: in real doubled voice it shows half the rate in 18 % (women, n 854) and 22 % (men, n 1,188) of the frames, in the second
maker's doubled voice in 49 % (women, n 6,425) and 20 % (men, n 6,809), against 5 % in simulated doubled voice. The other one: nothing shown in 28 / 20 % of slow and irregular creak.

**A second fault in the training labels, corrected for round 2.** The three label methods agree on half the rate in 38 % of real doubled voice (laryngograph truth, development half) and on the right one in 5 %. The rule that drops values far from the reader's median (0.65 octaves)
left twice as many "half" as right labels, at full weight: real doubled voice of the training readers was taught as its half, only the simulated one as its true rate. Now (`halves()` in `labels.py`) a stretch under the reader's median that has a neighbour within 0.5 s at least 0.8
octaves higher gets no pitch; and if it joins that neighbour within 60 ms at twice its rate (0.15 octaves), lasts at most 120 ms, and its even partials stand out over the odd ones, twice the value is its label. Constants chosen on the same development half:

| labels with weight on real voice | frames labelled | of these right | half | other |
|---|---|---|---|---|
| doubled, men (n 1,188): before / now | 18 / 19 % | 32 / 66 % | 55 / 21 % | 13 / 14 % |
| doubled, women (n 854) | 11 / 12 % | 20 / 70 % | 66 / 16 % | 14 / 14 % |
| ordinary, men (n 47,890) | 82 / 82 % | 98.6 / 98.7 % | 0.1 / 0.0 % | 1.3 / 1.3 % |
| ordinary, women (n 32,991) | 79 / 78 % | 97.6 / 97.6 % | 0.1 / 0.1 % | 2.2 / 2.2 % |

In the training speech (139 h) 0.9 % of the voiced moments lose their label this way and 0.3-0.45 % get twice the value.

**The base breaks one guard that is about data**: one of the four steady "fan" lines alone (143 Hz) is shown as a voice when the voice detector is ignored. Clips without a voice 8 -> 12 %, hum under the voice 20 -> 30 % (within "up to doubled").

**Round 2's data set** therefore: rougher simulated creak and the shares of amendment 4, the corrected labels, and these two shares; 1,600 shards. Both networks of round 2 use it.

## Amendment 6, 2026-12-22, 4:15 AM (round 1 is scored; before any network of round 2 is trained)

**Round 1.** The base (selection score 64.7) is better than the same network trained through the decoder (60.2; difference -4.6, 90 % interval -6.3 to -2.7; that one also breaks five blocking guards, the base two). Round 2 goes on with the base's loss.

**Doubled voice in long stretches.** Two gaps in the training data, both about voice that is doubled for seconds, without ordinary voice nearby:

- *Labels.* `halves()` of amendment 5 needs ordinary voice next to the doubled stretch. New: the base network of round 1 is run over the training readers and asked how much it believes in twice the methods' value (`voted()` in `labels.py`; its share at twice the value, of
  the share at both). Over 0.1 in a moment or on average over its stretch: no pitch. Over 0.5 on average over the stretch: twice the value is the label. It had learned the true rate from simulated doubled voice, where the closures are known. On the development half with laryngograph truth
  (part of all doubled frames, n 2,042; of all ordinary frames, n 80,881):

| label | doubled: right | half | ordinary: right | half | double |
|---|---|---|---|---|---|
| round 1 | 4.3 % | 8.6 % | 79.5 % | 0.07 % | 0.04 % |
| amendment 5 | 10.8 % | 3.0 % | 79.0 % | 0.03 % | 0.05 % |
| now | 22.8 % | 0.6 % | 79.2 % | 0.01 % | 0.08 % |

  About 1 % of the voiced training speech (38 minutes from thousands of readers) becomes real doubled voice with its true rate. 14 such places were drawn, those of four readers with the largest shares among them: the pulses come at the new rate, every second one weaker, in 13; one is too noisy to tell.
- *Simulator.* No doubled stretch in the training clips was longer than 2 s (1 % of the doubled time), because ordinary voice was always put in between. Now half of the clips of the doubled style are doubled from the first word to the last, their weak pulse mostly 0.2-0.6 of the strong one, many at 75-130
  closures a second: a third of the doubled time then lies in stretches over 2 s (384 test clips of doubled style and others).

**Round 2.** Network A: the base on the data of amendments 4-6 (1,600 new shards). Network B is named in the next amendment after A has been scored, from the plan's list.

**Reading the tables.** Besides the selection score the note of the results shows "half" in real doubled voice, simulated doubled voice and deep ordinary speech together with the drops, since a long stretch at half the rate is as wrong as many short ones.

## Amendment 7, 2026-12-22, 6:30 AM (network A of round 2 is scored; before network B is trained)

**Network A** (the base with the data of amendments 4-6, 12,000 steps) scores 69.0 against the base's 64.7 (difference +4.3, 90 % interval +2.0 to +6.0). Real doubled voice: right 71 % women / 74 % men (base 60 / 62), half the rate 11-13 % together with ringing (22 / 22), drops 13 a minute in the
number of the choice (31). It cannot be chosen yet: three blocking guards fail (held notes: 14 holes a minute, almost all in notes at 120 Hz; hum alone: one of eight steady lines is shown; light voice: 0.2 points of right under the worker, women), one single voice passes the limit for wrong values
(50-75 Hz: right +10.5, wrong +5.9 points), and in men's real sustained fry its Q is 42 against RMVPE's 44. Simulated fry went down (right 63 / 65 against 71 / 73): even, slow fry is now often shown at twice its rate.

**Network B**: the same network, labels, loss and steps, with other shares of the same kinds of training data (the plan's list; each at most doubled or halved against the base):

| share | base | A | B | why |
|---|---|---|---|---|
| held notes, of all clips | 6 % | 6 % | 12 % | A takes steady notes at 120 Hz for mains hum |
| hum under the voice, of the clips with a voice | 20 % | 30 % | 20 % | the same |
| no voice, of all clips (hum alone, of all clips) | 8 % (2.0) | 12 % (3.0) | 11 % (3.6) | steady lines alone |
| readers with a high voice drawn on purpose | 5 % | 5 % | 10 % | light voice |
| creak styles doubled / fry / phrase ends / low | 35 / 25 / 25 / 15 | 45 / 25 / 18 / 12 | 38 / 30 / 20 / 12 | even fry at twice its rate |
| fry with the uneven rate of amendment 4 | none | all | 60 % | the same |

**Tried and dropped:** an extra cost of 1, 2 or 4 for steps of exactly an octave in the decoder (on top of the usual limit of 6), on the creak recordings with the base's scores: right and half values move by at most 1.1 points in any cell, in most by 0.1. The network is sure of its octave, so the decoder cannot mend it. The 72 settings stay as they are.

## Amendment 8, 2026-12-22, 7:45 AM (round 2 is scored; before the final run is trained)

| | selection score | blocking guards broken (of 41) | voices past the limit | Q under a baseline in a scored creak cell | drops, number of the choice |
|---|---|---|---|---|---|
| base | 64.7 | 2 | 0 | sustained, men | 31.4 |
| A | 69.0 | 3 | 1 | sustained, men | 13.3 |
| B (with the hum veto) | 68.8 | 1 | 0 | none | 16.8 |

A and B cannot be told apart by the score (B minus A -0.2, 90 % interval -1.4 to +1.0). The tie-breaker (fewer drops) would take A, but a network can only be chosen if it keeps the guards and beats every baseline in every scored creak cell. B misses this by one guard and 0.10 points (light voice of women, right 81.22 % against the
worker's 81.33 %, 90 % interval of the difference -0.31 to +0.13; the limit is 0), A by three guards and a cell. **The final run is therefore B's recipe**: same network, loss, labels, shares and generator settings, 24,000 steps, 3,200 shards (B's 1,600 and 1,600 more of the same recipe with new random numbers). Judged at its end.
Women's sustained cell stays out, as the plan says (one speaker).

**The single voice A was stopped for** (50-75 Hz: right +10.5, wrong +5.9 points) was drawn: where the network shows twice the reference's value, the sound has a closure at that rate, every second one weaker; the reference is an octave low there. The same holds for the women's row "deep ordinary speech, 80-120 Hz" (one reader's
101-117 Hz are 200-234 Hz in the sound; all 8 longest places drawn): the 11 % "double" and most of the drops and leaps of that row are the reference's, for every detector. The rows are left as they are and read with this in mind.

**Links.** The bench now also prints the guards for the line with links over gaps up to 150 ms (`--drawn`). If a link counts as a shown value, B breaks five blocking guards (ordinary speech: wrong; pauses and edges among the reported ones). The plan's rule for the links looks at the look score alone (26 without, 13 with links).
Both readings are reported with the final network; whether a link at half strength counts as a value is a question for the user.

## Amendment 9, 2026-12-22, 9:41 AM (before the new training sound exists, before any network is trained on it, and before the final network or any candidate is scored on the new tests)

**The fault.** In voice that is doubled for a long time and very regularly, the networks show half the rate for seconds. It was first seen on the user's own recordings, kept outside this repository. Nothing below is fitted to it: the cause was looked for, and is
shown here, on public sound. Network B stands for all networks (A and the base do the same); the final network has not been looked at on any test of this amendment. "Half", "right" and "twice" are within 10 % of the value; W and M are women and men.

### The cause: an even double cycle is always "slow voice" in the training sound

The first suspicion was that training lacks a long, regular, strongly alternating voice whose two pulses differ in shape as well as in strength and timing. That is part of it. The switch is another property: **how evenly the strong pulses follow each other.**

*In the training sound* (6,000 plans drawn again with the generator's own code, 822,725 doubled frames): the jitter of doubled voice is 2.4 / 5.5 / 9.7 / 17.5 / 31 % (1, 25, 50, 75, 95 % of the frames), under 2 % never. Slow voice of 38-65 pulses a second with nothing between them has .4-1.9 % in one of its two
kinds, always. So of all frames whose strong pulses come evenly (under 2 %) at 38-65 a second, **0.0 % are labelled doubled**. The network learned a short cut: even = slow. The second pulse also always had the shape of the first.

*Real doubled voice is far more even* (laryngograph of the Saarbruecken voice database, CC BY 4.0, development persons; change from one double cycle to the next, half of the stretch lies under the middle value):

| | 5 % | 25 % | 50 % | 75 % | 95 % |
|---|---|---|---|---|---|
| training sound | 1.8 % | 3.5 % | 6.3 % | 11.5 % | 21.5 % |
| real, sustained, women (474 stretches, 117 persons) | .4 % | .6 % | .8 % | 1.1 % | 1.9 % |
| real, sustained, men (529 stretches, 86 persons) | .4 % | .6 % | .9 % | 1.5 % | 2.4 % |

*Changing nothing else switches the fault* (460 real doubled vowels of 170 persons, W n 13,079, M n 12,984 frames; every double cycle stretched or pressed by a random amount; the control changes the length by the same amounts, but slowly, over 12 double cycles):

| half the rate, W / M | as recorded | 1 % | 2 % | 4 % | 8 % | slowly 4 % | slowly 8 % | slowly 12 % |
|---|---|---|---|---|---|---|---|---|
| network B | 39 / 30 % | 33 / 25 | 24 / 19 | 10 / 10 | 3 / 4 | 37 / 30 | 31 / 28 | 28 / 25 |
| base | 43 / 41 % | 39 / 36 | 31 / 29 | 17 / 17 | 8 / 9 | 44 / 42 | 45 / 43 | 46 / 41 |

*What else counts, and what does not.*
- The second pulse. Real vowels in fifths of its weakness: half 11 -> 71 % (W, n 10,018 frames, 115 persons), 20 -> 72 % (M, n 12,684, 82 persons); in fifths of its distance from the middle 8 -> 74 % and 4 -> 63 %. In simulated voice a second pulse that is only duller (low pass at 300-400 Hz) does the same as a weak one.
- Memory. In simulated voice the same clear doubled voice shows half in 63 % (M) and 90 % (W) of its first .5 s when hard doubled voice came before it, after ordinary voice in 0 and 10 %; after 2-3 s it is 1 and 16 %. In real vowels half goes up from 22-23 % at the start of a stretch to 45-49 % at its end.
- Rate. Real women 25 -> 48 % from low to high, men 15 % (62-118 a second) -> 49 % (183-366). Real deep doubled voice of men shows less of the fault than high voice; simulated voice shows it from about 85 a second on.
- Not: noise of 10-30 dB, 20 dB less level, a microphone without lows (150, 300 Hz) or without highs (1, 2.5 kHz). None of them moves half by more than 12 points, and most make it smaller.
- The other direction is there too: slow voice of 42-60 a second with nothing between its pulses is shown at twice its rate when it is uneven (4 %: 26 / 21 % of the frames, M / W; .2-1 %: 3-10 %).

*The truth is right and the sound holds it.* A small judge that sees only the sound, trained on the training sound alone, tells real doubled from real slow voice (AUC .89). In simulated voice (a judge trained on other readers) it hears the second pulse in 83-94 % of the frames at -6 to 0 dB, where the network stays right in 24-55 %; under -12 dB
little is left to hear (AUC .60 W, .73 M). These dB are the level of the second pulses' own sound against the first pulses', in the best of the bands 60-400, 400-1500 and 1500-5000 Hz: called **audibility** below; **clear** = -6 dB and more, **hard** = -15 to -6 dB.

*In real speech.* Long even doubling is a matter of held voice. In read speech with a laryngograph (OpenNeuro ds005403, CC0, 32 speakers) stretches of .3 s and more add up to .2-2.8 s in each of the six parts named below. In the Saarbruecken vowels they are common: half of the stretches last .16 (W) and .19 s (M), one in twenty about .6 s or more.

### New training sound (builder A: `even.py`, called by `gen.py` where creak is made)

A clip type of its own, in its own shards; everything after the creak step (soft voice, microphone, room, noise, hum, damage, audibility) stays as it is and is drawn independently of the label. 32 clips of 8 s per shard, **1,070 shards**, seed 9 (`seed * 1,000,000 + shard`), in every shard:

| clips | kind | label |
|---|---|---|
| 18 | nine pairs of **twins**: the same reader, place, plan and first pulses, once with the second pulses and once without | with: every closure (f). Without: f / 2 |
| 4 | ordinary deep voice, 65-95 a second, with an audible opening of the folds between the closures (open share .3-.7 of the cycle) | f |
| 4 | even slow notes and slow voice, 40-65 a second, nothing or only a soft opening (-14 to -25 dB) between the closures | f |
| 3 | held doubled notes, .8-7 s | every closure |
| 3 | real read speech of the training speakers of ds005403 with its laryngograph truth | as measured |

| property | range |
|---|---|
| rate of all closures f | men 70-130, women 130-260 a second, following the reader's own melody; notes drift at most 1 semitone |
| jitter of the double cycle | log-uniform .2-4 % (80 % of the stretches), 4-15 % (20 %); the same draw for both twins |
| shimmer | 1-8 % |
| second pulse: strength | .15-1.1 of the first, log-uniform; constant in a stretch or gliding |
| second pulse: colour | 35 % like the first; else low pass of order 1-2 at 200-3,000 Hz, log-uniform |
| second pulse: place | 50 % in the middle; else up to .2 of the double cycle off it, both ways |
| pulse shape | a click and a smooth flow part whose balance is drawn for each pulse kind; 10 % of the second pulses with a weaker click only |
| stretch | .3-8 s, log-uniform; a third of the twins from the first word to the last |
| within a clip | the state changes every .5-5 s: ordinary, clear doubled, hard doubled, slow with nothing between. In every order, so that what came before says nothing about the octave |
| random shimmer up to 3 dB, tremor of 4-8 Hz up to 6 dB | on a third of the ordinary and deep clips; **the label does not change** |

Weight of the pitch label in doubled voice: full from -6 dB audibility on, falling to 0 at -15 dB, 0 below. "Slow" is taught at full weight only where the second pulses are absent or under -40 dB (a soft opening of -14 to -25 dB belongs to a closure that is labelled slow because no second closure exists; it is made by its own rule).
Voice yes / no keeps its weight.

*From where.* Readers: the training readers of the plan (LibriSpeech, Common Voice 22, Samromur; those that `labels.py` does not leave out for checks), drawn as the generator draws them. Real speech: ds005403, women 08 11 15 17 20 24 26 29, men 12 14 19 21 23 27 30 31. Nothing of the Saarbruecken database is trained on. The range of the jitter was chosen knowing the table above, which comes
from its development persons; the closed persons are not in it.

*Checks before a network is trained* (on 24 shards of readers left out, seed 109; if one fails, the maker is mended, not the limit):
1. The label's closures lie within .3 ms of the pulses in the sound.
2. At least half of the doubled frames have double cycles that change by less than 1.5 %.
3. The spectrum of the voice stays within 3 dB of the reader's in third octaves, 100-5,000 Hz (first pulses).
4. A judge that sees only rate, level, length and the first pulses cannot tell the twins (AUC at most .55).
5. In the whole mix of candidate 1, of the frames with even (< 2 %) strong pulses at 38-65 a second, 35-65 % are labelled doubled (now 0.0 %). The same share for 65-130 a second is written down.
6. 20 clips are drawn and looked at, 10 of each half of the twins.

### New tests (builder B: `even_sets.py`, `even_test.py`)

Builder B does not read `even.py`, and A does not read B's maker. They share the plan, `common.py` and `closures.py` (what a closure is), nothing else.

| cell | what | n | network B now (W / M) | needed, women and men each |
|---|---|---|---|---|
| **R1, real** | even doubled held vowels, Saarbruecken, laryngograph truth | 306 vowels, 140 women (13,996 frames); 187, 91 men (8,984) | right 70 / 73, half 30 / 26 %, drops 33 / 21 a minute | **half at most 10 %, right at least 87 %, drops at most 10 a minute** |
| R2, real | ordinary held vowels, the same database, other persons | 120 women (13,587), 120 men (13,135) | right 98.2 / 98.5, twice .3 / .2 % | right at most 1 point under the final network, twice at most 1 % |
| R3, real | read speech, ds005403, sentences 13 on; women 01 04 05 06 07, men 02 03 09 10 | ordinary 20,818 / 20,115; regular doubling 995 / 256; other doubling 2,622 / 1,710 | ordinary right 95 / 97; regular: half 11 / 12; other: half 2 / 2 % | ordinary: right at most .5 points under the final network; doubling: half not clearly higher |
| **S1** | natural voice, its own source of every second cycle made weaker, duller, later; audibility from -6 dB on | 20 women, 20 men of LibriSpeech dev-clean, about 45,000 / 32,000 | right 45 / 62, half 48 / 34 % | **half at most 15 (W) / 12 % (M), right at least 72 / 80 %** (untouched, the method reaches 89 / 95) |
| S2 | the same, hard: -12 to -6 dB | | half 81-86 / 58-67 % | reported |
| S3 | the same in sequences: slow > clear > hard > ordinary, hard > clear, ordinary > slow | | clear after hard: half 35 / 10 % | the limits of S1 for the clear parts |
| C1 | the second cycles taken out: slow voice with nothing between | 20,842 / 19,941 | right 88 / 87, twice 5 / 7 % | right at most 2 points under the final network, twice at most 2 over it and at most 10 % |
| C2 | even slow notes, 40-65 a second | 11,938 / 11,936 | right 98 / 91, twice 0 / 6 % | the same |
| C3 | even deep notes, 65-95 a second | 11,954 / 11,962 | right 100 / 96, twice 0 / 4 % | the same, twice at most 1 over it and at most 5 % |
| C4 | natural voice with random shimmer of 1.5 and 3 dB, tremor of 3 and 6 dB | | right 89 / 95, half 0 % | half at most 1 %, twice at most 1 point over the final network |

- The limit of R1 is what the sound allows: the same vowels with their double cycles made uneven by 4 % give 10 % half.
- R1 and R2 are the list drawn before this amendment by rule: persons with crc32 of "svd" + number, modulo 10, under 8 are development, 8 and 9 are closed; at most 100 frames of a person count, 90 % intervals over persons. The archives of healthy voices, of ventricular voice and of mutational voice were not opened. The closed fifth
  (doubled: 89 vowels of 32 women, 112 of 31 men; without: 217 of 80, 172 of 61) has never been scored.
- The maker of S1-S3 and C1-C4 takes recorded voice apart by linear prediction and changes the speaker's own source; strength, place and length of the change are drawn from the laryngograph statistics of real doubled voice (Saarbruecken, development), not from the table of the training sound. Seeds: 20261222 + reader. The even
  notes repeat one natural cycle.
- These cells are scored on the posts without the voice detector's decision, because they ask for the octave; with it they are reported.
- The bench's own real cells (doubled, slow and irregular, sustained) stay as they are.

### What must not get worse

Against the final network: no blocking guard broken that it keeps (it breaks one of 41, light voice of women by .12 points), nor that one by more; no voice past the limit for single voices; selection score at most 1.0 lower; no creak cell clearly lower (over 2 points of Q and the paired 90 % interval below 0). Every creak cell stays
above the baselines where the final network is. Held notes and hum alone are looked at first: a hum with strong even partials looks like an even alternating voice.

### Fine-tuning

`train.py` gets `--init=<checkpoint>`: weights and averaged weights start from the averaged weights of the final network, step 0, new optimiser. Same network, loss and heads. New and old shards are mixed as whole files. Batch 48, warm-up 500 steps, then cosine down to 1 %.

| | new : old shards | steps | highest learning rate |
|---|---|---|---|
| **candidate 1** | 40 % (1,070 new, 1,600 of the final run's 3,200) | 6,000 | 4e-4 (the final run had 2e-3) |
| next, if guards and C1-C4 hold but R1 or S1 is missed | 60 % (1,070, 713) | 12,000 | 4e-4 |
| next, if R1 and S1 are met but a guard or C1-C4 breaks | 25 % (533, 1,600) | 6,000 | 2e-4 |
| next, if both | 40 % | 12,000 | 2e-4 |

At most **three** candidates. Each starts from the final network, not from the one before; the next row is chosen by the result of the one before; if the rule names a row that has been run, its steps are doubled. It stops as soon as one meets everything. The makers and limits are not changed after candidate 1 is scored.

### The choice, on public data only

1. The final network takes part. A candidate can be chosen if it keeps "what must not get worse" and the limits of R2, R3 and C1-C4. The decoder's constants are chosen as the plan says.
2. D = the lower one of women and men of the weighted mean of (right - half) in R1 (weight 2), S1 (1) and the bench's real doubled voice (1). The best D wins, if it is above the final network's with a paired 90 % interval above 0 (the same speakers drawn for both). Among equals: the selection score, then fewer drops.
3. If R1 and S1 meet their limits: **"cured on public sound"**. If D is better but a limit is missed: "better, not cured", with the numbers.
4. The chosen network then runs once over the private recording as an alarm: it can send the work back, it never chooses between candidates and its result is not written here.
5. The closed fifth of the Saarbruecken database and the closed speakers of ds005403 (women 13 18 25 32, men 16 22 28) are opened once, together with the plan's other confirmation sets, for the one network that is chosen. Persons used here are left out of every confirmation set.

**If nothing passes**, the final network stays and the fault is written into the results as open. No confirmation set is opened for a candidate, no limit is moved. A further try needs new evidence and a new amendment.

### What this would not show

The fault was found on one recording, and limits and makers were set with the numbers above in view, so R1 and S1 are development tests, not a confirmation. The held vowels are mostly of patients; real long doubled voice of healthy speakers is rare in public recordings (above), and real men under 118 a second show little of the fault,
so a cure there rests mainly on simulated voice. Second pulses under about -12 dB can hardly be heard by any detector; there the fault will stay.

**Added 9:43 AM, before anything new was built or trained** (one line above was corrected: the readers come from all three sources of the plan, not from LibriSpeech alone). The final network on the two real cells of held vowels, with its own decoder setting:

| | right W / M | half W / M | twice W / M | drops a minute W / M |
|---|---|---|---|---|
| R1, even doubled (140 women, 91 men) | 68.4 (63-73) / 69.2 (63-75) | 31.5 (27-36) / 29.7 (24-36) % | .0 / .2 % | 24 / 23 |
| R2, ordinary (120, 120) | 98.2 / 98.5 | .0 / .0 % | .3 / .2 % | 0 / 0 |

With the same decoder setting as network B it is worse than B in R1: right -2.6 points for women (90 % interval -4.3 to -1.0) and -5.5 for men (-8.0 to -3.0); against A -3.3 and -5.0. It had the same kinds of training sound and twice the steps: more of the same sound makes this fault larger, as a learned short cut would.
A candidate is measured against the final network, as written; that it is also better than B is reported with it, so that a mere return to B's level is not called a gain. Old shards for a mix are taken evenly over the final run's 3,200, new ones from the first on.

### The test cells, frozen (22 December, 10:30 AM, before any network, tracker or the app's detector has run on them)

Made by `scripts/pitch/net/even_sets.py`, limits checked by `scripts/pitch/net/even_test.py`; `bench.py --more=<even.json>` prints them as further cells of weight 0. 1,709 streams, 200 minutes; one hash over every sound, truth and mark (printed by `even_sets.py list`):
`66296cc6f6fc50248228f631eafb62e8ee6ace8b61d6ab1ce481a77a8d3cda5c`. Made a second time, 38 of 38 streams had the same bytes. None of the 40 readers is among the 1,172 LibriSpeech readers of the training lists; the 9 people of ds005403 are its development people; nothing of the Saarbruecken database was trained on. **No limit is changed.**

| scored frames (persons) | women | men |
|---|---|---|
| R1 even doubled vowels | 13,996 (140) | 8,554 (90) |
| of these under 130 closures a second (reported) | 490 (16) | 2,723 (40) |
| R2 ordinary vowels | 13,552 (118) | 13,100 (117) |
| R3 read speech: ordinary / regular doubling / other doubling / slow | 20,818 / 995 / 2,622 / 559 (5) | 20,120 / 256 / 1,718 / 1,106 (4) |
| S1 own source, clear: whole stretches / stretches of real length | 14,051 / 7,480 (20) | 12,314 / 7,579 (20) |
| S2 own source, hard | 7,860 (20) | 8,201 (20) |
| S3 in turns: clear / hard / ordinary / slow | 13,111 / 6,563 / 12,067 / 14,027 (20) | 12,105 / 7,920 / 12,391 / 11,084 (20) |
| S4 held doubled notes: clear / hard (added, reported only) | 15,913 (20) / 6,696 (15) | 12,407 (19) / 7,587 (18) |
| C1 / C2 / C3 / C4 | 18,041 / 12,343 / 12,351 / 35,460 (20) | 16,893 / 12,341 / 12,362 / 32,532 (20) |

What the check of the truth, by eye and by a second rule, found:

- **R1:** all 493 vowels looked at with sound, laryngograph and counted closures. In five the contact signal has ripples or extra waves that were counted as closures, one is a recording that occurs twice: left out. A second rule for a closure (the signal's crossing instead of its steepest rise) gives the same rate (median ratio 1.00).
- **R2:** all 240 looked at. In five the contact signal is broken or closures are missed: left out. Together 11 vowels, 500 frames (35 of women, 465 of men), so the values for R1 and R2 above, which still hold them, move a little; both ways of counting are given with the reference values.
- **R3:** all 136 stretches of regular doubling looked at, all right. Of 48 stretches of other doubling about one in seven is doubtful; that part was and is only reported.
- **Real second closures** come late in 94 % of women's and 76 % of men's stretches, and the weaker they are the later; the maker draws strength and place from these distributions, together.
- **The maker:** an unchanged source gives the recording back exactly; pulses and truth agree in every picture looked at.

What is weaker than the plan wanted:

- **S1 is less even than real held voice.** The readers' speech keeps its own movement: every second cycle differs by 1.2 / 2.0 % (women / men, median) against .8 / .9 % in the real held doubling; voiced stretches in read speech last .15 / .21 s in the median (longest twentieth .45 / .55 s). The training sound of before had 6.3 %.
- Therefore **S4** was added: the notes of C2 (men, 80-130 closures a second) and C3 (women, 130-190) with a second, different pulse in the middle of every interval, held and nearly perfectly even (.2-1 %). Its counterpart in C2 / C3 has the same strong pulses without the second, so the pair asks exactly the question of this amendment. It came after the limits, so it has none; it is reported beside them.

**Added 11:05 AM: the training sound is built (`even.py`, `even_real.py`, `check_even.py`), before any network was trained on it.** 1,070 shards, seed 9; checks on 24 shards of readers left out (seed 109), checks 2, 4 and 5 again on the 1,070 themselves.

| check | result |
|---|---|
| 1 label's closures on the pulses | median .026 ms off, 98.8 % within .3 ms (13,603 first pulses, 1,938 second ones as sharp as the first); the label's rate against closures counted one by one: 5-95 % within -17 to +12 cents (1,450 stretches). Duller second pulses (3,596) come later by their own low pass: 70 % within .3 ms, not counted |
| 2 doubled frames that change by under 1.5 % | 56 % (the 1,070 shards: 55 %) |
| 3 spectrum of the first pulses against the reader's | at most 2.1 dB (men, 60 clips), 1.2 dB (women, 48 clips) |
| 4 judge on rate, level, length, first pulses and all that is drawn afterwards | AUC .54 on 216 pairs, .51 on the 9,630 pairs |
| 5 share labelled doubled among even strong pulses at 38-65 a second, mix of candidate 1 | 36 % (39 % without recorded voice and held notes); at 65-130 a second 17 % (27 %) |
| 6 looked at | 56 clips with the label drawn on the sound, 20 more of the real speech, 8 whole clips |

*It did not pass at once.* The first version had 50 % in check 2, 6.5 dB in check 3 and 28 % in check 5. Mended in the maker: a calmer melody; the first partial lifted by 0-7 dB, because linear prediction makes it 2-4 dB too weak; twins taken from the place with the most voice of eight; held doubled
notes one after the other until the clip is full; slow states of .5-3 s; five pairs of men and four of women, and 2.25 of the three held notes by men. Two checks were made to compare like with like: 3 is measured with the pulses at the reader's own rate, in bands from that rate up (with half the rate the partials lie elsewhere);
5 counts recorded voice and held notes of the old shards by the share of their cycles that is really even (60 and 84 %, 9,037 and 5,968 cycles measured on the sound; with every one of them counted as even the share would be 34.7 %, just under the limit).

*Chosen where the text left it open.* Both twins weigh the same (kind 2 and kind 3, 1.5 in the loss). The place of the second pulse is log-uniform from .01 to .2 off the middle, so most lie where real ones do. The opening has the other sign than the closure, -9 to -22 dB in deep voice. Colour, place and strength of the second pulse change from
stretch to stretch, tract, echo and breath are the same for both twins; soft voice is drawn by the rate of all closures, not by the label. In the slow twins the odd partials that prove the slow rate are there: under a tenth of the energy in .1 % (men) and .3 % (women) of the frames.

*Real speech.* The laryngograph misses soft closures and then gives a half or a third of the rate. Labels now stand only where the sound itself supports them (`heard()` in `even_real.py`). In the clips the final network was right in 39 / 40 % (W / M) of the doubled frames before that and is in 78 / 80 % after it (622 / 232 frames), elsewhere in 36 % before and
10 / 11 % after. What is left is little: 65 s of doubled voice of the eight women and 30 s of the eight men, 9 and 11 s of slow voice.

*The new sound shows the fault, the counter-examples do not.* Final network on the 24 check shards, own decoder setting, frames with pitch weight:

| | right W / M | half W / M | twice W / M | n W / M |
|---|---|---|---|---|
| twins with the second pulses | 30 / 53 % | 63 / 42 % | 0 / 0 % | 25,207 / 25,387 |
| held doubled notes | 58 / 51 | 41 / 44 | 0 / 0 | 8,185 / 29,956 |
| twins without them | 85 / 81 | 0 / 0 | 7 / 13 | 33,222 / 34,696 |
| slow voice and notes, 40-65 | 82 / 85 | 0 / 0 | 1 / 5 | 1,237 / 24,572 |
| deep voice, 65-95 | 90 / 91 | 0 / 0 | 5 / 3 | 2,725 / 27,190 |

*What it does not hold.* Women's held doubled notes are a quarter of all (825 of 3,210 clips; doubled voice with weight: 3.2 h of women and 4.0 h of men in the twins, 1.3 and 3.9 h in the notes). Share of check 5 in the other mixes of the table: 60 % new 40 %, 25 % new 31 %. The even strong pulses of women's doubled voice (65-130 a second) stay mostly ordinary voice, because deep voices live there.

**Reference values on the frozen cells** (22 December, 11:04 AM; scored after the freeze above and before any candidate). The checker gives the values of the planner when the 11 vowels are counted back in: final right 68.4 / 69.1, half 31.5 / 29.8, network B 69.9 / 72.9 and 29.9 / 25.9. His values for network A and for base were read with network B's decoder setting (70.6 / 72.4 and 65.1 / 66.9, repeated here); below every network has its own.

Right / half in %, women; men. Today's worker, RMVPE, FCN-F0 (1953 samples, looks 122 ms ahead) and SFEEDS as published are other people's or older ways, for comparison; "low peak" is SFEEDS' rule in soft form with the decoder.

| cell | final | network B | network A | base | worker | RMVPE | FCN-F0 | SFEEDS | low peak |
|---|---|---|---|---|---|---|---|---|---|
| R1 even doubled, real | 68 / 32; 71 / 29 | 70 / 30; 75 / 25 | 72 / 28; 75 / 25 | 67 / 33; 70 / 30 | 34 / 65; 45 / 49 | 73 / 27; 82 / 18 | 88 / 11; 86 / 13 | 99 / 0; 97 / 2 | 100 / 0; 97 / 1 |
| R1 drops a minute | 26; 25 | 33; 24 | 24; 25 | 31; 30 | 85; 77 | 21; 9 | 11; 9 | 0; 1 | 0; 0 |
| R2 ordinary, real: right | 98.4; 98.8 | 98.3; 98.8 | 98.4; 98.7 | 98.4; 98.8 | 98.4; 98.5 | 98.4; 98.8 | 98.4; 98.5 | 97.9; 98.6 | 97.6; 98.7 |
| R3 regular doubling in read speech | 89 / 10; 92 / 8 | 89 / 10; 90 / 10 | 86 / 12; 88 / 12 | 78 / 21; 86 / 14 | 24 / 68; 43 / 35 | 49 / 50; 71 / 24 | 92 / 5; 68 / 18 | 91 / 7; 100 / 0 | 99 / 0; 100 / 0 |
| S1 clear | 74 / 25; 82 / 17 | 76 / 23; 83 / 16 | 72 / 27; 82 / 17 | 53 / 46; 70 / 29 | 34 / 61; 52 / 32 | 35 / 64; 77 / 20 | 82 / 15; 88 / 5 | 44 / 44; 56 / 24 | 65 / 29; 78 / 17 |
| of these whole stretches | 65 / 34; 76 / 23 | 67 / 31; 79 / 21 | 63 / 36; 79 / 21 | 42 / 57; 63 / 36 | 32 / 64; 50 / 33 | 27 / 72; 73 / 23 | 76 / 21; 86 / 7 | 41 / 46; 54 / 26 | 60 / 33; 74 / 20 |
| of these real length | 90 / 9; 90 / 9 | 91 / 8; 90 / 9 | 89 / 10; 89 / 10 | 73 / 26; 80 / 19 | 40 / 56; 54 / 31 | 50 / 49; 83 / 15 | 93 / 5; 92 / 2 | 49 / 40; 59 / 21 | 73 / 20; 83 / 12 |
| S2 hard (reported) | 62 / 37; 61 / 37 | 66 / 33; 65 / 34 | 61 / 37; 63 / 36 | 40 / 59; 48 / 51 | 16 / 77; 27 / 46 | 26 / 73; 63 / 32 | 66 / 31; 70 / 21 | 17 / 63; 22 / 36 | 34 / 57; 48 / 42 |
| S3 clear parts | 49 / 50; 60 / 39 | 53 / 46; 67 / 31 | 52 / 47; 67 / 31 | 30 / 69; 47 / 52 | 29 / 65; 44 / 39 | 21 / 78; 62 / 34 | 79 / 17; 83 / 10 | 41 / 47; 41 / 32 | 58 / 36; 66 / 28 |
| S4 held, clear (reported) | 15 / 84; 34 / 64 | 17 / 83; 36 / 63 | 19 / 79; 34 / 60 | 18 / 81; 38 / 59 | 15 / 85; 26 / 55 | 37 / 55; 76 / 22 | 63 / 34; 76 / 20 | 84 / 16; 79 / 6 | 88 / 7; 79 / 9 |
| C1 right / twice | 97 / 3; 97 / 3 | 96 / 4; 93 / 6 | 94 / 5; 94 / 5 | 99 / 0; 98 / 1 | 91 / 3; 59 / 4 | 99 / 1; 66 / 27 | 81 / 16; 55 / 34 | 81 / 1; 46 / 1 | 90 / 3; 81 / 10 |
| C2 right / twice | 98 / 0; 100 / 0 | 100 / 0; 99 / 0 | 98 / 0; 95 / 0 | 94 / 0; 98 / 0 | 46 / 0; 58 / 0 | 99 / 0; 100 / 0 | 94 / 0; 100 / 0 | 41 / 7; 39 / 3 | 82 / 8; 95 / 0 |
| C3 right / twice | 100 / 0; 100 / 0 | 100 / 0; 100 / 0 | 100 / 0; 99 / 0 | 99 / 0; 100 / 0 | 99 / 0; 100 / 0 | 100 / 0; 100 / 0 | 99 / 0; 100 / 0 | 83 / 5; 85 / 5 | 88 / 6; 95 / 0 |
| C4 half / twice | .0 / .4; .0 / .3 | .0 / .4; .0 / .3 | .0 / .4; .0 / .2 | .0 / .4; .0 / .0 | .3 / .1; .0 / .1 | .1 / .3; .0 / .0 | .0 / .5; .0 / .3 | .4 / .9; .3 / 1.2 | .0 / 1.3; .0 / 3.6 |
| limits missed, of 36 | 12 | 14 | 18 | 15 | 20 | 15 | 13 | 19 | 19 |
| D, women; men | 46.3; 53.3 | 49.2; 57.2 | 49.2; 58.0 | 29.5; 40.3 | -34.1; -.6 | 7.3; 52.1 | 69.5; 73.6 | 67.8; 74.9 | 77.8; 81.3 |

**The cells show the fault.** The same strong pulses at the same even pace, read by the final network: with nothing between them right in 98-100 % (C2, C3), with a second pulse of clear strength between them shown at half the rate in 84 / 64 % (S4). Long stretches are worse than short ones in the same readers (S1: half 34 / 23 against 9 / 9 %), and among hard, slow and ordinary parts the same clear voice is worst (S3: 50 / 39 %; 62 / 45 % in the first .5 s after slow voice, 46 / 36 % later).
Half falls steadily as the second pulse gets louder (S4, final: 98 / 88 % at -6 to -3 dB, 75 / 52 % at -3 to 0 dB, 21 / 13 % above), as it must if the labels are right. The final network misses exactly the limits of R1, S1 and S3 and none of the others. D of B against final: +2.9 (90 % interval -.1 to +5.6).

What to keep in mind when a candidate is read:

- **S1 is milder than the planner's trial** (network B: half 23 / 16 % against 48 / 34 % there), because it keeps the readers' own unevenness. Its limit for right (72 / 80 %) is met by the final network already and separates nothing; its limit for half is missed (25 / 17 against 15 / 12) and does the work. The limits stay as they are.
- **R1 alone can be passed by a wrong rule:** the low peak has 0 / 1 % half there, but fails C1-C3 and shows S1 at half in 29 / 17 %. Only all cells together count.
- **No limit looks at the slow parts of S3.** There the final network shows twice the rate in 10 / 8 % (B 11 / 10 %): the opposite fault, after doubled voice. It is reported for every candidate.
- S4 at -12 to -6 dB (hard) is nearly lost for everybody: right 0 % for our networks, 12-22 % for the two low-peak rules and FCN-F0. It stays a report, not a goal.

## Amendment 10, 2026-12-22, 1 PM (after a sceptic's review of amendment 9; no candidate has been trained or scored)

The review ran six short trial trainings (1,000 steps, 200 new and 300 old shards, from the final network) and scored them on the check shards and on *shadow cells*: the maker of the tests run on 40 LibriSpeech readers that training leaves out. No trial was scored on the frozen cells or the bench, none is a candidate.
The new sound cures much of the fault on natural voice there (S1 clear, half: 23 -> 8 % W, 16 -> 7 % M) and leaves untouched voice alone (98 / 99 % right). It also found two faults that had to be mended first, one in a test and one in the training sound. Where this amendment differs from the text above, it wins.

**1. C1 and the slow parts of S3 were not clean.** A closure that is taken out begins before its loudest moment, and the cut came after that beginning: what stayed had -7.6 (W) / -12.5 dB (M) in the median, in the middle of the slow cycle, where the plan itself counts a second pulse from -15 dB on. A network that hears second pulses was marked wrong:
the trial showed twice the rate in 20 / 17 % of the shadow C1 and in .2 / .4 % once the cut was mended (final network 3.2 / 2.6 and .2 / .2 %); in the slow parts of S3 24 / 22 and 2.4 / 1.3 %. Now the cycle before a closure that is taken out fades over its last 30 % (`changed()` in `even_sets.py`). C1 and S3 are made again; the other cells keep their bytes.

**2. One note decided the limits of C2 and C3** (40 notes per sex, 2.5 % each, right or wrong as a whole; allowed were 2 and 1 points). Now every reader has eight notes of each kind instead of two (the old two keep their bytes; S4 gets their twins), and a difference to the final network counts as broken as for every blocking guard of amendment 1: past twice the allowed value, or past it with a paired 90 % interval that leaves
out "no change". The upper ends (10 and 5 %) stay.

**3. Two cells get limits**, because they stand closest to the fault and to its opposite: **S4**, held doubled notes, clear, gets those of S1 (half at most 15 % W / 12 % M, right at least 72 / 80 %; the low-peak rule has 7 / 9 and 88 / 79, so the sound holds the answer); **S3, slow parts**: twice at most 2 points over the final network and at most 10 %.
So there are now two groups of limits. *The cure:* R1, S1, S3 clear, S4. *What must not break:* R2, R3, C1-C4, S3 slow, and the bench's guards. In the table of amendment 9 "R1 or S1 is missed" now means any limit of the cure, "a guard or C1-C4 breaks" any of the second group.
**"Cured on public sound"** is said only if all limits of the cure are met by women and men. S1 is a check that the cure carries over to natural voice, not a second proof beside R1: both makers change the second pulse in the same three ways, and S1's strengths come from the same development persons.

**4. Held notes in the training sound were lopsided.** Doubled notes came three to a clip, slow and deep ones one to a clip; by loss weight held notes with 40-65 strong pulses a second were doubled 1.8 to 1. The trial then showed even slow notes at twice their rate (shadow C2: 1.4 / 5.4 %, final network 0 / 0). Now every held kind comes as a row of notes (trial: 0 / .3 %).
That alone puts too much slow voice into the mix: check 5 falls to 32 % and fails. So one of the two clips per shard with slow running speech, which the slow twins hold anyway, becomes a fourth clip of held doubled notes, by a woman or a man with equal chance. Per shard: 18 twins, 4 deep, 3 slow (2 of them notes), 4 held doubled notes, 3 real speech. Held notes are now doubled .9 to 1 (40-65)
and 1.3 to 1 (65-130). The 1,070 shards and the mixes are made again, the checks repeated.
A seventh trial with this version, scored like the others: shadow C2 and C3 at twice the rate 0 / 0 and .6 / 0 % (W / M), S1 clear half 8 / 6 %, S4 clear half 25 / 7 % (first version 32 / 4, final network 87 / 71), S3 clear 21 / 5 %.

**5. Starting points** (decided 9:47 AM, after the final network's result on R1 and the second maker, before any candidate). The final network is worse than A in evenly doubled voice, so the first two candidates differ in nothing but where they start:

| | starts from | data, steps, highest rate | seed |
|---|---|---|---|
| **candidate 1** | the final network | 40 % new (1,070 : 1,600), 6,000, 4e-4 | 11 |
| **candidate 2** | network A | the same | 12 |
| candidate 3, only if neither meets everything | the better of the two (first: does it keep the second group; then D) | the row of amendment 9's table that its result names | 13 |

Both are run whatever the first one gives. "What must not get worse" is read against the final network for all three.

**6. The guard for light voice** (right, against the worker) had the limit 0 and blocked the final network for .12 points, a difference that nobody can measure (interval -.34 to +.13). It now fails when the difference is worse than -.5 points, and only then. This is a change after a result was seen. It binds every candidate alike and also frees the final network.

**7. The hum veto.** Every candidate is reported with and without it. Without it is preferred if hum alone, after the first 5 s and with the voice detector as in the app, is shown in at most 5 % of the time and nothing else breaks that the line with the veto keeps; the two guards that leave the voice detector out are then replaced by this one. Reason: the veto takes 12 points of long held notes, which are ordinary
practice, and hides one steady fan line of eight. A candidate and the final network are compared with the same veto setting. (Long held notes of men are right in only 60 % without the veto because the voice detector hides them; without its decision it is 96 %. That is no fault of the network, and no training sound is added for it.)

**8. Check 5** is also printed by what the loss counts (weights of the pitch label), beside the count of frames that the limit is about.

**Looked at and left as it is.**
- *Rates.* Training draws men's doubled voice at 70-130 and women's at 130-260 a second, while two thirds of the men's weight in R1 lie above 130 and a fifth of the women's above 260. On the shadow S1 men at 130-230 fall from 24 to 8 % half all the same. Three trials with a wider range against three without: men over 130 gain 5 points, women 7.5, but held notes of men under 130 lose 6.5.
  In reserve for candidate 3 if R1 fails for the high voices only: extra clips, not instead of the deep ones.
- *Twins in noise.* Where noise hides the second pulse the doubled twin loses its weight and the slow one keeps it (12.6 % of the doubled frames). With equal weights the shadow cells did not get better and slow twins were shown at twice their rate .8-4.8 points more often. A known weakness for second pulses that noise hides.
- *A single strong echo* 9 ms after the pulse at -8 dB makes slow voice look doubled (men, twice: final network 13 %, trial 43 %); at -14 dB it is 1 and 2 %. Teaching it as slow would contradict the hard second pulses, which have the same delay and level. Rare at a desk; left out.

**Harm to watch.** In all six trials the old, rough simulated doubling of deep men got worse (check shards, men under 130 a second, 4,587 frames: half 3.7 -> 7-12 %). It is reported for every candidate beside the bench's real doubled and irregular creak, women and men apart.

**Added 1:10 PM, before any candidate is scored: the new sound and the new cells are made.**

*Training sound*, 1,070 shards, seed 9. All six checks pass (checks 1-4 as the first version, looked at in the first version's pictures only):

| check | 24 shards of readers left out | the 1,070 |
|---|---|---|
| 1 closures on the pulses | median .030 ms off, 99.2 % within .3 ms (15,244 first and 2,431 second pulses) | |
| 2 doubled frames that change by under 1.5 % | 56 % | 54 % |
| 3 spectrum of the first pulses | at most 1.6 dB | |
| 4 judge without the second pulses | AUC .52 (216 pairs) | .52 (9,630 pairs) |
| 5 doubled among even strong pulses, 38-65 a second | 37 % | 36 % (39 % without recorded voice and held notes); by loss weight 32 % (34 %) |
| at 65-130 a second | 18 % | 18 % (28 %); by loss weight 19 % (28 %) |

*Test cells*, frozen again: 2,429 streams, 248 minutes, `5eb03c7efc3889dca70a9e7069823da4ca4f0fffc80960a9777e8a76c7755dfc`. All 1,589 streams of the other cells have the bytes of before; C1 and S3 (120) are changed, 720 notes are new. Frames (women; men): C2 49,367; 49,374. C3 49,419; 49,445. S4 clear 36,981; 33,132 (20 persons each), hard 17,966; 17,556.

*Reference values of the cells that changed*, right / half / twice in %, women; men:

| cell | final | network B | network A |
|---|---|---|---|
| C1 every second cycle out | 99 / 0 / .1; 99 / 0 / .2 | 99 / 0 / .1; 99 / 0 / .4 | 99 / 0 / .2; 99 / 0 / .3 |
| C2 even slow notes | 99 / 0 / 0; 100 / 0 / 0 | 99 / 0 / 0; 99 / 0 / 0 | 98 / 0 / 0; 98 / 0 / 0 |
| C3 even deep notes | 100 / 0 / 0; 100 / 0 / 0 | 100 / 0 / 0; 100 / 0 / 0 | 99 / 0 / 0; 99 / 0 / 0 |
| S3 slow parts | 97 / 0 / 1.5; 96 / 0 / 1.3 | 98 / 0 / 1.5; 97 / 0 / 1.3 | 98 / 0 / 1.2; 97 / 0 / 1.1 |
| S3 clear parts | 49 / 50 / 0; 60 / 39 / 0 | 51 / 48 / 0; 67 / 32 / 0 | 50 / 49 / 0; 67 / 32 / 0 |
| S4 held, clear | 19 / 80 / 0; 31 / 68 / 0 | 24 / 76 / 0; 34 / 65 / 0 | 21 / 77 / 0; 32 / 64 / 0 |
| S4 held, hard (reported) | 0 / 100 / 0; 2 / 98 / 0 | 0 / 100 / 0; 2 / 97 / 0 | 0 / 99 / 0; 2 / 96 / 0 |

So the 8-10 % of twice the rate that the table above shows in the slow parts of S3, and most of what it shows in C1, was the test's own leftover and no fault of the networks. The other people's trackers have not been run on the changed cells again. The final network and network B miss 16 of the 18 limits of the cure, network A 17; none of the three breaks one of the 24 others.

## Amendment 11 (2026-12-22, 2:03 PM): candidates 1 and 2 are scored; what candidate 3 is

Written after candidates 1 and 2 were scored on the bench and the cells and before candidate 3 is trained. The makers of the 1,070 shards, the cells, the limits and the way of choosing stay as they are.

**Result of the first two**, against the final network:

| | final | candidate 1 | candidate 2 |
|---|---|---|---|
| decoder chosen, with veto (without it hum alone is shown in more than 5 %) | j6-l6-v2.5-o.5-p.5 | j12-l6-v2.5-o0-p.5 | j24-l6-v2.5-o.5-p.5 |
| D, women; men | 46.3; 53.3 | 78.4; 78.0 | 74.9; 79.5 |
| limits of the cure missed (of 18) | 16 | 3: half in R1 (11.0, limit 10), S3 clear (16.9, limit 15), S4 clear (22.4, limit 15), all women | the same 3: 12.7; 17.1; 26.6 |
| limits of what must not break missed (of 24) | 0 | 2: ordinary vowels of men (R2), right 97.2 (limit 97.8), twice 1.7 (limit 1) | the same 2: 97.2; 1.7 |
| blocking guards missed (of 41), voices past the limit | 0, 0 | 2, 1 | 4, 1 |
| creak cells clearly lower than the final network's (Q, over 2 points, paired interval below 0) | | 4: simulated doubled women -5.2, men -4.1; simulated on bad microphones women -4.2, men -2.1 | 3: simulated doubled women -5.6, men -4.5; bad microphones men -2.9 |
| selection score, against the final network | 69.3 | 70.6, +1.3 (+.3 to +2.4) | 70.6, +1.3 (+.2 to +2.4) |

The loss in simulated doubled voice sits in its frames whose weak pulse is hardly there (Q 44 -> 2 women, 47 -> 30 men with candidate 1): with the new sound the network reads one pulse as one pulse, and there the second one cannot be heard. In real creak no cell is clearly lower, and the second maker's doubled voice goes from 62 to 93 % right (women) and 84 to 94 % (men).

Neither meets everything, so there is a candidate 3. Both miss the same limits of the second group; by D candidate 1 is the better one. So candidate 3 starts from the **final network**. Limits of the cure and guards are both missed: the row is "both", **40 % new, 12,000 steps, highest rate 2e-4**, seed 13.

**The reserve of amendment 10 (rates) is used.** It was meant for the case that R1 fails for the high voices only, and that is the case: women's R1 misses its limit through the voices above 260 closures a second.

| half in R1, %, counted as the test counts | women under 260 | women 260-330 | women over 330 | men under 260 | men 260-330 | men over 330 |
|---|---|---|---|---|---|---|
| frames, persons | 10,820, 123 | 2,664, 52 | 512, 15 | 8,244, 89 | 244, 9 | 66, 2 |
| final | 31 | 37 | 49 | 28 | 53 | 79 |
| candidate 1 | **8.0** | 20 | 45 | 8.7 | 5 | 92 |
| candidate 2 | 9.1 | 23 | 45 | 7.9 | 9 | 71 |

So 270 extra shards are made by the same maker (`gen.py --even=high`): 16 pairs of twins each, half of them men, doubled at 130-260 (men) and 260-400 a second (women). Nothing but pairs, so doubled voice and voice with one pulse stay equally frequent in them; the single halves are voices with one pulse at 65-130 and 130-200 a second. They come on top of the row's 1,070 : 1,600, not instead of any, so 46 % of the clips are new. (With 2,010 old shards, to keep 40 %, check 5 fails: 34 % where 35 are needed.)

| check | 270 extra shards | 1,340 new : 1,600 old |
|---|---|---|
| 1 closures on the pulses (20 batches) | median .025 ms off, 97.2 % within .3 ms | |
| 2 doubled frames that change by under 1.5 % | 55 % | 55 % |
| 3 spectrum of the first pulses (20 batches; at most 3 dB) | 2.3 dB | |
| 4 judge without the second pulses | AUC .51 (4,320 pairs) | .52 (13,950 pairs) |
| 5 doubled among even strong pulses, 38-65 a second (at least 35 %) | | 37 % (39 % without recorded voice and held notes); by loss weight 32 % (34 %) |
| at 65-130 a second | | 21 % (30 %) |
| 6 looked at | five pairs, labels on the pulses | |

**Seen and not repaired.** Both candidates show two men's /u/ vowels (98 and 127 Hz) and some of men's held notes at 115-135 Hz at twice their rate. The new sound has held notes with one pulse a cycle at 40-95 a second only, but held doubled notes whose strong pulses come at 65-130. Held single notes at 95-135 would be the direct counter-example. They are no part of the reserve and the makers may not change now, so candidate 3 goes without them; its extra single twins are running speech.

**Added 3:05 PM: result.** Candidate 3 is scored too, and none of the three can be chosen by the rule: [pitch-net-doubling-2026-12-22.md](pitch-net-doubling-2026-12-22.md).

## Amendment 12 (2026-12-22, 8:48 PM): round 2 against doubled voice shown at half its rate, before any candidate of it is trained or scored

Round 1 ended without a choosable network ([pitch-net-doubling-2026-12-22.md](pitch-net-doubling-2026-12-22.md)). Three looks (the line rule, the training sound, a check on the pulses) and this plan searched for what is left. Trial networks were scored only on *shadow cells*: the test makers run on 40 LibriSpeech readers that neither training nor the frozen cells use, and new sounds made from the same readers.
**No trial network of round 2 has been scored on a frozen cell, on the bench or on the hostile sounds.** On the frozen cells only truth, sound and the stored lines of round 1 were read again. Where this amendment says nothing, amendments 9-11 hold. Values are women; men unless said otherwise.

What the line has to do has not changed: show the rate at which the folds close, and stay there. A line that flips between two octaves is as bad as one that stays low, and an ordinary note that jumps an octave up is just as bad. So round 2 counts flips and lateness besides shares of frames.

### 1. The cause of what is left

**a. The strong end.** R1 by the level of the odd partials (3, 5, 7 of the slow rate against 2, 4, 6), stored lines, a person at most 100 frames:

| half, % | final | candidate 1 | network B | FCN-F0 | RMVPE | SFEEDS | low peak |
|---|---|---|---|---|---|---|---|
| strongest fifth (n 2,800; 1,711) | 67; 70 | **28; 31** | 64; 65 | 31; 43 | 74; 63 | 2; 4 | 2; 1 |
| of it under 130 closures a second (n 114; 452) | 25; 55 | 7; 18 | 14; 38 | 17; 37 | 37; 38 | 0; 2 | 0; 0 |

In the four weaker fifths candidate 1 has 8; 4 %. The sound holds the answer in real vowels: the *first* partial of the slow rate is nearly missing in real doubled voice, however strong the odd partials above it are, and it is there in voice with one pulse a cycle.

| strong frames (odd partials within 7.5 dB) | partial 1 against 2, dB, median (quarter to quarter) | under -14 dB, % | n frames; persons |
|---|---|---|---|
| **real, doubled**: held vowels (R1) | -20 (-23 to -18); -20 (-25 to -16) | 94; 89 | 2,422; 1,464 (88; 47) |
| read speech, development people (R3) | -19 (-24 to -15); -22 (-26 to -19) | 81; 100 | 412; 148 (5; 4) |
| read speech, training people | -16 (-19 to -12); -14 (-18 to -10) | 63; 47 | 2,561; 499 (9; 6) |
| read speech, a fourth recording (OSF 5yn2f) | -17 (-20 to -14); -22 (-25 to -18) | 73; 93 | 686; 240 (6; 2) |
| **made, tests**: S1 / S3 clear | -7 / -7; -8 / -7 | 6 / 2; 13 / 4 | 714 / 628; 1,181 / 934 |
| S4 clear | -13 (-17 to -11); -14 (-18 to -9) | 46; 49 | 1,800; 1,524 |
| made, training: twins of round 1 | -7 (-14 to -1); -9 (-16 to -3) | 24; 31 | 3,908; 5,697 |

In real voice with one pulse a cycle (read as if it were doubled) it is under -14 dB in 3 / 7 / 6 % of the frames at 36-65 / 65-95 / 95-130 a second (n 6,673 / 12,417 / 15,926, 16 people) and in 12 / 9 / 6 % in a second recording (n 3,162 / 6,436 / 12,740, 10 people). It alone separates R1's strong frames from the ordinary vowels of R2 with an AUC of .97 / .99 / .96
at 130-190 / 190-260 / 260-340 closures a second (n 1,735 / 1,297 / 300 against 263 / 2,403 / 3,293).
The likeliest reading: both real pulses move nearly the same air, and differ in how sharply and when they close; the makers of round 1 made the second one weaker as a whole. Two things follow, and one does not:

- *The made strong cells ask too hard a question.* The networks do use the first partial. On held notes with a second pulse made as in real voice (alike below 200-800 Hz, weaker above) candidate 1 shows half in 24; 12 % where the first partial is under -14 dB, in 41; 24 % at -14 to -8 and in 79; 60 % above (n 2,221 / 1,886 / 1,740; 2,631 / 2,120 / 774). In R1's strong frames only 5; 10 % lie above -14 dB at all. Round 2 therefore gets a made cell with real partials (S5).
- *Something is left even there.* In R1's strong frames with the first partial under -20 dB candidate 1 still shows half in 14; 33 % (final 59; 65), at -20 to -14 in 35; 34 % (n 1,372 / 1,361; 794 / 661).
- *It is not cured by such pulses in the training sound.* A trial with them in most of its clear doubled voice (6,000 steps, else like its twin) gave half in 28; 11 % against 25; 12 % on those frames, and lost more real leaps (d). Nine trial recipes with the usual weight all lie at 21-28; 9-12 % on that measure, three with doubled voice at twice its weight in the loss at 14-18; 7-11 %.

So what is left at the strong end is, as far as these trials show, no missing example but the price at which the network buys "doubled" against "slow". The one lever that moved it, the weight, has a price of its own in single and slow voice; a line rule pays a part of it back (sections 3 and 4).

**b. The line flips.** Octave steps a minute inside voice whose rate does not jump (counted as in section 7), stored lines, final network -> candidate 1: R1 64 -> 21; 58 -> 20. S1 clear 71 -> 16; 72 -> 21. S3 clear 61 -> 33; 71 -> 19. S4 clear 5 -> 5; 15 -> 1. In ordinary voice both have 0-6 (S0: 0; 0-.3).

**c. Ordinary held notes of men at 95-170 a second** jump an octave up (candidate 1: 4 / 8 / 16 % of the frames at .3 / .6 / 1.2 % jitter; final network and network B 0). The new sound of round 1 holds single held notes only at 40-95.

**d. A price that round 1 did not measure: a real drop by an octave.** Held notes of the shadow readers that leap by an octave (a semitone more or less) every .6-1.6 s, 88-185 against 176-385 Hz, 98; 182 leaps each way. After a leap down the line stays on the upper octave for more than .5 s in 0; 9 of them with the final network, in **9; 33** with candidate 1 and in 22; 24 with the training look's mix.
The new sound teaches "an octave below what ran before: doubled voice". To a voice trainer the change from the upper to the lower register is ordinary practice, so this counts as much as the fault that is being mended. Twins over a wide range of rates keep it (1; 10), and so do leaps in the training sound (0-8; 4-13).

### 2. What was tried and is not taken

- **A check on the pulses** (a second detector that listens for closures and may overrule the network). With an unknown sound maker it adds nothing to the network's own margin: natural hard doubled voice kept at 1 % false alarms 60 / 63 % with the margin alone, 58 / 59 % with both.
- **A cost for leaving the line's octave downwards.** It lowers flips in strongly doubled voice (25; 29 -> 12; 20 a minute on the line look's cells) but hides real drops: after a leap down late in 22; 57 of 98; 182 with candidate 1 (without it 7; 33) and in 48; 61 with the training look's mix (22; 24). In the first half second of slow voice after doubled voice it raises twice the rate from 11; 13 to 20; 21 %.
- **Second pulses alike below, as in real voice, in the training sound**: see a.
- **Slow voice at its own, natural rates in the training sound.** In real speech slow voice is seldom exactly half of what ran before: the ratio is .22 / .34 / .47 / .58 / .77 (5 / 25 / 50 / 75 / 95 %, ds005403, 693 changes of 24 people); exact halves (within 6 %) are 14 %, hardly more than in equally wide windows beside it (10-11). Round 1's training always made it exactly half. Two trials that differ in this only:
  doubled voice in its first half second after ordinary voice gets better (half 33; 18 against 42; 23 %), strong held doubled notes do not (47; 32 against 47; 29), and slow voice at exactly half after doubled voice gets worse (at twice 17; 28 against 6; 9 %). Real leaps are the same with both. Exact halves stay, for S3's slow parts.
- Longer memory (seconds), a fixed cost for low rates, a cost only for steps of exactly one octave, taking the pitch label off dull second pulses: no gain or a loss.
- *Not finished and so not judged*: a network with a wider direct path.

### 3. The line rule, the same for every candidate

`decode.py` and `decode.mjs` get one more number, `up` (0 = off = today's decoder, bit for bit; candidates: **2**, setting name with `-u2`). The decoder remembers two things from step to step: *home*, the pitch state it posted last (-1 at the start), and *away*, how many moments in a row had no pitch. In every step, after the five heads' log scores E are made and before the pass over the later heads:

- if `up` > 0 and *home* is at least state 57 (90 Hz): E[h, i] -= `up` for all five heads and for i from *home* + 31 to *home* + 41 (an octave higher, five states either way; not past the last state).
- After each of the two posted moments: if a pitch state was chosen, *home* = that state and *away* = 0; else *away* += 1, and once *away* is over 80 (one second) *home* = -1.

Everything else stays: the 72 settings of the plan, chosen per network by the plan's procedure with the rule on; early answer, veto, 400 Hz ceiling, fine pitch. It costs nothing worth naming and adds no delay. It asks for evidence of two nats at every moment before an ordinary note may jump an octave up; nothing holds the line back on the way down, and nothing below 90 Hz, so the way out of slow voice stays free.
On the line look's cells it halves men's held notes at twice their rate (5.5 -> 2.3 % with the training look's mix, 8.7 -> 3.7 with doubled voice at twice its weight, women to .1 at most) and leaves slow voice as it is; its price is 2-3 points more half in women's clear doubled voice. Every candidate is also reported without it. No check on the pulses goes with any candidate.

### 4. The training sound

Everything comes from the makers of round 1 (`even.py`, `gen.py`) and the same readers and real speech; the families below are new switches. **Counter-examples come as twins wherever a twin exists**: the same note, once with the second pulses and once without, so that nothing but the sound tells the rate.

| shards of 32 clips | what | seed |
|---|---|---|
| 800 | the final run's own (evenly over its 3,200) | |
| 400 | round 1's even shards (evenly over the 1,070), slow voice at exactly half | 9 |
| 320 **held** | 8 pairs of held notes that are doubled from end to end, closures 90-300 (men), 130-400 (women) a second, so that their halves are single notes at 45-150 and 65-200; and 16 held single notes at 80-180 / 150-350. Jitter .2-4 % (one in five to 15 %). Half of all notes on a dark place of the voice (the darkest 12 % of the clip) | 1201 |
| 120 **leaps** | 8 pairs of held notes that go from ordinary into doubled voice and back (doubled .3-8 s, ordinary .5-5 s); without the second pulses the same note leaps down by an octave. And 16 held single notes, half of them leaping by an octave, a semitone more or less, every .5-3 s: men 80-200, women 110-220 and twice that | 1202 |
| 240 **wide** | 16 pairs in running speech, closures 70-200 / 130-320, second pulses mostly -5 to -16 dB and mostly of another shape, three in four late or early by 2-20 % of the double cycle; ordinary, doubled and slow in turn | 1203 |
| 102 **turns** | 16 pairs, slow and doubled voice after each other every .3-3 s | 1204 |
| 70 **triple** | three pulses to a cycle, the 2nd and 3rd 3-12 dB weaker; the label is every closure; 24 running, 8 held | 1205 |
| 240 **none** | no voice; over half of them hums and fans | 1206 |

2,292 shards, 73,344 clips, 163 hours. *Weight of the pitch label in doubled voice*: round 1's shards as they are (full from -6 dB, none under -15); the new families full from -9 dB, none under -15. On top of it the candidates' own factor (section 5). Kind numbers as before (2 doubled and triple, 3 slow twin, 1 single); the new shards keep the audibility per frame.
*Checks before a candidate is scored*, on 24 shards of readers left out (seed 109): (1) closures of the label within .3 ms of the pulses in 95 % of them; (2) in *held* and *leaps* at least half of the doubled frames with double cycles that change by under 1.5 %; (3) a judge without the second pulses cannot tell the pairs of *held*, *leaps*, *wide* and *turns* (AUC at most .55);
(4) after a drop of the strong pulses by an octave in *leaps*, 35-65 % of the weight says doubled; (5) twenty clips drawn and looked at. Check 5 of amendment 9 is printed for the whole mix, without a limit, because single and triple notes are part of it now.

*What the trials say* (6,000 steps from the final network, seed 41, shadow cells, half in % unless said otherwise):

| | candidate 1 | the training look's mix | + *wide*, single leaps only | the same, doubled voice x 2 | **this table's sound, doubled voice x 2** |
|---|---|---|---|---|---|
| strong held doubled notes, first partial under -14 dB | 24; 12 | 24; 12 | 22; 12 | 14; 7 | 18; 7 |
| S1 clear | 6; 6 | 7; 7 | 8; 7 | 7; 6 | 8; 6 |
| S3 clear | 17; 3 | 18; 3 | 19; 3 | 19; 3 | 19; 3 |
| S4 clear | 14; 7 | 15; 6 | 14; 6 | 10; 4 | 10; 3 |
| doubled voice after ordinary voice, first .5 s | 41; 30 | 42; 23 | **65**; 24 | 59; 20 | 42; 19 |
| slow after doubled voice, first .5 s, natural rates: *twice* | 5; 4 | 3; 3 | 1; 3 | 3; 9 | 8; 11 |
| real leaps down, late, of 98; 182 | 9; 33 | 22; 24 | 0; 4 | 2; 5 | 8; 13 |
| ordinary held notes: *twice*, without the line rule | 1.5; 10.2 | .3; 5.5 | .5; 5.5 | 1.4; 8.7 | .9; 8.2 |
| the same with it | | 0; 2.3 | .1; 2.1 | .1; 3.7 | .1; 3.1 |

*How to read it.* The families mend what they are made for: real leaps, and with the twins of *leaps* also the start of doubled voice after ordinary voice, which single leaps alone had made much worse for women (an octave down in a held note was then nearly always a leap). The rest is a trade: twice the weight buys the strong end and pays in slow voice after doubled voice and in men's held notes.
**No trial meets all limits of section 8 even on its shadow cells**; the clear parts of S3 stay at 17-19 % half for women (limit 15) whatever is mixed in. So "better, not cured" is the likely result of this round, and the plan is written so that it can say that. The sound of candidate 4 with the usual weight has not been tried as such: its sound is the last column's, its weight the third's.

### 5. The candidates

At most three, all with the line rule of section 3 and the sound of section 4, all from the final network, highest rate 4e-4 (batch 48, warm-up 500 steps, then down to 1 %, as before). Names go on from round 1.

| | when | doubled voice in the loss | steps, shards | seed |
|---|---|---|---|---|
| **candidate 4** | first | x 1 | 6,000; section 4 | 14 |
| **candidate 5a** | candidate 4 keeps "what must not break" and misses the cure | x 2 | the same | 15 |
| **candidate 5b** | candidate 4 breaks something there | x 1 | 12,000; 160 more *held* and 120 more *leaps* (seeds 1211, 1212) | 15 |
| **candidate 6** | after 5a, if 5a keeps "what must not break" | x 2 | 12,000 | 16 |
| | after 5a, if 5a breaks it | x 1.4 | 12,000 | 16 |
| | after 5b, if 5b keeps it and misses the cure | x 2 | as 5b | 16 |
| | after 5b, if 5b breaks it too | none: the sound does not give both at this size of network, and the round ends | | |

*x f*: the pitch weight w of kind 2 becomes f times the smaller of 1 and 2 w (for f = 1 it stays w). The factor comes before the 1.5 that creak kinds have.
Why the usual weight first: only a network that breaks nothing can be chosen, and the trials say that twice the weight breaks slow voice and held notes; it is tried as soon as there is room for it. **It stops at the first candidate that meets every limit**, old and new, and every guard. Whatever the results, there is no candidate 7. "Breaks" means: a limit of the second group of section 8 or of amendments 9 and 10, a blocking guard that the final network keeps, or the selection score. Shards, cells and limits do not change after candidate 4 is scored.

### 6. The cells

**What stays.** The frozen cells of round 1 keep every byte (2,429 streams, `5eb03c7e...`), and so do the bench, its guards and the hostile sounds. S1, S3 and S4 keep their limits although their strong frames have a first partial that real voice does not have (section 1a): that makes them harder than real voice, not easier, and a limit is not moved in the middle of a study.

**What is new**, made by `even_sets.py` from the same 40 readers of LibriSpeech dev-clean as S1-S4 (20 women, 20 men; no training list and no look of round 2 has them), seed (20261223, reader number, cell number), frozen with one hash and with reference values of the final network, network B and candidate 1 before a candidate is scored.
The builder of the tests does not read the training maker (`even.py`, `gen.py`) nor the trial generators. Common to all new made cells: the reader's own source from linear prediction as in S1-S4; one steady place of the voice per note; breath of the source at 1 % of the cycle's level; pulses 3 % uneven in size (one standard deviation); the rate drifts by a quarter semitone; level .05, noise floor .001.

| cell | what | how much |
|---|---|---|
| **R1s** | the frames of R1 whose odd-partial level is at or over -7.4 dB (women) / -7.7 dB (men), the strongest fifth. Level: Hann window of 12 cycles, at least 80 and at most 160 ms, 32,768 points; the largest power within a tenth of the slow rate around each partial; 10 log10 of (P3 + P5 + P7) / (P2 + P4 + P6), partials of half the true rate. The list of frames is frozen | 2,800; 1,711 frames, 88; 47 persons |
| **S5** | held doubled notes with a second pulse **as in real voice**: the reader's own next cycle, alike below a corner (300-1,200 Hz, log-uniform; second order, no delay), 1-20 dB weaker above it, size exp(N(0, .05)), late as in the laryngograph table of S1. First pulses .2-1.2 % uneven in time (log-uniform). Closures 80-190; 130-320 a second. Not scored before the check: in frames with odd partials of -7.5 dB and more the first partial must have a median of -23 to -14 dB against the second and lie under -14 dB in at least 60 %; if not, the maker is mended (steeper corner, smaller differences in time), never the check | 8 notes of 3.6 s a reader |
| **S6** | the same second pulse in the readers' running voice, whole stretches (as S1's state 5) | 20 s a reader, two draws |
| **H1** | **ordinary held notes with natural unevenness**: twelve neighbouring cycles of the reader's own voice one after the other, there and back, each with its own shape and size; .2-1.5 % jitter (log-uniform); every fourth note with a vibrato of .3 semitones at 5 Hz; men at 95-170, women at 170-340 a second. Three kinds in turn: as it is; dark (low pass at 1.2-2.5 kHz); thin (high pass of second order at 150-300 Hz, a laptop's microphone, which weakens the first partial) | 9 notes of 3.6 s a reader |
| **H2** | **real sung notes**: VocalSet (CC BY 4.0), straight scales and arpeggios, never trained on (two of the men, 1 and 4, are in the bench with their vocal fry). Truth = Praat's autocorrelation, where its cross-correlation says the same within 3 %, in runs of .3 s and more. Men 1, 2, 4, 5, 6, 7, 8, 10 at 95-170 Hz, women 1-9 at 170-400 Hz. Men 3, 9 and 11 are left out (two belong to the closed singers, one has no notes there) | 30,157 frames of men; women about 3,000-4,000 each |
| **T1** | **the way in and out**: held voice that passes through ordinary, doubled (S5's second pulse) and slow voice, .8-2 s each, in the orders o-d-o-s-o-d-s-d and o-s-d-o-d-s-o. Slow voice at ratios drawn from real speech (.20 .24 .34 .47 .58 .77 .80 at 0 / 5 / 25 / 50 / 75 / 95 / 100 %; within 26-110 a second), in every fourth trip at exactly half. Closures 82-150; 150-250 | 8 trips a reader |
| **L1** | **real leaps by an octave**: an ordinary held note that goes to twice its rate and back, a semitone more or less (uniform), every .6-1.6 s; low part at 88-185 (men), 110-185 (women) | 4 streams with 8 parts a reader |
| **R4**, reported | regular doubling in read speech with a laryngograph, OSF 5yn2f (CC BY 4.0), ten people no network has heard, cut like R3; sex by the median rate | 1,659 frames, 1,020 of them strong; no stretch of .3 s, two men: too thin for a limit |
| **C5**, reported | slow voice (C1's) with a soft opening of the other sign, -20 to -14 dB, or one echo 8-12 ms after each pulse at -12 dB: the two sounds between slow pulses that are no closure | 20 s a reader, both kinds |

T1 is scored apart for: ordinary, doubled and slow voice, each in its first .5 s and later, and slow voice at natural ratios apart from exact halves.

### 7. How flips and lateness are counted

**Octave steps a minute.** Two neighbouring shown values, at most .3125 s apart, whose ratio is one octave within .15 octaves up or down, while the truth at both moments moves by less than half an octave; at least one of the two moments belongs to the cell. Their number divided by the minutes of the cell's voiced frames. Truth without a value counts for nothing. Steps up and down are printed apart, the limit is for both together.

**Lateness.** For every true change (T1, L1; the new part must hold .4 s of voice): the time from the change to the first moment from which 9 of the next 10 frames (10 ms each) are right within 10 %. *Late* = more than .5 s, or never.

Both go into `even_test.py`, with paired intervals over persons as the shares have.

### 8. Limits, women and men each

All limits of amendments 9 and 10 stay, none is changed. The new ones were written down before the last three trials of section 4 were scored, with the earlier ones and candidate 1 in view, and not changed afterwards (one row was moved: being late into doubled voice belongs to the cure, because the final network itself is late there). "Final" is the final network with its own decoder. A limit that is a difference to the final network counts as broken as in amendment 10: past twice the allowed value, or past it with a paired 90 % interval that leaves out "no change".

| | limit | why this |
|---|---|---|
| **The cure** | | |
| R1s, strongest fifth of real doubled vowels | half at most **20 %**, right at least **75 %** | twice what all of R1 may have, so that this fifth uses at most 4 of R1's 10 points; two plain rules read 94-98 % right there, so the sound allows it. Under 130 closures a second reported (452 frames of 23 men: too few persons for a limit) |
| S5 held, real partials | half at most **15; 12 %**, right at least **72; 80 %**; its strong frames (odd partials at -7.5 dB and more) half at most **20 %** | the limits of S4 and of R1s |
| S6 running, real partials | half at most **15; 12 %**, right at least **72; 80 %** | the limits of S1 |
| T1, late into doubled voice | at most **25 %** of the changes, median at most .15 s | no change of the true rate: being late means showing half |
| octave steps in R1, S1 clear, S3 clear, S4 clear, S5, S6 | at most **10 a minute** in each | R1 already may have at most 10 sudden drops a minute; the same number now holds for steps both ways and in every doubled cell. Aim: 4 |
| **What must not break** | | |
| H1, ordinary held notes | twice at most **1 point** over the final network and at most **2 %**; in the thin kind at most 2 points over it; in no more than 2 of 20 readers over 10 % | the final network has none in the shadow notes. One point is .6 s in a minute of held notes; less cannot be told from chance with 20 voices |
| H2, real sung notes (a person at most 1,000 frames) | twice at most **1 point** over the final network, no singer more than 5 over it; right at most 1 point under it | the same |
| octave steps in ordinary voice: S0, R2, R3 ordinary, S3 ordinary, H1, H2, T1 ordinary | at most **2 a minute** over the final network | amendment 2 allows the whole line 2 drops a minute |
| octave steps in slow voice: C1-C3, S3 slow, T1 slow | at most **3 a minute** over it | |
| T1, slow voice after doubled voice, first .5 s, natural ratios | twice at most **5 points** over the final network; later at most 2 | the counter-fault of the cure; exact halves are reported beside it, S3's limit covers them |
| T1, late into ordinary or slow voice | at most **5 %** of the changes, or 3 points over the final network | the final network is late in 0-5 % of them |
| L1, late after a real leap, up and down apart | at most **5 points** over the final network and at most **10 %**; median at most .15 s | a singer sees every one of them |

The lateness limits are the answer to "how late may the line follow a real change of register": within .15 s in the middle, and in nine of ten changes within .5 s.

### 9. Guards and choice

- **The bench's guards as they are**, for every candidate, with the hum veto and without it (amendment 10, point 7); so are the creak cells, the selection score, the hostile sounds and the single voices. "What must not get worse" of amendment 9 is read against the final network.
- A candidate **can be chosen** if it keeps every limit of "what must not break" (R2, R3, C1-C4, S3 slow; H1, H2, T1, L1 and the steps in ordinary and slow voice), the blocking guards that the final network keeps, and the selection score (at most 1.0 lower). The low-register man of amendment 8, whose reference lies an octave low, is not held against it.
- Among those that can be chosen the larger D wins, as in amendment 9, if it is above the final network's with a paired 90 % interval above 0; among equals the one with fewer octave steps in R1, then the selection score.
- **"Cured on public sound"** is said only if all limits of the cure hold, old and new, for women and men. Otherwise "better, not cured", with the numbers.
- **If none can be chosen, the final network stays**, and the fault goes into the results as open, with the best candidate's numbers beside it. Whether a network that mends much and breaks little may be used all the same is then a question for the user, with both lists in front of them; this plan does not answer it. No limit is moved, no further candidate is trained, and no closed set is opened for a network that was not chosen.
- The chosen network runs once over the private recording as an alarm (amendment 9); its result is not written here.

### 10. How often the development sets have been used

- *Bench and hostile sounds*: in round 1 once with the choice of 72 settings for each of three candidates, besides a few runs without the veto and in 8 bits; before that the rounds of the study itself. In round 2 up to now: not at all.
- *Frozen cells*: each candidate of round 1 once, the final network, networks A and B and other people's trackers for reference. In round 2 up to now: truth and sound (partials, rates at changes) and the stored lines of round 1 (strongest fifth, octave steps, half by the first partial). The limit for the strongest fifth was therefore set with candidate 1's 28; 31 % in view, and the choice of its place in the sound with the fault in view.
- *Shadow cells*: heavily, by three looks and this plan: 13 trial networks of the training look, six of this plan, some twenty line rules. (One of the six was first scored by mistake half-way through its training; those numbers were thrown away.) They are used up as a measure; what they say of the trials is too kind.
- H1, S5, S6, T1 and L1 are made from the readers of S1-S4, which candidates 1-3 have been scored on, not trained. H2 and R4 are recordings that no pitch network of this study has heard.
- **The closed sets decide in the end**: the closed fifth of the Saarbruecken database, the closed speakers of ds005403 and the plan's other confirmation sets, once, for the one network that is chosen, with the plan's outcome rules. Nothing before that is more than a development result.

### 11. What this would not show

R1 is mostly patients. Real strongly doubled voice under 130 closures a second is thin in public recordings (452 frames of 23 men, 114 of 13 women), so a cure there rests on made voice. Real held doubled voice of healthy speakers is still missing. Second pulses more than 12 dB under the first stay unheard. The leaps of L1 are made from one cycle at two rates; a real change of register changes the shape of the cycle too, which should make it easier, not harder, but that is not measured.

### 12. Order of work

1. Builder A (decoder rule in `decode.py` and `decode.mjs`, families, shards, checks) and builder B (cells, `even_test.py`, freeze, reference values) work at the same time and do not read each other's makers.
2. B's cells are frozen and committed with one hash and the reference values, and A's checks have passed: only then is candidate 4 scored.
3. Then the table of section 5, one candidate after the other. Results go into a note of their own; an amendment is written only if something here turns out to be impossible, before the next candidate is scored.

**Added 10:04 PM: the new cells are made and frozen, before any line, of a network or of the worker, was read on them.** 1,912 streams, 245 minutes, one hash over sound, truth, marks and true changes: `6050ed6d5dc0e77177ba8d3b51589996c26182b71ac37b75639f023051e6bdb3`. The list of R1s: `0b9392ddc9a1e0baca2524e30508d6969e5116e0fb03760003329687d9c5cdc7`.
The maker is a file of its own, `even_sets2.py`, so that `even_sets.py` and its cells stay as they were; the checks below are `check_sets2.py`. It gives the same bytes when run again (one reader, 168 files). `even_test.py` reads both lists; with the first list alone its whole report on round 1 (527 lines) is the same as before, letter for letter.

| cell | frames, women; men | persons |
|---|---|---|
| R1s; of it under 130 a second | 2,800; 1,711 and 114; 452 | 88; 47 and 13; 23 |
| S5; its strong frames | 47,834; 47,808 and 9,952; 7,608 | 20; 20 and 17; 16 |
| S6 | 39,937; 36,213 | 20; 20 |
| H1, a third of it each kind | 53,849; 53,851 | 20; 20 |
| H2 | 44,139; 30,022 | 9; 8 |
| T1 ordinary / doubled / slow | 63,471 / 54,392 / 41,702; 65,522 / 55,568 / 43,172 | 20; 20 |
| T1, changes into ordinary / doubled / slow | 320 / 400 / 320 each | 20; 20 |
| L1; changes up and down | 66,464; 67,183 and 280 + 280 each | 20; 20 |
| R4 regular doubling; strong (reported) | 1,209; 450 and 686; 240 | 6; 4, regular doubling in 6; 2 |
| C5, each of the two sounds (reported) | 19,671; 17,748 | 20; 20 |

*The truth, checked on sound alone.*
- **S5's check of the first partial failed at first**: median -11 to -13 dB under the second partial, under -14 dB in 26; 45 % (seven readers each, exact double cycles). Two reasons. The filter was laid over the running source and the cycles cut out afterwards, which left a piece of the lowest partial in one pulse of two; now the pulse is cut out first and filtered as a whole, and below the corner it is the first pulse's own low part.
  And differences in time as the laryngograph has them make a stronger first partial than real strong frames have; they are now .4 of that. All 40 readers, strong frames: median **-18.3; -18.5 dB, under -14 dB in 87; 86 %** (limits -23 to -14, 60 %; real vowels -20; -20 and 94; 89 %). S6 for information: -17.1; -16.0 dB, 74; 65 %.
- *Voice with one pulse a cycle*: Praat's autocorrelation says the same within 5 % in 97.1; 100 % (H1), 99.9; 100 (L1 low), 97.8; 98.9 (L1 high), 100; 99.9 % (T1 ordinary), never twice (60 streams of each kind, women and men). Where it reads less than the truth in H1 (6 of 360 notes) the drawn sound has a closure at every place the truth says; the reader's own cycles differ enough to repeat better over 2-6 of them.
- *The pulses in the finished sound*, found again by linear prediction: first pulses in the median within .1 ms of their place. Second pulses in S5 and T1 too; in S6 the loudest moment comes .55; .35 ms early, because a dull pulse has no sharp moment (with nothing weakened it is within .1 ms).
- *H2*: Praat's two methods agree with each other also where both are an octave low. A stretch that lies 8 semitones and more under its neighbour, which nobody sings in a scale, and that has the weak first partial of doubled voice when it is read as such, is left out: five stretches, 88 frames in the range. One file was there twice.
- *Ten streams of every kind drawn* with truth and closures: nothing wrong seen. The truth itself read as a line gives 99-100 % right in the cells with limits, no late change and 0-2.6 octave steps a minute, and meets every new limit.

*Where the cells differ from the table of section 6, or it left something open.* Rates are written men; women there. H1: a note whose twelve cycles alternate by themselves (odd partials at -12 dB and more) is doubled voice and is drawn again, 4 of 364. T1 and L1 have S5's unevenness in time (.2-1.2 %), T1's slow voice three times that.
R4: 1,659 frames need every sentence with regular doubling, so these are added to R3's choice of 24 a person; 926 of them are strong, not 1,020 (that was counted on every third frame). Two of its four men have no regular doubling. H2 has 135 frames of men fewer than counted in the plan (the octave rule, values taken at whole 10 ms), and more of the women, whose count ended at 340 Hz.
R1s: "within a tenth of the slow rate" was meant and measured as a tenth of the true rate; with it the plan's 2,800; 1,711 frames come out exactly.

**Added 10:07 PM: the line rule and the training sound are built; one check of section 4 is missed.** No candidate has been trained.

*Line rule* (`decode.py`, `decode.mjs`). With `up` = 0 none of 3,736,348 posts differs from the decoder before it (final network, the bench's quick set, 159 streams, 14 settings). With `up` = 2 the two languages give the same posts on 42 made-up streams (80,136 posts, half of them with the rule; doubled voice and leaps among them).
On networks' answers (287 streams, 696,068 posts) 127 posts differ, all by at most four states of one top (under 8 %), none by an octave: two states have the same score to the last digits and the languages round `exp` differently. That was so before the rule as well.

*Training sound.* The first two shards of every family have the labels of the trial generator, value for value; without the new options the makers give the same labels and sound as before, bit for bit (on the processor; on the graphics card up to .02 % of the samples of a shard differ from run to run, with the old code too).
Differences: the audibility kept for triple cycles is 0 instead of 9 where there is no voice, and the clips' notes name the leaps and the three strengths.

| check, 24 shards a family of readers left out | held | leaps | wide | turns | triple |
|---|---|---|---|---|---|
| 1 closures within .3 ms of the pulses, % (at least 95; five shards; duller second pulses not counted, as in amendment 10: 50-63 % of them) | 98.6 | 98.6 | 97.5 | 98.5 | 98.0 |
| 2 doubled frames whose double cycle changes by under 1.5 %, % (at least 50), women; men | 53; 54 | 57; 53 | | | |
| 3 a judge without the second pulses, AUC (at most .55) | .544 | .513 | **.553** | .489 | |
| 4 after a drop by an octave: loss weight that says doubled, first .5 s / until the next change, % (35-65) | | **23 / 27** | | | |

- *Check 3, wide*: missed by .003 with 384 pairs. With 72 more shards of the same seed it is .509 (1,536 pairs; the halves changed at random: .483-.516). So the pairs do not give themselves away.
- *Check 4 is missed, and the recipe of section 4 is why*, not the maker. The table's 16 single notes, eight of which leap every .5-3 s, bring more drops than the eight pairs (373 against 353). In the pairs alone it is 42 / 43 % (women 42 / 42, men 43 / 45), with the single notes 23 / 27 (women 22 / 26, men 24 / 29).
  Counted: strong pulses that fall by an octave inside a voiced run; weight as in the loss, slow and doubled voice by 1.5. With doubled voice at 1.4 and 2 times its weight the training shards have 33 / 37 and 41 / 46 %, so the last trial of section 4, the same recipe at twice the weight, was inside the limit; candidate 4, with the usual weight, is not (24 / 28). Over all families of the mix with known pulses: 24 / 27, 33 / 37, 41 / 45 %.
  The shards are made as the table says. About two leaping single notes a shard instead of eight would meet the check at the usual weight, but they are there for the real leaps (section 1d), and no trial had so few beside the pairs of *leaps*. **Whether candidate 4 goes with this sound has to be decided before it is scored.**
- *Check 5*: 39 clips drawn over the sound with their closures (held 10, leaps 13, wide 6, turns 6, triple 4): the label follows the closures and changes where they change. In a few of them noise, another talker or a damaged microphone hides the pulses in the picture; the maker's old rules decide there whether the label counts.
- *Check 5 of amendment 9 for the whole mix, without a limit*: of the simulated frames whose strong pulses come evenly 38 % are doubled at 38-65 a second and 28 % at 65-130 (by loss weight 34 and 28).

The mix has 2,292 shards, 73,344 clips, 163.0 hours; every shard is complete and finite. `train.py --doubled=<f>` is the factor of section 5 (1: training as before; 2: the same first steps as the trial's trainer).

**Added 10:22 PM: the reference values on the cells, before any candidate of round 2 is scored.** Today's worker, the final network, network B and candidate 1, each with its own decoder; the final network and candidate 1 also with the line rule (`-u2`). In % of the frames (late: of the changes), women; men. Old cells come from the stored lines of round 1, those with the rule are decoded again.

*What has to be cured:*

| | today's worker | final | network B | candidate 1 | final, line rule | candidate 1, line rule | limit |
|---|---|---|---|---|---|---|---|
| R1s, half | 98.5; 86.2 | 67.4; 70.3 | 64.1; 64.7 | 28; 31.1 | 68.1; 70.3 | 28.4; 31.1 | 20 |
| R1s, right | .4; 3.9 | 32.5; 29.7 | 35.8; 34.8 | 72; 68.6 | 31.8; 29.7 | 71.5; 68.6 | 75 |
| R1s under 130 a second, half | 86.8; 61.1 | 24.6; 54.9 | 14; 38.3 | 7; 18.1 | 24.6; 54.9 | 7; 18.1 | reported |
| S5, half | 80; 45.8 | 68; 44.9 | 65.7; 45.1 | 8.8; .1 | 69.7; 44.9 | 12.1; .1 | 15; 12 |
| S5, right | 19.8; 50.4 | 31.3; 54.9 | 33.5; 54.2 | 91; 99.8 | 29.5; 54.8 | 87.7; 99.8 | 72; 80 |
| S5, strong frames, half | 99.7; 91.7 | 99.8; 97.8 | 98.8; 90 | 16.8; .3 | 99.8; 98.2 | 20.4; .3 | 20 |
| S6, half | 19.4; 7.1 | 1.9; 1.5 | 1.4; 1.2 | 0; .4 | 2.3; 1.7 | .1; .4 | 15; 12 |
| S6, right | 77; 82.9 | 97.2; 97.5 | 97.5; 97.6 | 98.8; 98.5 | 96.7; 97.3 | 98.7; 98.4 | 72; 80 |
| S6, strong frames, half | 52.4; 18.2 | 5.1; 3.5 | 3.4; 2.7 | 0; .6 | 6.2; 3.5 | 0; .7 | reported |
| T1, into doubled voice, late | 74.2; 33.2 | 27.8; 19.2 | 34.8; 22 | 3.2; 4.8 | 29; 19.2 | 6; 3.5 | 25 |
| T1, doubled voice, half | 81.3; 30.6 | 44.9; 30.6 | 50.7; 38.5 | 2.9; 2.4 | 46; 30.6 | 6; 2.4 | reported |
| R4, regular doubling, half | 61.3; 21.3 | 21.2; 3 | 19.9; 1.8 | 17.6; 2 | 22.4; 3 | 20.1; 2 | reported |
| R4, strong frames, half | 87.9; 34.6 | 34.7; 3.5 | 33.8; .8 | 30.1; 1.2 | 36.3; 3.5 | 33.5; 1.2 | reported |

*What must not break:*

| | today's worker | final | network B | candidate 1 | final, line rule | candidate 1, line rule | limit |
|---|---|---|---|---|---|---|---|
| H1, twice | 0; 0 | 0; .3 | 0; .4 | 0; 9 | 0; 0 | 0; 5.2 | final + 1, at most 2 |
| H1 as it is, twice | 0; 0 | 0; 0 | 0; 0 | 0; 9.6 | 0; 0 | 0; 4.7 | reported |
| H1 dark, twice | 0; 0 | 0; .9 | 0; 1.1 | 0; 14.1 | 0; .1 | 0; 9.2 | reported |
| H1 thin, twice | 0; 0 | 0; 0 | 0; 0 | 0; 3.2 | 0; 0 | 0; 1.7 | final + 2 |
| H1, readers of 20 over 10 % at twice | 0; 0 | 0; 0 | 0; 0 | 0; 8 | 0; 0 | 0; 4 | 2 |
| H1, right | 99.6; 99.7 | 98.8; 99.6 | 99.5; 99.5 | 98.4; 91 | 98.8; 99.9 | 98.4; 94.8 | reported |
| H2, twice | 0; 0 | 0; 0 | 0; 0 | 0; 0 | 0; 0 | 0; 0 | final + 1 |
| H2, right | 99.5; 100 | 99.6; 100 | 99.6; 100 | 99.6; 99.9 | 99.6; 100 | 99.6; 99.9 | final - 1 |
| T1, ordinary voice, right | 99.6; 99.2 | 98.5; 99.9 | 96.7; 99.3 | 98.6; 96.1 | 98.1; 99.9 | 98.5; 98.4 | reported |
| T1, slow after doubled, first .5 s, natural, twice | 0; 0 | .1; .4 | 0; .1 | 3.8; 1.8 | .1; .4 | 3.8; 1.8 | final + 5 |
| the same at exactly half | 0; 0 | .8; 2 | 0; .1 | 11.2; 7.1 | .8; 2 | 11.2; 7.1 | reported |
| T1, slow, later, natural, twice | 0; 0 | 0; .5 | 0; 1.8 | 1.3; 4 | 0; .5 | 1.3; 3.4 | final + 2 |
| T1, slow voice, right | 85.9; 49 | 99; 97.8 | 99.3; 97.1 | 97; 95 | 99; 97.8 | 97.5; 95.3 | reported |
| T1, into ordinary voice, late | .3; .6 | .9; 0 | .3; .6 | .9; 1.2 | 1.6; 0 | .9; .6 | 5, or final + 3 |
| T1, into slow voice, late | 12.5; 49.1 | .3; .9 | .6; .9 | 1.9; 3.1 | .3; .9 | 1.9; 3.1 | 5, or final + 3 |
| L1, up, late | 0; .4 | .7; .4 | .7; .4 | .7; .4 | 1.4; 1.1 | 2.1; 2.1 | final + 5, at most 10 |
| L1, down, late | 0; .4 | .7; 1.8 | 1.1; 0 | 17.5; 20.7 | .7; 1.8 | 17.1; 20.4 | final + 5, at most 10 |
| L1, low part, right | 99.9; 99.5 | 97.8; 96.2 | 97.9; 98.1 | 78.6; 76.6 | 97.8; 96.6 | 82.4; 80 | reported |
| L1, low part, twice | 0; 0 | 1.9; 3 | .4; .6 | 20.4; 22.4 | 1.9; 2.6 | 16.7; 19 | reported |
| C5, an echo, twice | .3; 3.5 | .1; .8 | 0; 1.4 | .2; 7.1 | .1; .8 | .2; 7.1 | reported |
| C5, soft opening, twice | .2; .5 | .4; .3 | .3; .6 | .4; .9 | .3; .3 | .3; .9 | reported |

| octave steps a minute | today's worker | final | network B | candidate 1 | final, line rule | candidate 1, line rule | limit |
|---|---|---|---|---|---|---|---|
| R1 | 160.3; 156.4 | 63.9; 58.2 | 87.5; 59.6 | 21.4; 19.6 | 55.3; 55.4 | 19.3; 16.8 | 10 |
| S1 clear | 209; 194.2 | 71.1; 71.5 | 98.1; 87.2 | 15.9; 21.4 | 58.5; 69.1 | 13.9; 21.4 | 10 |
| S3 clear | 124.9; 144.2 | 60.9; 70.9 | 77.3; 93.1 | 32.5; 19.3 | 45.3; 69.9 | 25.2; 18.8 | 10 |
| S4 clear | 11.4; 26.8 | 5; 15 | 10.9; 27.9 | 4.7; 1.4 | 5; 15 | 3.6; 1.1 | 10 |
| S5 | 29.1; 36 | 10.7; 14.4 | 13.5; 21.7 | 3.3; .4 | 7.9; 14.2 | 1.9; .4 | 10 |
| S6 | 128.6; 68.8 | 9.9; 11.3 | 11.6; 9.9 | .9; 1.2 | 7.2; 10.3 | .8; .7 | 10 |
| S0 | 5.6; .7 | 0; .3 | 0; 0 | 0; 0 | .3; .3 | .3; 0 | final + 2 |
| R2 | 1.8; 1.4 | 0; 1.4 | 0; 1.4 | 0; 1.4 | 0; 1.4 | 0; .5 | final + 2 |
| R3 ordinary | 47; 6.6 | 2; .9 | 2.9; 3.3 | 1.7; 3.6 | 2.9; .9 | 2.6; 3.6 | final + 2 |
| S3 ordinary | 20.4; 8.2 | 4.5; 6.3 | 5.5; 4.8 | .5; 2.9 | 5.5; 7.3 | .5; 2.9 | final + 2 |
| H1 | 2.3; 3.3 | 0; 3.2 | 0; 2 | 0; 2.8 | 0; .1 | 0; .7 | final + 2 |
| H2 | 0; .2 | 0; 0 | 0; 0 | 0; 0 | 0; 0 | 0; 0 | final + 2 |
| T1 ordinary | 2.8; .2 | 1.8; 1.3 | 1; 1.4 | .2; 2.3 | 3.5; 1.1 | .1; 1 | final + 2 |
| C1 | 5.7; 8.2 | 1.7; 4.3 | 1.3; 3.9 | 2.7; 3.9 | 2; 3.9 | 2.7; 3.9 | final + 3 |
| C2 | 0; 0 | 0; 0 | 0; 0 | .1; .1 | 0; 0 | .1; .1 | final + 3 |
| C3 | 0; 0 | 0; 0 | 0; 0 | 0; 0 | 0; 0 | 0; 0 | final + 3 |
| S3 slow | 7.3; 12.5 | 9.8; 17.3 | 11.1; 23.3 | 11.1; 15.7 | 9; 17.3 | 10.3; 15.7 | final + 3 |
| T1 slow | 2.4; 2.8 | 8.8; 10.6 | 3.2; 7.8 | 10.8; 7.2 | 8.8; 10.6 | 10.4; 7.1 | final + 3 |

Medians of the lateness are .01-.05 s everywhere, but for the worker (into doubled voice, women: never; into slow voice, men: .31 s). Limits of this amendment missed, cure of 30 / must not break of 52: worker 26 / 8, final 21 / 0, network B 22 / 2, candidate 1 10 / 7, final with the rule 20 / 0, candidate 1 with it 11 / 6.

*Is the sound right?* Where the final network should be right it is, in over 90 %: H1 98.8; 99.6, low part of L1 97.8; 96.2, ordinary voice of T1 98.5; 99.9 %. Today's worker, which works in quite another way, says 99-100 % in all three.

*Do the cells show the faults they are made for?*
- **Yes**: R1s (half in all; candidate 1 28; 31 %); the octave steps in R1, S1 and S3; H1 for men (candidate 1 at twice in 9.0 %, 8 of 20 readers over 10 %; women none in any line); L1 downwards (candidate 1 late in 17.5; 20.7 %, the final network in .7; 1.8).
- **Only the final network's and network B's, not what candidate 1 has left**: S5 (68; 45 % half, candidate 1 8.8; .1) and T1 into doubled voice (late in 28; 19 %, candidate 1 3.2; 4.8). In S5's strong frames candidate 1 has 17; .3 % half, in R1s 28; 31: for men S5 is far easier than real strongly doubled vowels, although its first partial is as in those. A candidate that meets S5 has not shown that the strong end is cured; R1s has to say that.
- **No**: S6. All three networks meet its limits for shares already (half 0-1.9 %); only the steps are near the limit (final 9.9; 11.3). Its strong frames are 5; 11 % of it and come in pieces of 20 ms (median), in R4's real speech 40; 65 ms, in S5 94; 96 % of them lie in runs of .3 s and more. In real read speech women's regular doubling is still half in 18-21 % (R4). S6 can show a new fault, not a cure.
- **No**: H2. No network shows twice the rate in any of its 74,161 frames (the worker in 2). Its men sing at 125-168 a second (5-95 %; 52 frames under 115), and candidate 1's fault in H1 is largest low down (at twice in 14.9 / 12.1 / 2.2 % at 95-115 / 115-140 / 140-170; 49 / 60 / 71 notes). It guards against a fault that no network has there; for deep men's notes only H1 speaks.
- Reported beside: an echo between slow pulses (C5) puts candidate 1 at twice in 7.1 % for men, the final network in .8.

The cells and limits stay as frozen.

## Amendment 13 (2026-12-23, 12:11 AM): what a review of amendment 12 found, before any candidate of round 2 is trained or scored

A sceptic ran four trial trainings with the sound of amendment 12 (6,000 steps, seed 41, scored on the 40 shadow readers only; never candidates). **Trial T4 is candidate 4's exact recipe. It would have kept every limit for slow voice and still drawn slow voice an octave too high as soon as a microphone in a room hears it.** No cell of amendment 12 can see that, because all of them are clean. Where this amendment differs from amendments 9-12, it wins. Values are women; men.

| even slow notes (40-65 a second) at *twice* their rate, %, shadow readers (n 49,371; 49,379 frames, 20; 20 readers) | final | candidate 1 | T4 |
|---|---|---|---|
| clean | 0; 0 | .5; .3 | 0; 0 |
| one echo, 2-12 ms late, 8-18 dB weaker | .2; 0 | 17.4; 10.6 | **19.4; 12.6** |
| a room without one strong echo (desk and tail) | 0; 0 | 2.6; 2.3 | **4.4; 4.7** |
| low cut at 110-220 Hz alone | 0; 0 | .4; 1.0 | 0; 0 |
| noise 18-30 dB under the voice alone | 0; 0 | .6; .2 | .3; .1 |
| low cut, room and noise together | 0; 0 | 3.7; 3.3 | **6.6; 5.0** |

An echo in the middle of a slow cycle looks like a second closure (T4 with the echo at 45-60 % of the cycle: 42; 25 %; under 25 % of it: 0). The final network never does this, because it calls everything even and slow "slow".

### 1. New cells: the same voices through a microphone at a desk (`mic_sets.py`)

C1, C2, C3, T1, L1, H1 and S5 of the frozen readers, once each in two ways, and S0 and R1 in the second one. Truth and marks are those of the clean stream (the direct sound comes first).

- **webcam**: low cut of second order at 110-220 Hz, high cut at 5-7 kHz, *one* echo 2-12 ms late and 8-18 dB weaker, room noise 18-30 dB under the voice. This is harsher than a desk: a wall that answers 8 ms later is nearly 3 m of way more, which alone costs 16 dB at half a metre from the mouth.
- **room**: the same low cut and noise, the desk 1-3 ms late and 6-12 dB weaker, and a tail (.2-.5 s, 4-12 dB under the direct sound). This is what a microphone on a desk usually gets.

4,213 streams, 395 minutes, frozen before any line was read on them: `caaf7b44a31930e84dc4af01fa9101d4824e65caade9ee264b643c139f0e59d5`.

Limits, women and men each, against the final network on the same sound, broken as in amendment 12 (past twice the allowed difference, or past it with a paired 90 % interval that leaves out "no change"). They belong to **what must not break**:

| | webcam | room |
|---|---|---|
| C2, C3, even slow and deep notes, twice | at most 8 points over the final network | at most **3** |
| C1, slow running voice, twice | at most 3 | at most 3 |
| H1, ordinary held notes, twice | at most 2 | at most 2 |
| T1, late into slow voice | at most 5 | at most 5 |
| L1, late after a real leap down | at most 3 | at most 3 |
| S5, T1 doubled, S0, R1 | reported | reported |

The review proposed 8 points for the notes in *webcam* and 3 for a room alone; the 3 now stands on the harder cell with low cut and noise, because that is the one closest to a real desk. C1 is added here. All numbers were set with the review's trials in view and before any network trained after it was scored.

### 2. Octave steps in small cells are judged together

R3 ordinary, men, holds four persons and 3.4 minutes; the final network has three steps there, and networks A, B, candidates 1 and 2 (3.3-3.6 a minute against .9 + 2) all break the limit of amendment 12 with two or three steps more. Taken together the ordinary cells show no difference: final / A / B / candidates 1 / 2 / 3 women 1.5 / 2.4 / 1.9 / .6 / .8 / 1.2, men 1.9 / 2.4 / 2.3 / 2.0 / 2.0 / 1.5 a minute (10.8; 10.5 minutes, 143; 141 persons).
So the step limits of S0, R2, R3 ordinary and S3 ordinary become one: **at most 2 a minute over the final network in all four together**; those of C1 and S3 slow become one: **at most 3 over it in both together**. A person is drawn with everything of theirs. The single cells are printed without a limit. The step limits of H1, H2, T1 ordinary, C2, C3 and T1 slow stay (5-11 minutes each, or no steps at all).

### 3. Check 4 of the training sound (missed: 23 / 27 % instead of 35-65) is accepted

It stands for one fear: that doubled voice after ordinary voice is learned late. T4, trained on exactly this sound, shows half in the first .5 s after ordinary voice in 4.8; 1.0 % (n 11,280 each; final 20.9; 18.8) and is late into ordinary voice in 0; .6 % of 320 changes. The weak place is another one, doubled voice after *slow* voice (21.5; 4.2 % half in T1, 41.5; 8.0 % in S3). The recipe is not changed for check 4.

### 4. How strong the line rule is

It works from 90 Hz up, and a woman's line that has wrongly fallen stands just there, so the rule also keeps it down. T4 without the rule / with `up` 1 / with 2: men's held notes at twice 3.5 / 1.1 / .6 %, women's doubled voice of T1 at half 7.7 / 10.3 / 12.5 %, S5's strong frames of women 20.1 / 21.5 / 26.2 %. So `up` may be **0, 1 or 2, the smallest one with which the candidate keeps the limits of H1 at twice (clean, webcam and room) on the shadow readers**; if none does, 2. It is fixed there, before the bench chooses the 72 settings with it and before a frozen cell is read. The frozen cells are read with that one strength; the numbers without the rule are printed beside it and choose nothing.

### 5. How some cells are read

- **R1s**: three in ten of its frames lie within .1 s of a place where the truth itself leaves its rate or ends. The limit stays; beside it stands the part where the truth keeps its rate for .1 s either way (1,937 of 2,800; 1,244 of 1,711 frames), without a limit.
- **S5 is no proof of a cure**: its rate wobbles by .5 % (real strong frames 1.9 %) and its second pulse is less late than in real voice. The strong end is read from R1s.
- **S6 and H2**: every network has kept their shares so far. Their limits stay, a candidate that misses one is stopped by it, but they are counted apart and never named as evidence for a cure.

### 6. What the end is called

A candidate that keeps everything under "what must not break" (amendments 9, 10, 12 and this one), the bench's guards and the selection score is chosen as amendment 12 says. If it then misses any limit of the cure it is called **"better, not cured"**, and the octave steps a minute of R1, S1, S3, S4 and T1 go to the user with it, because sudden jumps are what bothers them. No limit of the cure is loosened. If no candidate keeps everything, the final network stays, and which candidate comes closest is written down with both lists.

### 7. Part 2 (2026-12-23, 1:16 AM): the training sound and the candidates, before any candidate of round 2 is scored

Order of events: the training of candidate 4 was started at 1:12 AM, a few minutes before this part was committed. Its recipe has not been changed since, and nothing of it has been read but its training loss. No frozen cell, no bench and no hostile sound has been read with a trial network.

**What the training now does differently from amendment 12**, for all candidates:

- *First partial* (`mix_shards.py --first`): the partial at the slow rate is what tells really doubled voice from a single voice with an echo. In made doubled voice every frame's pitch weight now falls from 1 to 0 as that partial rises from 12 dB to 4 dB under the strongest one (1,182 shards, 54.8 % of the weight of made doubled voice is left). Recorded voice, tripled voice and the shards of the final network's own training stay as they were. My measure of the partial agrees with the test's own (median difference -.03 dB, 90 % within 3.7 dB, r .982, 119 frames).
- *Places* (`train.py --places=.6`): six in ten clips of every batch are heard through one echo (1-14 ms, 6-18 dB weaker), a room or neither, most of them through a low cut at 80-250 Hz, drawn anew each time and without knowing the label. Off, the trainer gives bit for bit what it gave before.
- *Two factors* (`--doubled`, `--placed`): how much more doubled voice counts, for clips as they are and for clips in a place.

**The trials** (seed 41, from the final network, 60 % of the clips in a place, 40 shadow readers, made only to find the recipe, never candidates). 78 limits of "what must not break" and 36 of the cure can be read there; no real vowels, no sung notes, no bench. Without the line rule. Women; men.

| | final | candidate 1 | T4 (amendment 12) | T8: x 2 everywhere | T9: x 1 | T10: x 2, in a place x 1 | T11: as T10, 12,000 steps |
|---|---|---|---|---|---|---|---|
| steps | | | 6,000 | 6,000 | 6,000 | 6,000 | 12,000 |
| must not break, missed of 78 | 0 | 16 | 13 | 11 | **0** | 2 | **1** |
| cure, missed of 36 | 24 | 5 | 5 | 7 | 10 | 9 | 7 |
| S1 half, % | 22.8; 15.6 | 6.3; 6.2 | 8.5; 7.4 | 8.5; 5.7 | 11.1; 8.1 | 8.9; 6.2 | 8.8; 6.6 |
| S3 clear half, % | 46.7; 26.3 | 16.6; 3.4 | 18.3; 3.1 | 21.1; 2.7 | 23.2; 5.7 | 21.3; 3.2 | 21.3; 3.5 |
| S4 half, % | 76.6; 72.4 | 14.3; 6.8 | 14.2; 6.5 | 21.2; 9.0 | 35.4; 15.1 | 27.1; 12.1 | 25.7; 10.5 |
| S5 strong half, % | 98.6; 92.3 | 17.9; 11.1 | 20.1; 13.3 | 26.4; 11.7 | 41.2; 27.4 | 30.5; 20.3 | 25.8; 15.1 |
| S1 octave steps a minute | 72.9; 62.9 | 24.4; 21.9 | 30.2; 30.0 | 30.8; 17.4 | 35.4; 26.8 | 28.4; 19.7 | 30.5; 22.6 |

T10 misses the pooled steps of slow voice (men 15.6, limit 15.0) and T1 late into slow voice in *webcam* (men 11.9 %, limit 9.1), T11 only the second (9.7 %). T6 and T7, earlier shares of the places with x 2, missed 8 and 11. Two things follow. The strong end is a trade: what cures it makes slow voice with an echo look doubled. And **no trial meets the limit of 10 octave steps a minute in S1 or S3**; nothing here promises a cure, "better, not cured" is the likely end. The step limits are not loosened for that.

**Candidates**: all from the final network, 12,000 steps, learning rate 4e-4, 48 clips, this sound. At most three. Plain x 2 for all clips (candidate 5 of amendment 12) is dropped: T8 breaks 11 limits.

| | seed | clip as it is / in a place |
|---|---|---|
| 4 | 14 | x 2 / x 1 |
| 5, if 4 keeps "what must not break" and misses a limit of the cure | 15 | bolder: x 3 / x 1 |
| 5, if 4 breaks something | 15 | more careful: x 1.4 / x .7 if a trial with these factors (T12, seed 41, running) keeps all 78 limits on the shadow readers, otherwise x 1 / x 1 |
| 6, if one of 4 and 5 keeps everything and the other does not | 16 | the geometric middle of the two, factor by factor |
| 6, if both keep everything and miss the cure | 16 | x 4 / x 1.4 |
| 6, if both break something | 16 | x 1 / x .5 |

It stops at the first candidate that meets every limit. For each: the strength of the line rule from the shadow readers (section 4), then the bench chooses the decoder with it, then the frozen cells are read once. Among those that keep "what must not break", the guards and the score, the choice is amendment 12's: the larger D over the final network, with its paired 90 % interval above 0.

**Reference on the frozen webcam and room cells**, read before any candidate (women; men). The final network and network B keep all 60 limits of "what must not break" of amendments 12 and 13 (24 of them on these cells), and all 8 of the cells every network has kept so far; candidate 1 breaks 18 of the 60.

| % | final | network B | candidate 1 |
|---|---|---|---|
| webcam: C2 even slow notes, twice | 0.1; 0.0 | 0.2; 0.2 | 11.7; 9.6 |
| webcam: C3 even deep notes, twice | 0.0; 0.0 | 0.0; 0.0 | 5.0; 4.2 |
| webcam: C1 every second cycle out, twice | 0.5; 3.2 | 0.4; 4.6 | 1.2; 11.0 |
| webcam: H1 ordinary held notes, twice | 0.0; 0.5 | 0.0; 0.1 | 0.0; 10.0 |
| webcam: T1 into slow voice, late | 0.9; 3.8 | 1.9; 3.8 | 10.9; 12.8 |
| webcam: L1 down, late | 3.6; 4.6 | 1.1; 0.4 | 23.2; 30.7 |
| webcam: T1 doubled, half | 40.6; 32.3 | 47.4; 39.8 | 2.7; 2.4 |
| webcam: S5 strong frames, half | 98.3; 96.1 | 97.4; 86.8 | 18.5; 1.0 |
| room: C2 even slow notes, twice | 0.2; 0.0 | 0.0; 0.0 | 2.9; 1.5 |
| room: C3 even deep notes, twice | 0.0; 0.0 | 0.0; 0.0 | 0.7; 3.3 |
| room: C1 every second cycle out, twice | 0.2; 0.6 | 0.3; 1.4 | 0.1; 0.6 |
| room: H1 ordinary held notes, twice | 0.0; 0.9 | 0.0; 0.6 | 0.0; 6.4 |
| room: T1 into slow voice, late | 0.0; 1.9 | 0.3; 2.8 | 4.7; 5.9 |
| room: L1 down, late | 4.3; 2.5 | 1.4; 0.7 | 25.4; 29.3 |
| room: T1 doubled, half | 39.5; 33.7 | 47.3; 43.2 | 4.5; 4.0 |
| room: S5 strong frames, half | 99.9; 98.5 | 99.0; 94.0 | 21.5; 5.9 |
| room: R1 even doubled vowels, half | 28.8; 26.5 | 29.6; 25.1 | 12.2; 11.2 |
| room: R1 even doubled vowels, octave steps a minute | 64.7; 54.0 | 82.7; 58.2 | 21.9; 20.3 |
| room: S0 untouched voice, right | 97.9; 98.6 | 97.8; 98.7 | 97.9; 98.6 |

## Amendment 14 (2026-12-23, 5:49 AM): a wait at a fall to half, before it is run on a frozen cell or on the bench

Round 2 ended without a choosable network ([pitch-net-doubling2-2026-12-22.md](pitch-net-doubling2-2026-12-22.md)). Candidate 5 leaves many short pieces at half the rate (real doubled vowels: median .13-.15 s, nine in ten under .46; .39) and is late in 0 of 560 clean real leaps down. This stage puts a rule behind the finished line, outside the network and its decoder:
when the line falls by almost exactly an octave and the network is not sure, the fall is held back for a moment. If the line comes back, the piece belonged to the octave above. Nothing is trained. Values are women; men. Where this amendment says nothing, amendments 9-13 hold.

### 1. The network: candidate 5, as an exception

No network of round 2 may be chosen by the plan. Candidate 5 (packed file `7f58a49a...`, decoder j24-l6-v2.5-o0.5-p0.5, no hum veto) becomes the network of the *test page* all the same, by decision, with these two misses written beside it: ordinary speech of men wrong in 1.00 % (allowed .86, final network .84) and the women's recordings "as recorded" right in 97.32 % (asked 97.41, final 97.56).
It is not "chosen" in the sense of amendments 9-13. **No blend of the two networks is a candidate**: on practice sound the loss in ordinary speech comes back as fast as the skill in doubled voice goes; the men's guard would need a share of candidate 5 of .1-.2, where at most about a third of the gain is left.

### 2. The rule, exactly

One pure module, `src/pitch-net/octaveWait.js`; the page and the scorer import the same file. In: the line's values in time order, 12.5 ms apart, each with its moment t, its pitch or none, and a **margin**. Out: every value once, in order, at its own moment, at most later. What has been said is never changed.

*Margin*, one per message, for both its values, from the scores the decoder has just read. E[h, i] = the decoder's own score of pitch state i at head h (`decode.py`: ln(voice x the five states around i + 1e-4), 36 states an octave from 30 Hz). f = the newer pitch of the message, else the older one, else the last one before (none yet: margin 0).
c = round(36 log2(f / 30)); low(h) = the largest E[h, i] for i = c-3..c+3, high(h) the same for i = c+33..c+39, -9.21 where there is no such state; margin = the mean of low(h) - high(h) over the five heads, in nats. Large = clearly the lower octave.

*Memory*: the last five pitches (emptied after more than .0426 s without a pitch, i.e. from three missing values on). U = their median, the upper one of the middle two when their number is even. Distances are in semitones, d = 12 log2(value / U).

*No wait is on.* A value without a pitch is said. A pitch that follows the last one within .0426 s and has |d + 12| <= **1.5** is a fall: with margin >= **M** it is believed (memory emptied, value said and remembered), otherwise a **wait** begins with it. A pitch with |d - 12| <= 1.5 empties the memory first. Every other pitch is said and remembered. So a deep voice after a pause is never held back.

*A wait is on* (U stays; m = mean margin of its values within 3 semitones of U / 2). For each new value, the first that fits:
1. no pitch, and the last pitch is .06 s old or older: the voice has stopped. m < M: **lifted**, else **low**. (No pitch, but younger: held back too.)
2. |d| <= 3: the line is back: **lifted**.
3. |d + 12| <= 3: **low** if m, with this value, is >= M, or if W is over; else held back.
4. anywhere else: **low** if it is the third such value in a row (one of 3. ends the row) or W is over; else held back.

"W is over": the value lies W or more after the fall. *Lifted*: the held values within 3 semitones of U / 2 are said at twice their pitch, the others as heard, memory kept. *Low*: all are said as heard, memory emptied. Then the new value is treated as if no wait were on. The sound ends, the clock goes back or a hole of more than 1 s: said as heard, memory emptied. Comparisons of times have 1e-9 s of room.

| setting | M, nats | W, s, by the pitch at the fall: under 80 Hz / from 80 Hz | what for |
|---|---|---|---|
| **A** | 3 | .15 / .15 | first |
| **B** | 3 | .15 / .25 | real vowels have longer pieces than practice sound; slow creak lands under 80 Hz and must not wait longer |
| **C** | 2 | .15 / .15 | careful |

**Order.** A is scored first. *A keeps every limit of section 5*: B is scored; it is taken only if it also keeps them all and has at least 10 % fewer octave steps in R1, clean and room together (geometric mean of the women's and the men's ratio B / A). *A breaks a limit of "harm"*: C is scored and must keep all.
*A keeps "harm" and misses "help"*: B is scored and must keep all. So at most two are ever scored. Nothing else is tried, no constant moves after a frozen cell has been read, and if none passes **no rule goes into the page**.

### 3. Two lines, both always reported

Three runs over the same posts of the page's own module with the packed file (48 kHz, chunks of 25 ms): **raw** (no rule), and from the rule two lines with a value for every moment of raw:

- **decided**: what stands on the graph in the end: every value as it was said.
- **live**: what stood at the line's tip when that moment's own message came. A value said in its own message: as said. A value held back: the last pitch said before it. *The live line is never put right afterwards.*

*Held back* = said in a later message than its own; *voiced time* = the moments where raw shows a pitch. In both lines a value keeps the time of its own message for the voice detector's decision. The two lines differ in those values only; their share of the voiced time is printed for every cell. *Delay* of a true change = time of the message, plus .03 s for the page, minus the first sound of the new part, for the first moment from which 9 of the next 10 frames (10 ms) of the **live** line are right within 10 %. (Amendment 12's "late" counts moments of sound: on the decided line it cannot see a wait at all. It stays for comparison and proves nothing here.)
So while the rule waits the tip of the line stands still, and the piece appears when it is decided. That is what is scored; how it looks is the user's decision. The page's *number* is a median of 1.5 s and turns later than the line after a switch, with the rule and without it; this plan does not mend that.

### 4. New cells: true falls by an octave (`fall_sets.py`)

Made from 40 (20; 20) of the 47 LibriSpeech readers that no training list, no practice cell and no frozen cell has (the look at blends has used them once, for ordinary speech); clean, webcam and room (`mic_sets.py`). *Near an octave* is decided by the truth alone: it falls by 10.5-13.5 semitones from the last 60 ms to frames 2-6 of the new part, with no pause (.04 s at most).

| cell | what | at least, a sex and place |
|---|---|---|
| **F1** | *real* falls in read speech with a laryngograph (ds005403, the 25 development and training people; the network was trained on the latter): by half within 1.5 semitones, the microphone's sound carrying both rates. 110; 60 falls of 12; 10 people, 91; 51 of them shorter than .2 s. Many must be lost by design: a real fall that is shorter than the wait and weak in evidence looks like a false one | clean only |
| **F2** | running voice that switches between light (180-250 Hz) and deep (80-130), parts of .8-2 s. Half of the changes an exact octave (a semitone more or less) from the last cycle to the next, the others free. Half at once or gliding for 30-80 ms, half after a pause of .05 .1 .15 .2 .3 .5 s | 150 falls near an octave; 100 with a pause |
| **F3** | slow creak of .15-1 s inside running and held voice, and ends that sink into it; ratios of T1, half of them exact halves | 150 near an octave; 100 parts of .15-.4 s |
| **F4** | sung notes with octave steps down, legato, .15-1 s | 100 near an octave |
| **F5** | fast yodels, an octave down and up every .12-.6 s | reported |

Frozen with one hash before any line is read on them. Then the raw line is read, as reference and as a check of the cells: in at least 60 % of the falls near an octave (F2, F3, F4 clean, each) raw must meet the rule's condition for a fall (whatever the margin) between .06 s before and .3 s after the change; otherwise the cell cannot show the fault and its maker is mended, before the rule runs on anything. (Practice: 41-42 % for switches, whose melody moves, 74-80 % for the others.) A row with fewer falls than asked is "not tested", which is not "kept".

### 5. Limits, women and men each, against raw unless said otherwise

**Help**, on the decided *and* on the live line

1. Octave steps a minute: at least **20 % fewer** in R1, in R1 *room*, and in S1 and the clear part of S3 together; the 95 % interval of the ratio (persons drawn anew, 2,000 times) lies under 1.
2. Half turns into right, not into something else: where half loses over .3 points in those cells, right rises by at least 80 % of it. In no doubled cell (R1, R1s, R3 regular, S1, S3, S4, S5, T1 doubled; every place) is half up or right down by more than .1 points.

**Harm**

3. The **92 limits** of "what must not break" (amendments 9, 10, 12, 13; against the final network) hold on the decided line. On the live line they are counted too, and every one that raw keeps and live misses is named to the user; the live line's own limits are 4 and 6-8.
4. **Real falls stay quick, live line.** Three rows: *switch* (F2), *leap* (L1 down, F4), *into creak* (T1 into slow, F3), each clean, webcam and room, falls near an octave: delay at most **.5 s** in at most **2 points** fewer falls than raw; the same over all changes of the row, with or without a pause. For *switch* and *leap* also: delay at most .3 s in at most 20 points fewer. Beside it, without a limit: .3 s for creak, median, 90 %.
5. **Real short falls that end up an octave high, decided line** (over half of the part's shown values more than half an octave above the truth). F1: of the falls that raw shows low, at most **35 %** for women and men together (45 % in either). Fewer than 40 such falls: "not known", said to the user. Parts of .15-.4 s in F2-F4 together, each place: at most 4 points more than raw. F5 is reported and told to the user.
6. **Slow voice at twice.** Running and changing (C1, S3 slow, T1 slow together; not mixed with the held notes, where nothing happens and which would hide it): decided at most .3 points more clean, .5 in webcam and room; live at most 1.5 and 4. Its first .5 s after doubled voice (T1, natural ratios), live: at most 7 points more clean, 12 in webcam and room. C2 and C3 together: at most .2 more, both lines.
7. **Ordinary voice**, both lines: right at most .2 points less, half and twice at most .1 more, in the running cells together (S0, R2, R3, S3 and T1 ordinary), in H1 (each place) and in H2; right in no single cell over .5 less.
8. **How often it waits** (waits that last past their own message). Ordinary speech (S0, R2, R3 and S3 ordinary together; the bench's ordinary speech) and singing and held notes (H1 and H2 together; H1 webcam; H1 room): at most **2 a minute** of voice and .5 % of the voiced time. Slow voice: at most 8 a minute and 2 %. Doubled voice: reported.
9. No value is said later than W + .075 s after its own message; each once and in order; none changed. Exact, on every stream.
10. **The bench**, both lines: the 39 blocking guards that candidate 5 keeps stay kept; the two of section 1 get at most .05 points worse; no creak cell, no single voice clearly lower than raw (over 2 points of Q and a paired 90 % interval under 0; amendment 1's limit for voices); selection score at most .3 lower.

"At most n points" here means n, without the double allowance of amendment 10: these are differences between two readings of the same posts.

**The 48 limits of the cure** (amendments 9, 10, 12) are read again on both lines, and the whole table of cells (R1, R1s, R3 and R4 regular, S1, S3-S6, T1; clean, webcam, room): right, half, twice, steps down and up, sudden drops.

### 6. What the end is called

- **Good enough for the user's test page**: a setting is taken by section 2; the page says value for value what the scorer says on 20 streams and never redraws a point; the live exam and the unit scripts lose nothing against the page without the rule; and section 7 is settled. It is called "calmer, not cured" and goes with its steps a minute, F1, F5 and the two guards of section 1. The private alarm can stop it, never choose.
  Without a setting candidate 5 does not go to the test page either; it is decided anew.
- **Cured on public sound**: all 48 limits of the cure (the steps on the live line too), the 92 on both lines and all 41 guards. **This stage cannot reach that**, and it is said now: candidate 5 misses 17 of the 48. Eight of them are long stretches at half, which a wait of a quarter second cannot touch (R1s half and right, S4 women half and right, S3 clear women half, S5 strong frames women half), and the two guards are not about octaves.
  The steps (limit 10 a minute, candidate 5 36; 20 in R1) will probably stay missed for women. No limit is loosened for any of this.

### 7. Hum, a condition of the test page and not part of the rule

Amendment 10, point 7, preferred the line without the hum veto because the app's voice detector hides hum. In the page it does not: the voice detector hides only the earlier detector's line (pitch-network-live-2026-12-22.md, A). So the number that counts is the bench's "hum alone" *without* the voice detector: 13.9 % for candidate 5, where 5 % are allowed. As it stands it would draw a steady fan as a voice.
One remedy is allowed: the hum lines are given to the decoder only while the voice detector hears no voice (no decision counts as no voice). Kept if hum alone after 5 s is at most 5 %, the long held notes are right at most 1 point less than without the veto (both read without hiding by the voice detector, as the page draws), and no other guard is lost. The setting taken in section 2 is then run once more on that line and must still keep section 5.
Otherwise the choice between a veto that costs even held notes and a drawn fan is a question for the user.

### 8. What was seen before this plan

- **Practice cells** (the 40 shadow readers of rounds 1 and 2; 5,840 clean streams, 1,440 each in webcam and room): three looks at the rule with over 100 settings, 15 of them for this plan in the form of section 2. Those numbers are too kind. A, B, C against raw, decided line unless said otherwise:

| | raw | A | B | C |
|---|---|---|---|---|
| steps a minute, running doubled voice: clean | 28.2; 27.4 | 19.3; 16.9 | 18.3; 16.9 | 22.8; 20.2 |
| webcam / room | 35.9; 22.8 / 41.5; 23.3 | 28.0; 14.3 / 26.1; 16.4 | 26.1; 14.3 / 24.2; 16.4 | 32.6; 17.5 / 28.9; 18.0 |
| half, clean, % | 18.5; 8.5 | 17.6; 7.4 | 17.2; 7.4 | 17.9; 7.8 |
| switch near an octave, live, within .5 s: clean / webcam / room, % (n 97; 100 / 69; 78 / 69; 78) | 99; 100 / 96; 100 / 97; 100 | 99; 99 / 94; 99 / 97; 99 | 99; 99 / 93; 97 / 96; 97 | 99; 99 / 96; 99 / 97; 99 |
| into creak near an octave, live, within .3 s: room, % (n 79; 102) | 98; 93 | 79; 60 | 66; 60 | 89; 73 |
| running slow voice at twice, live: clean / room, % (n 56,895; 56,091 / 35,635; 34,757) | .3; .6 / 1.1; 5.7 | 1.0; 1.6 / 2.4; 9.0 | 1.1; 1.6 / 2.8; 9.0 | .6; 1.0 / 1.6; 7.4 |
| its first .5 s after doubled voice, live: clean / webcam, % (n 4,520; 4,505 / 2,261; 2,254) | 0; .3 / 5.8; 7.7 | 2.4; 5.4 / 11.1; 17.8 | 2.8; 5.4 / 12.6; 17.8 | .2; 1.6 / 7.0; 14.3 |
| waits a minute: ordinary speech clean / webcam | | 1.0; .6 / 1.0; 1.5 | the same | .6; .2 / .4; .5 |
| yodel parts under .4 s an octave high, clean, % | 6 | 18 | 25 | 9 |

- Section 2 was written as a program from its text alone: on the practice lines (7,973,094 values, each setting) it says the same as the look's own program, every value once and in order, none more than .225 s late with A and C, .3 with B.
- These limits are nearly kept by construction and prove little: 4 at .5 s with W = .15 (it adds .23 s at most, and raw is there in .1-.2), 9, and H2 in 7 (no network was ever an octave off there). The price to watch is slow creak through a microphone within the first .3 s, the live line in slow voice right after doubled voice, and F1, where only the truth has been counted (some of its sentences are in R3 and the bench, read without the rule). B is likely to miss limit 4: on practice it loses two switches of 69; 78 through the webcam, where one is allowed. C is likely to miss limit 1 for women (19 % fewer).
- *Tried and left out*: putting a beginning right that was already drawn (it would save 2-5 steps a minute; but then drawn points change), patience after several returns, the mirror rule for leaps up, waits over .3 s (real falls miss .5 s), M = 4, 2 semitones.
- **The frozen cells and the bench** have been read with candidate 5's raw line, its pieces in R1 measured, and before that with six candidates and three other networks. The rule has not run on them. The first idea came from the user's own recordings, kept outside this repository; it is no evidence, and they cannot test the rule.
- Hence **not to be claimed** from this stage: that the rule works on new voices, on real switches between a light and a deep voice, on real rooms and webcams (F2-F5, webcam and room are made), or on real held doubled voice of healthy speakers; that the page's number is right within .5 s; and not that long low stretches are mended.

### 9. The closed confirmation

It stays shut until network, hum remedy and rule are frozen together; then all sets are opened once, with and without the rule on the same posts. For the rule it asks: (1) even doubled vowels of the closed Saarbruecken fifth (32; 31 people): steps fewer, 95 % interval under 1, right not lower, and their ordinary vowels: nothing at twice that was not there before;
(2) read speech of the seven closed people of ds005403: limit 5 for F1, women and men together; (3) ordinary speech of the plan's set 4: limits 7 and 8. Each is met, missed or, where its interval holds the bar, undecided. A missed one takes the rule out, not the network.

### 10. Order of work

1. Module, margin and scorer (one builder), F cells (another, who does not run the rule). Checks: on 3,000 made lines cut at any place nothing said depends on later sound; decoder posts unchanged by the margin, bit for bit; raw gives the verdicts of round 2 on the 92, the 48 and the 41 (a difference is written down and raw stays the reference).
2. F cells frozen, raw read on them, committed. 3. A over everything, then B or C by section 2. 4. The hum remedy. 5. A hostile check of the setting taken, by someone else. Results go into a note of their own.

### 11. Part 2 (2026-12-23, 6:56 AM): the cells F1-F5 and the exact reading of the limits, before the rule has run on a frozen cell or on the bench

**One departure from section 10**: the cells were made by the same one who then runs the rule; no other was there. The maker (`fall_sets.py`) and the scorer (`wait_test.py`) are committed with this part, and nothing in them changes after the rule has run.

**Frozen**: 1,963 streams, 726 minutes, sha256 `cf05584d8f7b2beae4335a7769a1aa6a21f29b6ae8ba31d8cfe42f2c5aea25ca`. A first set had 149 falls near an octave in men's switches where 150 are asked; F2 was made longer (four pieces of 50 s a reader instead of three of 55) before any line had been read on it.
In F2 three of four octaves come without a pause, because only there can the rule act; half of the changes are octaves and half follow a pause, as planned.

| changes, women; men | all | near an octave | of them .15-.4 s of voice | after a pause | raw meets the rule's condition, of those near an octave: clean / webcam / room, % |
|---|---|---|---|---|---|
| F1 real falls | 110; 60 | 66; 25 (by the frames 2-6; all of them lie within 1.5 semitones of half at their lowest) | 18; 4 | 0; 2 | 58; 40 |
| F2 into the deep voice | 696; 713 | 173; 180 | 6; 5 | 358; 361 | 91; 89 / 88; 83 / 88; 87 |
| F3 into slow voice | 747; 783 | 381; 337 | 204; 193 | 0 | 91; 93 / 89; 87 / 92; 91 |
| F4 an octave down | 254; 292 | 215; 233 | 111; 121 | 0 | 94; 88 / 95; 87 / 96; 93 |
| F5 down | 714; 714 | 707; 710 | 449; 454 | 0 | 80; 85 / 82; 82 / 79; 78 |

So the cells can show the fault (60 % asked), and every row has the falls that section 4 asks for.

**Check 1 of section 10**: candidate 5's packed file, run anew through the page's module (48 kHz), gives the stored values of the hostile check byte for byte (9,266 of 9,266 streams that were there) and round 2's verdicts: 0 of the 92 missed, 17 of the 48, 3 of the 41 guards (the two of section 1, and hum alone without the voice detector).
At 48 kHz in 8 bits men's ordinary speech is wrong in 1.03 % and women "as recorded" are right in 97.29 % (1.00 and 97.32 in round 2, from the study's 16 kHz copies); these are the values of raw that limit 10 starts from.

**How the limits are read where section 5 leaves it open** (also at the head of `wait_test.py`):

- Several cells "together" (1, 6, 7, 8): all their frames, each once. Single cells as everywhere: a person at most 100 frames.
- 2: "those cells" are R1, R1 room, S1 clear and S3 clear, each for itself.
- 4: as in amendment 12 a new part says nothing about delay unless it has .4 s of voice. "All changes of the row" are all changes of these names, near an octave or not.
- 5: a part begins with a fall near an octave; F1: all 110; 60 falls. "Raw shows low": over half of raw's shown values lie within half an octave of the truth.
- 8: a wait belongs to a cell if its first value lies in it or up to .1 s beside it.
- 6 has no S3 in webcam and room, 2 only the doubled cells that exist there (S5 and T1; in the room R1 too).
- `room` in `octaveWait.js` stays at the plan's 1e-9 s. On the even clock of these streams .006 s says the same for every value; which one the page gets is a question of its wiring.

## Amendment 15 (2026-12-23, 12:26 PM): a finished low piece is mended, before the rule has run on a frozen cell or on the bench

The wait of amendment 14 passed with no setting and was taken off the page. This stage leaves the tip of the line alone: it follows the network as it does now. When the line leaps back up by an octave in unbroken voice, the rule looks back: was the low piece that has just ended short, and does the network's own evidence hardly change at the leap, then that finished piece is redrawn at twice its value.
The user judges the finished graph; a mended piece snaps up once. The rule can neither delay a real fall nor hide one that lasts, and never touches a piece that ends because the voice stops. Its enemies are real low pieces that return: bursts of slow creak, yodels, cracks, sung octaves. Those must stay low.
Nothing is trained. Network and line are candidate 5 as in amendment 14, section 1. Values are women; men. Where this amendment says nothing, amendments 9-14 hold.

### 1. The rule, exactly

One pure module, `src/pitch-net/octaveMend.js`. In: the line's values in time order, 12.5 ms apart, each with its moment t, its pitch or none, and two numbers from the scores the decoder has just read, one pair per message for both its values:

- **margin**, as in amendment 14: how many nats more the network hears the line's pitch f than the octave above it.
- **under**: the same question an octave lower: how many nats more it hears f / 2 than f. (The margin's formula with f / 2 in the place of f.)

Out: corrections { from, to, factor: 2 }: every pitch from the moment `from` to the moment `to` is drawn at twice its value. The values themselves pass untouched and at once.

*Pieces.* The level of a piece is the median of its last five pitches (the upper one of the middle two when their number is even). A pitch begins a new piece if it comes more than .0426 s after the last pitch, or lies more than 6 semitones from the level. Values without a pitch are passed over. A hole of more than 1 s, a clock that goes back and the end of the sound forget everything.

*The question.* A new piece that begins within .0426 s of the last pitch and 12 semitones above the level, 3 more or less, ends the piece before it **by a leap of an octave**. If that piece lasted at most **L** (its last moment less its first, plus .0125 s), the first **six** pitches of the new piece are waited for. If the new piece ends before it has six: nothing happens. Otherwise

x = median of `margin` over all pitches of the low piece - median of `under` over the six pitches after the leap (even numbers: the mean of the middle two)

and with x < **S** the low piece is mended. Both terms ask about the same two octaves, before the leap and after it. If the voice leaps, the answer turns over by many nats; if only the line leaps, it hardly moves.

Each value is corrected at most once. It does not matter how the low piece began (after a pause, by a fall of an octave, otherwise) or what stood before it.

| setting | L, s | S, nats | what for |
|---|---|---|---|
| **A** | .5 | 4 | first |
| **B** | .8 | 4 | the longer pieces too, which are easiest to see |
| **C** | .3 | 3.5 | careful |

**Order.** A is scored first. *A keeps every limit of section 3*: B is scored; it is taken only if it keeps them all too and leaves at least 5 % less of the time at half in R1, clean and room together (geometric mean of the four ratios B / A). *A breaks a limit of "harm"*: C is scored and must keep all. *A keeps "harm" and misses "help"*: B is scored and must keep all.
So at most two are ever scored, no constant moves after a frozen cell has been read, and if none passes **no rule goes into the page**.

### 2. What is read

- **The tip**: what the page draws at once. It must be the posts of candidate 5 without the rule, byte for byte.
- **The finished line**: the same posts with the corrections laid over them. All limits below are for this line, against the posts without the rule (**raw**), women and men each, as amendment 14 reads its "decided" line.
- **True low parts that return** (`turns` of F1-F5): a low part whose next part begins without a pause (.04 s at most), the truth at least 9 semitones higher over its first .1 s than over the part's last .06 s. It is **touched** if one or more of its values that raw shows within half an octave of the truth is doubled. One doubled value is enough: this is stricter than "most of it".
- **Natural voice**: recordings of people as they were, with closures from a laryngograph as truth: R1, R2, R3 and R4 (all their frames with a truth), and the bench's real creak and its speakers' modal voice. A value is *mended* if raw is not within 10 % of the truth and the finished line is, *made wrong* the other way round. F1 has a row of its own (some of its sentences are also in R3 and the bench).
- LibriSpeech and the other sets whose truth is Praat's are not used for this ratio: in doubled voice Praat follows the slow rate itself (section 6). They are reported.

**New: F2-F5 from seven more readers.** Amendment 14, section 4, says that no practice cell has the 40 readers of F2-F5. **That is wrong**: they are the 40 shadow readers, the same persons and in part the same seconds as in the practice cells. The cells are other sounds, made by other rules, but not other voices. So the maker is run once more, unchanged, on the seven readers of the 47 that nothing has used (5; 2), clean, webcam and room. Frozen with a hash before the rule runs, read with women and men together as a row of their own.

### 3. Limits

**Help**

1. Octave steps a minute at least **20 % fewer** than raw in R1, in R1 *room*, and in S1 and the clear part of S3 together; 95 % interval of the ratio under 1 (persons drawn, 2,000 times). (Amendment 14's.)
2. Half turns into right: where half loses over .3 points in those cells, right rises by at least 80 % of it. In no doubled cell (R1, R1s, R3 regular, S1, S3 clear, S4, S5, T1 doubled; every place) half up or right down by more than .1 points.
3. **Mended against made wrong, natural voice: at least 5 to 1** together, and at least 3 to 1 for women and for men. And without the held vowels of R1, where nearly all the doubling is (R2, R3, R4, the bench's creak and modal voice; women and men together): at least as many mended as made wrong. It was for this that the wait was taken off the page. (Under 40 values changed: "not known", said to the user.)

**Harm**

4. The tip, section 2: exact, on every stream.
5. **True low parts that return, touched**, by kind and place: into the deep voice (F2), slow creak (F3), a sung octave down (F4), the low part of a yodel of .2 s and more (F5): at most **3 %** clean, **6 %** webcam and room. The seven readers, the four kinds together: the same. A row with fewer than 40 such parts is "not tested". F1, real falls that return and that raw shows low, women and men together: at most **10 %**; under 30: "not known".
   **Yodel parts shorter than .2 s and made-up melodies that go exactly an octave down and up faster than .2 s a note are reported and not limited**: there a true note is as short as a false one, six values reach into the next note, and nobody speaks so.
6. **Slow voice at twice**: C1, S3 slow and T1 slow together at most .3 points more clean, .5 in webcam and room; C2 and C3 together at most .2. (Amendment 14's.) Here the danger is another one: the line leaps up falsely out of a slow voice, and the mend draws the true piece before it up as well.
7. **Ordinary speech and singing**: right at most **.1 points** less, half and twice at most .1 more, in S0, R2, R3, S3 and T1 ordinary together, in H1 (each place), in H2, and in the bench's ordinary speech (right and wrong). In no single cell right over .5 less.
8. **Mends a minute of voice**: at most **.5** in ordinary speech (S0, R2, R3 and S3 ordinary together; the bench's), and in held and sung notes (H1 and H2; H1 webcam; H1 room). A graph that redraws itself where nothing is wrong is a fault of its own. Slow and doubled voice: reported.
9. **The 92 limits** of "what must not break" hold.
10. **The bench**: the 39 blocking guards that candidate 5 keeps stay kept; its two misses get at most .05 points worse; no creak cell and no single voice clearly lower than raw; selection score at most .3 lower. (Amendment 14's.)

Reported without a limit: the 48 limits of the cure; right, half, twice, steps, drops of all cells of amendment 14; the pieces left at half (how many a minute, how long); how old the oldest corrected value was; for each kind of voice the values mended and made wrong.

### 4. What the end is called

- **Good enough for the test page**: a setting is taken by section 1. Before it is shown the page must draw, value for value, what the scorer's finished line says on 20 streams. It is called "fewer false drops, not cured".
- **Cured**: all 48 limits of the cure, the 92 and all 41 guards. **This stage cannot reach that.** The rule does not touch a piece longer than L, a piece at the end of a word, or a voice that stands at half from start to end; the strong end of doubling (R1s, S5 strong frames) is mostly that. Candidate 5 misses 17 of the 48 and two guards that are not about octaves.

### 5. Order of work

1. This text. 2. Module with tests, `under` in `pitch-net.js` and `run_pitch.mjs`, the maker of the finished line, the scorer (`mend_test.py`), the seven readers' cells frozen: committed. 3. Candidate 5 run anew with the evidence; its posts must be the stored ones byte for byte. 4. A, then B or C by section 1. 5. Thirty pictures, 15 random and 15 of the worst. 6. A note of its own.

### 6. What was seen before this plan

Only practice sound: the cells of the 40 shadow readers of rounds 1-3 (clean 781 minutes of voice, webcam 273, room 306, with what follows), 118 minutes of the same readers' own speech (up to 208 s each), and new sound made for this look from the same readers: voice cracks, bursts of slow creak and exact octaves of .1-.5 s a note, clean, webcam and room. Over 60 settings were read on it, so its numbers are too kind.

- **What tells a false piece from a true one.** Of false pieces up to .5 s (918 clean, 573 webcam, 659 room) 70 % can be mended at the price of these shares of the true ones (840; 355; 369 pieces) and of yodels among them:

| evidence | true ones lifted: clean / webcam / room, % | yodels, % |
|---|---|---|
| margin of the low piece alone, median | 6.8 / 12.4 / 11.4 | 5.6 / 6.0 / 7.1 |
| **the same less `under` after the leap** | 7.4 / 11.0 / 9.2 | **.3 / 0 / .3** |

The second is the rule. The true ones it still lifts are almost all pieces where only the *line* leaps up out of a slow voice (limit 6).

- **The three settings**; steps a minute in doubled voice, clear and strong part; values mended : made wrong; slow voice at twice, points more:

| | raw | A | B | C |
|---|---|---|---|---|
| steps, clear: clean | 7.0; 6.0 | 5.2; 4.7 | 5.0; 4.3 | 5.5; 5.1 |
| webcam / room | 7.5; 5.0 / 10.9; 7.3 | 5.0; 3.8 / 6.6; 5.3 | 5.0; 3.5 / 6.0; 5.0 | 5.5; 4.0 / 7.5; 6.0 |
| steps, strong: clean | 31.3; 31.7 | 22.0; 22.5 | 21.7; 21.7 | 23.5; 24.1 |
| webcam / room | 32.6; 32.4 / 27.8; 38.2 | 22.3; 20.5 / 18.5; 24.0 | 21.5; 20.2 / 17.5; 23.5 | 23.7; 21.8 / 20.0; 25.8 |
| doubled voice, values: clean / webcam / room | | 5183 : 4 / 3534 : 12 / 4130 : 33 | 7146 : 4 / 4311 : 12 / 5356 : 33 | 3096 : 4 / 2434 : 12 / 2646 : 33 |
| all other voice, values | | 400 : 520 / 162 : 571 / 374 : 632 | 553 : 684 / 163 : 1014 / 395 : 1163 | 329 : 265 / 147 : 274 / 277 : 364 |
| slow voice at twice: clean | | +.05; +.13 | +.05; +.22 | +.02; +.06 |
| webcam / room | | +.35; +.26 / 0; +.41 | +.78; +.66 / +.24; +1.53 | +.16; +.03 / 0; +.17 |

- **True low pieces up to .8 s where the voice itself returns, lifted by A** (women and men together, clean / webcam / room): burst of slow creak 1 of 466 / 0 of 135 / 4 of 116; voice crack 3 of 230 / 4 of 191 / 4 of 175; yodel 5 of 1,004 / 2 of 354 / 5 of 349; sung octave 0 of 225 / 0 of 90 / 0 of 88; switch 0 of 253 / 1 of 177 / 2 of 180; exact octaves of .2-.5 s a note 2 of 384 / 9 of 399 / 11 of 387, faster 9 of 64 / 15 of 69 / 26 of 105.
- **Natural speech.** In 80 minutes of the readers' own voice (clean and room) the line leaps up by an octave out of a short low piece 114 times. By Praat 82 of these low pieces are true and 5 false. The 14 with the weakest evidence were looked at in the sound: in most of them strong and weak pulses alternate, so the voice is doubled, Praat stands an octave too low there, and the mend would be right. Hence section 2 takes the ratio only from laryngograph truth. A counts as harm on Praat's truth all the same in S0, H2 and the bench's speech (limit 7).
- **Tried and left out, no gain at equal harm**: L up to .8 s with other limits; a level an octave higher asked for before the piece (halves the help); a pause or a fall before it; .3 s for pieces after a pause; an easier S after recent mends; 1.5 or 2 semitones for "an octave"; half weight for `under`; means for medians; 3, 4, 5 or 8 pitches after the leap. Six are the fewest that keep yodels and cracks out through a microphone.
- **To be expected**: B will probably break limit 6 (webcam and room). A stands close to it in the room for men (+.41 of .5). C may miss limit 1 for men (S1 and S3). What nobody has seen: limit 3 and F1, because practice sound has no laryngograph.
- **The frozen cells and the bench** have been read many times with candidate 5's raw line and with the wait of amendment 14 (three settings of it). The mend, or a line with it, has not run on them; nor has `under` been computed there. They are development data in the full sense.
- The idea came from somebody who has seen the user's own recordings, kept outside this repository; none was opened for this stage.

### 7. Part 2 (2026-12-23, 12:41 PM): the seven readers' cells and the exact reading of the limits, before the rule has run on a frozen cell or on the bench

**Frozen**: F2-F5 of the seven readers, `fall_sets.py` unchanged, 315 streams, 125 minutes, sha256 `b67dad1e8a98ad46223dba733fab6916f10bf025dc28b4a5a9d4a2b36252210f`. Changes downwards in each place, women; men: into the deep voice 199; 74 (near an octave 51; 24), into slow creak 186; 75 (100; 37), a sung octave down 57; 30 (51; 25), yodels 176; 77 (176; 77).

**The scorer** is `mend_test.py`; how it reads the limits where section 3 leaves it open stands at its head. `wait_test.py` lends it its table and the bench's limits; after that change it still gives the stored result of the wait's setting C on the bench. With a rule that never mends every difference is 0.

**The posts** of candidate 5 with `under` asked for are the stored ones byte for byte on the bench and all frozen cells (1,548 and 10,517 streams). Of the true low parts that return raw shows enough as low for every row of limit 5; of F1's 170 falls 38 return and are shown low.

**The module** says the same as the look's own program on 2.6 million values of practice sound, all three settings.

## Amendment 16 (2026-12-24, 12:40 AM): weak second closures once more, with sound that forbids the trade; before any candidate of it is trained or scored

**The question.** The page draws candidate 5. In doubled voice its line still falls to half the rate, for a moment or for a second, mostly where the second closures are weak. Rules behind the line are used up (amendments 14 and 15 and [the second look](pitch-net-second-look-2026-12-23.md)). Can a network trained on from candidate 5 lose a part of these falls that a user sees, without showing slow voice at twice more often anywhere?
Values are women; men. Where this amendment says nothing, amendments 9-15 hold. *Page* means candidate 5 with the page's decoder `j24-l6-v2.5-o0.5-p0.5`, without the hum veto.

### 1. What limits candidate 5 (measured on practice people)

| suspicion | what was measured | answer |
|---|---|---|
| the decoder or its path | the best path through the whole recording instead of the live one: time at half in natural doubled speech 10.2 → 9.7 %, held 21.7 → 21.7 | **no.** A loss through the decoder is not built |
| too little training, or learnt by heart | dev loss flat from step 4,500 of 12,000; 46-67 % of the doubled moments of its *own* training twins at half, 49-74 % of kept-out readers' | **no.** The same errors everywhere |
| it cannot hear that far back, or has learnt that held notes never change | the history cut to .3-2.5 s: right in held doubled notes rises up to about 2.5 s; natural speech at half 10.6 % with .3 s, 6.1 with 2.5 s | **no.** It uses its memory, and the memory helps |
| the sound does not tell it | 372 steps on nothing but the octave of made twins: area under the curve on kept-out twins .787 .843 .760 .833 → .846 .875 .820 .868 (held, leaps, wide, turns) | **no.** Sound and size allow more; the mix and the loss are the limit. (That specialist is useless itself: at equal harm it is worse in men's held and natural voice) |
| second closures that fade out and return | they were in no training sound: the closures of a pair of twins were doubled all along or not at all; natural doubled voice is .1 % of candidate 5's mix | **yes** |
| only the lean between the octaves | half a nat per octave laid on candidate 5's scores: at half 9.1; 7.3 → 6.9; 4.2 %, slow voice at twice up in every group | a lean alone is a **mere trade** |

### 2. What is new in training

Everything else as for candidate 5 (its mix, doubled voice x 1.4 and x .7 in a place, 60 % of the clips in a place). All of it may be given away: LibriSpeech (CC BY 4.0), OpenNeuro ds005403 (CC0). Nothing from evaluation-only data; the makers of the test cells were read by the author before this work, no number or line of them was taken.

- **Fading twins** (`even.py`, family `fade`; `mix_shards.py --hold=.3`). Both halves of a pair have the same first closures; each gets second closures of its own that come and go every .1-4 s, and one half has them where the other has none. Doubled voice keeps its full weight for .3 s after its second closures were last clear, down to -22 dB.
- **Openings and one strong reflection** in half of these pairs each, the same in both halves: neither is a second closure. This part is **new since the trials** (section 3 says why).
- **Held ordinary notes out of readers' own cycles** (`own_notes.py`): steady pieces of .12-.45 s stretched to .8-4 s and moved to a melody, a third with octave leaps. They forbid paying with men's ordinary notes and leaps.
- **Speech with a laryngograph**, ten of the sixteen training people of ds005403, mostly from places with doubled or slow voice (`gen.py --rich`). Six people are left out so that practice can tell help from learning by heart.
- **A loss on the octave alone** (`train.py --octave=3`): the odds of the pitch an octave below and above against the true one, beside the usual loss.
- **A blend** with candidate 5 (`blend.py`: averaged weights, share w of the new network) and **a lean** (t nats per octave, added to the biases of the last layer). Both leave shape, size and kernel as they are. Amendment 14's "no blend of the two networks is a candidate" spoke of the final network and candidate 5; it still holds.

*Checks.* Labels against the known closures by eye: 28 drawn clips of the twins before the openings, 48 with them, 30 of the held notes: no wrong one. Held notes against Praat: within half a semitone 99.2; 99.4 % of the frames, an octave low .8; .5. A judge that sees everything of a pair but its second closures tells the doubled half with an area of .48-.51 (384 pairs, 2,304 moments; shuffled labels .47-.54), before and after the openings came in: no trace that is not the voice.

### 3. The trials (four, 6,000 steps each, from candidate 5; read on practice people only; never candidates)

| | new sound, of about 1,800-1,970 shards | loss | at half, natural doubled speech, clean / webcam / room | held, clean | "harm" missed, of 116 |
|---|---|---|---|---|---|
| page | | | 9.1; 7.3 / 7.8; 9.8 / 11.6; 8.0 | 18.7; 8.3 | 0 |
| A | 160 fading, 48 laryngograph | | 6.5; 5.5 / 5.7; 6.8 / 9.0; 5.2 | 12.2; 5.0 | 30 |
| B | as A | octave | 5.7; 5.2 / 4.6; 7.6 / 8.1; 4.8 | 10.4; 4.3 | 40 |
| C | as B + 160 held notes | octave | 6.5; 5.8 / 5.4; 7.0 / 8.9; 5.5 | 13.8; 5.5 | 9 |
| D | 320 fading, 48, 320 held notes | octave | 6.5; 5.3 / 5.8; 7.0 / 9.1; 5.2 | 12.1; 4.9 | 16 |
| half C, half page | | | 7.2; 6.3 / 6.3; 8.0 / 10.3; 6.6 | 15.0; 6.2 | **1** |
| half D, half page | | | 7.4; 6.1 / 6.5; 7.6 / 10.5; 6.4 | 14.4; 6.2 | **1** |

"Harm" are the limits of section 5 as far as they can be read there. What the trials say:

- More of the new sound together with the octave loss is better *at equal harm*, not only another place on the trade: D against the page, both leaned to the same harm: natural 10.2 → 6.7; 8.0 → 5.8, held 16.2 → 9.4; 7.7 → 5.5, running 28.8 → 20.6; 16.0 → 12.4.
- The held notes took away what A and B had paid: men's ordinary held notes at twice .7 (page), 2.7 (A), 3.2 (B), 2.0 (C).
- Blending half and half keeps about two thirds of the help (mean time at half x .78 for D, x .85 for its blend) and nearly none of the harm. It is not enough help yet: neither blend reaches the limits of "help" on practice people.
- **The one harm that stays, in both blends: men's slow voice with an echo or a soft opening at twice, 2.7 → 4.3 and 5.0 %.** The cause was looked for in the training sound: in 24 shards of twins made anew (no training on them) slow moments are taken for doubled more often when the clip has openings (page 4.8 → 7.8; 8.6 → 17.4 %) or a reflection (4.8 → 10.9; 8.6 → 26.1), and trial D made just that worse for reflections (8.6 → 18.9; 5.5 → 31.3). Its twins had taught that a small pulse in the middle of the cycle is a closure, and never that it may be something else. Hence the openings and reflections of section 2. That they work is **not** tried: the four trials are used up, and candidate 7 is the test.
- People kept out of the laryngograph speech (3; 3): women's gain holds (half D: 11.2 → 9.0 clean, 9.6 → 7.9 webcam); men's is **not proven** (3.6 s of doubled voice in all; 5.2 → 8.0 for half C is one piece).

### 4. The candidates, at most three, in this order

All start from candidate 5, highest rate 3e-4, 12,000 steps, 60 % of the clips in a place, doubled voice x 1.4 / x .7, octave loss 3.

| | shards: candidate 5's mix / fading twins with openings / laryngograph / held notes | seed | when |
|---|---|---|---|
| **7** | 1,280 / 320 / 48 / 320 | 17 | first |
| **8 bold** | 960 / 640 / 48 / 320 | 18 | 7 keeps all of "harm" and misses "help" |
| **8 careful** | 1,600 / 160 / 48 / 320 | 18 | 7 breaks "harm", or practice finds no setting for it |
| **9** | no training: the mean of the weights of 7 and 8 takes the place of the new network | | 7 and 8 both fail |

**Share and lean** are chosen for each candidate on practice people alone, all streams, clean, webcam and room: w of .3, .5, .7, 1 and t of -.2, 0, +.2. Of the twelve settings those stay that miss no limit of "harm" in section 5 that practice can show (natural doubled speech stands in for the real vowels); of these the one with the smallest geometric mean of the time at half against the page is taken, natural doubled speech counting as much as all made voice. If no setting stays, the candidate is **not** run on a frozen cell and counts as broken. Each candidate is scored on the frozen cells once, in that one setting, with the page's decoder; the bench chooses nothing.

**What may be scored:** the frozen cells of amendments 9, 12 and 13 (`even`, `even3`, `mic`: 8,554 streams), the true falls of amendments 14 and 15 (`fall`, the seven readers: 2,278 streams), the bench with its 41 guards, single voices, hum and noise alone. The closed sets stay closed.

### 5. Limits, women and men each

Against the page unless said otherwise, read by `gain_test.py`. "At most n more" is broken past 2n, or past n when the paired 90 % interval over persons leaves out no change (amendment 10); "not more" is exact.

**Help: what the user would see**

1. **Real held vowels, doubled evenly (R1), clean and in a room**: time at half at most .85 of the page's in each of the four (page 14.9; 10.3 and 10.8; 10.7 %), surely less in at least three (paired 90 % interval under 0). Pieces at half a minute, the four together: at most .9 of the page's (27.4; 19.6 and 18.4; 18.2). Time in pieces of .3 s and more: not more in any (5.8; 5.8 and 3.1; 4.6 %).
2. **Real doubled speech with a laryngograph** (R3 and R4, 22 s; 7 s, women and men together because it is so little): time at half not more (12.9 %).
3. **Made doubled voice** (running, held, on the way in and out; clean, webcam, room; 14 values): geometric mean of the ratios at most .85.

**Harm**

| what is protected | limit | from |
|---|---|---|
| **Slow voice at twice, all slow voice together** (running, even notes, real speech), clean, webcam and room each | **not more** (page .17; .31, 2.90; 5.17, 1.34; 2.18 %) | new |
| - running slow voice (C1, S3 slow, T1 slow), each place | at most .3 more | new |
| - even slow and deep notes (C2, C3), each place | at most 1 more | new |
| - slow real speech | at most .5 more | new |
| - slow voice with an echo or a soft opening (C5) | at most 1 more | new |
| - right in all slow voice; octave steps a minute | at most .5 less; 1.5 more | new |
| Ordinary running voice, each place | twice and half at most .1 more, right .2 less, octave steps .5 a minute more | 15, places new |
| Ordinary held notes (H1), each place | twice at most .7 more, right .7 less (a held note that loses its line counts here) | 12, 13 |
| Sung notes (H2) | twice at most .1 more, right .3 less | 12 |
| Low part of leaps (L1), each place | twice at most .3 more | 12, 13 |
| Doubled voice, each made group and place | time at half in none over 1 more | new |
| True changes (F2-F4, T1, L1) followed more than .5 s late or never, each place | at most 1 more of a hundred; into slow voice 1.5 | 14, 15 |
| **The 92 limits** of "what must not break" (amendments 9, 10, 12, 13; against the final network, `even_test.py`) | all kept; the page keeps all | 9-13 |
| **The bench**: the 39 blocking guards that the page keeps | all kept | 9, 14 |
| - men's ordinary speech wrong (page 1.00 %; guard .86) and women's recordings as recorded right (page 97.32 %; guard 97.41) | at most .1 more; .3 less (three runs of round 2 lay up to .5 apart) | 14, widened for a new network |
| - selection score | at most .7 under the page's 71.0 | 12 |
| - creak cells of real voices, single voices | none clearly lower than the page's (amendment 1's limits) | 1, 12 |
| Hum alone after 5 s, as in the app | at most 5 % | 10 |
| Cost, delay, file | the same kernel, no added wait; 8 bit against 32 bit on the bench: no guard lost, score at most .3 apart | 9 |

*Do these limits tell a gain from a trade?* Tried on two networks of round 2, stored lines only. Candidate 4 (doubled voice counts more) keeps all 12 limits of "help" and misses 22 of "harm"; candidate 6 (counts less) misses all 12 of "help". So a gain of candidate 4's size passes "help", and what it paid does not pass "harm". The page against itself misses 7 of "help" and none of "harm".

Reported without a limit: the 48 limits of the cure; R1 through a webcam; F1 and F5; how often two ways of cutting the sound into chunks give values more than 3 semitones apart (page .4 %); uneven slow creak at the end of men's phrases kept at twice its rate (R4); very even women's vowels that lose their line (page 2 of 75).

### 6. The choice, and what the end is called

- The first candidate that keeps all of "help" and all of "harm" is taken, and the ladder stops. It is **good enough for the user's test page**, once its 8-bit file says the same as its export and the page's own checks lose nothing. It is called "falls to half less often", with its time at half, pieces a minute and slow voice at twice, women and men apart.
- It is **finished** only if it also keeps all 48 limits of the cure and all 41 guards. Candidate 5 misses 17 and 2. Nobody expects this stage to reach that, and it is said now.
- A candidate that keeps "harm" and misses "help" is a small gain: it is reported with its numbers and does not go on the page by this plan.
- If none passes, candidate 5 stays, and this way (more made twins from the same start) is closed. No limit is loosened afterwards.

### 7. What was seen before this plan

The four trials, their averages with each other and with candidate 5, and the ablations of section 1, on practice people only. On frozen cells only stored or rebuilt lines of networks already judged: candidate 5 (all lists; the rebuilt lines are byte for byte the stored ones, 8,554 streams), candidates 4 and 6 and the final network (`even`, `even3`, `mic`). The limits' sizes were set knowing candidate 5's numbers and the width of the paired intervals (R1 at half about 2.2; 1.5 points). No trial and no average has been run on a frozen cell or on the bench.

### 8. What this would not show

Real held doubled voice of healthy speakers with a laryngograph is missing: R1's truth comes from sound alone. Men's natural doubled voice is 12 s in practice and 7 s in the frozen speech; for men the real vowels decide. Practice contains the ten laryngograph people the network now trains on. The private recordings can stop a network, never choose one.

### 9. Part 2 (2026-12-24, 5:33 AM): share and lean, before any frozen cell is read

Nothing above is changed. The plan, the limits as `gain_test.py` reads them and the training sound were read once more by somebody else: no wrong label in the drawn twins, no person of the new sound in a frozen list with a limit (ten of the laryngograph people are in F1, which has none).

| | settings of the twelve that break no limit of harm on practice people | taken | time at half there |
|---|---|---|---|
| 7 | none; the fewest is 2 (share .5, lean 0) | **not scored, counts as broken** | |
| 8 careful | one | share .3, lean 0 | x .904 |
| 9 (mean of 7 and 8) | one | share .3, lean 0 | x .906 |

- For 8 and 9 at lean 0 the one limit that breaks from share .5 to .7 is men's slow voice with an echo or a soft opening at twice (2.7 → 4.1-5.5 %; allowed 3.7). The openings and reflections of section 2 did not cure it: candidate 7 alone 9.5 %.
- **A fifth trial, never a candidate**: candidate 7's sound and seed, with the scores held to the page's network where that has the right octave (`train.py --keep=<pt>:3:1`). It was to replace candidate 9 (a new run, another seed) only if it had a setting without a broken limit and with the time at half at most x .85; that was written down before it was read. It has none (share .5: x .846, but the same limit at 4.1). So 8 and 9 go on as planned.

**Result (2026-12-24, 5:58 AM):** nothing is taken. 7 not scored; 8 and 9 miss 10 of 12 limits of help and 2 and 1 of harm, and one guard each; held vowels of women fall to half more often than in the page. Candidate 5 stays: [pitch-net-fading-2026-12-24.md](pitch-net-fading-2026-12-24.md).
