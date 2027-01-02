# Voice Shaper: the sound begins sooner (plan of the count, 2026-12-31)

Written and committed before anything of it is counted on the people below or in the page.

**Decided by the user, not by this count:** only the good sound is ever heard, the network's; no quick stand-in, no lower quality on slow devices. So on a slower device it is silent for long: until now nothing plays before the **whole** sentence is made. Counted on 2026-12-30: 1.7 s after four quick taps on a desktop, 6 to 8 s a press on a page that is really slowed ([note](voice-shaper-small-presses-2026-12-30.md)).

**What is built:** the network goes through a sentence from front to back. Its first stretches are finished long before the last one, and they are the very sound that is heard today. So the sound begins as soon as its first part is finished **and the rest will be there in time**; while it plays, the rest is made.

## How it is built

1. **Parts.** After every piece of the network those stretches of voice that are complete are joined to the grain engine's sound as before ([maker.js](../src/voice-preview/engine/maker.js)), and what is final is sent. A part ends where the next stretch of voice begins. The page puts the parts together in one row of samples. What it plays is taken from that row, and that row is what it keeps, saves and plays again: there is one sound, not two.
2. **When it may begin.** After every piece the worker says how long to wait still. For everything that is to come: the work that is left until then, at the pace of this order so far, half as much again and .2 s to spare, less the moment at which it will be needed ([parts.js](../src/voice-preview/parts.js)).
3. **Loudness.** The player sets both sounds to one loudness, and for that it needed the whole. Now it takes the grain engine's sound, which is there before the network begins and whose level every stretch gets anyway. For every changed sound, so there is one rule. The limit for peaks at the end of an order (finish.js) then has no use here: the player has its own.
4. **Which way up.** The network makes every voice the way up its teachers had it, and the join turns it over where the recording is the other way up. Until now each order decided that for itself, from the whole sentence. Now it is decided once for a sentence and kept: as soon as it is sure (a likeness of .5 after .6 s of voice), else at the end of the first order.
5. **When it runs dry:** it fades out, "Making it…" stands on the button, and once all of it is there it plays from the beginning.

**Seen before** (a first look on 45 public sentences of 45 people, by replaying measured times; these people are used up): the numbers .5, .2 s, .5 and .6 s, and what a piece costs, come from there. With them the replay ran dry in 0 to .5 % of the orders. It also said that somebody who presses again 1.5 s after each sound has begun gains almost nothing on a device five times slower than this one: there the network itself is too slow.

## People and devices

- **People:** 60 other ones, 10 women and 10 men each of VCTK, LibriTTS-R and people's own microphones (Common Voice), 3 to 8.5 s, one sentence a person, none of them in the first look. Four orders each: +3 semitones and 5 % of the formants, +11 / 18, -3 / -5, -11 / -17. For the page the three committed public voices.
- **This computer**, a desktop with other work on it. **The slowed page** (`wait.mjs --slow=3`): the page's process with all its workers on one logical processor, beside three threads that only count; an order takes about five times as long. **Replays** at 1, 2, 3, 5 and 8 times the time: the measured pieces of the slowed page on the schedules of the 60 people. No phone.
- **Today** is the build of commit 34d080a5, counted at the same time beside the new one, each on a processor of its own.

## Limits

