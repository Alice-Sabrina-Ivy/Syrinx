# The voice maker, next round: four trials, no gain (2026-12-30)

Plan, limits and rule: [voice-maker-next-round-plan-2026-12-30.md](voice-maker-next-round-plan-2026-12-30.md). Counted once, all networks together, at 8:33 to 8:40 AM. **Nobody has listened to any of it.**

**Answer: none of the four has a gain over e1, and nothing of them is trained on.** e1 (a judge with trained ears, 8,000 steps) stays the best network. The long run with e1's recipe (90,168 steps) is no better either and does not take its place.

- **o, the recording's own phase given to the network, and w, the same with a loss on drifting phases: worse.** They copy a recording more exactly (distance of the spectra 1.030 and 1.020, e1 1.062), but moved voices are further from real people (men +6/+10: D +.10 +- .02 and +.14 +- .02) and less natural (U -.08 and -.07 +- .03), and the rebuilt ones miss the limit. So the phases explain where a rebuilt voice differs from its recording ([where](voice-maker-where-2026-12-30.md)), but giving them to a network that has learned 230,000 steps without them does not help within 8,000. What a network taught with them from the first step on would do is not known.
- **f, a second judge on ears that hear the folded wave: level.** Moved up it is nearer in all four measures (+6/+10: D -.014 +- .012, AASIST -.23 +- .10), never by enough; a rebuilt voice loses U -.035 (limit -.03, missed).
- **d, the way down taught from real recordings: level.** Its own goal, half of the surplus beat, is missed (.148, e1 .143).
- By chance alone up to a quarter of good trials are turned away by this rule. None of these was close: no gain of any of them reached its 3 (or 4) standard errors.

What follows by the plan: this training has given what it can with this network and these teachers. What is left: a larger network (128 channels, 1.5 times the time in the app), moves larger than the ones practised so far (a trial of its own, [plan](voice-maker-far-plan-2026-12-30.md) when it is there), and a listener's word on which of these distances counts at all.

| | step | **e1** e1, control | **o** own phase | **f** second ears | **w** own phase held | **d** down | **h1** the long run | grain engine |
|---|---|---|---|---|---|---|---|---|
| U | 0/0 | 0.01 | -0.03 | -0.03 | -0.03 | 0.00 | 0.00 |  |
|  | 4/7 | -0.04 | -0.09 | -0.09 | -0.09 | -0.05 | -0.06 |  |
|  | 6/10 | -0.08 | -0.15 | -0.08 | -0.15 | -0.09 | -0.10 |  |
|  | -3/-5 | -0.04 | -0.14 | -0.05 | -0.16 | -0.03 | -0.00 |  |
|  | -3/-16 | -0.31 | -0.33 | -0.28 | -0.33 | -0.30 | -0.28 |  |
| D | 0/0 | 0.35 | 0.42 | 0.39 | 0.42 | 0.35 | 0.31 | 0.10 |
|  | 4/7 | 0.68 | 0.77 | 0.65 | 0.78 | 0.69 | 0.64 | 0.95 |
|  | 6/10 | 0.77 | 0.87 | 0.75 | 0.90 | 0.79 | 0.78 | 1.00 |
|  | -3/-5 | 0.56 | 0.64 | 0.58 | 0.64 | 0.55 | 0.51 | 0.74 |
|  | -3/-16 | 0.62 | 0.58 | 0.63 | 0.55 | 0.60 | 0.67 | 0.41 |
| N | 0/0 | 0.10 | 0.22 | 0.12 | 0.20 | 0.09 | 0.04 | -0.05 |
|  | 4/7 | 0.59 | 0.69 | 0.51 | 0.71 | 0.59 | 0.53 | 0.85 |
|  | 6/10 | 0.77 | 0.87 | 0.75 | 0.88 | 0.78 | 0.79 | 1.00 |
|  | -3/-5 | 0.27 | 0.49 | 0.27 | 0.50 | 0.27 | 0.17 | 0.46 |
|  | -3/-16 | 0.84 | 0.93 | 0.91 | 0.88 | 0.86 | 0.88 | 0.66 |
| AASIST | 0/0 | -0.02 | 0.09 | 0.06 | 0.15 | -0.01 | -0.02 | 0.23 |
|  | 4/7 | -0.07 | -0.06 | -0.35 | -0.08 | -0.06 | -0.10 | 1.16 |
|  | 6/10 | -0.07 | -0.02 | -0.30 | -0.01 | -0.03 | -0.00 | 1.00 |
|  | -3/-5 | 1.44 | 1.49 | 1.42 | 1.63 | 1.34 | 1.40 | 2.61 |
|  | -3/-16 | 1.40 | 1.36 | 1.49 | 1.63 | 1.34 | 1.32 | 2.34 |

