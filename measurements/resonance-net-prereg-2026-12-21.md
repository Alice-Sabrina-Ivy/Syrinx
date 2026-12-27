# Plan: a resonance reading to trust in every voice (2026-12-21)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

Written before any network of this study was trained or scored. **Second version, the same evening:** the first (commit 626184a) was attacked in a review, which measured holes in the
score, the pitch recipe, the labels and the gate; section 11 lists what changed and what was rejected. Still no network trained. Public data only. Earlier study:
[resonance-desktop-2026-12-16.md](resonance-desktop-2026-12-16.md); its network **T2** is the live test line today.

**Goal.** One measured quantity, answered every 20 ms with an error size that is true, in deep, creaky, middle, light, breathy and soft voices, while
switching between them, on good and bad microphones. It follows a real change halfway in about a second, holds still on an unchanged voice, and
says "I cannot tell" when the voice is too weak over the noise.

**The quantity.** p = 0.15 ln F1 + 0.25 ln F2 + 0.30 ln F3 + 0.30 ln F4, vowels averaged out, against a fixed typical-speaker reference. All numbers below are
**percent of formant change** (100 x ln); the typical woman-man distance is 14.6 % (Hillenbrand, hand-measured, 48 women, 45 men). F1 gets half a share: it also moves with loudness, pitch and
vocal weight. T2 aimed at the mean of F1-F3.

**The live contract.** Causal, no look-ahead, 16 kHz in, int8 WebAssembly kernel, at most 25 ms of CPU per second of sound on the development PC.

## 1. Measured first (design only, no candidate)

- **The old training sound moved formants less than its label said.** Asked for 12 %, the renderer that made most of T2's training material moves the measured formant peaks by 0.88 (10 men) and 0.91 (10 women) of an exact change. The spectrum the
  network sees moves by only 44-56 % of it (speech rebuilt from known formants, 16 voices).
- **The diagnosis's one-formant mover achieves 23-53 % of what is asked** by the same measure. Its per-formant numbers are replaced by the next two points.
- **A new mover does what it is asked.** It exchanges resonances: the sound passes, 125 times a second, through (resonator at the new place) / (resonator at the old one). Measured on rebuilt speech, 24 voices, six per pitch group, all four
  formants free in the comparison with exact twins: F2-F4 achieved / asked .91-1.05, leaks into other formants at most 2 % of formant change. **F1 depends on pitch and size**, .42-.74 of a small request (5 %) and .62-.86 of a large one (40 %), so the request is read from a
  measured curve per pitch group and achieved = wanted. What is left differs between voices by at most 1.8 % SD at a 20 % move under 205 Hz and 3.2 % above; F1's weight .15 makes that at most .5 % of the label.
  (The first version used one factor per group: a wanted +20 % came out as 22 % in men, 25 % in women, 31 % over 205 Hz.) On 34 real voices the tracker sees .96-1.09 of the asked move.
- **The pitch and tempo step leaves the formants alone** once one fault is repaired. Lowering the pitch used to empty the band above 8 kHz x the factor: F4 then read 22 % low at a factor of .53, the weighted sum 8 % (one voice). With that part refilled, a pitch change
  of -.75 to +.8 (ln) and a tempo change of +/-.35 shift the weighted reading by +.2 to +1.1 % (mean over the same 24 voices), worst voice 1.6 %.
- **The tracker** (linear prediction, best path over the poles, GPU) against hand-measured vowels (Hillenbrand, 1,116 words): median error 1.0-2.8 % per formant, a speaker's weighted place within 1.1 % (men) and 1.4 % (women) SD.
  In running speech the choice of its analysis ceiling costs more: a reader's measured place differs from T2's constant by 3.8-4.2 % SD, 2.0 % with the best ceiling (320 readers).
