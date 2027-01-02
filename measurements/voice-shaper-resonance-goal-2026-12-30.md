# Voice Shaper: the goal's frame on the Resonance slider (2026-12-30)

**Question.** Voice Shaper draws a green frame on its Pitch slider and says "fits your goal" there. Can it do the same on Resonance, from the one sentence somebody has said? Plan, limits and the three additions made on the way: [voice-shaper-resonance-goal-plan-2026-12-30.md](voice-shaper-resonance-goal-plan-2026-12-30.md).

**Answer.** Yes for the goals "more feminine" and "more masculine", with every limit kept **at the second try**; the first missed two limits, by little. Not for "androgynous or in between": that gap is little more than one step of the slider wide, and one sentence does not say well enough where it lies. How often "fits your goal" is right depends on what is asked. Of the frame alone, as if the sound moved exactly as far as ordered: in 87 to 91 % of the places that say so. **Of what somebody hears after a press on a big button, where the made sound's own error comes on top: in 85 % for feminine and 78 % for masculine** (last section; this note first gave the kinder number alone). Where it is wrong, it is mostly wrong by one step or less, at the edge of the frame. **One limit was kept by a single sound** (5 d, men, below).

One step of the slider is 2.3 %. The frame is the band the Dashboard draws in grey: the middle 80 % of single readings of women, or of men (5.7 and 5.2 steps wide).

## How it is read

The app's own resonance network runs over the whole sentence, every counted moment weighs by its certainty, nothing is forgotten ([place.js](../src/voice-preview/engine/place.js)). The frame stands where the voice's own place plus the slider's way lies in the band. No frame when the network's own stated error is over .043. A step towards darker counts .95, a step towards brighter 1.

**People:** VCTK, 108 with both microphones, unknown to the network; 22 women and 22 men to choose on, 40 and 24 to test on. One sentence at a time (3 to 8 s as Voice Shaper records it) against the same person's 20 others through the same microphone.

## The test people (64)

Worst of women / men and the two microphones, each for themselves:

| | limit | result | |
|---|---|---|---|
| 1. Own place from one sentence: within one step | ≥ 68 % | 77.0 % | kept |
| within two steps | ≥ 95 % | 97.2 % | kept |
| mean error | ≤ .5 step | .00 | kept |
| 2. "Fits" is right, feminine / masculine | ≥ 80 % | 88.2 / 86.7 % | kept |
| more than one step beside | ≤ 5 % | 1.7 / 2.4 % | kept |
| places that fit and are told | ≥ 80 % | 88.8 / 87.2 % | kept |
| 3. Where the buttons lead, the word is right: feminine, first press / whole way | ≥ 85 % | 90.6 / 91.5 % | kept |
| masculine | ≥ 85 % | 87.7 / 87.7 % | kept |
| 4. There is a frame, clean sentences | ≥ 90 % | 99.3 % | kept |
| 6. Spoiled sentences, within two steps: noise 20 dB under the voice / 10 dB / 30 dB softer / nothing over 4 kHz | ≥ 90 % | 97.1 / 93.1 / 97.0 / 92.5 % | kept |
| mean error | ≤ 1 step | .07 / .16 / .06 / -.53 | kept |
| 7. The other microphone: mean difference | ≤ 1 step | -.23 | kept |
| "fits" against the other microphone's truth | ≥ 75 % | 87.7 / 85.0 % | kept |

Rows 2, 3 and 7 are with the numbers of the second try; with those of the first they were kept as well. The sd of the error is .80 to .88 of a step, that is 4 % of the slider's length. Does the network know when it is unsure? Yes: with a stated error under .022, 93 % lie within one step; over .035 (2 % of the sentences) 53 %.

"Androgynous": right in 50 % of the places on the development people (79 % with one step more to either side, for 80). No frame.

## 5. Does a moved voice read as far as it was moved?

The app's own better sound, read by the same network.

**First try, 40 of the test people: missed.** The numbers from 20 development people (.915 darker, .96 brighter) were wrong for men: made darker they read 1.153 times as far as the frame thought (limit 1.15), and their finished sound lay .54 of a step beside (limit .5). By the plan there would have been no masculine frame, and none for men.

**Second try:** the same rule with all 60 voices heard until then (.95 and 1), written down and committed before 48 people whose moved sounds nobody had made (32 women, 16 men, two sentences each) were looked at. No third try was allowed.

| | limit | women | men | |
|---|---|---|---|---|
| a) resonance alone, read against ordered with those numbers: darker | .85 to 1.15 | .91 | 1.06 | kept |
| brighter | .85 to 1.15 | 1.08 | .94 | kept |
| b) pitch alone, to the ends: mean shift | ≤ .5 step | .14 | -.05 | kept |
| within one step | ≥ 80 % | 98 % or more | 100 % | kept |
| c) both: finished sound within one step | ≥ 68 % | 87.1 % | 79.7 % | kept |
| within two | ≥ 95 % | 98.4 % | 100 % | kept |
| mean | ≤ .5 step | .36 | -.44 | kept |
| d) the word agrees with the finished sound | ≥ 85 % | 89.1 % | **85.2 %** (109 of 128) | kept, by one sound |

By goal instead of by sex, d) is 90.6 % for feminine and **84.9 %** for masculine (163 of 192). The plan counts by sex, so this is no miss; but whoever reads the limit by goal finds the masculine side a hair under it. Its mistakes go one way: of 119 times "fits your goal", the finished sound itself was not yet dark enough 25 times, against 11 of 82 on the feminine side.

These 48 people are fresh for this question only: 24 had been development people and 24 test people for the others.

## 6. Where "More masculine" and "More feminine" lead (counted, no limits)

