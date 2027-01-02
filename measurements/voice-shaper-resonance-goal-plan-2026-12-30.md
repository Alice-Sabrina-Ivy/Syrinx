# Voice Shaper: the goal on the resonance slider (plan, 2026-12-30)

**State: the plan, committed before anything of it was counted; section 6, the choices on the development people, committed before the test people were looked at; section 7, a second try at limit 5 after it was missed, committed before its people were looked at; section 8, two additions after somebody had tried to break it, committed before they were counted.** Result: `voice-shaper-resonance-goal-2026-12-30.md`. No limit is moved after its number has been seen; a miss is called a miss.

The user asked whether the Resonance slider should have the green frame "your goal" and the words "fits your goal", as the Pitch slider has. For pitch the frame is easy: the sentence's own pitch is known. For resonance the page would have to know where the voice lies by itself, from one sentence. Can it?

What was known before: against a person's size as worked out from their formants in all recordings, the app's resonance network lies 2.3 to 2.8 % beside it (standard deviation inside one sex, one sentence, two collections of recordings; [note](voice-shaper-big-slider-sound-2026-12-30.md)); the limit there was 2, and the big slider goes on without the sentence's own resonance. Here another question is asked: does one sentence say what the same network says of the same person's other sentences?

## 1. The frame

- **Goal band:** the Dashboard's own (`resonanceTargetFor`, with the bands of the network's weight file: 8 in 10 readings of typical women, of typical men; for "androgynous or in between" the gap between the two). In ln: women .032 to .164, men -.115 to .004, the gap .004 to .032. In steps of the slider (one is 2.3 %, 21 places from -21 to +26 %): 5.7, 5.2 and **1.2** steps wide.
- **Own place:** the app's network (P1) over the whole kept sentence: every moment that counts, weighted by how much it says, as the page's reading does it, without forgetting. A moment counts by the page's own rule (`OWN_VOICE`): a pitch of the page's line .23 to .06 s before it, and not 12 dB softer than the 70th percentile of the moments that count. It says its own error, by the weights' calibration.
- **Frame:** the places k at which own place + k steps lies in the band. **"fits your goal":** the thumb stands in it.

## 2. What is counted

VCTK 0.92 (not in the network's training), everybody with both microphones; 21 sentences each, drawn by chance (seed 20261230) among the newspaper sentences with 2 to 7 s of speech, cut as Voice Shaper cuts them (.5 s before the first voice and after the last), pitch line by the app's pitch network. Every sentence is once "the one sentence"; **the truth is the mean of the same person's 20 others with the same microphone.** Development: 22 women and 22 men, drawn by chance; everything that is chosen is chosen there. Test: everybody else, the ten people held back from the training of the voice maker among them; looked at once, after the choice.

1. **How near?** Error of the one sentence, women and men, both microphones; also by own pitch (thirds inside each sex) and by length.
2. **What the user sees.** For the goals feminine and masculine, all 21 places of the slider: how often "fits" is right against the truth, how far it is beside the band when it is wrong; the frame's edges in steps. And at the places the big slider's buttons lead to (first press, whole way).
3. **The other microphone.** The same moment heard by both; and "fits" against the truth of the other one: how far is the place a matter of the microphone?
4. **Spoiled sentences** (3 of each person's): pink noise 20 and 10 dB under the voice; everything 30 dB softer; nothing over 4 kHz.
5. **Does a voice that is moved by x % read x % further?** Development: 10 women and 10 men; test: 20 and 20, the ten held-back people among them; one sentence each, half of them with either microphone; the app's sound (network e1, with every correction at use) at: resonance alone -7, -4, +4, +7 steps; pitch alone as far as the big slider's two ends; the first press and the end of both sides. Read by the same network with the same rule; the moved pitch line is the sentence's, moved. The grain engine's sound beside it, without limits.
6. **What the frame would have said** of the seven sounds of the listening page "First press", and how many women the big slider's "More masculine" brings into the men's band (men, the women's), by the truth. No limits: these are answers to a question, whether the slider goes far enough.

## 3. Choices, made on the development people

- **When there is no frame.** Stated error over E, E one of .025, .03, .035, .043 (the page's own limit), none; and noise margin (the counted moments' level less the 10th percentile of the levels outside them) under M, M one of none, 10, 15, 20, 25 dB. Taken: of the pairs that keep limits 1 (every microphone and sex) for the clean sentences and limit 6 for the spoiled ones, the one that shows most clean sentences; if none keeps limit 6, the one that is nearest to it while showing 90 % of the clean ones.
- **Nothing over 4 kHz:** if it misses limit 6, no frame for a recording that ends under 5.6 kHz, the highest the network listens to (`endOf` in the engine says where it ends).
- **If limit 5 a is missed on the development people:** the way is corrected by one number for darker and one for brighter (reading per step), the frame with it, and that is what the test counts.
- **"Androgynous or in between":** the gap itself (1.2 steps) and, beside it, the gap and one step to either side (3.2 steps). Taken: the first of the two that keeps limits 2; neither: no frame for this goal.

## 4. Limits, on the test people, women and men and both microphones each for themselves

1. **Own place:** within one step (2.3 %) of the truth in 68 % of the sentences or more, within two in 95 %; the mean error at most half a step.
2. **"fits your goal"**, for each goal that gets a frame: right in 80 % or more of the places that say so; more than one step beside the band in 5 % or less of them; of the places that do fit, 80 % or more say so.
3. **Where the buttons lead** (first press and whole way toward the goal, everybody): the word, there or not there, is right in 85 % or more.
4. **It is there:** a frame for 90 % or more of the clean sentences.
5. **The moved sound:** a) resonance alone reads .85 to 1.15 times as far, each sex, darker and brighter; b) pitch alone moves the reading by half a step or less in the mean and by one step or less in 80 %; c) both together: the reading of the finished sound within one step of own place + way in 68 %, within two in 95 %, mean within half a step; d) "fits" agrees with whether the finished sound itself reads inside the band in 85 % or more.
6. **Spoiled sentences that still get a frame:** within two steps in 90 % or more, mean error one step or less, each kind.
7. **The other microphone:** the same moment within one step in the mean; "fits" right against the other microphone's truth in 75 % or more of the places that say so.

