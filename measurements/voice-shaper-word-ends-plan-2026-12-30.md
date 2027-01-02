# Voice Shaper: what stands behind a word has the old pitch (plan, 2026-12-30)

Written and committed before any candidate below is built or scored. The scripts are in `scripts/voice-preview/word-ends/`.

## The fault

The engine moves the pitch between the pulse marks of a voice (`engine/grains.js`). Behind the last pulse of a word it moves only the resonance. In a room the echo of the word still sounds there, and it has the pitch of the *recorded* voice: a soft hum of the old voice behind each word of a changed one. Since 2026-12-30 only the voice maker's network is ever heard inside the voice; consonants, pauses and these echoes still come from the grain engine, so what counts is the joined sound.

That is wrong whatever an ear says of it. So it is counted against a known truth, and nobody is asked to listen: the clean voice is moved by the app, and the same room is laid over it afterwards. That is how it would sound if the changed voice had been in the room.

## What was already seen

- **Earlier the same day** (23 people, one passage, 5.5 s each, one step to the far end): the old pitch behind 18 of 35 ends in rooms for men moved up, 5 of 17 for women moved down, 16 to 17 dB under the voice; in the truth 0 and 1. Two repairs were tried there. **A**, the pulse marks may run on a little further and over less alike periods: 11 to 8 of 21 ends behind a real phone, 7 to 2 of 14 in a made-up room. **B**, marks run on at the last period while the sound dies away: 11 to 9 and 7 to 0. Both leave more than a third in real rooms, where an "s" lies over the echo or the echo wobbles. The limit under which nothing is built is 15 %, so they cannot win and **are not candidates here**. They would also change what the network is told, and with it the voice itself.
- **While this plan was written** (the first group below, moved by the app as it is; nothing repaired; the table: its first 89 of 184 recordings, all men): the measures of the next section, what they say of the truth and of sounds that are wrong on purpose, and in which bands the old pitch is. Share of the moments in which it repeats, men up, far, rooms, today / in the truth:

| after the last pulse | 60 to 600 Hz | 600 to 900 | 600 to 1500 | 1500 to 2500 | 2500 to 4000 |
|---|---|---|---|---|---|
| 0 to 40 ms | 46 / 6 % | 21 / 16 | 9 / 7 | 7 / 8 | 2 / 2 |
| 40 to 80 | 42 / 5 | 17 / 13 | 6 / 5 | 6 / 7 | 1 / 2 |
| 80 to 120 | 31 / 5 | 13 / 11 | 6 / 4 | 7 / 6 | 2 / 2 |
| 120 to 160 | 19 / 7 | 13 / 12 | 4 / 3 | 5 / 4 | 2 / 2 |
| 160 to 200 | 17 / 8 | 9 / 9 | 3 / 3 | 5 / 5 | 1 / 1 |
| 200 to 600 | 5 / 4 | 4 / 4 | 2 / 2 | 3 / 3 | 1 / 1 |

So nearly all of the fault lies **under 600 Hz**, and it lasts some 200 ms. The first idea, to move everything under 1.8 kHz, touches three times as much consonant and breath as it has to.

## The measures, and whether they are sound

`measure.py`:

- **`old()`**, unchanged from the look that found the fault: ends with .15 s of pause behind them; 25 to 55 ms after the last pulse the old period repeats (likeness over .5, and .15 more than the new one), at most 35 dB under the voice.
- **`places()`**, new: the same question every 10 ms, up to .6 s behind the end or up to the next voice, and only from 60 to 600 Hz, where the fault is. It also sees what `old()` cannot: gaps *inside* a sentence, where the echo of one word reaches into the next, and an old pitch that comes back later (a repair that stops after .3 s could hide from `old()`).
- **`comb()`**, new, without any likeness: how far the partials of the old voice stand over what lies between them, 20 to 120 ms behind an end. Shown, no limit.
- **Distance from the truth**: thirds of an octave from 80 to 500 Hz, 100 ms at a time, in the .3 s behind each end. (The draft had 300 Hz to 6 kHz every 10 ms. That mostly counts how two echoes differ by chance: with another draw of the same room behind every word, which is as good as a repair can be, women moved down came out no nearer than today. In the form above that perfect repair is nearer for 23 of 23 people: 2.9 against 4.4 dB for men, 2.7 against 3.8 for women.)

