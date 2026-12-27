# Training the resonance network

The code that trained `resonance-p1-a.bin` (network P1; [plan](../../../measurements/resonance-net-prereg-2026-12-21.md),
[results](../../../measurements/resonance-net-round4-2026-12-22.md)). 17 files, about 1,550 lines; its tests and score tables are in
[net-bench](../net-bench/), about 4,500 lines. The page needs none of it: it reads the finished weight file.

**It cannot be run from this repository alone.** It is here so that what was done can be read. Missing are:

- **The simulators** `creak.py` (creaky voice), `suppress.py` and `cheapmic.py` (damaging microphones). They are left out because part of
  their settings was fitted to the user's own recordings, kept outside this repository. `train.py` imports them from `--sim`.
- **The packed recordings**, about 15 GB beside LibriSpeech: LibriSpeech (openslr.org/12), Common Voice 22 English and Samrómur Milljón, cut, chosen and
  converted to 16 kHz. `scripts/resonance/desktop/pack.py` packs LibriSpeech; how the other two were chosen is told in the plan.
- **The formant tracks** of all readers (`prepare.py` makes them, once) and the voices of `physical.py`, whose engine cargo fetches.
- **A graphics card** with CUDA. N3, on which P1 builds, took 1 h 48 min for 24,000 steps on an RTX 3090; P1 is 8,000 steps more.

Whoever writes simulators of their own can train a network with it, but not this one again.

`feed.py`, `sound.py` and `readers.py` make the sound, `model.py` is the network, `train.py` trains, `export.py` writes the weights, `kernel-check.mjs`
compares them with the page's kernel.
