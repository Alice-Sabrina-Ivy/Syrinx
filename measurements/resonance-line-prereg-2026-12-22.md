# Plan: the learned resonance network as the page's one resonance line (2026-12-22)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

Written and committed before any candidate below was scored. The reading itself (two speeds, stated error, when a value is shown) comes from the study with the weights and is not touched here. This plan is about what the page adds:
which sound enters, when a value is old, and the words. The network used is N3, a **stand-in**: the final weights have the same form. So every number chosen here is chosen again by the same commands when they come (`scripts/resonance-line/README.md`).

**Material:** development streams only. `scripts/voice-rules/sets.py`: 80 readers (`reading`, 50 s; `quiet`: the same 10, 14 and 18 dB softer), 40 people in four voices (`styles`), real and simulated creak (`creak`), one person changing voice (`same`), two people in turn (`two`),
three teachers (`teacher`), 40 people whispering (`whisper`), free talk (`talk`), with the posts of the pitch network and the voice detector. The study bench's `steady`: 80 readers, 90 s unchanged, and 48 s with an exact change of +/-6 or +/-12 % at 24 s. Closed sets stay closed.
Women and men are always apart and a limit holds for each. "%" = 100 ln of the formant position; one step from the typical man to the typical woman is 18.0 % for these weights (14.6 % for the shipped line).

**As of now** = the reading is shown by the study's rule, a moment counted within the last 0.65 s (the page's `QUIET_AFTER_MS`), and rule A does not call it old. Everything else is dim or absent.

## A. A value that has become old

If the user speaks more softly than the gate lets in (12 dB under their own recent voice), or another voice is heard, nothing enters, and the last value would stand as if it were of now.

