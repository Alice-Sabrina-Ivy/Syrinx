# A second look at the octave of the finished line (2026-12-23)

Before it: the wait ([pitch-net-wait-2026-12-23.md](pitch-net-wait-2026-12-23.md)) and the mend ([pitch-net-mend-2026-12-23.md](pitch-net-mend-2026-12-23.md)); neither went into the page.

**The question.** The line's tip stays as it is. Can every short piece be judged once more .3 s after it has ended, with what came before and after it, so that false drops to half go **and** false leaps to twice go, both ways, without a truly slow voice standing at twice more often than now?

**This was a look on practice sound only.** It had a stop condition set before it began: go on to a plan only if the second look is clearly better than the mend's setting A on both sides, meaning more false drops gone, and true slow voice no more often at twice than the raw line. **The condition was not met, so there is no plan (no amendment 16), and no frozen cell, bench or closed set was run.** Values are women; men. "Raw" is candidate 5's line; "steps" and "half" are shares of raw's octave steps and time at half in doubled voice, lower is better.

## Result: nothing is taken

| practice cells, three places | steps | half | slow voice at twice, points more than raw: webcam / room / clean |
|---|---|---|---|
| mend A | .759 | .977 | +.19; +.44 / +.08; +.26 / +.05; +.12 |
| rules with constants set by hand, 645 read: the one that raises slow voice least among the 138 with fewer steps and less half than A | .758 | .973 | +.25; +.22 / +.09; +.08 / .00; .00 |
| - the one with the fewest steps among those that raise slow voice by .05 at most | .813 | .988 | +.05; -.01 / +.02; -.13 / -.03; -.13 (spoils a doubled cell by 6.2 points) |
| two trained sums, a ceiling and **not a candidate** (below) | .613 | .976 | -.02; -.25 / +.003; -.36 / -.03; -.20 |

- **No hand-set rule passes: 0 of 645 keep slow voice at or under raw everywhere.** Help and harm move together: whatever takes away as many steps as A still lifts slow voice, whatever spares slow voice takes away fewer steps than A.
- 14 of the 645 are at least as good as A in steps, half and every slow group at once. The gentlest is A with a small guard from the partials: steps .757, half .977, slow voice +.16; +.35 / +.08; +.20 / +.01; .00, values of other voices made wrong, net, 1,294 against 1,349. That is a slightly milder A, still far over raw, and not what was asked.
- The rules saw more than the task's idea asked for. The network's scores alone did not tell the pieces apart well enough, so four levels of the partials were added, measured from the same sound: the first partial against the second and the odd against the even ones, for the line's pitch as the slow rate and for the octave below it. They do add something: over clean low pieces the area under the curve goes from .884 to .949, through a webcam from .842 to .887.

## Why the trained version is not a candidate

Midway the weighing was done by two sums of 60 small decision trees, trained on the practice cells. That was a mistake, found before anything was scored on the frozen cells:

- The practice cells come from the maker of the tests, and its second pulses take their strength, place and length from the laryngograph statistics of the Saarbruecken voice database. That database is kept for evaluation; nothing of it has been trained on in this study, and the tables were kept out of the training sound on purpose.
- The frozen cells come from the same maker, so a pass there would partly have shown that the sums know the maker.
- This stage was not meant to train anything.

The table is thrown out. What it did on practice cells, with readers left out in turn, stays as a **ceiling**: even with 22 pieces of evidence and training on the very kind of sound it is judged on, 0 of 384 of its settings met the condition strictly (the closest, in the table, misses by .003 points for women in a room), and that one lowers right pieces of doubled voice (one cell .92 points worse) and changes ordinary speech up to .70 times a minute, against .5 allowed for the mend. Among the settings that do more than A and keep both of those inside the limits, slow voice rises by .11 points at least.

## What any rule could reach

The truth chooses the octave of every piece, and only between the network's own line and its own second choice an octave away. Practice cells of the mend's look, on which A stands at .692 / .965:

| pieces it may change | steps | half |
|---|---|---|
| all | .07 | .03 |
| up to .95 s | .17 | .67 |
| up to .5 s | .25 | .76 |
| up to .95 s, beside a leap of an octave in unbroken voice | .22 | .86 |
| any length, second choice within 4 nats | .09 | .16 |
| any length, second choice within 2 nats | .20 | .49 |

