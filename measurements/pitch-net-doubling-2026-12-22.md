# Evenly doubled voice: three fine-tuned networks (2026-12-22)

Plan: [pitch-net-prereg-2026-12-21.md](pitch-net-prereg-2026-12-21.md), amendments 9-11. The networks they start from: [pitch-net-2026-12-21.md](pitch-net-2026-12-21.md). All data here are development data; **the closed confirmation sets were not opened**.

**The question.** In voice that is doubled evenly and for long (every second pulse weaker, both of them real closures) the final network of the pitch study shows half the rate, for seconds. Its training sound held even strong pulses only as slow voice. New training sound (`even.py`) shows it the same strong pulses with and without a second pulse between them.

## Result

- **By the plan's rule none of the three candidates can be chosen, so the final network stays.** All three candidates the plan allows are used up.
- **Yet in all three the fault falls to about a third.** Real, evenly doubled held vowels are shown at half the rate in 11 % (women) and 9 % (men) of the frames with candidate 1, instead of 31 and 29 % (n 13,996 and 8,554 frames, 140 and 90 persons; today's worker 65 and 49 %). In the second creak maker, which no training uses, right goes from 62 to 93 % (women) and from 84 to 94 % (men).
- **It is better, not cured.** Candidate 1 misses 3 of the 18 limits of the cure, all of them the share of half in women: R1 11.0 % (limit 10), clear parts of sequences 16.9 % (15), held doubled notes 22.4 % (15).
- **What blocks it is the opposite error.** In ordinary held vowels of men 1.7 % of the frames are shown at *twice* the rate (limit 1; final network .2): two persons of 117. With it go two of 41 blocking guards, one single voice (there the reference is wrong) and four cells of simulated creak.
- **Slow voice stays slow.** Even notes at 40-65 pulses a second are right in 99.9 / 99.8 % (women / men), deep ones at 65-95 in 100 / 100 %, real speech with every second cycle taken out in 99.0 / 98.7 %, never more than .3 % at twice the rate; in the slow parts of sequences 96.9 / 97.3 % with 1.6 / .4 % at twice (final 1.5 / 1.3).
- **Best of the three: candidate 1.** Whether a network that mends this much may break those limits is a decision the rule does not make; it says no.

## The candidates

| | final network | candidate 1 | candidate 2 | candidate 3 |
|---|---|---|---|---|
| starts from | | final | network A | final |
| new : old shards, steps, highest rate | | 1,070 : 1,600, 6,000, 4e-4 | the same | 1,340 : 1,600, 12,000, 2e-4 (270 extra shards of high pairs, amendment 11) |
| decoder, chosen by the plan's procedure | j6-l6-v2.5-o.5-p.5-veto | j12-l6-v2.5-o0-p.5-veto | j24-l6-v2.5-o.5-p.5-veto | j6-l6-v2.5-o.5-p.5-veto |
| **D** (right minus half in even doubled voice), women; men | 46.3; 53.3 | **78.4; 78.0** | 74.9; 79.5 | 78.7; 76.1 |
| the lower one against the final network (paired 90 %) | | +31.7 (+24.4 to +35.7) | +28.6 (+24.0 to +33.1) | +29.8 (+22.5 to +35.4) |
| the same against network A, the best before | | +28.7 (+21.7 to +32.6) | +25.7 (+21.8 to +29.5) | +26.9 (+19.6 to +32.5) |
| limits of the cure missed, of 18 | 16 | 3 | 3 | 4 |
| limits of what must not break missed, of 24 | 0 | 2 | 2 | 2 |
| blocking guards missed, of 41; single voices past the limit | 0; 0 | 2; 1 | 4; 1 | 3; 1 |
| creak cells clearly lower than the final network's | | 4 | 3 | 3 |
| selection score; against the final network | 69.3 | 70.6; +1.3 (+.3 to +2.4) | 70.6; +1.3 (+.2 to +2.4) | 71.2; +1.9 (+.9 to +3.0) |
| drops, number of the choice | 14.3 | 8.5 | 12.3 | 10.9 |

The limits missed: R1, S3 clear and S4 clear, half, women (all three candidates), S3 clear, half, men (candidate 3: 12.2, limit 12); R2 of men, right 97.2 / 97.2 / 96.3 (limit 97.8) and twice 1.7 / 1.7 / 2.6 (limit 1).

Candidate 3 was meant to mend the high voices and did not: in R1 women at 260-330 closures a second stay at 23 % half (candidate 1: 22), only above 330 it falls from 43 to 28 % (512 frames, 15 persons). Its extra single pairs in running speech did not mend the ordinary vowels either: five men's vowels are now partly doubled instead of two.

## Doubled voice and its counter-examples

Right / half / twice in % (sudden drops and leaps a minute), women; men. Without the voice detector's decision.

| cell | n frames, persons | worker | final | **candidate 1** | candidate 2 | candidate 3 |
|---|---|---|---|---|---|---|
| R1 even doubled vowels | 13,996, 140; 8,554, 90 | 34 / 65 / 0 (85); 45 / 49 / 0.5 (76) | 68 / 31 / 0 (26); 71 / 29 / 0.1 (25) | 89 / 11 / 0 (5.1); 91 / 9.0 / 0.1 (6.3) | 87 / 13 / 0 (8.1); 91 / 8.1 / 0.4 (4.9) | 89 / 11 / 0 (6.0); 89 / 9.3 / 1.6 (9.1) |
| R1 under 130 a second | 490, 16; 2,723, 40 | 36 / 63 / 0 (171); 45 / 42 / 0.7 (106) | 82 / 18 / 0 (24); 73 / 27 / 0.3 (26) | 98 / 1.6 / 0 (0); 96 / 4.1 / 0.4 (4.4) | 97 / 2.7 / 0 (0); 93 / 5.8 / 1.0 (4.4) | 98 / 1.6 / 0 (0); 95 / 5.0 / 0.3 (2.2) |
| R3 regular doubling | 995, 5; 256, 4 | 24 / 68 / 0.8 (217); 43 / 35 / 0 (117) | 89 / 9.9 / 0 (42); 92 / 7.6 / 0 (0) | 94 / 4.9 / 0 (18); 88 / 11 / 0 (0) | 93 / 5.9 / 0 (24); 86 / 14 / 0 (0) | 94 / 5.1 / 0 (18); 87 / 13 / 0 (23) |
| S1 own source, clear | 21,531, 20; 19,893, 20 | 34 / 61 / 0.2 (173); 52 / 32 / 0.2 (121) | 74 / 25 / 0.1 (50); 82 / 17 / 0.1 (39) | 92 / 7.0 / 0.1 (11); 92 / 6.9 / 0.1 (12) | 91 / 7.7 / 0.1 (13); 92 / 6.9 / 0.1 (14) | 92 / 6.8 / 0.1 (15); 92 / 7.6 / 0.1 (16) |
| S2 own source, hard | 7,860, 20; 8,201, 20 | 16 / 77 / 0.3 (301); 27 / 46 / 0.2 (222) | 61 / 37 / 0.2 (102); 61 / 37 / 0.1 (84) | 84 / 14 / 0.2 (34); 75 / 24 / 0.1 (48) | 82 / 16 / 0.2 (40); 76 / 23 / 0.2 (49) | 84 / 15 / 0.2 (41); 72 / 26 / 0.1 (51) |
| S3 clear part | 13,113, 20; 12,110, 20 | 29 / 65 / 0 (89); 44 / 39 / 0.1 (69) | 49 / 50 / 0 (32); 60 / 39 / 0 (28) | 82 / 17 / 0 (14); 87 / 12 / 0.1 (4.0) | 82 / 17 / 0.1 (11); 88 / 10 / 0.1 (5.0) | 82 / 17 / 0.1 (14); 87 / 12 / 0.1 (9.4) |
| S3 clear, first .5 s after slow | 2,247, 20; 1,976, 20 | 30 / 64 / 0 (85); 45 / 34 / 0 (61) | 34 / 64 / 0 (40); 52 / 46 / 0 (33) | 53 / 45 / 0 (24); 69 / 29 / 0 (9.1) | 54 / 44 / 0 (16); 73 / 25 / 0 (12) | 53 / 45 / 0 (35); 69 / 29 / 0 (15) |
| S3 hard part | 6,559, 20; 7,923, 20 | 5.7 / 87 / 0 (78); 19 / 54 / 0.6 (98) | 11 / 88 / 0 (19); 11 / 88 / 0 (39) | 58 / 41 / 0.2 (22); 49 / 50 / 0 (21) | 60 / 39 / 0 (32); 57 / 42 / 0 (15) | 57 / 42 / 0.2 (31); 48 / 51 / 0 (27) |
| S4 held doubled notes, clear | 36,981, 20; 33,132, 20 | 11 / 88 / 0 (3.4); 26 / 51 / 0 (12) | 19 / 80 / 0 (1.0); 31 / 68 / 0 (4.7) | 78 / 22 / 0 (0.5); 93 / 3.5 / 2.0 (0.2) | 73 / 27 / 0 (0.3); 94 / 4.3 / 1.2 (0.2) | 80 / 20 / 0 (1.0); 94 / 2.6 / 2.0 (0.4) |
| S4 held doubled notes, hard | 17,966, 20; 17,556, 20 | 0 / 99.5 / 0 (0); 2.5 / 51 / 0 (2.4) | 0 / 99.6 / 0 (0); 1.8 / 98 / 0 (1.0) | 37 / 63 / 0 (1.0); 46 / 54 / 0 (2.1) | 30 / 70 / 0 (1.0); 49 / 51 / 0 (0.3) | 35 / 65 / 0 (1.0); 49 / 51 / 0 (1.7) |
| R2 ordinary vowels | 13,552, 118; 13,100, 117 | 98 / 0.1 / 0.1 (0.9); 98 / 0 / 0.1 (0.5) | 98 / 0 / 0.3 (0); 99 / 0 / 0.2 (0) | 98 / 0 / 0.3 (0); 97 / 0 / 1.7 (0) | 98 / 0 / 0.3 (0); 97 / 0 / 1.7 (0) | 98 / 0 / 0.3 (0.4); 96 / 0 / 2.6 (0.5) |
| R3 ordinary | 20,818, 5; 20,120, 4 | 92 / 1.5 / 0.4 (12); 93 / 0 / 0.1 (1.8) | 94 / 0 / 1.1 (0.6); 97 / 0.1 / 0.1 (0.3) | 94 / 0 / 1.0 (0.3); 97 / 0.1 / 0 (0.3) | 94 / 0 / 1.0 (0.3); 96 / 0.1 / 0 (0.6) | 95 / 0 / 1.0 (0.3); 97 / 0.1 / 0.1 (0.3) |
| S0 untouched voice | 18,288, 20; 17,198, 20 | 97 / 0.3 / 0.1 (5.9); 97 / 0 / 0.1 (3.1) | 99 / 0 / 0.2 (0); 99.3 / 0 / 0.1 (0) | 99 / 0 / 0.2 (0); 99.2 / 0 / 0.1 (0) | 99 / 0 / 0.2 (0); 99.2 / 0 / 0.1 (0) | 99 / 0 / 0.2 (0); 99.3 / 0 / 0.1 (0) |
| S3 ordinary part | 12,067, 20; 12,391, 20 | 96 / 0.4 / 0.1 (10); 96 / 0.1 / 0.1 (1.9) | 98 / 0.2 / 0.1 (0.5); 99 / 0.3 / 0 (0.5) | 98 / 0.1 / 0.1 (0); 99 / 0.2 / 0 (0) | 98 / 0.1 / 0.1 (0); 99 / 0.2 / 0 (0) | 98 / 0.1 / 0.1 (0); 99 / 0.2 / 0 (0.5) |
| S3 slow part | 14,027, 20; 11,084, 20 | 91 / 0 / 0.2 (14); 62 / 0 / 0.4 (12) | 97 / 0 / 1.5 (1.3); 96 / 0 / 1.3 (1.1) | 97 / 0 / 1.6 (2.6); 97 / 0 / 0.4 (3.8) | 98 / 0 / 1.1 (0.9); 97 / 0 / 0.7 (3.8) | 98 / 0 / 1.3 (1.7); 97 / 0 / 0.5 (3.8) |
| C1 every second cycle out | 18,041, 20; 16,893, 20 | 91 / 0.1 / 0.3 (16); 60 / 0 / 0.3 (9.6) | 99.3 / 0 / 0.1 (0.3); 99 / 0.1 / 0.2 (3.9) | 99.0 / 0 / 0.1 (0.7); 99 / 0.1 / 0.3 (3.2) | 99.1 / 0 / 0.2 (1.3); 99 / 0.1 / 0.3 (5.0) | 99.4 / 0 / 0.1 (0.3); 99 / 0.1 / 0.3 (3.9) |
| C2 even slow notes | 49,367, 20; 49,374, 20 | 47 / 0 / 0 (0); 52 / 0 / 0 (0) | 99.1 / 0 / 0 (0.1); 99.6 / 0 / 0 (0) | 99.9 / 0 / 0.1 (0); 99.8 / 0 / 0.2 (0) | 100 / 0 / 0 (0); 99.5 / 0 / 0 (0) | 99.5 / 0 / 0.5 (0); 99.7 / 0 / 0.3 (0) |
| C3 even deep notes | 49,419, 20; 49,445, 20 | 99.1 / 0 / 0 (0); 99.8 / 0 / 0 (0) | 99.9 / 0 / 0 (0); 99.9 / 0 / 0 (0) | 100 / 0 / 0 (0); 100 / 0 / 0 (0) | 99.9 / 0 / 0 (0); 99.8 / 0 / 0 (0) | 100 / 0 / 0 (0); 99.2 / 0 / 0.8 (0) |
| C4 shimmer and tremor | 35,460, 20; 32,532, 20 | 97 / 0.3 / 0.1 (6.6); 96 / 0 / 0.1 (2.8) | 99 / 0 / 0.4 (0); 99 / 0 / 0.3 (0) | 99 / 0 / 0.4 (0); 99 / 0 / 0.3 (0) | 99 / 0 / 0.4 (0); 99 / 0 / 0.3 (0) | 99 / 0 / 0.4 (0); 99 / 0 / 0.3 (0) |

## The bench of the study

Q (right - wrong / 2 - look / 10) and, in brackets, right in %. "lower" = over 2 points of Q and a paired 90 % interval below 0, against the final network. Women's sustained voice and "folds in turn" are one speaker, so "higher" says little there.

| cell | | final | candidate 1 | candidate 2 | candidate 3 |
|---|---|---|---|---|---|
| doubled, real | women | 51 (70) | 61 (75) higher | 58 (73) | 62 (75) higher |
| doubled, real | men | 58 (73) | 57 (73) | 58 (75) | 56 (72) |
| slow and irregular, real | women | 21 (41) | 17 (38) | 19 (39) | 18 (39) **lower** |
| slow and irregular, real | men | 30 (48) | 31 (48) | 28 (49) | 33 (50) |
| sustained, real | women | 17 (44) | 50 (67) higher | 51 (68) higher | 75 (84) higher |
| sustained, real | men | 49 (62) | 60 (69) | 60 (69) | 60 (69) |
| second creak maker | women | 64 (76) | 90 (93) higher | 89 (92) higher | 91 (93) higher |
| second creak maker | men | 82 (88) | 91 (94) higher | 91 (94) higher | 91 (94) higher |
| doubled, simulated | women | 69 (80) | 64 (77) **lower** | 63 (76) **lower** | 64 (77) **lower** |
| doubled, simulated | men | 72 (81) | 68 (78) **lower** | 68 (78) **lower** | 69 (79) **lower** |
| fry, simulated | women | 58 (70) | 56 (69) | 54 (68) | 57 (71) |
| fry, simulated | men | 58 (72) | 59 (73) | 57 (71) | 61 (74) higher |
| simulated, bad microphones | women | 31 (49) | 27 (47) **lower** | 29 (48) | 29 (49) |
| simulated, bad microphones | men | 45 (58) | 43 (56) **lower** | 42 (56) **lower** | 45 (58) |
| ordinary speech | women | 98 (98) | 98 (98) | 98 (98) | 98 (98) |
| ordinary speech | men | 98 (99) | 98 (98) | 98 (98) | 98 (98) |
| bad microphones | women | 94 (94) | 93 (93) | 93 (94) | 94 (94) |
| bad microphones | men | 81 (84) | 80 (82) | 80 (83) | 80 (83) |
| lowest register | women | 99 (99) | 98 (99) | 98 (99) | 98 (99) |
| lowest register | men | 98 (99) | 98 (99) | 98 (99) | 98 (99) |
| light voice | women | 81 (81) | 80 (81) | 80 (81) | 81 (81) |
| light voice | men | 83 (83) | 83 (83) | 83 (83) | 83 (83) |
| noise | women | 96 (97) | 96 (96) | 96 (97) | 96 (97) |
| noise | men | 95 (96) | 95 (95) | 95 (96) | 95 (96) |
| hum under the voice | women | 90 (92) | 88 (91) **lower** | 90 (91) | 90 (92) |
| hum under the voice | men | 93 (94) | 92 (93) | 91 (93) | 93 (94) |
| second maker: doubled | women | 38 (62) | 90 (93) higher | 89 (92) higher | 92 (94) higher |
| second maker: doubled | men | 75 (84) | 92 (94) higher | 93 (95) higher | 92 (94) higher |
| second maker: slow | women | 90 (93) | 90 (93) | 90 (93) | 90 (93) |
| second maker: slow | men | 89 (92) | 90 (93) | 90 (93) | 90 (93) |
| sung fry | men | 81 (89) | 90 (94) higher | 88 (93) higher | 89 (94) higher |
| folds in turn (Diplophonie) | women | 17 (44) | 50 (67) higher | 51 (68) higher | 75 (84) higher |
| folds in turn (Diplophonie) | men | -4 (31) | 34 (50) | 34 (51) | 34 (51) |
| doubled, weak pulse hardly there | women | 44 (63) | 2 (39) **lower** | -2 (36) **lower** | -8 (33) **lower** |
| doubled, weak pulse hardly there | men | 47 (66) | 30 (56) **lower** | 29 (54) | 29 (56) **lower** |
| deep ordinary speech, 80-120 Hz | women | 78 (85) | 70 (80) | 70 (80) | 71 (80) |
| deep ordinary speech, 80-120 Hz | men | 99 (99) | 98 (99) | 98 (99) | 98 (99) |
| 80-120 Hz, bad microphones | women | -34 (1) | -31 (1) | -25 (7) | -32 (2) |
| 80-120 Hz, bad microphones | men | 83 (85) | 81 (83) | 82 (84) | 81 (84) |
| deep men, webcam | men | 59 (66) | 58 (63) | 58 (66) | 59 (66) |
| AVID ordinary | women | 85 (90) | 85 (90) | 85 (90) | 85 (90) |
| AVID ordinary | men | 92 (94) | 92 (94) | 92 (95) | 92 (95) |
| soft voice | women | 97 (98) | 97 (97) | 96 (98) | 97 (98) |
| soft voice | men | 98 (99) | 98 (98) | 98 (99) | 98 (99) |
| as recorded | women | 97 (98) | 96 (97) | 96 (98) | 97 (98) |
| as recorded | men | 97 (98) | 97 (98) | 97 (98) | 97 (98) |
| held notes | women | 77 (77) | 76 (77) | 76 (77) | 76 (77) |
| held notes | men | 48 (49) | 44 (47) **lower** | 46 (48) **lower** | 45 (47) **lower** |

- **Real creak keeps its place**: no cell of real creak is clearly lower with candidate 1; real doubled voice of women, the second maker and sustained voice are better. Candidate 3 is lower in women's slow and irregular creak (-3.2, -5.3 to -1.1).
- **Simulated doubled voice loses 3-6 points in all three**, and it loses them where the weak pulse is hardly there (`doubled, weak pulse hardly there`: right 63 -> 39 % women, 67 -> 56 % men with candidate 1). The new sound teaches that one pulse is one pulse; the old simulation asks for the double there. In the old check shards the same shows in men's simulated doubled voice under 130 a second: half 3.7 -> 10.6 / 12.4 / 11.2 % (n 4,587 frames, 35 clips; amendment 10 named this harm in advance).
- **Deep ordinary speech of women, 80-120 Hz** (no weight, 2,844 frames, 23 speakers): twice the rate rises from 12 to 17 % (right 85 -> 80; Q -8.1, -25.8 to +.3). Men there: 0 -> 0 % (59,089 frames). One woman carries it (382 frames, 38 -> 78 %) and the interval holds 0, but it is the error this study must not make.

## Guards

| | candidate 1 | candidate 2 | candidate 3 |
|---|---|---|---|
| held notes, right, men (worker 49.2 %, at most 1 point less) | **-2.7** (-5.4 to -.3) | **-1.4** (-2.5 to -.4) | **-2.2** (-5.0 to +.1) |
| held notes, holes a minute, men (worker 2.3, at most 3 more) | ok | **+9.2** (+3.9 to +16.2) | **+3.6** (+1.5 to +6.2) |
| as recorded, right, women (worker 98.4 %, at most 1 point less) | **-1.09** (-1.47 to -.73) | ok | ok |
| ordinary speech, wrong, men (worker .56 %, at most .3 more) | ok (+.29) | **+.40** (+.25 to +.56) | **+.36** (+.19 to +.55) |
| animal sounds shown (worker 17 %, at most 3 more) | ok | **+5.8** (+.2 to +11.5) | ok (+4.7, -1.0 to +9.2) |
| single voice | low-register man | the same | light-voiced man, right -5.2, wrong +4.4 |

- *Held notes of men.* Candidate 1 shows notes at 115-135 Hz at twice their rate (3 % of all frames of the cell; final 0): two men in 74 % of their frames, two more in about 10 %, 55 not at all or under 3 %.
- *The low-register man* (reference 50-75 Hz; right +8.4, wrong +8.0 points against the worker): drawn and looked at. There are closures at the rate that is shown, every second one weaker; the reference is an octave low, as amendment 8 found for the same voice. This one is not held against the network.
- *The light-voiced man*: the final network has nearly the same error (90 wrong frames of 1,286, candidate 3 95); it stands just inside the limit.

**The hum veto**, everything else the same. Without it hum alone may be shown in at most 5 % of the time after 5 s, as in the app:

| without the veto | final | candidate 1 | candidate 2 | candidate 3 |
|---|---|---|---|---|
| hum alone after 5 s, as in the app (with it: .2 % each) | **3.3 %** | 14.6 | 12.9 | 14.6 |
| held notes, right, women / men (n 109,600 / 104,520) | **89 / 60 %** | 89 / 57 | 89 / 59 | 89 / 58 |
| the same with the veto | 77 / 49 % | 77 / 47 | 77 / 48 | 77 / 47 |
| selection score (with it: as above) | 69.8 | 71.2 | 71.0 | 71.7 |
| against the final network without it | | +1.4 (+.4 to +2.5) | +1.2 (+.1 to +2.4) | +2.0 (+.8 to +3.1) |

So amendment 10 takes the final network without the veto and the candidates with it. One line of the eight decides that: a fan at 330 Hz, which the candidates show all the time and the final network 10 % of the time. The new shards hold no clip without a voice.

## What is missing

1. **Held notes with one pulse a cycle at about 95-170 a second.** The new sound holds a note with single pulses only at 40-95, but held doubled notes whose strong pulses come at 65-130 a second. The likeliest reading is that the networks learned "even, held, about 95-135 a second: doubled" along with the rest. It fits every error of this kind: men's vowels at 98-171 Hz, men's held notes at 115-135. Candidate 3 suggests that running speech with single pulses at those rates is not enough (it also had twice the steps at half the rate, so it is no clean test).
2. **Strongly alternating voice.** The halves that are left sit where the odd partials of the half rate are strongest against the even ones. R1 in fifths of that level, half in %:

| | weakest odd partials | | | | strongest (over -7 dB) |
|---|---|---|---|---|---|
| final, women (n 8,047 frames looked at) | 9 | 18 | 22 | 39 | 62 |
| candidate 1, women | 4 | 5 | 5 | 12 | **27** |
| final, men (n 4,679) | 3 | 12 | 16 | 33 | 66 |
| candidate 1, men | 1 | 4 | 2 | 7 | **34** |

   In the hard parts of the sequences (second pulse 6-12 dB weaker) candidate 1 is still at half in 41 / 50 % (final 88 / 88). The pitch label's weight falls from -6 dB on, so the training says least about these.
3. **Coming out of slow voice.** In the first half second of clear doubled voice after slow voice it is 45 / 29 % half (final 64 / 46), later 10 / 7.5 %.
4. **Clips without a voice** among the new shards (the fan line above).

1 and 4 are cheap to add and aim at what blocks the candidates. They need a new amendment and new candidates: the makers were frozen when candidate 1 was scored.

## In 8 bits

Candidate 1, dense layers in 8 bits, packed by the app's own `pack_pitch.py` (2,505,452 bytes, sha256 `149b8856a1b5ee874d7fdd033a604c272ce9ad47318e4029075b3b1f257cd1b2`), run by the app's kernel over all 1,548 recordings (510 min) against `run_net32.py` in 32 bits:

| | 32 bits | 8 bits |
|---|---|---|
| selection score | 70.6 | 70.6 (difference 0.0, 90 % interval -.1 to +.1; limit .3) |
| drops, number of the choice | 8.5 | 8.5 |
| blocking guards missed; single voices past the limit | 2; 1 | the same |
| values that differ (n 2,437,302) | | a pitch on one side only .08 %, over 10 cents .22 % |
| CPU per second of sound (three processes at low priority, the PC busy with other work, files included) | | 22 ms (the final network 14 on a quieter PC, same size) |

`check_pitch.mjs` on three recordings of 10 s: features within its limit in all; in one recording 3 posts of 794 differ (a pitch on one side only), .38 % where its alarm stands at .3 %. The run over everything is the measure.

## How often the development sets were used

Whole bench with the choice of 72 settings: once per candidate; besides each candidate and the final network once without the veto, candidate 1 once in 32 and once in 8 bits. The cells: each candidate once. A trial of 1,000 steps before (not a candidate) was scored on cells of its own. Candidate 3's extra sound was decided after the first two were scored. New voices will be less kind than these numbers.

## Not checked

- **Nothing on closed voices.**
- Long evenly doubled voice of healthy speakers: public recordings hardly have any. R1 is mostly patients; S1-S4 are recorded voices with their own source changed.
- Browser, phones, the line as the finished page draws it.
- Whether the fault or its cure changes with the app's own step timing (2 ms earlier than the study's).
- The private alarm of the plan was run once, with the final network and candidate 1. Its results are kept outside this repository.

## To repeat

`gen.py --even` and `--even=high` (makers `even.py`), `check_even.py` (six checks), `train.py --init=<checkpoint>`, `bench.py --tune`, `even_sets.py` and `even_test.py` (cells, limits, D). Sources and licences: the plan, "Data" and amendment 9. New beside the study's sound: read speech with a laryngograph, OpenNeuro ds005403 (CC0). Nothing of the Saarbruecken voice database (CC BY 4.0) was trained on; R1 and R2 test on it.
