# Voice Shaper: the sound begins sooner (result, 2026-12-31)

Plan, committed before anything was counted: [voice-shaper-sooner-plan-2026-12-31.md](voice-shaper-sooner-plan-2026-12-31.md), its second half after two reviews and before the second count. In the app: [parts.js](../src/voice-preview/parts.js) (when it may begin), [maker.js](../src/voice-preview/engine/maker.js) (the parts), [shaper-worker.js](../src/voice-preview/shaper-worker.js) (sends them), [session.js](../src/voice-preview/session.js) (puts them together), [playback.js](../src/voice-preview/playback.js) (plays them one behind the other).

**In short.** Until now nothing was heard before the whole changed sentence was made. Now the sound begins as soon as its first part is finished and the rest will be there in time, and it is the same sound, sample for sample. On a desktop four quick taps are heard after .7 s instead of 1.9, the first press on a small slider after .4 instead of 1.6. On a page that is really slowed, where an order takes ten seconds, **it is some two seconds sooner, no more**: four taps after 9.3 s instead of 10.9. **Three of the nineteen limits are missed**: on the slowed page the first press and four taps gain less than was asked for (8), press by press the middle is .3 s later than today's instead of no later (9), and a short sentence needs up to 2 MB more memory (14). All limits that concern the sound itself are kept. **Phones are not measured.**

