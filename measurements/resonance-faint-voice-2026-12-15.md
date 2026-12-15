# Resonance of soft, light voices (2026-12-15)

Branch `resonance-faint-voice`, on top of `resonance-flat-speech`. Plan and its three
amendments: [resonance-faint-voice-prereg-2026-12-15.md](resonance-faint-voice-prereg-2026-12-15.md).
Public data only, except where said.

**Outcome: the study failed its own bars, narrowly.** No candidate passed every bar on dev. The
closest, B1-M1s, ran once on fresh voices for information: it cuts wrong stretches from 29 / 36 %
(women / men) to 6 / 8 %, and misses two bars of 1–6 and the CPU bar. It is built on the branch
so it can be tried; whether it ships is the user's decision.

## 1. The cause

A recording saved from a webcam while the line was wrong reproduced the failure for the first time
(private; results on the private session recordings are kept outside this repository). The estimator
itself (vtln) sat at an end of its range. On public voices:

- **Room noise alone hardly matters** (r6: 0.19 / 0.35 u on dev). This was the plan's first
  explanation and it was wrong (amendment 1).
- **A steep spectrum does it.** vtln reads 800–5000 Hz with the mean taken out but not the slope. A
  soft, light voice falls off steeply above the first formant, and the foot of that formant at
  800 Hz then looks like a first formant that is very high. With 24 dB taken out between 900 and
  2700 Hz, over half of the women's bins go to the bright end; some readers flip to the dark end. The
  same readers, the same resonance, only softer.
- **Noise adds to it:** where the soft voice drops under the room noise, the flat noise is
  scored as bright formants. Men's voices suffer most.

## 2. What was built (B1-M1s)

[src/resonance/softVoice.js](../src/resonance/softVoice.js), used by the resonance worker:

- the same model and frames, but a straight line in log frequency is free for every frame and
  component, so the slope no longer counts;
- only points ≥ 6 dB above the room noise count (noise: the 10 % quantile per band over
  20 s), with the noise's power taken out; a frame with < 40 % of its points left is skipped;
- blended with vtln: vtln alone while the voice is neither steep (800–1200 Hz less than 14 dB above
  1200–5000 Hz) nor near the noise (more than 15 dB over it), the new reading alone from 20 dB
  steepness or under 5 dB over the noise. Where it is needed and has no answer, the line holds.

Everything after it is unchanged (utterance gate, edge rule, weighted median, start, bands).
[vtln.js](../src/resonance-lab/vtln.js) got two optional hooks (`onScores`, `needed`); without them it is the
same code path. The app's module matches the study's bins: no null mismatch on 12 confirmation streams, largest
difference 0.0036 in ln α (0.03 u), typically 1e-5.

## 3. Confirmation (once; 20 readers and 40 digit speakers used in nothing before)

| | 1 level error w / m | 2 ≥1 u off %, readers | 2 digits h / l | 3 response, faint (lost) | 4 AUC | 5 clean: change | response | SD | T50 | live % | 6 digits SD | off % | (live %, faint) | misses |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S0 | 0.62 / 0.83 | 28.6 / 36.0 | 31.8 / 43.4 | 0.36 / 0.78 (8 / 1) | 0.804 | 0.00 / 0.00 | 0.78 / 0.89 | 0.124 / 0.132 | 3.8 / 4.0 | 80.0 / 80.6 | 0.037 / 0.019 | 0.0 / 0.0 | 80.0 / 80.4 |  |
| B1-M1s | 0.29 / 0.38 | 5.7 / 8.3 | 10.1 / 22.9 | 0.60 / 0.87 (3 / 0) | 0.955 | 0.14 / 0.03 | 0.77 / 0.89 | 0.118 / 0.136 | 3.8 / 4.0 | 80.0 / 80.6 | 0.037 / 0.018 | 0.0 / 0.0 | 80.0 / 80.4 | 5change-w, 2dm |

Level error (u) and posts ≥ 1 u off, women · men:

