# How good can live resonance get on a desktop? (2026-12-15 / 16)

Branch `resonance-desktop`. Plan, written first: [resonance-desktop-prereg-2026-12-15.md](resonance-desktop-prereg-2026-12-15.md)
(0ba1888). Public data only; results on the private session recordings are kept outside this repository.

## 1. What was built

A small causal network ([net.py](../scripts/resonance/desktop/net.py), 1.1 M weights): log spectrum on a log-frequency axis in,
every 20 ms a resonance value (ln formant scale) and how sure it is. The line is the certainty-weighted average with a short
half-life. Trained on 3.5 minutes each of 1,172 LibriSpeech readers with formants, pitch, tempo, microphone, softness, noise and
room changed at random. No label of who sounds like what: a reader's place on the scale is a free constant the training finds.

- **T1:** every formant moved by the same amount.
- **T2:** the part below ~1 kHz and the part above ~1.7 kHz move separately; the target is the mean change of ln F1, ln F2, ln F3;
  pitch from -6 to +13 semitones with the formants kept; a reader may differ a little from one 10 s stretch to the next.
- **G1, G2:** T1, T2 with a recurrent layer that remembers the session.

**Why T2.** A live try of T1 was judged less accurate than the shipped line. On real voices T1 read a high voice too small. Three voice
teachers who brighten on purpose move F1 by 35 %, F2 14, F3 9, F4 8 (median, low to high resonance, same words); T1 had learned
that an F1 change alone is a vowel.

## 2. Dev results (20 women + 20 men, LibriSpeech dev-clean)

"Percent" = percent of formant change, each method scaled by its own response to +/-12 %. Women / men. S0 = shipped (b64ddc2).

| | S0 | T1 (0.5 s) | T2 (0.5 s) | G2 |
|---|---|---|---|---|
| wobble on an unchanged voice, % | 1.72 / 2.19 | 1.70 / 1.87 | 1.60 / 1.83 | 2.06 / 1.99 |
| 12 % change, halfway, s | 4.1 / 4.1 | 1.2 / 1.3 | 1.2 / 1.4 | 0.6 / 0.8 |
| 12 % change, 90 %, s | 6.4 / 7.1 | 2.4 / 2.2 | 2.2 / 2.3 | 1.1 / 1.1 |
| time at S0's wobble, ratio to S0 | 1 | 0.31 / 0.23 | **0.30 / 0.22** | 0.29 / 0.19 |
| soft voice and noise, level error, % | 3.7 / 4.9 | 0.5 / 0.4 | 0.7 / 0.5 | 0.7 / 0.5 |
| +/-4 semitones moves it by at most, % | 1.2 | 1.0 | 0.9 | 0.8 |
| two halves of a reader differ by, % | 2.0 / 1.6 | 1.0 / 0.9 | 1.1 / 0.8 | 1.0 / 0.8 |
| women above men (AUC) | 0.993 | 0.973 | 0.975 | 0.975 |
| hand-measured formant size, r (Hillenbrand) | 0.67 / 0.52 | 0.81 / 0.75 | 0.83 / 0.77 | 0.83 / 0.78 |

