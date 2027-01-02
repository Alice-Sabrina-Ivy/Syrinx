# The voice maker's file

The voice maker is a small network of the project's own (4.4 M weights) that is to make the voiced stretches of a changed voice in Voice Shaper, at 24 kHz and under 11 kHz. It is trained outside this repo. Here a trained network (`net-*.pt`) becomes the one file that `src/voice-preview/engine/maker-net.js` runs in the browser. The network in the app is "e1" (`src/voice-preview/maker-model.js`).

## A new network, in one command

```sh
python -I scripts/voice-maker/make.py --net=<net-0123456.pt> --code=<the measuring's folder> --write
```

It writes the file, holds it against the trained network in torch and in ONNX Runtime Web, makes sounds the whole way in the app's own modules and holds them against the measuring's code, makes the 23 measuring voices at three steps with it and with a 32-bit file and holds the difference against the limits of [voice-maker-file-plan-2026-12-29.md](../../measurements/voice-maker-file-plan-2026-12-29.md), puts it into `build/models/voice-maker/voice-maker.onnx`, writes its size and sha256 into `src/voice-preview/maker-model.js`, and runs the runner's test. It stops at the first thing that is not right and then leaves the app's file as it was. About four minutes with `--units=2` (two processors). `--quick` ends before any sound is made (one minute): the file then stays in `build/voice-maker/app.onnx`, for trying things out, and `--write` is refused.

- `--code` is the measuring's folder, not the training's ("The corrections at use", below): `net.py`, `inputs.py`, `render.py`, `top.py`, `measure.py` and what they import, and beside it `../measure` with the measuring voices.
- It holds for both kinds of network: one that was never told the step, and one that was. The file says itself which it is.
- Python needs torch, onnx and onnxruntime, and what `measure.py` needs. Node needs nothing beyond `npm ci`.
- **The app's form** is `picture=16,=8` (`FORM` in `export.py`): the picture part in 16-bit floats, the rest in 8 bits, 4.8 MB. All in 8 bits (4.5 MB) kept every limit at step 49,236 of the long run and missed one at step 134,637: the rounding grows with training ([measured](../../measurements/voice-maker-file-2026-12-29.md), section 6).
- **It stops at "finished sound":** this network does not stand its form either. Take the next finer one: `--form="picture=16,time.in=16,=8"` (5.1 MB), then `--form=16` (8.8 MB). If the app takes it from then on, put it into `FORM`.

## The corrections at use

Found by measuring trained networks, not learned by them. The app has all of them, and so does the measuring's folder (`--code`): a copy of the training's code in which `render.py` makes the app's sound, with a switch for each. **Measure with that folder only.** The training's own folders lack some of them; `make.py` refuses those, and `whole.py` holds the two against each other: the pulses and the grain engine's sound have to be the same number for number, the finished sound is at worst -121 dB apart (limit -100).

The folder takes the grain engine from this branch since 2026-12-30, 3:30 AM. Before, it had the one of 2026-12-29, 3:10 PM, which finds other pulses in 12 of the 23 measuring voices. What Python counted until then was made with that older one: the corrections a to c below, the cost of the file, and the first trials with moved voices. Two networks compared with the same engine stay comparable. Between the engines the mean UTMOS of 14 men moves by at most .02 at any of the seven steps (network of step 228,735), a single voice by up to .21. So do not set rows from before beside rows from after.

