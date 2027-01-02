# Voice Shaper: a pitch slider in whole Hz, and "New sentence" that listens at once (2026-12-30)

Plan: [voice-shaper-hertz-plan-2026-12-30.md](voice-shaper-hertz-plan-2026-12-30.md), committed before anything here was counted. **Two limits are missed (parts 1 and 3); no limit was moved.** What was looked at beside the plan is marked so.

## Result

| part | limit | outcome |
|---|---|---|
| 1. the made sound has the pitch on the screen | every sound within 1 Hz or 1 % | **missed: 32 of 86 sounds are outside** (network 18 of 43, grain engine 14 of 43), the worst by 10.1 % |
| 2. engine in the browser = the measuring's own, at fractions | 100 dB under the sound | met: 124.6 dB at the worst; pulses and grain sounds number for number |
| 3. dragging | longest task under 50 ms; plays within 500 ms after lifting; the Hz on the screen; nothing older later | longest task 45 ms, right Hz and nothing older in all: met. **500 ms: missed**, 1 of 3 on the final build (562 ms) |
| 4. a finger | every whole Hz by key and by finger; no change on lifting or on touching the thumb again | met on the final build, after two repairs |
| 5. "New sentence" after a playing sound | nothing of the page's sound in the sentence | met |

## 1. The pitch of the made sound

Eight voices of 81 to 239 Hz, 43 wanted pitches (5 forbidden by the 75 Hz rule are left out), both engines, read with Praat. With the recording's own reading brought to the page's number, 18 of 86 are still outside, the worst by 12.2 %. So by the plan's words it is not only the page's number for the recording that differs.

Beside the plan, to see why:

- **The move itself is exact.** Made sound against recording, moment by moment (Praat, where both have a pitch): the middle error of a sound is .53 % at the worst for the network and .11 % for the grain engine; all 86 are within 1 %.
- **What differs is the middle.** Two readers do not call the same moments voiced, and in a voice with much creak or a wide melody that moves the middle a lot: one recording is 117 Hz to the page and 105 Hz to Praat before anything is done to it. That voice has 7 of the 32; three others have 24, by 1 to 2.5 %; one has a single one, three have none.
- Read with the app's own pitch network instead of Praat: 16 of 86 outside, half of all within .5 %, the worst 7.9 % (that same voice, wanted 234 Hz).

The screen says "162 Hz" without "about": the voice is moved by exactly what leads from its own number to that one. Another program that reads the saved file can give a middle that is 1 to 2.5 % away, for a creaky voice more.

## 2. Fractions

`whole.py`, voices of 91 and 226 Hz, steps of +9.986, -1.732 and +4.327 semitones with 0, +5 and -9 % of the formants: 124.6 to 127.4 dB under the sound. Nothing in the engine rounds; the cache key is the wanted Hz.

## 3. Dragging

402 px wide, a finger to and fro over the whole slider, a move every 16 ms for 5 s, a sentence of 4 s. Headless Chrome at idle priority on a computer that was about 40 to 97 % busy with other work, so the times are high.

| build | orders in 5 s | main thread busy | longest task | lifted, it plays after (ms) | of that, before its own making began (ms) |
|---|---|---|---|---|---|
| before the change (steps) | 56 to 101 | 7 to 13 % | 45 ms | 450, 378, 325, 360, 489, 392 | 38 to 118, one unknown |
| whole Hz, before the repair | 255 to 289 | 14 to 17 % | 33 ms | 360, **611**, 264, 486, **538**, **555** | 215 to 316, two unknown |
| whole Hz, final build | 286 to 290 | 15 to 18 % | 45 ms | 386, **562**, 315 | 35 to 48 |

With an order at every Hz the worker was nearly always busy with a place the finger had left, and the sound that counts waited for that one. Now it begins nothing before the slider has stood still for 60 ms or is let go (`STILL_MS` in `shaper-worker.js`); this repair was made after the first count. The 562 ms are 514 ms of making that one sound on the busy computer and 48 ms of waiting. Nothing piles up: one order waits at the most, the newest.

