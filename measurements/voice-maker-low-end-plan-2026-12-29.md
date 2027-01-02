# The voice maker's low end: what lies under the voice must not lift it (plan, 2026-12-29)

**State: the plan, committed before any candidate was scored.** Result: [voice-maker-low-end-2026-12-30.md](voice-maker-low-end-2026-12-30.md). No limit is moved after its score has been seen; what is added later stands in section 6.

## 0. The fault, and what was known when this was written

In `src/voice-preview/engine/maker.js`, `join()` puts the network's voice into the grain engine's sound: everything under 11 kHz inside a stretch of voice is replaced, and the network's voice is brought to the level that the grain engine's sound has there. That level counts everything under 11 kHz, also what is no voice: rumble, mains hum, a constant offset of the microphone. The network makes none of that. So its voice comes out too loud against the consonants, which are the grain engine's.

Seen before this plan, on 39 recordings (10 people of EARS, 16 of VCTK, 13 public voices):
- What lies under 60 Hz adds .8 dB or more to the level inside the voice in 6 of 39, at most 2.7 dB (a woman of EARS who speaks softly).
- One voice with a made-up offset 6 dB over it came out 7.6 and 5.4 dB too loud, with a 50 Hz hum 7 dB under it .2 dB.
- None of the candidates below had been tried on anything.

## 1. The cure, and the candidates

The join has an upper crossing: over 11 kHz the grain engine's sound stays. It gets a lower one: **under the voice the grain engine's sound stays too.** What is under it then runs on through the voice as through the pauses, is not counted in the level, and the loudness of the whole stays right. The low-pass of the upper crossing becomes a band; nothing else in `join()` changes, and no second pass through the sound is needed.

| | the grain engine's up to | the network's from | reach to either side |
|---|---|---|---|
| none | | 0 Hz | (today) |
| L45 | 25 Hz | 65 Hz | 69 ms |
| L60 | 35 Hz | 85 Hz | 55 ms |
| L75 | 50 Hz | 100 Hz | 55 ms |

The risk grows with the crossing: where it lies on a deep voice's fundamental, the two sounds are added there and may partly cancel.

## 2. Whose voices

- **a. To choose:** the 16 people of the attacker's set (10 of EARS, 6 of VCTK), all seen before.
- **b. To confirm, once:** the 30 people of EARS nobody has looked at for this (15 women, 15 men), one recording each, cut to 5 s: ways of speaking in a fixed order (regular, low, regular, high, regular, loud) over the people in the order of crc32 of their names; the sentence by crc32 too.

Every recording is first freed of everything under 40 Hz (whole from 60 Hz on): the **clean** one. Then made worse in six ways; strengths against the clean one's rms inside the voice:

| | |
|---|---|
| as it is | the recording itself |
| rumble, soft / strong | noise that falls by 12 dB an octave from 15 Hz on; -6 dB / 0 dB |
| hum 50 / hum 60 | with its second and third partial 15 and 20 dB weaker; -6 dB |
| offset | a constant; 0 dB |

Steps (semitones / per cent of the formants): +6/+10, -3/-16, -10/-16. The network: the newest one that is there as a file (8 bits). The pitch line is the clean one's in all.

## 3. Measures

- **Voice:** level from 150 Hz to 5 kHz inside the voice (8 ms from its ends on), finished sound against the grain engine's sound of the same recording, in dB; less the same number of the clean recording with the same candidate. 0 = what lies under the voice changes nothing.
- **Rest:** the same outside the voice.
- **Harm**, on the clean recordings: the level of the fundamental (.7 to 1.4 times the ordered pitch) with the candidate less without it.

## 4. Limits

| | limit |
|---|---|
| Voice and Rest, "as it is", rumble soft, hum 50, hum 60: mean of the distances from 0 over people and steps, each kind by itself | .2 dB |
| the same, the largest single one | 1 dB |
| rumble strong, offset: mean / largest | .4 / 2 dB |
| Harm: mean at every step, either side / the largest loss of a single one | .5 / 3 dB |

**Choice, on a:** of the candidates that keep half of both harm limits, the one whose worst kind has the smallest mean distance (Voice and Rest together); within .05 dB of each other: the lower crossing. If none keeps them, nothing is changed. **Confirmed, on b,** when the chosen one keeps all limits. If it misses one, that is reported as missed; whether it is taken all the same is then said with its reason.

Beside it, for the chosen one on the training's 23 measuring voices, against today's join, 0/0 through the network, +4/+7, +6/+10, -3/-16: middle pitch within .5 cents, outline within .05 dB, harmonics to noise within .05 dB, UTMOS within .005 (means at every step), no click more. And the time it takes.

## 5. What this cannot say

Whether anybody hears it; how strong rumble and hum are in people's own rooms (the strengths come from the 39 recordings above). The training's own measuring (`render.py`) keeps today's join until its author changes it: the same change is one line there.

## 6. Added later

- 2026-12-29, 11:53 PM, after the first three candidates were scored on a, nothing of b touched: **a fourth candidate, S68** (the grain engine's up to 50 Hz, the network's from 86 Hz, reach 77 ms: steeper). Reason: L60 is the rule's choice, but half of a 60 Hz hum still passes it (mean distance .36 dB, limit .2); L75 is free of that and takes .253 dB of the fundamental at -10/-16, the half limit is .25. The rule and the limits stay as they are, and S68 is scored on the same people.
- 2026-12-30, 12:13 AM. **S68 was chosen on a and kept every limit of section 4 on b, but it misses two of the four checks beside it** on the 23 measuring voices: harmonics to noise -.42 dB on the mean of 0/0 (-.40 to -.58 at the other steps; limit .05), UTMOS -.023 (-.012 to -.028; limit .005). Pitch and outline are kept. The reason is the cure itself: the rumble now runs on through the voice, and today's join leaves it out there. **So S68 is not taken.**
- **A smaller cure instead: only the measuring of the level changes, not what is put where.** The network's sound goes in from 0 Hz as today; its level and the grain engine's are both counted behind a high-pass (Butterworth, fourth order, from the first sample's value on). And the finished sound is not brought to the loudness of the whole recording a second time (that counts the rumble too): the grain engine's sound has it already, and the voice has the grain engine's level. Only peaks over .99 are still brought down.
  - Candidates: the high-pass at 80, 100 or 120 Hz (H80, H100, H120). It is for measuring only, so it may lie on a deep voice's fundamental: both sounds lose the same there.
  - **To choose:** the 16 people of a, the same dirt, steps, measures and limits. Harm is now: the level of the clean recordings' voice against today's join, mean within .1 dB, largest .5 dB. The one whose worst kind has the smallest mean distance; within .05 dB of each other: the lower one.
  - **To confirm, once:** people nobody has looked at for this: the 20 of PTDB-TUG (10 women, 10 men), one sentence each by crc32 of its name, cut to 5 s. Not b: S68 was looked at there.
  - Beside it, as above, on the 23: the same four limits.
