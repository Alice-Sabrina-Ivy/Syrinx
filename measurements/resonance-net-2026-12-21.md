# Resonance network: training rounds, choice and confirmation (2026-12-21 / 22)

Plan: [resonance-net-prereg-2026-12-21.md](resonance-net-prereg-2026-12-21.md) (rules in sections 4, 5, 7, 8 and 12; changes made during the work in sections 14-18). Code: `scripts/resonance/net/` (training, export), `scripts/resonance/net-bench/` (scores). Public data only.
Numbers are women / men, in percent of formant change, unless it says otherwise. T2 = the network of the present test line; S0 = the shipped line. **The confirmation comes first; everything from "Result" on is from the development sets and was written before the closed sets were opened.**

## Confirmation (2026-12-22)

**N3 did not pass. It is neither a success nor a partial success.** It is clearly better than the shipped line and somewhat better than T2, and its stated error held on people it had never heard. It misses the plan's goal for Q, and seven guards.
The frozen file (sha256 `efc11786...2265a0`), its readout and its constants were scored once, at 7:57 AM US Central, on sets that no step of this study had used. Nothing was fitted again. How it was to be done was written down before (plan, section 18).

- **Q 5.24 / 4.69** (24 + 24 people, 13 conditions; 90 % interval 4.89-5.64 / 4.25-5.07). T2 5.79 / 5.44, T2 with its slow correction 6.53 / 5.91 and the shipped line 8.67 / 8.44 (both 12 + 12 of the same people), pitch alone 6.83 / 6.77.
- **Against T2: .91 [.86, .96] / .86 [.82, .90].** Success needed .80, partial success .90. With T2's better divisor (information only): .94 [.89, .99] / .89 [.85, .93]. Against the shipped line: .62 / .60.
- The development scores were 5.42 / 4.78, so the choice did not lean on luck there.

### Every criterion

| criterion | limit | N3 | T2 | |
|---|---|---|---|---|
| Q | <= 4.3 | 5.24 / 4.69 | 5.79 / 5.44 | **failed** |
| Q against T2 | <= .80 (partial .90) | .906 / .862 | | **failed, partial failed (women)** |
| Q against the shipped line | < 1 | .62 / .60 | | passed |
| ... everyday, against T2 | <= .95 (partial 1) | .94 / .96 | | **failed (men)**, partial passed |
| ... voice conditions | <= .95 (partial 1) | .96 / .93 | | **failed (women)**, partial passed |
| ... damage | <= .85 (partial 1) | .89 / .90 | | **failed**, partial passed |
| ... light voices | <= .85 (partial 1) | .88 / .75 | | **failed (women)**, partial passed |
| guard 1, response: clean | .90-1.10 | .83 / .97 | 1.06 / 1.10 | **failed, partial failed** |
| ... everyday, voice, damage, light | .85-1.15 | .84 / .94, .81 / .93, .68 / .80, .81 / .97 | 1.05 / 1.09, .99 / 1.06, .84 / .87, .87 / 1.05 | **failed** |
| ... second-lowest voice: damage, light | >= .60 | .41 / .55, .59 / .61 | .33 / .49, .57 / .66 | **failed** |
| guard 2, speed (clean: halfway, 90 %) | 1.3, 2.6 s | 1.08 / .90, 1.74 / 1.90 | 1.38 / 1.16, 3.10 / 2.48 | passed |
| guard 3, wobble | <= 1.7 / 1.9 | 1.77 / 1.92 | 2.10 / 1.92 | **failed**, narrowly |
| guard 4, pitch 100 to 230 Hz: clean, webcam, codec, light 12 dB | 2, 3, 3, 3 | 1.7 / 1.9, 1.1 / .8, 2.0 / 2.8, 1.6 / 3.0 | 0 / -.6, -.2 / -.6, 1.8 / 2.7, 1.2 / 4.2 | passed |
| ... light 6 dB, light 0 dB | 3 | 1.4 / 3.4, 2.5 / 4.6 | 1.5 / 4.9, 2.9 / 5.7 | **failed (men)** |
| guard 5, everyday sound in a pause: median, 9 of 10 | 1, 3 | .05 / .11, .66 / 1.07 | .57 / .51, 14 / 12 | passed |
| ... another voice in a pause, median | 2 | 15 / 14 | 16 / 14 | **failed** |
| guard 6, real / stated error, four groups | .75-1.30 | .88-.95 / .88-.97 | states none | passed, partial passed |
| guard 7, confidently wrong: everyday, voice, damage, light | 3, 3, 6, 3 % | 1.2 / .9, .7 / 1.2, 2.2 / 2.6, 1.0 / .8 | 16 / 8, 12 / 11, 37 / 32, 40 / 42 | passed, partial passed |
| guard 8, shown: everyday, voice, light 12, light 6 | 95, 90, 80, 70 % | 96 / 98, 97 / 97, 94 / 97, 86 / 92 | always | passed |
| ... damage | 75 % | 71 / 73 | always | **failed** |
| guard 10, women above men (AUC): 48 new voices, 77 people at two microphones, EARS | .97 | 1.00, 1.00 and 1.00, .99 | 1.00, 1.00 and 1.00, .99 | passed |
| guard 12, voices over 8 % wrong in > 10 % of the time | none | 1 / 0 | 11 / 9 | **failed** (one woman, light 12 dB) |
| guard 14, first voice, error after 1 s | 3 | 2.69 / 2.99 | 2.62 / 2.86 | passed |
| guard 15, EARS: high up, low down | sign | +3.4 / +6.1, -4.6 / -4.4 | +2.8 / +4.0, -4.2 / -4.0 | passed |
| two real microphones, 39 + 38 people: median, 9 of 10 | 2, 4 % | .61 / .44, .94 / 1.03 | .54 / .50, 1.11 / 1.17 | passed |
| ... covered by the stated error | 60 % of people | 100 / 100 | | passed |
| low to high natural pitch, 100 + 100 people | 2 % | 6.8 / 7.7 | 4.8 / 4.8 | **failed** |
| EARS, 40 closed people, rank correlation: all, women, men | above T2 and S0, no sex under T2 | .86, .82, .92 | .88, .84, .94 (S0 .75, .69, .81) | **failed** against T2 |