(S0's Hillenbrand figure: [resonance-lab-benchmark-2026-10-04.md](resonance-lab-benchmark-2026-10-04.md) section 3.)

**Cheating ruled out.** Only the pauses' background changed: 0-1 % of the true change is read. Only the voice changed: 100-101 %. New
steady noise over everything, and clean studio recordings of another corpus: same speed and steadiness (T1).

## 3. Real voices, no rendering

Evaluation only, never training (EARS is CC BY-NC; the Versatile Voice Dataset's demo clips state no licence).

| | S0 | T1 | T2 | G2 |
|---|---|---|---|---|
| **40 people, normal against high / low / loud voice (EARS):** rank correlation with the measured F1-F3 change | 0.71 | 0.67 | **0.82** | 0.84 |
| ... women / men | 0.80 / 0.66 | 0.72 / 0.61 | **0.90 / 0.76** | 0.91 / 0.78 |
| ... high voice reads (F1-F3 +6.7 %, F2-F4 +1.7 %) | +5.3 | +2.5 | +3.5 | +3.5 |
| ... low voice reads (F1-F3 -2.7 %, F2-F4 -2.3 %) | -4.3 | -3.7 | -3.8 | -3.9 |
| **3 voice teachers, deliberate resonance:** right order, 77 pairs | 94 % | 95 % | 95 % | 97 % |
| ... medium to high reads (measured +6.9 %) | +7.3 | +6.0 | **+7.1** | +5.3 |
| ... rank correlation with the measured change | 0.75 | 0.87 | 0.86 | 0.86 |
| ... moved by low to high pitch / weight, % | +1.7 / -3.9 | +0.8 / -1.6 | +0.4 / -1.3 | +1.7 / -0.7 |
| ... low to high, halfway / 90 %, s | 2.6 / 4.0 | 1.0 / 2.6 | 1.0 / 2.5 | 0.2 / 0.4 |

The formant measurement (Praat, same words aligned) reports 74-103 % of an exactly known change. A loud voice raises F1 by 9 % too, so
F1 is not weighted more than a third.

## 4. Guards on dev, and the pick (written before the confirmation readers were opened)

T2 passes G1-G4 and the halves part of G5. It **misses G5's AUC** (0.975 against at least 0.983), as every learned candidate does. The
shipped model was fitted on these very readers; the confirmation readers are new to both, so they decide.

By the plan's rule no candidate qualifies on dev. **T2 with a 0.5 s half-life goes to the confirmation set for information**, not G2, although
G2's ratio is slightly lower: G2 reads deliberate medium-to-high changes a quarter too small, and adds memory for next to no speed.

## 5. Second live try, and a new pick (2026-12-16, still before the confirmation readers were opened)

The user's live try of T2: a deep voice read at the midpoint or in the women's range, and the line moved while only the computer was
playing sound. Both were real.

**Place.** T2 follows changes but places some voices wrongly: it gives the fourth formant next to no weight (shipped line: about a
quarter). Microphone, room, noise suppression and distortion were ruled out (men stay within 0.1 of their clean place). Voices with bright
low formants and low upper ones read too bright. G5's AUC had pointed at this.

**AT2:** shown value = T2 + a slow average of (shipped line - T2), half-life 20 s of speech, pulled to 0 by 3 s of prior
([anchor.py](../scripts/resonance/desktop/anchor.py), `createAnchor` in [readout.js](../src/resonance-net/readout.js)).

| dev, women / men | S0 | T2 | AT2 |
|---|---|---|---|
| women above men (AUC) | 0.993 | 0.975 | **0.993** |
| wobble, % | 1.72 / 2.19 | 1.60 / 1.83 | 1.64 / 1.75 |
| 12 % change, halfway / 90 %, s | 4.1 / 6.8 | 1.3 / 2.3 | 1.5 / 4.1 |
| time ratio to S0 at no more wobble | 1 | 0.30 / 0.22 | 0.41 / 0.40 |
| soft voice and noise, level error, % | 3.7 / 4.9 | 0.7 / 0.5 | 3.4 / 4.6 |
| EARS rank correlation (each style on its own) | 0.71 | 0.82 | 0.73 |
| teachers' order / medium to high (measured +6.9 %) | 94 % / +7.3 | 95 % / +7.1 | 95 % / +8.5 |

AT2 is the first candidate to pass every guard. Its price: the shipped line's errors come back slowly (soft voices, a wrong size after long
stretches), and 90 % of a change takes ~4 s. **AT2 (20 s) replaces T2 as the pick for the confirmation set.**

**Other sound.** The network line had no voice gate. Now a moment counts only if the app's voice detector and pitch hear a voice and it is not
more than 12 dB under the user's own recent level ([ownVoice.js](../src/resonance-net/ownVoice.js)). Built app, a man speaking and then only a
woman's voice from simulated loudspeakers 18 dB quieter: the shipped line went from 0.0 to 0.8 u, the new one stayed. After 20 s of nothing but quiet voice the level is
learned again, so long videos can still move it.

## 6. Confirmation (opened once, 2026-12-16; pick AT2 committed before in 1e1573f)

20 women + 20 men of train-other-500, new to every method. T2 was run with it (AT2 is built from it) and is shown for information. Women / men.

| | S0 | **AT2 (the pick)** | T2 |
|---|---|---|---|
| time ratio to S0 at no more wobble | 1 | **0.41 / 0.36** | 0.20 / 0.23 |
| 12 % change, halfway / 90 %, s | 4.3 / 7.4 | 1.3 / 3.6 | 1.3 / 2.4 |
| wobble, % | 2.75 / 2.09 | 2.37 / 2.07 | 2.06 / 1.71 |
| G1 direction of a 6 % change right, % (bar 95) | 95 / 92 | 98 / **88: miss** | 100 / 95 |
| G2 4 semitones move it by at most, % | 0.7 | 1.0 | 1.1 |
| G3 soft voice and noise, level error, % | 4.4 / 6.0 | 4.4 / 5.3 | 0.7 / 0.5 |
| G5 women above men (AUC) | 0.922 | 0.943 | **1.000** |
| G5 two halves differ by, % | 2.5 / 3.3 | 2.3 / 3.0 | 1.0 / 0.8 |

**By the plan's rule:** the pick is fast enough for a clear win (<= 0.6 for women and men) but **misses G1 for men**, as S0 itself does. So it is not a
clean pass. T2 passes every guard here, but it was not the pick.

**What it shows about section 5.** T2's "weak" placing on dev was the shipped model's home advantage: that model was fitted on the dev readers.
On new readers T2 separates women and men perfectly and S0 does not. The user's deep voice is still read too bright by T2, so both are
wrong for some voices, not the same ones.

**After opening (exploratory, needs new readers to confirm):** half of the correction. Women above men: dev 99.2 %, confirmation 98.5 %, EARS
99.0 % (full correction 99.0 / 92.2 / 99.0, none 97.2 / 100 / 99.5). The live test uses half.

## 7. Does a bigger network help? (exploratory, dev)

B1: ten times T2's weights (11.3 M), same data and changes, 16,000 steps from scratch (T2 had 26,000 in all). At a 0.5 s half-life, women / men:
time ratio to S0 0.43 / 0.29 (T2 0.30 / 0.22), AUC 0.970 (0.975), EARS rank correlation 0.83 (0.82), teachers' order 96 % (95 %). No
gain, so desktop computing power is not what limits this method at this size of training set. T2 costs about 0.12-0.16 s of processor time
per second of audio in desktop Chrome; on a phone it is unmeasured.
