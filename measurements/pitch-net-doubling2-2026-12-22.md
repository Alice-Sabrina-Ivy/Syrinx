# Evenly doubled voice, round 2: three more candidates (2026-12-23)

Plan: [pitch-net-prereg-2026-12-21.md](pitch-net-prereg-2026-12-21.md), amendments 12 and 13 (13 has the answer to a review and the ladder of candidates). Round 1: [pitch-net-doubling-2026-12-22.md](pitch-net-doubling-2026-12-22.md). All data here are development data; **the closed confirmation sets were not opened**, and nothing of the Saarbruecken voice database was trained on.

*(Added 2026-12-26.)* Candidate 5 is in the page, as a named exception to the result below, and was checked once on closed people: partly passed, [closed-check-2026-12-26.md](closed-check-2026-12-26.md).

**The question.** In voice that is doubled evenly and for long (every second pulse weaker, both of them real closures) the final network of the pitch study shows half the rate, and the line jumps between the octaves. Round 1 cut that to a third and paid with the opposite error: held notes of men and real leaps down were shown an octave too high. Round 2 asks for the cure without the opposite error, also through a microphone at a desk.

## Result

- **By the plan's rule none of the three candidates can be chosen; the final network stays** (without the hum veto, as after round 1). All three that the plan allows are used up.
- **The opposite error is back inside its limits.** Candidates 5 and 6 keep all 92 limits of "what must not break" on the frozen cells, clean, through a webcam and in a room. Candidate 1 of round 1 breaks 20 of the same 92, candidate 4 two.
- **What blocks all three is something else and small**: two of the 41 blocking guards of the bench. Candidate 5: ordinary speech of men wrong in 1.00 % of the frames (final network .84, worker .56, allowed .86) and the recordings "as recorded" of women right in 97.32 % (final 97.56, worker 98.41, asked 97.41). These are not octaves: of the 151 newly wrong frames of men (n 52,573) 82 % are one to three semitones off and 88 % lie within 30 ms of an edge of voice, spread over all speakers. The final network itself stands .02 and .15 points inside these two limits.
- Besides, four cells of *simulated* creak are clearly lower in every candidate, as in round 1. No cell of real creak is with candidates 5 and 6.
- **Closest to being chosen: candidate 5.** Real, evenly doubled held vowels are shown at half the rate in 13 % (women) and 8.5 % (men) of the frames instead of 32 and 29 % (n 13,996 and 8,554 frames, 140 and 90 persons), with 36 and 20 octave steps a minute instead of 64 and 58.
- **It would be better, not cured**: it misses 17 of the 48 limits of the cure (final network 37). In the real vowels (R1) and in S1 no network of either round gets under 15 octave steps a minute; the limit is 10.
- Whether a network that mends this much may break two guards by .14 and .09 points is not answered by the plan. It is a question for the user, with the lists below.

## The candidates

| | final network | candidate 1 (round 1) | candidate 4 | candidate 5 | candidate 6 |
|---|---|---|---|---|---|
| doubled voice counts, clip as it is / in a place | | x 1, no places | x 2 / x 1 | x 1.4 / x .7 | x 1 / x .5 |
| seed; steps | | 11; 6,000 | 14; 12,000 | 15; 12,000 | 16; 12,000 |
| strength of the line rule, from the shadow readers | | | 0 | 0 | 0 |
| decoder, chosen by the plan's procedure | j6-l6-v2.5-o.5-p.5 | j12-l6-v2.5-o0-p.5-veto | j12-l6-v2.5-o0-p.5 | j24-l6-v2.5-o.5-p.5 | j6-l6-v2.5-o0-p.5 |
| **D** (right minus half in even doubled voice), women; men | 46.3; 53.3 | 78.4; 78.0 | 77.4; 80.1 | 73.2; 76.8 | 68.6; 71.4 |
| the lower one against the final network (paired 90 %) | | +31.7 (+24.4 to +35.7) | +31.1 (+26.1 to +35.5) | +26.9 (+21.7 to +31.3) | +22.3 (+16.9 to +26.0) |
| must not break: limits missed, of 24 + 60 + 8 | 0 | 2 + 18 + 0 | 0 + 2 + 0 | **0** | **0** |
| the cure: limits missed, of 18 + 24 + 6 | 16 + 20 + 1 | 3 + 10 + 0 | 4 + 9 + 0 | 6 + 11 + 0 | 9 + 12 + 0 |
| blocking guards missed, of 41 | 0 | 2 | 2 | 2 | 2 |
| - ordinary speech, men, wrong, points over the worker (at most +.3) | +.28 | +.29 | **+.46** (+.29 to +.64) | **+.44** (+.27 to +.61) | **+.49** (+.30 to +.70) |
| - as recorded, women, right, against the worker (at most -1) | -.85 | **-1.09** | **-1.56** (-2.12 to -1.04) | **-1.09** (-1.52 to -.73) | **-1.54** (-2.12 to -1.06) |
| single voices past the limit | 0 | 1 | 0 | 0 | 0 |
| creak cells clearly lower than the final network's, real; simulated | | 0; 4 | 1; 5 | 0; 4 | 0; 5 |
| selection score; against the final network, both without the veto | 69.8 | | 70.4; +.6 (-.4 to +1.8) | 71.0; +1.2 (-.3 to +2.4) | 70.3; +.5 (-1.1 to +1.8) |
| hum alone after 5 s, as in the app (at most 5 %) | 3.3 | 14.6 | .4 | .4 | 0 |

