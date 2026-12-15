# Resonance when the voice is faint next to the room noise — pre-registration (2026-12-15)

Branch `resonance-faint-voice`, on top of `resonance-flat-speech`. Committed before any
candidate is scored on any stream. Nothing ships from this file; a pass goes to the
user to try, and opening a PR is the user's decision.

## Why

A user's webcam recording, saved while the resonance line was wrong, reproduces the
failure for the first time (private; results on the private session recordings are
kept outside this repository). Seen on it before this file:

- The estimator (vtln) itself sits at an end of its range for most of the clip and
  flips to the other end. It is not the display, the flat-pitch rule or the edge rule.
- In the band it reads (800–5000 Hz) the voice is only a few dB above the room noise in
  about half of the voiced frames. On an earlier clip from the same microphone, read
  normally, it is 25–40 dB above.
- On both clips, frames near the noise pull the pooled score to the bright end.
- The lab's second estimator (le) has about the same mean on both clips and on both
  of the webcam's channels.

vtln's model was trained on clean readings. It has no notion of noise: it scores the
shape of the room noise as if it were a vocal tract.

## The level over the noise

Per frame, the mean over le's bands from 800 to 5000 Hz of the level above a noise floor,
in dB. The floor per band is the 10 % quantile of one frame per 50 ms (voiced or not)
over the last 20 s, from 1 s on. These three numbers are fixed, not tuned. A bin's level
is the median over the last 100 voiced frames, the frames vtln pools. Before 1 s the
level is unknown and the bin is treated as today.

## Candidates

Values per 150 ms bin, then the shipped cue unchanged (gate, edge rule, weighted 5 s median).
Blended values are kept just inside vtln's range (ln α ± 0.239), so the edge rule only ever
judges vtln's own.

- **S0** — the cue on `resonance-flat-speech` (vtln).
- **FUSE** — last night's: the mean of vtln and le, le alone when vtln is at an end.
- **G10, G15** — vtln without the frames under 10 / 15 dB.
- **LE, LEs** — le alone; "s": le averaged over the same 100 voiced frames as vtln.
- **W-lo-hi, Ws-lo-hi** — w · vtln + (1 − w) · le (or le averaged), w going from 0 at
  lo dB to 1 at hi dB; lo–hi 10–20, 15–25, 20–30. Where w < 1 and vtln is at an end: le alone.
- **WG-lo-hi, WGs-lo-hi** — the same, with vtln pooled only over frames at or above lo dB.

## Data (public)

`scripts/resonance/faint/prep.py`. **Dev:** 20 LibriSpeech train-clean-100 readers
(10 women, 10 men; used in the flat-speech study, in no estimator study) and 40 new
Speech Commands speakers saying "one two three" in a loop, 20 per pitch group, with
their own microphones. **Confirmation (once):** 20 readers used in nothing so far, and the
next 40 new Speech Commands speakers.

Readers: natural (N), formants ×1.12 (U) and ÷1.12 (D), and a switch D→U and U→D at
22 s. Conditions: clean; r20, r12, r6 = steady room noise with the median voiced frame
20 / 12 / 6 dB over it in the band; soft12, soft6 = the same after the voice loses
6 dB/octave above 1 kHz (a soft or light voice); tap12 = a real running tap. Digits:
clean, r12, soft6.

## Measures and bars

Women and men (digits: higher and lower pitch group) separately; every bar holds for each.
"Faint" = r12, r6, soft12, soft6, tap12.

1. **Level:** mean |stream median − the same reader's clean S0 median| over N in the faint
   conditions: **≤ 0.5 × S0**.
2. **Wrong stretches:** share of live posts ≥ 1 u from the reader's (digits: speaker's)
   clean S0 median, faint conditions: **≤ 0.5 × S0**, readers and digits.
3. **It still follows the voice:** (U − D) / 2 in r12 and soft12 **≥ 0.4 u**; readers whose U
   does not read above D: at most 1 more than S0.
4. **Women and men still separate:** AUC over posts in the faint conditions ≥ S0's.
5. **Clean voices unchanged:** mean |median − S0's median| on clean N ≤ 0.10 u; response
   ≥ 0.9 × S0's; SD within a stream ≤ 1.1 × S0's; halfway time of the switches ≤ S0's
   + 0.3 s; live posts ≥ S0's − 1 point.
6. **Digits on their own microphones, clean:** SD within the loop ≤ 1.1 × S0's; posts
   ≥ 1 u from the loop's own median ≤ S0's + 0.5 points.
7. **CPU** of the resonance worker's analysis ≤ 1.35 × S0's (the pick, before it ships).

**Selection:** of those that pass 1–6 on dev, the lowest mean of the four ratios in bar 1
(women, men) and bar 2 (readers, women and men); within 0.03 of it, the one with the
smallest change on clean voices (bar 5's first figure). It runs once on confirmation with
the same bars.

**The user's own clips** (private; only the outcome is stated): on the failing clip, both
channels, ≤ 10 % of live posts ≥ 1 u from the good clip's median of the same channel.

The pitch-only warning reads the same cue's plain median, so it changes only where the
voice is faint. The meter's bands were made on clean readings, which bar 5 keeps.
