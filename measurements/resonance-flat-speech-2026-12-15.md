# Resonance cue: flat-pitched speech is taken for a held note — 2026-12-15

Plan: `resonance-flat-speech-prereg-2026-12-15.md`. Scripts: `scripts/resonance/flat/`.

## Dev (40 LibriSpeech dev-clean readers × 3 versions; 57 PVQD speakers, 91 holds)

θ by the plan's rule: S2 3.9, S5 3.8, D2 5.6, D5 5.3 dB.

```
S in holds, dB: women median 2.54 q95 3.51 q98 3.69 | men 2.70 3.70 3.82
S in mono speech: q02 5.21 q10 5.99 median 7.21
S in nat speech: q02 5.22 q10 6.03 median 7.25
D in holds, dB: women median 3.29 q95 4.68 q98 4.92 | men 3.40 5.22 5.55
D in mono speech: q02 6.98 q10 8.03 median 9.65
D in nat speech: q02 7.03 q10 8.13 median 9.75
theta {"S2":3.9,"S5":3.8,"D2":5.6,"D5":5.3}

flat speech: share of voiced time ignored, % (mean) | longest ignored stretch, voiced s (median)
S0   nat F 2.6 | 0.2      nat M 3.3 | 0.2      q F 14.3 | 1.4       q M 15.9 | 1.4       mono F 18.4 | 1.4    mono M 19.6 | 1.8   
P10  nat F 1.5 | 0.2      nat M 2.5 | 0.2      q F 7.8 | 1.0        q M 7.5 | 0.6        mono F 17.7 | 1.4    mono M 19.1 | 1.8   
P07  nat F 1.5 | 0.2      nat M 2.5 | 0.2      q F 4.3 | 0.5        q M 4.6 | 0.3        mono F 17.2 | 1.3    mono M 19.0 | 1.8   
P05  nat F 1.5 | 0.2      nat M 2.5 | 0.2      q F 2.4 | 0.3        q M 2.8 | 0.2        mono F 16.5 | 1.3    mono M 18.7 | 1.8   
L2   nat F 1.5 | 0.2      nat M 2.5 | 0.2      q F 2.5 | 0.2        q M 3.3 | 0.2        mono F 2.7 | 0.2     mono M 3.9 | 0.2    
S2   nat F 1.5 | 0.2      nat M 2.5 | 0.2      q F 1.3 | 0.2        q M 2.1 | 0.2        mono F 1.4 | 0.2     mono M 2.2 | 0.2    
S5   nat F 1.5 | 0.2      nat M 2.5 | 0.2      q F 1.3 | 0.2        q M 2.1 | 0.2        mono F 1.4 | 0.2     mono M 2.2 | 0.2    
D2   nat F 1.5 | 0.2      nat M 2.5 | 0.2      q F 1.3 | 0.2        q M 2.1 | 0.2        mono F 1.4 | 0.2     mono M 2.2 | 0.2    
D5   nat F 1.5 | 0.2      nat M 2.5 | 0.2      q F 1.3 | 0.2        q M 2.1 | 0.2        mono F 1.4 | 0.2     mono M 2.2 | 0.2    

holds: share of bins > 1 s in that are ignored, % ; |change of the line over a hold| q50 / q90, u
S0   hold clean F 100.0 ; 0.01 / 0.09 (n 65)        hold clean M 100.0 ; 0.01 / 0.09 (n 26)        hold n15 F 99.4 ; 0.00 / 0.07 (n 65)           hold n15 M 99.8 ; 0.00 / 0.54 (n 26)          
P10  hold clean F 99.5 ; 0.01 / 0.10 (n 65)         hold clean M 89.2 ; 0.02 / 0.15 (n 26)         hold n15 F 98.8 ; 0.00 / 0.07 (n 65)           hold n15 M 88.2 ; 0.05 / 0.71 (n 26)          
P07  hold clean F 99.2 ; 0.02 / 0.10 (n 65)         hold clean M 83.5 ; 0.06 / 0.21 (n 26)         hold n15 F 98.6 ; 0.02 / 0.09 (n 65)           hold n15 M 82.1 ; 0.06 / 0.71 (n 26)          
P05  hold clean F 98.1 ; 0.03 / 0.16 (n 65)         hold clean M 77.1 ; 0.07 / 0.27 (n 26)         hold n15 F 97.5 ; 0.03 / 0.14 (n 65)           hold n15 M 75.9 ; 0.11 / 0.73 (n 26)          
L2   hold clean F 72.5 ; 0.11 / 0.29 (n 65)         hold clean M 68.3 ; 0.15 / 0.36 (n 26)         hold n15 F 69.0 ; 0.09 / 0.27 (n 65)           hold n15 M 65.1 ; 0.22 / 0.78 (n 26)          
S2   hold clean F 99.9 ; 0.00 / 0.07 (n 65)         hold clean M 100.0 ; 0.01 / 0.10 (n 26)        hold n15 F 99.3 ; 0.00 / 0.07 (n 65)           hold n15 M 99.8 ; 0.00 / 0.20 (n 26)          
S5   hold clean F 99.8 ; 0.00 / 0.08 (n 65)         hold clean M 100.0 ; 0.01 / 0.10 (n 26)        hold n15 F 99.2 ; 0.00 / 0.07 (n 65)           hold n15 M 98.8 ; 0.00 / 0.24 (n 26)          
D2   hold clean F 100.0 ; 0.00 / 0.07 (n 65)        hold clean M 100.0 ; 0.01 / 0.09 (n 26)        hold n15 F 99.4 ; 0.00 / 0.07 (n 65)           hold n15 M 99.8 ; 0.00 / 0.20 (n 26)          
D5   hold clean F 99.9 ; 0.00 / 0.07 (n 65)         hold clean M 100.0 ; 0.01 / 0.09 (n 26)        hold n15 F 99.2 ; 0.00 / 0.09 (n 65)           hold n15 M 96.0 ; 0.02 / 0.30 (n 26)          

readings: nat |median - S0's| q50 / q90, jumps >= 0.8 u ; flat |median - natural S0 median| q50
S0   F: nat 0.00 / 0.00, jumps 1 ; q 0.05 mono 0.05 (jumps 0 0)  M: nat 0.00 / 0.00, jumps 0 ; q 0.03 mono 0.04 (jumps 1 1)
P10  F: nat 0.00 / 0.01, jumps 1 ; q 0.05 mono 0.05 (jumps 1 0)  M: nat 0.00 / 0.00, jumps 0 ; q 0.03 mono 0.04 (jumps 2 1)
P07  F: nat 0.00 / 0.01, jumps 1 ; q 0.05 mono 0.05 (jumps 1 0)  M: nat 0.00 / 0.00, jumps 0 ; q 0.03 mono 0.04 (jumps 2 1)
P05  F: nat 0.00 / 0.01, jumps 1 ; q 0.05 mono 0.05 (jumps 1 0)  M: nat 0.00 / 0.00, jumps 0 ; q 0.03 mono 0.04 (jumps 2 1)
L2   F: nat 0.00 / 0.01, jumps 1 ; q 0.05 mono 0.04 (jumps 1 1)  M: nat 0.00 / 0.00, jumps 0 ; q 0.02 mono 0.03 (jumps 2 0)
S2   F: nat 0.00 / 0.01, jumps 1 ; q 0.05 mono 0.04 (jumps 1 1)  M: nat 0.00 / 0.00, jumps 0 ; q 0.03 mono 0.03 (jumps 2 0)
S5   F: nat 0.00 / 0.01, jumps 1 ; q 0.05 mono 0.04 (jumps 1 1)  M: nat 0.00 / 0.00, jumps 0 ; q 0.03 mono 0.03 (jumps 2 0)
D2   F: nat 0.00 / 0.01, jumps 1 ; q 0.05 mono 0.04 (jumps 1 1)  M: nat 0.00 / 0.00, jumps 0 ; q 0.03 mono 0.03 (jumps 2 0)
D5   F: nat 0.00 / 0.01, jumps 1 ; q 0.05 mono 0.04 (jumps 1 1)  M: nat 0.00 / 0.00, jumps 0 ; q 0.03 mono 0.03 (jumps 2 0)

bars 1-6
S0   1:MISS 2:ok 3:ok 4:ok 5:ok 6:ok  worst flat ignored 19.6%
P10  1:MISS 2:MISS 3:MISS 4:MISS 5:ok 6:ok  worst flat ignored 19.1%
P07  1:MISS 2:MISS 3:MISS 4:MISS 5:ok 6:ok  worst flat ignored 19.0%
P05  1:MISS 2:MISS 3:MISS 4:MISS 5:ok 6:ok  worst flat ignored 18.7%
L2   1:ok 2:MISS 3:MISS 4:MISS 5:ok 6:ok  worst flat ignored 3.9%
S2   1:ok 2:ok 3:ok 4:ok 5:ok 6:ok  worst flat ignored 2.2%
S5   1:ok 2:ok 3:ok 4:ok 5:ok 6:ok  worst flat ignored 2.2%
D2   1:ok 2:ok 3:ok 4:ok 5:ok 6:ok  worst flat ignored 2.2%
D5   1:ok 2:ok 3:ok 4:ok 5:ok 6:ok  worst flat ignored 2.2%
```