| the sound | limit |
|---|---|
| 1. Every piece of a changed sound that the player gets is a piece of the finished sound of its order (in the page, every played sound) | all, sample for sample |
| 2. That finished sound against today's, before today's limit for peaks and with the same way up, 240 orders | nowhere more than 1e-9 (-180 dB) apart. Not nought: a low-pass works in blocks of 4096 samples, and one whose end is not there yet is rounded another way in its 16th digit |
| 3. Which way up: orders that differ from today, in sentences whose four orders agree today | none. In the others (today's four orders contradict each other) it is told |
| 4. Loudness as it is played, changed against "as you said it" | at most .7 dB, 95 of 100 within .3; no sample over 1 |
| 5. Where parts meet: what comes out of the player's own graph in an OfflineAudioContext, part by part, against the same sound in one go; a sound at 48, 44.1 and 16 kHz, a sound card at 48 and 44.1 | the difference at most -90 dB of the sound, and nowhere more than 1e-4 |
| 6. The same when the next part does not come: the largest step from one sample to the next in the last 30 ms | no larger than the sound's own largest |

| the time | limit |
|---|---|
| 7. Page, this computer, three voices: four quick taps / press by press (1.5 s apart) | middle 1.1 s (today 1.7) / middle .45 s |
| 8. Slowed page: the first press .3 s after the result, and four quick taps | middle at most .85 of today's |
| 9. Slowed page, press by press | middle and nine of ten no later than today's. How little it gains is told |
| 10. Replays: an order's first sound is later than today; press by press the middle, nine of ten | never; no later than today's at any slowness |
| 11. Runs dry | page: never in 60 presses at full speed and 30 slowed; replays: at most 1 % at each slowness |
| 12. Made twice for the same setting while it is kept | never |

| what it costs | limit |
|---|---|
| 13. A whole order, in parts against in one go, the same orders in turns in Node | middle at most 3 % more |
| 14. Memory for one order: the worker's arrays at their highest; the page's samples of a sound beside what is being played | at most 10 % more; one row, as today |
| 15. `bundle-budget.mjs`: the tab's chunk / its worker's / every page load | 26 KB / 15 KB / 1 KB more |
| 16. An order that does not ask for parts (Training's): its messages and its sound | byte for byte today's |

A limit that is missed is reported as missed. If one of 1 to 6 is missed, it is not taken into the app.

---

# After two reviews (added on 2026-12-31, committed before anything of it is counted)

The [first result](voice-shaper-sooner-2026-12-31.md) kept all sixteen limits, and two reviews then found what its counts had not seen. **Limits 4 and 5 are missed after all**, 5 because the script pressed at one moment only, at which it happens to go well:

| found | where | what is done |
|---|---|---|
| Where a part begins, its first sample is often played twice as loud (46 of 410 seams, up to .08 as played): its gain stands open until its turn, and the turn is rounded up by a last digit | [playback.js](../src/voice-preview/playback.js) | the gain is shut from the beginning |
| The first part can lie 3 to 12 ms later than the ones behind it, and the first play of nearly every sentence leaves out its first 8 to 131 ms: the clock is read, then the work is done | " | the work first, then the clock; the sound is ordered a little ahead of it, and where it really begins is asked afterwards |
| On a sound card that takes 50 ms and more at once, a part that comes in the last moment is joined wrongly and not called too late | " | "too late" is .01 s **and what the card takes at once** (`baseLatency`); the same is the "little ahead" above |
| With less than .05 s there, nothing is set down, and the page says that no sound comes out | ", [session.js](../src/voice-preview/session.js) | it begins only when so much is there, in the place where it would begin |
| A stretch of the network's voice can have a higher peak than the grain engine's sound, which the loudness is set by: 1.001 as played in one of 378 orders | [maker.js](../src/voice-preview/engine/maker.js) | a stretch that would go over .99 as it is played gets softer until it does not. All others stay as they are |
| Which way up the voice is was kept only at the end of an order, against point 4 above | " | as soon as it is known |

What else was found has no number in it (a sound cut off when "Less noise" cannot be had, the bar in the button, a press that waited for all of the wrong sound, a file that is waited for without a word, tests that were missing).

**People:** 60 further ones, 10 women and 10 men a row as above, none of them in either count before or in a review. Four orders each, as above, against the build of 34d080a5.

| | limit |
|---|---|
| 1 to 3, 13, 16 | as above, on the new people. In 2, an order in which a stretch was made softer (4) is counted apart and told, with how much |
| 3, told besides | how many of the 60 sentences contradict themselves in the build of 34d080a5, by row: the review found 13 of 63, 10 of them among 27 own microphones, not 3 of 60 |
| 4 loudness, highest sample as played | as above |
| 5 where parts meet: the 36 sounds, each pressed at ten moments by chance instead of one | as above, for every one of the 360 |
| 6 the next part does not come | as above, at chance moments |
| 17 the player on a **running** AudioContext (cards that take 10 to 100 ms at once), its output recorded beside the loudspeaker; the next part handed over 200 to 20 ms before the one before it ends, 100 times | none is joined wrongly (more than 1e-3 from the sound itself) without being called dry; none that comes .25 s before the end or earlier is called dry |
| 18 the page, recorded the same way, at full speed, on a 44.1 kHz card and with its own thread slowed six times: at least 60 first plays | none lacks more than 1 ms of its beginning, in none is a part more than one sample out of place, no first sample of a part is there twice |
| 19 an order after one that was given up once it was known which way up the voice is, the six sentences of the review | its parts are the same as after one that was finished |
| 7, 8, 9, 11, 12 | as above, both builds anew |
| 15 | as above |

Row 10 (the replays) is not repeated: when a sound may begin has not changed. Rows 14 and 13 are: one more pass over a stretch, no new array.
