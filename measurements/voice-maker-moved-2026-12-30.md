# The voice maker learns from moved voices: the trials (2026-12-30)

Plan, committed before any trial was scored: [voice-maker-moved-plan-2026-12-30.md](voice-maker-moved-plan-2026-12-30.md) (the fourth trial stands in its section 7, named after the first had been seen against part A and before the control was scored). Public voices only. **Nobody has listened yet.**

**In short**
- **Moved voices in the training do not help by themselves.** With judges of part A's kind (m) no gain; with a judge that is told pitch and size as well (t) the sound is further from real people than the control's.
- **A judge with trained ears helps clearly (h).** It listens with HuBERT, a ready speech network. After 8,000 steps (16 minutes), men at +6/+10: UTMOS -.11 instead of -.20, the detector D .81 instead of 1.00. The rebuilt, unmoved voice gains as well: UTMOS .00 instead of -.05.
- By the plan's rule h wins, its stricter conditions included. **Letting those ears count 15 instead of 6 is better still (e1):** UTMOS -.08, D .77 at +6/+10. The long run began at 3:32 AM with h's weights and goes on with e1's since 4:43 AM.
- **Down by -3/-16 the grain engine stays nearer to real people** in D and N; UTMOS and AASIST say the opposite.

## The numbers

23 measuring voices, never in training. D, N: 0 = recordings of real people of that pitch, 1 = the grain engine at +6/+10. AASIST in the same unit. U = UTMOS less the person's own recording. Lower D, N, AASIST and higher U = better. All from 8,000 steps, except part A (a, 228,735 steps, no cooling) and the grain engine.

| | step | a | **c**, control | m, matched judges | t, told judge too | **h**, trained ears too | grain engine |
|---|---|---|---|---|---|---|---|
| U | 0/0 (22) | -.05 | -.05 | -.04 | -.05 | **.00** | (.00) |
| | +4/+7, 14 men | -.17 | -.18 | -.13 | -.16 | **-.07** | -.29 |
| | +6/+10, 14 men | -.19 | -.20 | -.18 | -.20 | **-.11** | -.29 |
| | -3/-16, 9 women | -.36 | -.36 | -.38 | -.39 | **-.31** | -.38 |
| D | 0/0 (23) | .45 | .44 | .49 | .49 | **.39** | (.10) |
| | +4/+7 | .90 | .89 | .87 | .91 | **.70** | .95 |
| | +6/+10 | 1.01 | 1.00 | 1.05 | 1.09 | **.81** | 1.00 |
| | -3/-16 | .68 | .74 | .76 | .77 | .65 | **.41** |
| N | 0/0 | .17 | .16 | .24 | .22 | **.10** | (-.05) |
| | +4/+7 | .65 | .67 | .76 | .78 | **.62** | .85 |
| | +6/+10 | .89 | .89 | 1.03 | 1.08 | **.82** | 1.00 |
| | -3/-16 | .85 | .90 | .98 | 1.02 | .93 | **.66** |
| AASIST | +4/+7 | .78 | .72 | .40 | .42 | **.04** | 1.16 |
| | +6/+10 | .74 | .93 | .45 | .42 | **.24** | 1.00 |
| | -3/-16 | 1.40 | 1.43 | 1.45 | 1.55 | 1.33 | 2.34 |

An untouched recording has D .10 to .16 by itself (women -.01), so 0 need not be reached.

Less the control, voice by voice, +- one standard error:

| | m | t | h |
|---|---|---|---|
| U, +6/+10 | +.022 +- .012 | -.003 +- .018 | **+.094 +- .016** |
| D, +6/+10 | +.04 +- .03 | +.08 +- .03, further | **-.19 +- .03**, nearer in 14 of 14 |
| N, +6/+10 | +.14 +- .05, further | +.19 +- .06, further | -.08 +- .04 |
| AASIST, +6/+10 | -.48 +- .15 | -.51 +- .18 | -.69 +- .15 |
| U, -3/-16 | -.018 +- .013 | -.028 +- .014 | +.053 +- .020 |
| D, -3/-16 | +.02 +- .03 | +.03 +- .02 | -.09 +- .02 |
| N, -3/-16 | +.08 +- .04, further | +.11 +- .03, further | +.03 +- .05 |
| U, rebuilt | +.005 +- .006 | .000 +- .006 | +.046 +- .009 |
| **a gain by the rule** | **no** (N worse, U and D under 3 errors) | **no** (D and N worse) | **yes** |

**The control brought nothing over part A** (all differences at +6/+10 within chance but AASIST, .19 +- .09 worse; -3/-16 slightly worse in D and N). So the cooling, the sliding looks and the poor microphones together are no gain in 8,000 steps, and the colleague's gain of .02 to .04 from the sliding looks did not come again here.

