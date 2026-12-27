# The closed check of the two networks: both partly passed (2026-12-26)

Plan, committed before anything closed was opened: [closed-check-prereg-2026-12-25.md](closed-check-prereg-2026-12-25.md) (its section 11 lists every change since). Programs: [scripts/closed-check](../scripts/closed-check/README.md). Women / men throughout; "live" = the version online (`main` at cfbce00e); intervals 90 %, over people. It was run and scored once, and counted a second time by somebody else with a scorer of their own ("Counted again"). These people are used up by it.

**Pitch: partly passed. Resonance: partly passed.** For women and for men both are better than the live version, and each missed some of its limits: pitch 3 of 17, resonance 4 of 24.

| main scores | women | men |
|---|---|---|
| pitch, right minus half of wrong, four situations (higher is better): new against live | 81.6 against 64.9: **+16.7** (15.1 to 18.4) | 84.7 against 62.6: **+22.1** (19.7 to 24.5) |
| resonance, the marker's error against a known change (lower is better): new against live | 5.2 against 8.8 %: **.59 times** (.54 to .65) | 4.7 against 8.5 %: **.56 times** (.53 to .59) |

The practice run on development people had +18.2 / +23.0 and .65 / .57: what was seen in development holds for strangers.

## In plain words

- **Most of the gain in pitch lies in hard sound, not in clean speech.** Through simulated bad microphones the line is right 94 / 90 % of the time (live 81 / 59), in real doubled voice 72 / 82 (12 / 52), in simulated creak 75 / 78 (17 / 27).
- **In ordinary clean speech the gain is clear for men and small for women.** Men: right 97.3 against 92.9 %, wrong 1.9 against 3.9. Women: right 97.1 against 95.8, but also wrong 2.1 against 1.5. By this truth the new line is about even with the live one for women, and that is owed to the page: the network by itself has more wrong values there than the live detector ("Women's ordinary speech by both truths").
- **Real slow, uneven creak stays bad.** The line is right 29 / 45 % of the time (live 7 / 15) and wrong 67 / 49 % (58 / 73). For women that is more wrong values than the live version draws, which often draws nothing there (35 % of the time, the new one 4).
- **The new line breaks off more often:** 47 / 45 short breaks a minute against 28 / 20.
- **The resonance marker shows about nine tenths of a change** (94 / 89 % in clean sound; live 72 / 63), halfway after 1.2 / 1.3 s (3.6 / 3.6), and its first value comes after .8 / .7 s of a recording (5.0 / 5.4).
- **Where nobody speaks** a line stands 7.9 % of the time (live 11.4), less in all five groups of noises. Animals (18.7 %) are still often taken for a voice.

## The limits that were missed

| | limit | value | who |
|---|---|---|---|
| pitch: wrong values in ordinary speech | at most .3 points over live | **+.63** (.4 to .9): 2.1 against 1.5 % | women. Men -1.9 |
| pitch: an octave off in ordinary speech at 200-400 Hz | at most .1 points over live | **+.22** (.05 to .47): .30 against .08 % | women. Men: too little sound for a limit, see below |
| pitch: single voices, 5 points less right or 5 more wrong | none | **2 of 24** | men. Women none |
| resonance: share of a change to darker that the network reads | .85-1.15 | **.82** | women. Men 1.01; to brighter 1.04 / .91 |
| resonance: people going from low to high on "ah", read minus measured | +/-4 % | **-5.7** (-7.8 to -4.5) | women. Men -3.1 |
| resonance: the same on "oo" | +/-4 % | **+7.5** (2.3 to 9.3) | men. For women Praat is no truth here (plan) |
| resonance: error against N3, the network before it: upper end of the ratio | at most 1.05 | **1.06** (ratio 1.03, 1.00 to 1.06) | women. Men 1.04 (1.00, .96 to 1.04) |

- **Women's wrong values** are not one person's: 17 of 24 women have more of them, 7 fewer (right: 20 more, 4 less). A little more than half of the difference are values an octave off (.50 against .14 %), the rest is off by other amounts (1.6 against 1.3 %).
- **The two men:** one is right 86.8 against 94.7 % and wrong 7.5 against 3.3 %, mostly 1 to 3 semitones too low. The other has 9.9 against 4.6 % wrong, mostly at half the pitch (5.6 against 1.0 %), and is right 87.9 against 89.0 %; his truth is doubtful in just these moments (men over 200 Hz, below). Without them he would keep the limit (wrong 4.6 against 3.5 %), and one man would be left.
- **What the misses on "ah" and "oo" mean:** when somebody only goes from a low to a high pitch on one vowel, the resonance reading does not quite do what the measured formants do. On women's "ah" it ends up 5.7 % lower than measured, on men's "oo" 7.5 % higher. In voices whose pitch was moved by computer the reading stays put (0.0 / .3 %; light voice -1.0 / .4).
- **N3:** nothing here says that the page's network (P1) reads changes better than the one before it. The errors are alike, and N3 is a little quicker (halfway after 1.1 / 1.0 s against 1.2 / 1.2).
- **The limit on breaks "beyond the voice's own" says nothing** (plan, section 11): it cannot be missed. The plain figures are 47.2 / 44.5 a minute, live 27.9 / 20.5: **more by 19.3 (13.4 to 25.5) and 24.0 (17.9 to 29.7)**.

