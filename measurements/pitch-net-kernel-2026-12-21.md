# The pitch network in the app's own kernel (2026-12-21)

The pitch network of [pitch-net-prereg-2026-12-21.md](pitch-net-prereg-2026-12-21.md), with everything it hears and its decoder, as WebAssembly, ready before
there are trained weights. Nothing in the app uses it yet. Public speech only (LibriSpeech dev-clean, CC BY 4.0, and the repo's three test clips). No rule or constant of the network or the decoder was
chosen here.

Followed: `net.py` and `features.py` of 0eb58c7, `export.py` of ef6f5d8, `decode.py` of 8a28658.

## What there is

- **Two modules, one source for what they share.** `net.wasm` (resonance, 22,215 bytes) is byte for byte the module of 48c48d8, and `pack.py` still writes the shipped weight file byte for byte. `pitch.wasm` (70,158
  bytes, 23.0 KB gzip) is a module of its own: the resonance line cannot change by this work, and a worker loads only what it runs. Shared: `kernel.h` (arithmetic, layers), `fir.h` (the filter to 16 kHz).
- **In `pitch.c`:** the features from 16 kHz sound, step by step (four filters, four spectra, four correlations, fine timing), the network, and in `path.h` the decoder. The tables of the
  features (filters, windows, axes) are not worked out again: the weight file has `features.py`'s own numbers.
- **`pack_pitch.py`:** the study's export → one weight file of 2.51 MB: dense layers in 8 bits, convolutions and output layer in 32-bit floats (16 bits in the kernel).
- **`src/pitch-net/pitch-net.js`:** `createPitchNet(module, bytes, sampleRate)`, `push(samples, endTime)`.

**Where plan and network differ:** nothing that matters here. The plan's "1.6 M weights" are 1,572,087; the plan's four stem layers start with a 1 x 1 convolution, as in `net.py`.

**The decoder is in C.** The study's `decode.mjs` gave the same line, but took 3.9 to 5.3 ms per second of sound, about a fifth of the path, and at live pace on the full computer the path was then over 25 ms. In C it takes 1.3 to 2.0.

## Values

| | |
|---|---|
| features against `features.py`, 3 test clips, 600 steps | at most 1e-5 (limit of `export.py`: 1e-3) |
| the same, made sounds of 10 s: loud, faint and clipped voice, noise, clicks | at most 6e-5 |
| the same: a sine sweep, a pure 7 kHz tone, a voice on a constant offset of 0.6 of full scale | **over the limit:** 0.012, 0.023, 0.87 |
| scores against PyTorch, the same weights on both sides, 4 random sets (2 of other shapes), 3 clips | at most 0.0034 |
| decoder against `decode.py`, 794 values, 4 settings (one with hum lines) | pitch within 1.4e-5 Hz, certainty within 3e-8 |
| Chrome 159 and Firefox 162 against Node, 10 s, 794 values | the same bit for bit |

In the three sounds over the limit, parts of the input hold nothing but the rounding errors of 32-bit numbers, and the scale of the features makes them large. `features.py` is then as far from 64-bit arithmetic (sweep 0.044,
like the kernel) or somewhat less (tone 0.006 against 0.029, offset 0.39 against 0.87). A constant offset alone gave no pitch at any size from 0.001 to 0.6.

**Sound under 1e-12 of full scale (-240 dB) is silence** (added after the review). Its squares and products leave the normal range of 32-bit floats, and the processor then takes several times as long: a voice at 1e-38 took 69 ms per
second instead of 13, one that fades out in floats 29. Now every level from 1 to 1e-42 takes 11 to 15. An ordinary voice gives the same line bit for bit (3 clips, 3 sample rates). `net.wasm` has no such step, so its filter still slows down
on such sound; it was to stay as it is.

### What 8 bits cost

The numbers above compare equal weights. `export.py` says when a port of the 32-bit weights passes: features within 1e-3, scores within 0.03, posts within 1 cent. 8-bit weights keep the first and **miss the other two** on the test networks (3
recordings of 10 s, 2,382 values):

| test network | pitch scores | voice, roughness | posted values that differ (a pitch on one side only, or over 10 cents) | over 1 cent; largest |
|---|---|---|---|---|
| after 700 training steps (this note said 300 at first) | 0.014 | **0.031** | 2 | **1; 9 cents** |
| after 1,000 training steps | **0.083** | **0.054** | 3 | **4; 25 cents** |

Those two rules are the wrong ones to decide by. The study's own runner (`run_net.py`: bfloat16, scores stored in 16 bits) misses them by more on the same recordings and network: pitch scores 0.15, voice and roughness 0.08. On the line, 1,000-step network, the study's
quick development set (159 recordings, 56 min, 266,882 values), everything against true 32 bits:

| | a pitch on one side only | over 1 cent (of those with a pitch in both) | over 10 cents | over 600 cents | selection score of the bench, 90 % interval | drops and leaps a minute (32 bits: 42.1) |
|---|---|---|---|---|---|---|
| 8 bits, the kernel | 0.06 % | 0.25 % | 0.16 % | 0.013 % | -0.1 [-0.2, +0.1] | 42.1 |
| 16 bits, as `run_net.py` calculates | 0.08 % | 1.18 % | 0.48 % | 0.016 % | +0.1 [0.0, +0.4] | 40.3 |
| 8 bits, and the app's steps, which begin 2 ms earlier | 1.09 % | 71 % | 8.9 % | 0.13 % | -0.7 [-1.0, +0.1] | 43.8 |

So on this network 8 bits change less than the way the study calculates, and far less than where the steps begin. 16 bits in the dense layers would cost 2.5 to 3 ms per second of sound more and 3.79 MB instead of 2.51; nothing here asks for it. (16 bits here on the
processor; the card may round a little differently.)

**The plan's guard** (8 bits at most 0.3 points of score under 32) has to be answered again with the trained weights. Three things must be equal on both sides, or the difference is not that of the weights: true 32 bits
(`run_net32.py`), the same steps (`run_pitch.mjs --x16`), and the same hum lines when the chosen decoder has veto (`run_pitch.mjs --base=`). The three commands are at the top of `run_net32.py`; the bench then prints the difference of the scores and the
number of drops and leaps for both. The hum lines matter most: without them, which is how the first version of `run_pitch.mjs` ran, 17 % of the values on the 126 recordings with a hum differ, hum alone shows a pitch in 50 % of the time
instead of 1 %, and the score comes out 0.6 points above the 32-bit network's. With them 0.06 % differ (222,482 values).

`check_pitch.mjs` compares a packed file with its export and stops at 0.3 % differing values. That number was chosen here, after seeing the test networks: an alarm for a file packed wrongly, not a measure of quality.

## Time

ms per second of sound, one thread, development computer (i9-11900K) at 77 to 99 % load from other work, medians; the resonance network's step alternates with it as the yardstick. Limit of the plan: 25, not under load. An unloaded
computer was not to be had.

| | filter to 16 kHz | features | network | decoder | whole path | resonance network alone |
|---|---|---|---|---|---|---|
| Node, back to back (2 runs) | 0.4, 0.5 | 1.7, 2.0 | 7.9, 9.1 | 1.3, 1.3 | **11.2, 13.0** (process CPU 12.3, 14.0) | 5.7, 6.6 |
| Node, a step every 25 ms (2 runs) | 1.0, 1.0 | 3.0, 3.0 | 14.5, 14.9 | 2.0, 2.0 | **20.4, 20.8** (mean 22.9, 23.1) | 12.8, 13.3 |
| Chrome 159, back to back (2 runs) | 0.7, 0.5 | 2.8, 2.1 | 12.9, 9.4 | 1.7, 1.3 | **18.0, 13.4** | 9.4, 7.5 |
| Firefox 162, back to back (2 runs) | 0.7, 0.7 | 2.8, 3.0 | 14.3, 15.4 | 1.6, 1.5 | **19.3, 21.3** | 9.7, 9.7 |

At live pace in a worker, `push()` with 25 ms chunks at 48 kHz: Chrome 23.3 and 23.2 (the worker's whole thread, messages and timers included: 25.2 and 25.8), Firefox 19.2 and 30.3 (one step
of that run was held up for 27 ms); the resonance path with its features beside it 17.4 and 17.0 (thread 20.1 and 19.9), 16.3 and 17.8.

Later the same evening, with the computer 46 to 63 % busy (module as shipped now; live pace = rounds of 6 s with 25 ms chunks at 48 kHz):

| | whole pitch path | resonance path with its features |
|---|---|---|
| Node, back to back (3 runs) | 9.9, 10.3, 12.6 | 6.8, 7.1, 8.5 |
| Node, live pace (10 rounds) | 18.4 to 24.5 | 14.9 to 18.3 |
| Chrome 159, live pace in a worker (3 and 5 rounds) | median 19.3 and 16.9; whole thread 21.4 and 19.0 | 15.0 and 12.5; thread 17.0 and 15.5 |
| Firefox 162, live pace in a worker (3, 5 and 5 rounds) | median **34.9**, 17.3 and 18.6 | 17.1, 11.9 and 13.5 |
| both networks in one thread on one 16 kHz sound, Node, live pace (4 rounds) | 29.9 to 31.3 for both together | |

The review measured on the computer at 82 to 100 % load: Node back to back 18, 29 and 30, Chrome 19 and 19, Firefox 25 and 17, Chrome's whole thread at live pace 28.0 and 24.2, Node at live pace 28 to 40, both networks in one thread 45 to 82.

So: **under the limit of 25 on a half-busy computer, except for one Firefox run, and over it on a full one.** The time goes with the load (a step at live pace costs up to twice as much as back to back). The Firefox run over the limit had a step of
49 ms, most likely the computer being busy elsewhere: in the ten rounds after it no step took over 3.5 ms. The plan's limit is meant for a computer without other work, and that has still not been measured. The network is about 70 % of the path. Inside it (one run, medians): five blocks 5.1, four stem layers 5.1, output layer 1.7, first
dense layer 1.4, direct path 1.0. If a slower computer needs less: the width d counts in blocks, first and output layer (256 → 192 would save about 3 of 14 ms, by the weights that go), the stem's first two widths after
that. Features and decoder are no longer worth work.

**Delay.** The filter to 16 kHz holds 2 ms back. A step grid that starts with the stream would therefore always wait for one chunk more (25 ms) at 48 kHz, so the stream begins with 2 ms of silence: every chunk of 25 ms gives a step
made of sound up to 2 ms before its end. At 44.1 kHz the app's chunk is 0.2 samples short of a step, and the wait wanders between 0 and 25 ms.

## Tests

`tests/pitch-net/reference-test.js` (first rows above; fixtures from `scripts/net-kernel/pitch_ref.mjs`), `tests/pitch-net/pitch-net-test.js` (a network put together by hand that follows a gliding tone at 16 / 44.1 / 48 / 96 kHz, no value over a semitone off, with the
right times; chunks from 1 to 8,192 samples and odd first ones, two streams side by side and a restart bit for bit; a minute of zeros, 1e-7 noise, clipping, NaN, infinite and huge samples; sound under -240 dB; a click at its own time by the steps' clock, the clock after a restart and after a refused chunk; scores that overflow; damaged and unfitting files), `tests/pitch-net/run-pitch-test.js` (the runner's
posts are the app's line; hum lines reach the decoder at the right step), `tests/net-kernel/build-test.js`. 21 faults planted in the live module, the runner and the kernel were all noticed by these scripts.
By hand: `build.mjs --check-shipped` (both modules byte-identical, Windows x64), `pack_pitch_test.py` (20 checks).

## Not covered

Trained weights: every number about 8 bits is from test networks. Phones, Safari, an idle computer. `run_net32.py` on the graphics card (run on the processor only, where it gives the export's scores exactly). The hum veto is in the decoder but only runs when the weight
file's settings ask for it, and it does not cover the early answer, in `decode.py` as here: whoever draws that while a hum is known has to leave it out.

## Faults found in the review and repaired

`run_pitch.mjs` ignored the hum lines (above). After a chunk refused as too long, every later step was dated early by that chunk's length until `reset()`. Scores that are no numbers gave a calm 50 Hz line instead of an error: the check looked at the
decoder's result, which hides them. Very faint sound took up to five times the time. The tests did not notice a clock 4 ms off or one that `reset()` did not clear.