| | what | where | measured |
|---|---|---|---|
| a | formants down: the outline goes on level over 11.2 kHz instead of falling off a cliff, on which the network whistles | `LEVEL_FROM`, `maker-inputs.js` | [kept its limits](../../measurements/voice-maker-poor-microphones-2026-12-30.md) (3 a) |
| b | a recording whose own top is empty (16 kHz microphone, Bluetooth, codec): for the network alone it is filled, and the crossing lies 300 Hz under its end | `maker-top.js`, `join()` | **missed two of nine limits**, both at +6/+10 ([3 b](../../measurements/voice-maker-poor-microphones-2026-12-30.md)); taken all the same by the project on 2026-12-30, after the numbers were known. Whole recordings are not changed by a bit. One steady tone over the end hides it (same section) |
| c | a voice moved up is ordered 3 dB an octave less breath under 1 kHz | `FALL`, `maker-inputs.js` | [taken by its plan's rules](../../measurements/voice-maker-at-use-2026-12-30.md), on a network that never learned from moved voices |
| d | a network that was taught to be told the step is told it (two of the 100 numbers) | `tell` | only such a network can use it |
| e | the level is counted from 100 Hz on | `above()`, `maker.js` | [kept its limits](../../measurements/voice-maker-low-end-2026-12-30.md) |

**c and d belong to the network, so its file says them** (metadata of the ONNX file; `factsOf()` in `maker-net.js` reads them, `makeVoice()` obeys). Not a list in `maker-model.js`: that one could name another file's. `d` comes from the training by itself (`config.tell`). A file from before 2026-12-30 says neither and is taken as never told, with the app's own `FALL`: all of those are.

**How much less breath (c) has to be decided for every network that has learned from moved voices.** In its training the old numbers were ordered (`FALL_TAUGHT`), and judges who know real people pushed on the result: it may have learned by itself to leave out what `FALL` takes away, and then `FALL` takes it twice. So `make.py --write` refuses such a network until somebody has said it. How:

1. Two copies of the network, one for each order: `python -I stamp.py <net.pt> <a.pt> --fall=new` and `.. <b.pt> --fall=taught` (`stamp.py` lies beside the measuring's folder).
2. Both on the 23 measuring voices: `measure.py` (UTMOS, outline, harmonics to noise) for each, and `belongs.py <a.pt> <b.pt> --steps=4/7,6/10 --by` (how far from real people of that place; both in one table, voice by voice).
3. Take the one that lies nearer to real people, if `belongs.py` says that is more than chance and UTMOS does not lose over .01. Otherwise `new`, as the app has it. This rule was written on 2026-12-30, before any such network was measured.
4. `make.py --net=<the stamped copy>`: what is stamped goes into the file. Or `--fall=new`, `--fall=taught`, `--fall=<8 numbers>`.

## Putting it where the app finds it

The app takes the file from the project's Hugging Face account at a pinned commit, as the other networks. A new network gets a new `name` in `src/voice-preview/maker-model.js`; `make.py --write` puts `bytes` and `sha256` there.

1. Upload the file under that name to `Alice-Sabrina-Ivy/syrinx-voice-maker`, with a README (what it is not for, its faults, the credits of the training data as in THIRD_PARTY_NOTICES.md, "Voice maker") and the licence. Never without the user's yes: what has been published can't be taken back.
2. Does the account hand out what was meant? `node scripts/voice-maker/published.mjs --commit=<the upload's commit, 40 characters> --beside=<the folder that was uploaded>`: size, sha256, whether it is that commit's, whether a page of the app's address may read it, whether the README and the licence are there as they were uploaded, and nothing else. Nothing in the app is changed yet.
3. That commit into `mirrorCommit` in `src/voice-preview/maker-model.js`: the one place. `node tests/voice-preview/maker-net-test.js`, which fails on GitHub while it is null.
4. A build as GitHub makes it, without a network of this computer (`node scripts/voice-preview/local-maker.mjs --none`), and `node scripts/voice-maker/published.mjs --page`: a first visit, a second one, and one where the account cannot be reached. Before an upload the same with `--stand-in=<voice-maker.onnx>`: a server on this computer takes the account's place.

To try a file out without a mirror: `node scripts/voice-preview/local-maker.mjs <voice-maker.onnx>` (gitignored copies; such a build is for this computer only). It goes before the published one.

## Using it, in a worker

```js
const ort = await import("onnxruntime-web/wasm");            // as vp-worker.js does for the noise reduction: the same files, no second copy
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = ortWasmPaths;
const net = await createMakerNet({ bytes: await loadMakerFile(makerModelSource()), ort }); // (the app: vpMaker() in shaper-files.js)
const out = await net.run(cond, maps, F, { wanted, signal, onPiece: (done, all) => { /* progress */ } });
await net.close();
```

**From a recording to the finished sound** it is one call, `makeVoice()` in `src/voice-preview/engine/maker.js`: it finds the pulses, makes the inputs, asks `net.run()` for the frames it needs and joins the answer with the grain engine's sound.

```js
const { pcm } = await makeVoice({ x, rate, track, st, pct, net, onProgress, cancelled }) ?? {}; // throws, in words, when there is no network or it failed: the grain engine's own sound is never the answer
```

- **One order at a time.** Orders that overlap give the right sounds, but each takes as long as all of them together (two: 3.1 to 3.5 s instead of 1.6 to 2.0). So a newer order gives the older one up; that one ends with `null` between two pieces:
  ```js
  let newest = 0;
  async function order(step) { const mine = ++newest; return makeVoice({ ...recording, ...step, net, cancelled: () => mine !== newest }); }
  ```
  The page (`src/voice-preview/session.js`) has one order at a time, too, and gives it up when something else is wanted.
- **`net` may be a promise that is still on its way.** An order waits 20 s for it (`wait`; the page's worker 130 s), then it throws "the network is not here yet". `loadMakerFile()` itself ends after 120 s; the next try needs a new call and a new promise.
- An error in `onProgress` is printed and changes nothing.
- `wanted`: the frames whose sound is used, `[[from, to], ..]`. Only they and the 39 frames to either side are worked out; they come out as in a full run, the rest is zero. A stretch of voice from sample a to sample b (24 kHz) needs the frames `floor(a / 256) - 1` to `ceil(b / 256) + 2`.
- `signal`: an `AbortSignal`. The recording goes through in pieces of half a second; between two pieces the worker reads its messages, so an order that comes in can stop the run (about .12 s on a fast PC). The promise is then rejected with an `AbortError`.
- The session keeps 70 to 80 MB. WebAssembly memory never shrinks: end the worker to give it back.

## The scripts

| | |
|---|---|
| `make.py` | the command above |
| `export.py` | the file: which numbers go in, how the weights are stored, and the graph. Its head says how the pieces work. All forms are worked out in 32-bit floats; 8 or 16 bits are only how the weights are stored |
| `check.py` | the file in ONNX Runtime against the trained network in torch, on the inputs of real voices, whole and in pieces. `--keep` writes those inputs for the next two (made of recordings: never commit them) |
| `check.mjs` | the same through `maker-net.js` and ONNX Runtime Web, in Node |
| `whole.py`, `whole.mjs` | recordings through `makeVoice()` against the same orders through the measuring's `inputs.py`, `net.py` and `render.py`, inside the voice; limit -100 dB. First it asks whether the measuring's folder has this app's grain engine, and stops if not. Two of the voices once more without what lies over 7.4 and 9.5 kHz. `inputs.py` is calculated in 64 bit there: in its own 32 bit a high or a long voice lies only 50 to 55 dB away, and that is Python's rounding, not the app's |
| `cost.py` | what a smaller file costs in finished sound (UTMOS, outline, harmonics to noise) |
| `bench.mjs` | seconds and memory in headless Chrome, one thread |
| `published.mjs` | the published file, as the app's visitors get it: above |
| `make-test-net.py` | the little network of `tests/voice-preview/maker-net-test.js`; only when the file's form changes |

```sh
node scripts/voice-maker/bench.mjs --files=build/voice-maker/app.onnx,build/voice-maker/full.onnx --cases=build/voice-maker/cases --pieces=0,48 --rounds=5
```

**A clipped recording comes out softer.** The network makes round, high peaks again, and no peak may go over .99: a recording driven to 6 times full scale and cut lost 8.9 dB (the grain engine's sound of it 2.4), a clean one that just reaches full scale .5 to 1.9 dB on the middle and 3.1 at worst. Whoever plays the recording and the changed sound one after the other should play both at the level of the softer one.

**Another network form.** More channels need nothing. Other numbers of blocks, bands or frames seen: the constants at the top of `export.py`, `SEE`, `LATE` and `LOOK` in `maker-net.js`, and a new test network. `export.py` refuses a network that does not fit.
