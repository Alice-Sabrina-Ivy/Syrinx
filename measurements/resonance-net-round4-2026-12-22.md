# Resonance network, round 4: pitch no longer read as size (2026-12-22)

Plan: [resonance-net-prereg-2026-12-21.md](resonance-net-prereg-2026-12-21.md), section 20 (amendment 7), written and committed before any of these networks was trained. Rounds 1-3 and the confirmation of N3: [resonance-net-2026-12-21.md](resonance-net-2026-12-21.md).
Numbers are women / men in percent of formant change unless it says otherwise. T2 = the network of the present test line, N3 = the network before this round. Public data, development sets only: **no closed set was opened, so nothing here is confirmed on unknown people.**

*(Added 2026-12-26.)* P1 is in the page, as a named exception, and was checked once on closed people: partly passed, with no sign that it reads changes better than N3, [closed-check-2026-12-26.md](closed-check-2026-12-26.md).

## Result

- **The main fault is cured.** Same tract, pitch from 100 to 230 Hz: on two makers of physical voices that took no part in training (tube, diffTLM) and on real readers whose pitch was moved, N3 read +1.0 to +4.8 % more "size", P1, P2 and P3 read -.4 to +.7 %. On the third maker (CHIMERA, trained on by P2 and P3) N3 has +5.5 / +5.4, P1 +.7 / +1.6; on the bench's own readers N3 +1.8 / +2.5, the new ones -.4 to +1.1. T2 has -2.9 to +1.9.
- **The cause was the one the plan names:** the readers' constants took the network's own pitch error into the labels. With the guard on them, and size moves that do not go with the reader's pitch, most of the fault is gone after 2,000 steps.
- **No network keeps all three first limits (A1, A1b, B1) for women and men.** So, by the rule, nothing goes to confirmation. **The rule names P3** (7 limits broken; P2 8, P1 11, N3 11, T2 15).
- P1, P2 and P3 all keep every limit on pitch in running speech (A1, A1b, A2); held vowels of the tube still move (D1). Each misses the size step on a maker that counts for it: P1 reads 1.12 of it for CHIMERA's women (limit 1.10, 90 % interval 1.04-1.13), P2 and P3 read .85 and .83 for the tube's women (limit .90; .84-.86, .82-.83). CHIMERA's women are under the limit too for P2 and P3 (.88, .86), which the plan does not count because they trained on that maker. Counted, P3 would have 8 and P2 9 against P1's 11: the same choice.
- **P3 paid for it.** Against N3 its Q is equal for women and worse for men (+.33, 90 % interval +.22..+.43, same 24 men), it takes a little longer (halfway 1.36 / 1.34 s against 1.18 / 1.24) and has more moments over 8 % wrong (everyday 2.6 / 1.3 % of the time against 1.7 / 1.5; damaged sound 4.4 / 4.1 against 2.3 / 3.8).
- **P1 kept more of what N3 was good at** (Q 5.45 / 4.62, wobble 1.42 / 1.32 %, everyday over 8 % wrong 1.6 / .6 %), but shows changes smaller (.82 / .88 of a step as displayed; P3 .89 / .91, N3 .86 / .92), leaves the held /i/ of the tube as it was and weighs the single formants worse. One seed each: the plan says that this cannot separate two networks that stand this close.
- **Still open:** when somebody goes to a high, *light* voice within 5 s, the new networks show less than half of a real 12 % change (6 women, 6 men: P3 5.0 / 2.4 %, P2 5.4 / 2.6, P1 4.9 / 4.5). T2 shows 3.9 / 7.1, N3 7.2 / 8.2, but both read a rising pitch in a light voice as size (men +5.2 and +3.9 % per 100 to 230 Hz), so part of that is the old fault. Another person's voice in a pause still moves the line (14 / 16 %; left to the app's gate, as planned).
- **Then we tried to break them** (section "Trying to break them"; development voices, one seed, no pass of the plan). Seen through the page's own rules, a changed pitch alone moves P1 and P3 almost never (over 5 % off in 1 % of the time, T2 in 11 %); they show a real change of 6 % as 2 to 5 % after 5 s, one of 12 % as 7 to 12 %; another person's voice in a pause and one sung vowel after a pause are shown as the user's size by all. **Advice: P1 for the test page, not P3 and not T2**, with the words of that section, and still marked as a trial.

## What was trained

