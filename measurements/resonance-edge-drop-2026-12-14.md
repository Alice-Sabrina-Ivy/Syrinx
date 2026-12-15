# Resonance cue: sudden drops to the end of the scale (2026-12-14)

Branch `resonance-floor-drop` from `main` 1b37120. Public data only.
Pre-registration:
[resonance-edge-drop-prereg-2026-12-14.md](resonance-edge-drop-prereg-2026-12-14.md),
committed 2be5189 before any candidate ran.

**Result: STOP, twice.** None of the 24 candidates meets the target and every
guard on dev (§2). The user then chose to take E80, the one that removes the
sudden falls, to the confirmation set. There it removes 9 of 12 falls and
misses two of its bars (§6). **Shipped by user decision 2026-12-14 despite
those misses**, after the user tried it on their own microphone (§7).

## 1. The report and its cause

Repeating "test 1 2 3" at a steady pitch and resonance, the user saw the
resonance line fall to the bottom of the graph for seconds at a time.

vtln picks the warp that best explains the last ~1 s of voiced frames, within
±0.24. Its reference is a Gaussian mixture on log power, trained on
LibriSpeech. Deep valleys in the 800–5000 Hz band, which noise suppression
and some microphones produce, cost it hundreds of nats, and the cheapest warp
is then often the darkest one it may choose. That end of the range is handled
as an ordinary reading, so the restart rule follows it in ~1.5 s of voiced speech.

Shipped code, "one two three" loops:

- Clean AudioMNIST, added noise, room echo, low-pass: no sudden drops.
- A hard spectral gate: all 16 speakers tested get posts at the bottom edge.
  ffmpeg's `afftdn`, a milder denoiser: 7 of 16.