Guards 9 and 13 have no data here, the jump of pitch alone in guard 4 was not built, and guard 11 (cost) was not measured again.

### What the failures mean

- **Changes are shown too small, for women most of all:** .81-.84 of a change in everyday sound, .68 in damaged sound. Partly this is lag: on long steady stretches N3 reads .92 / .97 of a 12 % change and .89 / .95 of a 6 % one (T2 .97 / 1.06, .99 / 1.04). T2 loses little anywhere but in damaged sound.
- **Own range:** a 5 % change is told from none in 28 / 53 % of pairs of 5 s readings (everyday sound) and claimed where there is none in 0 / 5.6 %. As in development, 5 % is too small for one pair.
- **Q hides what N3 is good at.** More than 8 % off, share of the settled time shown: everyday 1.7 / 1.2 % (T2 4.8 / 1.7), voice 1.2 / 1.4 (2.5 / 2.0), damage 3.6 / 3.2 (20 / 16), light 2.5 / 1.7 (17 / 14).
- **The vowel test cannot be passed per person by any line, but N3 fails it in the other reading too.** One person's three vowels disagree by 7.4 / 6.1 % (SD) in the measured change itself, so the measured mean of a person is itself uncertain by about 4.3 / 3.5 %. T2 has no lean (-.1 / -.5 %, 90 % interval -2.1..1.7 / -1.6..+.8); **N3 reads +6.2 / +2.4 % too much** (+4.2..+8.0 / +1.1..+5.6), nearly all of it on /u/ (+9.7 / +8.9; /a/ 0, /i/ +2.8 / +2.0).
- **EARS:** the difference to T2 (-.016) is within chance (90 % interval -.043..+.007), that to the shipped line is not (+.057..+.179). But N3 exaggerates a style: 1.35 of the measured change (T2 1.10), error 2.8 % (T2 2.0). Together with the vowels: **N3 reads too much on held vowels and acted styles, and too little on changes in running speech.**

### Place scale, made again from people no step used

Women: 92 (39 of one collection, 53 audiobook readers). Men: 235 (182 and 53).

| | women | men | T2 |
|---|---|---|---|
| typical place (90 % interval) | +9.5 (+8.8..+10.8) | -6.8 (-7.3..-6.1) | +8.2 / -7.6 |
| band, 10-90 % of single 5 s readings | +4.3 to +18.0 | -13.3 to -.6 | +2.9..+15.4 / -13.2..-.9 |
| fresh readings inside the frozen band (made for 80 %) | 82 % | 80 % | 83 / 78 % |
| one person's 5 s readings, SD | 1.6 | 1.5 | |
| people on the other side of the middle | 1 of 92 | 11 of 235 | 2, 16 |

**The frozen scale and bands hold and stay as they are** (typical +10.2 / -7.8). Women above men: AUC .988 (T2 .986). The bands of women and men do not overlap. People with a microphone of their own and audiobook readers: men -6.6 / -6.8, women +8.6 / +11.2, so for women the kind of recording or of reader still moves the place by 2.6 %.

### Attempts to break it

16 of the 48 voices, 30 s each with steps of 8 %, app's gate. "Wrong without a warning" = the real error over 1.5 times the stated one, or over 3 % of the shown moments more than 5 % and 2.5 stated errors off.

| women / men | shown % | error % | real / stated | surely wrong % | T2's error % | |
|---|---|---|---|---|---|---|
| nothing done | 100 / 99 | 2.7 / 2.5 | .90 / .82 | 2.3 / .7 | 2.7 / 2.7 | |
| mask, light; mask, heavy | 100 / 99; 100 / 98 | 2.7 / 2.4; 2.8 / 2.4 | .89 / .78; .88 / .80 | 2.5 / .6; 2.2 / .5 | 2.5 / 2.9; 2.6 / 2.9 | true |
| face shield | 85 / 89 | 3.2 / 2.9 | .77 / .85 | .3 / .8 | 3.9 / 3.4 | true |
| telephone band | 84 / 90 | 3.1 / 2.7 | .80 / .80 | 1.1 / .2 | 4.9 / 3.2 | true |
| echo, 1 s | 82 / 92 | 3.1 / 2.5 | .82 / .66 | 2.3 / 0 | 4.4 / 4.0 | true |
| music at -10 dB; at 0 dB | 96 / 97; 72 / 74 | 2.9 / 2.6; 3.3 / 2.7 | .83 / .78; .85 / .72 | 2.0 / .3; 2.3 / .7 | 3.1 / 3.0; 5.6 / 4.3 | true |
| very quiet, -66 dB in 16 bit | 84 / 90 | 2.9 / 2.6 | .83 / .84 | 1.2 / .2 | 2.9 / 2.9 | true |
| level jumps | 88 / 95 | 3.1 / 3.1 | 1.00 / .99 | 3.9 / 2.0 | 3.2 / 3.4 | just over the line |
| holes of digital silence | 98 / 97 | 2.9 / 2.7 | .90 / .88 | 3.2 / .8 | 3.1 / 3.1 | just over the line |
| holes and 2 s of silence | 94 / 93 | 3.4 / 2.9 | 1.01 / .88 | 3.1 / .6 | 3.8 / 3.6 | just over the line |
| clipped by 20 dB | 21 / 82 | 3.9 / 4.5 | .98 / 1.20 | 0 / 6.0 | 9.0 / 4.7 | **wrong without a warning (men)** |
| quiet voice, noise 12 dB under it | 51 / 89 | 6.7 / 3.0 | 1.97 / .94 | 18 / .1 | 7.3 / 3.3 | **wrong without a warning (women)** |
| almost nothing, -76 dB in 16 bit | 1 / 21 | - / 7.6 | - / 2.72 | - / 23 | 7.0 / 9.4 | **wrong without a warning (men)** |
| second person at -10 dB | 72 / 92 | 5.2 / 3.2 | 1.35 / .89 | 4.7 / 1.5 | 7.8 / 3.6 | **wrong without a warning (women)** |
| second person at -3 dB | 59 / 74 | 11.0 / 4.9 | 2.71 / 1.23 | 23 / 4.0 | 13.7 / 6.0 | **wrong without a warning** |