| | P1 | P2 | P3 |
|---|---|---|---|
| start, steps | N3's averaged weights, 8,000 | same | same |
| constants back at the measured places, guard, balanced size moves, new pitch step, pitch finder down to 45 Hz | yes | yes | yes |
| pairs of the same passage at two moves and pitches | - | 6 + 2 per step, weight 1 | weight 2 |
| formants' own moves | x 1 | x 1.5 | x 1.5 |
| exactly known CHIMERA voices | - | 15 % of the rows | 15 % |
| readers kept out of training, share of a move read, clean (raw) | 1.07 / 1.04 | .97 / 1.00 | .94 / .99 |

- **Why P3 is what it is:** the plan allows one more network, by the first rule that fits the better of P1 and P2. P2 broke fewer limits (8 against 11) and its size step was under the limit, so: P2's recipe, pairs with twice the weight. It did not help: the tube's women went from .85 to .83. Stronger pairs make the reading quieter, not larger.
- The exact voices: 600 bodies, 1,200 clips of 10 s, right values spread 9.8 %, their correlation with ln pitch +.01. They keep away in size and pharynx length from the 6 + 6 development bodies and from the 6 + 6 first planned for confirmation. They cannot keep away from the 12 + 12 added since ("more"), because they fill the space. CHIMERA is therefore no judge for P2 and P3, and is marked (own).
- P3 stopped once near step 7,300 with an illegal memory access on the card, at the same minute as errors of the graphics driver in the system log, and went on from its checkpoint at step 7,000 with the same steps. Losses and scores show nothing unusual.
- What the trainer watched every 2,000 steps, in the network's raw unit (women / men):

| step | tube | diffTLM | readers | share of a size step: tube | readers |
|---|---|---|---|---|---|
| 0 (N3) | +3.9 / +5.6 | +2.5 / +1.1 | +2.1 / +2.5 | .89 / 1.06 | .98 / 1.04 |
| P1: 2,000 | +.5 / +1.9 | +1.0 / +.1 | +.3 / +.8 | .97 / 1.02 | 1.09 / 1.03 |
| 8,000 | -.3 / +1.3 | +.4 / +.3 | -.2 / +.5 | .97 / .98 | 1.07 / 1.05 |
| P2: 2,000 | +.8 / +.8 | +.8 / +.3 | -.1 / +.7 | .84 / .93 | .97 / .98 |
| 8,000 | -.3 / +.5 | +.3 / +.3 | .0 / +.3 | .84 / .95 | .98 / 1.00 |
| P3: 2,000 | +.9 / +.5 | +.7 / +.3 | -.1 / +.7 | .82 / .93 | .93 / .95 |
| 8,000 | -.4 / +.2 | +.3 / +.2 | -.1 / +.4 | .80 / .94 | .95 / .98 |

## Every limit

Bold = missed by women or men. "No loss" = no guard that N3 keeps was lost there. Tube 17 + 17 bodies, CHIMERA 18 + 18, diffTLM 10 + 10, readers 32 + 32 (the shipped line: only the voices without breath). Q, response, speed: 24 + 24 people in 13 conditions, the shipped line 12 + 12 of them.