By the person's true place, the 64 test people:

| | first press: in the band | short of it | past it | whole way: in | short | past |
|---|---|---|---|---|---|---|
| women, more masculine | 59 % | 41 % | 0 | 81 % | 19 % | 1 % |
| men, more feminine | 84 % | 16 % | 0 | 85 % | 3 % | 13 % |
| women, more feminine | 27 % | 0 | **74 %** | 25 % | 0 | 75 % |
| men, more masculine | 34 % | 0 | **66 %** | 34 % | 0 | 66 % |

By what the finished sound itself reads (the 48 people), a woman is in the men's band after the first press in 38 % (whole way 63 %), a man in the women's in 63 % (78 %).

- **The way down is the shorter one.** In resonance "More masculine" brings women less far than "More feminine" brings men. Two reasons: women lie further from the men's band (4.2 steps from the middle one, men 3.2 from the women's), and women made darker read only .87 times as far as ordered.
- **Who is at the goal already is led out at the other end.** 90 % of the women lie in the women's band and 79 % of the men in the men's without any change; after the first press three of four women and two of three men lie past it. The page says so since later the same day: "past your goal" (last section).

Seven sounds had been judged by one listener before: both women made more masculine (to 128 and 119 Hz) were still heard as women. Their finished sounds read 1.5 and .5 steps brighter than the men's band; the frame says "your goal" for the first and "fits" for the second, at its very edge. Two people: a hint, no more.

## Afterwards: what somebody found who tried to break it

They counted with code and people of their own; everything below was counted once more here. The frame held: on other sentences of 54 of the VCTK people (within one step women 77, men 82 %; within two 95 and 96 %), and on 40 people of another collection (EARS) whom nobody had used for this (88 and 84 %; 99 and 98 %). The limit that had been kept by one sound, 5 d, was 93.1 % for men and 90.6 % for women on those 40 (320 finished sounds; limit 85). They are not fresh for this question any more.

**"Fits your goal" after a press on a big button** (first press and whole way), when both errors are counted together: the one sentence against the person's others, and how far the made sound really went.

| | feminine | masculine |
|---|---|---|
| the 40 people of the first try | 42 of 48 | 30 of 40 |
| the 48 of the second | 68 of 82 | 88 of 119 |
| 40 people of EARS | 72 of 85 | 74 of 87 |
| **together** | **85 %** (182 of 215) | **78 %** (192 of 246) |
| more than one step beside | 3 % | 6 % |

The plan has no limit for the two together, so none is missed.

**What was changed on the page for it** (plan, section 8):

- **"past your goal"**, once a changed sound has gone out at the frame's far end. Before that "too much" and "too little" were the same words. Limits kept: right in 82.2 to 96.3 % of the places that say so (each goal, women and men, each microphone; limit 80), more than one step short of that end in .5 to 3.6 % (limit 5). At the first press, for who lies in the frame already: right in 92 and 94 % (women, feminine), 93 and 87 % (men, masculine). A man who is told "past" after one press on "More feminine" is told so wrongly in 40 of 42 cases; it happens in 2 % of the men's sentences.
- **The voice as it was said is told "fits your goal" too, where it stands in the frame.** Before, one step to either side said it and the own voice did not, which read as if it alone did not fit. It is never told "past". Women, feminine: 85.5 % of the sentences stand in the frame, right in 97.6 % of those; men, masculine 82.9 and 96.1 %. For the other two: women, masculine 1.0 % (24 of 26 right); **men, feminine 1.8 %, and none of those 35 is right by the man's other sentences** (29 lie within one step). Two sentences of the same person say different things about the own voice in 15 to 16 % for the goal of their own side, in 1 to 3 % for the other.
- **Under More** it now says that a goal in between has no frame on Resonance, and that another voice in the room moves the frames. Not said there: that a sentence which says too little, or lies too far from the goal, has none either.

**A rule against held notes: missed, not built.** A held "ah" or "ee" gets a frame in 25 of 80 cases (Saarbrücken voices), the "ah" on average 3 steps too bright. The rule (half or more of the voice in seconds that are one held note) left 1 of the 25, but took the frame from 1.2 % of the women's clean sentences (30 of 2596, short ones said on one tone; limit 1) and .3 % of the men's. A whispered sentence gets a frame in 25 of 48 cases.

**What pulls the frame and is not repaired:**

- **Somebody else talking in the room.** With a voice of the other sex 12 dB under the user's, the place lies within two steps in 67 % (women) and 59 % (men), pulled toward the other voice by 1.8 and 2.0 steps; at 20 dB in 81 and 77 %. There is a frame all the same, in 94 to 96 %: the network's stated error does not notice it. In the page the pitch is off in some of the same sentences, too.
- **A room with echo, a telephone line** (300 to 3400 Hz): women within two steps in 88 % for both, a little under the 90 the plan asks of spoiled sentences; the plan had not named these two kinds. Men 93 and 100 %. A phone's microphone, a headset, noise 5 dB under the voice: 93 % or more. All of these were made by computer from clean recordings.

## What this cannot say

- **Where listeners hear a woman or a man.** The scale knows formants, not hearing; the frame is where most readers of a sex lie.
- "Truth" here is the same network's reading of 20 other sentences, not a measured throat. A person it reads wrongly in every sentence is not found.
- One room, two good microphones, English, people who read aloud, nobody who trains their voice, no children; phones not at all.
- A sentence with nothing over 4 kHz reads women half a step too dark.
- Recordings with the project's own voice maker; its file is not published yet. The grain engine, whose sound comes first after a small move, reads much the same (women .84 and 1.10, men .99 and .96 as far as ordered; the word agrees in 89 and 88 %).