All three new ones: 12,000 steps from the final network, highest rate 4e-4, 48 clips, the sound of amendment 12 with first-partial weights, 60 % of the clips in a place (amendment 13). For candidate 5 the guard "hum alone, no voice detector" fails too (13.9 %; the final network without the veto 13.7); amendment 10 replaces it by the line above when the veto is off. With the veto each candidate misses the same two guards and nothing more. None of the best 12 of the 72 decoder settings keeps every guard for any of them.

**The order.** Candidate 4 was scored first. It broke two guards and two webcam limits, so the ladder asked for the more careful candidate 5, whose recipe had kept all 78 practice limits as a trial (T12). Candidate 5 broke the same two guards, so the ladder asked for the most careful candidate 6. Its training began before candidate 5's frozen cells were read, but after the bench had decided the branch. A smaller weight of doubled voice did not help the guards (men's wrong +.46, +.44, +.49), so their cause is something the three have in common: the new sound, the places or the fine-tuning as such. Which one was not measured; it needs the bench, and trials may not see it.

### The limits of the cure that candidate 5 misses

| | | final | candidate 4 | candidate 5 | candidate 6 | limit |
|---|---|---|---|---|---|---|
| R1 real doubled vowels | women, half | 31.5 | 10.7 | 13.3 | 16.8 | 10 |
| | women, right | 68.4 | 89.1 | 86.6 | 83.1 | 87 |
| | octave steps a minute, women; men | 63.9; 58.2 | 27.9; 18.2 | 35.6; 20.3 | 48.4; 23.1 | 10 |
| R1s its strongest fifth | half, women; men | 67.4; 70.3 | 29.3; 23.1 | 36.3; 27.9 | 45.3; 37.0 | 20 |
| | right, women; men | 32.5; 29.7 | 70.5; 76.6 | 63.5; 71.7 | 54.4; 62.6 | 75 |
| S1 own source | octave steps, women; men | 71.1; 71.5 | 31.8; 26.8 | 36.2; 32.9 | 42.4; 46.1 | 10 |
| S3 clear part | half, women; men | 50.4; 39.0 | 22.4; 11.8 | 25.9; 12.9 | 27.0; 14.7 | 15; 12 |
| | octave steps, women; men | 60.9; 70.9 | 43.0; 13.9 | 30.2; 16.8 | 32.9; 25.8 | 10 |
| S4 held doubled notes | women, half | 80.3 | 33.7 | 35.9 | 40.6 | 15 |
| | women, right | 19.1 | 66.3 | 64.1 | 59.4 | 72 |
| S5 strong frames | women, half | 99.8 | 20.0 | 28.1 | 41.4 | 20 |

**The strong end is what is left**, more in women than in men. It is a trade: the more doubled voice counts, the better the strong end and the more often a slow voice with an echo is taken for a doubled one (webcam, C2 at twice, men: candidates 4 / 5 / 6 5.8 / 5.1 / 2.2 %; limit 8). An echo in the middle of a slow cycle and a weak second closure look alike; only the partial at the slow rate tells them apart, and a microphone's low cut takes it away.

## All cells

Right / half / twice in % (octave steps a minute, up and down together), women; men. "late": not at the new rate within the limit's time, share of the changes. The final network without the veto; with it every verdict is the same.

