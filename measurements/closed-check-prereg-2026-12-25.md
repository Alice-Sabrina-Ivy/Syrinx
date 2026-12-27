# One closed check of the page's two networks (plan, 2026-12-25)

One amendment for two plans: [pitch-net-prereg-2026-12-21.md](pitch-net-prereg-2026-12-21.md) and [resonance-net-prereg-2026-12-21.md](resonance-net-prereg-2026-12-21.md). Written and committed before anything closed was opened. Programs and run sheet: [scripts/closed-check](../scripts/closed-check/README.md). The result goes into `closed-check-<date>.md`.

## 1. Why, and what it decides

The page draws pitch with candidate 5 (`pitch-c5.bin`, sha256 7f58a49a…) and resonance with P1 (`resonance-p1-a.bin`, sha256 863675ca…). Both were chosen on development sets, as named exceptions: c5 misses 2 of its 41 limits against harm, P1 misses 11 of its limits. By their plans the sealed recordings would open only for a network that passes, and none did.
So nobody knows how good the page is on strangers. **The question: is the new page better than the live one (`main` at cfbce00e: autocorrelation detector, spectral-warp readout), for women and for men, on people nobody has looked at, and by how much?**

Both networks stay in the page whatever comes out, unless the check gives "go back" (section 5). It chooses nothing, tunes nothing, and there is no second one: afterwards these people are used.

**Frozen:** weights, decoder, readout rules, `src/` of the commit named at the start of the run, the live version, this plan, and the programs in `scripts/closed-check` with the makers and scorers they use. `run.sh tree` compares all of it with this plan's last commit and writes every sha256 to `frozen.txt`.

## 2. Who

Women and men apart and in equal numbers wherever the set has them. Seed 20261225 for every draw. People get numbers; no id of a corpus is written anywhere, and of the voice patients only totals.

