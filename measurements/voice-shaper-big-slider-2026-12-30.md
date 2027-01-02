# Voice Shaper: the rules of the big slider, without its look (2026-12-30)

Plan: [voice-shaper-big-slider-plan-2026-12-30.md](voice-shaper-big-slider-plan-2026-12-30.md), committed before anything here was counted. Where the slider leads and why: [voice-shaper-big-slider-sound-2026-12-30.md](voice-shaper-big-slider-sound-2026-12-30.md).

Asked first, answered first: **small moves are heard at once (within .05 s), the better sound is there 1.3 s after letting go and takes over in a rest. After a large move by finger it is silent for 1.2 to 1.3 s (.8 to 1.6), by key for 1.7 s, by "Lower" and "Higher" for 1.4 s; then the better sound is the first one heard.** On a computer where the better sound takes longer than 4 s, it is silent for 4.0 s after every large move. Without the network nobody waits, nor while its file is still on its way (since section 6).

Limits missed: one of part 3 (a check that has nothing to do with this change, on the edge by itself), one of part 4 (by .007). Everything else was met. Sections 6 to 9 were added on the same day, after somebody else had tried to break it: of their limits two were missed, each once (both sounds made ahead within 6 s: 8 of 9; one check of the browser test), three voices of section 1 were given wrong pitches, and section 9 says what this note had left out about the end of the slider at 255 Hz.

## 1. How long it is silent after letting go

`scripts/voice-preview/wait.mjs`, the built app in headless Chrome, 402 x 750, a finger, the microphone and the page's other networks running, three committed public voices, a sentence of about 4 s, three rounds of two small moves (2.6 to 3.5 semitones) and two large ones (8.6 to 9.4; the lowest one down only 6.2 to 6.9). **Corrected:** this note first called them "a woman, 225 Hz; a man, 105 Hz; a deep man, 91 Hz". The page reads them as 276, 157 and 147 Hz, and the second is a recording that had been raised by eight semitones. So there was no low voice in this count, and none whose slider ends at 255 Hz; section 7 has both. From the lifted finger to the first sound that is let out. The finger rests for .15 s before it is lifted. A desktop processor of 16 threads, 37 to 63 % busy, this measurement included. The network's file is the one on this computer; none is published yet.

| | moves | first sound, middle | from, to | made by | the better sound is there, middle |
|---|---|---|---|---|---|
| small, with the network | 18 | .01 s | 6 ms, 25 ms | quick engine, 18 of 18 | 1.27 s (1.07 to 1.81) |
| **large, with the network** | 18 | **1.30 s** | 1.08 s, 1.54 s | network, 18 of 18 | (the same) |
| large, no network | 18 | .01 s | 6 ms, 316 ms | quick engine, 18 of 18 | none comes |
| large, a damaged network | 18 | .07 s | 7 ms, 233 ms | quick engine, 18 of 18 | none comes |
| large, the network's sound held back by 6 s | 18 | 4.01 s | 4.01, 4.03 | quick engine, all | takes over while the quick one plays, all |

| limit | outcome |
|---|---|
| small moves: the quick sound first, within 500 ms, in every one | met, 25 ms at the most |
| large moves: the better sound first, the quick one never within 4 s | met, 18 of 18 |
| large moves: middle 2 s or less, none over 4.3 s | met, 1.30 and 1.54 s |
| "Making it…" from .25 to .45 s after the finger is lifted, until the sound begins, and not a moment while it plays | met: from .30 to .31 s, gone within 1 ms of the sound's beginning |
| no network, and a damaged one: the quick sound within 500 ms after large moves | met, 316 ms at the most, 36 of 36 |
| held back by 6 s: the quick one after 4.0 to 4.4 s, and the better one takes its place or is there for the next press | met: 4.01 to 4.03 s; it took over while the quick one was playing in 18 of 18 |

**Counted twice.** In the first run one or two of the 18 large moves of each case went to a pitch that had been made a round before (.1 semitone apart can be the same whole Hz): that sound is kept, and played after 0 ms. The plan wants every pitch a new one, so the steps between the rounds were made larger and all four cases were run again; the table is the second run. The first one without those moves: large moves with the network 1.28 s in the middle, 1.77 s at the most; no limit would have been missed in it.

A quick sound after a large move is there after .1 to .2 s; that it is not played is the choice this change makes (the grain engine is at its worst there), not a matter of time.

## 2. Made ahead

A build for the test only, with `BIG` switched on; the same three voices, three rounds.

| limit | outcome |
|---|---|
| both sounds there within 6 s after the result appears | met, 9 of 9: 2.5 to 5.2 s, middle 3.0; the first of the two after 1.3 to 3.0 s |
| a press on a side whose sound is there plays within 150 ms | met, 18 of 18: 34 ms at the most, always the network's |
| a press on a side whose sound is being made: one order for it, not two | met, 9 of 9; it plays 1.0 to 2.0 s after the press (.3 s after the result appeared) |
| a small move of the finger in that time: the quick sound within 500 ms | met, 9 of 9: 19 ms at the most |
| no order ahead while a session is recorded | met, 3 of 3 |