Held, among others, although the practice run had missed them: error after 1 s of voice 2.5 / 2.3 % (limit 3), spread in an unchanged voice 1.6 / 1.4 % (limits 1.7 / 1.9).

## Women's ordinary speech by both truths

The plan asks for this, because Praat's agreement favours a detector of its own family, and the live one is.

| truth | | right, new / live % | wrong, new / live % | right minus wrong, new over live |
|---|---|---|---|---|
| Praat's two methods agree: the readers as recorded, 24 + 24 people, 14 + 14 min of voice | women | 97.1 / 95.8 | 2.1 / 1.5 | **+.7 (-.1 to +1.4)** |
| | men | 97.3 / 92.9 | 1.9 / 3.9 | +6.3 (3.0 to 10.0) |
| laryngograph: one sentence of healthy speakers, 40 + 36 people, 40 + 35 s | women | 97.1 / 92.8 | 2.8 / 4.2 | **+5.7 (4.3 to 7.5)** |
| | men | 98.0 / 92.2 | 2.0 / 5.7 | +9.5 (7.4 to 11.7) |
| laryngograph: ordinary voice in sentences beside real creak, 26 + 19 people, 9 + 7 min | women | 93.3 / 86.4 | 6.1 / 7.6 | **+8.4 (7.0 to 10.1)** |
| | men | 95.5 / 86.7 | 4.0 / 9.0 | +13.7 (11.1 to 16.5) |

By Praat the two versions are about even for women; by the laryngograph the new one is clearly better. These are other people and other recordings as well, so the difference between the rows is not the truth's alone.

**Before the page's rules, by Praat, the live detector is the better one in women's ordinary speech:** right 97.8 against the network's 96.1 %, wrong .8 against 1.8 %, right minus wrong 2.7 points better (1.9 to 3.5). The same in high voice (women 2.5, men 2.5 points) and, smaller, in women's low and usual voice (1.5 and .9). The rules of the page (what is hidden, joined and smoothed) then take 2 points of right values from the live version and give 1 to the new one. So in clean women's speech the new page is not ahead because its network hears better. By the laryngograph the network is ahead there too (healthy women's sentences: right 97.1 against 95.8 %, wrong 2.5 against 3.4).

**Where the wrong values lie:** in women nine of ten are within 50 ms of the beginning or end of a stretch with a decided truth, on both pages. Further inside a voice .42 % are wrong, on the live page .08.

## Where the new page is worse than the live one

- **Women, ordinary speech:** more wrong values, as above. An octave off is more frequent in 22 of 24 women as recorded and in every other kind of women's ordinary voice but bad microphones: over room noise, dull or breathy .8 against .4 %, light or soft .7 / .2, EARS usual .4 / .2, high .7 / .1, low .9 / .2, loud .3 / .0. All of it is small, and right values are more in each of these.
- **Men, an octave off:** also more frequent over room noise, dull or breathy (1.0 against .4 %) and in EARS' high voice (1.9 / .2). Here it is mostly one man each: 17 against 1 % in the first, the man with the doubtful truth again, and 7 of 24 men have more, 11 fewer.
- **Breaks:** 19 / 24 a minute more.
- **Men over 200 Hz in ordinary speech:** 9 s of voice from 11 men, just under the 10 s that the plan asks for a limit. The new line is wrong 31 % of that time (live 9), 24 % of it at half the pitch (5); the live one draws nothing in 22 %. More by 22 points (8 to 43). Three men with 2.1 s together make up four fifths of the wrong values, **and their truth is doubtful**: these are short pieces of voice that stand wholly at 190-220 Hz, 1.7 to 1.9 times the man's middle pitch, with nothing leading up to them; the new line is right in none of them and mostly at half, the live one is right in 8-41 % and at half in 19-32 %. Where the voice can be followed up from under 180 Hz (1.8 s) the new line is right 97 % of the time (live 95), and in the high pieces of the other men 87 against 77 %. Whether Praat is an octave too high in those three or the new line too low can only be told by ear, and nobody has listened. Not judged is not the same as good.
- **Women's real slow, uneven creak:** wrong 67.0 against 58.2 % (+8.8, -1.3 to +18.4), nine tenths of it too high. This rests on 11 s of voice from 20 women, and six of them have no more right values than before.
- **Smaller:** the line falls for a moment .4 times a minute in women (live 0; +.1 to +.8); short islands in men 4.3 against 2.0 a minute.
- **The marker stands at full strength for less of the time in women's light voices:** 76 %, with the rough values 93; the live version's marker, dimmed ones counted, 96.
- **Voices that people change themselves (EARS; no truth, only reported):** the marker moves less than the live one: high voice +1.9 / +3.1 % (live +2.8 / +7.5), low -3.3 / -2.8 (-6.2 / -5.4). It goes the expected way in more people: down for a low voice in all 24 women and all 16 men (live 22 and 14).

