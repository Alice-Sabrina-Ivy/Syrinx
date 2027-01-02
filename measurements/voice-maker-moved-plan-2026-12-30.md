# The voice maker learns from moved voices: plan of the trials (2026-12-30)

**State: the plan, committed before any trial was scored.** Result: `voice-maker-moved-2026-12-30.md` (when it exists). No limit is moved after its score has been seen; what is added later stands in section 7 with its time.

## 0. Why, and what was known when this was written

The voice maker (a small network at 24 kHz that makes the voiced stretches under 11 kHz of a moved voice) has learned to give untouched recordings back ("part A") and has stopped getting better: UTMOS against the person's own recording, men, about -.09 rebuilt and -.21 moved by +6 semitones and +10 % formants. It has never been shown a moved voice while it learned. This plan is about "part B": moved voices in the training.

Seen before this plan, on training people or in the training's own log, none of it scored on the measuring voices:
- one try of 4,235 steps with guessed tract sizes: judges tell moved from real a little worse (.604 to .565 right), the breath of moved voices comes nearer to the order (1.33 to .90 dB); price: mel distance of rebuilt held-back voices 1.028 to 1.048;
- another reviewer's 1,500 steps: rebuilt mel distance 1.028 to 1.042, formants where they were ordered;
- scored on the measuring voices, but for another question: 4,000 steps of part A in which the looks at the recording slide against its pulses gained .02 to .04 UTMOS for men. That was one run and not planned beforehand.

## 1. What is repaired before the trials (in all of them, the control too, where it applies)

1. A moved voice and the real one beside it come from the same list of clean recordings. Before, the moved ones came from all recordings, so "noisy" could mean "moved".
2. "There and back": the first move turns the rule for the breath round (down: more breath, up: as it is), so that the way home orders the recording's own breath, which is also the target.
3. The ordered outline of a moved voice is free within 1 dB instead of 2, and counts four times as much (8 instead of 2): before, it pulled 14 to 35 times more weakly than the judge, which does not notice wrong formants.
4. People whose recordings jump by more than 5 semitones from their own middle in over a tenth of the cases are not shown to a judge as real.
5. Sliding looks in three of four pieces that are given back. What the losses ask for stays the recording's own, looked at in place.
6. A quarter of all pieces go through a poor microphone (room, noise, colour, automatic gain ..; no judge hears a suppressor, clipping or a codec). Noise lies 41 dB under the voice in the middle.
7. With the formants down nothing is read from over 11.2 kHz of the recording's outline (the cure for the whistle, confirmed in `voice-maker-poor-microphones-2026-12-30.md`).

## 2. The trials

All begin with the same saved state of part A (its last one), have the same data order, the same number of steps (8,000; a batch is 16 pieces of .64 s) and a complete cooling of their own (1e-4 to 2e-5, cosine).

| name | a batch |
|---|---|
| **c**, control | 16 pieces that are given back |
| **m**, matched judges | 6 given back, 4 moved away and home again (target: the untouched recording), 6 moved, each heard beside an untouched piece of another person who has the pitch (1.5 semitones) and the tract size (3 %) of the place it was moved to |
| **t**, told judge too | as m, and a judge that is told pitch and tract size, with resampled people and wrong labels as further fakes |
| a fourth | only if the first three ask for one. What it is stands in section 7 before it is scored |

Beside them **a**: part A's last state as it is, without a cooling. The control is not "part A going on": it has sliding looks, poor microphones, resting BatchNorms and a cooling. Only c against m and t says whether moved voices help; c against a says what the rest does.

Everything is measured on the running mean of the weights at the last step, not at the best one.

## 3. What is measured

On the 23 measuring voices (10 held-back people of VCTK, 13 public voices; never in training), as the app would make the sound:

| | what | steps |
|---|---|---|
| D, N | how far from recordings of real people of that pitch: D our own small detector, N nearest real moments (0 = real people, 1 = the grain engine at +6/+10). Note: `voice-maker-real-people-measure-2026-12-30.md`; it was not shown to beat UTMOS at telling "real" from "almost" | 0/0 (23 voices), +4/+7, +6/+10 (14 men), -3/-16 (9 women) |
| U | UTMOS against the person's own recording, voices under 230 Hz | the same |
| obeys | middle pitch, outline, ripple of the old pitch | 0/0, +4/+7, +6/+10, +6/+16, +10/+13, -3/-5, -3/-16 |
| tones | highest standing line in the voice, over its surroundings, that neither the recordings nor all networks show (281 and 562 Hz) | 0/0, +6/+10 |
| breath | harmonics to noise rebuilt; and in the training's log the breath of moved voices against the order, 1 to 6.5 kHz | |
| speaker | likeness (a published speaker network) of the moved voice to its own recording, and how many voices are nearest to themselves among the measuring voices of their sex | +6/+10, -3/-16 |

