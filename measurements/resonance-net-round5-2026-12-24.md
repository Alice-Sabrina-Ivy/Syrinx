# Resonance network, round 5: pairs of equal size fail, P1 stays (2026-12-24)

Plan: [resonance-net-prereg-2026-12-21.md](resonance-net-prereg-2026-12-21.md), section 22 (amendment 9) and section 23 (amendment 10, written before the training). Earlier rounds: [round 4](resonance-net-round4-2026-12-22.md). Numbers are women / men, "%" beside a size = 100 ln of the formant position, intervals are 90 % over people.
P1 = the network in the page of the test branch. **The page** = its rules at commit 33c7a84, replayed.

## Result

**Nothing is chosen. P1 stays in the page.** One candidate, V1, was trained as planned. On practice people it missed all three help lines and broke four harm lines of the page. The plan says: neither help nor harm kept, so no V2, and the round ends.

**No candidate was read on a frozen set.** Closed sets were not opened. So this round says nothing new about P1 either; its four faults stand as they were.

## V1

P1's recipe from P1's averaged weights, 8,000 steps, first rate 5e-4, a quarter of the drawn pairs with equal size, 12 of them per step (two different passages of one reader) with weight 2, one place per reader. One seed, 45 minutes, no interruption, no early end: the leak stayed low (CHIMERA at most +1.6 / +1.8 %, readers +.1 / +.9 %, in the network's own unit; after its gain +2.1 / +2.2 and +.2 / +1.0, under the plan's 2.5 and 1.5 for practice people).

Through the page's rules on 24 + 24 practice readers. No half-life met the plan's rule for the delay (2, 2.5 and 3 s are all too late somewhere), so the rule's last resort, 2 s, counts:

| | needed | P1 | V1, 2 s | difference |
|---|---|---|---|---|
| H1 wrong words, unchanged voice, % of the time | women 15 % fewer, sure; men not over +1 | 9.8 / 5.7 | 9.2 / 4.5 | -.6 [-2.8 +1.4] / -1.2 [-3.2 +.7] **missed** |
| H2 time with a value, high voices, % | women +4, sure; men not under -2 | 72 / 84 | 68 / 75 | -4.6 [-10.1 +.5] / -8.1 [-12.2 -4.4] **missed** |
| H3 the same, room, webcam, dull | women +3, sure; men not under -2 | 60 / 80 | 55 / 70 | -5.2 [-7.2 -3.0] / -9.6 [-12.0 -7.5] **missed** |
| W1 half of a change, s | +.10 | 2.05 / 1.30 | 2.17 / 1.79 | +.12 / +.49 **broken** |
| W3 error in the first 3 s after a change, % | +.3 | 7.6 / 6.4 | 8.3 / 7.2 | +.7 / +.8 **broken** |
| W4 time with a value, usual voice, % | -1 | 92 / 96 | 87 / 93 | -4.6 / -2.9 **broken** |
| W6 spread of an unchanged voice, % | +.05 | 2.08 / 1.73 | 2.43 / 1.81 | +.35 / +.09 **broken** |
| W2 share of a change that is shown | -.03 | .79 / .88 | .91 / .92 | +.11 / +.04 kept |
| W9 creep over a minute, % | .5 | 0 / +.2 | +.1 / +.2 | kept |

**The half-life is not to blame.** At P1's 2.5 s wrong words change by -.9 [-2.8 +.9] / -1.1 [-3.1 +.7] and the high voices still lose -2.9 / -7.1 points of time with a value; at 3 s men have surely fewer wrong words (-2.2 [-4.1 -.6]), women do not (-.4 [-2.4 +1.5]), and both still lose time with a value (-2.0 / -6.3 in high voices, -2.6 / -1.7 in the usual voice).

## Why it failed

**The network learned to say less, not to wander less.** Two versions of one reader with equal size differ by only 3.5 % (SD) in their right values; in trial K's pairs it was 16 %. The easiest way to make two passages of a reader read alike is then to make every difference small.