| cell | n frames, persons | final | candidate 1 | candidate 4 | candidate 5 | candidate 6 |
|---|---|---|---|---|---|---|
| R1 even doubled vowels | 13,996, 140; 8,554, 90 | 68 / 32 / 0 (64); 71 / 29 / 0.1 (58) | 89 / 11 / 0 (21); 91 / 9.0 / 0.1 (20) | 89 / 11 / 0 (28); 93 / 7.0 / 0.1 (18) | 87 / 13 / 0 (36); 91 / 8.5 / 0.1 (20) | 83 / 17 / 0 (48); 88 / 12 / 0.1 (23) |
| R1 under 130 a second | 490, 16; 2,723, 40 | 82 / 18 / 0 (61); 73 / 27 / 0.3 (57) | 98 / 1.6 / 0 (24); 96 / 4.1 / 0.4 (15) | 99.2 / 0.8 / 0 (12); 97 / 2.3 / 0.3 (4.4) | 97 / 3.3 / 0 (12); 97 / 2.7 / 0.3 (6.6) | 96 / 3.9 / 0 (12); 95 / 4.8 / 0.3 (13) |
| R1s strongest fifth | 2,800, 88; 1,711, 47 | 32 / 67 / 0 (124); 30 / 70 / 0 (91) | 72 / 28 / 0 (43); 69 / 31 / 0 (67) | 70 / 29 / 0 (64); 77 / 23 / 0 (67) | 64 / 36 / 0 (66); 72 / 28 / 0 (67) | 54 / 45 / 0 (101); 63 / 37 / 0 (63) |
| R1s, truth steady for .2 s | 1,937, 73; 1,244, 43 | 33 / 67 / 0 (133); 29 / 71 / 0 (82) | 77 / 23 / 0 (37); 73 / 27 / 0 (72) | 75 / 25 / 0 (56); 82 / 18 / 0 (63) | 68 / 32 / 0 (68); 77 / 23 / 0 (63) | 56 / 44 / 0 (118); 69 / 31 / 0 (72) |
| R3 regular doubling | 995, 5; 256, 4 | 89 / 9.9 / 0 (90); 92 / 7.6 / 0 (47) | 94 / 4.9 / 0 (48); 88 / 11 / 0 (117) | 93 / 5.7 / 0 (30); 90 / 9.8 / 0 (70) | 92 / 7.4 / 0 (54); 86 / 13 / 0 (70) | 91 / 8.0 / 0 (60); 85 / 15 / 0 (94) |
| S1 own source, clear | 21,531, 20; 19,893, 20 | 74 / 25 / 0.1 (71); 82 / 17 / 0.1 (72) | 92 / 7.0 / 0.1 (16); 92 / 6.9 / 0.1 (21) | 88 / 10 / 0.1 (32); 92 / 7.3 / 0.1 (27) | 86 / 12 / 0.1 (36); 90 / 9.0 / 0.1 (33) | 85 / 14 / 0.1 (42); 88 / 11 / 0.1 (46) |
| S3 clear part | 13,113, 20; 12,110, 20 | 49 / 50 / 0 (61); 60 / 39 / 0 (71) | 82 / 17 / 0 (32); 87 / 12 / 0.1 (19) | 76 / 22 / 0.1 (43); 87 / 12 / 0 (14) | 73 / 26 / 0.1 (30); 86 / 13 / 0 (17) | 72 / 27 / 0.1 (33); 84 / 15 / 0 (26) |
| S3 hard part | 6,559, 20; 7,923, 20 | 11 / 88 / 0 (48); 11 / 88 / 0 (72) | 58 / 41 / 0.2 (48); 49 / 50 / 0 (56) | 61 / 37 / 0 (55); 60 / 38 / 0 (60) | 57 / 42 / 0 (60); 55 / 43 / 0 (57) | 52 / 47 / 0 (69); 45 / 54 / 0 (79) |
| S4 held doubled notes, clear | 36,981, 20; 33,132, 20 | 19 / 80 / 0 (5.0); 31 / 68 / 0 (15) | 78 / 22 / 0 (4.7); 93 / 3.5 / 2.0 (1.4) | 66 / 34 / 0 (3.9); 93 / 7.1 / 0 (3.1) | 64 / 36 / 0 (2.3); 92 / 7.6 / 0 (2.4) | 59 / 41 / 0 (5.0); 90 / 9.9 / 0 (2.5) |
| S5 held, real partials | 47,834, 20; 47,808, 20 | 31 / 68 / 0 (11); 55 / 45 / 0 (14) | 91 / 8.8 / 0 (3.3); 99.8 / 0.1 / 0.1 (0.4) | 90 / 10 / 0 (1.9); 99.4 / 0.6 / 0 (0.5) | 87 / 13 / 0 (2.6); 99.2 / 0.8 / 0 (0.6) | 82 / 18 / 0 (4.4); 99 / 1.4 / 0 (1.0) |
| S5 strong frames | 9,952, 17; 7,608, 16 | 0.2 / 99.8 / 0 (0); 2.2 / 98 / 0 (12) | 83 / 17 / 0 (5.4); 99.6 / 0.3 / 0 (0.8) | 80 / 20 / 0 (4.8); 99.5 / 0.5 / 0 (0.8) | 72 / 28 / 0 (7.2); 99.3 / 0.7 / 0 (0.8) | 59 / 41 / 0 (8.4); 98 / 1.5 / 0 (3.2) |
| T1 doubled | 54,392, 20; 55,568, 20 | 53 / 45 / 0 (27); 69 / 31 / 0 (17) | 96 / 2.9 / 0 (6.0); 95 / 2.4 / 2.5 (5.2) | 93 / 6.5 / 0 (5.7); 96 / 4.0 / 0 (3.2) | 90 / 9.8 / 0 (9.5); 95 / 5.2 / 0 (4.8) | 86 / 14 / 0 (12); 93 / 6.7 / 0 (6.4) |
| T1 into doubled voice, late % | 400; 400 changes | 27.8; 19.2 | 3.2; 4.8 | 6.0; 2.8 | 7.5; 3.8 | 11.2; 4.8 |
| R4 regular doubling | 1,209, 6; 450, 2 | 79 / 21 / 0 (104); 94 / 3.0 / 0.2 (0) | 82 / 18 / 0 (74); 94 / 2.0 / 0.2 (13) | 82 / 18 / 0 (89); 94 / 1.8 / 0.2 (13) | 80 / 20 / 0 (99); 94 / 1.8 / 0.2 (13) | 80 / 20 / 0 (104); 94 / 2.3 / 0.2 (27) |
| R2 ordinary vowels | 13,552, 118; 13,100, 117 | 98 / 0 / 0.3 (0); 99 / 0 / 0.2 (1.4) | 98 / 0 / 0.3 (0); 97 / 0 / 1.7 (1.4) | 98 / 0 / 0.3 (0); 99 / 0 / 0.2 (0.9) | 98 / 0 / 0.3 (0); 99 / 0 / 0.2 (0.5) | 98 / 0 / 0.3 (0); 99 / 0 / 0.1 (1.4) |
| R3 ordinary | 20,818, 5; 20,120, 4 | 94 / 0 / 1.1 (2.0); 97 / 0.1 / 0.1 (0.9) | 94 / 0 / 1.0 (1.7); 97 / 0.1 / 0 (3.6) | 94 / 0.1 / 0.9 (2.6); 96 / 0.1 / 0.1 (3.0) | 95 / 0.1 / 0.9 (2.6); 96 / 0.1 / 0.1 (3.3) | 95 / 0 / 0.8 (2.3); 97 / 0.1 / 0 (1.8) |
| S0 untouched voice | 18,288, 20; 17,198, 20 | 99 / 0 / 0.2 (0); 99.3 / 0 / 0.1 (0.3) | 99 / 0 / 0.2 (0); 99.2 / 0 / 0.1 (0) | 98 / 0 / 0.2 (0.3); 99.1 / 0 / 0.1 (0) | 99 / 0 / 0.2 (0.3); 99.2 / 0 / 0.1 (0) | 99 / 0 / 0.2 (0); 99.1 / 0 / 0.1 (0) |
| S3 ordinary part | 12,067, 20; 12,391, 20 | 98 / 0.2 / 0.1 (4.5); 99 / 0.3 / 0 (6.3) | 98 / 0.1 / 0.1 (0.5); 99 / 0.2 / 0 (2.9) | 98 / 0.1 / 0.1 (0.5); 99 / 0.1 / 0 (3.4) | 98 / 0.1 / 0.1 (1.5); 99 / 0.2 / 0 (2.9) | 98 / 0.1 / 0.1 (1.0); 99 / 0.1 / 0 (3.9) |
| S3 slow part | 14,027, 20; 11,084, 20 | 97 / 0 / 1.5 (9.8); 96 / 0 / 1.3 (17) | 97 / 0 / 1.6 (11); 97 / 0 / 0.4 (16) | 97 / 0 / 1.3 (9.4); 97 / 0 / 0.6 (19) | 98 / 0 / 1.1 (12); 98 / 0 / 0.5 (20) | 98 / 0 / 0.9 (9.4); 97 / 0 / 0.2 (15) |
| C1 every second cycle out | 18,041, 20; 16,893, 20 | 99.3 / 0 / 0.1 (1.7); 99.0 / 0.1 / 0.2 (4.3) | 99.0 / 0 / 0.1 (2.7); 99 / 0.1 / 0.3 (3.9) | 99 / 0 / 0.2 (3.7); 98 / 0.1 / 0.4 (6.0) | 99.0 / 0 / 0.1 (3.0); 99 / 0.1 / 0.3 (4.6) | 99.0 / 0 / 0.1 (1.7); 99 / 0.1 / 0.2 (5.0) |
| C2 even slow notes | 49,367, 20; 49,374, 20 | 99.1 / 0 / 0 (0); 99.6 / 0 / 0 (0) | 99.9 / 0 / 0.1 (0.1); 99.8 / 0 / 0.2 (0.1) | 100 / 0 / 0 (0); 100 / 0 / 0 (0) | 100 / 0 / 0 (0); 100 / 0 / 0 (0) | 100 / 0 / 0 (0); 100 / 0 / 0 (0) |
| C3 even deep notes | 49,419, 20; 49,445, 20 | 99.9 / 0 / 0 (0); 99.9 / 0 / 0 (0) | 100 / 0 / 0 (0); 100 / 0 / 0 (0) | 100 / 0 / 0 (0); 100 / 0 / 0 (0) | 100 / 0 / 0 (0); 100 / 0 / 0 (0) | 100 / 0 / 0 (0); 100 / 0 / 0 (0) |
| C5 slow, an echo | 19,671, 20; 17,748, 20 | 99.4 / 0 / 0.1 (1.2); 98 / 0 / 0.8 (8.1) | 99.2 / 0 / 0.2 (1.8); 92 / 0 / 7.1 (22) | 99.0 / 0 / 0.2 (0.9); 96 / 0 / 3.0 (15) | 99.2 / 0 / 0.2 (1.5); 97 / 0 / 2.0 (12) | 99.1 / 0 / 0.1 (1.2); 98 / 0 / 1.0 (8.1) |
| H1 ordinary held notes | 53,849, 20; 53,851, 20 | 99 / 0 / 0 (0); 99.6 / 0 / 0.3 (3.2) | 98 / 0 / 0 (0); 91 / 0 / 9.0 (2.8) | 99.2 / 0 / 0 (0); 99 / 0 / 1.3 (0.4) | 99.5 / 0 / 0 (0); 99 / 0 / 1.3 (0.4) | 99.1 / 0 / 0 (0); 99.5 / 0 / 0.5 (0.7) |
| H2 real sung notes | 44,139, 9; 30,022, 8 | 99.6 / 0 / 0 (0); 100 / 0 / 0 (0) | 99.6 / 0 / 0 (0); 99.9 / 0 / 0 (0) | 99.6 / 0 / 0 (0); 99.9 / 0 / 0 (0) | 99.6 / 0 / 0 (0); 100 / 0 / 0 (0) | 99.5 / 0 / 0 (0); 99.9 / 0 / 0 (0) |
| T1 ordinary | 63,471, 20; 65,522, 20 | 98 / 0.1 / 0 (1.8); 99.9 / 0.1 / 0 (1.3) | 99 / 0 / 0 (0.2); 96 / 0 / 3.8 (2.3) | 99.9 / 0 / 0 (0); 99.9 / 0 / 0 (0.2) | 99.9 / 0 / 0 (0); 100 / 0 / 0 (0.1) | 99.9 / 0 / 0 (0); 100 / 0 / 0 (0) |
| T1 slow | 41,702, 20; 43,172, 20 | 99.0 / 0 / 0.3 (8.8); 98 / 0 / 0.7 (11) | 97 / 0 / 2.7 (11); 95 / 0 / 3.6 (7.2) | 99.5 / 0 / 0.2 (5.5); 97 / 0 / 1.2 (6.5) | 99.6 / 0 / 0.1 (3.0); 98 / 0 / 0.8 (3.8) | 99.7 / 0 / 0 (1.9); 98 / 0 / 0.5 (2.4) |
| T1 into slow voice, late % | 320; 320 changes | 0.3; 0.9 | 1.9; 3.1 | 0.0; 1.2 | 0.0; 0.9 | 0.0; 0.9 |
| L1 low part | 33,120, 20; 33,680, 20 | 98 / 0 / 1.9 (29); 96 / 0 / 3.0 (37) | 79 / 0 / 20 (47); 77 / 0 / 22 (44) | 99.9 / 0 / 0.1 (6.2); 99.2 / 0 / 0.6 (11) | 100 / 0 / 0 (5.6); 99.8 / 0 / 0.2 (8.2) | 99.9 / 0 / 0.1 (4.5); 99.8 / 0 / 0.2 (7.1) |
| L1 down, late % | 280; 280 changes | 0.7; 1.8 | 17.5; 20.7 | 0.0; 0.4 | 0.0; 0.0 | 0.0; 0.0 |
| webcam: C1 every second cycle out | 18,041, 20; 16,893, 20 | 99 / 0 / 0.5 (2.3); 96 / 0.1 / 3.2 (8.5) | 98 / 0 / 1.2 (2.0); 87 / 0.1 / 11 (14) | 98 / 0 / 0.7 (5.7); 92 / 0.1 / 6.0 (14) | 98 / 0 / 0.6 (5.0); 94 / 0.1 / 4.4 (16) | 98 / 0 / 0.4 (4.0); 96 / 0.1 / 2.7 (10) |
| webcam: C2 even slow notes | 49,367, 20; 49,374, 20 | 99.0 / 0 / 0.1 (0.9); 99 / 0 / 0 (0.2) | 88 / 0 / 12 (1.8); 90 / 0 / 9.6 (1.7) | 98 / 0 / 2.4 (0.9); 94 / 0 / 5.8 (1.7) | 98 / 0 / 2.3 (0.7); 95 / 0 / 5.1 (2.3) | 98 / 0 / 1.8 (0.2); 98 / 0 / 2.2 (1.0) |
| webcam: C3 even deep notes | 49,419, 20; 49,445, 20 | 100 / 0 / 0 (0); 100 / 0 / 0 (0) | 95 / 0 / 5.0 (0.8); 96 / 0 / 4.2 (0.7) | 96 / 0 / 3.6 (0.5); 97 / 0 / 3.4 (0.6) | 97 / 0 / 2.8 (1.0); 97 / 0 / 2.8 (0.8) | 98 / 0 / 1.9 (0.2); 98 / 0 / 1.7 (0.4) |
| webcam: H1 ordinary held notes | 53,849, 20; 53,851, 20 | 99 / 0 / 0 (0); 99.4 / 0 / 0.5 (0.6) | 98 / 0 / 0 (0); 90 / 0 / 10 (3.9) | 99.0 / 0 / 0 (0); 97 / 0 / 2.9 (0.7) | 99.3 / 0 / 0 (0); 98 / 0 / 2.4 (0.6) | 99 / 0 / 0 (0); 98 / 0 / 1.5 (0.2) |
| webcam: T1 into slow voice, late % | 320; 320 changes | 0.9; 3.8 | 10.9; 12.8 | 5.3; 9.7 | 3.8; 8.1 | 1.6; 5.3 |
| webcam: L1 down, late % | 280; 280 changes | 3.6; 4.6 | 23.2; 30.7 | 1.4; 2.1 | 1.1; 0.7 | 0.0; 0.7 |
| webcam: T1 doubled | 54,392, 20; 55,568, 20 | 58 / 41 / 0 (22); 67 / 32 / 0.2 (20) | 96 / 2.7 / 0 (4.2); 94 / 2.4 / 3.9 (5.0) | 95 / 5.0 / 0 (5.8); 97 / 2.8 / 0.5 (3.6) | 94 / 6.2 / 0 (6.8); 96 / 3.9 / 0.4 (4.2) | 92 / 8.1 / 0 (10); 94 / 5.5 / 0.4 (6.9) |
| webcam: S5 strong frames | 9,952, 17; 7,608, 16 | 1.6 / 98 / 0 (4.8); 3.9 / 96 / 0 (13) | 81 / 18 / 0 (9.0); 99.0 / 1.0 / 0 (2.4) | 83 / 17 / 0 (6.0); 99.9 / 0.1 / 0 (0) | 82 / 18 / 0 (6.0); 99.5 / 0.5 / 0 (2.4) | 77 / 23 / 0 (4.2); 95 / 4.7 / 0 (5.5) |
| room: C2 even slow notes | 49,367, 20; 49,374, 20 | 99 / 0 / 0.2 (0.4); 99 / 0 / 0 (0) | 97 / 0 / 2.9 (0.7); 98 / 0 / 1.5 (0.6) | 98 / 0 / 1.8 (0.6); 99.8 / 0 / 0.2 (0.1) | 98 / 0 / 2.2 (0.6); 99.8 / 0 / 0.2 (0.2) | 99 / 0 / 1.2 (0.7); 100 / 0 / 0 (0) |
| room: C3 even deep notes | 49,419, 20; 49,445, 20 | 99.8 / 0 / 0 (0); 100 / 0 / 0 (0) | 99.3 / 0 / 0.7 (0.6); 97 / 0 / 3.3 (2.1) | 99.4 / 0 / 0.6 (0); 99 / 0 / 1.3 (0.6) | 99.5 / 0 / 0.5 (0.5); 99.0 / 0 / 1.0 (0.7) | 99.9 / 0 / 0.1 (0.1); 99.5 / 0 / 0.5 (0.7) |
| room: H1 ordinary held notes | 53,849, 20; 53,851, 20 | 99.2 / 0 / 0 (0); 99.0 / 0 / 0.9 (3.9) | 99 / 0 / 0 (0); 94 / 0 / 6.4 (2.7) | 99.5 / 0 / 0.2 (0.9); 99 / 0 / 1.2 (0.1) | 99.6 / 0 / 0.3 (1.2); 99 / 0 / 1.1 (0) | 99.6 / 0.1 / 0 (0.6); 99 / 0 / 1.0 (0.1) |
| room: T1 into slow voice, late % | 320; 320 changes | 0.0; 1.9 | 4.7; 5.9 | 1.2; 4.1 | 0.9; 2.2 | 0.3; 1.6 |
| room: L1 down, late % | 280; 280 changes | 4.3; 2.5 | 25.4; 29.3 | 0.7; 3.2 | 0.7; 1.8 | 0.4; 0.4 |
| room: R1 even doubled vowels | 13,996, 140; 8,554, 90 | 71 / 29 / 0 (65); 73 / 26 / 0 (54) | 88 / 12 / 0.1 (22); 87 / 11 / 1.8 (20) | 92 / 8.1 / 0 (21); 91 / 8.1 / 0.1 (20) | 90 / 10 / 0 (25); 90 / 9.8 / 0.1 (24) | 86 / 14 / 0 (42); 88 / 12 / 0.1 (31) |
| room: T1 doubled | 54,392, 20; 55,568, 20 | 58 / 40 / 0.1 (23); 65 / 34 / 0 (24) | 93 / 4.5 / 0 (6.4); 93 / 4.0 / 2.6 (7.5) | 93 / 6.8 / 0.2 (9.8); 94 / 5.5 / 0.3 (5.4) | 90 / 9.5 / 0.2 (12); 93 / 7.1 / 0.2 (6.0) | 86 / 13 / 0.4 (14); 92 / 8.0 / 0.1 (7.6) |
| room: S0 untouched voice | 18,288, 20; 17,198, 20 | 98 / 0 / 0.2 (0); 99 / 0.1 / 0.1 (0) | 98 / 0 / 0.2 (0); 99 / 0.1 / 0.1 (0) | 98 / 0 / 0.2 (0); 99 / 0 / 0.1 (0) | 98 / 0 / 0.2 (0.7); 99 / 0.1 / 0.1 (0) | 98 / 0 / 0.2 (0.7); 99 / 0.1 / 0.1 (0) |