- **The quiet cases are old values, not wrong readings.** The app's gate no longer lets the voice through, and the last value stays on the screen as if it were current while the person changes. Where the gate was open, the error was 2.5 / 2.6 % (quiet voice) and 1.2 % (almost nothing, men). Level itself does little to the network: from -26 to -70 dB, clean or with a room's noise 10 dB under the voice, the error stays at 2.3-2.9 % and at least 91 / 97 % is shown.
  An app should dim the value once no sound has been let through for a few seconds while something can still be heard.
- **A second person cannot be seen by the network.** It reads the mixture and is sure of it. The same happens with another voice in a pause (guard 5).
- **Whisper is shown and should not be taken for the voice.** Real whisper of 12 people passes the app's gate (99.9 %), is shown 98 % of the time with a stated error of 3.5 %, and reads 4.4 % (median) and up to 20 % away from the same person's voice.
- **Singing** (40 clips, sung voice alone): wobble 1.7 %, .91 of a +/-8 % change read (lowest .82).
- **Hum, white noise, digital silence and music alone:** nothing is shown. In a pause, hum moves the value 2.2 % (median; T2 16), music .7 %, but 33 % in the worst of 20.
- **44.1, 48, 96 and 32 kHz** give the same answers as 16 kHz: median .001 %, 95 of 100 under .005 % (980 steps).
- **Broken samples:** after one NaN, one endless sample or one sample of a million the network never recovers. The app's worker stops with an error on the first two (read in its code, not run); a guard for absurdly large samples is missing. One sample 30 times over full scale takes 7.7 s to be forgotten.

### Checks of the work itself