At a gap inside a sentence even the truth has some 20 % (the last weak pulses of the voice itself); what counts there is what is over the truth's. Neither likeness can tell a move of one semitone from none (their search is 6 % wide). There only harm is counted.

Sounds that are wrong or right on purpose, and today's, the whole first group (men up / women down, far, four rooms, 523 / 293 ends of which `old()` counts 246 / 129; with half the way as well 492 / 258, and today 37 / 34 % of them):

| behind every end | old pitch, `old()` | old pitch for 30 ms or longer, `places()` | in gaps under .13 s | new pitch where the truth has none |
|---|---|---|---|---|
| the truth | 4 / 0 | 5 / 3 % | 21 / 18 % | 0 / 0 % |
| **today** | **88 / 44** (36 / 34 %) | 36 to 48 / 27 to 43 % | 75 / 72 % | 0 / 0 % |
| another draw of the same room (one room only) | 1 of 47 / 0 of 30 | 7 / 3 % | 15 / 11 % | 0 / 0 % |
| nothing at all | 0 / 0 | 0 / 0 % | 0 / 0 % | 0 / 0 %, but 10 dB from the truth, another draw 3 |
| a buzz at the new pitch, as loud as what was there | 0 / 0 | 0 / 0 % | 0 / 0 % | **18 to 21 / 8 to 10 %** |
| the truth with the old voice planted, 10 dB under | 212 / 113 | 70 to 94 / 70 to 95 % | | |
| 15 dB | 170 / 96 | 54 to 86 / 53 to 82 % | | |
| 20 dB | 123 / 75 | 35 to 61 / 40 to 65 % | | |
| 25 dB | 72 / 41 | 22 to 30 / 21 to 36 % | | |

So the measures find most of a planted fault down to 15 dB under the voice and half of it at 20, find next to none in the truth, and no wrong repair gets through all of them: silence and a buzz keep the first limit and fail others. A hum of 120 Hz under a man of 115 Hz counts as "old pitch" in the truth too; with a hum everything is held against the truth.

## The candidates

All of them only in `reshape()`, only behind the end of a stretch of voice, only for a move of the pitch. What the network is told does not change. **C**: the low part of what stands there (its resonance is moved already) is set down again in grains, one a period of the old voice and two periods long, at the new period: the last one before the end, moved, and the pulses go on from the last one that was set down. As loud as what stood there, from moment to moment (20 ms). Over the cut everything stays as it is. It begins inside the last pulses, where the network's sound still covers it, and ends, faded, at the next voice, after .3 s, before a rise of 6 dB over the softest of the last 40 ms, or where the low part is within 3 dB of the recording's still moments or (added while the candidates were written, before any of them made a sound) 40 dB under its loud voice: the measures look at nothing softer than 35.

| | under | only where the recording repeats at the old period there |
|---|---|---|
| C18 | 1800 Hz | - (the form of the first idea) |
| C9 | 900 Hz | - |
| C18a | 1800 Hz | yes: likeness .35 or more at that place or a period before |
| C9a | 900 Hz | yes |

"Only where it repeats" is for breath, creak, a fan and other people: moved, they would get a pitch that they never had. The .35 lies well under the .5 at which the measure hears a pitch.

**In reserve**, only if none of the four keeps limits 2 to 7 or none comes under 15 %: **E**, an echo made anew: the changed voice's last moments through noise that dies away, coloured and levelled from moment to moment as what stood there.

## People and rooms