- **Real leaps down (L1)** are drawn better than by any network before: late in 0 % of 560 changes with candidate 5 (final 0.7; 1.8, candidate 1 17.5; 20.7), and the steps in their low part fall from 29; 37 to 5.6; 8.2 a minute.
- **Held notes of men (H1)** at twice their rate: 1.3 % (final .3, candidate 1 9.0). A second, made set of held notes from the review of round 1 (128 clips, 29 minutes, 16 made voices): 0 % at twice with candidates 4, 5 and 6 for women and men; candidate 1 17.8 % at 120 Hz and 6.1 % at 140 Hz.
- **Worse than the final network** with candidate 5: real regular doubling of men in running speech (R3) at half 13 % (final 7.6; only 256 frames of 4 persons); held notes of men at twice 1.3 % (.3), through a webcam 2.4 % (.5); slow running voice of men with an echo (C5) at twice 2.0 % (final .8); octave steps in men's slow voice through a webcam 16 a minute (8.5); C2 and C3 through a webcam at twice up to 5.1 % (0). All inside the limits where there is one, all in the wrong direction.

## The bench of the study

Q (right - wrong / 2 - look / 10) and, in brackets, right in %. "lower" = over 2 points of Q and a paired 90 % interval below 0, against the final network. The final network and candidates 4-6 without the veto, candidate 1 with it (its held notes and hum lines are not comparable for that reason). "Sustained, real" and "folds in turn" of women are one speaker.

