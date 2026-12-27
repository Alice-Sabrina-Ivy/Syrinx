# A calmer pitch line: the result (2026-12-24)

**Nothing is switched on. The page draws its line as before.** None of the four settings of the rule keeps every limit of the plan ([calm-line-choice-prereg-2026-12-24.md](calm-line-choice-prereg-2026-12-24.md), commit 47690e14, written before any of them was drawn on these sounds). The gentlest one, D, misses two of them narrowly. Women and men are read apart.

*(2026-12-25: the code of the rule was not kept in the app, nor its tests and the script that tried it on practice sound. What is named here as `calmLine.js`, `CALM_LINE`, `waitedHops.js`, `calm-line-test.js`, `calm-line-page-test.js` and `heard` / `msg` in the hook was on the study's own branch; the rule itself is told in the plan, section 2. The meter and the limits are in [scripts/line-truth/](../scripts/line-truth/README.md).)*

The sounds: the 113 recordings of [scripts/line-truth/deciding-set.json](../scripts/line-truth/deciding-set.json), 145.9 min; 56 women with 32.4 min of voice whose pitch is known, 57 men with 31.2 min. The real worker and the real page code drew them, once for each setting; `scripts/line-truth/limits.mjs` scored them once. The page's own line is the same as in the first report on this set, 113 of 113 recordings.

## 1. What was missing

| | women | men |
|---|---|---|
| **D** | false jumps without the person who gives most of the difference: -29 % (133 -> 94, 88 allowed; -33 % asked) | line where nobody speaks: .1 s more in all (2.271 -> 2.280 s a minute; "not more" asked) |
| **C** | short pieces that the folds confirm: 53 of 65 still drawn, 82 % (90 % asked); creak inside words: 20 of 23, 87 % | line where nobody speaks: .01 s more in all |
| **B** | the same two (52 of 65, 20 of 23); short pieces that the voice did: 261 of 294, 89 % | short pieces that the folds confirm: 61 of 68, 89.7 % |
| **A** | the same three (51 of 65, 20 of 23, 252 of 294) | right pitch in song .53 points lower (.5 allowed); short pieces that the voice did 258 of 297, 87 %, that the folds confirm 59 of 68, 87 % |

Every other limit holds for all four: sudden drops, right pitch in all and in the other kinds of voice, speed after a change of register, the ordinary line, the number, its colour, steadiness and what a recording saves.

## 2. The whole curve

| women / men | page | D | C | B | A |
|---|---|---|---|---|---|
| false jumps a minute | 5.1 / 4.3 | 3.3 / 3.4 | 2.7 / 3.1 | 2.7 / 3.1 | 2.4 / 2.8 |
| ...change | | -35 / -21 % | -47 / -27 % | -48 / -30 % | -54 / -36 % |
| ...difference a minute, 90 % interval over people | | -2.9 to -.9 / -1.4 to -.5 | -3.8 to -1.2 / -1.7 to -.8 | -3.9 to -1.3 / -1.8 to -.8 | -4.3 to -1.5 / -2.3 to -1.0 |
| ...without the person who gives most | | -29 / -18 % | -40 / -26 % | -41 / -28 % | -48 / -32 % |
| sudden drops and back, in all | 45 / 22 | 25 / 18 | 18 / 15 | 18 / 14 | 16 / 12 |
| right pitch % | 95.89 / 95.49 | 95.84 / 95.41 | 95.80 / 95.41 | 95.79 / 95.36 | 95.71 / 95.27 |
| short pieces that the voice did, still drawn % (294 / 297) | | 95 / 94 | 90 / 94 | 89 / 91 | 86 / 87 |
| ...that the folds confirm % (65 / 68) | | 91 / 93 | 82 / 91 | 80 / 90 | 78 / 87 |
| real creak pieces still drawn (35 / 31) | | 35 / 31 | 32 / 31 | 32 / 31 | 32 / 31 |
| right moments in creak, % of the page's | | 99 / 99 | 94 / 99 | 93 / 99 | 93 / 99 |
| true jumps a minute | 10.3 / 10.8 | 9.3 / 9.5 | 8.6 / 9.3 | 8.3 / 9.1 | 8.0 / 8.5 |
| a true change is there after s, middle (60 / 54) | .08 / .08 | .10 / .09 | .10 / .09 | .10 / .09 | .10 / .09 |
| ...nine of ten (live version .28 / .42) | .11 / .11 | .14 / .13 | .14 / .13 | .14 / .13 | .15 / .15 |
| between a deep and a light voice, middle (32 / 21) | .08 / .08 | .10 / .08 | .10 / .08 | .10 / .08 | .11 / .08 |

With each setting one woman's change of register is no longer followed within 2 s (none on the page). The ordinary line is never late: 0 ms at the middle and at 99 of 100.

## 3. What the rule cuts away

Told, not judged; counted after the scoring. Pieces of the page's line that a setting leaves out, by what the folds or the truth say of them:

| pieces (seconds) | false | nobody can say | the voice did it |
|---|---|---|---|
| D, women | 53 (2.4) | 64 (3.0) | 60 (2.4) |
| D, men | 34 (1.7) | 71 (3.1) | 59 (2.6) |
| A, women | 70 (3.6) | 87 (4.7) | 123 (6.9) |
| A, men | 59 (3.1) | 129 (6.9) | 121 (7.1) |

**So the rule takes out about as many true pieces as false ones, and with men or a stronger setting more.** Half of them are 40 ms or shorter: single values at the edge of a word, or the first moments of a fall. This is the finding behind the narrow misses: on what the network says at the moment (its certainty, its idea of a voice), a true short piece and a false one look too much alike.

- **Where the gain sits.** With D 21 of 56 women and 17 of 57 men have fewer false jumps, one woman has one more, and 20 women and 21 men had none to begin with. False jumps a minute, page -> D: over a video (2.3 and 2.1 min) 25.6 -> 14.5 women, 16.2 -> 11.0 men; all else but the laryngograph recordings (24.8 and 23.0 min) 2.9 -> 2.0 and 3.7 -> 3.1. Two women's video recordings give 25 of the 58 jumps gained.
- **Why there is more line where nobody speaks.** Of the fourteen recordings that change there with any setting, thirteen have less or the same with D; one man's recording with a video has .7 s more. The rule stands in front of the voice switch ([src/audio/ownVoice.js](../src/audio/ownVoice.js)), which learns from the line how loud the user is. With fewer pieces it learnt something else, and .9 s that the page draws grey, as somebody else's, were drawn as the user's. No pitch is new there, only whose it is. A next attempt has to put the rule behind the voice switch, or leave its input as it is.

## 4. What this settles, and what it does not

- The stray pieces that are left on the page cannot be told from real ones well enough by waiting up to .2 s. Three looks agree: a rule on the finished line, dearer leaps in the decoder, and this one.
- **If the user would rather have fewer strays at a known price,** D is the point to offer: a third (women) and a fifth (men) fewer false jumps, half as many sudden drops for women, all real creak kept; the price is one in twenty of the true short pieces of 40 ms to .3 s (with the shorter ones it cuts more true pieces than false ones, and with a voice that changes quickly many more, section 6), a change of register .01 to .03 s later, and the side effect on the voice switch, to be repaired first (one word, section 6). It was one constant, but the rule is no longer in the code and would have to be written again from the plan. That would be the user's choice, not this plan's.
- The deciding set is spent for this question: it has now been seen with four settings. A new rule needs a new plan and other sounds.
- Not done, because nothing passed: the exam scenes, the smoke runs and processor time with the rule on.

## 5. Where things are

The meter, the limits and the deciding set: [scripts/line-truth/](../scripts/line-truth/README.md). The rule (four settings, off), its place in the hook and its tests were not kept (see the top). Whoever writes it again: its values come up to .2 s late. The graph places late values by itself; the number, steadiness and the recorded frames got them through `waitedHops.js`, which is out of the app too ([README.md](README.md)).

## 6. Checked again by somebody else (2026-12-25)

After the result, on scratch copies of the code; it chooses nothing.

- **The order of things was kept:** the plan was committed at 10:44:17 PM, the first line on the deciding set was drawn 18 s later; the limits and the rule are the same bytes in both commits. D drawn anew is the same in 113 of 113 recordings.
- **Another counter, written from the plan's words** (its own reading of the closures and of "false"): D takes away 32 % of the women's false jumps (28 % without the person who gives most) and 22 % of the men's (20 %); right pitch .06 / .08 points lower; 94 / 94 % of the true short pieces still drawn. The same picture.
- **The voice switch.** If it goes on hearing the line without the rule (`heard` instead of `msg` in the hook's call of `ownFeedRef`), no reading of the 113 recordings changes its owner, the men's line where nobody speaks goes from 2.27 to 2.22 s a minute, and D holds every limit for men. For women it still takes away 29 % instead of a third without the person who gives most. The answer stays NOTHING, by one limit.
- **A weaker setting is no better bargain.** One that asks about half of what D asks: false jumps -20 % (women) and -13 % (men), pieces cut 34 / 21 false, 41 / 42 nobody can say, 31 / 33 true. One that leaves every fall alone: -12 / -10 %, 16 / 16 false, 26 / 47 open, 36 / 42 true. The gain gets smaller, the share of true pieces in what is cut does not.
- **Voices that change quickly:** 12 other readers (6 women, 6 men), 82 min, their own voices made to go in and out of creak several times a sentence, to end in it, to say very short words, to laugh, to change between deep and light every .5 s or faster, to yodel, sing staccato, stop the breath in the throat, speak very softly, or like a child whose voice breaks. The pitch is known because it was set. D cuts 159 / 126 true pieces there and 18 / 19 false ones (false jumps 3.7 -> 2.7 and 4.6 -> 3.4 a minute). Of 4,030 / 3,595 words, notes and stretches beside a leap that the page shows, 1.7 / 1.8 % are gone, most of them .1 s or shorter; in yodels 7 / 5 %. No made creak is lost (187 / 131 pieces). The worst are whole words: a clean deep word of .15 s, 99 to 87 Hz, .16 s after a light one is not drawn at all. Of real laughter (2.9 min, 35 s drawn, no truth) it cuts .7 s.
- **By eye:** 60 places where D changes something, drawn at random (30 women, 30 men), both lines over the sound's spectrogram, unlabelled and in random order. The page's line looked nearer to the voice in 33 (15 women, 18 men), D's in 20 (11, 9), no difference in 7. Of 12 controls (a piece moved by 4-7 semitones or taken away) 11 were seen. Whoever knows that the rule only takes away can guess which is which, so it is half blind.