## Limits

| | limit | m | t | h |
|---|---|---|---|---|
| U rebuilt, men, less the control | -.03 | kept | kept | +.05 |
| middle pitch, worst step | 5 cents | 1.3 | not counted | 1.3 |
| outline, worst step | 2 dB | .98 | not counted | .96 |
| ripple of the old pitch at the four steps | .3 dB | .15 | not counted | .16 |
| new standing line in the voice | 1.5 dB | 1.1 (6000 Hz, -3/-16) | .9 | **1.2 (6000 Hz, +6/+10)** |
| harmonics to noise, rebuilt | 1 dB | +.5 | not counted | +.4 |
| breath of moved voices less the order (training's log) | 1 dB | -.2 | | -.36 |
| likeness to the own recording, less the control's | -.03 | +.006 / -.001 | not counted | +.003 / -.001 |
| nearest to themselves, +6/+10 and -3/-16 | one fewer | 14 of 14, 9 of 9 | | 14 of 14, 9 of 9 (control 14 and 8) |

t was already out by D and N, so the rest was not counted for it.

**The stricter conditions for h**, because D, N and UTMOS are relatives of its ears:
- AASIST, no relative: nearer by .69 +- .15 at +6/+10 and by .10 +- .13 at -3/-16. Kept.
- Judges of part A's kind, taught anew for 1,000 steps with the network standing still (training people): right about the control's moved voices in 61.6 % (last 250 steps), about h's in 56.8 %; 50 % = cannot tell. Kept.

## Two more trials (named in the plan before they began)

The long run, measured at step 14,689 and hardly cooled, was level with the short h (U .000 +- .007, D -.02 +- .02 at +6/+10): the gain had come within 8,000 steps. So another balance was tried, 8,000 steps each, from the same start as h.

| | step | h | **e1**, ears count 15 instead of 6 | e2, as e1 without the matched judges | e1 less h | e2 less h |
|---|---|---|---|---|---|---|
| U | 0/0 | .00 | .01 | -.01 | +.008 +- .004 | -.010 +- .008 |
| | +4/+7 | -.07 | **-.04** | -.07 | +.023 +- .012 | .000 +- .010 |
| | +6/+10 | -.11 | **-.08** | -.11 | **+.028 +- .007** | -.001 +- .008 |
| | -3/-16 | -.31 | -.31 | -.30 | -.002 +- .014 | +.009 +- .014 |
| D | +6/+10 | .81 | **.77** | .83 | **-.05 +- .01** | +.02 +- .02 |
| | -3/-16 | .65 | .62 | .64 | -.02 +- .01 | -.01 +- .02 |
| N | +6/+10 | .82 | .77 | .75 | -.05 +- .03 | -.07 +- .04 |
| | -3/-16 | .93 | .84 | .84 | -.09 +- .03 | -.09 +- .03 |
| AASIST | +6/+10 | .24 | **-.07** | .14 | -.31 +- .11 | -.10 +- .09 |
| | -3/-16 | 1.33 | 1.40 | 1.23 | +.07 +- .14 | -.10 +- .10 |

- **e1 wins against h.** Its limits: middle pitch worst 1.2 cents, outline .96 dB, ripple at the four steps at most .20 dB, highest new line .9 dB (6000 Hz), harmonics to noise rebuilt +.4 dB, moved breath -.41 dB, likeness to the own recording +.001 / -.002, all voices nearest to themselves. Fresh judges right in 57.0 % (h 56.8; 2 points more were allowed).
- **e2 has no gain.** So the matched judges, useless alone, do help beside the trained ears. Its limits were not counted.
- Five of five trials with moved voices were scored on the same 23 voices, two of them after looking. The gain of h and e1 over the control is far beyond what such choosing gives; the step from h to e1 is smaller and less sure.

## What is worse, or not known

- The line at 6000 Hz at +6/+10 grew to 1.2 dB (part A under .7). If the long run brings it over 1.5 dB, that is a missed limit.
- The mel distance of rebuilt held-back voices rose from 1.028 to 1.055, with e1 1.062 (control 1.040): the network copies a recording less exactly while every measure of naturalness says it sounds better.
- Moved men are cleaner than their recordings by 2.9 dB harmonics to noise at +6/+10 (control 1.5). Real higher voices are cleaner too; whether this is too much, ears have to say.
- One run of each trial, one set of chance numbers. h differs from m by its judge alone, with the same data order, and by 6 to 11 standard errors at +6/+10 (U and D).
- Whether the gain grows, stands or turns round in a long run is not known from this.
- Nothing here says "real". UTMOS, D and N are relatives of the ears that taught h; AASIST and the fresh judges are not, and agree. A listener has to decide.