| cell | | final | candidate 1 | candidate 4 | candidate 5 | candidate 6 |
|---|---|---|---|---|---|---|
| doubled, real | women | 51 (70) | 61 (75) higher | 62 (76) higher | 59 (74) | 58 (74) |
| doubled, real | men | 58 (73) | 57 (73) | 58 (74) | 54 (71) | 52 (70) |
| slow and irregular, real | women | 21 (41) | 17 (38) | 14 (36) **lower** | 18 (39) | 19 (39) |
| slow and irregular, real | men | 30 (48) | 31 (48) | 28 (48) | 28 (48) | 30 (49) |
| sustained, real | women | 17 (44) | 50 (67) higher | 45 (64) higher | 44 (63) higher | 25 (51) higher |
| sustained, real | men | 49 (62) | 60 (69) | 58 (68) | 56 (67) | 56 (66) |
| second creak maker | women | 64 (76) | 90 (93) higher | 90 (93) higher | 89 (92) higher | 89 (92) higher |
| second creak maker | men | 82 (88) | 91 (94) higher | 92 (94) higher | 91 (94) higher | 91 (94) higher |
| doubled, simulated | women | 69 (80) | 64 (77) **lower** | 62 (76) **lower** | 62 (76) **lower** | 58 (74) **lower** |
| doubled, simulated | men | 72 (81) | 68 (78) **lower** | 70 (79) **lower** | 67 (78) **lower** | 62 (75) **lower** |
| fry, simulated | women | 58 (70) | 56 (69) | 53 (68) **lower** | 56 (70) | 55 (69) **lower** |
| fry, simulated | men | 58 (72) | 59 (73) | 56 (72) | 60 (74) | 62 (75) higher |
| simulated, bad microphones | women | 31 (49) | 27 (47) **lower** | 25 (45) **lower** | 27 (47) **lower** | 24 (45) **lower** |
| simulated, bad microphones | men | 45 (58) | 43 (56) **lower** | 42 (55) **lower** | 42 (56) **lower** | 39 (54) **lower** |
| ordinary speech | women | 98 (99) | 98 (98) | 97 (98) | 98 (98) | 98 (98) |
| ordinary speech | men | 98 (99) | 98 (98) | 98 (98) | 98 (98) | 97 (98) |
| bad microphones | women | 94 (94) | 93 (93) | 92 (93) | 93 (94) | 93 (93) |
| bad microphones | men | 81 (84) | 80 (82) | 79 (82) **lower** | 80 (83) | 80 (83) |
| lowest register | women | 99 (99) | 98 (99) | 98 (99) | 98 (99) | 98 (99) |
| lowest register | men | 98 (99) | 98 (99) | 98 (99) | 98 (99) | 98 (99) |
| light voice | women | 81 (81) | 80 (81) | 80 (81) | 80 (81) | 80 (81) |
| light voice | men | 83 (83) | 83 (83) | 82 (83) | 83 (83) | 82 (83) |
| noise | women | 96 (97) | 96 (96) | 95 (96) | 96 (97) | 95 (96) |
| noise | men | 95 (96) | 95 (95) | 94 (95) | 95 (96) | 94 (95) |
| hum under the voice | women | 96 (97) | 88 (91) **lower** | 95 (96) | 96 (97) | 95 (96) |
| hum under the voice | men | 95 (96) | 92 (93) | 94 (96) | 95 (96) | 94 (96) |
| second maker: doubled | women | 38 (62) | 90 (93) higher | 90 (93) higher | 89 (92) higher | 89 (92) higher |
| second maker: doubled | men | 75 (84) | 92 (94) higher | 93 (95) higher | 92 (94) higher | 91 (94) higher |
| second maker: slow | women | 90 (93) | 90 (93) | 90 (93) | 90 (93) | 89 (92) |
| second maker: slow | men | 89 (92) | 90 (93) | 91 (94) | 91 (94) | 91 (94) higher |
| sung fry | men | 81 (89) | 90 (94) higher | 86 (91) higher | 85 (91) higher | 84 (90) |
| folds in turn (Diplophonie) | women | 17 (44) | 50 (67) higher | 45 (64) higher | 44 (63) higher | 25 (51) higher |
| folds in turn (Diplophonie) | men | -4 (31) | 34 (50) | 34 (51) | 32 (49) | 29 (49) |
| doubled, weak pulse hardly there | women | 44 (63) | 2 (39) **lower** | 1 (40) **lower** | -4 (35) **lower** | -8 (32) **lower** |
| doubled, weak pulse hardly there | men | 47 (66) | 30 (56) **lower** | 30 (56) **lower** | 23 (51) **lower** | 11 (46) **lower** |
| deep ordinary speech, 80-120 Hz | women | 78 (85) | 70 (80) | 70 (79) **lower** | 71 (80) | 72 (81) |
| deep ordinary speech, 80-120 Hz | men | 99 (99) | 98 (99) | 98 (99) | 98 (99) | 98 (99) |
| 80-120 Hz, bad microphones | women | -34 (1) | -31 (1) | -33 (1) | -30 (4) | -28 (4) |
| 80-120 Hz, bad microphones | men | 83 (85) | 81 (83) | 80 (83) **lower** | 82 (85) | 82 (84) |
| deep men, webcam | men | 59 (66) | 58 (63) | 58 (64) | 59 (66) | 60 (65) |
| AVID ordinary | women | 85 (90) | 85 (90) | 85 (90) | 85 (90) | 85 (90) |
| AVID ordinary | men | 92 (94) | 92 (94) | 92 (94) | 92 (94) | 92 (95) |
| soft voice | women | 97 (98) | 97 (97) | 96 (97) | 97 (98) | 96 (97) |
| soft voice | men | 98 (99) | 98 (98) | 98 (98) | 98 (99) | 98 (98) |
| as recorded | women | 97 (98) | 96 (97) | 96 (97) | 96 (97) | 96 (97) |
| as recorded | men | 97 (98) | 97 (98) | 96 (97) | 97 (98) | 96 (97) |
| held notes | women | 88 (89) | 76 (77) | 90 (90) | 90 (90) | 90 (90) |
| held notes | men | 60 (60) | 44 (47) **lower** | 60 (61) | 60 (61) | 60 (61) |