| set | closed people | practice people (used before) | sound for the page, min | what for |
|---|---|---|---|---|
| **the 48 voices**: Common Voice 22 English, archive 9, readers with no clip in another archive, at least 100 s, passing the training selection's quality rules | 12 deep men (under 98 Hz), 12 men (100-150), 12 women (165-210), 12 women of 215 Hz and up; a group with fewer takes all it has | archives of the training half, readers kept out of training | | |
| - as recorded, 75 s each | 48 | 48 | 60 | ordinary speech; a voice's own place; an unchanged voice |
| - made brighter and darker (the resonance study's program: five states of 8 s, up to 12 %), clean and in one condition of each group: noise (a room, or a room through a thin microphone), voice (dull, breathy, or creaking), bad microphones (webcam, two noise suppressors, a codec; all simulated), light voice (12, 6 or 0 dB over the noise) | 48 | 48 | 160 | bad microphones, noise; **the resonance marker against a known change** |
| - light voice (source falling 6-12 dB more an octave, breath, soft, over noise); usual voice 10 and 20 dB softer | 20 + 20 | the same | 14 | light and soft |
| - simulated creak: the study's maker (doubled, slow pulses) and the second one, which never made training sound | 24 + 24 | the same | 18 | creak, exact truth |
| **real speech with a laryngograph**: AVID speakers held out, ARCTIC slt, PTDB-TUG, FDA: rows of real creak and ordinary sentences, 45 s of a row at most | 12 men and 16 women with creak, and their ordinary sentences | AVID's development part | 26-45 | real creak |
| **read sentences with a laryngograph** (ds005403), 24 a person: the 12 with most doubled or slow voice, 12 others | 4 women, 3 men | 5 + 4 | 14 | real creak |
| **held vowels of voice patients that are doubled evenly** (Saarbruecken), at most 4 a person | the closed fifth: 32 women, 31 men | a development fifth, 27 + 24 | 4 | real doubled voice |
| **healthy speakers** (Saarbruecken), 18 or older, never used by any step: a sentence, and a, i, u at usual, low and high pitch | 100 + 100 (network alone), 40 + 40 of them for the page | people of the first confirmation | 21-24 | high, low and held voice, truth from the laryngograph; what the formants did when a person changes the pitch |
| **EARS**: usual, high, low and loud voice, 20 s each | the closed 20 + 20, **used once** for an earlier resonance network | the open 40 | 53 | changes a person makes on purpose |
| **nobody speaks**: ESC-50 fold 5, 40 kinds without human sounds | fold 5 | fold 1 | 27 | false lines |
| pitch moved 100 to 230 Hz with the same formants; the first seconds (network alone) | 24 and 48 of the voices | the same | - | the resonance plan's leak and cold start |

About 400 minutes for the page, heard by both versions.

**If a part is missing** when the run starts (`run.sh look` asks before anything is opened): archive 9 missing: no check, everything stops. Any other part missing: its cells are "not run", named in the note and in the sentences, and its limits are neither held nor missed. The outcome can then be at best "partly passed".

## 3. What is read

- **What the page draws**, with "Only show pitch while I'm speaking" on: the hook and its workers of both versions, run without a browser ([replay.mjs](../scripts/closed-check/replay.mjs)), then the graph's own stroking and the row's own rules ([page.mjs](../scripts/closed-check/page.mjs)). A line drawn grey (not taken for the user's voice) counts as nothing. Compared before with seven recordings of the real page in Chrome: new version, both draw a pitch in 96.5-99.7 % of the moments and agree within half a semitone in 98.9-100 % of them; live version 98.3-99.7 and 99.0-99.5 %. The marker: medians .01-.14 % apart (new), .01-.72 % (live).
- **The networks alone**: the pitch worker's posts before the page's rules, and P1's answers with its study's readout, for the plans' own limits.
- **The live version on the same sound**, everywhere.
- Every 10 ms. Each version's usual lateness is made good (new 80 ms, live 115 ms, as measured on the real pages); where the line fits best here is reported, and if that is more than 10 ms away from it for either version, the sentence about right pitch names it.

**Truth.** Ordinary speech: where Praat's two methods agree (the pitch plan's rule; undecided moments count for nobody). Both are of the live detector's family, which favours the live page (section 8). Changed sound: the truth of the clean sound. Real creak and healthy speakers: the laryngograph's closures. Simulated creak: known. Resonance: the change that was made. Moments over 400 Hz are left out, and those under 55 Hz where nothing is drawn: the graph ends there.

## 4. Scores and limits

**Pitch**, as in its plan: right within 6 % (20 % in slow, uneven creak, 3 % in held vowels), half and double within 8 %, wrong = half + double + ringing + other. In real creak a person counts for at most 100 frames of a kind. **Main score** = right - half of wrong, the mean over four situations with equal weight: ordinary speech; bad microphones and noise; light or soft voice; creak (simulated, real doubled, real slow and uneven).
**Resonance.** **Main score** = the plan's Q of the marker on the page: root mean square error against the known change, in %, over the five groups of conditions; one moment counts at most 15 %; hidden moments cost the last value's error and at least 5 %, before a first value 8 %. In the live version a dimmed marker counts as shown, in its favour. A voice for which the page shows nothing is not left out.
**Intervals:** 90 %, 1,000 draws of people, the same people for both versions, within the kind of recording.

| pitch, new page against the live one, women and men each | limit | from |
|---|---|---|
| ordinary speech | right at most .5 points under, wrong at most .3 over | plan |
| ordinary speech at 200-400 Hz, an octave off | at most .1 points over | plan |
| ordinary speech: jumps of 8 semitones or more, breaks | each at most 3 a minute over; only those beyond the voice's own count (Praat's line leaps and pauses too) | plan |
| ordinary speech: sudden drops | at most 2 a minute | amendment 2 |
| bad microphones | right at most 1 point under | plan |
| light or soft voice | right not under | plan |
| simulated creak; real doubled voice; real slow, uneven creak | more right, interval over 0; fewer values at half the pitch or ringing (over 1.35 times it) | amendment 1 |
| single voices, ordinary speech | nobody loses more than 5 points right or gains more than 5 wrong | plan |
| nobody speaks | a line stands at most .5 points more of the time, in no group of noises more than 3 points | plan |

A limit of the kind "at most x under or over" is missed when the value is past twice the limit, or past the limit with an interval that leaves out "no change" (amendment 1's rule). A cell with under 3 people or 10 s of the kind for a sex is reported without a limit (the plan's rule).

