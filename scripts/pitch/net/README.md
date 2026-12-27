# Training the pitch network

The code that trained `pitch-c5.bin` (candidate 5; [plan and amendments](../../../measurements/pitch-net-prereg-2026-12-21.md),
[results](../../../measurements/pitch-net-doubling2-2026-12-22.md)), and the tests of it. The page needs none of it: it reads the finished weight file.

**It cannot be run from this repository alone.** It is here so that what was done can be read. Missing are:

- **The simulators** `creak.py` (creaky voice with known pulses), `suppress.py` and `cheapmic.py` (damaging microphones). They are left out because part
  of their settings was fitted to the user's own recordings, kept outside this repository; what may be trained on is drawn from general kinds only.
- **Small helpers**: `loader.py` (reads the packed recordings), `creak2.py` (a second creak simulator, for one test) and `rmv.py` (runs RMVPE for the
  comparison in `baselines.py`).
- **The packed recordings**: LibriSpeech, Common Voice 22 English, Samrómur Milljón, CMU ARCTIC, OpenNeuro ds005403 and MUSAN. Who made them is in
  [THIRD_PARTY_NOTICES.md](../../../THIRD_PARTY_NOTICES.md) and [CREDITS.txt](../../../licenses/syrinx-pitch-net/CREDITS.txt).
- **A graphics card** with CUDA.

`labels.py` measures the readers, `gen.py`, `even.py` and `mix_shards.py` make the training sound, `net.py` is the network, `train.py` trains, `export.py`
writes the weights, `decode.py` and `decode.mjs` are the live decoder; `score.py`, `bench.py` and `guards.py` judge.