U at -3/-16: a recording merely played .86 times as fast gets -.23 on these nine women.

Less e1, voice by voice, +- one standard error:

| | o | f | w | d | h1 |
|---|---|---|---|---|---|
| U, 0/0 | -0.040 +- 0.011 | -0.040 +- 0.012 | -0.034 +- 0.009 | -0.005 +- 0.005 | -0.004 +- 0.008 |
| U, 4/7 | -0.048 +- 0.015 | -0.042 +- 0.017 | -0.044 +- 0.020 | -0.002 +- 0.008 | -0.020 +- 0.013 |
| U, 6/10 | -0.077 +- 0.031 | +0.001 +- 0.011 | -0.074 +- 0.030 | -0.016 +- 0.006 | -0.022 +- 0.010 |
| U, -3/-5 | -0.110 +- 0.057 | -0.016 +- 0.027 | -0.124 +- 0.054 | +0.001 +- 0.011 | +0.033 +- 0.022 |
| U, -3/-16 | -0.014 +- 0.012 | +0.033 +- 0.018 | -0.014 +- 0.013 | +0.014 +- 0.012 | +0.037 +- 0.014 |
| D, 0/0 | +0.066 +- 0.027 | +0.037 +- 0.014 | +0.063 +- 0.027 | -0.010 +- 0.011 | -0.040 +- 0.013 |
| D, 4/7 | +0.084 +- 0.034 | -0.030 +- 0.016 | +0.101 +- 0.030 | +0.003 +- 0.010 | -0.040 +- 0.021 |
| D, 6/10 | +0.100 +- 0.022 | -0.014 +- 0.012 | +0.138 +- 0.024 | +0.026 +- 0.015 | +0.015 +- 0.026 |
| D, -3/-5 | +0.083 +- 0.036 | +0.028 +- 0.020 | +0.086 +- 0.040 | -0.006 +- 0.014 | -0.048 +- 0.021 |
| D, -3/-16 | -0.043 +- 0.037 | +0.012 +- 0.020 | -0.068 +- 0.031 | -0.026 +- 0.012 | +0.047 +- 0.021 |
| N, 0/0 | +0.120 +- 0.044 | +0.023 +- 0.036 | +0.103 +- 0.048 | -0.014 +- 0.025 | -0.063 +- 0.031 |
| N, 4/7 | +0.096 +- 0.045 | -0.079 +- 0.039 | +0.122 +- 0.043 | +0.001 +- 0.025 | -0.066 +- 0.043 |
| N, 6/10 | +0.107 +- 0.065 | -0.013 +- 0.038 | +0.116 +- 0.062 | +0.011 +- 0.021 | +0.027 +- 0.042 |
| N, -3/-5 | +0.213 +- 0.059 | -0.006 +- 0.035 | +0.227 +- 0.058 | -0.003 +- 0.030 | -0.106 +- 0.049 |
| N, -3/-16 | +0.087 +- 0.062 | +0.069 +- 0.063 | +0.036 +- 0.054 | +0.018 +- 0.032 | +0.040 +- 0.041 |
| AASIST, 0/0 | +0.113 +- 0.097 | +0.078 +- 0.078 | +0.170 +- 0.100 | +0.004 +- 0.058 | -0.003 +- 0.085 |
| AASIST, 4/7 | +0.013 +- 0.150 | -0.275 +- 0.108 | -0.007 +- 0.152 | +0.011 +- 0.050 | -0.021 +- 0.101 |
| AASIST, 6/10 | +0.049 +- 0.179 | -0.232 +- 0.103 | +0.058 +- 0.188 | +0.039 +- 0.106 | +0.068 +- 0.161 |
| AASIST, -3/-5 | +0.046 +- 0.151 | -0.021 +- 0.110 | +0.194 +- 0.181 | -0.098 +- 0.107 | -0.041 +- 0.131 |
| AASIST, -3/-16 | -0.046 +- 0.206 | +0.088 +- 0.138 | +0.224 +- 0.204 | -0.057 +- 0.156 | -0.080 +- 0.193 |