## 3. Today's page

`scripts/voice-preview-smoke.mjs`, all parts, five widths, with the network, without it and with a damaged one: 51 runs. **Missed: one check failed in 3 of the 15 runs of "trouble"** (360 and 402 px with the network, 402 px without), "one short word first: it goes on listening, and asks for a whole sentence". Everything else was as wanted.

- What it is: the check says .45 s of a word. The earlier pitch detector finds a pitch in 8 to 12 of its hops of 25 ms (60 tries with other noise and another beginning), and 8 are the least that counts as a word. So the check stood on the edge by itself, and nothing of this change is in the way of it (`listen.js` is untouched).
- Tried four times more at 402 px with this build, with the build of before, and with the build and the script of before: 12 of 12 passed, so this does not show that it also failed before; only the count of hops does.
- Afterwards, and not counted here: the word is .6 s long now (14 to 19 hops). Six runs of "trouble" with it (360, 402 and 1440 px, two each): all as wanted.

Checks changed or added because section 1 of the plan changes what is right: a new one, "a large move: the network's sound is the first one heard; until then it is being made" (without a network: the quick one, and nobody waits); and where an arrow key is held down until the end of Pitch, a large move, the page has 8 s instead of 4 to play.

**Once more with the changes of sections 6 to 8** (plan, part 9; with the voice detector and "Less noise" from this computer): all parts at five widths with the network, "walk" at 402 px also without it, damaged and with a server that never answers, "trouble" there with that one, too: 21 runs. **Missed: one check in one run** (1440 px), "nobody speaks for 8 s: it says so". The page was right: "I don’t hear you yet" stands there from 8 to 9 s, then come the last three seconds, and the check looked once, after 8.7 s and whatever the computer took. Not counted here: it waits for the words now, and that they are not there before; six runs of "trouble" with it, all as wanted. The "one short word" of above passed in all twelve.

## 4. Rough ends of phrases

One sentence each of 110 VCTK and 100 LibriTTS people (118 women, 92 men), read by the app's pitch network. The lowest pitch a voice can be made to comes from its 5th percentile, which has to stay at 75 Hz or over; now without pitches more than 7 semitones under the middle.

- It changes for 45 of the 210 (31 women, 14 men), always downwards, for 29 of them by 5 Hz or more.
- **Eight of the 118 women could be made lower by less than 4 semitones before, one of them by .8** (232 Hz, and no lower than 221): "Lower", and "More masculine" later, would have done next to nothing for them. Now it is 8 to 12 semitones for all eight (that one: 116 Hz).

The twelve that change most, all women, at the masculine end of the big slider (104 to 116 Hz), with the network:

| limit | outcome |
|---|---|
| UTMOS less the own recording: mean -.32 or better | **missed, by .007: -.327** |
| no voice at -.80 or under | met, the worst -.72 |
| middle pitch within 10 cents | met, 1.7 at the most |
| at most 7 % of the voiced time lost, in the mean | met, 5.9 %; over 7: three of twelve (9.6, 11.5 and 17.4 %) |

The quick engine's mean there is -1.09. How much of a sentence is rough does not say how much it loses: 18 and 14 % of the points in the two worst (-.72, -.61), but 17 % in the best (-.09). The rule is in the app all the same, a commit of its own that can be taken out by itself: put in by the project on 2026-12-30, not yet the user's decision.

## 5. The rules themselves

- `tests/voice-preview/master-test.js`: 20 checks over every own pitch from 70 to 330 Hz in half Hz, three widths of voice each; the places of seven voices as fixed values, worked out a second time from the formula alone. All met.
- `tests/voice-preview/session-test.js`: the events of the big slider, the waiting, made ahead, each with the slider 12 and 18 semitones wide.
- Beside the plan: 3,000 rounds of 30 random hands each (moves, presses, less noise, a session, a worker that dies) against a made-up worker that behaves like the real one. The script is not kept. It found one gap, older than this change: a slider let go by key or by "Higher" in the moment a session begins to be recorded got only the quick sound, and "Changed" never asked for the better one. Now it does.

## 6. While the network's file is on its way

Added after somebody else had tried to break it (plan, section 3, committed before anything of sections 6 to 8 was counted). **What they found is right: as built first, every large move was 4 s of silence as long as the network's file was not there**, though nothing better could come. The first minutes of somebody new on a slow line are just that. Now the worker says when it has the network, and only then the page waits.

One visit each with a woman and a deep man (section 7), eight large moves up in each, one every 5 to 7 s.

| | as built first | now |
|---|---|---|
| the file comes 25 s after it was asked for: moves before that | 4.03 s of silence (4.01 to 4.05), 4 of 4 | **.02 s (.01 to .17), 8 of 8, quick engine, no "Making it…"** |
| ... from 3 s after it on | 1.24 s (.96 to 1.43), network, 11 of 11 | 1.20 s (.92 to 1.62), network, 8 of 8 |
| the server never answers | 4.02 s (4.01 to 4.07), 16 of 16 | **.03 s (.01 to .17), 16 of 16, no "Making it…"** |

