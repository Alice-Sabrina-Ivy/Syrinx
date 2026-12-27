# Plan: what the page does when the voice jumps to another register (2026-12-22)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

Written and committed before any rule below was scored on this material. Two rules, one question: another voice has begun and stays.

- **(a) the pitch number and meter** show the running median of the last 1.5 s of voice. After a jump that is a mixture of both voices, or still the old one. Rule: the level starts afresh from the new voice's first sound
  (`createPitchLevel({ restart })`, `src/utils/pitchLevel.js`, off until now).
- **(b) "Likely heard as" and the resonance row** describe the old voice for seconds. Rule: a pure function says "another voice has just begun" (`src/utils/voiceJump.js`); the dome empties and listens again, the resonance row is dim for a moment.

**What is not a voice switch:** a drop of the pitch line to half its rate and back. In creaky voice every second beat of the vocal folds can be weak; the pitch network still loses the full rate there for a moment.

## What is known already (so these numbers did not come from nowhere)

On the present detector's pitch, 9.5 semitones for 200 ms restarted the level falsely 0.76 times a minute (80 readers), and 9 semitones for 200 ms / 7 for 300 ms caught 41 / 42 of 46 switches of 9 semitones or more at 0.97 / 1.08 false alarms a
minute (40 EARS people). The people there are the same as in the development material here. The pitch network's line has not been looked at with any of these rules.

## The pitch the rules hear

The pitch network through the app's own kernel (`src/pitch-net/pitch-net.js`): two values per 25 ms, for the sound 90 and 77.5 ms ago, hidden while the voice detector hears no voice, exactly as the page draws them. The weights are a **stand-in** (first
trained network, 12,000 steps); the final ones have the same shape. Everything is repeated with one command (`scripts/voice-rules/README.md`) when they come, and **the limits below are checked again then**.
Every rule is counted a second time on the present detector with its display chain (real pitch worker, DSP worker and page code), the fallback if the network cannot run.

A value counts from the moment its step is complete. Not included: the network's computing time (about 1 ms), the way to the page, and the page's own 200 ms rhythm of showing numbers. The number must therefore be shown at once when the level restarts.

## Material (public)

| set | what | people |
|---|---|---|
| reading | LibriSpeech dev-clean and train-other-500, 50 s each | 40 women, 40 men |
| styles | EARS, the same passage in the usual, a high, a low and a loud voice, 40 s each, no switch inside | 20 women, 20 men |
| sentences, creak | AVID, development half: ordinary and creaky sentences with the laryngograph's truth | 14 + 8 women, 20 + 12 men |
| made creak | simulated creak on LibriSpeech readers (doubled, fry, phrase ends) | 24 recordings |
| **same person** | EARS: usual, high, low, high, loud, low, high, usual; about 6 s each, 0.1 / 0.25 / 0.5 / 1 s of silence between, at the person's real loudness | 20 women, 20 men |
| **creaky and light / deep** | a creaky man (AVID or simulated) and a woman's ordinary voice in turn; a creaky woman and a man's | 26 and 18 pairs |
| teachers | Versatile Voice, low and high voice in turn; reported only | 3 |

All over the same room noise, 30 dB under an ordinary voice. Truth: Praat where its two methods agree within 5 %, the laryngograph or the simulator for creak.
A pitch rule cannot know that two turns come from two people, so pairs of people are a fair test of it.

**Fresh, opened once, after the choice is committed:** 66 readers of LibriSpeech dev-other and test-other, no rule or network of this project has seen them: 50 s each for false alarms, and 33 men and women in turn (8 turns each) for switches.
**Closed, not opened here:** 23 EARS people kept for this. They are scored once, by the same command, with the final network.

## What is counted

- **Time zero** = the first voiced moment of the new turn (truth). **Size of a switch** = median truth of the new turn's first 1.5 s of voice against the last 1.5 s of voice before.
- **The number is right** when it lies within 2 semitones of the number a perfect line would show that started afresh at time zero (median of the truth from time zero to 80 ms before now).
  A switch counts as **right within 0.5 s** when the shown number is right at some moment up to 0.5 s after time zero and stays right, or shows nothing, for the next 0.25 s.
- **False restart** = every restart that moves the number by 2 semitones or more in the material without switches (reading, styles, sentences, creak), per minute of recording, whatever the voice did. Printed beside it: how many of them the truth supports
  (it moved 7 semitones or more), and how many follow a half-rate stretch.