| resonance, the network alone, women and men each | limit | P1 in development | practice run of this check |
|---|---|---|---|
| false change when only the pitch goes from 100 to 230 Hz, clean / light 12 dB over noise | +/-2 % / +/-3 % | -.4, +.9 / -1.4, +1.7 | -.1, +.4 / -1.0, +1.3 |
| share of a change that is read: all, up, down | .90-1.10, .85-1.15, .85-1.15 | .94, .95; .95, 1.01; .87, .93 | 1.04, .98; 1.10, .94; .86, .97 |
| people going from low to high on one vowel, read minus measured: /a/ both, /i/ and /u/ men (Praat is no truth for women's) | +/-4 % | /a/ **-4.6**, -3.6; +.6; +3.5 | /a/ **-7.4** (-11.9 to -4.2), -3.6; -.9; +2.9 (60 + 60 people) |
| half / nine tenths of a change, clean | 1.3 / 2.6 s | half **on the limit** | 1.24, 1.20 / 2.44, 2.42 |
| the same, everyday | 1.5 / 3.0 s | kept | 1.30, 1.20 / 2.64, 2.50 |
| spread in an unchanged voice | 1.7 (women), 1.9 (men) % | 1.4, 1.3 | **2.0**, 1.6 |
| real error over the stated one, each group of conditions | .75-1.3 | kept | .84-1.15 |
| sure and wrong | 3 % of the time, 6 % with bad microphones | kept | everyday **3.0**, .1; others .2-4.6 |
| women above men | 97 % of the pairs | on the limit | 99 % |
| after 1 s of voice | 3 % | kept | **3.1**, 2.7 |
| error against N3, the network before it, same sound | upper end of the ratio at most 1.05 | - | **1.12**, .99 |

These are the lines of "Passed" in section 19 of the resonance plan, without the two on artificial bodies (section 6).

## 5. Outcomes

For each network on its own, by the program (`score.py`), in this order:

1. **Go back**: for women or for men the new page is worse, said with an interval. Pitch: main score under the live page's with the whole interval under 0; or in ordinary speech **right minus wrong** more than 1 point under the live page's with the whole interval under 0. There a wrong value weighs as much as a right one: more wrong values are no harm only where at least as many right ones come with them. Resonance: the interval of the ratio of the errors (new / live) wholly over 1, or the marker stands less than half as much of the time as the live page's. **That is the fault that makes the older reading the better choice**, and the older reading goes back into the page for that quantity until it is understood.
2. **Failed**: not worse, but not shown to be better for both: the main score's interval touches 0 (pitch) or the ratio's touches 1 (resonance) for women or for men. For resonance "better" also asks that in everyday sound the marker stands at any strength at most 5 points less of the time than the live page's, at full strength at least half of the time, and shows at least half of a change in clean sound: an empty row would cost only 8 %, less than the live page's marker (9 in development, 9.2 in the practice run).
3. **Partly passed**: better for women and for men, and at least one limit of section 4 is missed or not run. Every missed one is named.
4. **Passed**: better for women and for men, every limit held.

Only reported: the pitch before the page's rules; every cell of `score.py` that has no limit here (room noise, healthy speakers, held vowels, high, low and loud voice, sentences beside creak); steps, islands and leaps; lateness; the marker's share of a change, its speed and how much of the time it stands; EARS; the first marker; N3.
The old targets are reported as met or missed, without a say: real doubled voice right 60 % and half at most 20 %, slow and uneven creak right 55 % and ringing at most 12 %, resonance Q 4.3.

## 6. Where this departs from the plans

| departure | reason |
|---|---|
| a network that did not pass is confirmed | the page ships it; the user wants to know |
| the page's line is what is judged, against the live page, and only then the networks | that is the question; the plans asked about networks |
| archive 9 for both networks, 24 + 24 voices | archive 10 is used up; more people need more time |
| RMVPE, SwiftF0 and the other detectors do not run, so "more right than every other detector" is not asked | they are not in the page |
| the artificial bodies (limits A1 and B1) do not run | made voices, not strangers; they were used |
| T2, the pairs, background sets, second talker, held notes, hums, voice switches and the two-microphone set do not run | no fresh people, or measured on the page itself ([live-against-new-2026-12-24.md](live-against-new-2026-12-24.md)); the held notes have their own test |
| the real fry of two singers and "Taschenfaltenstimme" do not run | under 3 speakers a sex the plan gives them no bar |
| one condition of each group for a voice instead of all | time; each condition has 12-24 voices, half of them women, so no single one is judged |
| "look at most 60 a minute" in real creak is not asked | it was counted on posted values, not on the drawn line; jumps and drops are asked in ordinary speech |
| an unchanged voice for 75 s instead of 90 | archive 9 has few readers with more |
| the two real noise suppressors are replaced by simulated ones | the programs are no longer on the PC |
| 16 kHz sound, nothing over 8 kHz | disk space; both networks and the voice detector hear only that. The live version hears less than it would, but its detector works at 16 kHz too |
| "partly passed" allows any number of missed limits, all named; the plans' partial success allowed none (pitch) or one narrowly missed (resonance) | the networks are known to miss some; the question is whether they are better than what is live |
| of the resonance guards 6 and 10 only the main line (real over stated error by group; women above men), not the single conditions nor the place against a measured one | each condition has too few voices; no measured place on this archive |
| lateness made good, page rules on | the graph is what is judged; both plans tuned no lag |
| kinds of voice in the doubled vowels checked by a rule instead of by hand | nobody listens to closed patients |
| of the 100 + 100 healthy speakers 40 + 40 for the page | time |

## 7. The words

`score.py` writes them with the numbers filled in (`words.md`), and they are used as they stand. x / y are women / men.

First sentence, by outcome:

- **Passed:** "Checked once, mostly on people nobody had looked at: it passed."
- **Partly passed:** "Checked once, mostly on people nobody had looked at: better than the reading before it for women and for men, but it missed some of its limits."
- **Failed:** "Checked once, mostly on people nobody had looked at: **it was not shown to be better than the reading before it** for both women and men."
- **Go back:** "Checked once, mostly on people nobody had looked at: **it was worse than the reading before it.** The earlier reading is the better choice until this is understood."

Then, whatever the outcome:

- **Pitch:** "On n women and n men from an archive that nobody had opened before, the line on the page showed the right pitch in x / y % of ordinary speech (women / men; the page before it: x / y %) and a wrong one in x / y % (x / y %), through simulated bad microphones the right one in x / y % (x / y %). In ordinary speech it leaped by 8 semitones or more x / y times a minute (x / y), broke off for up to .3 s x / y times (x / y; the voice's own short pauses are among them) and fell for a moment x / y times (x / y). In other people, some of them from recordings used in earlier studies, it showed the right pitch in real doubled voice (n women and n men) in x / y % (x / y %) and in real slow, uneven creak (n women and n men) in x / y % (x / y %)."
- **Resonance:** "On n women and n men from an archive that nobody had opened before, made brighter and darker by known amounts, the marker on the page was off by x / y % on average (root mean square, women / men; the page before it: x / y %), showed x / y % of a change in clean sound (x / y %), and stood at full strength in x / y % of everyday sound and as a rough value in another x / y %, off by x / y % then. One word said again and again, where rough values are least reliable, was not part of the check."
- "Missed: ..." with every limit that was missed and for whom; "Not run: ..." with every part that was not run.

They take the place of these: in the pitch card "It has not been confirmed on people nobody has looked at" to "It is used as a named exception."; in the resonance card "It has not been confirmed on people nobody has looked at" (that no network of its round passed its plan stays); in the pull request the exception "Neither network has been confirmed on fresh voices", by: "**Both networks were checked once, mostly on voices nobody had looked at** (n women and n men; for real creak other people, some of them used in earlier studies; others again for held vowels). Pitch: *outcome*. Resonance: *outcome*." and the sentences above.
"On trial" goes out of the pull request only after "passed" or "partly passed" for both.

## 8. A second look before the commit: could it pass although the page is bad, or fail although it is good?

Tried with known answers in the page's place (`score.py --plant`; the dry run repeats it). Seen as they should be: the truth itself (passes every line), the live page against itself (not better), against the truth (go back), everything an octave low, nothing drawn, 150 ms late, 50 ms later than usual, falling for a moment ten times a minute, 2 % of ordinary speech an octave low, one ruined woman and one ruined man, good for women only, a line on engines alone;
for the marker the true change, half of every change, no movement, the wrong way, no marker, always dimmed, wrong for men only. The same with a quarter of the people.

**Could pass although bad**, and what was done:

- *A right but restless line.* The main score does not see jumps, and on the real pages the live line was calmer in women (false jumps 14 against 25 a minute, [live-against-new-2026-12-24.md](live-against-new-2026-12-24.md)). So jumps, breaks and drops have limits, and the sentence always gives jumps and drops. Here, on ordinary speech, the two were alike (10.9 against 11.3 a minute in women, 7.7 against 10.7 in men).
- *Good in creak, worse in ordinary speech.* Creak is a quarter of the main score and gains 20 to 60 points. So ordinary speech has its own "go back", and its own limits.
- *An empty resonance row.* It costs 8 %, less than the live marker. So "better" also asks that the marker stands and moves (section 5).
- *A line that is late.* Making the lateness good hides it. So where each line fits best is reported.
- *Changes of the same make as the training.* The brighter and darker voices are made by the study's own program, and P1 learned from the like; the live reader did not. This favours P1. The natural changes (one person's vowels from low to high, EARS) are the counterweight: the first has a limit, the second is reported. The sentence says "made brighter and darker".
- *Simulated microphones and creak*, for the same reason. The second creak maker never made training sound; the real creak has its own limits.
- *Good for one sex or for most people.* Every line is asked of women and of men; single voices have their own line.

