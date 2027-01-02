# The voice maker's file: 8 bits cost nothing that can be measured, and it is just quick enough here (2026-12-29)

Plan, with the limits: [voice-maker-file-plan-2026-12-29.md](voice-maker-file-plan-2026-12-29.md). Code: `scripts/voice-maker/`, `src/voice-preview/engine/maker-net.js`. **Nobody has listened,** and the network is still being trained; this says nothing about how good it sounds.

- **Later (section 6): from step 134,637 on 8 bits are too coarse, and the app takes the next finer form, 4.81 MB.** What the next lines and sections 1 to 5 say of 8 bits holds for the networks named there.
- **The app takes the smallest form: 4.49 MB** (every matrix in 8 bits, 32-bit sums). On the 23 confirming voices it keeps every limit by a wide margin, with the trial's last network and with the first one of the long run.
- **5 s of sound take 1.1 to 1.3 s** in headless Chrome on this PC, one thread, first run; the limit was 1.25 s. Kept at the PC's quiet speed (1.08 and 1.21 s); as the clock showed it, kept in one round of measuring (1.13) and missed in the other (1.31), when other work kept the PC 62 % busy.
- **Pieces of half a second give the same numbers as the whole** (-120 dB or better), without working anything out twice.

## 1. The file is the trained network

Inputs of real voices, whole recordings, two to three voices at 0/0 and +6/+10. dB: the difference under the size of the network's output.

| | against torch | pieces against whole |
|---|---|---|
| 32 bit, ONNX Runtime on the processor | -118 to -125 | -121 to -129 |
| 32 bit, ONNX Runtime Web through `maker-net.js` | -119 to -125 | -121 to -139 |
| 16-bit floats | -70 | the same |
| 8 bits, trial, step 17,402 | -34 to -35 | the same |
| 8 bits, long run, step 49,236 | **-30 to -32** | the same |

A frame depends on 39 frames to either side (.42 s): thirteen convolutions that see three each. The file hands out what every convolution still needs of the last six frames and takes it back with the next piece, so the pieces are the whole but for the last digit of a 32-bit float. If only some frames are wanted, the 39 to either side are gone through and thrown away; the wanted ones come out the same (-120 dB or better).

The whole way in the app's own modules (`maker-inputs.js`, `maker-net.js`, back to sound), given the same noise, against the training's code: -61 to -83 dB inside the voice, five voices at three steps, 32-bit file. (That was the rounding of the training's code, not of the app's: section 6.)

## 2. Choosing the form: 12 people the network was trained on

Against the sound from the 32-bit file; mean over the voices, the worst of the three steps. Half limits: UTMOS .01, outline .05 dB, harmonics to noise .05 dB.

| form | MB | UTMOS lost | outline, dB more | harmonics to noise, dB | waves apart |
|---|---|---|---|---|---|
| **A all matrices 8 bits** | 4.49 | +.0013 | +.0015 | -.025 | -37 dB |
| B picture part 16 | 4.81 | +.0004 | +.0001 | -.015 | -42 |
| C and the time part's first and last layer | 5.30 | +.0001 | .0000 | -.004 | -53 |
| D all 16 | 8.81 | .0000 | .0000 | -.001 | -76 |

All four keep half of every limit; so A, the smallest.

## 3. Confirmed on 23 voices nobody chose anything on

Three of them (p227, m03, f10) had been looked at before, as numbers and not as sound (plan, section 0). 9 women, 14 men; UTMOS where the voice made lies under 230 Hz. In brackets the worst single voice.

| network | step | UTMOS lost, limit .02 (n) | outline, dB more, limit .1 | harmonics to noise, dB, limit .1 either side |
|---|---|---|---|---|
| trial, step 17,402 | 0/0 | +.001 (22; +.015) | +.002 (+.005) | -.024 (+.09) |
| | +6/+10 | -.003 (16; +.008) | -.005 (+.001) | -.032 (-.14) |
| | -3/-16 | .000 (23; +.005) | -.002 (+.004) | -.020 (-.08) |
| long run, step 49,236 | 0/0 | +.001 (22; +.011) | +.002 (+.006) | +.008 (+.11) |
| | +6/+10 | .000 (16; +.010) | +.004 (+.019) | -.001 (-.09) |
| | -3/-16 | -.001 (23; +.009) | +.002 (+.011) | -.006 (-.14) |

No single voice lies beyond three times a limit; no click more; the pitch moves by .1 to .2 cents. Women and men by themselves: never more than .003 UTMOS.

**The rounding grows with training:** from -35 to -30 dB of the network's output in 32,000 steps. In finished sound nothing of it shows yet (at step 134,637 it does: section 6). The network that ships has to be counted again; `make.py` does it with every file and stops at a miss. Where it comes from, on four people of section 2 (numbers only, step 49,236): all 8 bits -30 dB; picture part finer -37; picture part and the time part's first layer finer -45 (5.08 MB); the time part finer alone -31. So the next form to take would be B, for .3 MB.

## 4. Speed and memory

Headless Chrome 159, i9-11900K, one WebAssembly thread, new worker for every row, 469 frames = 5.00 s, five rounds, middle value; in brackets for the speed the loop of whole numbers has when the PC is quietest (868 ms; it took 874 to 973 in the first measuring and 873 to 1,029 in the second). A network was being trained on the same PC. "Opening" includes starting the runtime.