- **Real creak**: only candidate 4 loses a cell (slow and irregular, women, -6.7, -10.6 to -1.4). Real doubled voice of women is up by 8 points with candidate 5 (interval -3.6 to +17.5), of men down by 4 (-13.5 to +4.3): neither is certain.
- **Simulated doubled voice** loses where the second pulse is hardly there, as in round 1: the old simulation asks for the double there, the new sound teaches that one pulse is one pulse.

## Where the two guards are lost

New errors against the final network, frame by frame, on the guards' own recordings:

| | n frames | newly wrong | no longer wrong | newly no pitch | of the newly wrong: 1-3 semitones off | an octave off | within 30 ms of an edge of voice |
|---|---|---|---|---|---|---|---|
| ordinary speech, men, candidate 5 | 52,573 | 151 (.29 %) | 59 (.11 %) | 92 (.17 %) | 82 % | 16 % | 88 % |
| the same, candidate 4 | | 143 | 49 | 218 | 85 % | 12 % | 87 % |
| the same, candidate 6 | | 156 | 33 | 194 | 83 % | 12 % | 88 % |
| ordinary speech, women, candidate 5 | 55,381 | 68 (.12 %) | 29 (.05 %) | 130 (.23 %) | 74 % | 18 % | 71 % |
| as recorded, women, candidate 5 | 28,781 | 49 (.17 %) | 40 (.14 %) | 108 (.38 %) | 78 % | 12 % | 78 % |

