# Voice Shaper: the slow swings under a changed voice (2027-01-01)

**State: counted once, two of eight limits missed (UTMOS in one group of voices; "in one go" by its own words, which today's engine misses, too). The cut is not in the app.** Plan, committed first: [voice-shaper-low-swings-plan-2027-01-01.md](voice-shaper-low-swings-plan-2027-01-01.md). Scripts, and the cut as a patch with its tests: `scripts/voice-preview/low-swings/`.

## In short

- The network adds a slow heave under the voice, mostly under 60 Hz. With good headphones and the sentence at 65 dB, 66 of 104 low voices that are moved up have one that could be heard. It is still there.
- A cut that follows the pulses takes most of it away: 25 instead of 66. It takes nothing of the voice: the lowest partial stays within .1 dB in all 609 sounds, also in creak.
- **It missed the limit for UTMOS in one of five groups:** 14 low voices in noisy rooms, moved up, lose .013 in the mean; .01 was allowed. So it stays out. The other four groups kept it. A review counted it again on 40 other noisy low voices with a scorer of its own: .0175.

## The cut

Where a stretch of voice is joined, the network's sound goes through a high-pass (Butterworth, fourth order) there and back. Its corner is half the rate of the slowest new pulse within .06 s. The grain engine's sound, the levels and which way up the voice is stay as they were. This is C5 of the plan. C6 was not counted: it was only for the case that limit 1 alone was missed.

## The limits

226 people were drawn. 223 had something to order: three deep voices had no room left to go down. 609 sounds, each made by today's engine and by the one with the cut, from the same answer of the network.

| | limit | found | |
|---|---|---|---|
| 1 | swings that can be heard, 104 low voices up, 65 dB: at most half of today's | slider's end: plain 13 → 0, near 22 → 5. Pitch alone: plain 44 → 5, near 66 → 24 | kept |
| 2 | lowest partial within .5 dB for 95 %, none over 1.5 | 100 % in every group and place, by the pulses and by Praat; furthest .08 dB | kept |
| 3 | harmonics to noise at most .05 dB less | better everywhere, by .02 to .11 dB | kept |
| 4 | UTMOS at most .01 less, every group; no sentence .8 | low -.007, high +.002, deep +.004, noisy high -.001, **noisy low -.013**; worst sentence -.16 | **missed** |
| 5 | outside the voice the same to the last bit | 47.1 million samples, none differs | kept |
| 6 | no sample over .99 | .957 (today .990); a sound's own peak grows by at most .5 dB | kept |
| 7 | time of an order at most 1 % more | +.28 % | kept |
| 8 | the parts are the sound, and that is the one made in one go: all | the parts: 609 of 609. In one go: 536 the same sample for sample; 73 come out the other way up, **as they do today** | **missed** in 73 of 609, not by the cut, see below |

**Limit 4, closer.** 24 of the 28 noisy low sounds lose a little, .013 in the middle too. By person it is -.013 with a standard error of .005, so it is more than chance. Seen by place, which had no limit, the 104 low voices lose .013 at the slider's end as well. Over all 609 sounds the mean is -.0035. UTMOS goes from 1 to 5. Nobody has listened.

**Limit 8.** When a sound is made in parts, as the page does, the first order of a sentence decides which way up the voice goes in, and all later ones keep to it ([the sound that begins sooner](voice-shaper-sooner-2026-12-31.md), row 3). A sound made in one go decides for itself. So the two can differ from a sentence's second order on, and only there: none of the 223 first orders does, 73 of the 386 later ones do (57 of Pitch alone, 16 at the slider's end). Today's engine gives the other way up in the same 73. The plan said "all" and did not think of this, so by its words the limit is missed; the cut has no part in it. (Until a review looked, this note called the limit kept and gave another reason.)

## Who could hear it

People with at least one sound (third press, slider's end, Pitch alone) whose swings reach the threshold of hearing; the count "near" of the plan, today → with the cut.

| | 65 dB | 75 dB |
|---|---|---|
| 104 low voices up: headphones that go down to 20 Hz | 66 → 25 | 93 → 59 |
| small open earphones | 42 → 12 | 73 → 29 |
| a phone's loudspeaker | 0 → 0 | 4 → 1 |
| 66 high voices down: headphones | 3 → 2 | 30 → 10 |
| small open earphones | 0 → 0 | 4 → 1 |
| a phone's loudspeaker | 0 → 0 | 0 → 0 |
| 14 noisy low voices up: headphones | 12 → 1 | 12 → 5 |
| 25 deep voices down: headphones | 0 → 0 | 1 → 0 |

So on a phone's own loudspeaker the fault is hardly there. The earphones and the phone are made up (high-passes at 120 and 700 Hz), none was measured. The threshold is that of quiet; the voice itself covers some of it. At one place it got no better: high voices at the slider's end, 65 dB, near 0 → 1.

What is left lies, as far as looked into on the people used before, mostly in the 30 ms beside a stretch's end, in the grain engine's own sound.

## What else was seen

- **Why one voice lost 6.9 dB in the trial before:** mostly the ruler, which took the heave for her voice; partly a corner that stood over her creak (plan, section 1).
- Single pulses: the worst loses 4.4 dB. Where Praat reads a pitch far under the pulses (3.9 s in all 609 sounds), what stands there loses up to 3.2 dB in a sound.
- 28 of the 43 deep sounds have pulses slower than 60 a second. Their lowest partial stays within .07 dB.
- **A second count, by a review** (its own scripts and scorer; 86 other people of Common Voice 22, 41 of them used for other questions before; 84 had something to order, 163 orders): outside the voice none of 13.1 million samples differs, the lowest partial stays within .03 dB, the parts are the sound made in one go every time (there every order decided for itself). UTMOS: 40 noisy low voices moved up -.0175 (standard error .006), so this limit is missed there, too; 16 other low ones -.010; 28 deep ones moved down +.003.
- **Node is the page:** five of these orders (four people) given to the built page's own worker in headless Chrome, with the cut in the build: the furthest sample is 4e-12 away. Without the cut they lie .005 to .09 away, so the build did have it.

## If it is taken all the same

That would be a decision against the plan, and this note has to say so then. `git apply scripts/voice-preview/low-swings/cut.patch` puts in the cut, its tests, and a switch (`swings: true`) for the measuring's code, which has no cut. In a copy of this tree all tests of Voice Shaper pass with it. The tests notice eight of nine ways to break it. They do not notice if the corner looks only at the pulses next to it instead of .06 s around.

**Used up by this count:** the 226 people of `sets.py`: 82 LibriSpeech readers and 144 people of Common Voice 22, archives 4 to 6. That no study of Voice Shaper names them was checked by the script for Common Voice only. For the readers a review looked afterwards: none is in a note on Voice Shaper. But at least 43 of them had been in an unpublished study of whether voices are heard as a man's or a woman's, and 17 of the numbers stand in a note on "Likely heard as". Nothing of the cut was chosen on them.
