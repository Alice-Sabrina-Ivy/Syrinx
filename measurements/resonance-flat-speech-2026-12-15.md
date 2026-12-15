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

