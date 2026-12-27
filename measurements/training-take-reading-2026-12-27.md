# May the page say "the sound came along" after three tries? (2026-12-27)

**State: the plan. Nothing below has been scored; no sound of it has been made.** The result will be put above the plan; the plan stays as it was committed.

Training asks for the usual sentence, plays it one step further, and hears three tries of about 3.5 s. The page compares pitch. May it also compare the resonance (network P1, `src/resonance-net/`), and after how many usual sentences: one, two or three?

Women / men throughout, every limit for each of them. % = 100 ln of the formant position. "Known before" = trial figures from 24 people of the same archive with limits chosen on them: 95 of 100 pairs of unchanged sentences of about 4 s with other words lie within 8.4 / 5.9 %, three against three within 4.4 / 3.2; the same words said again, louder, 3.5 s: 3.9 / 5.9. A 10 % change made by computer in the very same recording reads +12.0 / +9.6 and -8.7 / -9.8. From these I expect: three tries against ONE usual sentence fail with other words for women; three against three may just hold.

## 1. The reading of a take

Every step (20 ms) of the network from the take's first voiced moment to .06 s after its last one: value x (with the weights' gain, inside their ranges), information w, lasting variance b, as `readout.js` has them. **Reading = sum(w x) / sum(w)**; stated error e = sqrt(c1 / K + c2 sum(w b) / K) with K = sum(w), the readout's own without the part for change. No fading, no own-voice rule: it is the user's turn, and its beginning and end are known. The network runs on through pauses as in the page. (`src/resonance-net/takeSums.js`; the scripts count the same in Python, and the two are compared.)

## 2. The rule's shape

D = (the tries together) - (the usual takes together). D at least **T** in the direction asked for: "came". Otherwise nothing is claimed: "I can't tell from this." D at least T the other way counts as "the other way", whatever the page does with it. T may depend on the number of usual takes (1, 2, 3), on nothing else: one T for everybody.

Candidates, all counted in one run on the choice people:
- together = **mean** of the readings; or all steps in **one sum**; or the **middle** try of three (usual: mean);
- nothing more, or **two of three**: at least two tries lie more than T / 2 to the same side by themselves;
- a take whose stated error is above **E** is "unread" and falls out, at least two tries and one usual take must be left; E = none, 8, 6 %;
- **breath guard** g: no statement when the tries' information per second is less than e^-g of the usual takes'; g = none, 1.0, 0.7.

T = the smallest of 4.0, 4.5 ... 10.0 % at which unchanged voices are called changed (either way) in at most **4 %**, women and men, in every unchanged set of the choice half (one point kept in reserve). Of the candidates that have such a T, the one that finds most of the 10 % changes (the worst of women / men, brighter / darker) wins; within 1 point the simpler one (the order above, "none" first).

Before D is looked at: tries **6 dB or more** louder than the usual takes: "louder", no statement (the lead's rule, not chosen here). A take with much creak is "unread" by the pitch side's own share of holes; that belongs to `judge.js` and is not part of this; here creak is only counted.

## 3. People: open, all used before

No closed set is opened. Halves by lot (crc32 of the id), before scoring.

| world | who | takes | choice / check |
|---|---|---|---|
| **home** | own microphones, Common Voice: the 88 readers whom the plans for rough values used | 10 to 12 clips each, cut to 3.0-3.6 s, all with **other words**, often of other days | the 40 of its choice / the 48 of its scoring |
| **sitting** | the 77 Norwegian readers (NST, close microphone) who confirmed an earlier network | 8 to 12 sentences of one sitting, 2.4-3.6 s, other words | half / half |
| **same words** | the 40 open people of EARS, eight passages in the usual voice, and the same passages again loud, high and low | cut at the same words into pieces of 3 to 4 s (dynamic time warping between the styles) | half / half, women and men each |

With other words the difference between the sentences comes on top; the page asks for the same sentence each time. So *home* and *sitting* are the hard case and *same words* is the page's own, but nobody on disk said one sentence more than twice in the same way. In *same words* the second saying is the loud one, brought to the same level. Three tries against three usual takes = three pairs of the same words. Three against one or two cannot be seen directly there; it is counted in two ways, both named wherever used: **(a)** other pieces of the usual reading, each less what that piece reads on average in the other people of the same sex (the words' own part gone, what they do in this one voice still in it); **(b)** the three-against-three differences around their mean, made wider by the square root of (1/3 + 1/k) / (2/3).

The other 40 people of the home archive are not touched. Seen while planning, from lists of names only: **10 of these 40 were heard by the trial named under "known before"**, and all 40 gave the network its error constants. They are not unheard any more in the strict sense; section 8.

## 4. Conditions

One stream a condition: a usual take, then the tries with 1.2 s of still room between (in the page there is more), voice at -30 dBFS, room at -60. Usual takes and tries are never the same clip.

