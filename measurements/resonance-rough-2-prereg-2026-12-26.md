# Second plan: a rough resonance value is shown as a rough one (2026-12-26)

Written and committed before the sounds below were made and before anything of these people was scored. It replaces one condition of the [first plan](resonance-rough-prereg-2026-12-26.md) **after that condition had been missed**, so it is weaker evidence than a first plan that holds.

**What went before.** The first plan [built nothing](resonance-rough-2026-12-26.md): of its seven conditions number 6, "rough stretches shorter than 1 s at most 3 a minute of voice", was missed at every limit for women (3.06 to 3.14 with the plan's last remedy); all others held. Condition 6 was meant to forbid a flickering marker and does not measure that: a rough value beside a marker that is dimmed anyway changes nothing on the screen, yet it counts. That was seen only after the miss.

**Known when this was written:** every figure of the first note, all from the 40 people of the *choice*. There, voices and words together, the marker changed its strength 19.1 / 18.4 times a minute with the rule against 20.3 / 18.8 without, and was pale for under 1 s 6.6 / 6.9 times against 6.5 / 6.9; the middle of the readers' middle values in one word said again and again rose with the formants. So the new conditions would probably have held on those 40, and they prove nothing there. How they come out for voices and words apart, and reader by reader, was not looked at. The rule was also looked at on the private recording that the first plan names; it gives no figure here.

**The test** is the 48 people of the first plan's *scoring* (24 women, 24 men). The network has heard them once; no result of theirs was looked at, and sounds and answers were deleted. The 40 people kept back stay untouched.

Women / men throughout, words and sizes as in the first plan. Everything not named here stays as it says: the rule's shape, voices, true place, start, replay, proof.

## The rule

L = **.12** (hidden above it, shown again under .86 L), **slower** averages (both half-lives doubled), shortest stay **1 s**. If it misses a condition, .10, .08 and .07 in the same form are judged in this order on the same people, as the first plan says; if none holds all, nothing is built. Everything is computed in one run, *plain* averages beside it for the report only.

The marker of a rough value has the strength of a held one (`dotOpacity`: .5), as in commit 6b74acd2. Another strength on the page would need 6a and 6b counted again.

## Conditions, for women and for men

1, 2, 3, 4, 5 and 7: word for word those of the first plan.

6. Instead of the old one, on the same streams with and without the rule, in `voices` and in `meow` (one word, or two in turn, said again and again) each:
   - **6a.** the marker changes its strength at most as often a minute of voice as without the rule;
   - **6b.** it is pale (visible, not at full strength) for under 1 s at most **1.1** times as often as without the rule.
8. New: in `meow` a reader's middle value, full and rough values together, rises from 0 to +10 % in at least **8 of 10** readers, and from +10 to +20 % in at least 8 of 10; those who have both values count.

*Counting, fixed here:* the count is over the other voice (B) and the .5 s after it, 25 moments a second, by the state the row would have. In 8 a reader counts once with one word and once with two words in turn, as in condition 5 of the first scorer. One word alone is reported beside it, and if it misses 8 of 10 the note says so at its top.

**"Passed"** = the widest of the four limits that holds all of them, women and men.

## Reported, without a limit

- Everything that the first plan reports, for all limits, the 24 people of `live` also alone; the old condition 6 too.
- In every kind of voice and in one word said again and again: the error of the **live version's** marker (`origin/main`, cfbce00e, through `scripts/closed-check/replay.mjs` and `page.mjs`) on the same streams, beside full and rough of the new page. For this one table each version has its own place for a reader: the middle of what it showed of the whole recording as it is, after 8 s. Every marker the live version shows counts as a value, also a dimmed one. Its scale: `LIVE_UNIT` of `page.mjs`. All moments of B with a value, and those from 5 s after the change on, because the live reading averages over 5 s.
- One word said again and again: how much of the rough time is more than 15 % off.
- 90 % intervals over people (2000 draws) for the conditions.
- How often no start could be set for 10 s, because "Set start" stays with full strength.
- ESC-50 folds 1 to 4 without human sounds, one stream a category (without the verdict "needs running speech", so rather too many values); the 40 open people of EARS, 8 s of the usual voice and then the high one; 80 healthy speakers of the Saarbruecken database whom earlier steps have used, a sentence and nine held vowels.

**Before the scoring** the scorer is tried on a few people of the *choice* (used up already) with planted faults: a rough value that comes and goes every .3 s must miss 6a and 6b, and readers with +10 and +20 % exchanged must miss 8.