"Unknown": the sound was there already, or the time was not written down.

## 4. A finger

On a phone of 360 px the rail is 300 px long. One pixel is .42 Hz at 91 Hz, .76 at 165, 1.18 at 255 (voices of 91 and 226 Hz have the same rail, an octave to either side) and 2.1 Hz at the top of a voice of 227 Hz. So up to about 215 Hz a pixel is no more than 1 Hz; over that a finger has to move by less than a pixel, and Lower / Higher go by 10 Hz.

The first build missed the limit: Chrome keeps the first 15 px of a finger to itself, then the thumb jumped by them, over 5 to 7 whole Hz. The second build did not jump, but its thumb stayed so far behind the finger that the last 11 Hz were not reached on the rail. Now it stays a little behind and catches up on the way: the ends are reached before the edge of the screen. (In the first count six more values at the top were missing because the test read the number before it was drawn.) Final build, both voices: all 96 and all 341 whole Hz by key and by a finger that moves by a third of a pixel; lifted, and touched again up to 13 px beside the middle, the number stays.

Beside the plan: a finger that rolls by 3 px as it is lifted does not change what it had rested on.

**Lower and Higher go by 10 Hz**: at 91 Hz a clear step (a ninth of the voice), at 220 Hz a small one that is still heard, and 10 is a number one can count with. With steps of 5 it would take 15 presses from 91 to 165 Hz instead of 8; with 20 only one or two places would lie in the narrowest goal (145 to 175 Hz).

## 5. "New sentence"

- In the built app (360, 402, 1024 and 1440 px), a microphone that hears the page's sound for .4 s after it was stopped: "One moment" for .7 s, then "Your turn"; the sentence that is said 10 s later is taken, 5.05 s long with 4 s of speech and half a second at either side, with its own pitch.
- Somebody who only reads has 30 s; after 20 the page says that it hears nobody yet, after 30 it stops and says "No hurry". The sentence before is kept, and "Back to my last sentence" leads to it also while it listens.
- With the microphone off the same press turns it on and it listens; refused, the page says why.
- By key it shows the line and reads it out but does not listen yet: a screen reader would speak into the open microphone. "Say a sentence" is the next stop of the Tab key.

## 6. After a review

What was found and is repaired, and the limits: section 3 of the plan. Built app, 402 px, made-up microphone, the real voice detector. **All four limits are met.**

| | before | now |
|---|---|---|
| 1. taps of 0 to 400 ms on the rail, both sliders | of the seven on Pitch the four under .12 s played nothing | 14 of 14 play by themselves, a flick of .1 s and Chrome's own tap gesture too |
| 2. two murmurs of .45 s before the new line is said | "That was too little" | it still listens; the sentence after them is taken without them (5.05 s). One murmur, coughs and a chair: as before |
| 3. halts of 1.2, 1.7, 2.3 and 3 s inside the sentence | the last two: only the first part | 4 of 4 whole |
| 4. a line without a halt, three voices, 4 s of speech | | over 1.9 to 2.1 s after its last sound (limit 2.6) |

Beside the plan, the price: 2.6 s of speech are over after 2.1 s, too; only 2.1 and 1.6 s of speech, less than a line takes at an ordinary pace, are over after 3.6 s instead of 2. Done ends it at once.

Also changed: with the mouse only the thumb itself is taken hold of, a click beside it goes there; at the lower end every voice is told that it goes no lower, as at the upper end.

Known and left: a new line is waited for for up to a minute if murmurs come again and again; a halt of more than 3.5 s, or of more than 2 s once there were 2 s of voice, still ends the sentence, and after the first "Say a sentence" 2 s do, as before; a first part with less than .86 s of voice before a halt of 2 s is let go as a noise; an echo of the page's own sound that lasts .8 s or more makes the page ask for "A whole sentence" although nobody has spoken (nothing of it is taken).

## Not counted

A real finger, a real loudspeaker and room, a screen reader, Safari and Firefox, a phone's speed. The echo of a room longer than .7 s would still be heard. Nobody has listened to the sounds of part 1.