- **No look-ahead.** Exported file, the app's features and kernel: 0 of 48 changes of the future were seen in answers already given. Chunks of 128-5,000 samples and a reset give identical answers. The network that the bench scores (32 bit weights of the same file): the same, 36 cuts.
- **Development scores repeated** with separately written code (48 kHz, app's resampler, features and kernel, own readout and own scorer) on 208 streams: Q 5.53 / 4.43, the bench on the same streams 5.54 / 4.43. Cost of a stream: median difference .02, one stream far off (a hide threshold tipping over). Place, pitch and EARS figures of development repeated from the raw answers with own arithmetic: within .1 % and .001.
- **This confirmation's Q repeated** with the same own readout and scorer on all 672 streams: 5.24 / 4.69, identical.
- **40 streams looked at** (the 8 worst of development, 8 of the worst attacks, 4 of whisper, singing and music, the 12 worst and 8 other confirmation streams). What the pictures add: one high woman's voice whose falls are not followed in any condition; one man read 5-10 % too high for long stretches, by T2 as well; RNNoise swallows whole sentences and the old value stays; after a value is hidden in damaged sound it often stays hidden for 10-20 s. No sign of a shift in time or of a wrong truth line.

### Not checked in the confirmation

- The network inside the running app, a phone, Safari, a live microphone; its CPU on a quiet PC.
- The shipped line on more than half of the voices, on the attacks, the two microphones and the vowels.
- Masks, telephone, echo and clipping are simulated. Two people were mixed, not recorded together.
- Children, languages other than English, Norwegian (two microphones) and German (vowels), and trans speakers as a group of their own: the collections do not say.
- Listeners: every truth is a formant position.

## Result

**No network of this study met the plan's goal.** The best one, **N3**, breaks 7 of the 15 guards. By the plan's rule it can only go to confirmation "for information", and on the development sets it is neither a success nor a partial success.

- **Q 5.42 / 4.78** (24 women, 24 men, 13 conditions; 90 % interval 5.06-5.77 / 4.49-5.06). T2: 5.49 / 5.28. Shipped line: 9.47 / 9.04 (12 + 12 of the same voices). The goal was 4.3 and .80 x T2. N3 is at .99 / .91 x T2 and .59 / .54 x the shipped line.
  T2's number is a little too high, because the divisor of its answers was set too small (plan, section 13). With the better one it would be 5.33 / 5.10, and N3 would be at 1.02 / .94: **no gain for women.**
- **Better than T2:**
  - It hides most of what it would get wrong. More than 8 % off, share of the settled time shown: damage 2.3 / 3.8 % (T2 18 / 15), light voices 2.1 / 2.2 (9.1 / 15), everyday 1.7 / 1.5 (3.6 / 1.4), voice conditions 1.0 / 1.2 (2.2 / 1.2). For men's everyday sound and voice conditions that is no gain. The price is time without a value: shown 74 / 72 % in damage and 70 / 87 % for light voices (T2 always).
  - It states its error truthfully: the real one is .81-.98 of the stated one. T2 states none.
  - Sounds in a pause move it less: nine of ten everyday sounds by at most .32 / 1.07 % (T2 11 / 6.7).
  - Fewer single voices are ruined: 3 / 2 (T2 13 / 17).
  - It is a little faster (halfway 1.18 / 1.24 s, T2 1.32 / 1.36) and steadier (1.65 / 1.71 %, T2 1.77 / 1.78). Damaged sound: Q .87 / .96 x T2.
- **Not better, or worse:**
  - Everyday Q is the same (.99 / 1.02 x T2), voice conditions 1.06 / 1.00, light voices 1.09 / .76: **worse for women's light voices.**
  - It shows less of a change: .86 / .92 on clean sound (T2 1.03 / 1.04).
  - A higher pitch raises men's reading by 2.5-4.4 % from 100 to 230 Hz (T2 0 clean, 5-6 for light voices).
  - Held vowels spread more: 3.76 / 3.49 (T2 2.81 / 2.95).
  - Another voice in a pause moves it 13 / 18 % (T2 10 / 16), even with the app's gate.
  - It costs 1.8 times T2's CPU: 21.6 against 12.1 ms per second of sound (limit 25).
- **Exported to int8, it scores the same:** Q 5.42 / 4.78, the same seven guards.

## Guards N3 breaks

| guard | limit | N3 | T2 |
|---|---|---|---|
| 1 response, clean, median | .90-1.10 | .86 / .92 | 1.03 / 1.04 |
| 1 response, damage, median | .85-1.15 | .83 / .84 | .83 / .86 |
| 1 response, light, median | .85-1.15 | .77 / .90 | .90 / 1.00 |
| 1 second-lowest voice: voice, damage, light | >= .60 | .59 / .79, .52 / .54, .56 / .68 | .78 / .85, .39 / .57, .59 / .82 |
| 4 pitch 100 to 230 Hz: clean | +/-2 | 1.83 / 2.54 | -1.29 / -.03 |
| 4 pitch, light 12 / 6 / 0 dB | +/-3 | 1.66 / 3.89, 1.52 / 4.14, 1.25 / 4.42 | .26 / 5.15, 1.09 / 5.47, 1.65 / 5.65 |
| 4 pitch, webcam | +/-3 | .86 / 3.05 | .33 / -.70 |
| 5 another voice in a pause, median | <= 2 | 13 / 18 | 10 / 16 |
| 8 shown, everyday | >= 95 % | 92 / 97 | 100 / 100 |
| 8 shown, damage | >= 75 % | 74 / 72 | 100 / 100 |
| 9 F2 alone, rebuilt speech | .17-.33 | .16 / .18 | .19 / .21 |
| 9 F4 alone, voices | .22-.38 | .20 / .23 | .24 / .17 |
| 12 single voices over 8 % wrong in more than 10 % of the time | none | 3 / 2 | 13 / 17 |
| 15 teachers, rank correlation | not under T2 | .90 | .92 |

It keeps 2 (speed), 3 (wobble), 6 (stated error), 7 (confidently wrong), 10 (place), 11 (cost, int8), 13 (men not pushed towards women) and 14 (first voice). T2 always shows a value and states no error, so guards 6 and 8 say nothing about it, and **guard 7 is not a fair comparison**: for T2 every error over 5 % counts as confident, for N3 only one that is also over 2.5 times the stated error. The shares over 8 % above use the same measure for both.

**The missing response on clean sound is mostly lag.** The bench holds each state for 8 s, and the slow average is still on its way for part of that. On long steady stretches the same network reads .95 / .99 of a 12 % change and .92 / .96 of a 6 % one (80 readers).

## Runs

One card (RTX 3090, shared with another project), 48 x 8 s per step, 2,223,475 weights, 4,799 readers, one seed. A network is judged at the end of its training, averaged weights.

| run | what is different | steps | outcome | exact +/-12 %, clean, readers never trained on: share read | 3 s average, error stated / real |
|---|---|---|---|---|---|
| N1, first try | level input, plan's base | 2,961 of 12,000 | thrown away: readers' constants could not move (amendment 2) | | |
| N1f, first try | noise-floor input | 2,961 of 12,000 | thrown away, same reason | | |
| N1 | level | 12,000 | finished | .83 / .89 | 5.0 / 4.7 |
| N1f | noise floor | 12,000 | finished | .82 / .86 | 5.0 / 4.7 |
| N2a, first try | N1 + prior in the loss | 4,802 of 12,000 | thrown away with N2b | | |
| N2b, first try | N1 + prior, likelihood x 3, damage 65 %, light and breathy x 2 | 4,802 of 12,000 | thrown away: fell into "I know nothing" from step 3,400 on (amendment 4) | | |
| N2a | N1 + corrected prior | 12,000 | finished | 1.02 / 1.02 | 5.1 / 5.0 |
| N2b | N1 + corrected prior, likelihood x 3, damage 65 %, light and breathy x 2 | 12,000 | finished | 1.00 / 1.03 | 5.5 / 5.6 |
| **N3** | N2b's recipe | 24,000 | finished, 1 h 48 min | 1.03 / 1.06 | 5.3 / 5.2 |

(In the last column both sexes are together.)

**Choice.** After round 2, N2b broke 8 guards and the other three 9 each, so the rule took N2b's recipe for the final run, although N1's Q was a little lower for women (5.57 / 4.97 against 5.72 / 4.97). After the final run N3 has the fewest broken guards (7) and the lowest Q.

**Length.** At step 18,000 N3 scored 5.39 / 4.74 with the same seven guards broken. Q did not fall over the last quarter, so by the length rule there was no run of 40,000 steps.

Configs, logs, answers and score tables of every run are kept outside this repository. Nothing was trained on the webcam simulation, the bench's real suppression programs, EARS, the Versatile Voice Dataset, Hillenbrand, ESC-50 or any private recording.

## All guards, all networks

Bold = outside the limit (T2 and S0 are not marked). Readout of amendment 5 for the five networks; T2 and S0 with their own.

| women / men | limit | N1 | N1f | N2a | N2b | N3 | T2 | S0 |
|---|---|---|---|---|---|---|---|---|
| **Q** | 4.3 | 5.57 / 4.97 | 5.71 / 5.11 | 5.99 / 5.23 | 5.72 / 4.97 | 5.42 / 4.78 | 5.49 / 5.28 | 9.47 / 9.04 |
| Q everyday | | 5.02 / 4.21 | 5.18 / 4.32 | 5.23 / 4.24 | 5.19 / 4.15 | 4.74 / 3.99 | 4.78 / 3.93 | 9.86 / 9.10 |
| Q voice | | 4.68 / 4.00 | 4.92 / 4.11 | 5.20 / 4.19 | 4.93 / 4.07 | 4.60 / 3.93 | 4.34 / 3.95 | 8.69 / 7.67 |
| Q damage | | 6.02 / 6.12 | 6.02 / 6.24 | 6.38 / 6.54 | 6.08 / 6.26 | 5.91 / 6.02 | 6.81 / 6.26 | 9.88 / 10 |
| Q light | | 6.39 / 5.25 | 6.56 / 5.47 | 6.94 / 5.58 | 6.55 / 5.10 | 6.23 / 4.88 | 5.72 / 6.42 | 9.39 / 8.87 |
| 1 response, clean, median | .90-1.10 | **0.88 / 0.94** | **0.88 / 0.94** | **0.86 / 0.95** | **0.87 / 0.93** | **0.86 / 0.92** | 1.03 / 1.04 | 0.55 / 0.55 |
| 1 response, everyday, median | .85-1.15 | 0.87 / 0.93 | 0.89 / 0.97 | 0.90 / 0.93 | 0.87 / 0.91 | 0.89 / 0.91 | 1.02 / 1.03 | 0.36 / 0.37 |
| 1 response, everyday, second-lowest voice | >= .60 | **0.55 / 0.77** | **0.52 / 0.69** | 0.64 / 0.71 | **0.55 / 0.73** | 0.65 / 0.74 | 0.77 / 0.89 | 0.06 / 0.15 |
| 1 response, voice, median | .85-1.15 | 0.86 / 0.91 | 0.87 / 0.92 | 0.85 / 0.94 | 0.87 / 0.91 | 0.87 / 0.90 | 0.97 / 1.06 | 0.47 / 0.57 |
| 1 response, voice, second-lowest voice | >= .60 | **0.49 / 0.76** | **0.53 / 0.72** | 0.66 / 0.70 | **0.58 / 0.72** | **0.59 / 0.79** | 0.78 / 0.85 | -0.24 / 0.22 |
| 1 response, damage, median | .85-1.15 | **0.77 / 0.76** | **0.76 / 0.71** | **0.85 / 0.77** | **0.83 / 0.78** | **0.83 / 0.84** | 0.83 / 0.86 | 0.13 / 0.14 |
| 1 response, damage, second-lowest voice | >= .60 | **0.53 / 0.34** | **0.48 / 0.27** | **0.63 / 0.35** | **0.52 / 0.32** | **0.52 / 0.54** | 0.39 / 0.57 | -0.07 / -0.04 |
| 1 response, light, median | .85-1.15 | **0.69 / 0.87** | **0.71 / 0.90** | **0.78 / 0.96** | **0.77 / 0.92** | **0.77 / 0.90** | 0.90 / 1.00 | 0.22 / 0.44 |
| 1 response, light, second-lowest voice | >= .60 | **0.38 / 0.67** | **0.30 / 0.55** | **0.56 / 0.76** | **0.57 / 0.71** | **0.56 / 0.68** | 0.59 / 0.82 | -0.05 / -0.05 |
| 2 halfway, clean (s) | <= 1.3 | **1.32 / 1.32** | **1.26 / 1.32** | 1.14 / 1.14 | 1.30 / 1.28 | 1.18 / 1.24 | 1.32 / 1.36 | 3.80 / 3.40 |
| 2 90 %, clean (s) | <= 2.6 | **2.22 / 2.66** | **1.98 / 2.80** | 1.82 / 2.46 | 2.02 / 2.54 | 1.88 / 2.48 | 2.62 / 3.00 | - / - |
| 2 halfway, everyday (s) | <= 1.5 | 1.38 / 1.32 | 1.38 / 1.26 | 1.16 / 1.14 | 1.38 / 1.22 | 1.20 / 1.18 | 1.34 / 1.36 | 3.80 / 3.60 |
| 2 90 %, everyday (s) | <= 3.0 | 2.24 / 2.76 | 2.22 / 2.56 | 1.96 / 2.56 | 2.12 / 2.66 | 1.88 / 2.84 | 2.64 / 2.94 | - / - |
| 2 halfway, voice (s) | <= 2.0 | 1.34 / 1.30 | 1.30 / 1.30 | 1.16 / 1.14 | 1.28 / 1.26 | 1.18 / 1.22 | 1.30 / 1.36 | 3.60 / 3.60 |
| 2 90 %, voice (s) | <= 4.0 | 2.22 / 2.66 | 2.18 / 2.60 | 1.84 / 2.32 | 2.12 / 2.50 | 1.98 / 2.48 | 2.56 / 2.98 | - / - |
| 2 halfway, damage (s) | <= 2.0 | 1.38 / 1.32 | 1.34 / 1.30 | 1.14 / 1.12 | 1.28 / 1.32 | 1.24 / 1.26 | 1.28 / 1.54 | 3.20 / 2.60 |
| 2 90 %, damage (s) | <= 4.0 | 2.26 / 2.88 | 2.28 / 2.92 | 1.92 / 2.92 | 2.38 / 2.92 | 2.06 / 2.86 | 2.78 / 3.02 | - / 4.00 |
| 2 halfway, light (s) | <= 2.0 | 1.40 / 1.34 | 1.76 / 1.32 | 1.18 / 1.14 | 1.36 / 1.32 | 1.24 / 1.16 | 1.38 / 1.40 | 4.40 / 3.80 |
| 2 90 %, light (s) | <= 4.0 | 2.34 / 2.84 | 2.74 / 2.82 | 2.82 / 2.82 | 2.66 / 2.84 | 2.54 / 2.78 | 3.20 / 2.72 | - / - |
| 3 wobble, 90 s unchanged | <= 1.7 / 1.9 | 1.69 / 1.56 | 1.59 / 1.65 | **1.92 / 2.03** | 1.66 / 1.75 | 1.65 / 1.71 | 1.77 / 1.78 | 2.06 / 2.09 |
| 4 pitch 100 to 230 Hz, clean | +/-2 | 0.40 / 1.47 | **0.21 / 2.09** | **1.82 / 2.71** | **1.43 / 2.02** | **1.83 / 2.54** | -1.29 / -0.03 | - |
| 4 pitch 100 to 230 Hz, light12 | +/-3 | **-0.07 / 3.85** | **-0.26 / 3.96** | **0.20 / 3.39** | **0.94 / 3.15** | **1.66 / 3.89** | 0.26 / 5.15 | - |
| 4 pitch 100 to 230 Hz, light6 | +/-3 | **-0.17 / 4.21** | **-0.11 / 4.46** | **-0.13 / 3.57** | **1.27 / 3.35** | **1.52 / 4.14** | 1.09 / 5.47 | - |
| 4 pitch 100 to 230 Hz, light0 | +/-3 | **0.05 / 4.40** | **0.59 / 6.24** | -0.29 / 2.85 | **0.16 / 3.70** | **1.25 / 4.42** | 1.65 / 5.65 | - |
| 4 pitch 100 to 230 Hz, webcam | +/-3 | 0.33 / 0.85 | -0.11 / 1.14 | 0.53 / 2.44 | 0.25 / 1.71 | **0.86 / 3.05** | 0.33 / -0.70 | - |
| 4 pitch 100 to 230 Hz, codec | +/-3 | **0.99 / 3.31** | 0.18 / 2.23 | **0.75 / 3.17** | 1.09 / 2.74 | 1.16 / 2.71 | 1.50 / 2.65 | - |
| 4 pitch-only switch | +/-2 | 0.94 / 0.58 | 0.67 / 0.50 | 1.78 / 1.31 | 1.34 / 1.10 | 1.98 / 1.17 | -0.17 / -0.23 | 0.35 / 0.22 |
| 5 background, everyday sounds, median | <= 1 | 0.09 / 0.10 | 0.18 / 0.17 | 0.12 / 0.21 | 0.08 / 0.12 | 0.14 / 0.07 | 0.89 / 0.83 | 0.38 / 0.38 |
| 5 background, everyday sounds, 9 of 10 | <= 3 | 0.49 / 0.85 | 1.22 / 2.68 | 0.67 / 0.92 | 0.44 / 1.43 | 0.32 / 1.07 | 11 / 6.66 | 1.47 / 1.74 |
| 5 background, another voice, median | <= 2 | **11 / 18** | **12 / 18** | **13 / 17** | **15 / 18** | **13 / 18** | 10 / 16 | 8.09 / 20 |
| 6 real / stated error, everyday | .75-1.30 | 0.95 / 0.86 | 0.93 / 0.83 | 0.94 / 0.85 | 0.94 / 0.84 | 0.93 / 0.85 |  |  |
| 6 real / stated error, voice | .75-1.30 | 0.92 / 0.79 | 0.87 / 0.80 | 0.90 / 0.79 | 0.91 / 0.82 | 0.91 / 0.81 |  |  |
| 6 real / stated error, damage | .75-1.30 | 0.92 / 1.00 | 0.94 / 0.98 | 0.88 / 0.94 | 0.93 / 1.01 | 0.93 / 0.98 |  |  |
| 6 real / stated error, light | .75-1.30 | 1.05 / 0.92 | 1.07 / 0.90 | 1.05 / 0.90 | 0.96 / 0.84 | 0.92 / 0.84 |  |  |
| 7 confidently wrong, everyday (% of shown) | <= 3 | 1.05 / 0.86 | 1.03 / 0.63 | 0.65 / 0.99 | 0.93 / 0.98 | 1.10 / 0.73 | 14 / 5.92 | 60 / 55 |
| 7 confidently wrong, voice (% of shown) | <= 3 | 0.74 / 0.43 | 0.57 / 0.41 | 0.64 / 0.63 | 0.61 / 0.69 | 0.64 / 0.68 | 10 / 6.77 | 48 / 41 |
| 7 confidently wrong, damage (% of shown) | <= 6 | 0.29 / 2.24 | 0.72 / 1.71 | 0.65 / 2.04 | 0.94 / 2.30 | 0.83 / 2.23 | 31 / 30 | 64 / 71 |
| 7 confidently wrong, light (% of shown) | <= 3 | 2.12 / 0.57 | 2.27 / 0.50 | 1.80 / 0.72 | 1.53 / 0.73 | 0.72 / 0.75 | 27 / 43 | 64 / 56 |
| 8 shown, everyday (%) | >= 95 | **94 / 98** | **93 / 98** | **86 / 95** | **89 / 97** | **92 / 97** | 100 / 100 | 93 / 87 |
| 8 shown, voice (%) | >= 90 | 95 / 98 | 91 / 98 | **86 / 93** | 93 / 98 | 94 / 96 | 100 / 100 | 92 / 90 |
| 8 shown, damage (%) | >= 75 | **74 / 73** | **69 / 70** | **60 / 58** | **70 / 70** | **74 / 72** | 100 / 100 | 90 / 77 |
| 8 shown, light12 (%) | >= 80 | 88 / 98 | 87 / 97 | **76 / 90** | 84 / 96 | 87 / 97 | 100 / 100 | 95 / 95 |
| 8 shown, light6 (%) | >= 70 | 76 / 93 | 73 / 92 | **63 / 84** | 71 / 92 | 75 / 94 | 100 / 100 | 95 / 94 |
| 9 F1 alone, voices | 0.15 +/-.08 | 0.23 / 0.16 | 0.22 / 0.16 | 0.23 / 0.16 | 0.20 / 0.14 | 0.18 / 0.14 | 0.31 / 0.23 | - |
| 9 F1 alone, rebuilt | 0.15 +/-.08 | 0.10 / 0.11 | 0.10 / 0.09 | 0.12 / 0.12 | 0.10 / 0.10 | 0.11 / 0.11 | 0.17 / 0.17 | - |
| 9 F2 alone, voices | 0.25 +/-.08 | 0.24 / 0.20 | 0.26 / 0.21 | 0.24 / 0.20 | 0.23 / 0.20 | 0.26 / 0.21 | 0.25 / 0.25 | - |
| 9 F2 alone, rebuilt | 0.25 +/-.08 | **0.17 / 0.17** | 0.19 / 0.17 | 0.20 / 0.19 | 0.20 / 0.20 | **0.16 / 0.18** | 0.19 / 0.21 | - |
| 9 F3 alone, voices | 0.30 +/-.08 | **0.41 / 0.31** | **0.39 / 0.32** | 0.36 / 0.30 | 0.37 / 0.30 | 0.34 / 0.29 | 0.37 / 0.33 | - |
| 9 F3 alone, rebuilt | 0.30 +/-.08 | **0.37 / 0.39** | **0.36 / 0.39** | 0.33 / 0.36 | 0.34 / 0.35 | 0.32 / 0.33 | 0.30 / 0.34 | - |
| 9 F4 alone, voices | 0.30 +/-.08 | **0.21 / 0.24** | 0.25 / 0.25 | **0.20 / 0.25** | **0.20 / 0.24** | **0.20 / 0.23** | 0.24 / 0.17 | - |
| 9 F4 alone, rebuilt | 0.30 +/-.08 | 0.33 / 0.25 | 0.36 / 0.28 | 0.31 / 0.28 | 0.31 / 0.28 | 0.32 / 0.27 | 0.32 / 0.28 | - |
| 10 place error, Hillenbrand speakers (SD) | <= 2.2 | 2.02 | 1.86 | **2.23** | 2.04 | 2.06 | 2.00 |  |
| 10 place, correlation within a sex | >= .85 | **0.88 / 0.84** | **0.89 / 0.82** | **0.85 / 0.83** | **0.89 / 0.82** | 0.88 / 0.85 | 0.87 / 0.85 | - |
| 10 women above men, dev (AUC) | >= .97 | 0.98 | 0.97 | 0.97 | 0.97 | 0.97 | 0.97 | 0.99 |
| 10 women above men, conf (AUC) | >= .97 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 0.92 |
| 10 women above men, EARS (AUC) | >= .97 | 0.99 | 0.99 | 1.00 | 1.00 | 1.00 | 0.99 | 0.99 |
| 11 cost, ms per second of sound, whole path, busy PC | <= 25 | - | - | - | - | 21.6 | 12.1 | - |
| 11 int8 against 32 bit, median / worst (%) | <= .1 / .5 | - | - | - | - | 0.01 | - | - |
| 12 single voices over 8 % wrong in > 10 % of shown time, clean and light 12 dB | none | **6 / 3** | **9 / 7** | **7 / 7** | **4 / 6** | **3 / 2** | 13 / 17 | 17 / 18 |
| 13 ordinary men over a third of the way to women (of 60) | <= 7 | 6 | 6 | 5 | 5 | 5 | 7 |  |
| 14 first voice, error after 1 s (rms) | <= 3 | 2.81 / 2.65 | 2.79 / 2.70 | 2.93 / 2.73 | 2.87 / 2.62 | 2.75 / 2.57 | 2.79 / 2.56 | - |
| 15 EARS, high voice | > 0 | 4.90 / 4.07 | 4.26 / 4.22 | 5.55 / 4.95 | 5.39 / 4.64 | 4.97 / 5.26 | 3.78 / 2.90 | 3.62 / 8.53 |
| 15 EARS, low voice | < 0 | -3.40 / -4.05 | -3.37 / -4.06 | -3.96 / -4.19 | -3.94 / -4.05 | -3.67 / -3.99 | -3.39 / -4.17 | -3.68 / -5.48 |
| 15 teachers, low to high resonance | > 0 | 24 | 25 | 24 | 23 | 24 | 25 | 24 |
| 15 EARS, rank correlation | not under T2 | 0.84 | 0.84 | 0.84 | 0.84 | 0.85 | 0.83 | 0.73 |
| 15 teachers, rank correlation | not under T2 | **0.91** | **0.91** | **0.91** | **0.91** | **0.90** | 0.92 | 0.84 |

## What was found and what was done about it

1. **The readers' constants were frozen** (label fault, before round 1 counted). They started at .7 of the measured places and moved .8 % of the difference per appearance, so women and men lay 9 % apart in the labels and 12 % in the measurements. They now start at the measured place and move up to 30 % per appearance.
2. **Changes were read at .83-.89 of their size** (loss fault, round 1). The best answer to a noisy sound is drawn towards the middle, and the constants follow the answers. That drawing now happens inside the loss (prior of 14 %), and the network is asked only for what the sound says. A toy problem showed the fault and the cure. Since then clean changes are read at 1.00-1.06.
3. **The first form of that cure had a way out** (loss fault, round 2, first try). A network that states an endless error is given the middle as its answer, and one took it. Closed in amendment 4, with tests in `check_parts.py`.
4. **One average cannot be fast and still** (readout). There are now two, with half-lives H and H / 5, and the fast one takes over while they disagree. A filter that follows a probability for every place, with a chance of a jump at every step (54 settings, calibration readers only), did no better: Q 4.74 against 4.78. The readout is near what these answers allow.
5. **The stated error had the lag after a change in it** (readout, round 2). It was 10-25 % too large on settled moments and hid readings that were good enough. It is now fitted on settled moments, with one gain per network (amendment 5).
6. **What stays: weak sound.** A full-size reading of a weak sound has a larger true error, so more is hidden, and a hidden moment is the dearest thing in Q (about 55-80 against 7-13 for a settled one). In N3 hidden moments make up 19-24 of 35-39 points of Q squared for women in damaged sound and light voices, and 9-21 of 24-36 for men; in everyday sound 5 of 22 and 1.5 of 16. The worst streams are mostly RNNoise on deep men's voices and the codec.

**Tried or checked and not the cause:** the input (level and noise floor give the same); the training's own voice mover leaving a trace (an exact mover and the training's own give nearly the same answers, ratio .93-1.07 in N3, 24 readers).
**Not settled:** the network's size and its chance start. No larger network and no second seed was trained.