**Could fail although good**, and what was done:

- *The first draft of two rules was wrong*, and the practice run showed it: pitch came out as "go back" for women and resonance as "failed". The first had counted every wrong value against the page although as many right ones came with them (right +1.3, wrong +1.3 points: the live line shows nothing in those moments). The second had compared the new marker at full strength with the live one at any strength. Both rules are now as in section 5. Three limits were corrected as well: "nobody speaks" was absolute (.5 % of the time) in the draft, while the plan compares with the older detector, and both versions draw a line over barking dogs and engines (8.9 and 12.9 % of the time);
  jumps and breaks were counted without the voice's own, and the truth itself failed; 5 seconds of high men's voices had a limit. **All of this was changed on practice people only.**
- *Many limits at once.* A line whose true value lies on its limit is missed half of the time. So a missed line makes it "partly passed", never "failed", and the tables show value and limit. **By the practice run "passed" is unlikely for both networks and "partly passed" likely**: it missed 4 of 17 limits in pitch (women: wrong values in ordinary speech, an octave off at 200-400 Hz, one voice; men: half or ringing values in real doubled voice) and 5 of 24 in resonance (bold in section 4, all for women).
- *The truth is wrong.* Praat's agreement favours a detector of its own family. In the practice run women's ordinary speech gained nothing by it (right minus wrong 0.0, interval -1.0 to +.9), but +5.1 (3.7 to 6.7) in healthy women's sentences and +7.9 (6.8 to 9.1) in sentences beside creak, where the laryngograph is the truth. The note must give both. If the true difference is 0, "go back" by ordinary speech comes by chance in about 1 of 20 checks.
- *The live version was tuned on PTDB-TUG and FDA*, which are in the real creak here. This favours the live page, a little, and stays.

