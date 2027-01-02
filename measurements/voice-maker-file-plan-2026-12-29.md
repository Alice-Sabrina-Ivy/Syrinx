# The voice maker's file: may its weights stand in 8 bits, and is it quick enough in a browser? (plan, 2026-12-29)

**State: the plan, committed before any sound of a smaller file was scored.** Result: [voice-maker-file-2026-12-29.md](voice-maker-file-2026-12-29.md) (first planned under the date of the next day). No limit is moved after its score has been seen; what is added later stands in section 6 with its time.

The voice maker is a small network of the project's own (4.4 M weights, 24 kHz) that is to make the voiced stretches of a changed voice in Voice Shaper, under 11 kHz. It is being trained; whether it ships is decided by ear later, and nothing here says that it sounds good. This is only about its file: `scripts/voice-maker/export.py` turns a trained network into one ONNX file, `src/voice-preview/engine/maker-net.js` runs it in ONNX Runtime Web, on one thread.

## 0. What was known when this was written

- All forms of the file are worked out in 32-bit floats; only the way the weights are stored differs. So the forms cannot differ in speed once the file is open, and what 8 bits cost is rounding of the weights, nothing else.
- On three voices of section 1 b (p227, m03, f10), numbers only, no sound: the 32-bit file gives torch's output but for -121 dB; 16-bit floats -70 dB; 8 bits -34 to -35 dB. Cut into pieces against whole: -125 dB.
- A network of the same form with weights by chance took 1.0 to 1.25 s for 5 s of sound in the runtime on this PC.

## 1. Whose voices

- **a. To choose the form:** 12 people of VCTK, 6 women and 6 men, that the network was trained on (only the difference between two files is looked at, so that does not matter), one sentence each of 3.2 to 5 s. People and sentences by a fixed order that has nothing to do with the sound (crc32 of their names), sentences out of the quarter with the least noise.
- **b. To confirm:** the 23 voices the training is measured on and never learns from: 10 people held back from VCTK, 13 public voices.

Steps for both (semitones / per cent of the formants): 0/0, +6/+10, -3/-16. Finished sounds, as the app will make them: network under 11 kHz inside the voice, the grain engine elsewhere, the same chance numbers for the breath in every form.

## 2. The forms, the smallest first

| | weights in 8 bits (one factor for every output) | 16-bit floats | MB |
|---|---|---|---|
| A | every matrix | the vectors | 4.5 |
| B | the time part's matrices | the picture part, the vectors | about 4.8 |
| C | the time part's inner matrices | also its first and last layer | about 5.3 |
| D | none | everything | 8.8 |

## 3. Measures and limits

Against the same sound from the 32-bit file, voice by voice; then the mean over the voices, at every step by itself.

| | limit |
|---|---|
| UTMOS (a predictor of what listeners say; only where the voice made lies under 230 Hz), 32 bit less the form | at most .02 lower |
| outline: distance to the ordered one, 100 Hz to 5 kHz, over 50 ms and 200 Hz | at most .1 dB larger |
| harmonics to noise (Praat) | at most .1 dB away, either side |

**Choice, on a:** the smallest form that keeps half of every limit (.01, .05 dB, .05 dB) at every step. **Confirmed, on b,** when the chosen form keeps the whole limits at every step. If it misses: the next finer form is measured on b, and the note says that b then no longer confirms it. Reported without a limit: single voices beyond three times a limit; pitch; how far the two sounds lie apart as waves.

The network used is the last one of the trial before the long run (step 17,402). The confirmation is repeated with the newest network of the long run if one is there by then, and has to be repeated with the one that ships: what 8 bits cost may grow or fall with training.

## 4. Speed

Headless Chrome with a profile of its own, one WebAssembly thread, a new worker for every row, the real network and inputs of a real voice repeated to 469 frames (5 s). Counted: opening the file, the first run, the middle of the later runs, the runtime's memory; whole and in pieces, all forms in turn. The PC trains a network at the same time, so a loop of whole numbers is timed before and after each row; seconds are also given for the speed that loop has when the PC is quietest.

**Limit: 1.25 s for 5 s,** first run in a new worker, because that is what a person waits for (the design allows 2.5 s on a laptop, assumed half as fast as this PC; nobody has measured a laptop). Later runs are reported beside it.

The piece length is chosen by speed on inputs made of chance numbers, before the rows above.

## 5. What this cannot say

Whether anybody hears a difference; how a real laptop or a phone does; anything about Safari or Firefox.

## 6. Added later

- 2026-12-29, 9:15 PM, after the choosing and the first confirming count: the graph now takes recordings of under three frames too. Nothing else in it changed; the second confirming count (the long run's network) is of the changed one.
- 2026-12-29, after the counting: the form that would come after B is the picture part and the time part's first layer in 16 bits (5.1 MB): the time part's last layer adds nothing (result, section 3).