- Speech Commands, people's own microphones: 54 of 467 speakers get them.
  13 of them have sudden falls (§3's definition): 11 of 408 in the lower
  pitch group and 2 of 59 in the higher (median F0 168 and 181 Hz).

**Not shown:** that this is what happened on the user's computer. Its
microphone and processing at the time are unknown, and no speaker who fell
here was near the user's ~230 Hz.

## 2. Dev results

h / l = higher / lower pitch group, w / m = women / men. T, the guards and the
bars: pre-registration. The replica equals the real resonance worker on every
post of every dev stream (89,474 Speech Commands, 29,874 AudioMNIST, 63,600 LibriSpeech).

| cand | T | SC edge % h / l | SC exc % h / l | MNS edge % w / m | G1 shift w / m (q90) | G2 AUC | G3 response w / m (flips) | G4 SD × w / m | G5 T50 s ↑w ↑m ↓w ↓m | G6 leak w / m | G7 cover. LS w / m, SC h / l, MN w / m | fails |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S0 | 1.00 | 4.2 / 5.6 | 1.7 / 1.4 | 53.3 / 70.9 | 0.00 / 0.00 (0.00 / 0.00) | 0.991 | 1.00–1.00 / 1.00–1.00 (0 / 0) | 1.00 / 1.00 | 3.2 3.4 3.2 3.5 | 0.03 / 0.02 | 94.1 92.9 81.2 78.8 83.9 81.8 | — |
| F30 | 1.17 | 7.9 / 3.7 | 0.6 / 5.4 | 0.9 / 8.0 | 0.12 / 0.44 (0.20 / 0.89) | 0.871 | 0.85–0.92 / 0.35–0.65 (0 / 7) | 1.00 / 2.20 | 3.1 3.8 3.1 4.6 | 0.02 / 0.04 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2, G1-F, G3-F, G1-M, G3-M, G4-M, G5-upM, G5-downM |
| F35 | 0.85 | 7.0 / 2.1 | 2.4 / 2.0 | 1.8 / 7.4 | 0.08 / 0.31 (0.12 / 0.46) | 0.907 | 0.90–0.93 / 0.32–0.80 (0 / 5) | 0.98 / 1.91 | 3.4 4.5 3.5 4.6 | 0.03 / 0.02 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2, G1-M, G3-M, G4-M, G5-upM, G5-downM |
| F40 | 0.56 | 3.7 / 2.7 | 1.7 / 1.0 | 2.4 / 14.8 | 0.05 / 0.20 (0.09 / 0.26) | 0.947 | 0.94–0.96 / 0.78–0.89 (0 / 1) | 1.00 / 1.28 | 3.3 3.6 3.4 4.4 | 0.02 / 0.03 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2, G1-M, G3-M, G4-M, G5-downM |
| F45 | 0.59 | 0.9 / 3.2 | 1.9 / 1.0 | 13.8 / 39.7 | 0.03 / 0.09 (0.07 / 0.13) | 0.978 | 0.97–1.00 / 0.93–0.98 (0 / 0) | 1.03 / 0.96 | 3.3 3.4 3.3 3.7 | 0.02 / 0.02 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2 |
| H35 | 0.69 | 6.9 / 2.8 | 0.9 / 1.7 | 2.7 / 10.0 | 0.06 / 0.27 (0.09 / 0.40) | 0.925 | 0.91–0.94 / 0.47–0.82 (0 / 3) | 0.93 / 1.67 | 3.1 3.4 3.5 4.5 | 0.03 / 0.03 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2, G1-M, G3-M, G4-M, G5-downM |
| H40 | 0.58 | 1.6 / 3.1 | 2.4 / 1.0 | 3.8 / 19.3 | 0.04 / 0.15 (0.09 / 0.20) | 0.962 | 0.95–0.97 / 0.87–0.91 (0 / 0) | 0.98 / 1.04 | 3.5 3.3 3.4 4.1 | 0.04 / 0.02 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2, G1-M, G5-downM |
| Z2.5 | 0.47 | 0.6 / 2.4 | 0.7 / 1.7 | 25.3 / 7.5 | 0.03 / 0.06 (0.05 / 0.09) | 0.986 | 0.98–1.01 / 0.98–1.00 (0 / 0) | 1.06 / 0.98 | 3.5 3.4 3.4 3.6 | 0.02 / 0.02 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G4-F |
| Z3.5 | 0.80 | 3.3 / 4.7 | 2.2 / 1.3 | 15.7 / 43.1 | 0.00 / 0.01 (0.01 / 0.02) | 0.991 | 0.99–1.00 / 1.00–1.00 (0 / 0) | 1.01 / 0.98 | 3.2 3.4 3.2 3.5 | 0.03 / 0.02 | 94.1 92.9 81.2 78.8 83.9 81.8 | target |
| Z5 | 0.95 | 4.2 / 5.6 | 1.7 / 1.4 | 39.3 / 64.0 | 0.00 / 0.00 (0.00 / 0.00) | 0.991 | 1.00–1.00 / 1.00–1.00 (0 / 0) | 1.00 / 1.00 | 3.2 3.4 3.2 3.5 | 0.03 / 0.02 | 94.1 92.9 81.2 78.8 83.9 81.8 | target |
| C10 | 2.28 | 13.5 / 11.6 | 6.1 / 3.4 | 60.6 / 77.6 | 0.04 / 0.02 (0.07 / 0.07) | 0.984 | 1.02–1.07 / 1.00–1.06 (0 / 0) | 1.20 / 1.36 | 3.4 3.4 3.0 3.4 | 0.03 / 0.03 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G4-F, G4-M |
| C20 | 1.46 | 6.6 / 7.7 | 3.4 / 2.4 | 52.6 / 71.4 | 0.02 / 0.01 (0.02 / 0.04) | 0.989 | 1.01–1.03 / 0.96–1.03 (0 / 0) | 1.14 / 1.11 | 3.2 3.3 2.9 3.3 | 0.03 / 0.03 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G4-F, G4-M |
| C40 | 0.97 | 4.4 / 5.9 | 1.2 / 1.4 | 52.0 / 70.8 | 0.00 / 0.00 (0.01 / 0.00) | 0.991 | 1.00–1.00 / 0.99–1.00 (0 / 0) | 1.00 / 0.99 | 3.2 3.3 3.2 3.5 | 0.03 / 0.02 | 94.1 92.9 81.2 78.8 83.9 81.8 | target |
| E80 | 0.64 | 1.7 / 2.7 | 0.9 / 1.1 | 35.7 / 65.4 | -0.01 / 0.00 (0.01 / 0.00) | 0.992 | 0.95–1.00 / 0.97–1.03 (0 / 0) | 1.00 / 0.96 | 3.5 3.1 3.2 3.6 | 0.03 / 0.02 | 94.1 92.9 81.2 78.8 83.9 81.8 | target |
| F35+C20 | 1.28 | 8.7 / 3.1 | 4.0 / 3.2 | 2.4 / 13.8 | 0.09 / 0.32 (0.12 / 0.59) | 0.896 | 0.90–0.96 / 0.28–0.77 (0 / 4) | 1.00 / 2.12 | 3.3 3.9 3.2 4.6 | 0.03 / 0.04 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2, G1-M, G3-M, G4-M, G5-upM, G5-downM |
| F40+C20 | 0.83 | 5.2 / 3.0 | 1.8 / 2.3 | 6.1 / 21.8 | 0.05 / 0.19 (0.08 / 0.29) | 0.932 | 0.94–0.98 / 0.53–0.91 (0 / 2) | 1.04 / 1.64 | 3.3 3.5 3.1 3.9 | 0.02 / 0.04 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2, G1-M, G3-M, G4-M, G5-downM |
| F35+Z3.5 | 0.82 | 7.5 / 1.9 | 2.1 / 2.1 | 0.6 / 1.6 | 0.08 / 0.32 (0.13 / 0.47) | 0.908 | 0.89–0.93 / 0.31–0.81 (0 / 5) | 0.98 / 1.88 | 3.4 3.5 3.5 4.6 | 0.02 / 0.03 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2, G1-M, G3-M, G4-M, G5-downM |
| F40+Z3.5 | 0.59 | 4.2 / 2.4 | 2.0 / 1.1 | 0.0 / 6.0 | 0.05 / 0.20 (0.09 / 0.27) | 0.946 | 0.94–0.95 / 0.53–0.88 (0 / 2) | 1.01 / 1.40 | 3.3 3.6 3.6 4.4 | 0.03 / 0.03 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2, G5-downF, G1-M, G3-M, G4-M, G5-downM |
| Z3.5+C20 | 1.18 | 4.7 / 6.7 | 2.8 / 2.3 | 40.7 / 45.5 | 0.02 / 0.02 (0.02 / 0.04) | 0.989 | 1.01–1.02 / 0.99–1.02 (0 / 0) | 1.15 / 1.07 | 3.2 3.4 2.9 3.3 | 0.03 / 0.03 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G4-F, G4-M |
| F35+E80 | 0.72 | 3.8 / 0.5 | 3.1 / 1.9 | 0.0 / 0.0 | 0.07 / 0.29 (0.12 / 0.40) | 0.937 | 0.87–0.93 / 0.40–0.83 (0 / 3) | 0.98 / 1.45 | 3.5 3.7 3.5 4.7 | 0.03 / 0.03 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2, G1-M, G3-M, G4-M, G5-downM |
| F40+E80 | 0.27 | 0.0 / 1.0 | 0.8 / 1.1 | 0.0 / 7.2 | 0.04 / 0.18 (0.09 / 0.24) | 0.959 | 0.90–0.95 / 0.44–0.91 (0 / 2) | 1.00 / 0.93 | 3.5 3.6 3.4 4.4 | 0.02 / 0.03 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2, G1-M, G3-M, G5-downM |
| Z3.5+E80 | 0.47 | 0.2 / 2.3 | 2.0 / 1.0 | 4.5 / 26.4 | -0.00 / 0.01 (0.01 / 0.02) | 0.992 | 0.96–1.00 / 0.97–1.03 (0 / 0) | 1.01 / 0.95 | 3.6 3.0 3.2 3.6 | 0.03 / 0.02 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G5-upF |
| C20+E80 | 1.15 | 2.0 / 3.4 | 4.5 / 2.6 | 22.0 / 58.6 | 0.01 / 0.01 (0.02 / 0.04) | 0.990 | 0.97–1.01 / 0.96–1.03 (0 / 0) | 1.14 / 1.00 | 3.4 3.0 2.9 3.5 | 0.03 / 0.03 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G4-F |
| F40+C20+E80 | 0.63 | 0.5 / 1.2 | 3.1 / 2.0 | 0.0 / 4.7 | 0.05 / 0.15 (0.08 / 0.22) | 0.957 | 0.91–0.98 / 0.48–0.93 (0 / 2) | 1.04 / 1.17 | 3.5 3.2 3.1 4.4 | 0.02 / 0.03 | 94.1 92.9 81.2 78.8 83.9 81.8 | target, G2, G1-M, G3-M, G4-M, G5-downM |
| F40+Z3.5+E80 | 0.25 | 0.0 / 0.9 | 1.0 / 0.9 | 0.0 / 0.0 | 0.04 / 0.19 (0.09 / 0.25) | 0.959 | 0.90–0.95 / 0.47–0.91 (0 / 2) | 1.01 / 0.94 | 3.5 3.6 3.6 4.4 | 0.03 / 0.03 | 94.1 92.9 81.2 78.8 83.9 81.8 | G2, G5-downF, G1-M, G3-M, G5-downM |

- **Floors (F, H)** clear the suppressed streams but pull clean men's voices
  toward brighter (+0.09 to +0.44 u), shrink their formant response and lower
  the men–women separation. The model was trained without a floor; using
  one would need a retrained model and new bands.
- **Frame cap (C)** makes things worse: it adds jitter and edge readings.
- **z cap (Z)** is nearly neutral on clean speech. Z2.5 misses twice:
  women's steadiness (SD × 1.06, bar 1.05) and the lower group's excursions
  (1.7 vs 1.4 %).
- **E80** passes every guard. It misses the target (T 0.64, bar 0.50):
  readings held at the edge by suppression persist, so it lets them through.
- **Z3.5+E80** meets T (0.47) but not "every ratio ≤ 0.80" (the higher
  group's excursions are 2.0 vs 1.7 %, men's ratio 0.72), and misses G5
  for women up by 0.1 s (3.6 s, bar 3.5).

## 3. Exploratory: sudden falls (after the dev results, not pre-registered)

A fall = the first post at the bottom clamp after a post above −0.6 u within
2 s (`drops.mjs`). Dev streams; SC = Speech Commands, MNS = suppressed AudioMNIST.

| | SC falls (speakers) | SC speakers with any bottom post | MNS falls | MNS streams with any bottom post |
|---|---|---|---|---|
| S0 (shipped) | 31 (8 of 233) | 26 | 0 | 40 of 48 |
| E80 | 0 | 7 | 0 | 29 |
| Z3.5+E80 | 1 (1) | 6 | 2 | 10 |
| Z2.5 | 10 (3) | 10 | 0 | 0 |
| F40+Z3.5+E80 | 3 (2) | 3 | 0 | 0 |

So the reported symptom and the pre-registered target are not the same thing:
T weighs readings that sit at the edge all the time as much as sudden falls.
E80 removes the falls and leaves the steady ones.

## 4. Limits

- Looped isolated words, not "test 1 2 3" as spoken; no recording from the
  user's microphone. 29 higher-pitched Speech Commands speakers on dev, of
  whom one or two decide the group's excursion figure.

## 5. Reproduce

`scripts/resonance/edge/`: `prep.py` (streams), `ls.mjs` (after
`faster-prep.py` and `faster-streams.mjs`), `all.sh` (pitch worker, then every
candidate, with `--worker` for the parity check), `eval.mjs`, `drops.mjs`.
Outputs go to `--root`, outside the repository.

## 6. Confirmation: E80 (one run)

Plan: [resonance-edge-drop-confirm-prereg-2026-12-14.md](resonance-edge-drop-confirm-prereg-2026-12-14.md),
committed 7ec2911 first. The replica with S0 equals the real worker on all
187,918 posts.

| cand | T | SC edge % h / l | SC exc % h / l | MNS edge % w / m | G1 shift w / m (q90) | G2 AUC | G3 response w / m (flips) | G4 SD × w / m | G5 T50 s ↑w ↑m ↓w ↓m | G6 leak w / m | G7 cover. LS w / m, SC h / l, MN w / m | fails |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S0 | 1.00 | 5.1 / 7.6 | 1.1 / 1.3 | 54.7 / 77.1 | 0.00 / 0.00 (0.00 / 0.00) | 0.996 | 1.00–1.00 / 1.00–1.00 (0 / 0) | 1.00 / 1.00 | 3.4 3.3 3.6 3.7 | 0.03 / 0.03 | 94.2 93.3 76.9 79.5 84.1 82.8 | — |
| E80 | 0.76 | 0.7 / 3.8 | 1.7 / 1.2 | 35.2 / 65.4 | 0.00 / -0.00 (0.00 / 0.00) | 0.996 | 0.99–1.00 / 0.92–0.99 (0 / 0) | 1.00 / 1.00 | 3.4 3.1 3.5 4.8 | 0.03 / 0.03 | 94.2 93.3 76.9 79.5 84.1 82.8 | target, G5-downM |

("target" in the last column is the first plan's T, reported here without a bar.)

| check | S0 | E80 | bar | |
|---|---|---|---|---|
| P1 sudden falls, Speech Commands | 12 (5 of 234 speakers) | 3 (3) | ≤ 25 % of S0 | pass, exactly on the bar |
| P2 edge %, higher / lower group | 5.1 / 7.6 | 0.7 / 3.8 | ≤ S0 | pass |
| P2 excursions, higher group | 1.11 % | 1.70 % | ≤ S0 + 0.5 | **miss** |
| P2 excursions, lower group | 1.33 % | 1.16 % | ≤ S0 + 0.5 | pass |
| P2 suppressed, edge %, women / men | 54.7 / 77.1 | 35.2 / 65.4 | ≤ S0 | pass |
| P2 suppressed, falls, women / men | 6 / 5 | 1 / 0 | ≤ S0 + 1 | pass |
| G1–G4, G6, G7 | | | first plan | pass |
| G5 T50, men down | 3.7 s | 4.8 s | ≤ 4.0 s | **miss** |
| G5 the other three | 3.4 / 3.3 / 3.6 s | 3.4 / 3.1 / 3.5 s | ≤ S0 + 0.3 | pass |
| G8 CPU, ms per audio s | 10.99 | 10.94 | ≤ 1.10 × | pass (0.996) |

- **The excursion miss is one speaker** (7e7ca854). Shipped, they are held at
  the bottom for most of the stream, which counts as steady. With E80 they
  read 0.83 u and leave it 34 % of the time.
- **The G5 miss is a real cost.** A man's voice moved 12 % darker often ends at
  or near the end of the scale. E80 waits until 80 % of the last 5 s of voiced
  time agrees, so the line arrives later (up to 5 s later in one of 20 events).
  Voices that stay inside the scale are not slowed.

**In the built app** (headless Chrome, 110 s each; two dev speakers with many
falls; samples every 0.5 s once the readout is full, header "beyond the scale"):
one goes from 97 of 192 samples in 13 episodes to 0, the other from 165 of
188 to 21 of 189.

On the private session recordings E80 removed every sudden fall to the bottom
and most leaps to the top. Results on the private session recordings are kept
outside this repository.

## 7. Decision and what shipped

The user ran the live version and E80 side by side on their webcam (Logitech
C910, Firefox), repeating "testing 1 2 3" in one voice, and called E80 an
upgrade with room for improvement (2026-12-14). By eye, one 15 s window, no
numbers; results on the user's own voice are kept outside this repository.

- `EDGE_RULE` in `resonanceCue.js`, on by default; `edgeRule: null` is the cue
  before. The other candidates' options were removed from `vtln.js` (`git
  checkout 5ddfa5f` to run them).
- The shipped worker equals the confirmed E80 on all 187,918 confirmation posts.
- Test: `tests/resonance/edge-rule-test.js`.
- Not covered: the Resonance lab tab's own vtln readout, which still counts
  every bin. Harnesses that replay logged bins without `createResonanceCue`
  (`faster-eval.mjs`, the `switch-*` and `mobile/skeptic` replays) do not apply
  the rule either.

**Open:** most large jumps that remain (≥ 0.8 u between two posts) come with a
restart of the readout. A next round should look at the restart rule together
with the edge rule, on fresh speakers.

**Follow-up, the same day:** the restart rule was removed
([resonance-restart-removal-2026-12-14.md](resonance-restart-removal-2026-12-14.md)).
The T50 figures above include it.