Both limits are met (the quick sound within 500 ms; from 3 s after the file on the network's sound first, within 4.3 s). The price: a large move in the first moments, before the network is there, is heard from the quick engine first, which is at its worst there; the better sound takes over in a rest or is there at the next press.

**What stays:** a computer that has the network but needs more than 4 s for a sound is silent for 4 s at every large move. How many phones that is, nobody has measured.

## 7. By finger, by key, by button, with a voice that is low

The same page, one sentence each of VCTK p276, p258 and p245: 233, 121 and 92 Hz to the page, so the sliders of the two men end at 255 Hz, 12.8 and 17.8 semitones up. The computer was 59 % (moves) and 72 to 75 % busy (presses), this measurement included. From the lifted finger, or from the last press, to the first sound.

| | n | as built first | now |
|---|---|---|---|
| small moves by finger | 17 | .01 s (.00 to .04), quick engine | .01 s (.00 to .04), quick engine |
| **large moves by finger** | 27 | 1.18 s (.90 to 2.79), network, 27 of 27 | **1.19 s (.82 to 1.64)**, network, 27 of 27 |
| ... of them over 12.5 semitones | 4 | 1.21 s (.92 to 1.42), 5 of them | 1.18 s (.89 to 1.37) |
| **large, two arrow presses** | 12 | 2.40 s (2.14 to 3.22) | **1.66 s (1.31 to 2.30)**, network, 12 of 12 |
| **large, one press on "Higher"** | 12 | 1.77 s (1.33 to 2.20) | **1.40 s (1.14 to 1.98)**, network, 12 of 12 |

- **All limits are met:** small ones within 500 ms; large ones middle 2 s or less, none over 4.3 s; "Making it…" from .30 to .31 s on after a finger, and gone within 2 ms of the sound's beginning; never a sound before the pause is over (1 s by key, .35 s by button).
- **By key and by button it had been longer than this note said**, which gave the finger's time only. The better sound was ordered when the pause was over; now .12 s after the last press. A key that is held down orders none on the way.
- Eighteen small moves were made; one lay on a whole Hz that had been made before and played at once: not counted.

**Made ahead (section 2) once more**, with these three voices and the repaired page: both sounds were there 2.3 to 4.6 s after the result appeared in eight of nine rounds. **In one it took 6.9 s, the limit is 6: missed** (the first round of all, the first of the two sounds alone 4.9 s; the computer was 65 % busy, and nobody has looked at how much of it was the network's own beginning). A press on one that is there plays after .05 s at the most, 18 of 18, with no new order; on one that is being made after .9 to 1.6 s, nine of nine without a second order; small moves in that time after .02 s at the most; none ordered while a session is recorded, 3 of 3.

## 8. Repaired without a count

Each has a test that fails without the repair (`session-test.js`, `shaper-worker-test.js`). All but the first are older than the big slider or came to light beside it.

- The waiting for a network that is not there (section 6).
- **A sound was lost for good:** "Less noise" got ready in the second between a key and its sound (or in the .35 s after "Higher"): nothing played until "Changed" was pressed.
- **"As you said it" within a second after a key** was cut off by the changed sound, and a "Changed" that had been stopped began again by itself.
- **A worker that was well was thrown away** 20 s after a slider had gone out and come back before its first sound was there, and the network with it; if "Less noise" was being made just then, the page said that it had not worked.
- The first sound of a setting still played when "Less noise" got ready: the better one, already with less noise, could take over from it.
- Random hands (the finder's script, a made-up worker with the real one's rules): "silence for ever" 29 and "a worker that is well is thrown away" 153 times in 6,000 rounds as built first, neither of them in 9,000 rounds now. **What is left:** a worker that hangs while "Less noise" is being made is given up only after 3 minutes, and until then it is silent.

## 9. The end at 255 Hz is further than the sound holds

Section 1 of the plan lets the Pitch slider go to 255 Hz for a low voice. This note did not say what was known about it:

- **With the resonance along, men at 255 Hz miss the limits of the [study](voice-shaper-big-slider-sound-2026-12-30.md) (section 4):** UTMOS -.46 in the mean (-.32 allowed), the worst voice -.82 (-.80). That is why the big slider ends at .7 of the way.
- **By Pitch alone it is worse.** Another count of the same day ([range](voice-shaper-range-2026-12-30.md)) has 14 men with pitch alone: -.54 at +12 semitones, where the first voice falls apart, -.78 at +14, -1.03 at +16, -1.34 at +18 (the worst voice -2.00). A voice of 92 Hz goes up by 17.7 to reach 255. That note's own advice is 12 each way and not more.
- The slider's end is a choice for reach, not for quality: 255 Hz so that a low voice comes to where most women speak. Nobody has listened to it.

## Not counted

How natural it sounds when Pitch alone is taken to its end (section 9: only what is known from another count). A real finger, a phone, Safari and Firefox, a slow computer (only the held-back sound stands for it), an ear.