- A held vowel's spectrum moves ≤ 3.9 dB (98 % of the time); speech moves ≥ 5.2 dB
  (98 % of the time), on one single pitch as much as on the natural one. The two
  hardly overlap.
- A stricter pitch test (P10–P05) or a longer one (L2) cannot separate them: people
  hold a vowel less steadily than that, men above all, so holds leak in.
- **Choice: S2.** S2, S5, D2 and D5 pass bars 1–6 and tie exactly (2.1646 % ignored).
  The plan has no tie-break. Chosen before any confirmation result: S over D (no pairs of
  frames 100 ms apart needed), 2 % over 5 % (the one that ignores more of the holds).

## Confirmation (40 LibriSpeech test-clean readers × 3 versions; 57 other PVQD speakers, 91 holds; run once)

```
flat speech: share of voiced time ignored, % (mean) | longest ignored stretch, voiced s (median)
S0   nat F 3.3 | 0.3      nat M 3.0 | 0.2      q F 17.8 | 1.5       q M 8.5 | 0.8        mono F 22.4 | 2.3    mono M 12.5 | 1.1   
S2   nat F 1.7 | 0.2      nat M 2.5 | 0.2      q F 1.6 | 0.2        q M 2.1 | 0.2        mono F 1.6 | 0.2     mono M 2.1 | 0.2    

holds: share of bins > 1 s in that are ignored, % ; |change of the line over a hold| q50 / q90, u
S0   hold clean F 99.9 ; 0.01 / 0.10 (n 63)         hold clean M 99.4 ; 0.01 / 0.09 (n 28)         hold n15 F 98.4 ; 0.00 / 0.10 (n 63)           hold n15 M 99.3 ; 0.00 / 0.21 (n 28)          
S2   hold clean F 99.6 ; 0.00 / 0.10 (n 63)         hold clean M 99.1 ; 0.03 / 0.09 (n 28)         hold n15 F 98.4 ; 0.00 / 0.10 (n 63)           hold n15 M 99.3 ; 0.00 / 0.21 (n 28)          

readings: nat |median - S0's| q50 / q90, jumps >= 0.8 u ; flat |median - natural S0 median| q50
S0   F: nat 0.00 / 0.00, jumps 0 ; q 0.04 mono 0.03 (jumps 1 0)  M: nat 0.00 / 0.00, jumps 1 ; q 0.02 mono 0.03 (jumps 1 1)
S2   F: nat 0.00 / 0.01, jumps 0 ; q 0.03 mono 0.04 (jumps 1 0)  M: nat 0.00 / 0.00, jumps 1 ; q 0.01 mono 0.02 (jumps 2 2)

bars 1-6
S0   1:MISS 2:ok 3:ok 4:ok 5:ok 6:ok  worst flat ignored 22.3843%
S2   1:ok 2:ok 3:ok 4:ok 5:ok 6:ok  worst flat ignored 2.1142%
```

