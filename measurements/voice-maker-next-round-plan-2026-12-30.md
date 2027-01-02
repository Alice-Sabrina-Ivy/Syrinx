# The voice maker, next round: plan of four trials (2026-12-30)

**State: the plan, committed before any trial was started or scored.** Follows [voice-maker-moved-plan-2026-12-30.md](voice-maker-moved-plan-2026-12-30.md) (called "the moved plan" here) and its result; the winner there was **e1** (a judge with trained ears, counting 15). Result: `voice-maker-next-round-2026-12-30.md`, when it exists. No limit is moved after its score has been seen; what is added later stands in section 8 with its time.

## 0. Why not more of the same

- The long run with e1's recipe was level with e1 (8,000 steps) after 26,433 steps: at +6/+10 D .00 +- .02, U .00 +- .02. Only rebuilt and at +4/+7 it is .03 to .04 nearer in D.
- Three looks of this night say where the rest lies:
  - [where](voice-maker-where-2026-12-30.md): .25 of the .28 by which a rebuilt voice lies further away than its recording sit in the **phases**, under 3 kHz. The network is never told the recording's phases.
  - A look at ready networks (training people, no note yet): the trained ears hear moved voices badly (.64 right order, .5 = nothing). The ready judges of a vocoder that look at the folded wave hear them well (.92), still .89 when cut at 4 kHz, .57 without phases. So they too hear **phases** under 4 kHz.
  - [down](voice-maker-down-2026-12-30.md): -3/-16 is at the ceiling of its order in U; a voice beats too strongly where its pitch falls more than its formants.
- What nobody knows: whether an ear hears these phases. UTMOS hears no gap at all in a rebuilt voice. Section 4 takes care of that as far as numbers can.

## 1. What was checked again before this plan (made-up vowels and the recordings of one training batch; looking)

- **Own phase:** pulses with the smallest delay have nothing to do with the recording's phase (cosine -.05 to .00 from 0 to 5 kHz), pulses with the recording's own phase do (.66, .58, .50, .43 for 0-.5, .5-1.5, 1.5-3, 3-5 kHz). Read 5 ms beside its place it stays much the same (.96, .88, .77, .69), so it is read in place, also where the other looks slide.
- **"The loss holds the fault in place" (down): right, but its cure is not.** At -3 semitones with the formants kept the loss on the outline takes .35 dB from a perfect voice and .10 from a blurred one. Reading the voice with the blur of the order, as proposed, leaves that as it is (.34 and .14), and a cleaner way of doing the same too (.32 and .08). Most of what a perfect voice loses is no blur: its harmonics stand at other places of the formants.
- **The blur proposed for the training is not the one that happens.** Reading a recording as if it had a higher pitch makes the order flicker from frame to frame 2.4 to 10.6 times as much as the order of a real higher voice. So this is not tried. Trial d takes another way.

## 2. The trials

Each is e1 and one thing more. In this order, one after the other:

| name | what is changed | switches |
|---|---|---|
| **o**, own phase | the pulses carry the recording's own phase, smoothed over 120 Hz and one frame, moved with the formants; it rises from nothing to all of it over the first 1,000 steps. No new input, the network and its file stay as large | `--own=1` |
| **f**, second ears | a second judge on ready ears: the five judges of BigVGAN (MIT) that look at the folded wave stand still, a small network on them learns. It hears only moved voices beside matched real people, gives only an opinion (10) | `--ears2=folds` |
| **w**, own phase held | as o, and a loss that hears phases drift: 1 less how well the phase between the sound made and the recording holds still over a piece, bin by bin, 94 to 3000 Hz; a constant difference is free. Only pieces that have an original. Its weight (100) was set by its pull, about that of the matched judges; no sound was scored for it | `--own=1 --w_phase=100` |
| **d**, down | half of the pieces that are moved away and home again go home down by 2 to 6 semitones with the formants kept or nearly (-6 to +1 %): the order is then read from a voice that really has the higher pitch, and the target is the recording. No such step was ever in the training. And where a moved voice's order is blurrier than a voice of the new pitch would be read, the outline counts less (a third at -3/0, nothing changes going up or at -3/-16) | `--down=1` |

- **The way down** is served by d, and by o and w: the plain vocoder won most from the own phase at -3/-16 (D -.52 +- .05, U +.22 +- .06; at +6/+10 -.25 and +.10).
- **w is compared with e1 like the others; against o it says what the loss alone does.**
- **Start: part A's last state (step 228,735), not the end of the long run.** e1 began there, with the same data order, chance numbers, 8,000 steps and cooling (1e-4 to 2e-5), so e1 itself is the control and no card time goes into another one. The long run's end is cooled down; beginning there would need a new control and a reason for its learning rate. What is lost by it is small: that run was level with e1.
- With every new switch off the changed code is e1's training bit for bit (100 steps with all judges pushing, 213 numbers and fingerprints of all weights and optimisers).
- Not tried now, and why: a larger batch, four judges on the ears' layers, a higher learning rate (each fights chance, not the missing phases); 128 channels (1.5 times the time in the app; after a better teacher); the free part without its standing part (the line at 6000 Hz is at most 1.1 dB in the long run, limit 1.5; it can still be put into the app without training).