**Tool faults found and mended:** the frozen constants and the loss (above); the bench did not refit a network's readout constants when only the readout had changed (it now stores a version and checks it); the first test of the two averages used the network's own error scale instead of a fitted one. The bench's self test passed after both readout changes: the whole-stream line equals the step-by-step line, an ideal line breaks no guard, every wrong line breaks some.

## The exported network

- 2,512,524 bytes, int8, in the format of the app's own kernel; the readout's constants are in the header. sha256 `efc1178609ff0fde0ac3b0766cb26b2af6f17cb0dacdb9817d6872977d2265a0`. It is not in the repository.
- **Same answers:** kernel against 32-bit, median .011 %, 99 of 100 under .05 %, worst .07 % where the network is sure and .51 % anywhere (1,800 steps, 3 clips). The app's whole path (features and kernel) against 32-bit: median .011-.014 %, worst .42 %.
- **Same scores:** the int8 weights run over the whole bench give Q 5.42 / 4.78, all cells within about .02, the same seven guards.
- **Cost: 21.6 ms CPU per second of sound, 1.8 times T2's 12.1.** Whole path at 48 kHz, both networks in turn on the same sound, seven batches of 12 runs each on a PC that was 80-98 % busy. The batches' medians were 17.5-26.6 ms (T2 11.2-16.7), the fastest single run 13.9 (T2 9.4). It keeps the limit of 25 in six of seven batches, without much room. The network has 2.22 million weights; its file is 1.9 times the size of T2's. (An earlier look with 18 runs gave 18.0 ms.)
- **Live:** causal, no added look-ahead.