At most 19 of the men's 151 frames come from one of the 20 speakers. An octave error in ordinary men's speech is added in about 24 frames of 52,573.

## What a review of the plan found, and what was done

| point | settled by |
|---|---|
| Amendment 12's own candidate 4 would draw slow voice an octave high as soon as a microphone in a room hears it | accepted: training clips in places, new frozen cells *webcam* and *room* (4,213 streams, 395 minutes) with 24 limits |
| Made doubled voice with a strong partial at the slow rate asks for something no real voice has | accepted: its pitch label loses weight there (54.8 % of the weight of made doubled voice is left) |
| Octave steps in cells of 3-4 minutes are decided by two or three steps | accepted: pooled over the ordinary and over the slow cells |
| Check 4 of the training sound missed | accepted as harmless, with numbers; the recipe was not changed for it |
| The line rule also holds a wrongly fallen line down | accepted: strength 0, 1 or 2 from the shadow readers; it came out as 0 for all three candidates |
| Twice the weight for all clips breaks slow voice | accepted: the trial broke 11 of 78 practice limits; dropped, two factors instead |
| R1s has frames at the edges of the truth; S5 is no proof; S6 and H2 have never told networks apart | accepted: reported apart, never named as evidence |
| The limits of the cure are out of reach | accepted as likely; no limit was moved |

