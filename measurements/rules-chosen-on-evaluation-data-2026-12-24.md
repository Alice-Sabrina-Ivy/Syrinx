# Which rule numbers were chosen with evaluation-only recordings (2026-12-24)

Some recordings may be listened to and measured but not trained on or passed on: EARS and ESC-50 (CC BY-NC), CREMA-D, PTDB-TUG, FDA, Hillenbrand, the Versatile Voice demonstrations and the Saarbruecken voice database. No network was trained on them. Of their
sound this repository holds only Hillenbrand's vowels, 1,116 words that have been test files here since April 2026 (`tests/dsp/data/men` and `women`; public domain, see [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)); this page said until 2026-12-26 that it holds none. **But some numbers of the page's rules were chosen by looking at them.** A number like "8 dB" holds nothing of a recording; whether a choice made on non-commercial recordings is a problem for a free, open project is a question of law that this note does not
answer. It says which numbers these are and how to choose them again without such recordings. That has not been done.

## The numbers

**Decided by them** (without these recordings the plan could not have chosen as it did):

| number | where | chosen on |
|---|---|---|
| whose voice it is on the pitch line: 8 dB, 120 s, .15, 10 s, 12 s | `OWN_VOICE`, [ownVoice.js](../src/audio/ownVoice.js); [plan](own-voice-prereg-2026-12-22.md), [result](own-voice-2026-12-22.md) | **EARS** (40 people at their real loudness: high then low, loud then usual, practice sessions with laughter and moods) decides between the rules; LibriSpeech readers for the other voice; CREMA-D for the last look |
| the deep-voice guard of the earlier pitch reader: 10, 4 of 6, under 110 Hz | `LOW_GUARD`, [boersma-ac.js](../src/dsp/boersma-ac.js); [plan](pitch-low-guard-prereg-2026-12-16.md) | 20 **EARS** men in a low voice, 14 lowered LibriSpeech men, the user's own recordings (kept outside this repository); **ESC-50** for the false line |
| the low-pitch evidence of the earlier pitch reader: 6 dB, .06, under 75 Hz | `lowEvidence`, same file; [plan](pitch-low-evidence-prereg-2026-12-21.md) | 20 LibriSpeech readers, the same 34 low voices, engines of **ESC-50** |
| the lower end of the earlier reader's search and of the charts: 50 Hz | `minPitchHz`, `PITCH_DISPLAY_RANGE`; [plan](pitch-floor-prereg-2026-12-16.md) | 20 LibriSpeech men and 20 **EARS** men. The charts' 50 Hz has since been decided as such, whatever a study says |

*Added on 2027-01-01, for Voice Shaper:*

| number | where | chosen on |
|---|---|---|
| the inner numbers of the engine that moves a recording: where pulses lie, what is taken for voice | the constants at the top of [grains.js](../src/voice-preview/engine/grains.js); plans [1](voice-shaper-grains-plan-2026-12-29.md), [2](voice-shaper-grains-2-plan-2026-12-29.md), [3](voice-shaper-grains-3-plan-2026-12-30.md) | first 13 people of **EARS**, one sentence each; later 79 people seen before, 40 of them of **EARS**, beside VCTK, Common Voice and AVID; what is louder in a pause than a voice would be (`ALONE_DB`) also on made-up scenes with sounds of **ESC-50**. Counted then on 100 people of VCTK |
| the network's voice is made as loud as the engine's from 100 Hz on | `above()`, [maker.js](../src/voice-preview/engine/maker.js); [plan](voice-maker-low-end-plan-2026-12-29.md), [result](voice-maker-low-end-2026-12-30.md) | 16 people, 10 of them of **EARS** and 6 of VCTK; confirmed on 20 of **PTDB-TUG** |
| how far the resonance goes with the pitch where nobody knows how a voice lies: 1.75 % a semitone | `LINE`, [master.js](../src/voice-preview/master.js); [result](voice-shaper-aimed-end-2026-12-30.md) | 20 women of **EARS** |

The two rules of the earlier pitch reader matter only where that reader draws: chosen in Settings, or when the network cannot run.

**Limited by them** (chosen on free recordings, but a candidate could fail on these):