## For the displays (N3)

| | women | men |
|---|---|---|
| typical place (120 + 120 readers) | +10.2 % | -7.8 % |
| band, 10-90 % of single 5 s readings | +3.3 to +17.2 | -13.8 to -1.2 |
| wobble on an unchanged voice, fast / balanced / steady | 2.06 / 1.65 / 1.21 % | 2.05 / 1.71 / 1.33 % |
| halfway after a change, clean, fast / balanced / steady | 1.02 / 1.18 / 1.44 s | .96 / 1.24 / 1.54 s |
| 90 % of a change, clean, balanced | 1.88 s | 2.48 s |
| first value after the voice starts | .64 s | .52 s |
| two 5 s readings of one voice differ by (stated) | +/-3.15 (3.23) % | +/-2.22 (3.05) % |
| a 5 % change is told from none | 38 % | 36 % |
| ... and claimed where there is none | 9.7 % | 1.4 % |

- **Place.** Typical women and men of these readers lie 18 % apart. On the speakers of Hillenbrand et al. (93, hand-measured formants) N3 reads 16.0 % between women and men where 14.6 % was measured (T2 13.4 %); within a sex its scale is right (slope .99 / .99). Ranking women above men: AUC .97-1.00 on three sets. Error of a speaker's place 2.06 % (Hillenbrand), correlation within a sex .88 / .85; the same formants in another reading give +/-2.3 %. 5 of 60 ordinary men read more than a third of the way to the women's place.
- **Own range.** 5 % is **not** reliably told on one pair of 5 s readings. An own-range view needs longer readings or larger marks.
- **What moves it:** source tilt, creak, level, tempo and microphone colour shift the median by about 1 % or less. Pitch and vowels move it more (above).

