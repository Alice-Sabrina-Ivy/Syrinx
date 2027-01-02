# Voice Shaper: the slow swings under a changed voice (plan, 2027-01-01)

**State: the plan, committed before anything was counted on the people of section 3.** Result: `voice-shaper-low-swings-2027-01-01.md`. Scripts: `scripts/voice-preview/low-swings/`.

## 0. The fault

Inside a stretch of voice everything under 11 kHz is the network's sound. It adds a slow heave under the voice, mostly under 60 Hz, that no throat makes and no recording has. A check of 2026-12-31 counted it on 200 people. With the sentence at 65 dB (normal talk) it reaches the threshold of hearing for 20 of 99 low voices at the big slider's end, and for 53 of 99 with Pitch alone; at 75 dB for 63 and 85. That is for headphones that go down to 20 Hz. The same check tried a low cut on finished sounds: 20 fell to 7 and 53 to 12. One lowered voice lost 6.9 dB of its lowest part, and nobody knew why.

Nobody is asked to listen. That a sound has a heave under it that the voice did not have is a fault whatever a judge says.

## 1. What was found before this plan, on people who are used up

These are the 200 of that check, 496 finished sounds.

**Why one voice lost 6.9 dB.** Two reasons, and most of it was no loss.
- *The ruler.* She is a woman whose voice goes into creak for a moment, 27 to 35 pulses a second; moved down from 183 to 107 Hz they come 16 to 20 times a second. The trial looked for "the lowest part of the voice" between .9 and 2.2 of the lowest twentieth of her pitch, which is then 18 to 44 Hz, and for the whole sentence. But 86 % of what lies there lies where she does not creak at all: that is the heave itself. The new cut below "loses" 5.9 dB there as well, while her lowest partial, taken pulse by pulse, stays within .02 dB.
- *The corner.* It was one for the whole sentence and never under 40 Hz, twice the rate of her creak. There it did take something that is hers: 25 dB of the lowest partial of the two pulses that could be counted, 4 dB in the nine of another voice. With a corner that follows the pulses it is .1 and .5 dB.

So the corner has to go down with the pulses, and the lowest part has to be measured at the pulses, not in a band.

**What else that cut did.** It ran forwards only, as a filter does while the sound comes. That turns the phases of the voice's lowest partials, and at a beginning it has to settle. Single pulses came out 2 dB and more weaker or stronger in most sentences, 10 dB and more in a few, and the highest sample grew by up to 3 dB. This cannot be helped while running forwards only. But the engine joins whole stretches of voice: when one is put in, all of it is there. So the filter can go there and back. Then nothing is delayed, no phase is turned, and no peak grew by more than .5 dB.

**The corner.** Forth and back, Butterworth of the fourth order, a share of the rate of the slowest pulse within .06 s. Low voices moved up, 99 each; "plain" and "near" are explained in section 4.

