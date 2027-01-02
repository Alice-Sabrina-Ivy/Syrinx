# Voice Shaper: how far can the pitch go before a voice stops being one? Plan (2026-12-30)

**State: the plan, committed before any sound of it was made or counted.** Result: `voice-shaper-range-2026-12-30.md`. Limits are not moved after a number has been seen; what is added later stands at the end with its time.

The question comes from the user (2026-12-30): the pitch slider shall go 12 semitones each way, and further if that still works. Today nothing over 10 can be set. e1 practised moves of about -9 to +9 semitones; the grain engine (the quick version, played first) blends neighbouring pulses from +7.5 to +9.5 on. Semitones are the unit of this note only; the user sees Hz.

## What is made

Engines: **e1** (`e1-new`, the file the try-out uses), in the app's own sound with every correction at use, and the **grain engine** alone (`grains.js` of this branch, key 2a3cd59a47). 23 measuring voices, one sentence each: 14 men (81 to 143 Hz), 9 women (150 to 239 Hz).

| who | semitones | resonance |
|---|---|---|
| men, up | +6, +8, +10, +12, +14, +16, +18 | on the line of real people, 100 (e^(.0135 st) - 1) %, whole per cent, at most the slider's 26: +8, +11, +14, +18, +21, +24, +26; and 0 % |
| women, down | -4, -6, -8, -10, -12 | the same line: -5, -8, -10, -13, -15; and 0 % |
| women, up | +4, +8, +12 | line (+6, +11, +18) and 0 % |

Down only where the app allows it: the 5th percentile of the pitch (values from 75 Hz up) stays at or above 75 Hz (`pitchLimits`). How many voices are left stands in the table; a step with fewer than 4 is not judged.

## What is counted

- **UTMOS** less that of the person's own recording. So far it was counted only for voices made under 230 Hz. Looked at before this plan, on real people only: people over 235 Hz (VCTK) get 4.22, those of 160 to 215 get 4.06, men 4.03 to 4.08; it does not punish height by itself. So all voices are counted here, and those under 230 Hz are shown beside them.
- **Distance from recordings of real people of that pitch**: D, N, AASIST (`belongs.py`). Only where real people of that place exist: at least five others of the same corpus within 2 semitones of the pitch a voice was moved to. (100 VCTK people reach 257 Hz, 40 EARS people 248.) A step where fewer than 7 of the 14 men have that is given without D.
- **Pitch**: middle, 95 %, lost. **The old pitch**: `ripple` as measured so far for steps up to 10; it reads the new harmonics that a dozen old ones reach, and from +14 on those are 4 or 5, too few for a fit, so there it reads as many as two dozen old ones reach and is shown without a limit. `lines` between the new harmonics. At +12 and -12 every old harmonic lies on a new one or midway, `lines` is blind and `ripple` too at +12: there the wave of half the new pitch is read instead (a doubled voice), against the known sound of the same order.
- **Clicks** at the seams, **standing lines** over 600 Hz inside the voice, **harmonics to noise**, **unevenness**, level.
- **Likeness** to the own recording (speaker network): shown, no limit. Every honest move costs some.
- **Ceilings**, beside the table: (a) real men of EARS who read the same text once in their usual and once in a high voice (`highpitch`): what a real larynx loses in UTMOS and how many semitones it rises; lowpitch for the way down. (b) The recording merely played faster or slower by the resonance's share alone (that moves its pitch by only 1.3 to 4 semitones): what the resonance costs without any engine. A recording played faster by the whole pitch step would raise the resonance by 41 to 183 % and is no ceiling of this order.

## The rule for "it still works"

For one engine, one direction and one kind of resonance (line, 0 %) a step works when all of these hold. The answer is the last step up to which every step works.

1. **UTMOS, mean**: at most .10 under the same engine's own at the nearest step (+6 line for men, -4 line for women down, +4 line for women up), same voices. Why .10: it is half of the lead that e1 has over the grain engine at +6/+10 (.19), and three times what one voice's number wobbles for nothing (.03). Who gives that away sounds no better than the quick version did at the step that is used most.
2. **No voice falls apart**: none is .8 or more under its own recording. (The plain vocoder, clearly a machine, loses .86 on the mean of the men.)
3. **Pitch**: mean distance of the middle at most 10 cents; at most 7 % of the voiced time lost (recordings 2.4 %).
4. **The old pitch**: ripple at most .3 dB (up to +10, and down); lines at least 25 dB under the voice going up, 22 going down (that is the grain engine's at -3/-16, a step the app has had). At +12 the wave of half the pitch at most 1 dB over the known sound's.
5. **Clicks** at no more than 1 % of the seams. **No standing line** over 1.5 dB that the recordings do not have (281 and 562 Hz excepted, as in the plans before).

Beside it, not part of the rule: if D at a step lies more than .24 further than at the first step (so much one person differs from the next), the step is called "works, with a doubt". All of this is a machine's opinion: **UTMOS and D have never been compared with an ear at such steps.** The last word is the listener's, on the page.

What is allowed on the slider follows from the network, because its version is what stays; where the grain engine ends earlier the note says so, since the quick version plays first.

## The app's code

`whole.py` (the app's own JavaScript against the measuring's Python) on one man and the highest woman at +12, +14, +16, +18 and -12, limit -100 dB; time per second of sound of `reshape()` and of `makeVoice()` at +6 and at +18, limit 1.5 times. Reading: every clamp, table and buffer that depends on the step.

## The page

Three men who are not on "Real or made 4" with the same sentences, one low, one middle, one higher, each with one sentence at six heights in rising order, and the question which is the last one that could still be a real person. Buttons carry the resulting pitch in Hz. Rising order is a choice for quickness: it invites a late "stop" (one gets used to it), so the answer is read as an upper limit.