**First group, for choosing:** the 23 EARS people of the look before (14 men up, 9 women down), another passage, 9.5 s. Clean; "near" and "near2", the real echo of a phone in hands-free position (AIR: office, meeting room, kitchen, two of them for each person); "arm", a made-up furnished room at about 35 cm; "close", the same with the direct sound 11 dB stronger; and "arm" with a fan 20 dB under the voice, with a mains hum 25 dB under, with a second person 12 dB softer. Steps: far (up 9.8 semitones and +18 %, down 9.5 and -15 %), half of that, and one press (1 semitone, 2 %) for clean, near and arm.

**Second group, once, for the winner only:**

- 24 VCTK people (12 men up, 12 women down) who are not held back and were in none of this day's looks, four sentences each. Rooms not used for choosing: REVERB small (far position), medium (near and far), AIR hand-held. Clean and medium (near) also with one press; small also with a fan, a hum or a second voice (8 people each).
- 24 people's own microphones (Common Voice 22, not those of the looks before). They have no truth: limits 1, 3, 4, 6 only.
- What may go wrong: 6 singers (vocadito), 6 EARS people told to speak low (their ends creak), who were not in the first group, and 6 of the VCTK recordings at 44.1 kHz. Clean and in a room.

At least 150 ends of `old()`'s kind in rooms for each direction, or the result says that there were too few. EARS, AIR and Common Voice sounds only ever measure; nothing of them goes into the repo or the app.

## Limits

All on the second group, up and down each. "Rooms": far and half, all rooms without fan or hum.

| | what | limit |
|---|---|---|
| 1 | rooms: ends with the old pitch, `old()` | at most 10 %; louder than 15 dB under the voice at most 1.5 % |
| 1b | rooms: time at the old pitch, `places()`, gaps inside a sentence and later moments included: what is over the truth's | at most a third of today's |
| 2 | ends where the new pitch repeats for 30 ms or longer and the truth has it nowhere | at most 3 points more than today |
| 3 | level in the .3 s behind an end against today: over 3 kHz / from 100 to 1800 Hz | within .5 / 1.5 dB at 95 % of the ends |
| 4 | the voice itself, from its first pulse to 12 ms before its last one | 60 dB or more under the voice is all that differs |
| 5 | clean recordings: time that is moved behind ends | at most 1.5 % of the voice |
| 5b | with a fan, a hum, a second voice | not further from the truth than today (middle person); limit 2 |
| 6 | coarse damage: a sentence that loses .8 or more on UTMOS against today | none. Smaller differences are not read |
| 7 | rooms: nearer to the truth than today | at least two thirds of the people |
| 8 | time of an order | at most 3 % more |
| 9 | one press; the singers, the low voices, 44.1 kHz | limits 2, 3, 4, 6; not further from the truth than today by more than .1 dB (middle person) |

**Changed against the first draft of these limits, before any candidate:** 1b, 5b, 9 and the low half of 3 are new (nothing in the draft would have caught a silence behind words, an old pitch that comes back later, or harm at a small step). "None louder than 15 dB under the voice" became 1.5 % of the ends: the truth itself has such ends, 4 of 492 and 1 of 258 (today 23 and 6). Limit 4 said "the same to the last bit"; that cannot be, because the whole sound is brought to the recording's loudness afterwards and the join measures levels up to the last pulse. "At most twice as much time moved" with a fan or a second voice became 5b: in a room moving is what the repair is for, and how long it does so says nothing about harm.

**The choice:** of the candidates that keep 2 to 7 on the first group (5b included), the one that leaves the least of 1b, up and down together; that counts some hundreds of ends where `old()` counts some dozens. Within 5 points of today's excess the simpler one wins: without the likeness before with it, then the lower cut. If none comes under 15 % on `old()` in both directions, the reserve is built and goes through the same; if that fails too, nothing is built and the note says so. A limit that is missed on the second group: it stays out of the app, and that is reported as missed.

## The second round (written after the first was counted on the first group, before any sound of the second was counted)

Counted on the first group, 23 people, 750 ends of `old()`'s kind: today 37 / 34 % (men up / women down), the truth 1.6 / .4.