| | limit | P1 | P2 | P3 | N3 | T2 | shipped line |
|---|---|---|---|---|---|---|---|
| A1 pitch 100 -> 230 Hz, same tract, tube | ±2 | -.4 / +.7 | -.3 / +.4 | -.4 / +.0 | **+3.6 / +4.8** | **-2.8 / -2.9** | +1.0 / +.1 |
| A1 pitch 100 -> 230 Hz, same tract, CHIMERA | ±2 | +.7 / +1.6 | +.2 / +.1 (own) | +.1 / +.3 (own) | **+5.5 / +5.4** | +1.9 / +.3 | **+3.3 / +2.4** |
| A1 pitch 100 -> 230 Hz, same tract, diffTLM | ±2 | +.1 / +.3 | +.3 / +.2 | +.2 / +.2 | **+2.4 / +1.0** | +1.8 / +.4 | **+3.0 / +.6** |
| A1b pitch 100 -> 230 Hz, same tract, readers | ±1 | -.2 / +.5 | +.0 / +.4 | -.1 / +.4 | **+2.1 / +2.4** | -.2 / -.1 | **+.2 / +1.2** |
| A2 pitch 100 -> 230 Hz, bench, readers, clean | ±2 | -.4 / +.9 | -.2 / +1.1 | -.3 / +1.0 | **+1.8 / +2.5** | -1.3 / -.0 | - |
| A2 pitch 100 -> 230 Hz, bench, readers, light 12 dB | ±3 | -1.4 / +1.7 | -.7 / +1.3 | -.7 / +1.6 | **+1.7 / +3.9** | **+.3 / +5.2** | - |
| B1 share of a size step, tube | .90-1.10 | .94 / .92 | **.85 / .96** | **.83 / .97** | **.85 / 1.02** | .95 / 1.00 | **.45 / .97** |
| B1 share of a size step, CHIMERA | .90-1.10 | **1.12 / .99** | .88 / .97 (own) | .86 / .97 (own) | .94 / 1.04 | .96 / 1.09 | **.72 / 1.14** |
| B1 share of a size step, diffTLM | .90-1.10 | .95 / .93 | .95 / .97 | .95 / .98 | **.90 / .92** | .93 / 1.01 | **.89 / .90** |
| B1 share of a size step, readers | .90-1.10 | 1.01 / 1.00 | .99 / 1.01 | .99 / 1.01 | .94 / 1.00 | 1.05 / 1.09 | .95 / 1.00 |
| B2 response without the lag, clean, all | .90-1.10 | .94 / .95 | .96 / .99 | .96 / .99 | .93 / .96 | 1.06 / 1.06 | - |
| B2 response without the lag, clean, steps up | .85-1.15 | .95 / 1.01 | 1.00 / 1.04 | .97 / 1.05 | 1.01 / .98 | **1.09 / 1.19** | - |
| B2 response without the lag, clean, steps down | .85-1.15 | .87 / .93 | .91 / .89 | .90 / .86 | .88 / .96 | 1.07 / 1.00 | - |
| B3 response shown, clean, share of an ideal line's | >= .92 | **.91 / .96** | 1.00 / 1.02 | 1.00 / 1.03 | .94 / .97 | 1.04 / 1.05 | - |
| B4 share of a step with the pitch kept, women and men apart by | <= .08 | .02 / .02 | .02 / .02 | .03 / .03 | .06 / .06 | .03 / .03 | .06 / .06 |
| C1 guard 9: F2 alone, voices | .25 ±.08 | **.21 / .17** | no loss | no loss | no loss | no loss | - |
| C1 guard 9: F2 alone, rebuilt | .25 ±.08 | **.16 / .13** | no loss | no loss | no loss | no loss | - |
| C1 guard 9: F3 alone, voices | .30 ±.08 | **.39 / .34** | no loss | no loss | no loss | no loss | - |
| C1 guard 9: F3 alone, rebuilt | .30 ±.08 | **.42 / .34** | **.39 / .36** | no loss | no loss | no loss | - |
| C1 guard 9: F4 alone, voices | .30 ±.08 | **.21 / .20** | no loss | no loss | no loss | **.24 / .17** | - |
| C1 guard 10: place error, Hillenbrand speakers (SD) | <= 2.2 | **2.25** | no loss | no loss | no loss | no loss | - |
| C1 guard 2: halfway, clean (s) | <= 1.3 | no loss | **1.38 / 1.50** | **1.36 / 1.34** | no loss | **1.32 / 1.36** | **3.80 / 3.40** |
| C1 guard 2: 90 %, clean (s) | <= 2.6 | no loss | **2.30 / 2.92** | **2.38 / 2.76** | no loss | **2.62 / 3.00** | **never** |
| C1 guard 3: wobble, 90 s unchanged | <= 1.7 / 1.9 | no loss | **1.72 / 1.56** | **1.74 / 1.69** | no loss | **1.77 / 1.78** | **2.06 / 2.09** |
| C2 Q (N3's + .15) | 5.57 / 4.93 | 5.45 / 4.62 | **5.53 / 5.16** | **5.51 / 5.11** | 5.42 / 4.78 | **5.49 / 5.28** | **9.47 / 9.04** |
| D1 held /i/ of the tube, 100 -> 230 Hz | 16 / 22 | **+31.2 / +44.3** | +13.9 / +11.7 | +6.6 / +14.5 | **+32.1 / +43.9** | **+12.2 / +24.5** | - |
| D1 held /u/ of the tube, 100 -> 230 Hz | 16 / 11 | +6.0 / +4.8 | **-2.6 / +16.1** | **+3.5 / +23.2** | **+31.2 / +22.6** | +3.1 / -.2 | - |
| D1 people low to high /a/, read minus measured (n 100 + 100) | ±4 | **-4.6 / -3.6** | -3.2 / -.7 | **-4.4 / -.5** | +.0 / +.2 | -3.4 / -3.5 | - |
| D1 people low to high /i/, read minus measured (n 100 + 100) | ±4 | +.7 / +.6 | +1.6 / +.9 | +1.5 / +.9 | +2.8 / +2.0 | +1.3 / -1.4 | - |
| D1 people low to high /u/, read minus measured (n 100 + 100) | ±4 | **-6.9 / +3.5** | **-3.5 / +4.1** | -.9 / +3.9 | **+9.9 / +8.9** | -.1 / +1.0 | - |
| D2 listeners' dark - bright, pitch out (n 387 + 403) | >= .48 / .53 | .49 / .55 | .48 / .55 | .49 / .54 | .50 / .56 | .49 / .56 | **.29 / .35** |

- **Guards by number:** P1 loses 9 (five lines about single formants) and 10 (2.25 against 2.2), P2 loses 2, 3 and 9, P3 loses 2 and 3. For P2 and P3 no half-life of the readout keeps speed and calm together; theirs is 3 s, P1's 2.5 s, N3's 1.5 s.
- Counted by guard instead of by line, P3 still breaks the fewest (6; P1 and P2 7 each).
- **Kept by all three:** true stated error (real / stated .79-1.04 in the four groups), confidently wrong at most 2.1 % of the shown time, everyday noises in a pause .10-.15 / .07-.11 % in the median, first value after a voice starts 2.5-2.9 / 2.4-2.7 % off after 1 s, women above men (AUC .97, 1.00, .99), dark - bright of the listeners with pitch taken out.
- **A change of 5 to 6 %** on a long steady stretch is read as .95 / .98 of its size by P3 (P1 .88 / .94, N3 .92 / .96, T2 1.03 / 1.05), but it is halfway there only after 1.7 / 1.8 s (P1 1.6 / 1.7, N3 1.4 / 1.5, T2 1.4 / 1.4). The goal "about 5 % within 1 to 1.5 s" is met by none of the networks at the balanced setting.
- Told from none in one pair of 5 s readings, everyday sound: 43 / 36 % (P1 36 / 33, N3 38 / 36), claimed where there is none 11 / 10 % (P1 4 / 4, N3 10 / 1).
- Held /i/ of the tube at 100 Hz is read 20 to 33 % under the same body's running speech by N3, P1 and T2, with high certainty; at 230 Hz it is not. Real people's /i/ is read right by all. It looks like a peculiarity of that vowel in the tube, which P2 and P3 follow less.

## Looking at the lines

Twelve voices that speak at 100 and at 230 Hz in turn, 6 s each (4 physical bodies, 2 diffTLM voices, 2 readers with the same tract; 4 bodies that are also 10 % smaller at 230 Hz), last 3 s of each stretch:

| | P1 | P2 | P3 | N3 | T2 |
|---|---|---|---|---|---|
| same tract, high minus low: median of 8 | +.2 | +.2 | +.1 | +2.3 | +.2 |
| ... the largest | +1.5 | -1.0 | -1.1 | +4.9 | -2.7 |
| 10 % smaller: median of 4 | 8.0 | 7.9 | 7.1 | 12.1 | 8.3 |

The four bodies whose tract really gets 10 % smaller with the higher pitch, one by one (tube woman, tube man, CHIMERA woman, CHIMERA man): P1 6.9, 6.4, 13.0, 9.2; P3 4.4, 5.7, 8.8, 8.4; N3 9.3, 11.8, 12.4, 14.4 (its pitch error included); T2 5.6, 6.0, 10.6, 11.2. **So within a 6 s stretch P3 shows about half of the tube's change.** One voice each, so only an example of the size step that is too small above.

N3's line climbs with every jump of the pitch, those of P1, P2 and P3 stay flat, T2's falls for the tube and rises for CHIMERA. Beside these, pictures of 8 live and 4 switching streams each for P1 and P3: both follow the steps much like N3, a little later and with fewer jumps; with one man's light high voice P3 stayed where it was for most of the time.

## The exported network (P3)

- 2,512,588 bytes, int8, format of the app's own kernel, constants in the header, sha256 `f8340e36c3c97e49e682bfb3849fc99ba207856ca0ef69f72f76478a44aa2bdf`. Not in the repository.
- **Same answers:** kernel against 32 bit on 8 clips (4,800 steps): median .015 %, 99 of 100 under .09 %, worst .17 % where the network is sure, .84 % anywhere. The app's whole path (features and kernel): median .012-.026 %, worst .30 %.
- **Same scores:** the int8 weights over everything: Q 5.51 / 5.12, the same 7 limits broken, all cells within .3.
- **Cost, whole path at 48 kHz on a busy PC, in turn with the others, five batches of 12 runs:** medians 14.9-24.4 ms per second of sound (N3 14.2-23.0, T2 9.6-13.7). The network has N3's size, so it costs what N3 costs (limit 25).
- For the displays: typical man -6.2, typical woman +10.6 (120 + 120 readers); 10-90 % of 5 s readings -13.0 to +.3 and +3.6 to +17.4; the same formants in another reading +/-1.9.

## Trying to break them

Plan: amendment 8 (section 21 of the plan), written before any of these sounds was made. As nothing goes to confirmation, no closed set was opened. Every line below is what the page would draw: its own resampler, voice detector, whose-voice rule, kernel and rules for a value "of now" (as of 2026-12-22); the study's readout without the page's rules gives the same picture with up to 11 points more time shown.
S0 = the shipped line. 8 + 8 new tube bodies with a voice source of our own, 8 + 8 LibriSpeech readers (dev-clean, in no training), 9 + 11 singers (VocalSet, CC BY 4.0, Wilkins et al. 2018), 6 + 6 whisperers and 8 + 12 creaking voices used before; 1,462 streams, 9 hours. "Over 5 %" = share of the shown time in which the value is more than 5 % from the truth. With 8 voices in a group a single row is rough: one voice that fails is 12 points. Intervals over persons stand with the advice.

### Same tract, other pitch

Time over 5 %, women / men:

| | P1 | P3 | N3 | T2 | S0 |
|---|---|---|---|---|---|
| tube, everything said at 225 instead of 105 Hz | 0 / 0 | 0 / 0 | 0 / 18 | 13 / 4 | 2 / 4 |
| tube, speech climbing from 90 to 300 Hz | 0 / 0 | 0 / 0 | 5 / 15 | 6 / 3 | 10 / 4 |
| tube, turns of 5 s, deep and high | 0 / 0 | 0 / 0 | 1 / 4 | 6 / 6 | 9 / 2 |
| readers, the same turns | 3 / 1 | 5 / 1 | 5 / 6 | 4 / 2 | 8 / 3 |
| ... the high voice light, breathy and 10 dB softer | 2 / 2 | 3 / 2 | 2 / 6 | 3 / 4 | 5 / 14 |
| tube, two octaves up and down in one breath on /e a o u/ | 0 / 0 | 0 / 0 | 1 / 2 | 12 / 12 | 30 / 22 |
| ... on /i/ | 4 / 0 | 0 / 2 | **77 / 52** | **77 / 91** | 24 / 56 |
| tube, a melody with vibrato | 0 / 0 | 0 / 0 | 0 / 0 | 12 / 4 | 4 / 1 |
| **all 17 stretches** | **.8 / .5** | **1.0 / .4** | 6.5 / 8.2 | 11.5 / 11.0 | 13.2 / 12.3 |
| time with a false "brighter" or "darker" | 1.3 / .0 | 1.0 / .0 | 5.3 / 6.9 | 9.3 / 7.4 | 12.3 / 10.7 |

- The /i/ slide sends N3 17 to 24 % and T2 10 to 18 % down, N3 without a warning. P1 fails with one of the 8 women (-24 %), P3 with nobody (farthest -1.4 % after 2 s).
- The false words with the readers come from one woman (P3: two of the eight), who reads differently from one part of the same recording to the next with every network.
- **Part of the calm is memory, not reading.** On one sung or sliding vowel the lines of P1 and P3 stand where the speech before had put them. If the tract gets 10 % smaller while the pitch slides up an octave on /a/, P1 stays 6.6 / 5.6 % behind (median), P3 4.0 / 2.0 %.

### A real change

Turns of 5 s, value at the end of the changed turns minus the end of the deep ones, medians, women / men:

| true change | | P1 | P3 | N3 | T2 | S0 |
|---|---|---|---|---|---|---|
| +5.6 with the pitch going up | tube | 2.6 / 2.8 | 2.2 / 2.6 | 5.7 / 6.8 | 2.5 / 3.2 | 1.3 / 3.1 |
| +5.6, same pitch | tube | 3.2 / 2.8 | 2.5 / 3.0 | 3.2 / 4.9 | 4.5 / 7.4 | 1.7 / 1.6 |
| -5.6 with the pitch going up | tube | -2.5 / -2.0 | -3.1 / -2.4 | **-.9 / -.5** | -7.1 / -6.9 | -2.7 / -4.8 |
| +6 with the pitch | readers | 4.4 / 3.8 | 3.9 / 4.0 | 5.8 / 6.2 | 6.0 / 5.1 | 1.9 / .9 |
| -6 with the pitch going up | readers | -3.3 / -4.8 | -3.9 / -4.6 | -3.0 / -3.3 | -6.4 / -7.1 | -.6 / -1.9 |
| +11.3 with the pitch | tube | 8.5 / 7.2 | 7.5 / 6.6 | 10.2 / 12.6 | 8.2 / 8.6 | .9 / 5.6 |
| +11.3, same pitch | tube | 7.9 / 7.8 | 7.3 / 6.8 | 8.5 / 8.3 | 8.7 / 11.0 | 1.5 / 6.6 |
| +12 with the pitch | readers | 12.1 / 9.6 | 10.9 / 9.5 | 11.5 / 11.5 | 11.9 / 11.0 | 3.9 / 4.8 |
| +12, the high voice light and softer | readers | 10.3 / 9.1 | 9.9 / 8.4 | 10.5 / 11.6 | 10.0 / 10.6 | 3.2 / 5.1 |

- **N3's fuller steps are partly its pitch error:** with the same pitch it shows about what P1 shows (men's small step excepted), and a tract that gets larger while the pitch rises it hardly shows at all.
- **After 5 s P1 shows about half of a small change of the tube and two thirds of a reader's; of a large one two thirds to all.** Halfway up a large one it is after .9 to 1.8 s (P3 .9 to 1.8, N3 .4 to 1.7, T2 .5 to 2.6, S0 2.4 s to never).
- The page says the right word at the end of a 12 % turn in 91 to 100 % of cases (P1), of a 6 % turn in 10 / 12 % (tube) and 54 / 52 % (readers): its limit of 4.5 % is higher than what is shown.
- **Back in the first voice, the word stays too long:** after a 12 % turn "brighter than your start" stands for 44 to 57 % of the 5 s after it (P1; P3, N3 and T2 34 to 68 %), about 2.5 s.

