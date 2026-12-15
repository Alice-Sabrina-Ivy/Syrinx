# Resonance cue, sudden drops: E80 on the confirmation set — pre-registration (2026-12-14)

Committed before any candidate is run on the confirmation set. First round:
[resonance-edge-drop-2026-12-14.md](resonance-edge-drop-2026-12-14.md).

**User decision 2026-12-14:** go ahead with E80 although it missed the first
plan's target (T 0.64, bar 0.50), tested once on the held-back speakers, with
the result reported to the user before any PR. The accepted cost: under heavy
noise suppression the reading can still sit at the bottom. The user's
microphone when it happened was a Logitech C910 webcam.

**E80, frozen as in 5ddfa5f:** `edgeRule = { windowS: 5, share: 0.8, minBins: 20 }`
in `resonanceCue.js`. A vtln bin at an end of the search range is "no value"
unless ≥ 80 % of the valued admitted bins of the last 5 s of voiced time (at
least 20) sit at the same end.

**Data:** the first plan's confirmation column, unchanged (234 Speech Commands
speakers, 30 AudioMNIST speakers clean and 12 of them suppressed, DeepFilterNet 3
included, 10 + 10 LibriSpeech train-clean-100 readers). Seen before: S0 on all
Speech Commands and AudioMNIST streams (43 falls in 467 speakers, 31 of them on
dev). Not seen: any candidate, and S0 on the LibriSpeech readers and DeepFilterNet 3.

**Must hold** (S0 and E80 only, one run):

- P1 sudden falls (`drops.mjs`'s definition, unchanged) on Speech Commands:
  E80 ≤ 25 % of S0's.
- P2 nothing gets worse: edge % ≤ S0 and excursions ≤ S0 + 0.5 points in both
  Speech Commands groups; suppressed AudioMNIST, women and men: edge % ≤ S0 and
  falls ≤ S0 + 1 (DeepFilterNet 3 counted with the rest).
- G1–G7 of the first plan with its bars, women and men. G8: CPU ≤ 1.10 × S0.

Reported without a bar: T and its six ratios. All pass → E80 becomes the
default, and the user gets the result before any PR. Any miss → STOP and
report. The private session recordings are checked afterwards; their results
stay outside this repository.