| | 1 `old()` | 1b over the truth's | 2 rooms; with fan, hum, second voice | 3 high; low | 4 | 5 clean | 7 nearer |
|---|---|---|---|---|---|---|---|
| C18 | 9.8 / 15.5 % | 23 / 43 % | 2.1 / .7; **4.0** / 2.2 | 99 / **94**; 100 / 99 % | **-55 / -49 dB** | **4.9 / 3.9 %** | 14 of 14 / 9 of 9 |
| C9 | 9.3 / **19.8** | 25 / 49 | 1.9 / .8; **3.6** / 1.5 | 100; 96 / 95 | **-55 / -49** | **3.5 / 2.4** | 14 / 9 |
| C18a | 9.8 / 15.5 | 26 / 44 | 1.5 / .3; **3.5** / 2.4 | 100 / 96; 99 | **-55 / -53** | **1.8 / 1.6** | 14 / 9 |
| C9a | 9.3 / **19.4** | 25 / 49 | 1.5 / .7; **3.6** / 1.5 | 100; 97 / 96 | **-55 / -53** | **2.0** / 1.2 | 14 / 9 |

So none of the four keeps limits 2 to 7, and none comes under 15 % for women. By the rule above it would be the reserve's turn. It is not built, because the count says what is wrong, and it is not how the sound is moved: **where a candidate moves the echo, the old pitch is gone** (C9a, far: 91 and 26 places left of 1472 and 458; the truth has 483 and 209 at the same ends all told). Nearly all that is left stands *behind the place where it stopped*: at "a rise of 6 dB" (an echo that wobbles; 52 ms after the end for men, 33 for women) and at "3 dB over the still moments" (or 40 under the voice: one soft moment, and it stopped for good). Another way to make the echo would stop at the same places. So the second round changes where it stops, on the same first group; the second group has not been looked at.

Taken from C9a: under 900 Hz, only where the recording repeats at the old period. **Gone are both of those rules**; the likeness alone decides, moment by moment, and may come back after a miss, up to .6 s or the next voice. The floor lies at 37 instead of 40 dB under the loud voice (the measures look at 35). It begins in the last 2 ms of the voice instead of the last 4: limit 4 is missed only by stretches of 3 to 5 pulses, whose level the join counts from so few of them.

| | likeness at least | the period |
|---|---|---|
| D35 | .35 | the last one before the end |
| D50 | .5 | the same |
| F35 | .35 | the last one, then the one that is found on the way (10 % a step, 20 to 25 % in all): an echo still holds the melody of the word |
| F50 | .5 | the same |

The rule of choice stays: those that keep 2 to 7, then the least of 1b, within 5 points the simpler one (D before F, then the higher likeness: it touches less). If none keeps them or none comes under 15 %, nothing is built.

## The third round (written after 251 of the 437 sounds of the first group were counted for the second, before any sound of the third)

The fault is gone in the second round: old pitch at 6 to 7 / 1 to 2 % of the ends, what is over the truth's 0 to 8 % of today's; and nearer to the truth for all 23 people. But all four do harm somewhere. D50, the best of them:

| what it misses | where it comes from | the third round |
|---|---|---|
| 2, new pitch where the truth has none: fan 3.3 / 1.2 %, **hum 10 %, second voice 11 / 7 %** | a hum at the man's own pitch; another voice that is only *like* itself after this period, not *at* it | 6 dB over the recording's still moments (its softest 5 %: 37 dB or more under the voice in rooms, 27 to 35 with a fan or a hum), asked at every place, never a stop. And the recording has to repeat *at* this period: looked for 12 % around, found within 6 % |
| 3, low: 94 / 90 % within 1.5 dB | always softer, by .4 to .7 dB: old and new are strangers to each other, and faded with shares that add up to one they lose power half way | shares whose powers add up to one |
| 5, clean: 2.4 % of the voice | the period of grace after every end | no grace. On from the higher likeness, it stays on down to the lower one |
| 4, one sentence at -41 dB | the next voice's own first pulses, which no mark has, were moved with the echo; the join then counts that voice's level from another sound | it ends at the softest moment of the last 60 ms before the next voice, if the sound rises by 6 dB from there |