### Everything else

Time over 5 %, women / men. The last columns: what somebody would see (with P1 unless it says otherwise), and whether the app needs a rule of its own.

| | P1 | P3 | N3 | T2 | S0 | what is seen | own rule? |
|---|---|---|---|---|---|---|---|
| creak and doubled periods, readers | 4 / 1 | 4 / 1 | 5 / 4 | 4 / 8 | 6 / 7 | nothing, the line stays | no |
| real creak | 2 / 4 | 4 / 4 | 5 / 8 | 5 / 5 | 10 / 34 | nothing | no |
| real whisper (no exact truth) | 19 / 24 | 20 / 43 | 23 / 49 | 20 / 31 | 14 / 37 | 3.1 / 3.6 % brighter; "brighter" in 19 / 25 % of the time | say it in the text |
| only back vowels (/o u/), tube | 9 / 0 | 64 / 27 | 0 / 9 | 59 / 8 | 24 / 20 | a little darker (-3.5 / -.4); P3 -6.7 / -2.4, "darker" for a quarter to half of the time | no with P1, yes with P3 |
| only front vowels (/i e/), tube | 0 / 0 | 0 / 16 | 2 / 16 | 42 / 25 | 1 / 15 | nothing | no |
| singing scales on one vowel after speech | 6 / 6 | 3 / 9 | 7 / 14 | 34 / 44 | 15 / 8 | the line stands still or goes out (shown 88 / 72 %) | see below |
| **singing on one vowel with nothing before** | 99 / 50 | 30 / 77 | 63 / 68 | 64 / 67 | 74 / 82 | mostly no value (shown 14 / 11 %), but what is shown is often wrong, women's /i/ by -11 % | **yes** |
| voice 16 dB softer over a room's noise | 26 / 31 | 34 / 35 | 28 / 30 | 33 / 24 | 46 / 67 | follows; most of it is the return from an 8 % change (from 2 s on 9 / 15 %) | no |
| voice 24 dB softer | 29 / 24 | 31 / 32 | 29 / 30 | 29 / 29 | 68 / 62 | goes out for 39 / 48 % of the time; follows an 8 % change late, then -.8 to +1.8 % off | no |
| second person at the same time, 15 dB softer | 2 / 10 | 4 / 8 | 3 / 12 | 2 / 3 | 8 / 24 | nearly nothing | no |
| ... 6 dB softer | 9 / 44 | 16 / 40 | 14 / 44 | 24 / 33 | 16 / 54 | pulled to the other voice, -1.7 / +3.5 % | text |
| **video of another voice in a pause, 6 dB softer** | 84 / 83 | 90 / 84 | 92 / 86 | 88 / 83 | 51 / 69 | **the other person's size as the user's**, 15 / 17 % off, shown in 88 / 94 % of the time | **yes** |
| ... 12 dB softer | 84 / 87 | 86 / 86 | 87 / 88 | 82 / 81 | 44 / 67 | the same, shown 56 / 71 % | **yes** |
| ... 18 dB softer | 0 / 0 | 0 / 0 | 14 / 0 | 0 / 0 | 16 / 52 | nothing (shown 4 / 5 %) | the page has it |
| ... the first 2 s after it (6 dB) | 41 / 49 | 49 / 53 | 31 / 33 | 52 / 65 | 97 / 95 | the wrong word stands on, right again after 2 s | yes |
| film with music in a pause, 8 dB softer | 30 / 37 | 27 / 40 | 27 / 47 | 25 / 48 | 25 / 53 | sometimes the film's voice | yes |
| music alone in a pause | 6 / 19 | 5 / 23 | 8 / 21 | 29 / 43 | 12 / 31 | mostly out (shown 25 / 37 %) | no |
| telephone | 3 / 0 | 4 / 0 | 5 / 0 | 12 / 0 | 22 / 40 | right | the page has one |
| 9 others: clipped by 10 dB, level jumps, holes, digital silence with clicks, lost packets, hum, wind, walking away, other microphone | 3 / 2 | 5 / 0 | 3 / 2 | 4 / 2 | 12 / 16 | right; medians within .8 % | no |
| clipped by 20 dB: the voice as it was, 8 % changed | 5 / 0, 42 / 39 | 5 / 0, 44 / 38 | 4 / 0, 37 / 34 | 18 / 11, 43 / 28 | 8 / 46, 56 / 87 | a change is shown too small, the line out for a quarter to a fifth of the time | "too loud" |
| 44.1 kHz sound taken for 48 kHz | 79 / 84 | 74 / 83 | 81 / 83 | 82 / 84 | 48 / 51 | everything 8 % brighter: right for the sound it gets | the true rate, never a guessed one |