**It was counted twice.** The first count, that morning, kept all sixteen limits, and then two reviews found clicks where parts meet, a beginning that was left out, and a few more faults that its counts could not see ([below](#what-two-reviews-found)). They are repaired, and everything here is the second count, of the repaired code, on 60 new people; only the replays are the first one's, because when a sound may begin has not changed.

## The sound

60 sentences of 60 people (10 women and 10 men each of VCTK, LibriTTS-R and people's own microphones; 1.8 to 8.3 s, 14 of them under the 3 s of the plan, because there were not enough longer ones of new people), four orders each; today's engine is commit 34d080a5.

| | limit | counted |
|---|---|---|
| 1 every piece the player gets is a piece of the finished sound | all | **240 of 240** orders in Node, all 331 played sounds in the page |
| 2 the finished sound against today's, the same way up, before today's limit for peaks | 1e-9 | **not one sample differs** (229 orders) |
| 3 which way up, where today's four orders agree (53 sentences) | none differs | **none** |
| ... in the seven where they contradict each other today | told | 11 orders of 28 are turned over now, so that all four agree |
| 4 loudness as played, changed against "as you said it": worst / 95 of 100 | .7 / .3 dB | **.43 / .22** (middle .02) |
| ... the highest sample as played | 1 | **.90** |
| 5 where parts meet, 36 sounds pressed at ten moments each, 1920 joints | -90 dB, 1e-4 | **-104 dB, 9.3e-5** (the player of the first count: -40 dB, .15) |
| 6 the next part does not come, 120 sounds: the largest step as it ends | the sound's own | **a quarter of it**, then silence; all 120 say that they ran dry |
| 17 a running sound card that takes 10 to 100 ms at once, 100 hand-overs, from 391 ms before the last part ends to 46 ms after | none joined wrongly without a word; none that comes .25 s before or earlier called too late | **none of 100; none of 12**. The 51 joined ones are the sound itself to 3e-8; 49 came too late for their card and were called so |
| 18 the page, recorded beside its loudspeaker: at full speed, on a 44.1 kHz card, with its own thread slowed six times, and somebody who speaks at once; 63 first plays in parts, 294 joints | at most 1 ms of the beginning missing, no part more than a sample out of place, no first sample twice | **nothing missing, every part in its place, none twice**; at most 7.5e-8 from the second play, which is in one go (the 45 at the card's own rate) |
| 19 an order after one that was given up once it was known which way up the voice is | as after a finished one | **the same parts**, six sentences of six |

- **Which way up (row 3).** The network's voice can come out one way up at "+3" and the other way up at "+11" of the same sentence, mostly with people's own microphones: here in 6 of their 20 sentences and 1 of the 40 others, in the review's count in 10 of 27 and 3 of 36. Nobody hears which way up a voice is, only whether the network's part and the grain engine's fight each other where they cross. Now the first order decides for all of a sentence, also where it is hardly sure, and a later order that would have been surer of the other way pays with 1 to 3 dB less level for the 8 ms in which its voice fades in and out. Left like that: asking anew every time would cost those sentences the early beginning.
- **Row 4** counts as the player does it: both sounds as loud as the softer one of the two. No stretch had to be made softer for its peaks in these 240 orders. In the one of the review's 378 that was played up to 1.001 it is one stretch, by .1 dB, and the highest sample is .990.
- **5** is closest at a recording of 16 kHz, where the browser itself turns the parts into the sound card's rate; at 48 kHz it is -157 dB.

## The time

From the press to the start of the sound, seconds; middle / nine of ten / worst. "Today" is the build of 34d080a5, at the same time beside the new one.

**This computer** (60 to 70 % busy, 40 in the first count), three voices, 205 presses in each build:

| | limit | today | now |
|---|---|---|---|
| 7 four quick taps (35) | middle 1.1 | 1.88 / 2.55 / 3.2 | **.72 / 1.07 / 1.4** |
| 7 press by press, 1.5 s apart (164) | middle .45 | .36 / .47 / 2.0 | **.38 / .39 / 1.2** |
| ... the first press on a slider (18) | | 1.59 / 1.96 / 2.0 | .43 / .77 / .78 |
| .3 s after the result (6) | | 2.50, worst 4.1 | 1.21, worst 2.8 |

.35 s of every one of these are the pause in which another tap may follow, .02 what the player needs. All of a sound was there 1 s after it had begun (middle), 1.8 at the latest.

**A slow device, as near as it can be made here** (`--slow=3`): the page has one logical processor and shares it with three threads that only count. An order took 10 to 11 s in the middle (7 to 22). It is still no phone. Each build was counted on both processors in turn.

| 127 presses in each build | limit | today | now | first count: today → now |
|---|---|---|---|---|
| 8 four quick taps (46) | middle .85 of today's | 10.9 / 17.7 / 24.6 | 9.3 / 14.4 / 20.5 (.86) **missed** | 10.1 → 7.3 (.72) |
| 8 .3 s after the result (12) | middle .85 of today's | 13.8 / 17.2 / 17.8 | 12.2 / 20.0 / 20.9 (.89) **missed** | 12.9 → 10.5 (.81) |
| 9 press by press (69) | middle no later | 6.7 | 7.0 **missed** | 8.5 → 7.6 |
| 9 ... nine of ten | no later | 13.2 | **12.0** | 11.3 → 11.0 |

- **Why two counts of the same thing differ so much:** two builds side by side never have the same load. In the first count the new one's four taps fell on quick orders, in the second on slow ones. What does not depend on that is the same sound in the same order, when it began and when all of it was there, which is when it would have begun until now. That measure was thought of afterwards, so it decides no limit; but it is the same in both counts: **sooner by 2.1 and 2.2 s after four taps** (nine of ten at most 2.8), 1.6 and 1.8 s on the first press, 1.3 and 1.3 s press by press. That is .8 of the time until then after four taps, .9 on a first press: what the first count's note said, "7.3 instead of 10.1", was too much.
- **Press by press** a sound that begins sooner is also left sooner for the next one, which then finds less made ahead: what is gained at the one press is lost at another.

**Replays** (first count): the measured pieces of the slowed page, on 60 sentences' own schedules, at five speeds. Middle / nine of ten.

| times slower | an order's first sound, today | now | first order of a sentence | press by press, 1.5 s after each sound began: today | now | runs dry |
|---|---|---|---|---|---|---|
| 1 | 1.72 / 2.72 | **.67 / 1.00** | 1.70 / 2.79 → 1.16 / 2.21 | .35 / 1.13 | .35 / .79 | 0 |
| 2 | 3.30 / 5.37 | **1.58 / 2.41** | 3.26 / 5.43 → 2.27 / 4.41 | 1.71 / 3.75 | 1.41 / 2.46 | 0 |
| 3 | 4.95 / 7.93 | **2.96 / 4.61** | 4.84 / 8.07 → 3.58 / 6.78 | 3.29 / 6.36 | 2.87 / 4.80 | 0 |
| 5 | 8.10 / 13.27 | **6.13 / 9.71** | 8.02 / 13.52 → 6.66 / 11.59 | 6.56 / 11.58 | 6.22 / 10.00 | .17 % |
| 8 | 13.06 / 21.06 | **11.13 / 17.66** | 12.81 / 21.29 → 11.35 / 19.16 | 11.42 / 19.36 | 11.23 / 18.04 | .33 % |

- **No order begins later than today** (row 10), and it runs dry in at most .33 % (limit 1 %), by some hundredths of a second, once by a quarter.
- **They promise more than the page kept**: at five times slower 8.1 → 6.1 s for an order's first sound, two seconds, as in the page; but "never later" is counted order by order at the same load, and says nothing about a row of presses.
- **What it is good for:** the first press, quick taps, a small slider, on devices up to about three times slower than this desktop. **What it is not:** who presses on every second and a half on a device five times slower waits nearly as long as before (6.6 → 6.2 s). There the network cannot keep up, and only a faster way to run it would help.
- **Single presses can wait longer than today** in that way of using it: more than .1 s longer in 3 % of the presses at full speed, 17 % at three times slower, 29 % at eight. The sound before began sooner, so the next press comes sooner, too, and finds less made ahead. The tenth sound of such a row is still heard earlier, by 1.4 to 2.8 s in the middle from twice as slow on; never later up to three times slower, but in 3 % of the rows at five and in 13 % at eight, by 2.2 s at worst.
- **The first order of a sentence gains least**, because which way up the voice is has to be known before anything of it can be heard: that is so before the end in 38 of the 60 sentences.
- **When it was not finished but given up**, by a press to the other side, say, the next order had to find that out once more, and began .4 to 1.2 s later than it could. Since the second count it is kept as soon as it is known (row 19).

## What it costs

| | limit | counted |
|---|---|---|
| 11 runs dry in the page | never in 60 presses at full speed, 30 slowed | **none** of 205, none of 127 |
| 12 made twice while it is kept | never | **never** |
| 13 a whole order in parts against today's | +3 % | **+.8 %** in the middle, the sum .7 % less |
| 14 the worker's arrays at their highest, 21 sentences | +10 % | **missed for short ones.** Under 2.6 s: up to **+22 %** for the first order of a sentence (10.9 MB, 8.9 today), up to +20 % for the later ones; from 2.6 s on at most +9.5 %, from 3.7 s on about as much as today or less |
| ... the page | one row of samples, as today | as today |
| 15 the tab / its worker / every page load, gzip | 26 / 15 / +1 KB | **25.1 / 8.5 / +.2 KB** |
| 16 an order that does not ask for parts (Training's) | byte for byte today's | **240 of 240** |

**Memory**: what is missed is 1.9 MB at most, and the largest amounts, those of long sentences, are no larger than today (30 MB for 6.8 s, 32 today). The first count had only looked at sentences of 3.2 s and more; the repairs changed nothing in it. Left like that. A first version had needed up to 29 % more, because it kept eight rows of samples while the network ran; three of them are gone.

## What two reviews found

The first count pressed every sound at .1 s, looked at the player only with a clock that stands still (an OfflineAudioContext), and never listened beside the loudspeaker of the page. One review did, the other let random hands use it for 37,500 rounds.

| found | how often | now |
|---|---|---|
| **A click where a part begins**: its first sample twice as loud | 46 of 410 joints, up to .08 as played; in 6 of 104 plays it may have been audible | the part's gain is shut until its turn |
| **The first part up to 12 ms late against those behind it**: a jump at the first joint | 5 of 100 sounds, on a slowed page or a 44.1 kHz card | the work first, then the clock; ordered a little ahead of it; where it really begins is asked afterwards |
| **The beginning left out**, 8 to 131 ms, and no way in | nearly every sentence's first play; mostly the quiet before the voice | " |
| **Silence, and "No sound comes out"** although nothing is wrong: it had begun with next to nothing there | rare: a voice from the first moment on, and a computer held up just then | it begins only when .05 s are there, in the place where it would begin |
| A part that comes in the last moment joined wrongly, on sound cards that take 50 ms and more at once | 12 of 52 hand-overs there | what the card takes at once counts as gone; too late is too late, and it runs dry as it should |
| Which way up forgotten when an order was given up | see above | kept as soon as it is known |
| A sample over 1 | 1 order of 378, 1.001 | a stretch never goes over .99 as it is played |
| "Less noise" cannot be had: the sound that was heard broke off and came anew | whenever its files fail late | it goes on; anew only when the worker had to give it up |
| The bar in the button went on from where it was when a sound began anew | after running dry, after Reset | it begins with every sound |
| After running dry the wrong sound was the one that was waited for as a whole | rare | the one that ran dry |
| A file that is waited for while nothing plays, without a word | after Stop | "Making it…" |

- **The beginning is .02 s later now** on an ordinary sound card (.01 s and the .01 it takes at once), for both sounds.
- **Not changed:** that the first order decides which way up (row 3), see there.

## When something comes between

| | |
|---|---|
| Another press, a slider, Reset | silence at once; the work on the old one is given up |
| "As you said it" in the middle | the sentence plays on from the same place; the other one is still made. Back: it goes on where the sentence is, as soon as the rest will be in time from there |
| Stop | silence; it is made to its end and kept. Pressed again: from the beginning, from what is there if the rest will be in time |
| Save | it goes on playing; the file waits for all of it. Stopped meanwhile: "Making it…" until the file is there |
| "Less noise" comes on, another tab, a session is recorded, a new sentence, Delete | silence; the part counts for nothing. After "Less noise" the new sound plays by itself, else only when it is asked for |
| "Less noise" cannot be had | one line says so, and the sound goes on |
| The worker dies, hangs or fails half way | it stops, "The changed sound could not be made", nothing of it is kept; the next press starts anew |
| **It runs dry** | it fades out, "Making it…" stands on the button, and once all of it is there it plays from the beginning |

Each has a test. Every new part was taken out once: 68 in the first count, 89 by a review, which found 15 that no test noticed, and 40 in the second, the changed ones among them. Five of the 15 were not needed and are gone, the others have tests now. What only a count or a look notices: the last digit of a sound with too high a peak (row 16), and that the worker says it had to give an order up when taking the noise out breaks off half way.

The random hands of the review once more, 6000 rounds on the repaired code, 57,800 changed sounds played: no old or wrong sound, no hole, no bar that goes on from where it was after running dry. Left: the bar lies beside the sound after the computer had slept in the middle of it (20 times); what was pressed just before the sleep plays when it wakes (7).

## Quicker without another sound

The two low-passes over the whole sentence that only ask which way up the voice is are left out once that is known: every order after a sentence's first is spared them. The network is nine tenths of the rest (.28 s for a second of sound; the pieces of a sound put together .017, the grain engine .035, the network's inputs .016), and nothing else in it was worth touching.

## Not measured

Phones, Safari, Firefox. The rule that says when a sound may begin has its numbers from a slowed desktop: a phone that grows hot in the middle of a sentence and slows down by more than half will run dry, and then says "Making it…" as above. Nobody has listened to it; there is nothing new to be heard but the start, sample by sample.

Again: `node scripts/voice-preview/wait.mjs [--slow=3 --cpu=14]`, `node scripts/voice-preview/seams.mjs [--live]`, `tests/voice-preview/{parts,maker,maker-net,maker-inputs,shaper-worker,playback,session}-test.js`.