- **unchanged**;
- all formants moved by Praat **5, 10, 15 %** up and down;
- **10 %** up and down by another maker (WORLD, as Voice Shaper), because the network learned from changes made like Praat's;
- the page's own steps with pitch in them: +2 semitones / +8 %, -2 / -8;
- **pitch alone** +4, -4 semitones;
- **louder** by +10 dB; **breathy**, two makers; **creaky** (simulated);
- **nearer**: usual takes in a small room at arm's length, tries at half that distance: 6 dB more voice over the same room, a directional microphone's extra bass;
- **webcam**: usual takes and tries both through a made webcam: unchanged, +10, -10.

*sitting*: unchanged, +10, -10, +4 semitones. *same words*: the four real styles; usual and loud +10 and -10 %.

**The page's example before each try** (12 + 12 people of the home choice half): the changed usual sentence through a small loudspeaker and a real room response, .5 s, then the try. As loud at the microphone as the user, +10, +20 dB; flag "the page is speaking" on (silence for the network, chunk by chunk, until .5 s after) and off; tries unchanged, +10, -10 %.

**Real mouths, reported, no limit** (nobody knows the truth there): EARS high, low and loud against usual, same words; three teachers of feminine voices who set resonance low / middle / high with pitch and weight kept (both sentences of a setting together, about 3.5 s); real creak against the same person's ordinary sentences (20 development people of AVID). Beside the network a **second ruler**: how far the smooth spectrum of the same words has to be stretched to lie over the other saying's, no network in it. It is first tried on the computer's changes; it counts only if it reads +-10 % within 3 % (middle) on the right side in 90 %.

**Free talk** (5 + 5 Icelanders in web conversations): unchanged and +-10 %, cut like the rest. **Reading against free talk of the same person: no such recordings are on this disk. It cannot be measured here.**

**Shorter takes**, from the same answers: only the first 1.5, 2.0, 2.5, 3.0 s of every take.

## 5. Counting

For a person and a condition every cell (1 or 3 tries; 1, 2 or 3 usual takes) is drawn 60 times without repeating a take inside a draw; the person's share is one number; the figure is the mean over people. Intervals: 90 %, people drawn again 2000 times.

## 6. Limits, on the check half, for three tries

| | limit, women and men each |
|---|---|
| L1 unchanged called changed, either way | at most 5 % |
| L2 a true 10 % change found, up and down each | at least 90 % |
| L3 a true change (5, 10, 15 %) called the other way | at most 1 % |
| L4 pitch alone called changed, either way | at most 5 % |
| L5 louder, nearer (with the rule for loudness, and without) called changed | at most 5 % with it |

Counted for one, two and three usual takes apart. Verdict for each number:
- **holds**: all limits in *home*, *sitting* and *same words*;
- **holds for the same words only**: all limits in *same words* (three against three as it is; one and two by (a) AND (b)), and L3 to L5 in *home*, but L1 or L2 missed with other words;
- **fails** otherwise.

The page may say the sentence only for a number of usual takes that holds, and after the confirming run. Breathy and creaky voices are counted against the same 5 % and named: if they miss it, the sentence needs a condition or a warning, and the note says which.

**With the example playing**: with the flag on, L1 and L2 as without a playback, and the middle shift at most 1 %. Without the flag: reported.

## 7. Is the scorer right?

Before the check half is scored, on the choice half: labels +10 and -10 exchanged must miss L3; tries of another person of the other sex must miss L1; 5 % of random error added to each reading must miss L2; a perfect reader (no scatter at all, the true change) must pass everything. A second count of the main cells by code that shares nothing with the first but the network's answers.

## 8. The confirming run

It is **not** part of this. If something holds, the note names the people who could be taken; the lead decides. The rule, T and this section's limits would be frozen before.

## 9. What was on the table when this was written

The figures named under "known before", two calculations for three against one, 95 of 100 (with the same words about 3.2 / 4.8 %, with other words about 6.9 / 4.8), the live reading's closed check, and what loud, high and low voices of 24 EARS people read as whole passages. No reading of a 3 to 4 s take in three-against-one form has been looked at by me.

## 10. The rule, chosen on the choice half (committed before the check half was scored)

The smallest T with at most 4 % false changes in every set, and what it finds of 10 % changes in the worst cell:

| usual sentence said | every set, other words too | the same words only |
|---|---|---|
| once | mean, takes over 6 % stated error fall out, breath guard 0.7: **T 7.0**, finds 56 % (the plain mean: T 10.0, 1 %) | plain mean: **T 4.5**, finds 97 % |
| twice | plain mean: **T 6.0**, finds 80 % | plain mean: **T 4.0**, finds 99.5 % |
| three times | plain mean: **T 5.0**, finds 91 % | plain mean: **T 4.0**, finds 99.7 % |

"Two of three", the middle try, one common sum and the guards add nothing to the plain mean from two usual sentences on. 4.0 is the lowest T that was allowed.

Planted faults (once / twice / three times, other words too): +10 and -10 exchanged: the other way in 63 / 95 / 97 % (limit 1: seen). Another person's tries: changed in 71 / 92 / 96 % (limit 5: seen). 5 % of random error on every reading: finds 57 / 82 / 89 % (limit 90: seen, the last one only just). A perfect reader passes everything.

Changes to the scripts after the plan and before any scoring: the second ruler's pitch comes from a faster method (dio and stonemask); every take carries its level, for L5; what the words do in others is taken from the same half only.