- **Wrong without a warning, by the plan's rule** (over 3 % of the shown time more than 5 % and 2.5 stated errors off, or real over 1.5 times stated error, for women or men): P1 in 36, P3 in 45, N3 in 46 of 108 stretches. Most of it is the second after a true change, which no stated error can know of; from 2 s on: P1 14, P3 17, N3 18, most of them other voices, 12 % steps and the wrong sampling rate. T2 and S0 state no error, so nothing on the page could say when they are wrong.
- **After a pause every reading starts afresh** (the page's rule since a second voice was shown at the first one's place). So the row "nothing before" is also every held or sung vowel after a pause of 1.5 s. Read afresh after speech, P1 is over 5 % off in 44 / 31 % of the 24 / 25 % of the time in which it shows something (P3 36 / 38 % of 15 / 12 %). The rule for held vowels does not catch a melody (it held in 9 / 21 % of the time).
- **Nothing looks ahead:** in the page's real worker 4,620 posts of each of P1, P3 and N3 were the same whatever came after them (another voice, noise, silence, a click, no numbers); the first difference describes sound .03 s after the change. The scored values are the worker's (1,468 posts, difference 0).
- **Absurd samples** (no number, infinity, 1e30, 1e6, 1e-42, a constant, a full-scale square wave; the pitch side undisturbed): all posts come and are numbers, no restart; single samples change nothing, a second of them .2 to 1.0 % in the median (largest 5.5 %).

