# Voice Shaper: no silence before a sound (plan of the count, 2027-01-01)

Written and committed before anything of it is counted on the people below.

**The fault.** What the tab keeps of a sentence begins half a second before its first voice ([listen.js](../src/voice-preview/listen.js) `EDGE_S`), because an "s", an "f" or a breath before it has no pitch. The player plays that half second, too. In the built page a sound that was there already began .385 s after the press, and then it was still for .46 s: the voice came after some .85 s. Of six presses .7 s apart the first five were cut off after .36 to .38 s, all of it silence.

**What is built.** Both sounds, "As you said it" and "Changed", begin at the sentence's `lead` ([lead.js](../scripts/voice-preview/lead/lead.js); that day it was in `src/voice-preview/`), worked out once from the recording; "Less noise" changes nothing of it. The saved file and the engines keep the full half second.

**The rule.** From the first pitch back for as long as the sound, or its upper half, stands 6 dB over the room (the softer third of what lies before), gaps of up to .06 s allowed; then .06 s more, and at least .1 s before the pitch. Where the room is less than 33 dB under the voice: .3 s before the first pitch. Where the first pitch comes sooner than .4 s (somebody spoke as soon as it listened): all of it. Where the voice detector heard a voice before the first pitch (5 in 100 of the first look: a first word can be without one), that moment stands for the first pitch in all of this; added half an hour after the rest, before anything was counted.

**Seen before.** The rule was made on 572 sentences of LibriTTS. A first look on 80 of those people (159 sentences), this time through the app's own code, showed no voice that begins too late; with 30 dB instead of 33, 2 of 159 in a room 30 dB under the voice, by up to .03 s, so it is 33. These people are used up.

## Who and where

[sets.py](../scripts/voice-preview/lead/sets.py), by chance, none of them used for the rule (for other questions of Voice Shaper most of them were):

- **VCTK**, 30 women and 30 men, by the first sound of the sentence: one that begins with "s" or "sh", one with "f", one with "h", one with something else, as recorded and not cut by us. 240 sentences.
- **EARS**, 20 women and 20 men (evaluation only), two pieces each of a text that is read aloud, with their breaths. 80.
- **Common Voice**, their own microphones in their own rooms, two each of 30 with a high and 30 with a low voice. 120.

Rooms for the first two: as recorded ("still"), hiss 35, 30, 25 and 15 dB under the loud parts, and recorded rooms (ESC-50: rain, wind, machines, typing, a clock) at 35 and 25 dB. Common Voice only as it is.

Every sentence is said into the REAL pitch worker with the networks, the REAL hook and the REAL `listen.js` ([takes.mjs](../scripts/voice-preview/lead/takes.mjs)): the first pitch is the first one the page draws.

**Where a sentence begins** is asked of the clean recording: the first 10 ms less than 35 dB under its loud parts (the level that a tenth of it has), and the next 10 ms too. A softer mark at 45 dB, where the recording itself is stiller than 50. "Too late" is more than .005 s after the mark.

## Limits, women and men apart

| | limit |
|---|---|
| 1. Still room, VCTK and EARS: begins too late | none |
| 2. Rooms with hiss or recorded, each one: begins too late / the latest | at most 1 in 100 / .03 s |
| 3. By first sound (s, f, h), all rooms together: later than .03 s | none |
| 4. The softer mark, still room: more than .03 s late | at most 2 in 100 |
| 5. Begins in the middle of something that is heard (a breath): the clean recording is over -40 dB before and after the place, still room | at most 1 in 100 |
| 6. Common Voice as it is: too late | at most 1 in 100, none by more than .03 s |
| 7. Silence that is left, middle / nine of ten: still room | .12 s / .2 s |
| 8. ... rooms of 30 dB and louder | .3 s / .35 s |

In the built page, before (7fc86635) and after, by [wait.mjs](../scripts/voice-preview/wait.mjs), from the press to the first voice:

| | limit |
|---|---|
| 9. A press on the big slider whose sound is there already | middle at most .55 s |
| 10. Six presses .7 s apart: every one is heard with its voice | all, at least .1 s of it |
| 11. A sound that is still being made (the first press, four quick taps): its voice | never later than before in the middle; runs dry: none |
| 12. Going over from one sound to the other | the same place, to the sample |
| 13. The saved file | byte for byte the one of today |
| 14. The tab's chunk | at most 26 KB gzip |

A limit that is missed is reported as missed, and if it is one of 1 to 6, 11, 12 or 13 the change stays out.