- **Blanked** = `voiceJump` answers within 1.5 s of time zero. **False blank** = every answer in the material without switches, per minute; also as a share of time, 3.5 s each.
- For scale, the same rule on a perfect line (the truth itself, with the network's delay).

## Candidates

Both rules compare the newest stretch of voice with the voice before it: for (a) the level the number shows, for (b) the median of the last 1.5 s of voice, kept for 10 s and without the new stretch. Never toward a voice under 62 Hz.

| | (a) number | (b) dome |
|---|---|---|
| away by at least | 7.5, 8.5, 9.5 semitones | 7, 9 |
| for (time with a voice) | 150, 200, 300, 400 ms | 200, 300 ms |
| after a pause of 150 ms or more | the same, or 100 ms | the same, or 100 ms |
| which values must be away | every one, or their median | every one, or their median |
| exactly half | treated like any other step; or a step to half the old pitch (within 1 semitone) without a pause before it must last 600 ms | the same two |

So 96 and 32 rules. The build plan named 9.5 semitones for 200 / 300 / 400 ms, and 9 for 200 or 300 and 7 for 300 ms; they are among them.

## Limits and choice (women and men each; every limit must hold for both)

**(a) number**
1. at most **0.2** false restarts a minute over reading, styles, sentences and creak together;
2. at most **0.5** a minute in creaky recordings alone (creak and made creak together);
3. right within 0.5 s in at least **90 %** of the switches of 9 semitones or more, one person switching;
4. the same in at least 90 % with a creaky man and a light voice (both directions together).

Chosen: among the rules that keep 1 and 2, the one with the largest smaller value of women and men in 3. Rules within 2 points of it count as equal; of those the one with fewest false restarts.
**Passed** = 1 to 4 on the development material and 1 and 3 on the fresh readers (3 there for pairs of readers, women's and men's turns apart). **Failed** = anything else: the level keeps its 1.5 s, `LIVE_RESTART` stays null.
If 4 or 2 fails while the perfect line passes them, the note says that the network, not the rule, is the reason, and the rule is judged again with the final weights.

**(b) dome and resonance row**
1. at most **1.1** false blanks a minute over reading, styles, sentences and creak together, and in creaky recordings alone;
2. at least **80 %** of the switches of 9 semitones or more blanked within 1.5 s, one person switching.

Chosen: among those that keep 1, the one with the largest smaller value of women and men in 2; within 2 points the one with fewest false blanks. **Passed** = both, on the development material and on the fresh readers. **Failed**: the dome ships without
the rule (`VOICE_JUMP` null); the fastest rule and its numbers are named in the note.
Switches of 5 to 9 semitones are reported, with no limit.

**How long the resonance row is dim** (`dimMs`): not a choice but a measurement: the time from time zero until the shown resonance has gone half of its way, upper quartile over the switches where it moves by 0.6 u or more (shipped resonance worker,
all three switch sets), rounded up to 250 ms.

## Intervals

90 % intervals by drawing people anew (2,000 times), printed beside every limit. The limits are read on the point values.

## Amendment 1: a second round (2026-12-22, 2:25 AM; before any rule below was scored)

**Why.** The rules above were scored on the part of the development material that was ready (all switches, creak, a quarter of the styles; no readers yet). None comes near the limits, and **a perfect line does not either**: 9.5 semitones for 200 ms
restart the number 2 to 4 times a minute in people who read in a high or low voice, because their own melody goes that far from its median and stays for 200 ms. So it is the rule, not the network. The first round is finished on the whole material and reported as
it comes out. The limits stay. The fresh readers have not been built or opened; they serve the second round.

**The new idea.** Not "far from the median of the last 1.5 s" but "**beyond everything this voice has done lately**". A lively reader's range is wide, and a high word lies inside it; a voice that creaks at phrase ends has its low values in its range after the first time.
The range is learned from the voice heard since the last switch and forgotten with it.

- Known voice: its last **6 or 12 s** of voice (at most 30 s old, at least 0.5 s of it), and its 5th and 95th percentile.
- Away: at least **7.5 or 9** semitones from the known voice's median **and** at least **1, 3 or 5** semitones outside those percentiles.
- For **150, 200, 300 or 500 ms** with a voice; **every** value or their **median**.
- With or without the condition that the new voice begins **after at least 75 ms without one** (people change their voice between words; a glide is not a switch).
- A step to half the pitch without a pause must last 600 ms (or `ms`, if that is longer), always. Never toward a voice under 62 Hz.

192 rules, the same for (a) and (b), one code for both: the level starts again when `voiceJump` with the rule of (a) says so. Limits, choice, material and the confirmation on the fresh readers as above. If again nothing passes, both stay off, and the note names the best rule of
each round with its numbers.