| practice readers, clean | P1 | K (trial) | V1 |
|---|---|---|---|
| share of a size step the network reads by itself | 1.07 / 1.05 | .92 / .93 | **.68 / .64** |
| gain that repairs it | .94 | 1.08 | **1.51** |
| wander of an unchanged voice before the gain, against P1's | 1 / 1 | .97 / .99 | .78 / .72 |
| wander as shown (study's readout, 2.5 s), % | 1.70 / 1.40 | 1.88 / 1.59 | **2.13 / 1.61** |
| wander with an exactly constant tract, CHIMERA, % | 1.88 / .78 | 2.18 / .91 | 2.68 / .87 |

The size of a change shrank to .62 of P1's, the wander only to .78 / .72. After the gain the wander is larger than before. The stated error grows with it, and so more moments go without a value.

**Trial K looks weaker on a second look, too.** Its fewer wrong words, the reason for this round, came from a few readers. Through the page's rules the mean fell from 9.8 to 7.5 / 5.7 to 5.3 % of the time, but the middle reader's did not (2.7 -> 3.1 / .3 -> .7 %): 6 of 23 women gained over 5 points and 2 lost as much, 3 of 24 men gained and 1 lost.
Without the three largest gains the difference is -.7 / +.7 points, and the spread of the reading stayed (2.08 -> 2.00 / 1.73 -> 1.72 %). Wrong words are a matter of a few people with long excursions or an unlucky start, not of everybody.

**The leak was not cured by equal sizes either.** `pitchstep.py`'s test, where only the pitch a voice had BEFORE the pitch step differs (percent per 100 -> 230 Hz, 90 % intervals not computed):

| only the old pitch differs | P1 | K | V1 |
|---|---|---|---|
| CHIMERA | +.2 / +.5 | +1.8 / +1.2 | +1.7 / +1.3 |
| diffTLM | +.6 / -.2 | +.6 / -.1 | +1.4 / 0 |
| tube | +.3 / -.2 | +1.6 / +1.6 | +1.0 / +.6 |

V1's pairs cannot have taught the old pitch, because both versions of a pair have the same one. Part of V1's figures is the gain of 1.5, which enlarges every leftover (V1 before its gain: about +1.1 / +.9 and +.7 / +.4). So what is left of the old pitch in pairs cannot be the whole cause of K's leak, as section 22 supposed. The rest of the cause is not known.

## Looked at

30 pictures of natural voices through the page, V1 over P1 (15 drawn at random, 15 worst; practice readers, clean and in a room). The two lines make the same excursions at the same moments, V1's often larger. V1 has more and longer gaps, mostly in women whose recordings are hard anyway. V1 is clearly the better line for one man (r1428, wrong words 21 % of the time against 40) and somewhat better for one woman (r4620); it is the worse one for most of the women in the worst 15.

## What this does not show

- One seed. V1's losses are far outside chance; its small gain for men is not.
- V1's bench lines, attack and frozen page sets were not computed: the plan stops a candidate that fails on practice people.
- H1 rests on 23 women: one has hardly any value with either network. A mean over 23 people that hangs on 3 of them is a weak measure, for V1 as for K.
- The export was checked (int8 against 32 bit .014 % in the median, .28 % at worst where sure; 15 ms per second of sound in Node), so the failure is not one of packing.

## What to try next (a proposal, nothing of it is trained; it needs a plan of its own)

1. **Pairs with the same old pitch AND a real difference.** Equal size by the resampling step as in V1, and then all four formants of each version moved together by the filter (`exchange()`), +/-14 %. In 40,000 drawn pairs the right values then differ by 11 % (SD; V1 3.5, K 16), the old pitch is the same in both, and final pitch, tempo and tilt say nothing (r at most .01).
   That takes away the reward for shrinking. **Not yet safe to train on:** Praat's formants of 22 drawn pairs agree only loosely with the labels (r .39 for 9 women, .78 for 13 men; the difference inside a pair is off by -4.5 / -2.8 % in the median, the middle half by -11 to -3 / -16 to +7 %). That may be Praat on remade sound, but it has to be settled first on voices rebuilt from known formants (`check_moves.py`), with moves of all four formants at once.
2. **Watch the share of a size step in training.** V1's stood at .6 / .7 after 2,000 steps and never came back. An early end at under .8 would have saved half an hour of the card.
3. **Punish the wander against the response, not by itself**: divide the pair term by the network's own share of a size step, so that making everything small gains nothing.
4. The text explains part of the wander (.25 / .16, section 22) and real movements of the formants another part. The words "brighter" and "darker" may gain more from the page's rules than from a further training: in P1's own worst pictures a start taken in 5 untypical seconds makes the words wrong for the rest of the talk.
5. **Count people, not only the mean**: a plan for the next round should ask how many people have wrong words over 10 % of the time, women and men, and keep more practice readers (24 + 24 are few when 3 of them make the difference).