- **Steps could go, time at half mostly could not.** Even a perfect judge that changes nothing older than about a second leaves two thirds of the time at half. The reason is length: 52; 59 % of the values at half lie in pieces longer than .95 s through a webcam, 51; 59 % in a room, 76; 77 % in clean sound (n 57,810; 36,175, 65,805; 44,921, 159,296; 98,015).
- The network does hold the right octave as its second choice, and close: 35-63 % of the values at half have it within 2 nats, 72-97 % within 4. So the evidence is there and is weighed too weakly; that is something to learn, not to repair afterwards.

## What the network would have to learn

Candidate 5's training sound, counted from the labels of every eighth shard (163 hours of clips):

| part | clips | hours of voice: single / doubled / slow | clips with doubled and slow voice | changes between the two |
|---|---|---|---|---|
| the final network's own | 25,600 | 19.8 / 5.2 / 2.8 | 9,584 | 13,760 |
| round 1 | 12,800 | 4.7 / 5.8 / 6.2 | 2,176 | 3,416 |
| held | 10,240 | 10.3 / 4.9 / 4.8 | **0** | **0** |
| leaps | 3,840 | 5.0 / 1.3 / 1.3 | **0** | **0** |
| wide | 7,680 | 1.8 / 3.6 / 4.9 | 1,968 | 3,128 |
| turns | 3,264 | .4 / 1.1 / 3.0 | 1,632 | 8,207 |
| triple | 2,240 | 0 / 3.1 / 0 | 0 | 0 |
| no voice | 7,680 | 0 | 0 | 0 |

Doubled voice is not rare (25 hours against 23 of slow and 42 of single voice). Two things are:

1. **Long held voice that goes from doubled to slow and back.** The held notes are doubled or slow from end to end (median stretch 1.35 s) and never change; where the two do change, in running speech, a stretch lasts .12-.15 s (median). Yet more than half of the time at half is in long pieces.
2. **Weak odd partials heard through a low cut.** A webcam or a desk takes away the first partial of a low voice, and that is the clearest mark of a slow one. Six of the ten worst pictures fit this: a true low piece lifted, its margin about 0 and its first partial 15-20 dB down, in webcam or room sound.

**Proposal for one more training round, for a decision, nothing of it is run:**

- A new family, held and running, from the training readers and with `even.py`'s own ranges, never the tables of the tests: one voice that goes doubled, slow, doubled, with stretches of .1 to 4 s spread evenly over that range, every clip as twins that differ only in the second pulse. As many clips as `held` (10,240), in place of part of the final network's own share, not of the clips without voice.
- Those clips always in a place with a low cut of 80-250 Hz, so the network must read the odd partials 3, 5 and 7 and cannot lean on the first.
- A **late answer** besides the live one: the same network read again .3 s later, trained to name the octave of the sound .3 s back. It is what the second look tried to do from outside, and the ceiling above says the evidence for it is there. The line's tip would not change. It costs a further output and its share of CPU in the page, both unmeasured.
- Judged by the limits of amendments 9 to 15, with "slow voice at twice must not rise in any place, women or men" added. Expected at best: fewer steps and fewer long pieces at half; not a cure.

## What was looked at

- Practice cells only: 4,360 streams of 40 LibriSpeech readers, each clean, through a made webcam and in a made room, and 520 new streams (184 minutes) from the same readers with yodels, sung notes and octaves, short slow bursts, cracks, and their own speech. The rules' constants were chosen on the cells they are judged on, so all numbers here are too kind.
- 20 pictures of the trained version, 10 random and 10 of the worst. Random: false drops in doubled voice lifted to join their neighbours, a slow piece rightly lowered, cracks that joined smoothly; twice a short last piece of ordinary voice after a pause lowered, which looks wrong. Worst: four times a right doubled piece lowered because the line around it lay falsely at half, six times a true low piece lifted beside a line that was falsely high.
- A module with tests existed and gave the same corrections as the look's program on 120 streams, at about 1.5 ms per second of voice. It was built for the trained table and went with it; nothing of it is in the repository.

## Not checked

- Frozen cells, bench, real recordings with a laryngograph: not run, so "mended against made wrong" in natural voice is not known for any of this.
- Whether a rule of another form than the 645 would pass; the ceiling makes it unlikely, it does not rule it out.
- The training proposal: nothing of it has been tried.