Differences are taken voice by voice; "+-" is one standard error of the mean of the differences.

## 4. Limits every trial has to keep

| | limit |
|---|---|
| rebuilt | UTMOS 0/0, men: at most .03 under the control's |
| pitch | middle within 5 cents at every step |
| outline | within 2 dB at every step (what was set free is inside that) |
| ripple of the old pitch | under .3 dB at +4/+7, +6/+10, -3/-5, -3/-16 (at +10/+13 the measure reads something else, known since part A) |
| tones | no such line over 1.5 dB |
| breath | harmonics to noise rebuilt within 1 dB; moved: mean within 1 dB of the order |
| speaker | likeness to the own recording not lower than the control's by more than .03; at most one voice fewer in the first place than with the control, at each step |

A trial that breaks one cannot win.

## 5. How the choice is made

**A gain over the control** is, at +6/+10 (men):
- D nearer by more than 3 standard errors, or U better by more than 3 standard errors and at least .02;
- and neither of D, N, U worse by more than 2 standard errors, at +6/+10 or at -3/-16.

3 instead of 2, because the best of several is picked.

- **Several with a gain:** the one with the smallest mean of D over +6/+10 and -3/-16. If two lie closer than 2 standard errors: the one without the told judge (simpler, faster).
- **One with a gain:** that one is trained for the rest of the night, from part A's last state, with one complete cooling.
- **None:** that is said plainly. The control's way is trained on instead, because then nothing speaks for moved voices.

What a trial of 8,000 steps cannot say: whether a longer one would turn the order round. The long run is compared with the control and with part A by the same measures at its end, and with nobody's ears until somebody has listened.

## 6. What none of this proves

UTMOS, D and N are guesses about hearing. Nothing here says "real". Only a blind listening test does.

## 7. Added later

**3:00 AM, a fourth trial, h (trained ears).** Written after m was scored against a (not yet against the control: c is still training, t and h have not begun). m against a, as seen: UTMOS +.017 +- .011 at +6/+10 and +.037 +- .019 at +4/+7, D +.04 +- .02 and N +.14 +- .04 (further away) at +6/+10, D +.08 +- .02 at -3/-16.
- **Why:** after 8,000 steps the matched judges are right in only 58 % of the cases, and the detector D in about 95 %. A judge that hears so little teaches little. StyleTTS 2 (Li and others, 2023) found that a judge listening with a large speech network helps most exactly where there is no original to compare with.
- **What:** as m, and one more judge: a small network that learns, on top of the first 8 layers of HuBERT base (Apache 2.0; it stands still, is used in the training only and is not part of the app). It hears the moved voices beside the matched real people (weight 1) and the voices given back beside their originals (.5; there also the distance between what HuBERT hears in both). Weights 6 and 15, chosen so that it pulls about as hard as the matched judges in a test on 12 fixed batches of training people; no sound was scored for that.
- **What it does to the measures:** D and N (WavLM) and UTMOS (wav2vec 2.0) are relatives of HuBERT. A network can learn to please the family without sounding better. So for h, besides section 5: AASIST (raw wave, no relative) not worse than the control by more than 2 standard errors at +6/+10 and at -3/-16; and judges of part A's kind, taught anew for 1,000 steps with the network standing still (training people), are right about h's moved voices in at most 2 points more of the cases than about the control's.
- If h alone wins, its long run is still compared with ears that share nothing with HuBERT: a listener's.

**4:09 AM, two more trials, e1 and e2.** Written after h had won and its long run h1 had been measured once at step 14,689, still at 95 % of its learning rate: level with the cooled h (D -.02 +- .02, U .000 +- .007 at +6/+10). The gain came within 8,000 steps and has hardly grown since, so longer training with the same weights may not bring much more; another balance might. h1 is paused meanwhile and goes on afterwards; it had 40 minutes to spare.
- **e1:** as h, the trained ears' opinion counts 15 instead of 6. Reason: their judge is getting better at telling moved voices (right in 60, then 64.5 %), so the network does not keep up with it.
- **e2:** without the matched judges of part A's kind (alone they made D and N worse), with the opinion's weight at 6 or 15, whichever did better in e1 against h.
- Same start, data order, 8,000 steps and cooling as h. **They are compared with h by section 5's rule** (h in the place of the control), at section 4's limits (rebuilt UTMOS against h), and with h's stricter conditions (AASIST and freshly taught judges against h's values).
- **What follows:** a winner's weights are taken into h1 from its present state on, with the steps fitted to the time left. No winner: h1 goes on as it is.
