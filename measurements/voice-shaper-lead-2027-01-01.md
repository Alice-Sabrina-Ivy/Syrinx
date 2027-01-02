# Voice Shaper: no silence before a sound (2027-01-01): not taken

Plan, written before the count: [voice-shaper-lead-plan-2027-01-01.md](voice-shaper-lead-plan-2027-01-01.md).

**In short.** Every sound of the tab begins with the half second of silence that is kept before a sentence. A rule that leaves it out was built and counted. **It missed its limit on people's own microphones: 29 of 120 sentences were marked as beginning too late, 1 in 100 was allowed. Five other limits could not be counted at all, because the plan's mark for "here the sentence begins" was a bad one.** So the rule is not in the app, and the half second is still there.

## What was counted

| limit | result | |
|---|---|---|
| 1. Still room, VCTK and EARS: too late, none | the mark does not work there | **not measured** |
| 2. Louder rooms: at most 1 in 100, latest .03 s | the same | **not measured** |
| 3. By first sound (s, f, h): none over .03 s | the same | **not measured** |
| 4. The softer mark: at most 2 in 100 | no recording was still enough for it | **not measured** |
| 5. In the middle of something heard: at most 1 in 100 | the same | **not measured** |
| 6. Common Voice as it is: at most 1 in 100, none over .03 s | high voices 15 of 60, low voices 14 of 60, all by more than .03 s, the most 1.23 s | **missed** |
| 7., 8. The silence that is left | the same as 1 | **not measured** |
| 9. A press whose sound is there already: middle at most .55 s to the voice | .47 s (before: .85) | kept |
| 10. Six presses .7 s apart: each heard with at least .1 s of voice | 36 of 36, at least .22 s (before: 6 of 36) | kept |
| 11. A sound that is still being made: never later than before in the middle; runs dry: none | first press .97 s (before 1.38), four quick taps .87 s (1.10); none | kept |
| 12. Going over from one sound to the other: the same place | to the sample in the player's own test; seams.mjs was not run with the rule | kept as far as tested |
| 13. The saved file: byte for byte | the same, for a made-up sentence and a made-up changed one | kept as far as tested |
| 14. The tab's chunk, at most 26 KB | not looked at with the rule | not measured |

9 to 11: the built page on a desktop that was half busy, three public voices (a woman, a man, a low one), before and after side by side: 53 presses, 36, and 6 and 12. No phone.

## The mark was bad, and that is the plan's fault

"The first 10 ms less than 35 dB under the loud parts" was to say where a sentence begins. In VCTK the recording's own noise lies only 37 dB under them (in the middle), and the pieces of EARS begin in the middle of speech. So the mark stood on the very first 10 ms in 275 of 320 recordings, in the noise or in a sentence that was going on already. By it 311 of 313 sentences in the still room would begin too late, and with the whole half second nearly as many: that number says nothing, for the rule or against it. It should have been looked at before the plan was committed. The first look had been on LibriTTS, which is stiller.

With Common Voice the mark mostly works (two of 120 recordings are too loud for it), but not everything it finds is speech. Looked at afterwards, so this is no count:

- 18 of the 29 marks lie before the half second that is kept: today's version does not play what is there, either. Many are one short burst with silence behind it, as from a key or a mouse. Nobody has listened to them.
- In 13 of the 29 something over the mark's level goes on right up to the place where the rule would begin; two of these are the recordings that are too loud. The other 11 (9 in 100) are its real misses, or may be: a soft first sound or a breath that goes on for so long that the rule takes it for the room.

So the limit is missed with a stricter reading of the mark, too. The softer mark of limit 4 was meant for VCTK and EARS, where it could not be used. 57 of the Common Voice recordings are still enough for it, and there the rule began too late in 19, by .03 s and more: that speaks against the rule as well. The commit that took the rule out says that 29 of 120 "began to play after their first sound": that is too much, it is after the mark.

## Two things to know for a next try

- **The wait for a sound that is still being made** ([parts.js](../src/voice-preview/parts.js) `waitFor`) is never less than nought. Who begins further in then waits for nothing: four quick taps were answered .7 s later than before. With a wait that may be less than nought they came .2 s sooner. Both are out again, as the page does not need it now.
- A new rule needs a new plan, people who are not used up here, and a mark that was checked first against each recording's own noise, best from where the words lie in the recording.

The rule, its made-up sentences and the count stay in [scripts/voice-preview/lead/](../scripts/voice-preview/lead). During the count one sixth stopped with an error of the script (a take that began with the piece of sound that was on its way as the page began to listen); that was repaired and this sixth done again, with no change for the others.

People: [README.md](README.md).