F, which follows the period, brought nothing over D and touches more: it is out. Two candidates: **G5** (on from .5, stays from .35) and **G6** (on from .6, stays from .45). The rule of choice stays as it is; between the two the simpler one is G6: it touches less. This is the last round on this group: with every round more is fitted to it, and only the second group says what holds.

## The fourth round, against the last sentence but one of the third (written before any sound of it)

The third round, all 437 sounds of the first group (men up / women down):

| | 1 `old()`; over -15 dB | 1b over the truth's | 2 rooms; with fan, hum, second voice | 3 high; low | 4 | 5 clean | 7 nearer |
|---|---|---|---|---|---|---|---|
| G5 | 8.9 / 7.0 %; 0 / 0 | 24 / 28 % | 1.0 / .2; 1.8 / .7 | 100; 99 / 97 % | **-57 / -53 dB** | .9 / .9 % | 13 of 14 / 9 of 9 |
| G6 | **10.2** / 8.5; .6 / .4 | **38 / 36** | .6 / .2; 1.7 / .7 | 100; 99 / 99 | **-58 / -56** | .5 / .5 | 13 / 9 |

**Neither keeps limit 4.** By the rule above nothing is built then, and the third round was to be the last. That sentence is broken here, on purpose, and whoever reads the result should know it. The reasons:

- What misses is not the echo. In stretches of 3 to 8 pulses (some 20 ms of voice) the *whole stretch* comes out .1 dB louder or softer: the join gives the network's sound the level of the grain engine's, counted up to the last pulse, and what was changed in the pause rings into that count. That can be ruled out by the way it is built instead of being made smaller: **H5** is G5's echo, to the sample, but it is laid over the sound *after* the join, which is then today's. Nothing is changed in what is moved, where, how long or how loud. G6 misses 1 and 1b too, so it is out.
- Every round is fitted to the first group. The second one is still untouched, and it alone decides.

**One press.** At one semitone no measure here finds a fault (today `old()` 3 of 197 ends for men and 1 of 112 for women), and G5 is further from the truth than today, by .04 / .10 dB (limit 9: .1), nearer for 5 of 14 and 2 of 9 people. So there it can only do harm, and H5 is to do nothing there. From which step on it acts is looked up on the first group, clean, near and arm, at 2 semitones and 4 % and at 3 and 6 %: **from the smallest of 2, 3 and 4.9 (4.75 down) at which the middle person, up and down both, is not further from the truth than today.** One press then keeps limit 9 because nothing happens, which is no merit; so the second group gets that smallest step in its place: clean and medium (near), limits 2, 3, 4, 6 and the .1 dB of 9.

If H5 misses one of limits 1 to 7 on the first group, nothing is built. If it keeps them: the second group, once.

## The choice (written before anything of the second group was counted)

**H5 keeps limits 1 to 7 on the first group**: everything as with G5, and in the voice nothing differs at all; UTMOS: no sentence of 437 loses more than .16. Small steps, clean, near and arm (men up / women down):

| | from the truth against today, middle person | nearer | `old()` today, H5 |
|---|---|---|---|
| 1 semitone, 2 % | +.04 / +.10 dB | 5 of 14 / 2 of 9 | 3, 0 of 197 / 1, 0 of 112 |
| 2 semitones, 4 % | -.12 / -.11 | 11 / 6 | 35, 8 / 8, 2 |
| 3 semitones, 6 % | -.44 / -.32 | 12 / 8 | 49, 13 / 18, 4 |

So it acts **from 2 semitones on**. The second group gets 2 semitones and 4 % on clean and medium besides the far end and half the way. Its counts for one press say what would happen if it acted there too; in the app nothing does.

## As it is built in (written before any count of it)