Limits:

| | limit | e1 | o | f | w | d |
|---|---|---|---|---|---|---|
| U rebuilt, men, less e1 | -.03 | +0.000 | **MISSED** -0.051 | **MISSED** -0.035 | **MISSED** -0.037 | -0.005 |
| middle pitch, worst step, cents | 5 | 0.77 | 1.70 | 0.63 | 1.60 | 0.89 |
| outline, worst step, dB | 2 | 1.00 | 1.07 | 1.02 | 1.10 | 1.03 |
| ripple of the old pitch, four steps, dB | .3 | 0.20 | 0.18 | 0.26 | 0.21 | 0.24 |
| standing line from 600 Hz up, dB | 1.5 | 0.90 | 0.80 | 0.90 | 0.80 | 1.10 |
| harmonics to noise rebuilt, dB | 1 | +0.43 | +0.32 | +0.48 | +0.31 | +0.40 |
| breath of moved voices less the order, dB | 1 | -0.41 | -0.47 | -0.82 | -0.52 | -0.45 |
| likeness to the own recording less e1's, 6/10 | -.03 | +0.000 | -0.009 | -0.007 | -0.009 | +0.000 |
| nearest to themselves, 6/10 | e1's less 1 | 14 | 14 | 14 | 14 | 14 |
| likeness to the own recording less e1's, -3/-16 | -.03 | +0.000 | +0.002 | +0.001 | +0.004 | +0.005 |
| nearest to themselves, -3/-16 | e1's less 1 | 9 | 9 | 8 | 9 | 9 |
| AASIST worse than e1 by over 2 standard errors | no | - | no | no | no | no |

Beat of 2.5 to 6 kHz over a recording of that pitch (33 training people), women | men, and the mean of -3/0 and -3/-5:

- e1: 0/0 (0.03, 0.06), -3/0 (0.16, 0.18), -3/-5 (0.09, 0.14), mean 0.143
- o: 0/0 (-0.01, 0.06), -3/0 (0.11, 0.19), -3/-5 (0.05, 0.17), mean 0.130
- f: 0/0 (0.06, 0.07), -3/0 (0.17, 0.19), -3/-5 (0.1, 0.16), mean 0.155
- w: 0/0 (-0.02, 0.06), -3/0 (0.1, 0.2), -3/-5 (0.04, 0.17), mean 0.128
- d: 0/0 (0.05, 0.07), -3/0 (0.17, 0.18), -3/-5 (0.1, 0.14), mean 0.148

In the logs at the end (signs, no limits): e1: mel of rebuilt held-back voices 1.0624, moved off the order 1.019 dB, line 1.39 dB at 6328 Hz; o: mel of rebuilt held-back voices 1.0295, moved off the order 1.0497 dB, line 1.66 dB at 6328 Hz; f: mel of rebuilt held-back voices 1.1302, moved off the order 1.1029 dB, line 0.9 dB at 1570 Hz; w: mel of rebuilt held-back voices 1.0204, moved off the order 1.0868 dB, line 1.19 dB at 6328 Hz; d: mel of rebuilt held-back voices 1.069, moved off the order 1.0386 dB, line 1.21 dB at 6352 Hz