**Rule:** count the time in which a voice is heard (voice detector's probability at or over its threshold, without its hangover, or a pitch on the line) and no moment counts, since the last moment that did. From **X** s on the value is old. **Candidates:** X = 0.5, 1, 1.5, 2, 3, or no rule.
**Limit:** in an unchanged voice of their own (`reading`, `styles`, `creak`, each) at most 1 % of the time as of now is lost. **Choice:** no rule, if without one the value stands as of now for at most 1 s (median) after the voice became 14 or 18 dB softer; else the smallest X inside the limit.
**Reported:** how long the value stands after such a change, with and without.

## B. Broken samples

A sample is limited to full scale, and one that is no number becomes 0, before anything else sees it. Full scale and not more: the network was trained and judged on 16-bit sound, which cannot hold more. No candidates. **Limit:** after one sample or 100 in a row of NaN, infinity, 30 or a
million times full scale the reading is within 1 % of the undisturbed run after at most 1 s (12 readers, three places each). If it fails: the level channel's peak is set back after such a sample, scored the same way.

## C. Whisper

A whisper is a voice to the voice detector, but it has no resonance reading (on the bench it was shown 98 % of the time). The pitch network finds no pitch in it, and does in creak.

**Rule:** a moment counts only if the pitch line had a pitch within the last **W** s. Only while the pitch network draws the line: the earlier detector misses creak. **Candidates:** W = 0.25, 0.5, 1, 2, or no rule.
**Limits:** (1) `whisper`: as of now at most 10 % of the time in which a voice is heard; (2) `reading`, `styles`, `creak` (real and simulated apart): at most 2 % of the information that entered is lost, and at most 1 point of the time as of now; (3) `steady`: the mean error in the 20 s after an exact
change grows by at most 0.05 %. **Choice:** the largest W inside all limits; none, then no rule.

## D. Held notes

The row says "needs running speech" on a held vowel (the shipped worker's verdict), because a vowel says which vowel it is. The study found the same weakness in the network. The rule is kept as it is, with the same verdict; the share of running speech and of creak it dims is reported. No candidates.

## E. "Brighter / darker than your start"

Today: 0.3 steps of the scale (4.4 %) from the value at the press, said at once. The network's reading is quicker and has another wobble, so it is chosen again.

**Rule:** the words appear when the reading is **D** or more from the start, and change only after the new ones have been true for **T** s. The start is the value at the press, or the mean of the values as of now of the last 5 s (**M**). **Candidates:** D = 3, 3.5, 4, 4.5, 5, 5.5, 6, 7 %; T = 0, 1, 2 s; M = value, mean.
**Scoring** (`steady`): the button is pressed at 8, 16, 24, 32 and 40 s of the unchanged 90 s, the words are read over the next 40 s; in the changed ones it is pressed at 20 s and the words are read from 3 s after the change to the end.
**Limits:** on an unchanged voice (1) wrong words ("brighter" or "darker") at most 10 % of the time as of now, (2) at most 3 changes of the words a minute; (3) after +/-12 % the right words at least 90 % of the time.
**Choice:** inside the limits the most time with the right words after +/-6 % (the lower of women and men); within 2 points of the best the larger D, then the shorter T, then the plain value. If nothing keeps all limits: the one that keeps (1) and (2) with the best (3), and it is said so.
**Reported:** the shipped line with today's rule on the same streams; how long until the right words come.

## F. "Catching up with your voice"

The row says so while more than half of what its reading is made from is a voice 7 semitones or more away (`catchingUp.js`), with the shipped reading's window (5 s of voice, half-life 2.5 s). This reading gives way to its quick average within a second.

**Rule:** none, if after a change of voice whose readings end 0.6 steps or more apart it has gone half of the way within 1.0 s (median) and 2.0 s (upper quartile), women and men apart (`same`; as `scripts/voice-rules/settle.mjs`). Else a window of its own with half-life 1.5, 1 or 0.6 s, the rule of today
(7 semitones, half), and the limits and the choice of `last-fixes-prereg-2026-12-22.md`, section 2. The shipped reading and "Likely heard as" keep theirs.

## G. States that follow, without a number of their own

No "settling": the network states its own error, and the study's rule shows the first value only when it is small. No value yet: "keep talking…". A voice is heard but the value is not as of now: dim, "too quiet or unclear to read". Phone-quality audio (the shipped worker's detector): paused, as
today. While the network loads, pauses or fails the shipped line is drawn, with its own scale, bands, words and start; the line breaks at the change and nothing of one is drawn on the scale of the other.

## Creak: does the line do what this branch is for?

Simulated creak was made from recordings that are there in the ordinary voice too, moment for moment: the truth is the ordinary voice's own reading at the same place. Real creak is compared with the same person's ordinary sentences (other words, so it is a looser check). Bars, set now:
in simulated creak the line is as of now at least 90 % as often as in the ordinary voice, and the median person's difference is at most 3 %, no person's more than 8 %; in real creak as of now at least 90 % as often, the median person's difference at most 4 %.
The shipped line is scored beside it (its own scale: in steps and in %).

## Calm

The wobble as drawn, on an unchanged voice (`reading`, `styles` "usual", `creak`): SD of the value within a person in % and in steps of the scale, how far the line travels a minute, turns of 0.1 steps or more a minute, beside the shipped line. Nothing is chosen from it: if the line is less calm than today's, that is said.

## Results of the first round, and an amendment to B (same day, committed before the two forms below were scored)

- **A:** without a rule the value stands for 1.15 / 1.03 s (women / men, median) at -14 dB, just over the limit, so X = 0.5 s is chosen as planned (time lost: `creak` 0.03 / 0.15 %, elsewhere 0). By the study's rule alone, without the 0.65 s, it would stand for 5 to 22 s: the evidence of a long voice fades slowly.
- **B failed** in its first form: one sample 2 of 36 places over 1 s, 100 in a row 29 of 36 (median 4.4 s): a burst at full scale lifts the peak of the level channel, which falls back only 1 neper a second. NaN, which becomes 0, is over 1 s in 1 of 36 (a gap of 2 ms, whose traces near the show / hide limits go both ways).
- **Amendment to B.** Two forms: (B1) the planned one: the level channel's peak is set back to what it was before a chunk with such a sample; (B2) a sample beyond twice full scale is no sound and becomes 0 like NaN; between full scale and twice that (a filter's overshoot) it is limited as before. Same limit, but on the
  reading's value alone (within 1 % where both show one), and 1 of 36 places may miss it; where one shows and the other does not is reported. **Choice:** B2 if it keeps the limit (nothing else has to know of it), else B1, else both.

## Results of the second round, and what is built (same day)

- **B:** B2 keeps the limit (0 of 36 places in all eight kinds) and is built. **D:** the verdict dims 0.0 % of `reading`, `styles` and creak: it stays. **F:** half of the way after 0.71 / 0.88 s (upper quartile 1.26 / 1.27 s, n 28 / 28): no rule for the network.
- **C fails its first limit for every W:** whisper is as of now 88 / 91 % of the time in which a voice is heard without a rule, 61 / 44 % at W = 0.25 s, 69 / 59 % at 2 s (19 women, 20 men; one woman's whisper is never heard by the detector). The pitch network finds a pitch in it: in more than a tenth of the chunks for 13 of
  19 women and 10 of 20 men (some do voice parts of it). The limits for speech and creak hold for W of 1 s and more (corrected the same day: at 0.5 s the acted styles lose 1.4 / 1.7 points of the time as of now, limit 1). As planned: **no rule**, whisper goes on being shown.
- **E:** D = 3.5 %, T = 2 s, M = the mean of the last 5 s: wrong words 9.1 / 8.5 % of the time on an unchanged voice, 1.4 / 1.4 changes a minute, the right words 77.1 / 74.6 % of the time after 6 % and 97.9 / 97.1 % after 12 % (first after 2.9 s). Today's rule with the shipped line on the same streams: 22.5 / 23.6 %,
  5.6 / 5.2 changes a minute, 69.0 / 66.3 % and 90.6 / 84.6 % (first after 3.6 s).