H5 as it was counted takes 330 ms of an order of 2.9 s (9.5 s of speech): limit 8 is 3 %. Most of that is the envelope of the *whole* recording, moved once more. The engine's own version takes what `reshape()` has worked out anyway, from 35 ms before the end of a voice on. Then two things can no longer be the same:

- "loud enough" (37 dB under the loud voice, 6 dB over the still moments) and "the softest moment before the next voice" are asked of the recording itself, no longer of the recording with its envelope moved;
- the likeness is counted from every 8th sample instead of every second (there is nothing over 900 Hz in it).

At places that lie just at a threshold it answers otherwise than H5. So it is a sound of its own, **"app"**, and it is counted like one: limits 1 to 7 on the first group (a miss: nothing is built), then once on the second. What was made of H5 for the second group is thrown away: the count of it had begun, was stopped, and nobody has looked at a number of it.

**Counted on the first group (added before anything of the second was counted):** it keeps limits 1 to 7. Men up / women down: 1 `old()` 9.1 / 7.0 %, over -15 dB none; 1b 25 / 28 %; 2 rooms 1.0 / .2 points, fan, hum and second voice 1.7 / .7; 3 high 100 %, low 98.8 / 96.9 %; 4 nothing differs; 5 .8 / 1.0 %; 5b -.18 / -.07 dB; 6 none, worst -.12; 7 14 of 14 / 9 of 9. At 2 semitones -.12 / -.11 dB from the truth.

About limit 5: every candidate's time was counted by its share (a moment that is half faded counts half). For this version the script first counted every sample that is touched at all: 1.3 / 1.6 % (with the small steps), which would have been over the limit. It was then counted as the others were; both numbers stand here so that nobody has to take that on trust.

## If it goes into the app

`src/voice-preview/engine/grains.js`. Tests in `grains-test.js`: a made-up voice with a dying echo (old pitch behind the end before, new one after); an "s" right behind the end (over 3 kHz unchanged); a knock there is heard once; a clean end and no move of the pitch (the same to the last bit); an end 40 ms before the next voice; 44.1 kHz; a recording that stops inside the echo. `maker-test.js`: the voice itself unchanged. Each new part is taken out once, and a test has to notice.

## Everything once more, with the app's own sound (2026-12-31, after two reviews of the result; written before any of it was rendered)

One review found that **no sound of this study was quite the app's**. `render.mjs` handed the network over as a copy, and the copy had lost what the network's file says of itself: that it is told the step. The app tells it. So the network's part of every sound, in both groups, was the answer to a slightly wrong order (20 to 21 dB under the sound away from the app's in two orders that were looked at). What stands behind the words is not the network's, so the counts should hardly move; that is to be counted, not assumed. The script is repaired, and a test and the script itself now compare with the app's sound sample for sample.

That review has counted the 24 VCTK people of the second group anew already (1: 12.0 / 10.9 %; 7: 12 of 12 / 7 of 12; 9: -.25 / +.10 dB). Now all of it, with the version that was counted ("app") and the same limits: first group with its small steps, second group with its small steps, low voices, singers, 44.1 kHz, own microphones, UTMOS. On the first group also the other candidates that had been counted in full (C18, C9, C18a, C9a, G5, G6, H5), to see whether the choice would have been the same.

**Nothing can come into the app by this.** The second group was to be counted once; a miss there stays a miss, whatever comes out now. If a number of the note does not stand, the note is changed.

Two things are new, both without a limit:

- **A third group**, which the other review took without a plan: 20 people and three rooms that neither group had (REVERB large, AIR stairway, REVERB simulated room 2) and the own microphones of 36 more people (`sets.py third`). It was chosen after the result was known and has under 150 ends for women, so it cannot stand in for the second group.
- **`wide.py`**, after that review's own measure: Praat's pitch of the changed sound against the pitch of the recording at the same moment. `old()` and `places()` look only within 6 % of the word's last period, and so does the repair: an echo that still holds the melody from earlier in the word is neither moved nor counted. It is used only if it finds next to nothing in the truth and in another place of the same room.