### Which network, and what the page must say

By the order set before (same tract first, then real changes, then the rest, then time shown): P1 and P3 are equal in the first and close in the second, P1 is better in the third. Per person, over all stretches with a known truth, P1 minus P3, points of time over 5 %: tube -3.5 [90 %: -4.2, -2.7] / -2.6 [-3.2, -1.9], readers -2.1 [-2.7, -1.5] / -1.3 [-1.9, -.7]; with a false word -2.8 / -2.7 and -1.2 / -.7. P1 minus T2: -12.2 / -7.9 and -1.7 [-3.3, -.4] / -.5 [-1.5, +.8]. P1 minus N3: -4.8 / -5.8 and .0 / +.2.

**Advice: P1 for the test page now.** It is not a pass: it misses 11 limits of the plan (P3 7, T2 15), among them the weights of single formants and the tube's held /i/ at 100 Hz, and P3 follows a size change on one held vowel better. One seed each, development voices, and the choice between P1 and P3 was made on these very sounds. No network is ready to lose the word "trial".

What the page must say, or not say:

1. "When you speak, a higher or lower pitch alone does not move this line" may be said (not of held vowels: D1 above). "It shows how much you changed" may not: "Small changes are shown smaller than they are, and it takes a few seconds. Hold the voice for 5 s or more."
2. "Speak, with changing sounds. One held or sung vowel cannot be read": and the value must not stay looking alive then.
3. "It cannot tell whose voice it hears: a video, or somebody near, is shown as yours. Use headphones." The rule at 12 dB helps only against what is much softer.
4. "Whispering reads a little brighter."