| file, frames a piece | opening | **first run** | later runs | first piece ready | memory |
|---|---|---|---|---|---|
| 32 bit, whole | .25 (.24) | 1.10 (1.05) | 1.04 (1.00) | 1.10 | 200 MB |
| 32 bit, 48 | .25 (.23) | 1.13 (1.12) | 1.08 (1.03) | .18 | 80 |
| 16 bit, whole | .30 (.27) | 1.21 (1.16) | 1.14 (1.05) | 1.21 | 217 |
| 16 bit, 48 | .29 (.27) | 1.19 (1.11) | 1.09 (1.07) | .18 | 73 |
| 8 bit, whole | .27 (.26) | 1.10 (1.08) | 1.08 (1.05) | 1.10 | 260 |
| **8 bit, 48** | .30 (.28) | **1.13 (1.08)** | 1.09 (1.02) | .17 | 73 |
| *PC 62 % busy instead of 40:* 8 bit, 48 | .33 (.31) | **1.31 (1.21)** | 1.29 (1.17) | .20 | 73 |
| 32 bit, 48 | .27 (.25) | 1.28 (1.20) | 1.30 (1.21) | .19 | 80 |

- Single first runs of the 8-bit file in pieces: 1.05 to 1.18 s, and 1.12 to 1.47 s in the busier round.
- The forms do not differ in speed, as expected: all are worked out in 32 bits.
- Piece length, chosen on chance numbers (three rounds, first run, for a loop of 905 ms, the quietest then): 24 frames 1.30, **48 1.12**, 96 1.13, 192 1.24, whole 1.17 s.
- Leaving out what is not voice (`wanted`): 88 % of the frames are gone through on the 23 voices, 77 % on the 12. A recording with longer pauses gains more.
- For comparison, in Node: inputs .05 to .12 s, sound out of the answer .01 s.

**Where the time goes** (Node, parts of the network by themselves, 5 s): the picture part's 1x1 layers .61 s, its 7x7 layers .29 s, the time part .13 s. The 1x1 layers run at 16 G multiply-adds a second; the most that this instruction set gave in a loop written for it is 18. So a better graph would win little there. The 7x7 layers are a tenth of the sums and more than a quarter of the time. A kernel of the project's own (as the pitch and the resonance network have) with fused multiply-adds, which Chrome has as "relaxed SIMD", reached 30 G in the same loop; my guess is .5 to .6 s for the whole network. Not built, not tried.

## 5. What this does not say

- Whether anybody hears a difference between 8 and 32 bits.
- How long a laptop takes. "Half as fast as this PC" is an assumption; if it holds, the network alone needs 2.2 to 2.6 s for 5 s, against 2.5 s in the design. Phones, Safari and Firefox: not tried.
- What the finished network costs in 8 bits.

## 6. Newer networks of the long run (2026-12-30)

**8 bits no longer keep every limit.** The 23 voices of section 3, each form against the 32-bit file of the same network; the worst of the three steps, in brackets the worst single voice. The network of step 134,637:

| form | MB | UTMOS lost, limit .02 | outline, dB more, limit .1 | harmonics to noise, dB, limit .1 either side | waves apart |
|---|---|---|---|---|---|
| all 8 bits | 4.49 | +.004 | +.016 | **-.16 (-.48), missed at every step** | -31 dB |
| **picture part 16** | 4.81 | +.001 | .000 | .00 (.06) | -41 |
| and the time part's first layer | 5.08 | .000 | .000 | .00 (.03) | -45 |
| all 16 | 8.81 | .000 | .000 | .00 (.01) | -69 |

So the app's form is now the picture part in 16-bit floats and the rest in 8 bits (`FORM` in `export.py`), as the plan has it: "If it misses: the next finer form is measured on b, and the note says that b then no longer confirms it." The 23 voices chose this form and do not confirm it; it lies 25 times under the limit that 8 bits missed.

**The network of step 204,927 in this form** went through `make.py` from end to end (five minutes, one processor): UTMOS +.000 at most, outline +.001 dB, harmonics to noise -.010 dB (worst single voice .12), -39 to -41 dB apart. Every limit is kept.

One check of the tools was too narrow for it: that short stretches by themselves are the whole again was held to -110 dB, and one stretch of 25 frames lay at -109, .0008 of 46.55 in a single value of a single frame. That is rounding: over the same frames the whole run lies as far from torch. The limit is -100 now, as in the other checks. It was moved after the miss had been seen, so what it still finds was tried: with 18 of the 39 frames of neighbours left out the stretches lie at -56 to -77 dB; with 12 left out neither limit notices anything.

**From a recording to the finished sound** the app's modules make what the training's code makes: -121 dB or better inside the voice, nine recordings from 81 to 368 Hz and up to 12 s (`whole.py`, new). For that the training's `inputs.py` is calculated in 64 bit. In its own 32 bit the same sounds lie at -48 (368 Hz, 6 s) to -66 dB: there the places of the pulses are rounded, and the more, the later in a recording and the higher the voice. So a limit of -55 dB that the app had missed was missed by the training's code. In Chrome and in Node the app's sound is the same bit for bit (five voices, three steps).

**The whole order in Chrome,** 5 s of sound, a worker of its own each time, 8 runs, PC 62 % busy, one thread, 8-bit file: the first 1.57 s (1.16 to 1.72; 1.49 at quiet speed), a later one 1.3 s; the grain engine's sound is there after .28 s. The network alone 1.05 s.