| bar | result |
|---|---|
| 1 flat speech counts (≤ half of S0, ≤ 10 %) | pass: at worst 22.4 → 2.1 % |
| 2 held notes still ignored (≥ S0 − 3 points) | pass: 99.6 / 99.1 % (S0 99.9 / 99.4, women / men) |
| 3 the line survives a hold (q90 ≤ S0 + 0.05 u) | pass: 0.10 / 0.09 u (S0 the same) |
| 4 holds in noise (≥ S0 − 10 points) | pass: 98.4 / 99.3 % (S0 the same) |
| 5 ordinary reading unchanged | pass: q90 of the change 0.01 / 0.00 u, jumps equal |
| 6 the added readings are right | pass |
| 7 CPU ≤ 1.03 × | pass: 1.012 × (18.84 → 19.07 ms per audio s, Node, 7 interleaved runs, range 16.4–20.9) |

## Readers no study has used

The plan took its readers from dev-clean and test-clean. Both had been used before,
test-clean also (with flattened pitch) by the study that set the shipped held-note rule
(`perceived-voice-gate-2026-10-07.md`). So bars 1, 5 and 6 are repeated once, with S2 as
it ships, on 20 women and 20 men of train-clean-100 that no study here has used (the
lowest free ids; women 2092–3983, men 2911–4397). Written before the run.