Rules the page still needs: (a) no first value after a pause until there was running speech, not one vowel; (b) words that go when the voice is back: they stand about 2.5 s too long; (c) with P1 the words could come earlier: said from 3.5 % on and gone under 2 % (instead of 4.5 and 3), the right word at the end of a 6 % turn goes from 10 / 12 to 31 / 54 % (tube) and from 54 / 52 to 78 / 69 % (readers), false words with the same tract from 0 / 0 to 0 / 0 and from 3 / 0 to 5 / 0 %. (c) was found on these sounds and has to be tested on others; for (a) and (b) nothing was tried.

### What changed while it was being done

- The readers were first compared with another half minute of the same reading. One woman reads there about 5 % differently, for every network, so all are now compared with the untouched recording of the same half minute. This was decided on seven women's first numbers, for all networks alike.
- Added after the first numbers were seen: size without pitch, pitch and size together on one vowel, and the vowels with nothing before them. The columns "from 2 s on" too.

## How often the development sets were looked at

Each of P1, P2 and P3 was scored on the whole bench once at its end (P1's and P2's tables were drawn again beside P3), P3's int8 copy once. The trainer looked at the physical voices and the 32 + 32 readers five times per network (six for P3). The review of the plan had trained nine short trials on the same sets before. The limits, the readout and its fit were not changed after a score was seen; only P3's recipe depended on scores, by the rule above. The sounds of "Trying to break them" were scored for all lines together, several times while the program was being finished; networks, constants and readout were not changed.