**Is any limit out of reach for the number of people?** Half-widths of the 90 % intervals in the practice run, women / men:

| | right | wrong |
|---|---|---|
| ordinary speech, 24 + 24 | .6 / 2.9 | .6 / 1.3 |
| bad microphones, 24 + 24, one microphone each | 5.6 / 8.4 | 3.4 / 3.2 |
| light or soft voice, 24 + 24 | 1.0 / 3.0 | .6 / 2.6 |
| simulated creak, 18 + 18 | 6 / 10 | 7 / 6 |
| real doubled voice, 13 + 16 | 5 / 7 | 5 / 4 |
| real slow, uneven creak, 13 + 16 | 9 / 7 | 9 / 7 |
| main score | 1.6 / 3.2 | |

The gains in the practice run were +18.2 / +23.0 in the main score, +30 to +59 points right in creak, +13 / +31 through bad microphones: far outside. The limits of .3 and .1 points in ordinary speech are smaller than these intervals; amendment 1's rule keeps chance from missing them often (about 1 in 20 where nothing changed). "Fewer values at half the pitch or ringing" in men's real doubled voice (+2.1, -2.1 to +6.4) can go either way: the live line's wrong values there are mostly of other kinds (6 of 41 points).
The ratio of the resonance errors has +/-.04: .65 / .57 in the practice run.
The speeds rest on few steps: with a quarter of the voices (6 + 6) half of a change came after 1.94 / 1.70 s instead of 1.24 / 1.20. So a missed speed limit alone says little, and the note says so.

## 9. The dry run

All programs ran on practice people of the same kinds (section 2) on 2026-12-25, through one unit of the PC's queue: making the sets 12 min, live page 33 min, new page 43 min, the networks alone 10 min, scoring under 1 min. With packing the archive (about 7 min) **the closed run needs about 1 h 50 min of work**, 1 h 20 min with two units, plus waiting for the queue; 8 GB of disk. Measuring the archive's readers on the processor instead of the graphics card gave the same figures for all 8 readers compared.