Time: about 16 minutes a trial, f about 25; all four about 75, measuring 8.

## 3. What is measured

As in the moved plan, section 3: the same 23 voices, the same measures, the running mean of the weights at the last step. All networks in one count, e1 among them, so that nobody profits from another day's sounds. Changed:

| | why |
|---|---|
| -3/-5 is counted too (9 women) and shown | -3/-16 lies 12 % under the line of real people; -3/-5 lies on it |
| U at -3/-16 is also given against the recording played .86 times as fast (-.23 on these nine women) | that is what a perfect voice of this order gets |
| the beat of 2.5 to 6 kHz at the voice's own pitch, over a recording of that pitch, at -3/0 and -3/-5 (33 training people) | what d is for. No other measure hears it |

## 4. Limits, and when a trial has a gain

**Limits:** those of the moved plan, section 4, with e1 in the place of the control: rebuilt U (men) at most .03 under e1's; middle pitch within 5 cents and outline within 2 dB at every step; ripple of the old pitch under .3 dB at +4/+7, +6/+10, -3/-5, -3/-16; no new standing line over 1.5 dB (from 600 Hz up, at 0/0, +6/+10 and -3/-16; all networks and recordings show some below); harmonics to noise rebuilt within 1 dB, breath of moved voices in the mean within 1 dB of the order; likeness to the own recording not lower than e1's by more than .03, at most one voice fewer in the first place. And AASIST, which is no relative of the ears, not worse than e1 by more than 2 standard errors at +6/+10 and at -3/-16. A trial that breaks one cannot win.

**A gain over e1** (voice by voice):
- **up**, +6/+10, 14 men: D nearer by more than 3 standard errors, or U better by more than 3 and at least .02;
- **or down**, -3/-16, 9 women: the same with 4 standard errors, because there are only nine. (New: before, only going up could win.)
- And none of D, N, U worse by more than 2 standard errors at +6/+10 or at -3/-16.
- **For o, w and f a gain in D alone counts only from .11 on** (f added at 6:40 AM, section 8). They work on the phases, and D takes offence at phase changes that should be harmless: a quarter turn of the whole voice cost .02 on the measuring voices, .11 on training people. A smaller gain in D may be nothing but D's taste.

**d has a goal of its own:** the surplus beat, mean of women and men at -3/0 and -3/-5, at most half of e1's in the same count (e1 had .16, .18, .09, .14), with all limits kept and none of D, N, U worse by more than 2 standard errors at +6/+10 or at -3/-16. Then d is taken along with the winner, even without a gain in the sense above, with a quarter of the ways home instead of half (section 8).

**By chance alone** one of the four would seem to have a gain in at most one round of seventeen (14 and 9 voices, two measures, two steps). With this round the 23 voices will have judged ten trials; that wears them out a little more.

## 5. How the choice is made

- **Several with a gain:** the smallest mean of D over +6/+10 and -3/-16. Two that lie closer than 2 standard errors there: the one with the better U at +6/+10; is that closer than 2 standard errors as well: the first in the order o, d, f, w (the simpler training).
- **Before it is trained on:** judges of part A's kind, taught anew for 1,000 steps, are right about the winner's moved voices in at most 2 points more of the cases than about e1's (57.0 %).
- **The winner is trained for as long as the card is free,** with one complete cooling (1e-4 to 2e-5), from the end of the long run if that is nearer than e1 by more than 2 standard errors (D or U, at +6/+10 or at -3/-16) and worse in none of them; else from part A's state.
- **f and one of o or w both with a gain:** both cures go into that run together, for one is an input and the other a judge. The same for d when it has reached its goal. **Such a sum has not been tried;** its first network after 8,000 steps or more is measured against the winner alone, and if D, N or U is worse by more than 2 standard errors at +6/+10 or at -3/-16, the run is ended and the winner alone is taken.
- **None with a gain:** that is said plainly. Then this training has given what it can with this network and these teachers, and the end of the long run or e1, whichever is nearer, is what a listener gets to hear. What would be left: 128 channels, a listener's word on which distance counts at all, and the order itself for -3/-16.

## 6. Signs that a trial cheats (looked at in its log, no limit)