All three pass. Share ignored, women / men: a quarter of the pitch range 17.2 / 11.6 → 1.5 /
1.9 %, one single pitch 21.2 / 13.5 → 1.5 / 1.8 %, natural 2.9 / 3.4 → 1.6 / 2.7 %. Natural
reading moves ≤ 0.01 u (q90), jumps 0 / 9 as before. Flat versions against natural: 0.05 /
0.02 u and 0.02 / 0.03 u (S0 0.06 / 0.02 and 0.03 / 0.03); men's jumps 5 → 6 and 9 → 10.

## What ships

- `src/resonance/spectralMovement.js` (new): the movement measure, `MOVING_DB` 3.9.
- `utterance-gate.js`: option `moving`; null (the default, and the "Likely heard as"
  panel) = pitch alone, as before.
- `resonanceCue.js`: `movingDb` (null = the rule before), `noteBand`, `noteChunk(ct, audioS)`.
- `vtln.js`: option `onBand`, the envelope it already computes. `resonance-worker.js`
  connects them and counts the engine's audio in whole samples (a running sum of
  seconds drifted and moved 20 of 68 193 posts by one frame at the window's edge).

The real worker equals the tested version on 68 193 / 68 193 posts of the
confirmation streams. The test `tests/resonance/flat-speech-test.js` drives it with a buzz on
one pitch: one vowel held is ignored, changing vowels count.

Noise without a voice (six Speech Commands background clips, two synthetic hums): the
same as before in every clip. The voice gate and the notch keep it out, not this rule.

## Limits

- This stops flat speech from being ignored. It does not change what the
  estimator reads from it, so it is no fix for wrong readings on some microphones
  (`resonance-edge-drop-2026-12-14.md`). On the confirmation's flat versions, jumps
  ≥ 0.8 u went from 1 to 2 in each version for men (20 streams each) and stayed at 1 and 0
  for women.
- Singing one note on changing words now counts as speech; one held vowel does not.
- Once a vowel has been held, the cue still waits for a break in the voice before
  it counts again, as before.
- The "Likely heard as" panel still ignores flat speech. Its constants were fitted on the
  windows that rule lets through, so a change there needs its own study.
- Study harnesses that drive the cue without `noteBand` (gating, start-reference,
  mobile, switch-asymmetry, pitch-only session) run the rule before this one.

Results on the private session recordings are kept outside this repository.