- **T2 by formant, exact moves** (target .15 .25 .30 .30): men .26 .26 .32 .18, women .33 .26 .37 .23, men under 98 Hz .21 .25 .29 .18 (n 10, 10, 14).
- **T2 on streams with known changes** (section 4's kind, 16 voices, 0.6 s half-life), rms error more than 3 s after a change, women / men, and share of time over 8 % wrong: clean 2.5 / 2.1, 0 %; simulated creak 3.5 / 2.7, 1 %;
  webcam with noise suppression 10.3 / 4.1, 24 / 5 %; low-rate codec 9.9 / 7.6, 39 / 28 %; a light voice (upper partials 18 dB down) with its upper part 12, 6, 0 dB over the room noise 5.7 / 3.6, 6.4 / 4.0, 7.8 / 4.6, over 8 % wrong in 8 / 1, 13 / 2, 20 / 7 %.
  So the known failure, a light voice read wrong without a warning, shows on public voices.
- **Pitch leaks into T2 where formants are hard to hear.** Same formants, pitch moved from 100 to 260 Hz, men / women (8 each): clean -1.0 / -0.6 %, light voice 12, 0, -6 dB +5.2 / +1.4, +6.6 / +3.1, +8.1 / +3.4 %, single voices up to +23 %. In the first recipe
  pitch alone predicted the target with r .48; in the new one r is .18 (100 to 230 Hz would pull +5 % if a network read nothing but pitch).
- **Tempo leaked too:** all formants together are moved by reading the sound faster, and the level curve alone predicts that move with r .37 from 8 s, .24 from 1.5 s (200 unseen readers).
- **A plain weighted average beats the filter first planned.** T2's values, halfway / 90 % of a 16 % step at the 0.6 s setting: clean 1.34 / 2.52 against 1.32 / 2.66 s, room noise 10 dB 1.52 / 2.62 against 1.94 / 4.32, light voice at 0 dB 1.56 / 3.90 against 2.22 / 4.84, at equal
  Q (16 voices, 12 conditions: women 5.88 / 5.92, men 4.88 / 4.98). It is also the very average the loss is built on.
- **An error size that knows when the line is moving:** with a term for (faster average - shown value), the stated error 0.3-1, 1-2, 2-3 s after that step is 6.6, 8.6, 6.2 % where the line is wrong by 13.7, 7.8, 4.0 %; without it 4.2, 4.4, 4.5 %.
- **Two ways to build a light voice** (10 women, 3 men, exact +/-8 %): T2 keeps a median response of .95-1.03 in women in both, so neither makes it blind in most voices; single voices fall to -.43. Partials cut on a slope above 1000 Hz with only noise above them make T2's
  certainty collapse (log -1.8, -4.5, -7.7 at 12, 6, 0 dB against 1.6 plain; the shelf recipe .7, -.3, -1.8) and put single voices up to 13 % wrong. Both are tested, only the shelf's relatives are trained on.
- **The microphone's level does not matter to T2**: 20 dB less moves it by 0.1 % (median, 40 readers). The front end stays as it is.
- **Size:** 320 channels, six blocks (2.2 M weights) cost 24 ms per second in the kernel on a fully loaded PC (T2: 14.5); 384 channels 29. So 320.

## 2. Baselines, all in the same scorer

1. **S0**, the shipped line: real pitch worker, voice detector and resonance worker (on a fixed half of the streams).
2. **T2** as the test line runs it (certainty-weighted average, half-life 0.6 s), and at its best half-life; with today's gate and with the new one (section 4). Bars relative to T2 use its better form.
3. **T2 with its slow correction** toward S0 (half of it, 20 s of speech), where S0 was run.
4. **A line that knows only pitch** (place learned from the training readers' pitch), beside every set: a set it does well on proves nothing.

T2 and S0 are divided by their own response to an exact +/-12 % (T2: 0.906). A new network is not rescaled: its unit is part of the test. The baselines' results on every development set are added
here (amendment 1) before the first network is scored.

## 3. Data

**Training:** LibriSpeech (CC BY 4.0, 1,172 readers), Common Voice 22 English (CC0), Samromur (CC BY 4.0): 4,799 readers, 376 of them under 95 Hz before the hold-out below. Everything else (moves, pitch, source, creak, rooms, microphones, damage) is made by
simulators. EARS, the Versatile Voice Dataset, Hillenbrand and ESC-50 are for evaluation only.

**Kept out of training** (fixed by seed before training): 160 readers: 136 to set the readout's error constants, 24 for the live streams.

**Development** (used as often as needed; every scoring is counted in the results note). The study's dev and conf readers have been looked at, so both are development now.

| set | what | truth |
|---|---|---|
| **live** | 48 voices, 12 each: men under 98 Hz, men 100-150, women 165-210, women over 215; half LibriSpeech, half own microphones (held-out Common Voice). 40 s each, five states of 8 s **in an order drawn per voice**: unchanged; all formants +a; all formants -b, with (a, b) = (5, 12), (8, 8) or (12, 5) in turn; F1 15, F2 8, F3 and F4 5 (= 7.25 %), up in half of the voices, down in the others; pitch only, 4 or 8 semitones (men up, women down) | known steps, against the voice's own clean place |
| ... in 13 conditions | everyday: clean; room noise 10 dB; thin microphone with presence peak, noise 15 dB. Voice: tilt +8 dB/octave; breathy with two strong partials; creak. Damage: webcam simulation; two real suppressors (RNNoise, WebRTC); codec. Light voice: upper part 12, 6, 0 dB over the room noise | |
| **pitch** | 24 voices, formants untouched, pitch set to 100, 140, 190, 230 Hz (Praat), clean, light voice 12 / 6 / 0 dB, webcam, codec | must not move |
| start | the live voices, first 4 s of voice, four starting places each, clean and room noise 10 dB | the clean place |
| two readings | the live voices, 5 s before and 5 s after a 5 % step, and without a step; clean and everyday | known |
| moves | 34 voices of the diagnosis: each formant alone +/-8 %, all four; the same on 16 voices rebuilt from known formants; +/-6 and 12 % by Praat | known |
| source | the 34 voices: tilt +/-6, +9; first partial +12 dB; air to 3 dB; creak (doubled, single pulses); pitch +/-4 semitones, 70, 140, 150, 270 Hz; **tempo +/-15 %, clean and as a light voice at 6 dB**; level -20 dB | must not move |
| microphones | the 34 voices through six made-up curves at 50, 20 and 10 dB, with each formant moved | known |
| damage | 34 voices x 14 kinds (webcam at three strengths, suppressors, gates, codec, low cut, gain control, four real suppression programs), unchanged and +/-8 % | known |
| light | 16 women, 16 men. Recipe A: 1, 2 or 3 strong partials, the rest 18 or 24 dB down, with and without breath. Recipe B, not related to the training: speech rebuilt from known formants, partials falling 24 dB/octave above 600 or 1000 Hz, above that only noise through the same formants, 20 dB under the full voice. Upper part 12, 6, 0, -6 dB over the room noise; unchanged and +/-8 % | known, in B exact |
| switches | 12 people, two voices in turn every 5 s: pitch and formants (+/-6 %) the same way; only pitch; only formants; pitch and formants in **opposite** directions; the higher voice with a light source, noise 15 dB | known |
| background | dev readers: only the background changes; 6 s of ESC-50 (folds 1-4) or another voice at -12 dB in a pause, **with the app's gate, and with a gate left open** | must not move |
| real changes | EARS, 40 people: high, low, loud against normal. Teachers: 3 people, 104 clips, resonance x pitch x weight | measured formants, corrected for the measuring error that high pitch causes |
| place | Hillenbrand, 45 men, 48 women, 12 vowels | hand-measured F1-F4 |
| steady | dev and conf, 80 readers, 90 s unchanged; 6 and 12 % steps | known |

**Confirmation, closed until one network, its readout and its constants are frozen; scored once:**

1. **Common Voice archive 10** (no account shared with training): 48 voices drawn by a fixed seed, 12 per pitch group as far as they exist, through the live set's program with newly drawn damage. Steady reading of the same people.
2. **NST Norwegian, 77 people, every sentence through two microphones at once** (close, table): real microphones, no simulation.
3. **Saarbruecken voice database, healthy**, at most 100 women and 100 men by seed: the same person at low, normal and high pitch.
4. **ESC-50 fold 5** in pauses.

There is no fresh set of people changing their resonance on purpose: EARS and the teachers have been looked at. That gap stays, and the user's own look at the line is the last check.
Private recordings are an alarm, never a selection criterion. They can send a network back (that uses up a round). Their results are kept outside this repository.

**Two simulators are not published:** part of their settings was fitted to the user's own recordings, kept outside this repository. The webcam is therefore never trained on (section 6); it is a test of damage the network has not met.

## 4. Scores

The line at 10 values a second. **Which moments are scored** is fixed by the clean recording (a voice within the last 0.2 s). **What the line may use** is the gate:

- **the app's gate**, for every decision on the live and background sets: the app's own voice detector run on the *damaged* stream, with its 2 s hangover, and the rule that a sound more than 12 dB under the user's own recent voice does not count. Pitch voicing is no longer
  asked for: today's pitch worker finds no voice in 63 % (men) and 52 % (women) of the frames of real slow creak (laryngograph corpora), and the network now has to tell voice from room by itself;
- the clean gate, reported beside it, and used where the voice detector was not run (the smaller sets).

e = shown minus truth; for known changes truth is the change against the same network's long clean reading of that voice.
"Settled" = more than 3 s after a change. Medians and quantiles are over voices; **women and men always separately**, and the two pitch groups of each.

- **Response:** slope of the shown value on the true change over a voice's settled, shown moments (pitch-only states included, truth 0); each formant alone against .15 .25 .30 .30. Voices under .5 are listed; a voice shown less than 30 % of the time has no slope and counts under guard 8.
- **Speed:** time to 50 and 90 % of a step of 8 % or more, against the line's own final value. **Wobble:** SD on 90 s of unchanged reading. **Drift:** shift when only source, microphone, damage or background changes.
- **Stated error** s: from the readout below. **Truth of it:** rms(e) / rms(s), settled, per condition; share of |e| within s and 2 s.
- **Shown:** the evidence part of s (without the moving term) at most 5 %; once hidden, shown again at 4.3 %. While hidden the display holds the last value and dims. Reported: changes between shown and hidden per minute of voice, the held value's error.
- **Confidently wrong:** shown, settled, |e| over **5 %** and over 2.5 s. (8 % was the size of the test moves: a frozen line could not fail.)
- **Just after a change** (0.3-3 s): error and stated error, reported on their own.
- **Place error:** speaker means on Hillenbrand against the hand-measured p, vowel-corrected.

**Selection score Q** = rms over all scored moments of the live set from 4 s into the stream on (the start has its own set), changes included, of |e| capped at 15 %. **A hidden moment costs the error of the value that stays on the screen, at least 5 %**; 8 % where nothing has been shown yet. Conditions are averaged (mean square) within the
four groups everyday / voice / damage / light, then the groups. **Q of a network = the larger of the women's and the men's.** Differences under 0.15 % count as equal: then the smaller stated-error miss, then the cheaper one. Intervals: bootstrap over voices.
What the score is worth (constructed lines, old live program): never showing 8.0; ideal on ordinary sound and silent on damaged and light sound 6.1; T2 5.9 women, 4.9 men; an ideal line (0.3 s late, wobble 1.8 %) 3.1-3.3. A line that shows **half** of every change still scores 4.0-4.3 on the new program, so Q cannot
judge the size of the response: guard 1 does.

**The readout is part of the candidate, and it is the average the loss trains.** The network gives a value v, information per step w and a lasting variance b. With K[.] = sum over the past, weights halving every h seconds of clock time, w = 0 where the gate is closed:
shown x = K[w v] / K[w]; evidence part V = c1 / K[w] + c2 K[w b] / K[w]; stated error s = sqrt(V + c3 (x' - x)^2), x' = the same average at h / 3. c1, c2, c3 are fitted once per network by likelihood on the 136 held-out readers (steps as in the live set, trained kinds of damage only, moments
from 0.5 s after a change on). h from 0.3, 0.45, 0.6, 0.8, 1.0, 1.2 s: "balanced" = the lowest Q that keeps guards 2 and 3; "fast" and "steady" = half and twice it. If the start set shows a stated error under 1 / 1.5 of the real one in the first second of voice, nothing is shown before 1 s of voice.

## 5. Guards (balanced, women and men each)

A perfectly truthful network would pass the first version's error guard in all of its 72 cells with a chance of about 1 % (simulated). So **eleven guards bind**, on groups of conditions where chance matters; everything else is reported beside T2.

| | binding | limit | T2 today |
|---|---|---|---|
| 1 | response, live set | clean, median .90-1.10; each group .85-1.15; second-lowest voice of a group at least .6 | clean 1.04 / 1.08; under .5 in 6 of 16 voices on the codec, 4 on the webcam |
| 2 | halfway / 90 % of a step, where shown | clean 1.3 / 2.6 s; everyday 1.5 / 3; elsewhere 2 / 4 | 1.3 / 2.5; 1.5 / 2.6; 1.6 / 3.9 (light 0 dB) |
| 3 | wobble, 90 s unchanged | 1.7 / 1.9 % | 1.6 / 1.8 |
| 4 | pitch from 100 to 230 Hz with the same formants (pitch set), and the pitch-only switches | median 2 % clean, 3 % in shown moments elsewhere | clean 1; light 1-8 % |
| 5 | background in a pause, app's gate: shift of the line while shown | ESC-50 median 1 %, nine of ten 3 %; other voice median 2 % | with the gate open 2 s: 1.0, other voice 6.7 |
| 6 | truth of the stated error: rms(e) / rms(s), settled, shown | .75-1.3 in each of the four groups; a single condition fails only if its 90 % interval lies wholly outside .7-1.5 | no error size |
| 7 | confidently wrong, share of shown time | 3 % per group; damage 6 % (three of its four kinds are never trained on) | |
| 8 | shown time | everyday 95 %, voice 90, damage 75, light voice 80 at 12 dB, 70 at 6 dB | always shown |
| 9 | each formant alone, clean voices and rebuilt speech | within .08 of its target | F1 +.11 / +.18, F4 -.12 / -.07 |
| 10 | place: Hillenbrand speakers; women above men, unchanged reading | 2.2 % SD, r at least .85 within each sex; AUC .97 on dev, conf, EARS | 2.0; .87 / .85; .978, 1.00, .995 |
| 11 | cost | 25 ms per second of sound; int8 against 32-bit median 0.1 %, worst 0.5 % | 14.5 |

**Reported, with the limit a note must explain if it is missed:** each source change, creak and tempo (median 1.5 %, tempo 1 %, 90th percentile 3.5 %); level -20 dB (0.5 %); each microphone curve at 50 and 20 dB (median 1.5 %, worst voice 5 %); F4 alone through the thin microphone (.15 at 20 dB);
each kind of damage (drift 2.3 %, response .85-1.15); light voice, recipes A and B apart, each mix down to -6 dB (response, place, shown time; the stated error at -6 dB at least 1.5 times that at 12 dB); switches (halfway 1.5 s, overshoot 3 %); coverage over all conditions (60-78 % within s, at least 90 % within 2 s);
the first 4 s of voice (time to the first shown value, its error, stated against real error at 0.3, 1 and 2 s); two readings of 5 s, 5 % apart (how often told apart, how often a change is seen where there is none); vowels (3.0 % SD within a speaker);
EARS (high voice +1.6 to +4.5 % women, measured +2.7; +2.1 to +5.5 men, +3.5; loud 0 to +3, +1.8 / +2.0; low -1.5 to -4.5, -2.9 / -2.5; T2 +3.8 / +2.9, +0.6, -3.4 / -4.2); teachers (order right in 95 % of pairs, low to high 11-20 %, measured 15.9).
EARS and the teachers are the only real voices that change on purpose: a network that gets the direction wrong for either sex cannot be a success.

A guard fails on its point value. If its 90 % interval is wider than twice the limit, the note says the set was too small to tell.

## 6. The base network and its training (short form)

- **Input:** today's: 112 log-spaced bands, 150-5600 Hz, 32 ms, every 10 ms, mean out, and one level channel. **Network:** today's kind, 320 channels, stem 32 / 48 / 64, six gated blocks with dilations 1 2 4 8 1 2, memory about 1.5 s, three outputs.
- **One separate input experiment:** the level channel is replaced by each band's height over its own running noise floor. A periodicity channel is not tried: it would tie this line to a pitch network's errors.
- **Moves:** all formants together +/-18 % by reading the sound faster or slower (exact); each formant's own change on top (SD 8 % for F1, 5 % for F2-F4; 15 % of the items one formant alone; 15 % large F1 changes, up to 30 % under 150 Hz and 20 % above) by the new mover, asked through its measured curve. Label = the weights times the changes.
- **Pitch and tempo tell nothing:** in 80 % of the items the final pitch is drawn on its own (70-330 Hz, even in ln, a shift of -.75 to +.8) and so is the final tempo (+/-.2, undoing the speed of the formant move). 20 % keep the natural sound.
- **Order:** moves, pitch and tempo, source (tilt -4 to +10 dB/octave from the fundamental; one to three strong partials with the rest 6-24 dB down, 8 %; breath, 14 %; **both at once, hardly any partial left above the corner, 8 %**; creak, 20 %), a switch between two versions of the same reader in 30 %, other voices, room, noise (65 % of it set
  against the voice's upper part, -4 to +30 dB), microphone, damage in 45 %. The source comes before the noise because that is what hides a light voice's upper partials in a real room.
- **Stretches without the user**, in 20 % of the items, 1.5-4 s: only the room, made-up household sounds, or another voice 8-25 dB down. The label stays the user's last one: an average that gives such sound any weight is pulled away and pays for it.
- **Damage trained on** (strength 0.3-1.4): noise suppressors on fine and on coarse bands, gates, low cuts, gain control, codecs, two of them in a row, and a cheap-microphone chain (low cut 80-250 Hz, a lift near 5 kHz up to 12 dB, noise 0-15 dB under the voice, suppressor) with ranges
  chosen without the private material. **Not trained on:** the webcam simulation and the real suppression programs.
- **Reader constants:** each reader's place stays a free constant, but starts at 0.7 x the measured place instead of a value given by sex or pitch, and is held weakly to it. A start by sex can survive training as a hidden gender cue; a measured one cannot.
- **Shares:** LibriSpeech 35 %, Common Voice 50, Samromur 15; by pitch: under 95 Hz 12 %, 95-130 25, 130-165 13, 165-220 28, over 220 22. So half of the material lies below and half above 165 Hz.
- **Loss:** on averages over 0.3, 0.7, 1.5 and 3 s of (value - label at that moment), weighted by w, **from 0.3 s after the start of the sound on**: a robust error term, counted where the user speaks in the average, plus a likelihood of that error under 1 / (sum of w) + b, counted everywhere. The first part of the variance
  shrinks with time, the second does not: a damaged sound that reads 5 % off for minutes must say so.

## 7. Rounds

- **Round 1**, 2 networks on the same batches: the base; the base with the noise-floor input.
- **Round 2**, at most 3 networks, each one change or a combination from this list: damage 45 -> 65 %; twice the light and breathy voices; switches 30 -> 50 %; stretches without the user 20 -> 35 %; pitch and tempo drawn in 90 % of the items; own formant changes 1.5 times larger; likelihood weight x 3; reader constants without the pull, or pulled 3 times harder; 256 channels with eight blocks.
- **Round 3**, at most 2 networks: the winner's recipe trained longer, and with another seed. The spread between seeds is reported.
- 24,000 steps of 48 x 8 s in rounds 1 and 2, at most 60,000 in round 3. A network is judged at the end of its training (averaged weights), never at its best moment.
- **Stop** when every guard holds and the success value is met on the development sets, or when a round lowers Q by less than 5 %, or after round 3. A network that breaks a guard cannot be chosen, whatever its Q; if none keeps them all, the one with the fewest broken guards goes to confirmation "for information" and the outcome is at best a partial success.
- Changes of this plan are dated amendments, before the scoring they concern.

## 8. Outcome, decided on the confirmation sets

**Success**, all of these: Q at most 4.3 % and, **for women and for men each**, at most 0.8 x T2's on the same streams; **no group hidden behind another:** damage and light voice each at most 0.85 x T2, everyday and voice each at most 0.95 x T2 (T2's men stand at 3.7-3.8 there and an ideal line at 3.1-3.3), for women and for men;
every binding guard with data in the confirmation sets holds; between the two real microphones a person's place differs by at most 2 % (median) and 4 % (nine of ten), for women and for men, and the stated error covers that difference in at least 60 % of people; women above men AUC at least .97;
from low to high natural pitch a person's reading stays within 2 % (median) of the measured formant change.

**Partial success:** Q at most 0.9 x T2's for women and for men, neither sex worse than T2 in any of the four groups, guards 1, 6 and 7 hold, and nothing else is worse than T2 beyond the guards. The network may replace T2 on the test branch; the note names every missed value.

**Failure:** anything less, or stated errors that are not true. Then T2's values are not shown as certain anywhere, and the confirmation sets are spent.

## 9. What the two displays get from the result

- **Place on the typical-speakers scale (never judged):** median and 10-90 % band of 5 s readings of women and of men from held-out readers of both kinds of recording; the error of a place = the stated error and a constant for "same formants, other reading" (fitted on half of the Hillenbrand speakers, tested on the other half), added as squares.
- **Change from the user's own reference on their own range:** the error of a difference between two readings on the same microphone, with its own constants; the wobble at fast, balanced and steady; the smallest change that can be told, from the two-readings set. **Expect 4-5 %** (twice an error of 2-2.5 %) and plan the own-range view around it. For scale: the teachers' low to high is 15.9 %, a high, low or loud voice of an untrained person 2-4 %.

## 10. What this cannot show

- Formants are not a listener's judgement: "place" is tied to measured formants, not to how bright people hear a voice.
- Light voices, creak and most microphones here are simulated, and in neither simulated light voice does T2 stop following most speakers. Real soft and high voices with one microphone are to be looked for before the confirmation. Tests with single moved formants use the training's mover, so speech rebuilt from known formants is scored beside them.
- Phones, Safari and the CPU cost beside the rest of the app are not part of this plan.

## 11. What the review changed (before any training)

| the review's point | done |
|---|---|
| silence pays in Q; one group can hide behind another | accepted: held value charged, bars per group and per sex. Its 0.85 x T2 in *every* group is not taken: for men it would ask for the ideal line on ordinary sound |
| frozen or half-size lines can pass | accepted: response is guard 1 in every group, "confidently wrong" starts at 5 %, sizes and order of the steps vary. Judged per group, single conditions are listed |
| pitch is a hidden cue | accepted: pitch drawn on its own in 80 %, a pitch set, crossed switches, guard 4, a pitch-only line beside every set. The check it asked for found the empty upper band (section 1), now repaired |
| the clean gate cannot fail | accepted: the app's gate decides, training has stretches without the user |
| slow filter, untrue error after a change | accepted and taken further: the filter is dropped for the plain average, the error gets a moving term |
| F1 labels too small | accepted, with smaller numbers: 22-31 % for a wanted 20 % with all four formants free on 24 voices, not 28-35 % (F1 alone free, 14 voices). A curve replaces the factor; F1 stays in the live set at 15 % because its size is now measured |
| guards that cannot all pass | accepted: eleven bind, the rest is reported |
| tempo gives the move away | accepted: the final tempo is drawn on its own instead of only blurred |
| light voice tested with its own recipe | accepted: recipe B. T2 still follows most voices there, but its certainty collapses and single voices are far off |
| first seconds neither trained nor tested | accepted: loss from 0.3 s, a start set, a rule for the first second |
| smallest visible change | accepted: the two-readings set, reported |

## 12. Amendment 1, the same evening (before any network of this study was trained or scored)

Where this differs from the text above, this wins. It comes from a second review, of both network plans together.

- **Cheap-microphone chain:** the one shared with the pitch study replaces the chain of section 6: a low cut at 80-250 Hz, one lift of 0-12 dB **anywhere from 200 to 4,000 Hz**, noise at **-5 to +20 dB** against the voice, then in most cases an
  ordinary suppressor. The narrower chain did much less harm to deep voices than a real webcam does (right pitch from the present worker in 66 % against 24 %; the shared chain 53 %, its worst half 23 %; 14 men). The webcam simulation stays a test.
- **Rounds:** round 1 as above; round 2 at most two networks; both at 12,000 steps. Then one final run of the winner with the same recipe: at most 24,000 steps, or 40,000 if Q on the development sets still fell by more than 2 % over the last quarter of
  the 24,000. No second seed. (A step takes about 0.5 s and two studies share one card.)
- **Added to the binding guards**, women and men each:
  - 12, single voices: no clean voice and no light voice at 12 dB is over 8 % wrong for more than 10 % of its shown time. The reason is that medians and group intervals do not see one or two ruined voices;
  - 13, place of ordinary men: of the 60 ordinary men of the earlier study at most 7 read more than a third of the way from the typical man to the typical woman without being dimmed (T2: 7; target 4);
  - 14, cold start: after the first second of voice the error is at most 3 % rms;
  - 15, real changes: EARS and the teachers in the right direction for women and for men, rank correlation with the measured formants not under T2's (.90 / .82).
- **Success also needs:** Q under the shipped line's, for women and for men, on the streams where it was run; and on **40 people of EARS who were never used** (closed until the confirmation, drawn by a fixed seed) a rank correlation with their measured
  formant changes above T2's and above the shipped line's in the pooled set, with neither sex under T2. This partly closes the gap named in section 3: most of the confirmation is built with this study's own simulators, which T2 never met.
- **If only the stated error is off** on the confirmation sets, its constants may be refitted once on the held-out readers, and the note says so.

## 13. Baselines on the development sets (2026-12-21, before any network of this study was scored)

The sets of section 3 are built (seed 20261221; `scripts/resonance/net-bench/make.py`, 50 h of sound with the long clean readings) and the lines of today are scored on them by the program that will score the networks
(`bench.py`). The app's gate is the real voice detector; the shipped line is the real resonance worker behind the real pitch worker, on a fixed half of the live and background voices. T2 is divided by its own
response .9064 as in section 1. `*` = outside the limit.

| women / men, percent of formant change | T2 | T2 with its slow correction | shipped line |
|---|---|---|---|
| voices of the live set | 24 / 24 | 12 / 12 | 12 / 12 |
| **Q** | 5.49 / 5.28 | 6.78 / 6.37 | 9.47 / 9.04 |
| ... 90 % interval | 5.16 to 5.79 / 4.99 to 5.58 | 5.83 to 7.66 / 5.73 to 7.13 | 8.67 to 10.39 / 8.53 to 9.59 |
| Q against T2 on the same voices | | x 1.21 / 1.20 | x 1.69 / 1.70 |
| ... everyday | 4.78 / 3.93 | 7.02 / 6.29 | 9.86 / 9.10 |
| ... voice | 4.34 / 3.95 | 5.83 / 5.00 | 8.69 / 7.67 |
| ... damage | 6.81 / 6.26 | 7.58 / 7.25 | 9.88 / 10 |
| ... light | 5.72 / 6.42 | 6.57 / 6.72 | 9.39 / 8.87 |
| 1: response, clean, median (.90-1.10) | 1.03 / 1.04 | 0.95 / 0.97 | 0.55 / 0.55 * |
| 1: response, everyday, median (.85-1.15) | 1.02 / 1.03 | 0.92 / 0.91 | 0.36 / 0.37 * |
| 1: response, everyday, second-lowest voice (>= .60) | 0.77 / 0.89 | 0.82 / 0.63 | 0.06 / 0.15 * |
| 1: response, voice, median (.85-1.15) | 0.97 / 1.06 | 0.93 / 1.00 | 0.47 / 0.57 * |
| 1: response, voice, second-lowest voice (>= .60) | 0.78 / 0.85 | 0.74 / 0.82 | -0.24 / 0.22 * |
| 1: response, damage, median (.85-1.15) | 0.83 / 0.86 * | 0.85 / 0.83 * | 0.13 / 0.14 * |
| 1: response, damage, second-lowest voice (>= .60) | 0.39 / 0.57 * | 0.45 / 0.54 * | -0.07 / -0.04 * |
| 1: response, light, median (.85-1.15) | 0.90 / 1.00 | 0.76 / 0.95 * | 0.22 / 0.44 * |
| 1: response, light, second-lowest voice (>= .60) | 0.59 / 0.82 * | 0.61 / 0.67 | -0.05 / -0.05 * |
| 2: halfway, clean (s) (<= 1.3) | 1.32 / 1.36 * | 1.22 / 1.26 | 3.80 / 3.40 * |
| 2: 90 %, clean (s) (<= 2.6) | 2.62 / 3.00 * | 2.16 / 2.52 | - / - * |
| 2: halfway, everyday (s) (<= 1.5) | 1.34 / 1.36 | 1.22 / 1.12 | 3.80 / 3.60 * |
| 2: 90 %, everyday (s) (<= 3.0) | 2.64 / 2.94 | 2.36 / 2.12 | - / - * |
| 2: halfway, voice (s) (<= 2.0) | 1.30 / 1.36 | 1.22 / 1.26 | 3.60 / 3.60 * |
| 2: 90 %, voice (s) (<= 4.0) | 2.56 / 2.98 | 2.24 / 2.62 | - / - * |
| 2: halfway, damage (s) (<= 2.0) | 1.28 / 1.54 | 1.06 / 1.38 | 3.20 / 2.60 * |
| 2: 90 %, damage (s) (<= 4.0) | 2.78 / 3.02 | 1.82 / 2.88 | - / 4.00 * |
| 2: halfway, light (s) (<= 2.0) | 1.38 / 1.40 | 1.24 / 1.24 | 4.40 / 3.80 * |
| 2: 90 %, light (s) (<= 4.0) | 3.20 / 2.72 | 2.52 / 2.14 | - / - * |
| 3: wobble, 90 s unchanged (<= 1.7 / 1.9) | 1.77 / 1.78 * | 1.79 / 1.75 * | 2.06 / 2.09 * |
| 4: pitch 100 to 230 Hz, clean (+/-2) | -1.29 / -0.03 | - | - |
| 4: pitch 100 to 230 Hz, light12 (+/-3) | 0.26 / 5.15 * | - | - |
| 4: pitch 100 to 230 Hz, light6 (+/-3) | 1.09 / 5.47 * | - | - |
| 4: pitch 100 to 230 Hz, light0 (+/-3) | 1.65 / 5.65 * | - | - |
| 4: pitch 100 to 230 Hz, webcam (+/-3) | 0.33 / -0.70 | - | - |
| 4: pitch 100 to 230 Hz, codec (+/-3) | 1.50 / 2.65 | - | - |
| 4: pitch-only switch (+/-2) | -0.17 / -0.23 | -0.34 / -0.22 | 0.35 / 0.22 |
| 5: background, everyday sounds, median (<= 1) | 0.89 / 0.83 | 0.85 / 0.77 | 0.38 / 0.38 |
| 5: background, everyday sounds, 9 of 10 (<= 3) | 11 / 6.66 * | 18 / 6.27 * | 1.47 / 1.74 |
| 5: background, another voice, median (<= 2) | 10 / 16 * | 13 / 16 * | 8.09 / 20 * |
| 7: confidently wrong, everyday (% of shown) (<= 3) | 14 / 5.92 * | 40 / 33 * | 60 / 55 * |
| 7: confidently wrong, voice (% of shown) (<= 3) | 10 / 6.77 * | 27 / 20 * | 48 / 41 * |
| 7: confidently wrong, damage (% of shown) (<= 6) | 31 / 30 * | 44 / 46 * | 64 / 71 * |
| 7: confidently wrong, light (% of shown) (<= 3) | 27 / 43 * | 35 / 35 * | 64 / 56 * |
| 9: F1 alone, voices (0.15 +/-.08) | 0.31 / 0.23 * | - | - |
| 9: F1 alone, rebuilt (0.15 +/-.08) | 0.17 / 0.17 | - | - |
| 9: F2 alone, voices (0.25 +/-.08) | 0.25 / 0.25 | - | - |
| 9: F2 alone, rebuilt (0.25 +/-.08) | 0.19 / 0.21 | - | - |
| 9: F3 alone, voices (0.30 +/-.08) | 0.37 / 0.33 | - | - |
| 9: F3 alone, rebuilt (0.30 +/-.08) | 0.30 / 0.34 | - | - |
| 9: F4 alone, voices (0.30 +/-.08) | 0.24 / 0.17 * | - | - |
| 9: F4 alone, rebuilt (0.30 +/-.08) | 0.32 / 0.28 | - | - |
| 10: place error, Hillenbrand speakers (SD) (<= 2.2) | 2.00 | - | - |
| 10: place, correlation within a sex (>= .85) | 0.87 / 0.85 | - | - |
| 10: women above men, dev (AUC) (>= .97) | 0.97 | 0.99 | 0.99 |
| 10: women above men, conf (AUC) (>= .97) | 1.00 | 0.99 | 0.92 * |
| 10: women above men, EARS (AUC) (>= .97) | 0.99 | 0.99 | 0.99 |
| 12: single voices over 8 % wrong in > 10 % of shown time, clean and light 12 dB (none) | 13 / 17 * | 8 / 9 * | 17 / 18 * |
| 13: ordinary men over a third of the way to women (of 60) (<= 7) | 7 | 5 | - |
| 14: first voice, error after 1 s (rms) (<= 3) | 2.79 / 2.56 | - | - |
| 15: EARS, high voice (> 0) | 3.78 / 2.90 | 3.66 / 6.81 | 3.62 / 8.53 |
| 15: EARS, low voice (< 0) | -3.39 / -4.17 | -4.04 / -5.64 | -3.68 / -5.48 |
| 15: teachers, low to high resonance (> 0) | 25 | 27 | 24 |
| 15: EARS, rank correlation (not under T2) | 0.83 | 0.78 * | 0.73 * |
| 15: teachers, rank correlation (not under T2) | 0.92 | 0.90 * | 0.84 * |
| teachers, pairs in the right order (%) | 96 | 95 | 94 |
| only the voice changes by +/-12 %, both kept apart from the background (%) | 107 / 108 | - | - |
| only the background changes (%) | 0.17 / 0.47 | - | - |

**The program was checked like this.** T2's readings equal those of the diagnosis stream by stream (80 steady readers, 160 EARS streams, 79 teacher clips: largest difference 0.02 %;
933 Hillenbrand vowels: 0.16 %); its women-above-men numbers on the earlier study's readers, the teachers' order (96 %, there 95 %) and the seven of 60 ordinary men are the published ones; on the review's old live program its Q is 5.87 / 4.85 (published 5.9 / 4.9). The voice detector run alone gives the app's gate of the whole chain in all but 19 of 698,000 steps.
Made-up lines through the same table, each once with the error it claims and once with error constants fitted to it as to a network:

| line | Q as claimed | Q fitted | guards broken (as claimed) |
|---|---|---|---|
| always the same value | 6.47 / 6.44 | 8.00 / 8.00 | 1, 2, 6, 7, 9, 10, 12, 13, 15 |
| never sure, nothing shown (T2's values underneath) | 8.00 / 8.00 | 5.84 / 5.18 | 1-10, 14, 15 |
| place learned from pitch alone | 6.91 / 6.79 | 8.00 / 8.00 | 1, 2, 4, 6, 7, 9, 10, 12, 13, 15 |
| changes learned from spectral tilt alone | 12 / 11 | 8.00 / 8.00 | all but 8 and 11 |
| the right place, never moves | 6.47 / 6.44 | 8.00 / 8.00 | 1, 2, 6, 7, 9, 12 |
| half of every change | 3.97 / 3.84 | 3.78 / 3.70 | 1, 6, 7, 9 (fitted: 1, 9) |
| ideal, 0.2 s late | 2.72 / 2.46 | 2.30 / 2.13 | none |

**What the baselines change in reading the rules** (no limit is moved):

- **"Q under the shipped line's" (section 12) asks for nothing:** the shipped line stands at 9.47 / 9.04, and a line that never shows anything scores 8.00. T2 is the line to beat.
- **T2's slow correction toward the shipped line makes it worse on this program** (Q x 1.21 / 1.20 on the same voices), in every group: up to half of the way to a line that is further off. The test page shows T2 with this correction today.
- **T2 reads about 6 % too large because of the divisor:** .9064 was the response to "24 %", but x 1.12 against / 1.12 is 22.7 % in ln. With .9597 its Q would be 5.33 / 5.10 instead of 5.49 / 5.28. The factors .8, .85 and .95 of section 8 stay on
  the numbers with .9064; a success by less than 3 % must be called marginal.
- **Guard 15:** T2's rank correlations on this program are 0.83 (EARS) and 0.92 (teachers), not the .90 / .82 of section 12. With the earlier study's measure (mean of F1-F3) they are 0.83 and 0.87 (published there: .82 and .86). The guard compares with the numbers of this program.
- **Guard 5, another voice:** at 12 dB under the user it passes the app's level rule, and every line of today is taken over by it (8-20 % in 6 s). Asking for a pitch as well, as
  the test page does today, does not help against a voice (10 / 16); against everyday sounds it does: median 0.32 / 0.21 instead of 0.89 / 0.83, nine of ten 7.80 / 3.96 instead of 11 / 6.66.

## 14. Amendment 2, the same evening (before any network of this study was scored on the bench)

The first training of round 1 was stopped at step 2,961 of 12,000 and thrown away: **the readers' constants of section 6 could not do their work.** Each started at 0.7 x the measured place and then moved by
.05 x .16 = 0.8 % of the difference per appearance, with 32-118 appearances per reader (5th and 95th percentile) in 12,000 steps. The start is far too narrow: women and men of LibriSpeech lay 8.6 % apart in the labels (8.9 % at step 2,961), measured they
lie 12.3 % apart, in T2's own free constants 15.6 %. The same formant difference was therefore labelled 1.0 when it was a move and about 0.6 when it was another reader, and a network has to answer with something in between: with
constants stuck at .57 of the true spread the best straight line answers a move with .83 of its size. The half-trained networks read 80 readers not used in training 13.4 and 12.4 % apart (T2 16.3) and answered 12 % steps with .56-.83.
That look at the steady set (80 readers, clean) is the only bench material seen so far; no score was made.

- **Start:** the measured place itself (T2's constants on it: slope .96, r .87, 1,172 readers). Still never by sex or pitch.
- **Speed:** a share of .3 x .05^2 / (V + .05^2) of the difference per appearance (V = the network's stated variance), from step 1,000 on, in full from step 3,000. The weak pull to the measured place stays (.5 % per appearance).
- Nothing else in the recipe changes. The sound of two steps is now made in one go, which is a matter of speed only.

## 15. Amendment 3, late the same evening (after round 1 was scored, before any network of round 2 was trained or scored)

**Round 1** (12,000 steps each, women / men, the plan's own readout, half-life .3 and .45 s): Q 5.23 / 4.68 with the level input, 5.23 / 4.66 with the noise floor input (T2 5.49 / 5.28; shipped line 9.47 / 9.04). Both break 9 of the 15 guards. The input makes no difference, so the simpler one, the level, stays.
What they get wrong, and why:

1. **Every change is read too small** (clean .84 / .85 of its size, light voices .61-.8; guard 1; it also costs guards 9, 10 and 12). Cause: the loss. The best answer to a sound that shows the place only roughly is an answer drawn towards the middle, and the readers' constants, which learn from the answers, then follow it: women and men lay
   9.1 % apart in the labels at the start, 8.5 at step 4,000, 9.0 at the end, where the voices lie 12.3 (measured) to 15.6 % (T2) apart. A toy problem with right values spread by 14 % shows both halves: constants end at .81 of their size, clean answers at .93, noisy ones at .63.
   **Cure:** the network is asked for what the sound says, and the drawing towards the middle is done inside the loss, where it belongs: with V the stated variance and P = 14 % the spread of all right values, the loss compares the label with q x (answer), q = 1 / (1 + V / P^2), at a variance of q V.
   In the toy problem the constants then end at .99, clean and noisy answers at .99-1.02, and the stated error is the real one. The answers become wider in noise, and Q is expected to pay for it (round 1's answers simply enlarged by 1.18: Q + 4 %): guard 1 is worth that, because a reading that shows two thirds of a change is not one to trust.
2. **Fast and still at once** is not possible with one average: at .3 s round 1 is fast (halfway in 1.0 s) and too restless (2.30 / 2.15 %, guard 3), at the half-life that is still enough it is too slow. **The readout changes for networks of this study:** two averages of the same answers, one with half-life H, one with H / 5. The line shows the slow one and goes over to the
   fast one as far as they disagree by more than their stated errors allow: not at all up to 0.5 times the root of both error variances, wholly from 1.5 times. H is chosen from .75, 1, 1.5, 2, 2.5 and 3 s by the rule of section 4 (lowest Q among those that keep guards 2 and 3), the error constants are fitted as before. On round 1: halfway 1.14 / 1.18 s, wobble 1.68 / 1.64, Q 5.36 / 4.66
   (guards 2 and 3 hold, 8 guards broken). T2 with the same readout: Q 5.52 / 5.27, wobble 1.48 / 1.37, so it is no advantage over T2 that decides anything; T2's column keeps the readout it has. Other thresholds (.25-1, .3-1.2) were worse in both.
3. **Damage and light voices** hold most of the rest: about half of Q^2 there comes from moments not shown, 25-30 % of the time in damage. Women's light voices are read worse than by T2 (6.0 against 5.7).
4. **Another voice in a pause** (guard 5) cannot be cured by any of these networks: after three seconds the level channel has forgotten the user. It is a matter for the app's gate.

Two networks averaged gave no lower Q (5.23 / 4.62; their wobble is .91 the same), so neither a second seed nor a larger network is the way.

**Round 2** (12,000 steps, level input, same batches where the sound is the same):

- **N2a:** the cure of point 1 alone.
- **N2b:** the same, with damage in 65 instead of 45 % of the items, twice the light and breathy voices, and the likelihood weighted three times.

The final run takes the recipe of the one the rule of section 7 picks. If neither has a lower Q than round 1 but one breaks fewer guards, that rule also decides (a network that breaks a guard cannot be chosen; if all do, the fewest broken guards).

## 16. Amendment 4, 2026-12-22, 12:30 AM (before any network of round 2 was scored)

**Round 2's first try was stopped at step 4,802 of 12,000 and thrown away: the loss of section 15 had a way out.** N2b's reading broke away at about step 3,400 (error of the 0.7 s average 199 %) and from step 4,000 on the network said "I know nothing" to everything (every information output at its lower limit, response .01):
with the drawing towards the middle inside the loss, a network that states an endless error is simply given the middle as its answer, nothing in the loss pulls it back, and where a sound says nothing its value could drift anywhere. N2a had not broken, but read moves of unseen men 1.34 times too large, with a stated error far too large: a too large
variance and a too large value hide each other in the robust term, and only the lightly weighted likelihood told them apart. Nothing but the training log was looked at.

The change, tried on the toy problem first (eight forms; the one taken gives constants .90-.97 of their size, responses .97-1.00 with true stated errors at noise up to 6 %, and comes back when it is thrown into "I know nothing"; the first form stays there, and one form ran away):

- the robust term takes the caution q as given and teaches the value only; the variance is taught by the likelihood;
- a tenth of both terms is counted on the plain reading, without the caution;
- the value is limited to +/-.6 (the largest right value is about .45), and an output at a limit still gets the gradient that leads back.

Networks, recipes and steps of round 2 stay as in section 15; both start again from zero.

## 17. Amendment 5, 2026-12-22, 3:05 AM (after round 2 was scored with the readout of section 15, before the scoring that chooses)

**Round 2 with the readout of section 15** (women / men): N2a Q 6.32 / 5.54, 8 guards broken; N2b 6.11 / 5.26, 9 guards broken (round 1's N1 5.36 / 4.66, 8 broken; T2 5.49 / 5.28). The cure of the size works (held-out readers, exact +/-12 %: 1.02 / 1.02 and 1.00 / 1.03 of a change is read, N1 .83 / .89),
but Q is worse. The error while shown is the same as N1's (settled 3.0-3.3 % for clean women, moving 5.7-5.8 against 5.2); nearly all of the loss is **time not shown** (women, everyday sound: 78 and 80 % shown, N1 94): a full-size reading of a weak sound has a larger true error, its stated error passes the
5 % limit more often, and a hidden moment costs about 70, a shown one with a stated error of 5-6 % about 30. Part of it is the readout's fault:

- the evidence part of the error was fitted on moments from 0.5 s after a change on, so the lag after a change went into it: settled, the stated error was 10-25 % too large for all four networks;
- the test for "the two averages disagree" used the network's own scale of its error, which differs between networks (the lasting part does not even belong into a difference of two averages).

**The readout is changed once more, the same for every network of this study,** tried on the saved answers of all four (three to four thresholds, four half-lives, held against followed value; best mean over the networks taken, not each one's own):

1. **Gain:** the answers are divided by the network's own response to exact +/-12 % moves of 48 clean readers kept out of training (one number per network, mean of women and men; T2 has always had this).
2. **Disagreement** of the two averages is measured in the errors of that difference on unchanged stretches of the held-out readers (d1 / K' + d2 B' / K'), the line starts to go over at 1 and has gone over at 3 of them.
3. **Constants:** c1, c2 on settled moments (over 3 s after a change), then c3 from 0.5 s on.

Everything else stays: hide above 5 %, show again at 4.3, the held value and its cost, the choice of the half-life, the guards, the rule of section 7. All four networks are scored again with it, and the rule is applied to those four tables.
**Beside it, for information only:** Q if the dimmed value went on moving while hidden instead of standing still. It is lower by .3-.4 for women and .2 for men in every network, a matter of the display, not of the network.

## 18. Amendment 6, 2026-12-22, 5:51 AM: how the confirmation is done (written before any confirmation set was built or any network heard one)

**Frozen** with commit d7b3d03: network N3 as exported (int8, sha256 `efc1178609ff0fde0ac3b0766cb26b2af6f17cb0dacdb9817d6872977d2265a0`), the readout of section 17 (`readout.py`, version 8) with slow half-life 1.5 s, and its constants: gain .95629, d .0026323 / .27747,
c 6.1453 / .95543 / 1.35, k 0 / .54660, nothing hidden for the first second, place scale men -7.82, women +10.20. Nothing is fitted again, with the one exception of section 12. **N3 breaks 7 guards on the development sets, so the best outcome left to it is a partial success** (section 7); the confirmation is for information and is scored once.
Beside it, on the same streams: T2 at .6 s (its better form; divided by .9064, which decides; with .9597 for information), T2 with its slow correction and the shipped line S0 on a fixed half of the live voices (S0 also on EARS), and the line that knows only pitch.

**Sets** (seed 20261222, made by the development sets' own functions; new draws of steps, damage, rooms and creak). Rules use pitch, sex label and recording quality only.

1. **Common Voice archive 10:** accounts with clips in no other archive, at least 100 s after trimming (first written as 135 s: most accounts have 115-135 s, and only 33 voices would have been left; changed at 6:08 AM, before any network heard a set), a sex label, quality rules of the training selection. 48 voices, 12 per pitch group by seed, through the live program (first 40 s) and its 13 conditions + light -6 dB. The rest up to 90 s (60-100 s are there), unchanged, is the voice's clean place and
   its wobble (after 15 s). Built from the same voices, although section 3 does not ask for them: the start set (guard 14), the pitch set on 24 of them (guard 4), two readings (section 9), and 12 and 6 % steps after 24 s.
2. **ESC-50 fold 5** in the pauses of these 48 voices, three clips each, and another of the 48 voices at -12 and -6 dB; app's gate.
3. **NST:** all people of the archive's first part with at least 60 s of sentences recorded by both microphones (paired by file name). Place = the information-weighted mean of the whole reading, per microphone. Its stated error = sqrt(c1 / K + c2 B / K) with the sums over the whole reading; the two microphones' errors are added as squares.
4. **Saarbruecken, healthy:** 100 women and 100 men, 18 or older, by seed, one session each, with a, i, u at low, normal and high pitch. Reading = information-weighted mean of a vowel, averaged over the three vowels. Measured change = the plan's weights on the formants (Praat, middle half of the vowel, ceiling 5,500 / 5,000 Hz) minus what the same
   program reports when the low vowel is raised to the high one's pitch with its formants kept (section 3: "corrected for the measuring error that high pitch causes"). **Decides:** median over people of |read change - measured change| from low to high, at most 2 %. The signed median and T2 stand beside it. The pitch study has this set closed too: nothing about pitch is reported from it here.
5. **EARS, the 40 closed people:** normal, high, low, loud, measured and corrected exactly as for the development people, with the same calibration.

**What decides** (women and men each, unless it says otherwise):

| | success | partial success |
|---|---|---|
| Q | at most 4.3 and .80 x T2; under S0 | at most .90 x T2 |
| Q by group against T2 | damage, light .85; everyday, voice .95 | none over 1.00 |
| guards with data here: 1-4, 5, 6, 7, 8, 10 (women above men, AUC .97, archive 10, NST and EARS), 12, 14, 15 | all hold | 1, 6, 7 hold; nothing else worse than T2 beyond a guard |
| two real microphones | difference 2 % median, 4 % nine of ten; covered by the stated error in 60 % of people | - |
| low to high natural pitch | within 2 % (above) | - |
| EARS, closed people, rank correlation | above T2 and S0 pooled, neither sex under T2 | - |

Guard 12 on the live set's clean and light 12 dB streams. Guards 9, 11 and 13 have no data here.

**The place scale is made once more** from people no step of this study used: every other labelled account of archive 10 with at least 60 s, and the readers of LibriSpeech dev-other, test-other and test-clean (used by older studies of the shipped line only). Method of section 9.

**Attempts to break it** (reported, no bar decided a network here; written down before they are run): 16 of the 48 voices, 30 s each with the steps 0, +8, -8 % in drawn order, through level jumps, holes of digital silence, 44.1 kHz through the app's resampler, very quiet sound, clipping, telephone band, three masks over the mouth (as low-passes), a second person speaking at the same time,
music behind the voice, an echoing room; and real whisper (EARS, people already used), solo singing (vocadito), music alone. For each: error against stated error in shown moments (**"wrong without a warning" = the real error is more than 1.5 times the stated one, or over 3 % of the shown moments are more than 5 % and 2.5 stated errors off**), and the share shown.
A sample of the development scores is repeated with separately written code on the exported file in the app's kernel, and that kernel is tested for looking ahead.

## 19. Round 4, 2026-12-22, 10:46 AM: why the networks read pitch as size, and three networks to cure it (written before any of them was trained or scored)

N3 was the end of the study of sections 1-18 and did not pass. Voices from physical models of the vocal tract then showed a fault the bench had judged too mildly: with the same tract, N3 reads a voice at 230 Hz several percent higher than at 100 Hz. This tool is used by people who switch between a deep and a high voice, so that is its worst fault.
Numbers are women / men, percent of formant change per step from 100 to 230 Hz ("leak"), medians over voices.

### Cause

**1. The old pitch shows through.** The training draws the final pitch anew in 80 % of its rows, so pitch should tell nothing. But the pitch step (`sound.remake`) takes the envelope of the sound by linear prediction and puts it back over the new pitch, and that envelope follows the partials of the **old** pitch: a bump at the old pitch, a dip beside it.
Every row therefore still showed the pitch the voice had before, and that pitch goes with the right answer: r = +.59 with the measured places of the readers, +.76 with N3's own (their natural pitch, times the size move, which is made by reading the sound faster or slower and moves pitch and size together). The networks learned to read it as size.

**2. Rows that keep their pitch.** In the other 20 % the right answer (with N3's constants) rises by 25 % per 100 -> 230 Hz of the final pitch, r = .75. This is probably the tube's part of the leak, which goes with the final pitch.

The same voices, N3 (`pitchstep.py`'s test on the new physical set):

| only this differs | CHIMERA, 6 + 6 | diffTLM, 10 + 10 | tube, 5 + 5 | real readers, 28 + 28 (PSOLA) |
|---|---|---|---|---|
| the pitch, really | +6.3 / +5.6 | +2.4 / +1.0 | +3.8 / +5.6 | +2.2 / +2.3 |
| the OLD pitch, all remade to 150 Hz | **+5.6 / +3.8** | **+3.5 / +1.6** | +1.1 / +.6 | **+1.7 / +2.3** |
| the FINAL pitch, each voice remade up and down by .45 in ln | +.4 / +1.3 | -1.0 / -.7 | **+2.6 / +2.7** | +.2 / +.4 |
| the OLD pitch, with the new pitch step | +1.6 / +.9 | +1.9 / +.3 | +.7 / -1.1 | |
| the FINAL pitch, with the new pitch step | +2.5 / +1.9 | 0 / 0 | +1.7 / +3.0 | |

T2 reads the old pitch as well (+3.2 / +4.0, +3.0 / +1.9, tube +1.5 / -.5) and the final pitch the other way round (-.1 / -2.5, -1.4 / -1.1, -.7 / -2.5); the two partly cancel. **T2 leaks less by accident**, so its recipe is no cure, nor is a mean of T2 and N3.

**What makes it worse.** The leak is there in N1 and grows with the caution in the loss (N2a) and with the length of the training (N3). The readers' constants grow with it, because they follow the network's own reading: within women and within men, a constant rises by +2.2 / +5.7 % per 100 -> 230 Hz of the reader's own pitch when measured, +5.1 / +7.7 in N1, +7.5 / +10.7 in N2a, +8.8 / +11.5 in N3 (4,959 readers).
So the reading teaches the labels and the labels teach the reading. (That this loop is what makes the leak grow is likely, not shown.)

**What it is not.**

- The label. On 252 voices of the tube the old pitch step keeps the formants of running speech within -1.6 to +1.0 % and of held vowels within -3.4 to +1.8 % of a physical voice at the new pitch.
  The new step on the new set (medians, women / men; the distance also counts tilt and breath): plain tube 0 to +.2 / -.4 to +.2, breathy tube -1.6 up and +1.8 / +1.7 down, CHIMERA -.7 / -.5 up and +1.4 / +1.6 down, breathy -1.3 / -1.1 and +1.9 / +1.9. PSOLA is no better. **So about 1 % of leak may remain in any network taught only by remade voices.**
- The voice source: a source that changes with pitch as folds do, or the same pulse at every pitch, +6.5 against +6.3.
- Hearing that a sound was remade: natural voices minus the same voices remade there and back have no slope on pitch (+.05 for N3, 136 readers).
- Caution. The leak does not grow with the stated error: CHIMERA (first look, 4 + 4 voices) women 6.5 clean, 5.9 with noise 5 dB under the voice, 7.4 at 0 dB; men 5.6, 2.8, 3.0. It is a cue taken for evidence.
- The upper bands. Giving the low voice the high voice's bands under 400 Hz makes more than half of it (+3.2 of +5.6), under 250 Hz nothing.

**/u/ and /i/ too high: the same fault.** Where F1 lies at the pitch, the partials say little about F1 and the trace says much. Held vowels of the tube, 100 to 230 Hz: N3 /i/ +39 / +29, /u/ +24 / +31 (17 and 14.5 cm), the others +2 to +8, one +23. On the 200 people of section 18's vowel set, read minus measured on /u/: T2 -.1 / +1.0, N1 +3.4 / +3.4, N2a +6.9 / +6.3, N2b +14.1 / +5.2, N3 +9.9 / +8.9,
the same steps of the recipe; and it grows with the size of the person's own pitch step (+34 / +37 % per 100 -> 230 Hz).

**Changes read too small: two causes.** Live set, clean, N3: .86 / .92 as shown, .93 / .96 without the readout's lag. What then remains is lowered formants that are not believed: steps up 1.01 / .98, steps down .88 / .96 (light voices .79 / .88, damaged ones .82 / .83, up about 1.0). A high voice whose formants fall contradicts the trace. T2: 1.03 / 1.04 shown, 1.06 / 1.06 without lag.

### Two tests that stay

- **`physical.py`**: voices with an exactly known tract from three makers (tube, CHIMERA, diffTLM; all MIT, made on demand, nothing copied here). Development: 5 + 5 tubes and 6 + 6 CHIMERA bodies, each plain and breathy, and 10 + 10 readers (LibriSpeech dev-clean, in no training) through diffTLM; the same words at 80, 100, 140, 190, 230 and 270 Hz, and 5 and 10 % larger and smaller at 100 and at 230 Hz; the tube also holds i e a o u.
  Bodies for confirmation have other seeds, texts and readers and are closed. Bodies for training are drawn away from every test body. **The tube and diffTLM are never trained on.** The networks so far:

| women / men | leak, tube | leak, CHIMERA | leak, diffTLM | share of a size step, tube | CHIMERA | diffTLM | held /i/, tube, 100 -> 230 | held /u/ |
|---|---|---|---|---|---|---|---|---|
| T2 | -2.4 / -3.4 | +3.4 / +.3 | +1.8 / +.4 | .95 / .97 | .94 / 1.10 | .93 / 1.01 | +12 / +25 | +3 / 0 |
| N1 | +1.2 / +1.2 | +2.6 / +2.2 | +1.3 / +.5 | .80 / 1.04 | .81 / 1.03 | .90 / .94 | +14 / +13 | +16 / +13 |
| N1f | -.3 / +.4 | +2.6 / +3.1 | +1.0 / +.7 | .85 / .94 | .87 / .98 | .92 / .93 | +6 / +22 | +12 / +11 |
| N2a (N1 + caution) | +2.2 / +3.7 | +5.7 / +4.9 | +2.0 / +.8 | .86 / .99 | .86 / 1.03 | .92 / .93 | +5 / +30 | +18 / +15 |
| N2b | +1.7 / +1.8 | +4.3 / +4.0 | +1.9 / +.6 | .89 / .95 | .86 / 1.01 | .93 / .92 | +25 / +42 | +20 / +23 |
| N3 (N2b, twice as long) | +3.0 / +4.6 | +6.5 / +6.1 | +2.4 / +1.0 | .85 / 1.05 | .92 / 1.05 | .90 / .92 | +32 / +44 | +31 / +23 |

(The leak of N3's worst body: +3.4 / +5.2, +7.6 / +8.7, +5.5 / +3.6. N3's diffTLM women read .898 of a step.)

- **`listeners.py`**: rank correlation between the reading and what eight trained listeners call dark or bright (DreamVoiceDB, ratings only), pitch taken out, 387 women and 403 men: N3 .50 / .55, T2 .49 / .56. (These readers' sound, not the ratings, was in every training.)

### Cure

1. **A pitch step without the trace** (`pitchstep.py`): the envelope is smoothed over exactly one period of the old pitch, as CheapTrick does (within .55 dB rms of WORLD's own envelope, and fast enough on the card). The table above shows that most of the trace is gone, not all of it.
2. **Size moves that balance pitch.** With L = ln(reader's pitch) - 5.04: s = -.35 L +/- .20 (even; between -.33 and +.40, so that the band emptied by a slower reading stays above the network's 5.6 kHz) in the rows whose pitch is drawn anew, s = -.20 L +/- .06 in those that keep their own. So a deep voice is mostly made smaller and a high one larger than it was,
   and whatever is left of the old pitch says nothing: r between the right value and the pitch before the step -.10 with measured constants, -.05 with N1's, +.13 with N3's (now +.59, +.67, +.76). Rows that keep their pitch: 10 instead of 20 %.
3. **Constants start again at the measured places**, not at N3's, and may follow the reading as before. The training log gets the two correlations, the slope of the constants on pitch within women and within men (N1 ended at +5.1 / +7.7, N3 at +8.8 / +11.5) and the leak between two remade pitches of unseen readers.

### Networks, at most three

Size, input, loss (sections 15 and 16), damage 65 %, light and breathy voices twice, likelihood x 3, 24,000 steps of 48 x 8 s, from zero, one seed: N3's recipe. Judged at the end of the training.

- **P1:** N3's recipe with cure 1-3. Nothing else, so it says whether the cause above is the whole cause: until then that is shown only by swapping pitches in finished sounds.
- **P2:** P1 and two more things. **Pairs:** in half of the pairs of versions the second one is the same passage with the same moves and another final pitch, and the loss gets a term on (reading 1 - reading 2) - (label 1 - label 2) of the 3 s averages, robust and measured in the two stated errors, weight 1: a reader's constant drops out of it, so pitch and the size of a change are taught without
  the constants. **Exact voices:** 15 % of the rows are CHIMERA training bodies (32 + 32, plain to breathy, 75-330 Hz drawn without regard to the body, texts of LibriSpeech), right value = the engine's own resonances plus one constant for all of them.
- **P3:** decided by what is left, one change to the better of the two, the first of these that applies: a leak over the limit on the tube or on diffTLM: no rows with their own pitch, and pairs in all rows; a response under the limit: twice the weight of the pairs, formants' own moves 1.5 times as large; all limits held but Q worse than N3's: 12,000 more steps from its end at a tenth of the first rate; everything held: no P3.

Not taken, and why: *more training of N3*: it starts with the habit and with constants inflated by it, and 24,000 steps from zero cost two hours. *T2's recipe with N3's loss; a pupil of T2 and N3:* T2's freedom from the leak is two errors that cancel. *Pairs at two pitches with the old pitch step:* both would carry the same trace. *Tube or diffTLM voices in training:* then no maker would be left that no network has met.
*Another person's voice in a pause* (15 %) is not treated: these networks forget the user after about 1.5 s, and it is a matter of the app's gate.

### Limits on the development sets (women and men each)

| | limit | N3 | T2 |
|---|---|---|---|
| A1 leak on each of the three makers, 100 -> 230 Hz, median over bodies | +/-2 % | broken but for diffTLM men | broken: tube, CHIMERA women |
| A2 leak on the bench's pitch set, clean; light 12 dB | +/-2; +/-3 | +1.8 / +2.5; +1.7 / +3.9 | -1.3 / 0; +.3 / +5.2 |
| B1 share of a 5-10 % size step that is read, each maker, median | .90-1.10 | broken: women, tube and diffTLM | kept but for CHIMERA men (1.103) |
| B2 response, live set, as shown: clean; damage and light, medians | .90-1.10; at least .85 | .86 / .92; .83 / .84, .77 / .90 | 1.03 / 1.04; .83 / .86, .90 / 1.00 |
| C1 every guard of section 5 (with 12-15) that N3 keeps on the development sets stays kept: 2, 3, 6, 7, 10, 11, 13, 14 and the parts of 1, 5, 8, 9, 15 it keeps | as there | kept | |
| C2 Q, not above N3's (differences under .15 count as equal) | 5.42 / 4.78 | | 5.49 / 5.28 |
| D1 /u/ and /i/ of the 200 people of section 18 (spent, so a development set now): read minus measured, median | +/-4 % | +9.9 / +8.9, +2.7 / +2.0 | -.1 / +1.0, +1.3 / -1.4 |
| D2 dark-bright, pitch taken out: not more than .02 under N3 | .48 / .53 | .50 / .55 | .49 / .56 |
| E cost | 25 ms per second | 21.6 | 12.1 |

Reported without a limit: the leak from 80 to 230 Hz, the worst body, steps up and down apart, the slope over bodies, breathy against plain, held vowels of the tube, the old-pitch test of `pitchstep.py`, another voice in a pause, EARS (people used before), the alarm on private recordings (outside this repository).

**Readout:** as frozen (section 17), constants fitted anew for each network. The slow half-life is chosen as before (lowest Q among those that keep guards 2 and 3); among half-lives whose Q differs by less than .15 the one with a clean response of .90 or more is taken, the shorter one if several have it.

**Choice, on the development sets only,** in this order: networks that keep A1, then those that keep B2, then the fewest other broken lines (a line broken for one sex is broken), then the lower Q (larger of the two sexes), under .15 apart the smaller largest leak. A line is judged on its point value; the 90 % interval over bodies or voices is given beside it (with 5 or 6 bodies it is about +/-1 %).
CHIMERA counts for less in a network that trained on it: if P2 keeps A1 there and not on the tube or on diffTLM, A1 is broken. If no network keeps A1 for both sexes, none goes to confirmation and the test line stays as it is. Every look at the bench is counted in the note.

### Confirmation, once, after network, readout and constants are frozen by a commit

N3's closed people are spent. New ones, opened only then:

1. **Common Voice 22 English, archive 9** (1.6 GB, never fetched): in the metadata 217 men and 108 women with a sex label, at least 110 s, and no clip in any other archive. 24 + 24 by pitch group and seed through the live program, the pitch, pairs, start and background sets, as in section 18; if fewer than 12 women of a pitch group pass the quality rules, archive 8 (290 / 109) fills up.
2. **Physical voices, closed bodies:** `physical.py --part=confirm` (5 + 5 tubes, 6 + 6 CHIMERA bodies, other texts), and diffTLM with 10 + 10 other people of archive 9.
3. **Saarbruecken:** 100 + 100 of the 308 women and 154 men not used in section 18 (18 or older, all nine vowels).
4. The two-microphone set has no fresh people (all three parts of the archive hold the same 77); it is repeated and marked as used. EARS: no fresh people that may be opened; the 40 are repeated and marked as used.

Beside it on the same streams: N3, T2 and, on its half, the shipped line.

**Passed** = for women and for men: A1 on all three makers, A2, B1, B2, D1 on the fresh people, guards 2, 3, 6, 7, 10 and 14, and Q at most N3's on the same streams (upper end of the 90 % interval of the ratio at most 1.05). **Then it may replace the network of the test line.** Passed but for one line that is missed by less than a fifth of its limit: a partial success, named as such; whether it is used is then a decision of its own.
Anything else: failed, and the note says which line. The plan's old goal (Q 4.3) stays unmet and is reported beside it.

### What this cannot show

- Three models of a tract are not people: the tract does not change its posture with pitch, and all speak English. A person who raises the pitch often raises the larynx too; that is a real change of size and must be read (the vowel set and EARS measure it).
- Breathiness has two steps, in two of the three makers.
- A leak of 2 % at 100 -> 230 Hz is still 40 % of the 5 % change the tool wants to show.

## 20. Amendment 7, 2026-12-22, 1:01 PM: section 19 after its review (before any network of round 4 was trained)

A review of section 19 continued N3 for 1,200 or 2,400 steps with one part of the cure changed at a time (one seed each, development sets only; these trials are not candidates). Where this section differs from section 19, this wins.

### The cause, corrected

Leak in percent per 100 -> 230 Hz with the same tract, women / men, medians; "readers" = 32 women and 32 men kept out of training, pitch moved by overlap-add at the pulses.

| continued from N3 | tube, 5 + 5 | CHIMERA, 6 + 6 | diffTLM, 10 + 10 | readers |
|---|---|---|---|---|
| N3 itself | +3.0 / +4.6 | +6.5 / +6.1 | +2.4 / +1.0 | +2.3 / +2.2 |
| old recipe, constants kept, 1,200 steps | +2.1 / +2.8 | +5.3 / +5.1 | +2.1 / +.9 | +1.8 / +1.9 |
| old recipe, **only the constants put back to the measured places**, 1,200 | +.4 / +.7 | +2.8 / +2.8 | +1.2 / +.5 | +.7 / +1.2 |
| section 19's cure, but N3's constants kept, 1,200 | +2.0 / +3.7 | +3.6 / +3.9 | +1.4 / +.6 | +.8 / +1.3 |
| section 19's cure, 1,200 | +.9 / +2.2 | +2.2 / +2.5 | +.8 / +.3 | +.5 / +.8 |
| section 19's cure, 2,400 | +1.0 / +2.4 | +2.4 / +2.6 | +.7 / +.3 | +.4 / +.7 |
| the same and the guard below, 2,400 | +.5 / +1.6 | +1.8 / +2.0 | +.7 / +.2 | +.2 / +.5 |

**The main cause is the loop between the network and the readers' constants.** A constant follows what the network reads, so the network's own pitch error goes into the labels and is taught back. Within a sex, constant = .. + a x measured place + b x ln pitch: b (percent per 100 -> 230 Hz) is 0 at the measured places, +8.1 / +13.2 in N3
(1,394 women, 3,405 men), of which noise in the measured places can explain at most +1.6 / +3.8. After section 19's reset it was back at +6.0 / +8.3 after 2,400 steps: a reset alone leaves the loop open.
The old pitch showing through the envelope is a real but smaller part: the ripple alone moves N3 by +.2 to +1.2 %, and the old pitch can hardly be read from training sound (R2 .20 clean, .04 with room and microphone, 960 rows). So "every remade row showed the old pitch and the networks learned to read it as size" in section 19 says too much.
The measured places are not to blame: the tracker behind them reads -1.1 to +1.3 % on the same voices with an unchanged tract.

### The review's points

| point | done |
|---|---|
| the constants loop stays open | **accepted.** `Places.guard`: after every step, within each sex, the part b x ln pitch is taken off the constants. a and b are printed every 500 steps |
| the planned log lines cannot see the fault | **accepted.** Every 2,000 steps the trainer reads voices whose pitch no training step has made: the physical development voices and the 32 + 32 readers (now a set of the bench, `physical.py readers`): leak and share of a 10 % size step, women and men |
| render buffer too short, "s = 0" rows, REMADE from the old step | **accepted.** Buffer 1.75 x N + 2112 (needed: 1.70 x N + 2048). No s = 0 rule. REMADE measured for the new step on 64 held-out readers with the formant tracker, final pitch x .5 to x 2: +.1 to +.8 %, mean +.55, slope -.2 per ln: now .0055. (The old step measures -.4 the same way, its label said +.6.) The moves of rows that keep their pitch stay within +/-.24, or a deep voice would run out of sound |
| shown response cannot reach .90 with this readout | **accepted.** An ideal line .2 s late reaches .91 / .94 at a slow half-life of 1.5 s and .89 / .92 at 2 s. The limits below judge the network without the lag, and the shown line against the ideal one. The lag is a task of its own |
| a deaf line passes the leak limits | **accepted.** Leak and share of a size step are printed and judged together |
| the pair term pulls on nothing | **accepted for pitch, kept for the size.** Two pitches made by the training's own step agree already. But the term also teaches the size of a move without the constants and without the drawing towards the middle, and that is what the response lacks (a move of F1-F4 alone is read by N3 as .95 / .88 of its size, one of the whole spectrum as 1.03 / 1.06). For pitch it now gets pairs whose pitch the engine made: the same CHIMERA body and text at two pitches |
| Praat is no truth for women's held /i/ and /u/ | **accepted.** D1 below |
| three changes at once, wrong cause in the text | **accepted**, corrected above; the trials are the evidence for each part |
| the balance is zero only for both sexes together | **accepted as a fact**, formula kept (balancing within each sex gave little leak but read only .77-.97 of a size step). r and slope are printed for all, women, men |
| pitch predicts men's measured places | **accepted**: guard 10 is also given with ln pitch taken out, beside a line made of pitch alone |
| 5-6 bodies are a coin toss near 2 % | **accepted**: 12 + 12 further tubes and 12 + 12 further CHIMERA bodies, plain, 100 and 230 Hz and 10 % steps, are added for the choice ("more"); the closed part gets 12 + 12 of each |
| start from N3, not from zero; one seed cannot separate two networks | **accepted**, networks below |
| the gain hides part of the response | **accepted**: gain with the pitch kept, women and men apart, is reported; more than .08 apart counts as a fault |
| CHIMERA in training gets learned by heart and is lost as a judge | **accepted**: every clip has its own body (600 bodies, two versions each, none near a test body), and for a network that trained on it CHIMERA only shows that the training worked. Tube, diffTLM and the readers judge it |
| the pitch finder is weak for deep voices | floor lowered from 60 to 45 Hz. **Leaving deep readers out of the pitch step is rejected:** given the reader's true median pitch as a hint, the finder differs from Praat by over 20 % just as often (11 % of the frames at 60-85 Hz, 9-10 % at 85-130, 6-10 % above; 40 readers per group), so these are the frames in which creak leaves the pitch open, not a weakness that grows in deep voices; and without the step just these readers would show their pitch |

### Networks

All continue from N3's averaged weights: constants back at the measured places and following at full speed from the first step, guard on, balanced moves, the new pitch step, 10 % of the rows with their own pitch; loss, damage, light voices as N3; first rate 5e-4 falling to a hundredth; 8,000 steps of 48 x 8 s; one seed. Judged at the end.

- **P1:** exactly this.
- **P2:** this and three things for the response and the last of the leak. **Pairs** (section 19's term, weight 1): in every step 6 pairs of rows are the same passage of the same reader with other moves and another pitch, 2 are the same exact body at two pitches; each row has its own room, microphone and damage. The formants' **own moves 1.5 times** as large.
  **Exact voices** in 15 % of the rows (75-330 Hz, right value = the engine's resonances plus one constant for all). Their source is changed like the readers', but not by creak.
- **P3**, at most one, by the first of these that applies to the better of the two: leak over the limit on tube, diffTLM or readers: exact voices in 25 % of the rows (added if it was P1); a share of a size step under the limit: twice the weight of the pairs (added if it was P1); all of that held, but Q above N3's or a kept guard lost: 8,000 more steps from its end, first rate 2e-4;
  a fault that none of these can cure: 24,000 steps from zero with the better recipe. Everything held: no P3.

A training is ended early if CHIMERA leaks over 4 % or the readers over 1.5 % at step 6,000. A higher training error than N3's is no reason to stop (the guard costs that: labels no longer agree with the network's habits).

### Limits (women and men each; development sets)

| | limit | N3 |
|---|---|---|
| A1 leak on tube, CHIMERA, diffTLM ("dev" and "more" together) | +/-2 %, median over bodies | broken |
| A1b leak on the readers | +/-1 % | +2.1 / +2.4 |
| A2 leak on the bench's pitch set, clean; light 12 dB | +/-2; +/-3 | broken for men |
| B1 share of a size step on each maker, at the network's own gain | .90-1.10 | broken: women on tube and diffTLM |
| B2 response on the live set **without the lag** (long readings of each state), clean: all; steps up, steps down apart | .90-1.10; .85-1.15 | .93 / .96; 1.01 / .98, .88 / .96 |
| B3 shown response, clean, against the ideal line at the same half-life | at least .92 of it | .94 / .97 at 1.5 s |
| C1 guards of section 5 that N3 keeps stay kept: 2, 3, 6, 7, 10, 11, 13, 14 and the parts of 5, 8, 9, 15 it keeps (guard 1: see B2, B3) | as there | |
| C2 Q not above N3's (under .15 counts as equal) | 5.42 / 4.78 | |
| D1 held /i/ and /u/ of the tube, 100 -> 230 Hz | at most half of N3's (+32 / +44, +31 / +23) | |
| ... of the 200 people of section 18: men, and women's /a/: read minus measured | +/-4 % | men /u/ +8.9 |
| ... women's /i/ and /u/ there (a comparison, the measure itself is off by 4-5 % there) | at most half of N3's (+2.7, +9.9) or within 4 % | |
| D2 dark-bright with pitch taken out | .48 / .53 | .50 / .55 |
| E cost | 25 ms per second | 21.6 |

**Choice:** first networks that keep A1 (without CHIMERA for one that trained on it), A1b and B1 together; among them the fewest other broken lines, then the lower Q (larger of the two sexes), under .15 apart the smaller largest leak. P2 counts as better than P1 for its leak only if it wins by more than 1 % on two makers.
If no network keeps A1, A1b and B1 for both sexes, the one with the fewest broken lines is named beside N3 and T2, and nothing goes to confirmation. N3, T2 and, where it can be run, the shipped line stand beside every table.

The confirmation of section 19 stays closed and as written, with 12 + 12 bodies for tube and CHIMERA.

## 21. Amendment 8, 2026-12-22, 5:50 PM: how round 4's networks are attacked (written before any of these sounds was made or heard by a network)

No network keeps A1, A1b and B1, so nothing goes to confirmation: **every closed set stays closed**, and nothing below is a confirmation. What is attacked is N3 and T2, and beside them P3 (named by the rule) and P1; the shipped line stands beside them where it can be run.
The question is no longer "which network keeps the most limits" but "what would somebody see who switches between two voices, and when is it wrong without saying so".

**Sounds** (own code, `breaking.py`; 8 women and 8 men each, the same voices in every case; women and men apart):

- *Tubes*, 8 + 8 new bodies that no step of this study has used, with a source of their own (LF pulses whose rate, softness, breath, loudness and alternation change from pulse to pulse), so size and pitch are known exactly:
  one vowel sliding over two octaves and back in one breath (i e a o u); running speech whose pitch climbs from 90 to 300 Hz; turns of 5 s between a deep and a high voice with the size kept, 6 or 12 % smaller, 6 % larger; the same with a light, breathy, softer high voice; period doubling and slow fry; whisper (noise at an open glottis);
  only front, only back vowels; a melody with vibrato.
- *Readers* (LibriSpeech dev-clean, in no training; pitch and formants moved with Praat): the same turns; a light and 10 dB softer high voice in a room; creak; a voice going softer over a room's noise; a second person at the same time; a video in a pause (other voices, music); telephone, clipping, level jumps, holes, digital silence with clicks, lost packets, hum, rumble,
  walking away from the microphone, another microphone, a wrong sample rate.
- *People*: singers on one vowel over their range (VocalSet, CC BY 4.0), whisper (12 people used before), real creak (used before). No exact truth there: reported, not judged.

**Two lines of each network:** the study's (its readout, the app's gate) and the page's (its rules: a value stands only while a voice of the user's was heard in the last .65 s; after 1.5 s of pause the reading starts afresh and is shown after .5 s; a voice 12 dB under the user's does not count). The page's is the one judged, because it is what is seen.

**Broken** = for women or for men, in the time a value is shown as true of this moment: over 3 % of it more than 5 % and more than 2.5 stated errors off, or real error over 1.5 times the stated one ("wrong without a warning"; T2 and the shipped line state no error: for them only the shares over 5 and 8 % can be given, for all networks).
For voices whose size does not change also: the share of time in which the page's words would say "brighter" or "darker" than the start (4.5 % for 1.5 s, or 10 % for .3 s).

**The advice for the page** goes by this order: (1) same tract, other pitch: the least time with a false word and over 5 % off; a network worse than T2 there is out. (2) A real change of size with the pitch: how much of 6 and 12 % is shown at the end of 5 s, and after how long half of it. (3) Time wrong without a warning in all other cases. (4) Time with a value. It is advice from development sets and one seed, not a pass of the plan.

**Also:** nothing may look ahead, tested on the page's own worker with P3's exported file; absurd samples into the same worker.

## 22. Amendment 9, 2026-12-24, 12:59 AM: round 5, an unchanged voice, high voices, dull sound (written after four trials on practice people, before any candidate was trained)

P1 is the network in the page of the test branch. Judged on natural voices through the page's own rules it has four faults left: in an unchanged voice the page says "brighter" or "darker" too often, more for women; voices over about 300 Hz often get no value; recordings whose third and fourth formants lie in the background are hardly read; the deep and the loud voice are read a little too far, or not far enough.
Numbers are women / men; "%" beside a size = 100 ln of the formant position. **The page** = its rules at commit 33c7a84, replayed.

### Seen before this plan

- P1 on everything named below, frozen sets included: it is the network to beat, and a copy of it is used to test the scoring.
- The four trials and six averages of weights: **practice people only** (48 readers of the "cal" part, 24 + 24; the 32 + 32 readers whose pitch was moved; the development bodies). None of them was run on a frozen set.
- The limits for help were written knowing what the best trial (K) reached on practice people.

### What limits P1

| suspicion | measured |
|---|---|
| the wander in an unchanged voice is the network's own error | partly. Readings of 5 s wander alike in networks trained apart (r .77 to .99), so it is no accident of one training. With the same passage in several voices, .25 / .16 of it goes with the text; the rest follows the measured formants with r .22-.48 (.42-.83 after the measurement's own error). With an exactly constant tract P1 still wanders by 1.88 / .78 % (CHIMERA), 1.47 / 1.17 (diffTLM), .23 / .27 (tube) |
| one place per 10 s of a reader teaches it | no: without it (R) nothing changes |
| too few high voices in training | no: a quarter of the versions at 230-470 Hz (H) gives no more values up there and costs pitch leak |
| too few dull microphones in training | no: 12 % of the rows (H), no more values |
| the memory of 1.4 s is too short | no: with 5 s (L) the reading is steadier, but half of a change takes 2.6 / 2.1 s instead of 1.7 / 1.3, and high and dull voices are shown less |
| the source leaks into the deep and the loud voice | little. With the text controlled phone by phone (20 + 20 people), deep: formants -2.3 / -3.0 %, P1 -2.2 / -3.9; loud: +1.5 / +1.3, P1 +.7 / +.8; high: +3.6 / +4.2, P1 +3.6 / +3.5. Breathy against plain with one tract: -.9 to +1.3 % |

### Four trials (from P1's averaged weights, 4,000 steps, first rate 8e-4)

H = P1's recipe and the new sound (`--high=.25 --dull=.12`); R = H with one place per reader; K = R and 12 pairs per step of two **different** passages of one reader, whose difference in the readings of 1.5 and 3 s must be the difference of the labels (weight 2); L = K with pairs that give no hint through the final pitch, and dilations 1 2 4 8 16 32.
Study's readout, half-life 2.5 s; wrong words: mean over starts at 8 to 43 s.

| 24 + 24 practice readers | P1 | H | R | K | L |
|---|---|---|---|---|---|
| wrong words, unchanged, clean, % | 7.8 / 5.3 | 6.0 / 6.1 | 6.1 / 6.3 | **4.9 / 5.0** | 4.8 / 4.2 |
| ... room | 7.5 / 5.4 | 6.6 / 5.9 | 6.4 / 5.8 | **6.0 / 4.3** | 4.5 / 3.4 |
| half of a change, clean, s | 1.69 / 1.27 | 1.57 / 1.33 | 1.57 / 1.32 | 1.30 / 1.31 | **2.64 / 2.07** |
| time with a value at 300 Hz and more, % | 71 / 83 | 67 / 81 | 67 / 81 | **79 / 87** | 42 / 72 |
| ... dull, 20 dB per octave | 47 / 86 | 49 / 85 | 48 / 84 | 53 / 88 | 29 / 84 |
| pitch leak, tube | -.8 / +.4 | -.5 / +1.6 | -.7 / +1.4 | **+1.1 / +2.4** | +2.0 / +1.6 |
| ... CHIMERA | +.7 / +1.7 | +1.0 / +2.3 | +.6 / +2.0 | **+3.4 / +3.3** | +3.0 / +2.1 |
| ... readers | -.2 / +.5 | +.2 / +.8 | +.1 / +.7 | +.7 / +1.1 | +.5 / +.3 |

Through the page's rules, K with a half-life of 3 s against P1: wrong words 9.8 -> 7.5 / 5.7 -> 5.3 % (difference -2.2 [-4.1 -.5] / -.4 [-1.7 +1.0], 90 % interval over people); value over 300 Hz +8.7 [+2.8 +15.5] / +3.4 [0 +7.4] points; room, webcam and dull +4.9 [+2.3 +7.8] / 0 [-.8 +.8]; half of a change -.24 / +.06 s.
P1 itself with 3 s: -.8 / -.6 points of wrong words, later by .13 / .07 s: that alone would be a trade. **So pairs help women; men gain nothing that is sure and lose nothing. K itself is out because it reads pitch again.** Part of women's fewer wrong words came without pairs (H, R), the time with a value only with them. Averages of K's weights with P1's: half of the gain, half of the leak.

**Why pairs leaked.** Within one reader the pitch BEFORE the pitch step goes with the size move (r = .98: both come from reading the sound faster or slower), the reader's constant drops out of the difference, and so whatever is left of the old pitch in the sound tells the right answer. `pitchstep.py`'s test shows it: only the old pitch differs, all remade to 150 Hz: P1 +.2 / +.5 (CHIMERA), +.3 / -.2 (tube), K +1.6 / +1.1, +1.5 / +1.5, L +2.4 / +2.7, +.2 / +1.6. Taking the hint of the final pitch away (L) was not the cure.

**The cure, not tried yet:** pairs of **equal size** (`--still=.25`: in a quarter of the pool's pairs the second version gets the first one's size move; only these are used as pairs). They differ in passage, final pitch, source, room and single formants. Drawn 40,000 times, the difference of the labels (SD 3.5 %) goes with no other thing: old pitch the same, final pitch r .01 / 0, tempo 0 / .01, tilt 0 / .01.
Labels of 28 drawn pairs against Praat: -.4 / -.6 % in the median; the envelopes lie on the moved originals. A trace of the mover itself is no new risk: sound and movers are P1's, only the choice of the pairs differs. What pairs of equal size cannot give is what K may have gained from learning the size of moves: this is the open bet of the round.

### Candidates, at most three, in this order

- **V1:** P1's recipe (section 20) from P1's averaged weights, 8,000 steps, first rate 5e-4, no `--high`, no `--dull`, with `--still=.25` and `pieces=0:twins=12:pair=2`.
- **V2**, only if V1 does not pass. V1 keeps the harm lines but does not help enough: the stronger dose, `--still=.4`, `twins=18:pair=4`, again from P1. V1 helps enough but breaks a harm line: the mean of P1's and V1's weights, half each, no training. V1 does neither: no V2, the round ends.
- **V3**, only after a trained V2 that helps enough but breaks a harm line: the mean of P1's and V2's weights, half each.

One seed each, judged at the end of the training. A training is ended early if the trainer's own look (every 2,000 steps) shows CHIMERA over 4 % or the readers over 1.5 % of leak, women or men. A trained candidate is read on practice people first; it does not go to the frozen sets, and counts as failed, if it leaks there more than 2.5 % on tube or CHIMERA or 1.5 % on the readers, or if two of the three help lines miss there.
Which V2 follows is then read from the practice numbers. A training that was ended early counts as "neither". Means of weights are read on practice people and scored in the same way.

**Half-life:** on practice people the longest of 2, 2.5 and 3 s at which half of a change (clean and room, women and men) comes at most .1 s later than P1's through the page's rules. Gain and error constants: from the "cal" part, as P1's.

### What a candidate may be scored on

The bench of section 4 and round 4 (`round4.py`: live, steady, pitch, background .., physical-dev and -more, readers, people's vowels, listeners); the page's replay of reading (40 + 40), fresh readers (33 + 33), talk (20 + 20), four voices of 40 people (usual, high, deep, loud), turns (40 + 40), creak (32 + 46);
`round5.py`'s frozen counterparts of the practice sets (12 + 12 readers of the "live" part: still5x, turns5x, high5x) and physical-more-high (tubes and CHIMERA bodies at 230-420 Hz); the attack of section 21. **Closed sets stay closed.** Each look is counted in the note.

### Help (through the page's rules, against P1, differences per person, 90 % interval over people)

| | needed | P1 |
|---|---|---|
| H1 wrong words in an unchanged voice: reading, fresh, talk (93 + 93) | women: at least 15 % fewer, whole interval under 0. Men: interval's upper end under +1 point | 4.9, 10.2, 12.4 / 3.5, 6.0, 3.9; together 8.4 / 4.4 % |
| H2 time with a value, high voices: high5x from 300 Hz, and the high voice of the 40 people | women: +4 points, whole interval over 0. Men: lower end over -2 | 80 / 85 % (32 + 32) |
| H3 time with a value, room, webcam, dull 12 and 20 (still5x, turns5x) | women: +3 points, whole interval over 0. Men: lower end over -2 | 55 / 83 % (12 + 12) |

**Enough = H1, and H2 or H3.** With these numbers of people the interval alone asks for about 1 point in H1, 4 in H3 and 5 in H2; the best trial gained 2.2, 4.9 and 8.7 on practice people, so a network as good as K should pass more often than not, and luck alone seldom. Women carry the larger error in all three, so the gain is asked of them; men may not pay for it. A mere trade cannot pass: a longer average makes H1 and breaks W1, a bolder stated error makes H2 and H3 and breaks W3, guard 6 or 7.

### Harm (women and men each; every line of the earlier amendments that P1 keeps, in one table)

| | limit | P1 |
|---|---|---|
| A1 leak 100 -> 230 Hz, tube, CHIMERA, diffTLM | +/-2 % | -.4 / +.7, +.7 / +1.6, +.1 / +.3 |
| A1b leak, readers | +/-1 % | -.2 / +.5 |
| A2 leak, bench: clean; light 12 dB | +/-2; +/-3 | -.4 / +.9; -1.4 / +1.7 |
| B1 share of a size step: tube, CHIMERA, diffTLM, readers | .90-1.10, or no farther from 1 than P1 | .94 / .92, 1.12 / .99, .95 / .93, 1.01 / 1.00 |
| B2 response without the lag: all; up, down | .90-1.10; .85-1.15 | .94 / .95; .95 / 1.01, .87 / .93 |
| B3 shown response, share of an ideal line's | at least .92, or not under P1 | .91 / .96 |
| B4 women and men apart in the share of a step | .08 | .02 |
| guards P1 keeps: 2 (delay), 3 (wobble), 4 (pitch), 6 (true stated errors), 7 (confidently wrong), 13, 14 | as in sections 5 and 12 | kept |
| guards P1 breaks in part: 1, 5, 8, 9, 10, 12, 15 | the parts it keeps stay kept; the broken ones no worse than P1 by more than: response .05, another voice 2 %, shown 2 points, one formant .03, place .1 %, one voice more, rank .02 | section "Every limit" of the round 4 note |
| C2 Q at the half-life taken | P1's + .15 | 5.45 / 4.62 |
| D1 held /i/ and /u/ of the tube; the 200 people's vowels | the limits of section 20 where P1 keeps them; elsewhere no farther off than P1 by more than 1 % | round 4 note |
| D2 dark - bright, pitch out | .48 / .53 | .49 / .55 |
| E cost; int8 against 32 bit | 25 ms per second; .1 % median | 9-13 ms in Node; .02 % |
| W1 page: half of a change; slowest tenth | at most +.10 s; +.25 s | turns .65 / .62, 1.80 / 1.35 s |
| W2 page: share of a change that is shown | not under P1 - .03 | .90 / .89 |
| W3 page: error in the first 3 s after a change | at most +.3 % | 5.1 / 4.6 % |
| W4 page: time with a value: usual voice; deep and loud | not under P1 - 1 point; - 2 | 97-99 %; 99-100 |
| W5 page: time with a value in creak | not under P1 - 1 point | 99.4 / 97.9 % |
| W6 page: spread and 1 s changes of an unchanged voice | at most +.05 % | reading 1.51 / 1.42, 1.17 / 1.13 % |
| W7 page: deep, loud and high voice against the usual one | distance to the measured formants at most P1's + .7 % | -2.4 / -5.1, +.6 / +.4, +3.6 / +3.1 (formants -2.3 / -3.0, +1.5 / +1.3, +3.6 / +4.2) |
| W8 page: wrong words within the deep, loud and high voice | at most +2 points | 5.0 / 10.5, 2.1 / 3.1, 5.1 / 6.4 % |
| W9 page: creep over a minute (last 20 s - first 20 s), median | +/-.5 %, or P1's | -.4 / -.1 % |
| W10 attack: time over 5 % off, mean of all kinds (among them softer and softer, loudness jumps, walking away); same tract and another pitch | at most +1 point; no kind more than 3 points worse | round 4 note |

A line is judged on its point value; a line broken for one sex is broken. H1-H3 and W1-W10 are computed by `round5_page.py`, the others by `round4.py` and `round5.py`. **Reported without a limit:** size of a step at 300-420 Hz (P1 reads 1.02-1.75 of it on women's bodies, and shows nothing at 420), the spread with a constant tract, steps up and down apart, all practice numbers.

### Rule of choice

The first candidate that helps enough and keeps every harm line is taken, and no further one is trained. If none does, P1 stays; the note names the candidate with the fewest broken lines and says which. No limit is changed afterwards.

- **Good enough for the test page** (a trial, called so on the page's own notes): enough help, no harm line broken, the exported file agrees with the trained network (guard 11), and the page's rules that hang on the network (section "The swap" of its note) have been chosen again by their own plans or shown to stay within their limits.
- **Finished:** in addition wrong words at most 5 % in reading, fresh and talk each, and a value in at least 90 % of the time in the high voice, women and men; and the confirmation of sections 19 and 20 on its closed people passed. K, on practice people, was far from the first two (7.5 / 5.3 %, 81 / 87 %), so this round is not expected to finish the work.

### What this cannot show

- V1's recipe was not tried: the four trials were used before its need was known. If it fails, nothing is known to be better than P1.
- High, webcam, room and dull sounds are made by computer from clean readers; the frozen readers of these sets are 12 women and 12 men.
- The four voices and the talk come from the same 40 people; all sets here but the attack's tubes have been looked at in earlier rounds.
- That the old pitch is what pairs taught is shown on voices of two engines, not proved for people.

## 23. Amendment 10, 2026-12-24, 1:12 AM: section 22 read again before the first candidate is trained (no candidate exists yet; nothing was scored but P1)

Recipes, limits, help, order and rule of choice stay as they are. Four gaps are closed:

- **A wrong number in section 22:** the trials H, R and K began at a rate of 5e-4, not 8e-4 (stored in K's checkpoint); only L began at 8e-4. V1 therefore has K's rate and twice K's steps.
- **One half-life for everything.** The page's file carries the half-life chosen on practice people; `round4.py` picks one of its own for the bench. Every bench line of a candidate is read at the half-life of its page's file, P1 at its 2.5 s.
- **Means of weights** (V2 or V3 as a mean) have no training log, and the bench would have taken their gain as 1. They get it from the 12 % steps of the 32 + 32 practice readers, as `round5.py` measures it (for P1 .944 there, .948 from its log).
- **"Kept" and "no worse than P1"** are judged line by line, women and men each: where P1 keeps a limit the candidate has to keep it, where P1 breaks it the candidate may be worse by no more than section 22 allows. `round5_harm.py` makes that one table; before, part of it was to be read off by hand.
- **The half-life rule of section 22 contradicts guard 2** (added 1:24 AM, still before the first training). On practice people a candidate may be .1 s later than P1, but guard 2 (half of a change within 1.3 s, clean, on the bench) stands exactly at its limit for P1 at 2.5 s and is broken by P1 itself at 3 s. So the half-life of the file is the longest of 2, 2.5 and 3 s that is
  not over the one picked on practice people **and** keeps guards 2 and 3 on the bench, which is how P1's 2.5 s was found. If none does, the practice pick stands and the guard counts as broken. This can only shorten the average, so it makes help (H1) harder, not easier.
- **For the reader, no change of a limit:** P1 stands on the edge of several lines it "keeps": guard 2 clean (1.30 of 1.3 s), 13 (7 of 7 men), 10 (r .85, AUC .97), D2 (.49 of .48). An equally good network can miss one of them by chance. Such a line counts as broken all the same; the note will say by how much and how wide its interval is.
