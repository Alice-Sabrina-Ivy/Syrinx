# Resonance cue: flat-pitched speech is taken for a held note — pre-registration, 2026-12-15

Written before any candidate below was run. Results go to
`resonance-flat-speech-2026-12-15.md`.

## The problem

The resonance cue ignores held vowels and notes: one vowel held says which
vowel it is, not how the voice resonates. The test for "held"
(`src/ml/utterance-gate.js`) only looks at pitch: over the last second, ≥ 95 %
of frames voiced and the pitch's 10th–90th percentile spread ≤ 2 semitones. A
young utterance that has been steady since its start is also ignored
("warming"), and after a held verdict everything is ignored until voicing
breaks and a new utterance starts.

Connected speech on a level pitch passes that test. A user who repeats a short
phrase on one pitch has a large part of the voiced time ignored, and the line
stays where it was, right or wrong. Shipped rule, known before this plan
(public data): 2.5–4.4 % of voiced time ignored on natural LibriSpeech reading,
6–10 % on spliced "one two three" streams. The splices mix takes, so their
pitch jumps between words: they understate the problem.

This is not the noise filter. Noise without a voice is kept out by the voice
gate (FireRedVAD) and the tonal notch before the pitch reaches this rule;
neither changes here.

## Candidates

Only the resonance cue's own gate instance changes. The "Likely heard as"
panel's gate keeps the shipped rule.

| id | rule |
|---|---|
| S0 | shipped |
| P10, P07, P05 | held = pitch spread ≤ 1.0 / 0.7 / 0.5 st (instead of 2) |
| L2 | held = the shipped spread over 2 s instead of 1 s, and no "steady start" watch |
| S2, S5 | shipped pitch test AND the spectrum stands still: movement S ≤ θ |
| D2, D5 | shipped pitch test AND movement D ≤ θ |

**Spectrum.** vtln already computes, per voiced 10 ms frame, the speech
envelope at 92 points from 800 to 5 000 Hz with the frame's mean taken out.
Every 4th point is used, in dB. Over the voiced frames of the last second (for
the steady-start watch: since the utterance's start, at least 20 frames, fewer
= standing still):

- S = root mean square over points of each point's standard deviation over time;
- D = mean over frames of the RMS difference from the frame 100 ms earlier
  (pairs with both frames voiced).

**θ** is set on the dev holds only, by rule: the smallest value, rounded up to
0.1 dB, that at most 2 % (S2, D2) or 5 % (S5, D5) of the decision instants
whose whole last second lies inside a hold exceed, in the worse of women and
men.

## Data (public)

- **Flat speech:** LibriSpeech readers, ~60 s each of their own utterances in
  a row, three versions: natural; pitch contour scaled to a quarter of its range
  around the reader's median (about 1 semitone); one single pitch (Praat
  overlap-add; timing and formants kept). Dev: 20 women and 20 men of dev-clean.
  Confirmation: 20 and 20 of test-clean.
- **Holds:** PVQD (CC BY 4.0), speakers with known sex and mean CAPE-V severity
  ≤ 30, one recording each. Hold = a voiced run ≥ 2.5 s with a pitch spread
  ≤ 3 st (Praat). Stream = the person's speech (repeated to ≥ 20 s), their holds
  with the recording's own gaps, their speech again. Dev: odd positions by id
  within each sex; confirmation: even.
- **Holds in noise:** the same with pink noise at 15 dB SNR.

All through the real pitch worker and FireRedVAD, then the resonance worker's
chain (`lab-engine.js` "frames" mode, narrowband detector, `resonanceCue.js`,
the 200 ms post clock).

## Bars (dev and confirmation; women and men each)

Share ignored = voiced pitch frames whose decision drops bins. A bar that a
sex misses is a miss.

1. **Flat speech counts.** On both flat versions the share ignored is at most
   half of S0's and at most 10 %.
2. **Held notes still don't.** Of the bins more than 1 s into a hold, the share
   ignored is no more than 3 points below S0's.
3. **The line survives a hold.** 90th percentile over holds of |u 0.3 s after the
   hold − u at its start| ≤ S0's + 0.05 u.
4. **Holds in noise.** As bar 2, no more than 10 points below S0's.
5. **Ordinary speech is unchanged.** Natural reading: per reader, |median shown u −
   S0's| has a median ≤ 0.05 u and a 90th percentile ≤ 0.10 u; jumps ≥ 0.8 u
   within 1 s at most S0's count + 10 % (+ 1).
6. **The added readings are right.** Flat versions: |median shown u − the same
   reader's natural-version median under S0|, median over readers ≤ S0's on
   the same streams + 0.05 u.
7. **CPU** of the resonance chain ≤ 1.03 × S0 (Node, interleaved).

**Choice.** Among candidates that meet bars 1–6 on dev: the lowest share
ignored on flat speech (the worse sex and version). A pitch-only candidate
(P, L) within 3 points of the best wins, as the simpler rule. Only that one goes to
confirmation, once. If none passes dev, nothing changes and the note says so.

Reported without a bar: how long the longest ignored stretch is; hum and fan
noise without a voice (Speech Commands background files): share of time with a position.
The private session recordings are looked at for information after the choice;
their results are kept outside this repository.
