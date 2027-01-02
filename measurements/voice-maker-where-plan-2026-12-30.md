# Which kind of judge hears what is left between a rebuilt voice and its recording? Plan (2026-12-30)

**State: the plan, committed before any judge was taught.** Result: section "Which judge hears it" of `voice-maker-where-2026-12-30.md`.

**Why.** Cutting the rebuilt (unmoved) voice of trial h apart on 24 people of the training said: what is left of the distance to the recording lies under 3 kHz, and in the phases, not in the sizes. That was looking, not proving. The training's judges of part A's kind look at sizes only (three of eight) or at the bare wave (five). Before anybody spends an hour of training on another judge: does a judge that sees phases, or only the low band, tell the two apart better?

**What.** The network of trial h stands still. Recordings of the training (VCTK, never the ten held back): 80 people teach, 20 others test, 5 recordings each. Pieces of .64 s with a voice in at least half, only the voiced stretches (faded over 8 ms), one loudness; the recording and what the network gives back of it.

Judges, all taught alike (the same pieces, 1,500 steps of 32 pairs, AdamW 3e-4, one set of chance numbers and then a second one), all about 100,000 to 200,000 weights, but the last:

| | sees |
|---|---|
| S-low | sizes of a spectrogram, 0 to 3 kHz |
| C-low | the same with real and imaginary part, 0 to 3 kHz |
| S-high, C-high | the same two, 3 to 11 kHz |
| S-all, C-all | the same two, 0 to 11 kHz |
| W | the wave in rows of 2, 3, 5, 7, 11 samples (part A's period judges, as they are) |

**Counted:** share of right answers (threshold halfway between the two means) on the 20 test people, mean over the last 5 looks (every 100 steps), person by person; +- one standard error over the people.

**What follows.** C-low better than S-low and than W by more than 2 standard errors in both draws: a judge of that kind is recommended for a trial first. Otherwise it is said that this does not speak for it. It is a recommendation for a trial, not a choice for the app; the trial has its own plan and limits.

## Added at 5:30 AM: does a person's own phase survive a move?

**The judges' test above was stopped** after three of seven judges and one draw: it took ten times the card time expected, and its first condition (C-low better than S-low in both draws) could no longer be met (57.9 against 59.5 % right).

Rebuilt, the plain vocoder (the network before it has learned anything) comes much nearer to the recording when its pulses carry the recording's own phase, smoothed over 120 Hz and one frame. **Question, before it is counted:** does that hold when the phase is moved with the formants (read at f / factor)? Same 24 people of the training, men at +6/+10 (24 sounds), women at -3/-16 (12), plain vocoder with and without, D, N and UTMOS, person by person. **It speaks for a trial** of this input in training if D is nearer by more than 2 standard errors at both steps and UTMOS is not worse by more than 2. Otherwise the idea is reported as not carrying over to moved voices. No trained network is scored with it, and nothing is chosen for the app.