A short dry run (a quarter of the practice people, about 100 min of sound, half an hour) went through `run.sh` as the closed one will; its main figures are in `scripts/closed-check/dry.json`, so that the same step on the frozen commit can see whether the programs still read the live page as they did.

The numbers are in the tables above only as far as they set expectations. They are from development people and are no result.

## 10. What even "passed" would not show

- 24 women and 24 men who read English sentences into their own microphones, 7 to 28 people in the other cells: a rare kind of voice can still go wrong. No child, nobody known to be trans or nonbinary, no singer, no other language but German vowels.
- Microphones and most creak are simulated; no phone, no room, no second talker, no whisper.
- The resonance is checked for changes, not for its place on the scale, and against changes made by a computer.
- Nothing about other browsers, a slow computer, a busy page: the page's own code ran, not a browser.

## 11. Changes to frozen files after this plan was committed

One dated line each: what, why, whether it can move a number, and whether anything closed had been opened.

- **2026-12-26, before anything closed was opened: the sentences of section 7** (`words()` in `score.py`, the run sheet, and section 7 above, which gives the new wording; the old one is in commit 6143ff2c). They said that every figure came from people nobody had looked at. For real creak that is not so: ARCTIC slt, PTDB-TUG and FDA were used to choose earlier detectors and AVID in earlier studies, and the closed EARS people were used once (section 2). Now the first sentence says "mostly", the archive's people and those with real creak each have a sentence of their own with their numbers, and the resonance sentence stands by itself.
- **2026-12-26, the same commit: the limit on breaks "beyond the voice's own" (section 4) cannot be missed.** "The voice's own" is Praat's line, and that one breaks off for up to 300 ms 241 / 219 times a minute (women / men, 6 + 6 practice people's ordinary speech): at every short voiceless sound and every moment it does not decide. A line without any breaks, into which 113 / 116 a minute were cut on purpose, still counts as 0. So "held" says nothing there. The limit stays, since no rule is changed after the practice run; the note and the sentence give the plain figures of both pages beside it (the table "ordinary speech, a minute" has them with their difference). In the practice run with 24 + 24 people the new page broke off 43.8 / 46.4 times a minute and the live one 26.8 / 25.8: more by 17.0 (12.3 to 22.0) and 20.6 (13.1 to 28.2). The same is to be expected of the closed people.
- **2026-12-26, the same commit: the run sheet** says what to do when the PC crashes while the archive is packed, and names `README.md` and `CLAUDE.md` among the texts to change after the score.
- None of this moves a number: no rule, limit, set, seed, network or measuring program was changed, only the wording of `words.md`.
- **2026-12-26, before anything closed was opened: the page changed once, `src/dsp/pitch-worker.js` (commit e07568a2), and the practice run was done again on 8a7993be.** From a microphone at 16 kHz the pitch network had heard the sound after the hum filter, at every other rate before it; now it is before it at every rate. This cannot move a number here: the sets are stored at 16 kHz, but `replay.mjs` gives both versions 48 kHz, where the two workers post the same (24,240 of 24,240 posts on 8 readers). A looser limit for the resonance marker, tried on the same day ([resonance-rough-2026-12-26.md](resonance-rough-2026-12-26.md)), is not in the page, so the row has no new state and no program of the check was changed.
  What moved (women / men; before -> now): pitch, new page 83.30 / 85.31 -> 83.15 / 85.32, live page 64.17 / 61.21 -> 64.08 / 61.35; the marker's error, new page 5.46 / 5.42 -> 5.53 / 5.31, live page 9.06 / 9.88 -> 9.28 / 9.79; nobody speaks 13.47 and 19.69, the same. `dry.json` has the new figures. Outcomes of the practice form: both "partly passed", every planted answer seen.
  **Why the live page moved too, whose code is the same: the made sounds are not the same twice.** Making two sets again with the same command gave `clean` bit for bit, but `live` (voices made brighter and darker, then a condition) with differences 1 to 28 dB under the sound, over it in simulated creak. Replaying the same sound again gives the same page bit for bit (6 recordings, both versions). So "seed for every draw" (section 2) does not hold for that set: a second making moves the main figures by .1 to .2, far less than the intervals. Not repaired, the cause was not looked for; the closed sets are made once and both versions hear the same files.