## Not checked

- A second seed; 24,000 steps from zero; larger networks. Unknown people: the closed bodies, Common Voice and Saarbruecken people stay closed.
- Why the size step of high physical voices (women of the tube and CHIMERA) falls from .94 and 1.12 (P1) to .83-.88 when pairs, exact voices and larger own moves come in together. They were not tried one by one.
- Real people who change pitch and tract by themselves, as in training; the vowel comparison above uses people's own low and high pitch, with a measure that is itself 4 to 5 % off for women.
- P1 on the private recordings (the alarm that was run for P3), and as an exported file over the whole bench. In the attack its int8 file was heard; on the tubes its values are .04 % from the 32 bit ones in the median, 99 of 100 under .6 %.
- Phones, Safari, the network inside the running app. The attack used the app's modules and its real worker under Node, not a browser, and played nothing over a loudspeaker: the video, the second person and the microphones are computed.
- Real people whose tract size changes with the pitch and is measured; for singing and whisper the truth is not known.

## How to run it

`scripts/resonance/net/train.py` (`--init --balanced --bigger --same --exact --ruler`, per network `guard twins pair exact`), `scripts/resonance/net/exact.py` (exact voices), `scripts/resonance/net-bench/physical.py make --part=more`, `scripts/resonance/net-bench/round4.py --nets=P1,P2,P3` (every number of the table above in one command, about a minute per network).

The attack: `scripts/resonance/net-bench/breaking.py` (`tubes`, `size`, `readers`, `control`, `people`, `cold`), then `breaking.mjs` (what the page makes of them; `--worker` = the future, absurd samples), `gate.mjs --shipped=all` (the shipped line) and `breaking_score.py --singers --pairs=P1-P3,P1-N3,P1-T2`; `--check` compares its reading with the page's own.