| number | where | which recordings could forbid it |
|---|---|---|
| when the pitch line's voice filter opens: 3 of 8 | [voiceOpening.js](../src/audio/voiceOpening.js); [room-noise](room-noise-prereg-2026-12-23.md) | ESC-50 beside made sounds and MUSAN |
| the line up to 700 Hz | `CEILING`, `scripts/net-kernel/path.h`; [pitch-high](pitch-high-prereg-2026-12-23.md) | EARS (high voice), ESC-50 (noise), Saarbruecken (vowels), beside VocalSet's singers. Taken against its plan |
| "Your voice has changed": 7 semitones, half | [catchingUp.js](../src/utils/catchingUp.js); [last-fixes](last-fixes-prereg-2026-12-22.md) | EARS (`styles`), beside 80 readers |
| the resonance row's times and words | [rowState.js](../src/resonance-net/rowState.js), [standing.js](../src/resonance-net/standing.js), [asOfNow.js](../src/resonance-net/asOfNow.js); plans [line](resonance-line-prereg-2026-12-22.md), [row](resonance-row-prereg-2026-12-22.md), [P1](resonance-p1-prereg-2026-12-22.md), [now](resonance-now-prereg-2026-12-23.md) | EARS (`styles`), beside LibriSpeech and Coswara |
| which of several trained networks the page has, and the pitch decoder's settings | [pitch](pitch-net-prereg-2026-12-21.md), [resonance](resonance-net-prereg-2026-12-21.md) | the test benches of both studies hold ESC-50, EARS or Saarbruecken beside free recordings |
| which trained network makes Voice Shaper's voices (e1), the form of its file, and the corrections at use (`FALL`, `LEVEL_FROM`, a recording whose top is empty) | [maker-model.js](../src/voice-preview/maker-model.js), [maker-inputs.js](../src/voice-preview/engine/maker-inputs.js), `maker-top.js`; [networks](voice-maker-moved-2026-12-30.md), [file](voice-maker-file-2026-12-29.md), [at use](voice-maker-at-use-2026-12-30.md), [microphones](voice-maker-poor-microphones-2026-12-30.md) | the 23 measuring voices: 13 people of EARS beside 10 of VCTK (added 2027-01-01). The network was never trained on EARS |

**Not concerned:** the resonance's own loudness limit (12 dB, `src/resonance-net/ownVoice.js`) was set with the first version of that line, not chosen in a plan. `place_sd` in the header of the resonance weights was fitted on half of Hillenbrand's
speakers; the page does not read it. The resonance scale and bands come from LibriSpeech and Common Voice.

## What it would take to choose the first table again

What EARS gives is people who speak in several ways **at the loudness they really had**, in one session, with one microphone. Most free corpora do not: LibriSpeech is levelled, Common Voice and Samrómur have one way of speaking at whatever level the device chose.
Of the free corpora that the studies already had:

| corpus | licence | what it has | what it lacks |
|---|---|---|---|
| **AVID** | CC BY 4.0 | 25 women and 25 men, sentences and a paragraph, each **soft, normal, loud and very loud**, with the sound level measured beside every recording | no high or low voice on purpose, no laughter, no moods |
| VocalSet | CC BY 4.0 | 20 trained singers, soft to loud, over their whole range | singing, not talk; its levels have not been checked; only its vocal fry was at hand |
| Coswara | CC BY 4.0 | counting and held vowels at home, many microphones | one way of speaking |
| OpenNeuro ds005403, OSF 5yn2f | CC0, CC BY 4.0 | reading with a laryngograph | one way of speaking, no measured sound level |

- **Own voice:** AVID can stand in for "loud, then usual", "usual, then soft" and a practice session built from its four loudnesses. "High, then low" would need made voices (a reader's pitch moved by calculation, at AVID's loudness differences) or new
  recordings; laughter and moods have no free stand-in here. AVID's development people (20 men, 14 women with ordinary sentences) can choose; its held-out people are still closed and could be the last look.
- **Deep-voice guard, low-pitch evidence, 50 Hz:** of the 4,959 readers packed for the trainings (nearly all of these from Common Voice) about 25 have a middle pitch under 80 Hz and about 150 under 90 Hz, enough to stand in for the 20 of EARS. Most of them trained the network, which does not matter for the earlier reader's rules. Loudness plays no part. The noises can come from MUSAN's public-domain part. The labels are Praat's, as before.
- For each: a new plan with candidates, limits and the rule of choice, written before scoring (the limits of the old plans can be kept), the scorers of `scripts/voice-rules/` and `scripts/session-oracle/` with other lists, a few hours of a computer. If the choice falls on
  other numbers, the page changes and its tests with it.
- The second table needs less: the same commands without the forbidding rows, to see whether another candidate would have won.