Jumps of 8 semitones or more are alike (10.0 / 7.5 a minute, live 9.6 / 7.3), steps of 4 to 8 semitones far fewer (2.7 / 2.7 against 18.0 / 15.4).

## Rough values (new since the plan; only reported)

A rough value counts as shown, with its real error; it does not count as "at full strength" (plan, section 11). The value was a rough one in 11.3 / 4.0 % of the time with voice, most often through bad microphones (24 / 12 %) and in women's light voices (17 %). It was off by 7.3 / 5.3 % then, at full strength by 4.6 / 4.4; by more than 8 % in 25 / 14 % of that time, by more than 15 % in 5.2 / 2.0. In women's everyday sound rough values are rare (6 %) but poor: off by 7.7 %, nearly as far as the live marker (8.8). One word said again and again, where they are least reliable, was not among these sounds.

## What was run

- **Commit:** page frozen at c85f0287; the run ended on fc40d7d1, whose `src/` is the same (the difference is the repair below and its line in the plan). Weights `pitch-c5.bin` 7f58a49a..., `resonance-p1-a.bin` 863675ca..., the published ones.
- **Before the opening:** every frozen file as the plan's last commit has it; the practice run read the live page within .27 of the stored figures (allowed .5) and the new one within .07; all planted answers seen.
- **People:** 274 for the page, 406 minutes of sound, 789 recordings, both versions on all of it. For the network alone 213 minutes more, among them 120 more healthy speakers.

| set | women + men | min for the page |
|---|---|---|
| the 48 voices as recorded | 24 + 24 | 58 |
| - made brighter and darker, clean and in four conditions | 24 + 24 | 160 |
| - light or soft | 15 + 16 | 13 |
| - simulated creak, two makers | 18 + 18 | 18 |
| real speech with a laryngograph | 22 + 16 | 36 |
| read sentences with a laryngograph | 4 + 3 | 13 |
| doubled held vowels of voice patients | 30 + 31 | 4 |
| healthy speakers (network alone: 100 + 100) | 40 + 40 | 23 |
| EARS | 24 + 16 | 53 |
| nobody speaks, 40 kinds | - | 27 |

The archive had 520 readers with nothing in another archive and 100 s or more; 307 passed the quality rules, and every one of the four pitch groups was full (12 of 23, 146, 59 and 19).

**Not everything is new:** ARCTIC slt, PTDB-TUG and FDA helped to choose earlier detectors, AVID was used in earlier studies, and the EARS people confirmed an earlier resonance network once.

## Faults of the run