| share | heard at 65 dB at the slider's end, plain / near | Pitch alone | at 75 dB, plain: end / alone | the voice's lowest partial, worst sentence |
|---|---|---|---|---|
| today | 20 / 28 | 53 / 72 | 63 / 85 | |
| .7 | 5 / 6 | 7 / 27 | 20 / 34 | -.38 dB |
| .6 | 5 / 6 | 7 / 26 | 18 / 33 | -.11 |
| **.5** | 6 / 6 | 9 / 24 | 19 / 33 | -.03 |
| .45 | 6 / 6 | 9 / 24 | 21 / 35 | -.01 |
| .4 | 5 / 9 | 9 / 25 | 31 / 38 | -.00 |
| one corner, forwards (the trial's) | 7 / 13 | 12 / 39 | 30 / 42 | -.52; a single pulse -16 |

What is left at .5 is not the network's: of the 24 sounds of Pitch alone, most have it in the 30 ms beside a stretch's end, where the grain engine's sound begins, and 14 have it there by that sound alone.

**Is there a voice under the pulses?** If pulses were found twice as often as the voice really opens, a cut at .5 of their rate would take part of the voice. The network makes no such line: in 62 sounds with 20,656 pulses one at half the rate, 6 dB over what lies beside it and at most 12 dB under the first partial, stands at .08 % of the pulses.

**UTMOS** hears next to nothing of it, as the check had said. At .5: +.008 in the mean for 25 low voices at three places (74 sounds), -.002 for 92 high ones (276), worst single sound -.06; .45 and .4 are the same within .003. On another 30 low voices, at .6, it was -.011 at the slider's end and -.013 with Pitch alone, each +- .004 to .011. So limit 4 may be missed by chance. It stays as it is. The same cut on 30 recordings of real people gives +.03.

## 2. The candidates

Both only in `maker.js`, in the step that joins (`joiner()`, `lay()`), on the network's sound alone. The levels are measured as before, from the uncut sound, and so is which way up it goes in.

- **C5, the one that is counted:** there and back, fourth order, corner at .5 of the rate of the slowest new pulse within .06 s (at least the pulses next to it), straight lines between the pulses. It looks 5 ms beyond a stretch, where the network's sound is there already, so no part comes later.
- **C6, in reserve:** the same at .6. It is counted only if C5 misses limit 1 and nothing else, on the same people, and the note then says that it was the second try.

## 3. Whose voices

226 people, one sentence each (18 minutes), drawn by `sets.py`. Nobody the voice maker has learned from, and nobody whom any study of Voice Shaper names. sha256 of the list of who they are: 23e262db0b0cd225…

| | | |
|---|---|---|
| L | 104 low voices, 80 to 150 Hz, moved up | 50 LibriSpeech readers, 54 with their own microphones (Common Voice 22, archives 4 to 6) |
| H | 66 high voices, 165 to 300 Hz, moved down | 32 and 34 |
| D | 28 deep voices, at most 92 Hz, moved further down | own microphones |
| NL, NH | 14 low and 14 high voices in noisy rooms (pauses at most 30 dB under the voice) | own microphones |

These readers have taught the pitch and the resonance network, not the voice maker. Who has too little voice for the page (under 1 s of pitch) falls out. VCTK and EARS are not used: as people they are used up. So nothing here goes on over 8 kHz; the cut has nothing to do there.

Orders: the big slider's third press (L and H), its end, and the small Pitch slider alone at its end. For D the end of the darker side: the app never orders a voice under 75 Hz at its lowest twentieth, so its slowest pulses come to 60 Hz and less.

## 4. Measures (`measure.py`)

- **Heard:** levels in thirds of an octave, .2 s at a time, against the threshold of hearing (ISO 389-7), with the sentence at 65 and at 75 dB. The second loudest moment of a sentence has to reach it. A band counts only where it holds 6 dB more than in the recording. *Plain* is the count of the check before: 20 to 63 Hz, under .45 of the middle pitch asked for. *Near* goes up to 125 Hz, under half the rate of the slowest pulse of that moment.
- **The voice's lowest part:** the sound wound back by the count of the pulses as they were set down, four periods at a time; what then stands still is the lowest partial. And once more at the pitch that Praat reads in today's sound, without knowing the pulses.
- **Harmonics to noise** (Praat), middle of the changes inside the voice. **UTMOS**, which only measures.

## 5. Limits

Low voices up (L), high voices down (H), deep ones (D) and the noisy ones (NL, NH) each by themselves.

| | what | limit |
|---|---|---|
| 1 | L, at 65 dB, at the slider's end and with Pitch alone, plain and near: how many have swings that can be heard | at most half of today's, all four |
| 2 | the voice's lowest partial, by the pulses and by Praat | within .5 dB for 95 % of the sounds of every group and place; none over 1.5 |
| 3 | harmonics to noise, mean of every group and place | at most .05 dB less |
| 4 | UTMOS, mean of every group over its places | at most .01 less; no sentence .8 |
| 5 | outside the voice | the same to the last bit, all |
| 6 | highest sample as played | none over .99 |
| 7 | time of an order, middle | at most 1 % more |
| 8 | the parts one after the other are the finished sound, and that is the one made in one go | all; 1e-9 where the limit for peaks does nothing |

Told without a limit: 75 dB; UTMOS place by place; small open earphones and a phone's loudspeaker (made-up ones: second-order high-passes at 120 and 700 Hz, the sentence as loud behind them); what the noisy ones have at 65 and 75 dB; single pulses; what Praat reads under the pulses.

**If one is missed the cut stays out of the app,** the note says which one and by how much, and no limit is moved. One run; the people are used up by it. Three sentences are then compared with what the built page's own worker makes in Chrome, sample for sample.

## 6. What this cannot say

Whether anybody hears the difference. The threshold is that of quiet, for young ears; the voice itself covers some of it. No phone, no headphones are measured.