**The app's kernel needs no change**: the line rule is not used by any candidate, so the page's decoder stays as it is; decoder settings travel in the packed file.

## In 8 bits

Candidate 5, packed like the network of round 1 (2,505,452 bytes, sha256 `7f58a49a3c5d318236360d0aab2539ee3a9d2c613b454343251ecfdd7c8a116b`), run by the app's kernel over all 1,548 recordings of the bench (510 minutes) against the 32-bit network:

| | 32 bits | 8 bits |
|---|---|---|
| selection score | 71.0 | 71.0 (difference -.1 before rounding, 90 % interval -.1 to +.2; limit .3) |
| drops, number of the choice | 14.0 | 14.0 |
| blocking guards missed; single voices past the limit | 3; 0 (the hum guard without the voice detector counted) | the same three; 0 |
| values that differ (n 2,437,302) | | a pitch on one side only .10 %, over 10 cents .25 % |
| CPU per second of sound, files included, low priority beside a training | | 14-17 ms |

`check_pitch.mjs` on three recordings of 10 s: features and the share of posts that differ within its limits (at most .13 %, alarm at .3 %).
The final network without the veto, the rule's choice, is the packed file of round 1 (2,505,388 bytes, sha256 `90acd502169396de8e6aaa48d22424070595d071697cc91327f8178f2f3fbfb0`). The same check: selection score 69.8 in both (difference 0.0, interval -.0 to +.1), drops 14.3 in both, the same guards; a pitch on one side only in .09 %, over 10 cents apart in .25 % of the 2,437,302 values.

## What is missing

1. **The two guards.** Both are about the first and last 30 ms of a voiced stretch in ordinary speech. The next thing to measure is which part of the recipe costs them (the new sound, the places, the fine-tuning), on a set that trials may see, and whether more ordinary speech in the mix brings them back. The limits themselves are tight: the final network passes by .02 and .15 points.
2. **The strong end in women** (R1s 36 %, S4 36 %, S5 strong 28 % half with candidate 5).
3. **Octave steps**: 20-36 a minute in R1 and S1 where 10 were asked for.
4. **The ambiguous case**: slow voice with one strong echo through a low cut. Nothing in the sound decides it within a cycle; only what came before does.

## How often the development sets were used

Bench with the choice of 72 settings: once per candidate, then the stored scores decoded again with the veto, and for candidate 4 also with the final network's setting; candidate 5 once more in 32 and once in 8 bits. Frozen cells: each candidate once; the final network once more without the veto. Hostile sounds: the made held notes once. Shadow readers: heavily, by nine trials (T4-T12), the three candidates and those of round 1. New voices will be less kind than these numbers.

## House rules not fully kept

Candidate 4's training was started a few minutes before the second part of amendment 13 was committed (its recipe did not change and only its training loss had been seen). For a short while five processes ran at once instead of four, and two looks at the processor read 93 and 94 % with other work running beside.

## Not checked

- **Nothing on closed voices**; the private alarm is a separate step, its results are kept outside this repository.
- Real held doubled voice of healthy speakers; real changes between ordinary and doubled voice (T1, L1 and S3 are made from recorded voices).
- Real rooms and real webcams: *webcam* and *room* are made, not recorded.
- Browser, phones, the line as the finished page draws it.
- Whether candidate 5 with another seed would land on the same side of the two guards. The three candidates differ in recipe and seed at once.

## To repeat

`mix_shards.py --first`, `train.py --init=<final network> --steps=12000 --lr=4e-4 --places=.6 --doubled=1.4 --placed=.7 --seed=15`, `mic_sets.py`, `even_sets2.py`, `bench.py --tune`, `even_test.py --rows=<three lists>`. Sources and licences as in round 1.
