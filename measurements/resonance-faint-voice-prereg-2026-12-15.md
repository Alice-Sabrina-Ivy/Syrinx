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

## Amendment 1 (2026-12-15, before any candidate was scored)

Only S0 had been run. It showed that the explanation above is wrong: **room noise alone
hardly moves vtln** (r6: 0.19 / 0.35 u for women / men, 4 % of women's and 6 % of men's
bins at an end). What sets the failing clip apart is the voice's spectrum: between
1.2 and 5 kHz it lies about 20 dB lower, against 150–800 Hz, than the public readers'.
When the same readers lose 24 dB between 900 and 2700 Hz ("steep"), 53–60 % of the women's
bins go to the bright end (median u 2.61) with or without noise, and men read ~1.5 u
too bright. vtln removes the mean of each frame's band but not its slope, so the foot of a
steep first formant at 800 Hz looks like a first formant that is very high.

So the plan changes as follows; everything else stays.

**Added conditions:** soft, steep (no added noise), steep12, steep6 (over the room noise), and
alt = the voice as it is and the steep one in turn every 8 s, over the noise at 12 dB (the
same resonance throughout, so the line should stay put). "Faint" is now r12, r6, soft,
soft12, soft6, tap12, steep, steep12, steep6, alt; for the digits r12, soft6, steep,
steep6, alt. Bar 3's conditions: r12, soft12, steep, steep6.

**Candidates** (the noise-weighted families G, W, WG are dropped unscored):

- **S0, FUSE, LE, LEs** as before.
- **T1, T2** — vtln with a straight line (T2: a parabola) in log frequency taken out of each
  frame and of each model component, as the mean is today. Their ln α is put on S0's scale by
  a least-squares line through the stream medians of dev's clean N, U and D, then frozen.
- **T1e, T2e** — the mean of T1 / T2 and LEs (one alone when the other has no value or is at an end).
- **K-x, Kb-x** for x in LEs, T1, T2, T1e, T2e — w · vtln + (1 − w) · x. w depends on how steep
  the voice is: the mean level at 800–1200 Hz minus that at 1200–5000 Hz, median of the last
  100 voiced frames; w goes from 1 to 0 between 14 and 20 dB (K) or 17 and 23 dB (Kb). On clean
  readers that figure is 8–11 dB (95 % below 17–19), on "steep" 24–27, on "steep6" 18–22.
  Where w < 1 and vtln is at an end: x alone.


## Amendment 2 (2026-12-15, after round 1 on dev, before any round 2 candidate was scored)

Round 1 on dev: **none of the 18 candidates passes.** Women gain (wrong stretches 21 % →
1.7–5 % with K-T1 / K-T2), men do not once the steep voice sits over noise (steep12 / steep6:
still 1.3–1.7 u too bright): where the voice drops under the noise, the flat floor looks
like bright formants. le makes men worse (level error 1.10 u against 0.87), so every candidate with
le is out. The full table goes into the results note.

**Round 2 candidates.** One scorer with three switches, in place of T1 / T2:

- **degree** 0, 1, 2: a constant, a line or a parabola in log frequency is free for every frame and
  model component (marginal likelihood, weighted by the model's variances).
- **band** from 800 Hz (8) or 1200 Hz (12) to 5000 Hz. 1200 leaves the foot of the first formant out.
- **mask** (m): only points ≥ 6 dB above the noise floor (per band, as defined above) count; a
  frame with under 40 % of its points left is skipped. Without m every point counts.

Named M<degree>-<band>[m]; M0-8 is S0's own scoring and only its masked form is new, so
11 scorers. Every 2nd of vtln's 92 points is used. Scores are pooled over the last 100 counted frames.
Each is put on S0's scale by a line through dev's clean medians, as T1 and T2 were. Each runs

- alone,
- **K-**: blended with S0 by steepness (14–20 dB), as in round 1,
- **N-**: the same, with the weight of S0 the smaller of K's and one that goes from 0 to 1 between
  10 and 20 dB over the noise (bin median of the 100 frames).

Bars, data and selection as before, plus one bar, because masking can leave bins empty and
the line then holds its last value: **8. live posts in the faint conditions ≥ 60 % of S0's**, women and
men. Held values count in bars 1 and 2 like any other post.

In K- and N- blends, where the weight of S0 is below 1 and the free scorer has no value
or is at an end, the bin has no value (not S0's: S0 alone is what goes wrong there).


## Amendment 3 (2026-12-15, after round 2 on dev, before any round 3 candidate was scored)

Round 2 on dev: **none of the 33 candidates passes**, but the slope-free scorer with the noise mask
comes close. N-M1-8m: level error 0.54 / 0.87 → 0.28 / 0.52 u (bars 0.27 / 0.43), wrong stretches
21.4 / 36.7 → 4.4 / 15.1 % (pass), digits 35.4 / 35.9 → 4.9 / 19.1 % (bars 17.7 / 18.0), women's SD
on clean voices 1.2 × (bar 1.1), response and separation better than S0. A band from 1200 Hz
and a parabola lose the men. What is left is men's steep voices over noise, where points just
above the noise still read too high and S0 is still mixed in at steepness 14–20 dB.

**Round 3, the last on dev:** M1-8m with

- **s** — the noise taken out of each counted point (its power, 2 dB above the 10 % floor, is subtracted);
- **t** — points count from 10 dB over the noise instead of 6;

so four scorers (M1, M1s, M1t, M1ts), each blended with S0 by steepness over 10–16 dB (A) or 14–20 dB
(B), and by the level over the noise: not at all (0), over 5–15 dB (1) or 10–20 dB (2). 24 candidates,
named e.g. A1-M1s. Same bars and selection.

**If one passes:** it runs once on confirmation. **If none does:** the one with the fewest misses (then
the lowest ratio) runs once on confirmation for information only, is reported as a failed
study, and the user decides after a try.

**Round 3 on dev: none of the 24 passes.** Fewest misses: B1-M1s (men's level error 0.55 against
a bar of 0.43 u; lower-pitched digits 21.5 against 18.0 %). It runs once on confirmation, for
information, and the study counts as failed whatever comes out.

Before any confirmation score: the first confirmation digits were the 40 dev speakers again (the
exclusion missed their id prefix). Re-drawn from speakers in neither dev nor the earlier studies.