- **The maker of the sets stopped at EARS after the opening** ("no recording found"): it looked for the closed people in the folders of the open ones, and the step that asks beforehand had only looked whether the folder exists. Repaired in fc40d7d1, before any page had heard a closed recording and before any score. The sets made before are the same bit for bit (sha256). No rule, limit, seed, network or page was changed.
- **EARS has 24 women and 16 men, not 20 + 20** as the plan says; the plan's figure was written without a look at the list.
- **Doubled vowels:** 30 + 31 people instead of the planned 32 + 31; 29 + 30 of them have a truth that counts.
- The changed voices do not come out the same twice (plan, section 11; in this run's practice step that moved the main figures by up to .27). They were made once, and both versions heard the same files.
- After the score, and changing nothing, it was looked up how the missed line about single voices, women's wrong values and men over 200 Hz spread over people. The scorer does not print that.
- **The first second.** 150 of the 789 recordings begin in the middle of a voice, or of a noise that is taken for one. There the new page draws up to the first second with its older detector, because it changes over only in a pause or after a second. That counts against the new page, most in the short recordings. Without the first 1.1 s of all recordings, women's ordinary speech has right minus wrong +1.0 (.3 to 1.8) over live instead of +.7, and wrong values +.5 instead of +.6: still missed.
- No part was left out, no recording failed, and the lines fitted best at their usual lateness (80 and 115 ms).

## Counted again

On the same evening the stored lines, markers and truths were counted a second time with a new scorer, written from the plan's words before the first one was read. No sound was run again. **The outcome is the same, and so are the missed limits that this count covered** (in pitch all but jumps and breaks "beyond the voice's own", which were only counted plainly; in resonance the share of a change that the network reads, all, up and down, and the vowels, besides what section 5 of the plan asks of the marker). The first scorer, given the stored answers again, writes the same three files byte for byte, and every frozen file still has its sha256.

The first scorer departs from the plan's words in four places. None was repaired, since no outcome and no limit hangs on them, and the sentences for the cards and the pull request stay as they are; both results:

| where | as scored | by the plan's words |
|---|---|---|
| moments without a line where the truth is 364-400 Hz are left out; the plan leaves out only those over 400 and under 55 | ordinary speech, women, live page right 95.8; EARS high voice, women, live right 95.1, new over live +2.3 | 95.7; 94.4, +2.9 |
| in slow, uneven creak half and double count within 20 %, as right does; the plan says 8 | an octave off, women 25 / 12 %, men 16 / 31; half or ringing, new over live -7.0 / -13.0 | 11 / 5 %, 7 / 14; -2.2 / -21.5. The limit is held, for women barely |
| an empty resonance row costs 8 %; the plan charges the last value's error, at least 5, once there was a value | marker's error 5.20 / 4.73, live 8.79 / 8.47, ratio .59 / .56 | 5.25 / 4.69, live 8.84 / 8.51, ratio .59 (.54 to .64) / .55 (.52 to .58) |
| four groups of conditions with equal weight (clean and noise are one), as in the resonance plan; this plan says five | the same | with five 5.10 / 4.53, live 8.63 / 8.36, ratio .59 (.54 to .64) / .54 (.52 to .57) |

By the plan's words the main score of pitch is 81.7 against 64.9 for women, +16.8 (15.1 to 18.5), and 84.5 against 62.3 for men, +22.2 (20.2 to 24.3). "Within 6 %" is read as a ratio by the first scorer and as a difference by the second; that moves right values in slow creak by up to 1.6 points (men 43.6 against 13.4 instead of 44.6 against 15.0) and all others by .2 at most.

**Plainly counted, another way:** read every 10 ms instead of every 30, the line jumps by 8 semitones or more 10.2 / 8.2 times a minute (live 11.7 / 9.2) and breaks off for up to 300 ms 47.9 / 44.6 times (28.2 / 20.8): jumps about alike, breaks clearly more, as above.

**Single people:** no result hangs on one person. With any one left out the gain in right values stays between +11 and +13 (bad microphones, women), +28 and +32 (men), +57 and +61 / +28 and +32 (real doubled voice), +20 and +25 / +27 and +32 (real slow creak), and the ratio of the marker's error under .61 and .55. The marker is nearer to the truth than the live one in all 24 women and all 24 men. The 48 readers all lie in the pitch range of their group. In the sets that are only reported a few people are unusual for theirs (a healthy woman who speaks at 98 Hz, a healthy man at 232, an EARS woman at 111); both lines follow the truth in all of them, so it is their voice or their entry in the corpus, not the truth. In four recordings of .7 to 2 s (three patients, one healthy man) neither page draws any line.

## What even this does not show

- 24 women and 24 men who read English sentences into their own microphones, and 11 to 40 people a sex in the other cells. No child, nobody known to be trans or nonbinary, no singer, nobody known to train their voice; no other language but German vowels and one German sentence.
- **Real creak is little sound:** doubled voice 32 + 14 s, slow and uneven creak 11 + 12 s of voice.
- Microphones, light voice and most creak are simulated. No phone, no room, no second talker, no whisper, no word said again and again.
- The changes of resonance were made by the study's own program, and P1 learned from sound of the like; the live reader did not. That favours P1. Changes that people make themselves are only reported, and there the picture is less clear. The place on the scale was not checked, only changes.
- Praat's agreement favours the live version in ordinary speech; the live version was tuned on PTDB-TUG and FDA, which are among the real creak.
- The page's own code ran without a browser: nothing about other browsers, a slow computer or a busy page. All sound was stored at 16 kHz.
- "Partly passed" allows any number of missed limits. It says: better than what is live, not: good everywhere.

## All tables

Pitch: **partly passed** (3 missed). Resonance: **partly passed** (4 missed).

| pitch, what the page draws | people | right, new | live | difference (90 %) | wrong, new | live | difference (90 %) | nothing, new / live |
|---|---|---|---|---|---|---|---|---|
| ordinary speech, as recorded, women | 24 | 97.1 | 95.8 | +1.3 (+0.9 to +1.8) | 2.1 | 1.5 | +0.6 (+0.4 to +0.9) | 1 / 3 |
| ordinary speech, as recorded, men | 24 | 97.3 | 92.9 | +4.4 (+2.4 to +6.6) | 1.9 | 3.9 | -1.9 (-3.5 to -0.6) | 1 / 3 |
| bad microphones, women | 24 | 93.6 | 81.0 | +12.6 (+7.5 to +18.4) | 3.4 | 8.6 | -5.1 (-8.2 to -2.4) | 3 / 10 |
| bad microphones, men | 24 | 89.7 | 59.4 | +30.3 (+22.4 to +38.5) | 4.7 | 14.5 | -9.8 (-13.5 to -6.4) | 6 / 26 |
| room noise, dull or breathy voice, women | 24 | 97.4 | 92.1 | +5.3 (+4.4 to +6.6) | 1.7 | 3.6 | -2.0 (-2.8 to -1.2) | 1 / 4 |
| room noise, dull or breathy voice, men | 24 | 97.2 | 84.4 | +12.8 (+9.9 to +15.8) | 1.7 | 7.5 | -5.9 (-7.5 to -4.2) | 1 / 8 |
| light or soft voice, women | 24 | 97.6 | 93.4 | +4.2 (+3.3 to +5.3) | 1.6 | 2.1 | -0.4 (-0.9 to +0.0) | 1 / 5 |
| light or soft voice, men | 24 | 96.3 | 88.0 | +8.3 (+6.2 to +10.8) | 2.1 | 5.3 | -3.2 (-4.6 to -1.9) | 2 / 7 |
| simulated creak, women | 18 | 74.5 | 17.3 | +57.2 (+51.8 to +63.3) | 19.1 | 46.9 | -27.9 (-33.6 to -23.2) | 6 / 36 |
| simulated creak, men | 18 | 78.1 | 27.2 | +50.9 (+43.4 to +59.0) | 14.7 | 31.6 | -17.0 (-22.9 to -11.5) | 7 / 41 |
| real doubled voice, women | 20 | 71.7 | 12.2 | +59.4 (+53.2 to +65.2) | 27.2 | 34.5 | -7.3 (-13.7 to -0.9) | 1 / 53 |
| real doubled voice, men | 14 | 82.2 | 51.8 | +30.4 (+24.2 to +35.8) | 14.8 | 37.7 | -22.8 (-28.6 to -16.3) | 3 / 11 |
| real slow, uneven creak, women | 20 | 28.9 | 6.6 | +22.3 (+14.6 to +29.9) | 67.0 | 58.2 | +8.8 (-1.3 to +18.4) | 4 / 35 |
| real slow, uneven creak, men | 15 | 44.6 | 15.0 | +29.6 (+22.2 to +36.3) | 48.6 | 73.4 | -24.7 (-31.7 to -17.2) | 7 / 12 |
| sentences beside real creak, women | 26 | 93.3 | 86.4 | +6.9 (+5.7 to +8.3) | 6.1 | 7.6 | -1.5 (-2.2 to -0.9) | 1 / 6 |
| sentences beside real creak, men | 19 | 95.5 | 86.7 | +8.7 (+7.1 to +10.4) | 4.0 | 9.0 | -5.0 (-6.3 to -3.9) | 1 / 4 |
| held doubled vowels, voice patients, women | 29 | 82.4 | 47.8 | +34.6 (+21.8 to +46.5) | 10.1 | 29.4 | -19.2 (-29.3 to -9.5) | 8 / 23 |
| held doubled vowels, voice patients, men | 30 | 71.7 | 57.2 | +14.5 (+5.9 to +23.5) | 13.2 | 23.9 | -10.7 (-17.8 to -4.1) | 15 / 19 |
| held vowels, healthy people, women | 40 | 99.4 | 98.8 | +0.6 (+0.1 to +1.2) | 0.1 | 0.1 | +0.1 (-0.0 to +0.2) | 0 / 1 |
| held vowels, healthy people, men | 37 | 97.4 | 96.7 | +0.7 (+0.3 to +1.1) | 0.0 | 0.0 | -0.0 (-0.0 to +0.0) | 3 / 3 |
| sentences, healthy people, women | 40 | 97.1 | 92.8 | +4.3 (+3.2 to +5.5) | 2.8 | 4.2 | -1.5 (-2.2 to -0.8) | 0 / 3 |
| sentences, healthy people, men | 36 | 98.0 | 92.2 | +5.7 (+4.4 to +7.1) | 2.0 | 5.7 | -3.8 (-4.7 to -2.9) | 0 / 2 |
| usual voice, women | 24 | 97.6 | 95.4 | +2.2 (+1.7 to +2.7) | 1.7 | 2.4 | -0.7 (-1.0 to -0.3) | 1 / 2 |
| usual voice, men | 16 | 98.9 | 91.0 | +7.9 (+5.5 to +10.6) | 0.9 | 5.6 | -4.7 (-7.1 to -2.9) | 0 / 3 |
| high voice, women | 24 | 97.4 | 95.1 | +2.3 (+1.8 to +2.7) | 1.5 | 2.1 | -0.6 (-1.2 to +0.0) | 1 / 3 |
| high voice, men | 16 | 97.2 | 93.7 | +3.6 (+2.3 to +4.9) | 2.5 | 2.2 | +0.3 (-1.4 to +2.8) | 0 / 4 |
| low voice, women | 24 | 97.5 | 95.3 | +2.2 (+1.7 to +2.7) | 2.0 | 2.1 | -0.1 (-0.7 to +0.5) | 1 / 3 |
| low voice, men | 16 | 98.5 | 85.5 | +13.0 (+7.6 to +19.9) | 1.3 | 9.4 | -8.1 (-12.1 to -4.6) | 0 / 5 |
| loud voice, women | 24 | 99.0 | 96.5 | +2.4 (+2.0 to +2.9) | 0.9 | 1.6 | -0.7 (-1.1 to -0.3) | 0 / 2 |
| loud voice, men | 16 | 99.1 | 94.4 | +4.7 (+3.4 to +6.3) | 0.8 | 3.4 | -2.6 (-4.2 to -1.5) | 0 / 2 |
| ordinary speech, 200-400 Hz, women | 24 | 96.9 | 96.1 | +0.8 (+0.2 to +1.4) | 2.3 | 1.4 | +0.8 (+0.5 to +1.3) | 1 / 2 |
| ordinary speech, 200-400 Hz, men | 11 | 68.5 | 69.1 | -0.6 (-16.0 to +11.5) | 30.7 | 8.9 | +21.8 (+8.1 to +43.1) | 1 / 22 |
| **main score, women** | | 81.6 | 64.9 | +16.7 (+15.1 to +18.4) | | | | |
| **main score, men** | | 84.7 | 62.6 | +22.1 (+19.7 to +24.5) | | | | |

| before the page's rules | right, network | live detector | wrong, network | live detector |
|---|---|---|---|---|
| ordinary speech, as recorded, women | 96.1 | 97.8 | 1.8 | 0.8 |
| ordinary speech, as recorded, men | 96.4 | 93.7 | 1.6 | 1.6 |
| bad microphones, women | 92.4 | 80.9 | 3.0 | 4.3 |
| bad microphones, men | 88.5 | 60.9 | 4.2 | 9.2 |
| room noise, dull or breathy voice, women | 96.5 | 92.6 | 1.4 | 1.4 |
| room noise, dull or breathy voice, men | 96.6 | 82.8 | 1.5 | 1.5 |
| light or soft voice, women | 96.8 | 95.7 | 1.4 | 1.4 |
| light or soft voice, men | 96.3 | 89.1 | 1.9 | 2.2 |
| simulated creak, women | 78.3 | 20.8 | 16.9 | 32.7 |
| simulated creak, men | 81.6 | 24.4 | 14.9 | 12.3 |
| real doubled voice, women | 71.3 | 12.5 | 27.4 | 76.1 |
| real doubled voice, men | 81.4 | 40.2 | 16.7 | 23.4 |
| real slow, uneven creak, women | 37.2 | 14.8 | 54.6 | 42.7 |
| real slow, uneven creak, men | 49.6 | 9.0 | 44.4 | 28.6 |
| sentences beside real creak, women | 93.3 | 90.2 | 5.8 | 7.4 |
| sentences beside real creak, men | 95.5 | 89.2 | 3.8 | 4.9 |
| held doubled vowels, voice patients, women | 88.9 | 53.8 | 11.1 | 45.8 |
| held doubled vowels, voice patients, men | 77.4 | 59.7 | 22.6 | 39.3 |
| held vowels, healthy people, women | 99.8 | 99.9 | 0.1 | 0.1 |
| held vowels, healthy people, men | 100.0 | 99.9 | 0.0 | 0.0 |
| sentences, healthy people, women | 97.1 | 95.8 | 2.5 | 3.4 |
| sentences, healthy people, men | 98.2 | 94.7 | 1.7 | 3.1 |
| usual voice, women | 97.0 | 97.5 | 1.3 | 0.9 |
| usual voice, men | 98.5 | 92.7 | 0.8 | 0.9 |
| high voice, women | 97.1 | 98.0 | 2.3 | 0.7 |
| high voice, men | 96.9 | 98.1 | 2.5 | 1.2 |
| low voice, women | 97.1 | 97.8 | 1.8 | 0.9 |
| low voice, men | 98.2 | 86.9 | 1.3 | 1.9 |
| loud voice, women | 98.7 | 98.7 | 0.7 | 0.5 |
| loud voice, men | 98.8 | 96.8 | 0.7 | 0.4 |
| ordinary speech, 200-400 Hz, women | 95.8 | 98.1 | 1.9 | 0.5 |
| ordinary speech, 200-400 Hz, men | 67.3 | 88.0 | 28.7 | 8.2 |

Nobody speaks, a line stands (% of the time), new / live: 7.94 / 11.39; engines 6.4 / 8.8, household 1.9 / 2.9, alarms and bells 2.2 / 11.3, animals 18.7 / 23.1, weather and water 2.2 / 4.9; grey 0.03.

| ordinary speech, a minute | women, new | live | difference (90 %) | men, new | live | difference (90 %) |
|---|---|---|---|---|---|---|
| jumps of 8 semitones or more | 10.0 | 9.6 | +0.4 (-2.2 to +3.1) | 7.5 | 7.3 | +0.3 (-3.1 to +4.3) |
| - of these beyond the voice's own | 2.1 | 1.5 | +0.6 (-1.0 to +2.2) | 2.9 | 1.2 | +1.7 (-0.5 to +5.1) |
| steps of 4-8 semitones | 2.7 | 18.0 | -15.3 (-18.8 to -11.6) | 2.7 | 15.4 | -12.7 (-16.0 to -9.7) |
| breaks up to 300 ms | 47.2 | 27.9 | +19.3 (+13.4 to +25.5) | 44.5 | 20.5 | +24.0 (+17.9 to +29.7) |
| - of these beyond the voice's own | 0.0 | 0.0 | +0.0 (+0.0 to +0.0) | 0.0 | 0.0 | +0.0 (+0.0 to +0.0) |
| islands under 100 ms | 3.8 | 3.5 | +0.3 (-0.9 to +1.3) | 4.3 | 2.0 | +2.3 (+0.5 to +4.2) |
| sudden drops | 0.4 | 0.0 | +0.4 (+0.1 to +0.8) | 0.1 | 0.1 | +0.1 (-0.1 to +0.4) |
| sudden leaps | 0.1 | 0.1 | +0.0 (-0.1 to +0.1) | 0.3 | 0.6 | -0.3 (-0.9 to +0.4) |

The lines were read 80 ms (new) and 115 ms (live) late, as they usually are. Here they fit best at new 80 / 80 ms, live 115 / 115 ms (women / men).

The plans' old targets, women / men: real doubled voice, right 72 / 82 % (target at least 60: met / met); real doubled voice, half 5 / 5 % (target at most 20: met / met); real slow, uneven creak, right 29 / 45 % (target at least 55: missed / missed); real slow, uneven creak, ringing 36 / 20 % (target at most 12: missed / missed); Q of the network 5.3 / 4.8 % (target 4.3: missed / missed).

| resonance, women / men | page, new | page, live | network alone | network before it |
|---|---|---|---|---|
| error (Q, %) | 5.20 / 4.73 | 8.79 / 8.47 | 5.33 / 4.76 | 5.19 / 4.78 |
| error, everyday | 4.80 / 4.54 | 8.75 / 8.21 | 4.81 / 4.21 | 4.69 / 4.16 |
| error, voice | 4.46 / 4.24 | 7.21 / 7.36 | 4.51 / 4.20 | 4.22 / 4.25 |
| error, damage | 5.59 / 5.26 | 10.21 / 9.06 | 5.80 / 5.55 | 5.56 / 5.36 |
| error, light | 5.83 / 4.81 | 8.72 / 9.12 | 6.06 / 4.93 | 6.09 / 5.20 |
| share of a change shown, clean | 0.94 / 0.89 | 0.72 / 0.63 | 0.92 / 0.89 | 0.94 / 0.89 |
| share of a change shown, everyday | 0.92 / 0.89 | 0.43 / 0.42 | 0.91 / 0.89 | 0.94 / 0.89 |
| share of a change shown, voice | 0.88 / 0.89 | 0.51 / 0.65 | 0.89 / 0.88 | 0.89 / 0.86 |
| share of a change shown, damage | 0.95 / 0.88 | 0.36 / 0.14 | 0.94 / 0.85 | 1.01 / 0.85 |
| share of a change shown, light | 0.87 / 0.90 | 0.34 / 0.28 | 0.83 / 0.90 | 0.84 / 0.91 |
| half of a change after, clean (s) | 1.22 / 1.26 | 3.62 / 3.62 | 1.24 / 1.22 | 1.06 / 0.98 |
| time with a value, everyday (%) | 96 / 94 | 94 / 87 | 91 / 99 | 92 / 97 |
| - at any strength (page) | 100 / 95 | 99 / 93 | - / - | - / - |
| time with a value, light | 93 / 98 | 96 / 93 | 76 / 93 | 71 / 89 |
| time at full strength, everyday (%) | 90 / 93 | 94 / 87 | - / - | - / - |
| time at full strength, light (%) | 76 / 92 | 96 / 93 | - / - | - / - |
| over 8 % wrong, everyday (% of it) | 3.9 / 1.3 | 31.9 / 27.0 | 1.4 / 1.2 | 1.6 / 1.2 |
| spread in an unchanged voice (%) | 1.54 / 1.42 | 2.85 / 2.42 | 1.56 / 1.40 | - / - |
| first value after (s) | 0.8 / 0.7 | 5.0 / 5.4 | - / - | - / - |
| women above men (share of pairs) | 0.993 | 0.990 | 0.993 | |

Voices without a marker at full strength on their unchanged recording: 0 / 0. Error of the new page over the live one: women 0.59 (0.54 to 0.65), n 24, men 0.56 (0.53 to 0.59), n 24.

| the value is rough (new page, only reported), women / men | of the time with voice (%) | off by then (%) | at full strength (%) | more than 8 % off (%) | more than 15 % off (%) |
|---|---|---|---|---|---|
| all | 11.3 / 4.0 | 7.3 / 5.3 | 4.6 / 4.4 | 25.2 / 13.6 | 5.2 / 2.0 |
| everyday | 6.1 / 1.0 | 7.7 / 4.0 | 4.5 / 4.2 | 38.5 / 4.2 | 4.1 / 0.0 |
| voice | 3.4 / 0.4 | 6.9 / 6.9 | 4.3 / 4.3 | 18.3 / 18.8 | 2.9 / 0.0 |
| damage | 23.6 / 11.6 | 6.7 / 5.6 | 4.7 / 4.6 | 18.6 / 15.2 | 4.7 / 3.4 |
| light | 17.3 / 6.0 | 7.8 / 4.9 | 5.0 / 4.9 | 26.1 / 13.4 | 7.0 / 0.0 |

| the same people in another voice, against their usual one: % (people in whom it goes up) | women, new | live | network alone | men, new | live | network alone |
|---|---|---|---|---|---|---|
| high | +1.9 (20 of 23) | +2.8 (18 of 24) | +2.2 (21 of 24) | +3.1 (13 of 15) | +7.5 (12 of 16) | +3.7 (15 of 16) |
| low | -3.3 (0 of 24) | -6.2 (2 of 24) | -4.3 (0 of 24) | -2.8 (0 of 16) | -5.4 (2 of 16) | -2.4 (0 of 16) |
| loud | +0.7 (18 of 24) | -0.2 (10 of 24) | +0.9 (17 of 24) | +0.4 (11 of 16) | -0.9 (5 of 16) | +0.9 (12 of 16) |

| limits, pitch | limit | women | men | |
|---|---|---|---|---|
| ordinary speech: right | at most 0.5 under the live page | 1.32 | 4.4 | held |
| ordinary speech: wrong | at most 0.3 over the live page | 0.631 | -1.92 | MISSED |
| ordinary speech at 200-400 Hz: an octave off | at most 0.1 over the live page | 0.22 | - | MISSED |
| bad microphones: right | at most 1 under the live page | 12.6 | 30.3 | held |
| light or soft voice: right | at most 0 under the live page | 4.23 | 8.26 | held |
| ordinary speech: jumps of 8 semitones or more beyond the voice's own, a minute | at most 3 over the live page | 0.569 | 1.71 | held |
| ordinary speech: breaks beyond the voice's own, a minute | at most 3 over the live page | 0 | 0 | held |
| ordinary speech: sudden drops, a minute | at most 2 | 0.421 | 0.144 | held |
| simulated creak: more right than the live page | interval over 0 | 57.2 | 50.9 | held |
| simulated creak: values at half the pitch or ringing | fewer than the live page | -27.8 | -15.2 | held |
| real doubled voice: more right than the live page | interval over 0 | 59.4 | 30.4 | held |
| real doubled voice: values at half the pitch or ringing | fewer than the live page | -12.1 | -3.54 | held |
| real slow, uneven creak: more right than the live page | interval over 0 | 22.3 | 29.6 | held |
| real slow, uneven creak: values at half the pitch or ringing | fewer than the live page | -7.02 | -13 | held |
| single voices, ordinary speech: 5 points less right or 5 more wrong | none | 0 | 2 | MISSED |
| nobody speaks: a line stands, % of the time | at most .5 over the live page | -3.44 |  | held |
| nobody speaks, the worst of five groups | at most 3 over the live page | -1.07 |  | held |

| limits, resonance | limit | women | men | |
|---|---|---|---|---|
| same formants, pitch 100 to 230 Hz, clean: false change (%) | +/-2 | -0.012 | 0.326 | held |
| same formants, pitch 100 to 230 Hz, light12: false change (%) | +/-3 | -1.01 | 0.434 | held |
| share of a change that the network reads, all | 0.9-1.1 | 0.991 | 0.979 | held |
| share of a change that the network reads, up | 0.85-1.15 | 1.04 | 0.907 | held |
| share of a change that the network reads, down | 0.85-1.15 | 0.816 | 1.01 | MISSED |
| people from low to high on /a/: read minus measured (%) | +/-4 | -5.71 | -3.07 | MISSED |
| people from low to high on /i/: read minus measured (%) | +/-4 | - | -0.878 | held |
| people from low to high on /u/: read minus measured (%) | +/-4 | - | 7.5 | MISSED |
| half of a change, clean (s) | at most 1.3 | 1.24 | 1.22 | held |
| nine tenths of a change, clean (s) | at most 2.6 | 2 | 1.78 | held |
| half of a change, everyday (s) | at most 1.5 | 1.32 | 1.22 | held |
| nine tenths of a change, everyday (s) | at most 3.0 | 2 | 1.8 | held |
| spread in an unchanged voice (%) | at most 1.7 / 1.9 | 1.56 | 1.4 | held |
| real error over the stated one, everyday | .75-1.3 | 0.963 | 0.929 | held |
| sure and wrong, everyday (% of the time with a value) | at most 3 | 0.801 | 1.47 | held |
| real error over the stated one, voice | .75-1.3 | 0.921 | 0.938 | held |
| sure and wrong, voice (% of the time with a value) | at most 3 | 1.56 | 1.32 | held |
| real error over the stated one, damage | .75-1.3 | 0.894 | 0.973 | held |
| sure and wrong, damage (% of the time with a value) | at most 6 | 0.754 | 2.09 | held |
| real error over the stated one, light | .75-1.3 | 0.994 | 1.05 | held |
| sure and wrong, light (% of the time with a value) | at most 3 | 2.01 | 2.15 | held |
| women above men (share of pairs) | at least .97 | 0.993 |  | held |
| the first seconds: error after 1 s of voice (%) | at most 3 | 2.51 | 2.31 | held |
| error against the network before it: upper end of the interval | at most 1.05 | 1.06 | 1.04 | MISSED |