| | clean | r20 | r12 | r6 | soft | soft12 | soft6 | tap12 | steep | steep12 | steep6 | alt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S0 | 0.00 3% · 0.00 0% | 0.17 6% · 0.10 0% | 0.24 10% · 0.17 0% | 0.30 11% · 0.28 0% | 0.41 1% · 0.29 0% | 0.51 6% · 0.65 13% | 0.67 12% · 0.81 31% | 0.24 10% · 0.29 0% | 1.17 79% · 1.40 76% | 1.19 75% · 1.83 100% | 1.12 62% · 2.03 100% | 0.38 17% · 0.50 36% |
| B1-M1s | 0.14 6% · 0.03 0% | 0.16 6% · 0.08 0% | 0.23 7% · 0.14 0% | 0.25 7% · 0.17 0% | 0.28 6% · 0.19 0% | 0.33 4% · 0.42 3% | 0.20 3% · 0.37 3% | 0.22 7% · 0.25 0% | 0.46 10% · 0.67 20% | 0.39 4% · 0.68 24% | 0.31 3% · 0.61 29% | 0.22 6% · 0.27 3% |

Misses:

- **Clean women changed by 0.14 u** (bar 0.10). It is one reader of ten, whose ordinary voice is
  already steep: 0.4 → 1.6 u. The other nine changed by ≤ 0.2 u.
- **Lower-pitched digit speakers, wrong stretches** 43.4 → 22.9 % (bar 21.7).
- **CPU** of the analysis × 1.6–1.8 (bar 1.35): 11–12 → 18–22 ms per audio second on Node. A phone was
  not measured.

Passed: level error less than half for both sexes, wrong stretches of readers, response in soft and noisy
speech (women 0.36 → 0.60 u, men 0.78 → 0.87), women–men separation (AUC 0.80 → 0.96), and on clean speech
response, steadiness, speed and live time.

The first draw of the confirmation digits was the dev speakers again (an exclusion bug). It was found before
any confirmation score and re-drawn.

## 4. What stays wrong

- A soft voice still reads slightly too bright (0.3–0.5 u for women, 0.4–0.7 for men when very steep), and
  20–29 % of men's posts are still ≥ 1 u off there.
- The "soft" voices are filtered readings, not recordings of people speaking softly.
- Readings of soft voices come out lower (darker) than before, because the old ones were too bright.
  They cannot be compared with earlier ones.
- The pitch-only warning reads the same values, so it changes for soft and noisy voices only. It was not re-measured.
- The lab tab's vtln readout is unchanged and still has the fault.

## 5. Dev rounds

Round 1 (line or parabola taken out, the lab's second estimator, blends), round 2 (free slope,
noise mask, band from 1200 Hz), round 3 (noise taken out, stricter mask, blend ranges). Selected rows:

| | 1 level error w / m | 2 ≥1 u off %, readers | 2 digits h / l | 3 response, faint (lost) | 4 AUC | 5 clean: change | response | SD | T50 | live % | 6 digits SD | off % | (live %, faint) | misses |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S0 | 0.54 / 0.87 | 21.4 / 36.7 | 35.4 / 35.9 | 0.36 / 0.77 (7 / 2) | 0.844 | 0.00 / 0.00 | 0.80 / 0.76 | 0.112 / 0.131 | 3.5 / 4.3 | 81.5 / 75.3 | 0.021 / 0.021 | 2.8 / 0.0 | 81.3 / 73.9 |  |
| FUSE | 0.37 / 0.97 | 6.3 / 42.5 | 11.2 / 25.4 | 0.22 / 0.47 (10 / 3) | 0.880 | 0.13 / 0.42 | 0.64 / 0.53 | 0.098 / 0.127 | 3.2 / 3.6 | 81.5 / 75.3 | 0.041 / 0.044 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 3w, 5change-w, 5resp-w, 6sd-w, 1m, 2m, 2dm, 5change-m, 5resp-m, 6sd-m |
| LE | 0.38 / 1.08 | 3.7 / 50.0 | 13.4 / 35.9 | 0.20 / 0.35 (8 / 1) | 0.859 | 0.24 / 0.75 | 0.55 / 0.47 | 0.118 / 0.156 | 2.8 / 3.1 | 81.5 / 75.3 | 0.055 / 0.078 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 3w, 5change-w, 5resp-w, 6sd-w, 1m, 2m, 2dm, 3m, 5change-m, 5resp-m, 5sd-m, 6sd-m |
| T1 | 0.31 / 0.89 | 3.1 / 34.4 | 11.6 / 32.7 | 0.50 / 0.57 (2 / 3) | 0.857 | 0.22 / 0.35 | 0.73 / 0.81 | 0.145 / 0.148 | 3.4 / 4.6 | 81.5 / 75.3 | 0.029 / 0.017 | 1.6 / 0.0 | 81.3 / 73.9 | 1w, 5change-w, 5sd-w, 6sd-w, 1m, 2m, 2dm, 5change-m, 5sd-m |
| T2 | 0.33 / 0.87 | 2.7 / 32.0 | 8.6 / 40.9 | 0.45 / 0.07 (1 / 21) | 0.744 | 0.43 / 0.44 | 0.60 / 0.35 | 0.120 / 0.154 | 3.4 / 6.2 | 81.5 / 75.3 | 0.031 / 0.016 | 0.3 / 0.0 | 81.3 / 73.9 | 1w, 5change-w, 5resp-w, 6sd-w, 1m, 2m, 2dm, 3m, 5change-m, 5resp-m, 5sd-m, 5t50-m, 4 |
| K-T1 | 0.33 / 0.77 | 4.7 / 30.7 | 14.0 / 32.3 | 0.48 / 0.61 (4 / 3) | 0.894 | 0.02 / 0.01 | 0.78 / 0.75 | 0.118 / 0.131 | 3.3 / 4.4 | 81.5 / 75.3 | 0.022 / 0.022 | 1.4 / 0.0 | 81.3 / 73.9 | 1w, 1m, 2m, 2dm |
| K-T2 | 0.30 / 0.72 | 1.7 / 26.1 | 10.3 / 30.8 | 0.45 / 0.43 (2 / 9) | 0.877 | 0.05 / 0.02 | 0.76 / 0.72 | 0.116 / 0.130 | 3.3 / 4.4 | 81.5 / 75.3 | 0.023 / 0.022 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 1m, 2m, 2dm, 3m |
| K-T1e | 0.31 / 0.77 | 2.6 / 30.5 | 5.3 / 27.9 | 0.33 / 0.54 (9 / 2) | 0.901 | 0.02 / 0.01 | 0.76 / 0.73 | 0.117 / 0.124 | 3.4 / 4.2 | 81.5 / 75.3 | 0.021 / 0.022 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 3w, 1m, 2m, 2dm |
| M0-8m | — / 0.69 | 23.6 / 29.6 | 27.8 / 33.5 | 0.24 / 0.87 (11 / 2) | 0.836 | 0.03 / 0.13 | 0.78 / 0.72 | 0.110 / 0.125 | 3.4 / 4.4 | 81.5 / 75.3 | 0.020 / 0.018 | 0.0 / 0.0 | 80.3 / 73.9 | 1w, 2w, 2dw, 3w, 1m, 2m, 2dm, 5change-m, 4 |
| M1-8 | 0.31 / 0.85 | 3.3 / 31.9 | 12.0 / 31.2 | 0.55 / 0.64 (0 / 3) | 0.866 | 0.22 / 0.35 | 0.75 / 0.78 | 0.144 / 0.144 | 3.4 / 4.6 | 81.5 / 75.3 | 0.025 / 0.017 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 5change-w, 5sd-w, 6sd-w, 1m, 2m, 2dm, 5change-m, 5sd-m |
| M1-8m | 0.30 / 0.49 | 6.0 / 14.6 | 5.6 / 17.1 | 0.69 / 0.77 (2 / 3) | 0.898 | 0.22 / 0.35 | 0.77 / 0.78 | 0.159 / 0.143 | 3.4 / 4.6 | 81.5 / 75.3 | 0.032 / 0.018 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 5change-w, 5sd-w, 6sd-w, 1m, 5change-m |
| N-M1-8m | 0.28 / 0.52 | 4.4 / 15.1 | 4.9 / 19.1 | 0.67 / 0.76 (1 / 3) | 0.925 | 0.03 / 0.01 | 0.79 / 0.76 | 0.135 / 0.131 | 3.4 / 4.4 | 81.5 / 75.3 | 0.022 / 0.022 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 5sd-w, 1m, 2dm |
| M2-8m | 0.32 / 0.44 | 5.8 / 11.9 | 3.9 / 23.8 | 0.59 / 0.41 (1 / 7) | 0.874 | 0.31 / 0.42 | 0.67 / 0.46 | 0.108 / 0.118 | 3.4 / 4.8 | 81.5 / 75.3 | 0.022 / 0.018 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 5change-w, 5resp-w, 1m, 2dm, 3m, 5change-m, 5resp-m, 5t50-m |
| N-M2-8m | 0.28 / 0.48 | 4.1 / 12.6 | 3.4 / 20.9 | 0.56 / 0.48 (2 / 5) | 0.911 | 0.04 / 0.02 | 0.77 / 0.73 | 0.118 / 0.130 | 3.4 / 4.3 | 81.5 / 75.3 | 0.022 / 0.022 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 1m, 2dm, 3m |
| A1-M1s | 0.27 / 0.47 | 3.5 / 13.6 | 5.0 / 18.5 | 0.66 / 0.76 (1 / 3) | 0.933 | 0.08 / 0.03 | 0.77 / 0.75 | 0.146 / 0.131 | 3.2 / 4.6 | 81.5 / 75.3 | 0.024 / 0.022 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 5sd-w, 6sd-w, 1m, 2dm |
| A2-M1s | 0.28 / 0.46 | 4.6 / 13.5 | 5.0 / 16.3 | 0.68 / 0.77 (1 / 3) | 0.924 | 0.09 / 0.03 | 0.76 / 0.75 | 0.152 / 0.131 | 3.2 / 4.6 | 81.5 / 75.3 | 0.024 / 0.022 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 5sd-w, 6sd-w, 1m |
| B0-M1s | 0.29 / 0.62 | 3.6 / 18.9 | 6.2 / 23.8 | 0.61 / 0.73 (2 / 2) | 0.918 | 0.02 / 0.01 | 0.78 / 0.76 | 0.118 / 0.131 | 3.4 / 4.3 | 81.5 / 75.3 | 0.022 / 0.022 | 0.8 / 0.0 | 81.3 / 73.9 | 1w, 1m, 2m, 2dm |
| B1-M1s | 0.27 / 0.55 | 2.9 / 17.0 | 4.1 / 21.5 | 0.63 / 0.75 (1 / 2) | 0.934 | 0.02 / 0.01 | 0.78 / 0.76 | 0.121 / 0.131 | 3.4 / 4.3 | 81.5 / 75.3 | 0.022 / 0.022 | 0.8 / 0.0 | 81.3 / 73.9 | 1m, 2dm |
| B2-M1s | 0.27 / 0.50 | 4.3 / 14.4 | 4.8 / 17.8 | 0.67 / 0.76 (1 / 3) | 0.926 | 0.03 / 0.01 | 0.79 / 0.76 | 0.135 / 0.131 | 3.4 / 4.3 | 81.5 / 75.3 | 0.022 / 0.022 | 0.8 / 0.0 | 81.3 / 73.9 | 1w, 5sd-w, 1m |
| B1-M1t | 0.29 / 0.53 | 4.3 / 16.7 | 2.8 / 22.5 | 0.63 / 0.74 (2 / 2) | 0.926 | 0.02 / 0.01 | 0.79 / 0.76 | 0.123 / 0.131 | 3.4 / 4.4 | 81.5 / 75.3 | 0.022 / 0.022 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 5sd-w, 1m, 2dm |
| A2-M1ts | 0.30 / 0.43 | 6.5 / 13.4 | 3.8 / 19.7 | 0.69 / 0.75 (2 / 3) | 0.917 | 0.09 / 0.03 | 0.77 / 0.75 | 0.149 / 0.131 | 3.2 / 4.5 | 81.5 / 75.3 | 0.023 / 0.022 | 0.0 / 0.0 | 81.3 / 73.9 | 1w, 5sd-w, 2dm |

(Rounds 1–3 share S0. Round 3's M1 is round 2's M1-8m; s = noise taken out, t = points from 10 dB.)
The lab's second estimator (le) makes men worse in these conditions: level error 1.1 u against 0.87.

Reproduce: `scripts/resonance/faint/` (`prep.py`, `dump.mjs` after `scripts/resonance/edge/pitch.mjs`,
`eval.mjs run / fit / eval --round=1|2|3`). Test: `tests/resonance/soft-voice-test.js`.