- **2026-12-26, before anything closed was opened: the resonance row has a new state, and `page.mjs` and `score.py` know it** (page: commit ced4c63f; programs: 629d2284). Where the reading at full strength has no value, the row now shows a looser one (limit 12 % instead of 5, slower averages, after a second), pale and with "rough" beside it ([resonance-rough-2026-12-26.md](resonance-rough-2026-12-26.md)). Everything at full strength is as it was, bit for bit. What this does to the check:
  - **A rough value counts as shown, with its real error**, as every dimmed marker of the live page does. So the main score of section 4 and "the marker stands at any strength" (section 5) can move, in either direction: a hidden moment costs the last value's error and at least 5 %, a rough one what it is off by.
  - **"At full strength" keeps its meaning:** section 5 still asks for at least half of the time in everyday sound at full strength, and rough values do not count there. The share of a change that is shown, its speed and the spread are of all shown values, rough ones among them.
  - **New, and only reported:** how much of the time with voice the value is a rough one, how far off it is then and at full strength, and how often by more than 8 and 15 %, for all sound and for each group. One half sentence more in section 7 above ("and as a rough value in another x / y %").
  - No rule, limit, set, seed or network was changed. The limits of "the network alone" do not see the new state.
  - **The practice run was done again on c0ead9ae** (6 + 6 people); then the page before the rule (1c88c49e) was read from the very same replays, so the difference is the rule's alone. Women / men: the marker's error 5.52 / 5.41 before, 5.24 / 5.02 now, live page 9.54 / 9.74; a value stands in everyday sound 88 / 93 % of the time before, 91 / 94 now, in light voices 83 / 81 before, 90 / 90 now; at full strength 88 / 93 % of everyday sound, before and now. The value is a rough one in 8.5 / 7.1 % of the time with voice, most often through simulated bad microphones (26.2 / 22.6 %), and is off by 6.1 / 5.4 % then (4.6 / 4.4 % at full strength), by more than 8 % in 15.1 / 10.9 % and by more than 15 % in 3.2 / 2.3 % of that time. Pitch and "nobody speaks" are the same. The outcomes too: both "partly passed", the same 2 and 9 limits missed; every planted answer seen. One word again and again, the case the rule was made for, is not among these sounds.
    Against the run before it (8a7993be), with sounds made anew: pitch, new page 83.15 / 85.32 -> 83.21 / 85.39, live page 64.08 / 61.35 -> 64.10 / 61.41; the marker's error, new page 5.53 / 5.31 -> 5.24 / 5.02, live page 9.28 / 9.79 -> 9.54 / 9.74 (its code is the same: the sounds are not, see above); nobody speaks 13.47 and 19.69, the same. `dry.json` has the new figures.
- **2026-12-26, before anything closed was opened: what the page says of a rough value, and the sentence of section 7.** After the scoring of the rule ([resonance-rough-2-2026-12-26.md](resonance-rough-2-2026-12-26.md)) and a fresh look at the page, a rough value is only called "rough reading": no direction from the start, no place for a screen reader, no start is set beside it, and the streak behind a marker at full strength leaves it out. No value, state or strength is changed by that, and `page.mjs` reads nothing else. The sentence on resonance now also says how far off the rough values are (the figure was in the table already) and that one word said again and again, the voice in which they are least reliable, was not part of the check; `score.py` writes both. No rule, limit, set, seed or network was changed. `dry.json` holds no sentences and stays as it is.
- **2026-12-26, AFTER the closed sets were opened, before any page had heard them and before any score: `make.py` stopped at EARS ("no recording found") and was repaired.** It looked for the closed people in the folders in which the open ones lie; the closed ones lie as their download left them. The step `look` had not seen this, because it only asked whether the folder exists. Repaired: where the recordings and the list of people are looked for, and `look` now asks for a recording. The people are the group that the plan names, all those who confirmed an earlier resonance network, and only they; another closed group beside it, kept for the own-voice rule, stays closed. **They are 24 women and 16 men, not 20 + 20 as section 2 says**: its numbers were written without a look at the list. No rule, limit, seed, network or page was changed. It cannot move a number of the other sets: those made before the stop (the 48 voices as recorded, changed, light and creaking; real creak; read sentences; doubled vowels; healthy speakers) are left as they are, and EARS is reported only.