**If 1, 2, 3 or 5 is missed for a goal, no frame is built for it**, and the result says what would come nearest. 4, 6 or 7 missed: said, and put before the user.

## 5. What this cannot say

One room and two good microphones; readers, not people who train their voice; English. Whether the frame is where listeners hear a woman or a man: the machine's scale knows formants, not hearing. One listener has just said that two women moved to 128 and 119 Hz with a resonance of -11 and -9 % are still women; part 6 looks at where the frame would have been.

## 6. Added on 2026-12-30, 2:07 PM Central, after the 44 development people, before anything of the 64 test people was looked at

1. **When there is no frame.** By the rule: no limit at all, neither on the stated error nor on the noise margin (all limits are kept without). Taken all the same, because it can only take frames away: the page's own limit, a stated error of .043; .4 % of the clean sentences lose their frame by it. The network does know when it is unsure: with a stated error under .022, 86 % lie within one step, over .035 (3 % of the sentences) 43 %. The test counts with .043.
2. **Nothing over 4 kHz:** limit 6 is kept (93 %, mean -.15 steps). No rule about where a recording ends.
3. **Limit 5 a is missed on the development people:** women made darker read .83 times as far as ordered (men 1.00; brighter: women .98, men .94; the grain engine's sound the same, .82, so it is not the voice maker). So, as planned, one number each: **a step darker counts .915, a step brighter .96**. The frame is drawn with them, and the test counts it with them, 5 a as well: read, divided by ordered times that number.
4. **"Androgynous or in between":** the gap itself is right in 50 % of the places that say "fits", the gap and one step to either side in 79 % (women 78 and 79, men 79 and 79; the limit is 80). Neither is taken: **no frame on Resonance for this goal.**
5. **How the limits are read where the plan leaves it open:** limit 3 for each goal and each of the two presses, women and men together ("everybody"), by sex beside it; limits 5 b, c and d for each sex over all its places together, each place beside it.

## 7. Added on 2026-12-30, 2:12 PM Central: limit 5 was missed on the test people, a second try on people whose moved sounds nobody has made

**What was missed** (the 64 test people, 40 of them with moved sounds; everything else was kept): with the numbers of section 6 men made darker read 1.153 times as far as the frame thinks (5 a, limit 1.15), and the finished sound of men lies .54 of a step beside own place + way in the mean (5 c, limit .5). By this plan the frame would not be built for the goal "masculine", and for men in neither.

**Why:** the number for darker, .915, came from ten women (.83) and ten men (1.00). Twenty more of each said .88 and 1.06. It was too small a number for men, and it came from too few people. The rule was right, the sample was not.

**The second try, one candidate only:** the same rule with all 60 voices heard so far, women and men weighing the same: darker .862 and 1.036, brighter 1.057 and .932. So **a step darker counts .95, a step brighter 1** (.994).

- **People:** the 48 of the 108 (32 women, 16 men; 24 were development people, 24 test people) of whom no moved sound was made; two sentences each, one with either microphone, the same ten orders. For everything else in this plan they are not new; for the question how far a moved voice reads, they are.
- **Limits:** those of section 4, limit 5, and as section 6 reads them. Limits 2 and 3 once more on the test people with the new numbers (they were kept with the old ones; the change is a third of a step at the most).
- **If one of them is missed again for a goal, that goal gets no frame,** and there is no third try here.

## 8. Added on 2026-12-30, 3:53 PM Central: what somebody found who tried to break it, before the two new things of it are counted

Somebody tried to break the finished frame, with people and sounds of their own. The frame itself held; four things about its words and its edges are repaired. Two of them say something new, so they get limits here first.

1. **"past your goal".** The words "your goal" stood both where a changed sound has not come to the frame yet and where it has gone out at the other end, so "too little" and "too much" looked the same. New: beyond the frame's far end (feminine: brighter than it; masculine: darker) a changed sound is told "past your goal". Counted as limit 2 is: 108 VCTK people, one sentence against their 20 others, both microphones, all places of the slider. **Limit:** right in 80 % or more of the places that say so, women and men, each goal; a sound that is really more than one step short of the frame's far end in 5 % or less of them. Missed for a goal: not said for it.
2. **A held note is no sentence.** A held "ah" gets a frame, on average 3 steps too bright (11 of 20 men; "ee": 14 of 40). Rule, one candidate, with the numbers the app already uses for a held note ([utterance-gate.js](../src/ml/utterance-gate.js): 1 s, 95 % of it voiced, a spread of 2 semitones): when half or more of the voice in the sentence lies in such seconds, there is no frame on Resonance. **Limits:** of the clean VCTK sentences that have a frame, 1 % or less lose it, women and men; of the held vowels that have one now (Saarbrücken voices, 20 women and 20 men, "a", "i", "u" at their usual pitch), 10 % or less keep it. Missed: not built, and said. Whispered sentences are counted beside it, without a limit.

**Already counted when this was written, so no limits:** "fits your goal" of the unchanged voice, where it stands in the frame (until now it was told "your goal", and one step to either side "fits"): women, feminine 85.5 % of the sentences stand in it, right in 97.6 % of those; men, masculine 82.9 and 96.1 %; women, masculine 1.0 % (24 of 26 right); men, feminine 1.8 % (none of 35 right, 29 of them within one step).