Standing line in the held-back people over 2 dB; mel distance of rebuilt held-back voices over 1.08 (e1 1.062); distance of moved ones from the order over 1.6 dB; for f, the second ears right in over .8 after step 4,000: then they overpower, and half the weight is the next try. For w, the voice getting too clean (e1 at the end: -.57 dB for pieces given back and home again, -.07 for moved ones): if w misses only the limit on breath or on harmonics to noise, a phase loss of 30 instead of 100 is the next try. For o and w, a rebuilt voice much nearer than a moved one is expected and proves nothing: there the own phase is the answer itself.

## 7. What none of this proves

- U, D and N are guesses about hearing, and relatives of the ears that taught e1. **Nobody has listened yet.** For o and w more than for any trial before, an ear has to say whether what D hears can be heard.
- The own phase also carries the room and the microphone. A quarter of the training goes through poor microphones, but how a net with own phase does on them is not in this plan's numbers; it has to be counted before the app gets it.
- The app's inputs have to give the own phase too, if o or w wins. That is not built.

## 8. Added later

**6:15 AM, before any trial was started.**
- **The price of the rule:** "none of D, N, U worse by more than 2 standard errors" is six looks, and chance alone fails one of them in up to 20 % of the cases (counted with made-up numbers, all six independent; they are not quite, so it is less). The moved plan had the same. A trial that has a gain and falls by one such look alone, by under 3 standard errors, is named in the result as "turned away, perhaps by chance"; it does not win, but it may be repeated with other chance numbers.
- **What is measured and how the choice is made runs as a script,** tried on five networks scored before under other names (it gives their known numbers again) and on eleven made-up cases (all chosen as sections 4 and 5 say).
- **A slip:** the try of the measuring ran with a network of 100 steps with the own phase, on two of the 23 voices, and printed their UTMOS (men rebuilt -.42, one voice). It is none of the trials, its running mean had hardly learned anything, and nothing was changed after it. It only says once more that a network has to learn to use the own phase first.
- Times, measured beside the long run: f takes about 1.3 times as long as the others, so 16, 20, 16 and 16 minutes; measuring all of it about 12.

**6:40 AM, still before any trial was started.** Somebody who did not build it looked for mistakes; each was checked again.
- **The floor of .11 in D now holds for f as well.** Its ears hear phases (.92 in the right order, .57 once the phases are thrown away), D may only have its own taste there, and D was taught on a ready vocoder among others while f's ears were made to catch one. A gain of f in U counts as before.
- **What d costs, and was not said:** half of the ways home are replaced, whatever they were. Ways up fall from 61 to 30 %, up by 4 semitones or more from 44 to 21, down with smaller formants from 29 to 14 (6,000 counted). These are the only moved pieces with a true target. The trial keeps the strong dose, to see whether the idea works at all. In a long run, which goes on for hours, d takes a quarter (up 45 %, down with smaller formants 21, down with the formants kept 33 instead of 10). That dose is not tried by itself: it lies between e1 and the trial, and the sum is measured after 8,000 steps as section 5 says, the beat with it.
- **The loss of w could ask for a voice without breath.** On made-up vowels it is smallest without any (.026, .039 with half, .052 with all of it, harmonics 10 dB over the breath). On real pieces nothing of that shows at the start: what changes in the network's voice from one throw of the breath to the next lies 41 dB under the voice below 3 kHz, and the loss does not get smaller without it (40.15 and 40.15 as it counts in the training, 33.98 and 33.98 with the own phase). That it can come later is not ruled out; so the sign in section 6. A changed loss that hears the voice without its breath path was built, repaired nothing, and is out again.
- **The price of the rule is eight looks, not six:** AASIST at two steps is one of the limits. By chance alone up to 26 % of good trials are turned away (independent looks; counted). One look missed by under 3 standard errors and nothing else, AASIST included, is named "turned away, perhaps by chance".
- A trial that falls over four times in a row without progress goes to the end of the row; before, it would have kept all behind it waiting. The training itself is unchanged: a hundred steps of e1's settings give e1's own log again.

**7:30 AM, the first trial (o) is being trained, nothing of the round is scored.**
- The long run ended at step 90,168. Against e1 (the same count, `b/code`): men +6/+10 D +.01 +- .03, U -.022 +- .010; women -3/-16 D +.05 +- .02, U +.037 +- .014; rebuilt D -.04 +- .01. By the rule set for it before (none of D, N, U worse by more than 2 standard errors at +6/+10 or at -3/-16) it does not take e1's place: U at +6/+10 and D at -3/-16 are worse by more. **e1 stays the best network and the control.** So a winner of this round is trained on from part A's state, unless section 5's comparison with the end of the long run says otherwise; it does not (worse in two of the numbers).
- **o is looked at by itself as soon as it is ready,** only to decide whether building its input into the app begins at once. The choice stays with the common count of all four and section 5; nothing in the trials is changed after this look.
