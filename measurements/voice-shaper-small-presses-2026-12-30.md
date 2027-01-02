# Voice Shaper: small presses, only the better sound (result, 2026-12-30)

Plan, committed before any time was counted: [voice-shaper-small-presses-plan-2026-12-30.md](voice-shaper-small-presses-plan-2026-12-30.md). In the app: [session.js](../src/voice-preview/session.js), [shaper-worker.js](../src/voice-preview/shaper-worker.js), [master.js](../src/voice-preview/master.js).

**In short.** A press on "More masculine" or "More feminine" goes one of ten places, like the buttons of the small sliders, and only the network's sound is ever played (both decided by the user). Because the next place is made while somebody listens, that sound now begins as soon as the rougher one did: .37 s after the press, of which .35 are the pause in which another tap may follow. Before, the good one was there 1.7 s after a press on a small slider's button. It is silent for longer where nothing could be made ahead: four quick taps (1.7 s), a press right after the result (2.0 s), the first press on a small slider (1.7 s). On a page that is really slowed it is silent for some six seconds a press. After two reviews one rule was changed the same evening: with a small slider set by hand one press could still jump, now it cannot ([below](#what-two-reviews-found-and-what-was-put-right)). **Two limits are missed**: on the Pitch slider three sounds a way are made that nobody hears, not two; and at voices of 75 and 76 Hz a press can go 1.65 semitones, not 1.6. **Phones are not measured.**

## What was decided, and what follows from it

| | |
|---|---|
| A press on a big button | one of ten places, from wherever it stands; several within .35 s are one move, and every tap counts; the same by key and with a screen reader. Where the ends lie has not changed |
| A place that would sound like the one before, or like the middle or the end it is going to | is passed. Only voices whose way on that side is very short have such places: the woman of the counting, 279 Hz, is at the end of "More feminine" after two presses |
| A small slider was set by hand first | what was set keeps its distance from the big slider's line on every place. So a press is the same small step of both from where they stand, and as many back undo it. The middle and the ends then lie beside the line by that distance: a voice of 157 Hz ends at 220 Hz after ten presses on "More feminine", at 277 when "Higher" was pressed four times before |
| At an end | the button is spent: nothing jumps, and a press plays once more what is there. With both small sliders at their own ends that is so wherever the big thumb stands |
| Back to the voice as it was said | Reset; or a finger or the mouse that lets go of the big thumb on "You"; or both small ones back at "you". Not a press that comes by the middle: it is one small step like the others |
| "This is only a small change." | stands at the end of a side whose whole way is small, never after a step in between, and not when somebody has gone further by hand |
| The sound | one for a setting, made once a slider is let go. The grain engine's own sound does not leave the worker |
| When it cannot be made | "The changed sound could not be made. Are you online? Press again to try." Nothing plays; "As you said it" does. The next press has a new worker, which fetches everything again |

**Made ahead**, one at a time and only while nobody waits: the next place on the side the slider went to that was moved last, then the one on its other side; on a new sentence the first place of both sides, the longer way first. Who goes on one way has one sound made for every press. Who stops leaves two that nobody asked for. Going back makes nothing: the last 12 are kept, which is one side of the big slider and two more. Given up at once when something else is asked for; nothing on another tab, while the next sentence is spoken, or while a session is recorded.

## The times (`wait.mjs`, a desktop 28 to 87 % busy, headless Chrome at idle priority, three voices, both builds at the same time)

From the press to the start of the sound, seconds; middle / nine of ten / worst. "Before" is commit 619a9b52, whose first sound was the rougher one; its big buttons went to the end with one press.

| | now | limit | before: first sound | before: the good one there |
|---|---|---|---|---|
| press by press, 1.5 s apart, all (164 presses) | **.37 / .59 / 2.5** | 1.0 / 2.5 | .37 / 1.65 / 2.2 | 1.7 / 2.2 / 2.5 |
| ... the big slider | .36 / .39 / .8 | | one press: .03 | |
| ... Pitch | .37 / 1.3 / 1.9 | | .37 / 1.8 / 2.2 | 1.8 / 2.1 / 2.5 |
| ... Resonance | .37 / .74 / 2.5 | | .37 / .38 / .4 | 1.7 / 2.3 / 2.5 |
| ... the first press of a way | 1.5 / 2.5 / 2.5 | | .37 / .38 / .4 | 1.6 / 2.3 / 2.5 |
| listened to the end, from the second press on | **100 % within .5 s** | 95 % | | |
| four in a row, from the last | **1.7 / 2.4 / 2.6** | 2.5 / - / 4 | .38 / 1.5 / 1.9 | 1.5 / 1.9 / 2.4 |
| .3 s after the result | 2.0, worst **2.5** | worst 5 | 1.1, worst 2.3 | |
| played sounds that are not the one sound of their order; made twice | **0; 0** | 0; 0 | | |
| made and not heard, for each of the 18 ways press by press | big slider 1, Resonance 1 or 2, **Pitch 3** | 2 | | |

**The missed limit** has one cause: when somebody begins with a small slider, the two first places of the big one have been made already, and nobody hears those. It costs a phone one sound more than was planned, once a sentence. Not made at all would cost everybody else the wait at their first press on the big slider, which is what most people press; so it stays.

On the build with the repairs, press by press once more, the big slider and Pitch, the woman and the man (69 presses, computer 45 % busy): .37 / .38 / 1.5, from the second press on all within .5 s, no strange sound, none made twice, not heard 1 and 3 a way. The same as above, so the other counts were not repeated.

By place, middles (s): the big slider .38 .36 .37 .36 .36 .36 .37 .36 .36 .37; Pitch 1.67 .37 .37 .37 .36 .36 .37 .36 .37 .37; Resonance 1.73 .37 .37 .37 .37 .38 .36 .37 .37 .36.

A sound takes 1.2 to 2.7 s of one processor here (middle 1.6) for 3 to 4 s of speech. In one row of taps no sound was counted: the voice had reached its lowest pitch at the first of them, and its sound began before the last tap.

**A slow device, as near as it can be made here** (`--slow=3`, Windows): the page's process, with all its workers, has one logical processor and shares it with three threads that only count. A sound then mostly takes 7 to 10 s for 3 s of speech, about five times as long as otherwise. It is still no phone. One voice (the woman), the big slider and Pitch; seconds from the press, middle / nine of ten / worst; no limit was set:

| | now | before: first sound | before: the good one there |
|---|---|---|---|
| press by press, each 1.5 s after the last sound began (32 and 22 presses) | 5.9 / 8.0 / 12.2 | .38 / 4.1 / 4.2 | 7.1 / 8.4 / 8.6 |
| four in a row (7 and 4) | 7.8 / 8.4 / 8.4 | .57 / 4.1 / 4.1 | 8.1 / 9.1 / 9.1 |

So who presses on quickly there looks at "Making it…" for six to eight seconds. Three presses in a row took eleven to twelve; why is not known, other work on the same processor is likely. That is the price of playing only the good sound. (An earlier count here said 3.8 and 5.4 s. It had only the network's own work done five times over while everything else ran at full speed, and is replaced by this one.)

## What makes an order take so long, and what was done about it

One run of the engine in Node, 4 s of speech, a busy computer: the network 1.8 of 2.2 s, in 7 pieces; the grain engine .06 to .17, the network's inputs .15 to .18, the join .14 to .22; the first order .3 more for reading the recording and .06 for the pulses, which are kept.

- Nothing is worked out twice. Gone are a pause of .06 s before every order (it was there because a slider that moves used to order all the time) and the copy of the first sound.
- The network is now made ready while the user speaks, not only its file fetched: .8 s here, for who presses at once.
- No sample of the finished sound has changed: six orders of two voices through the engine of before and of now, with the real network, are the same number for number.

**Playing the first part while the rest is made** is not built. What stands in the way, for whoever takes it up: a piece of .5 s of sound takes .26 s here, so it could begin after some .7 s; but the join gives every stretch of voice one level and the whole recording one direction (which way up the network's wave is), the peak limit is one for all of it, and the player sets both sounds to the same loudness, which needs the whole sound. On a device that takes longer for a piece than the piece lasts it would run dry, so there the beginning has to wait until what is left takes less time than what is still to be heard.

## What two reviews found, and what was put right

**One press could still jump**, once a small slider had been set by hand. The distance of what was set shrank on the way inwards, was forgotten in the middle and on the other side, and at the end was waited for. Random hands on all six buttons, 40,000 rounds of 14 moves, voices from 75 to 320 Hz; the old rules on 20,000 rounds:

| presses on a big button | old rules (314,607) | now (628,939) | limit |
|---|---|---|---|
| more than 1.6 semitones, or more than one step of resonance | 28,872; worst 209 Hz, or 15 steps | **51; worst 1.65 semitones (8 Hz), never more than one step** | none: **missed** |
| against its name | 12,257 | 0 | none |
| one on and one back is not the same sound | | 0 | none |
| the thumb moves, the sound does not | 557 | 0 | none |
| a place is passed that would have sounded different | | 0 | none |

The 51 are all at voices of 75 and 76 Hz. The limit was a tenth of the longest way and too little for the rounding: down there one whole Hz is a fifth of a semitone. It happens there without anything set by hand, too (82 to 90 Hz). Nothing was changed for it. With drags between the presses (503,871 presses, no limit set): 34 over 1.6, worst 1.63, nothing else.

What it costs: the ends are no longer the same for everybody who presses ten times, only for who has not touched a small slider; and in .4 % of the random presses the thumb runs over more than five places at once, where all the places between sound the same (a voice whose pitch has no way left, at its last step of resonance).

**Also put right**, each held by a unit test that fails without it:
- Going back stopped at other places than going there, where some places sound alike. Now the same ones.
- "Past your goal" stood beside a voice that lies beyond its goal by itself, and also when it was brought nearer. Now only beside a sound that was taken out there.
- "Less noise" stopped working when the voice maker's file could not be had, though it needs nothing of it.
- A saved file could be named for another setting than its sound, when less noise came while it was made; and a save could wait for ever when a new sentence was taken meanwhile.
- The line on the screen said to press once "to hear it". One press is hardly heard by itself, so it says "a few times".
- The screen reader said "in the middle" for a sound that is not the own voice, and nothing about it. Now with its Hz.
- Several quick taps are not to make an iPhone's page larger (`touch-action`; not tried on one, and no test).

**Known, and left as it is:**
- One press alone is hardly heard: at 157 Hz it is 5 Hz, a quarter of what people just hear as a change. How big a place is was decided as a tenth of the way.
- A download of the voice maker's file that stands still in the middle is told only after two minutes. One that fails is told at once.
- A screen reader says nothing while a sound is made; only the ring and "Making it…" show it. At an end the big button is not announced as used up, only the place, "10 of 10". Nobody has tried either with a real screen reader.
- Voices whose way on a side is very short get there with fewer than ten presses, so ten presses there and ten back do not end at "You".

## The page

`voice-preview-smoke.mjs` on the finished build, with the network: every part at 360, 402, 448, 1024 and 1440 px, and walk, goal and `lost` at 1280 too, the low windows, narrow phones and large letters, and the keyboard alone: all as wanted (1,845 checks). `lost`: the network's file not found, damaged, and a server that never answers; one line and no sound, "Less noise" all the same, then the file is there again and the next press has it. On the build from before the repairs the new checks fail: 4 of the walk, 1 of the goal, 2 of `lost`, 1 by key.

Sixty-eight parts of the change and of the repairs, each taken out once in memory: the unit tests notice every one. Two were found that way: a state that nothing depended on (it is gone), and a finger on the slider while it becomes known where the voice lies, which no check had held.

Found on the way and repaired: after a session recording that ended with "Mic off" the tab stayed silent until the page was loaded again; with letters twice as large "your goal" became "fits your goal" on a row of its own, and everything under it moved.

## Limits

One desktop, never a phone, Safari or a real microphone. **The network's file is not published:** a build from the repository alone has no changed sound and says so at every press. It has to be published before this goes into `main`.