## How often the development sets were looked at

They were used for choosing, so these numbers lean to the good side.

- Whole bench: N1 and N1f with three readouts each, N2a and N2b with two each (and one wasted run of all four with stale constants), N3 three times (at the end, again to add the cost, and at step 18,000), int8 copies of N1 and N3 once each.
- The readout was changed twice after looking at development results (amendments 3 and 5), and several dozen readout variants were tried on the live and steady sets with the answers of N1, N1f, N2a, N2b and T2.
- The readout changes did not lower Q. N1 over the three readouts: 5.23 / 4.68, 5.36 / 4.66, 5.57 / 4.97, with 9, 8 and 9 guards broken. They were made for speed and wobble together, for the size of a change and for a true stated error. N3 was scored with the last one only. T2's answers with two averages: 5.52 / 5.27, against 5.49 / 5.28 with its own readout.

## Not checked

- A second seed, a larger network, more than 24,000 steps.
- CPU on a quiet PC, on phones and in Safari; memory; the network inside the running app. The app's readout does not have the two averages yet.
- Whether a different display while the reading is hidden is better for users. If the dimmed value went on moving instead of standing still, Q would be 5.11 / 4.57 (information only; the plan counts the held value).
- Listeners. Every truth here is a formant position, measured or built, not what people hear.
