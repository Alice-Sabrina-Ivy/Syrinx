# Pitch-only warning at 225 ms vs 200 ms resonance posts (D1)

Harness for D1 of [measurements/resonance-post-200ms-prereg-2026-12-14.md](../../../../measurements/resonance-post-200ms-prereg-2026-12-14.md):
a paired replay of the "Likely heard as" panel's pitch-only warning
([src/ml/pitch-only-warning.js](../../../../src/ml/pitch-only-warning.js), the shipped A40 + KP8-3 + DS10 with KS-Q5)
in which the two arms differ **only** in the times of the resonance worker's state posts: every 9th 25 ms chunk
(225 ms, the float sum the worker used until 2026-12-14; [scripts/resonance/legacy-post-clock.mjs](../../../resonance/legacy-post-clock.mjs))
or every 8th (200 ms, [src/resonance/postClock.js](../../../../src/resonance/postClock.js)). Public data only
(LibriSpeech test-clean, CC BY 4.0). Node, the REAL workers.

## Stages

| Stage | Script | What |
|---|---|---|
| 0 | `build_stimuli.py natL,hcsL` | 40 test-clean readers: `natL` (first ≥ 300 s natural) and `hcsL` PO (first ≥ 170 s natural, 7.2 kHz low-pass; then the next ≥ 40 s pitch only through WORLD — F0 × 1.7041 men up, ÷ 1.7041 women down, envelope unchanged), as `../build_jobs.py` builds `nat` / `hcs`. 16 kHz float32 per utterance + `jobs_natL.json` / `jobs_hcsL.json` (`meta.tShiftS`). |
| 1a | `chain.mjs pitch` | REAL pitch worker + REAL FireRedVAD (ready before the first chunk), 48 kHz, 1200-sample chunks; each chunk's posts cached with their voice-gate decision. |
| 1b | `chain.mjs ml` | The gender worker's chain ([scripts/heard-as/chain.mjs](../../chain.mjs) `replay()`: utterance gate, Silero speech detector, q8-v2 classifier every 450 ms); checks that replay()'s pitch equals stage 1a's and that this file's loop reproduces replay(); `--late=60` adds a fresh worker switched on at 60 s, ready at 64.05 s. |
| 2 | `chain.mjs res` | The REAL resonance worker made to post at every chunk (in-memory load hook), plus the head worker (200 ms) and the base tree's worker (225 ms) as shipped; checks that every shipped post equals the every-chunk post at its chunk. |
| 3 | `replay.mjs` | Hook + panel emulation (pitch → ML → resonance within a chunk; the panel's 2 s timer and 250 ms check at phases 0 / 500 / 1000 / 1500 ms; late switch-on at 60 s, phase 0) driving the REAL `heard-as.js` aggregator and the REAL warning, one instance per arm and phase. |
| 4 | `report.mjs` | The pre-registered outcomes and bars (failure set, hits within 10 / 15 s per base sex, natural false alarms per sex reader-balanced and update-weighted, per-reader maximum, on / off identity). |

## Run

```sh
cd <stimuli dir> && SYRINX_LIBRISPEECH=<LibriSpeech root> python -P <repo>/scripts/heard-as/pitch-only/cadence/build_stimuli.py natL,hcsL
J=<stimuli dir>/jobs_natL.json,<stimuli dir>/jobs_hcsL.json
node --max-old-space-size=4096 scripts/heard-as/pitch-only/cadence/chain.mjs pitch --jobs=$J --cache=<cache> [--budget-s=540]
node --max-old-space-size=4096 scripts/heard-as/pitch-only/cadence/chain.mjs ml --jobs=$J --cache=<cache> --silero=<silero_vad.onnx> --late=60 [--budget-s=540]
node --max-old-space-size=4096 scripts/heard-as/pitch-only/cadence/chain.mjs res --jobs=$J --cache=<cache> --base=<base source tree> [--budget-s=540]
node scripts/heard-as/pitch-only/cadence/replay.mjs --jobs=$J --cache=<cache> --out=build/res200/pitch-only/rows.jsonl
node scripts/heard-as/pitch-only/cadence/report.mjs --rows=build/res200/pitch-only/rows.jsonl --out=build/res200/pitch-only/summary.json
```

Stages 1a, 1b and 2 write `<cache>/<stage>/<key>.json` per session and skip sessions already written (`--budget-s`
stops starting new ones, so a run can be split over several calls). Needs: Python with numpy, scipy, soundfile,
pyworld and parselmouth (`rlab` from `scripts/resonance-lab`); the FireRedVAD files
(`node scripts/fetch-firered-model.mjs`, or `--firered=<dir>`); the pinned Silero file; the q8-v2 classifier in
`node_modules/@huggingface/transformers/.cache` (as `scripts/heard-as/chain.mjs` `loadClassifier`); a base source
tree (`git archive <base rev> src scripts public tests`, unpacked inside this repo).

The hcsL jobs use the same format as `../build_jobs.py`'s, so
`node scripts/cue-strip-smoke-wavs.mjs --pitch-only=<stimuli dir>/jobs_hcsL.json --pitch-only-man=hcsL_908_PO --pitch-only-woman=hcsL_4970_PO`
writes fake-mic files for `scripts/cue-strip-smoke.mjs --pitch-only` (shift at ~185 / ~176 s).
