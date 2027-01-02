# Third-party notices

Syrinx's own code and documentation are released under the MIT License (see
[LICENSE](LICENSE)). The third-party libraries, models and data below keep
their own licences; the MIT License does not apply to them.

## Libraries shipped in the app

| Component | Licence | Source |
|---|---|---|
| React, React DOM | MIT | https://github.com/facebook/react |
| Dexie.js | Apache-2.0 | https://github.com/dexie/Dexie.js |
| Transformers.js (`@huggingface/transformers`) | Apache-2.0 | https://github.com/huggingface/transformers.js |
| ONNX Runtime Web 1.26.0-dev.20260416-b7804b056c (`onnxruntime-web`): the JavaScript bundled with Transformers.js, plus its WebAssembly runtime files shipped with the app since 2026-10-07 (`ort-wasm-simd-threaded.asyncify.{mjs,wasm}`, and `ort-wasm-simd-threaded.{mjs,wasm}` for Safari, copied unmodified from the npm package into the build's `assets/`) | MIT — Copyright (c) Microsoft Corporation. The WebAssembly binaries also contain third-party components that ONNX Runtime lists in its [ThirdPartyNotices.txt](https://github.com/microsoft/onnxruntime/blob/main/ThirdPartyNotices.txt) | https://github.com/microsoft/onnxruntime |
| WORLD (M. Morise), commit `8d79b88b7dd92e8a132996cf74080b2d6f881b98`, compiled to WebAssembly (`src/voice-preview/wasm/{simd,nosimd}/vp_world.wasm`, built by `scripts/voice-preview/build.mjs`). In this repository only: until January 2027 it was the engine of the experimental Voice Shaper; the app as it is built now does not contain it. WORLD's `fft.cpp` includes T. Ooura's FFT routines (http://www.kurims.kyoto-u.ac.jp/~ooura/), as credited in that file | Modified BSD — Copyright (c) 2010 M. Morise; full text in [licenses/world/LICENSE.txt](licenses/world/LICENSE.txt) | https://github.com/mmorise/World |
| Emscripten 6.0.10 runtime and system libraries inside `vp_world.{mjs,wasm}` (like WORLD, in this repository and not in the app as it is built now): the JavaScript glue, musl libc, dlmalloc, LLVM compiler-rt, libc++ and libc++abi | Emscripten: MIT / University of Illinois NCSA; musl: MIT; dlmalloc: public domain (CC0); LLVM: Apache-2.0 WITH LLVM-exception — texts in [licenses/emscripten/](licenses/emscripten/) | https://github.com/emscripten-core/emscripten |
| DeepFilterNet 3 (H. Schröter et al.), commit `d375b2d8309e0935d165700c91da9de862a99c31`: libDF's signal processing (STFT, ERB / complex features, deep filtering) ported to JavaScript for Voice Shaper's background-noise reduction (`src/voice-preview/dfn3.js`); its official ONNX graphs (`models/DeepFilterNet3_onnx.tar.gz`: `enc.onnx`, `erb_dec.onnx`, `df_dec.onnx`, 8.6 MB) are fetched at run time, see Models | MIT OR Apache-2.0 — both texts in [licenses/deepfilternet/](licenses/deepfilternet/) | https://github.com/Rikorose/DeepFilterNet |

Build-time tools (Vite, Tailwind CSS, ESLint and plugins) are MIT-licensed and
are not shipped in the built app.

The built site carries these notices with the code it ships (since
2026-10-07, linked from Settings): `THIRD_PARTY_NOTICES.txt` (this file,
Syrinx's LICENSE and the full licence text of every npm package bundled into
the app or a worker, read from the build's module graph) and
`licenses/onnxruntime-ThirdPartyNotices.txt` (ONNX Runtime's notices for the
components inside its WebAssembly binaries). The `onnxruntime-web` npm package
ships no licence file, so `licenses/onnxruntime-web/` holds the `LICENSE` and
`ThirdPartyNotices.txt` of microsoft/onnxruntime at commit
`b7804b056c30aa35c1748f8e4e239d0e2ff25d6d`, the one the shipped runtime was
built from (`scripts/third-party-notices.mjs`).
WORLD, DeepFilterNet and the Emscripten runtime are not npm packages: when the build contains
Voice Shaper's WebAssembly module or its noise reduction, `THIRD_PARTY_NOTICES.txt` also carries
the texts in `licenses/world/`, `licenses/deepfilternet/` and `licenses/emscripten/`. (Since January
2027 it contains the noise reduction only.)

## Models

- **Voice classifier** (used by the "Likely heard as" panel, on by default, and the resonance lab). A re-quantised ONNX export of
  [JaesungHuh/voice-gender-classifier](https://github.com/JaesungHuh/voice-gender-classifier)
  (MIT), fetched at runtime from Hugging Face
  (`Alice-Sabrina-Ivy/voice-gender-classifier-onnx-q8-v2`).
- **Speech detector for the Perceived Voice meter.**
  [Silero VAD](https://github.com/snakers4/silero-vad) v6.2.3
  (`src/silero_vad/data/silero_vad.onnx` at tag v6.2.3, commit 5cd7945,
  2,327,524 bytes, sha256
  `1a153a22f4509e292a94e67d6f9b85e8deb25b4988682b7e174c65279d8788e3`) — MIT,
  Copyright (c) 2020-present Silero Team. The unmodified file is fetched at
  runtime from a byte-identical mirror on the project's Hugging Face
  account (`Alice-Sabrina-Ivy/silero-vad-v6.2.3-onnx`, commit
  `6c8942f41b1e6a85ef5b092537f0db565f099c49`, with Silero's LICENSE and a
  model card that credits the upstream project), checked against that
  sha256 before use, and kept in the browser's Cache Storage
  (`src/ml/speech-detector.js`).
- **Voice detector for the "Hide pitch when no voice is heard" setting**
  (the voice gate; `src/dsp/firered-vad.js`).
  [FireRedVAD](https://github.com/FireRedTeam/FireRedVAD) by FireRedTeam,
  Stream-VAD streaming model: `fireredvad_stream_vad_with_cache.onnx`
  (2,306,042 bytes, sha256
  `b3c97836130dc34fc32d56fab551e88cf9454511de2b3c250a5e6578dee74b93`) and
  `cmvn.ark` (sha256
  `c87f6f13edf0f0ec7535ddfc9cc3387d9268cb234b70182d566c5e2edf3ca473`) from
  `pretrained_models/onnx_models/` at commit
  `c30ec49e8cc69642b0ee65362eba11b9d11c6e54` — Apache License 2.0 (the stock
  text, no NOTICE file; full text in `licenses/fireredvad/LICENSE` and in the
  shipped `THIRD_PARTY_NOTICES.txt`). The unmodified files are not in this
  repository or in the build. The app loads them at runtime from a
  byte-identical mirror on the project's Hugging Face account
  (`Alice-Sabrina-Ivy/fireredvad-stream-vad-onnx`, with the LICENSE and a
  README that credits FireRedTeam), pinned to the mirror's commit
  `7128fcfded226bac7b4852014c1c3caa88c80f07` (`FIRERED_MODEL.mirrorCommit`),
  checks size and sha256 before use, and keeps them in the browser's Cache
  Storage. `scripts/fetch-firered-model.mjs` downloads the same files from the
  upstream commit for the Node tests and harnesses. The Kaldi-style filterbank front end in `firered-vad.js` is
  this project's own JavaScript, written to match the official Python front
  end's settings.
- **Background-noise reduction in Voice Shaper** (`src/voice-preview/dfn3.js`).
  [DeepFilterNet 3](https://github.com/Rikorose/DeepFilterNet) by H. Schröter et
  al.: the official ONNX export `models/DeepFilterNet3_onnx.tar.gz` at commit
  `d375b2d8309e0935d165700c91da9de862a99c31` (7,983,136 bytes, sha256
  `c94d91f70911001c946e0fabb4aa9adc37045f45a03b56008cb0c8244cb63616`), whose
  members `enc.onnx`, `erb_dec.onnx` and `df_dec.onnx` (sizes and sha256 in
  `DFN3_MODEL`, `src/voice-preview/dfn3-model.js`) the app runs with
  onnxruntime-web — MIT OR Apache-2.0 (both texts in `licenses/deepfilternet/`
  and in the shipped `THIRD_PARTY_NOTICES.txt`). The files are not in this
  repository or in the build. The app loads them at runtime from a
  byte-identical mirror on the project's Hugging Face account
  (`Alice-Sabrina-Ivy/deepfilternet3-onnx`, with both licence files and a
  README that credits the authors), pinned to the mirror's commit
  `a3c9b36fade2bf23123e7a2671c2f00b83b69229` (`DFN3_MODEL.mirrorCommit`),
  checks size and sha256 before use, and keeps them in the browser's Cache
  Storage. `scripts/fetch-dfn3-model.mjs` extracts the same files from the
  upstream archive for the Node tests and development. The STFT,
  feature and deep-filtering code in `dfn3.js` is a JavaScript port of the
  project's `libDF` (same licence).
- **Resonance lab models** (`public/resonance-lab/`: `vtln_warp.json`,
  `le_ens_h64.json`, `pnml_head.json`, `fv_model.json`) were trained or fitted
  on LibriSpeech dev-clean, and the reference bands in `reference.json` come
  from LibriSpeech test-clean. LibriSpeech: V. Panayotov, G. Chen, D. Povey,
  S. Khudanpur, "LibriSpeech: an ASR corpus based on public domain audio
  books", ICASSP 2015 — CC BY 4.0, https://www.openslr.org/12.
- **Pitch network** (draws the pitch line; `src/pitch-net/model.js` names the
  file, its size and sha256, and where it is loaded from). This project's own
  network. Trained on:
  - LibriSpeech (as above, CC BY 4.0), 1,125 readers;
  - Mozilla Common Voice 22, English (CC0), 2,702 readers;
  - Samrómur Milljón, 933 readers — C. D. Hernández Mena, Þ. D. Gunnarsson,
    J. Guðnason, "Samrómur Milljón: An ASR Corpus of One Million Verified Read
    Prompts in Icelandic", LREC-COLING 2024, pp. 14305–14312,
    https://huggingface.co/datasets/language-and-voice-lab/samromur_milljon —
    CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/);
  - CMU ARCTIC, speakers `bdl` and `jmk`, speech + EGG
    (http://festvox.org/cmu_arctic/); its notice stands under "Weight ×
    clarity" below and is the same for both;
  - OpenNeuro ds005403 v1.0.1, "Delayed Auditory Feedback EEG/EGG", 8 women and
    8 men, speech + EGG — J. Veillette, J. Rosen, D. Margoliash, H. Nusbaum,
    doi:10.18112/openneuro.ds005403.v1.0.1 (CC0);
  - MUSAN (noise and music mixed under the speech), 1,088 recordings —
    D. Snyder, G. Chen, D. Povey, "MUSAN: A Music, Speech, and Noise Corpus",
    arXiv:1510.08484, https://www.openslr.org/17/ — CC BY 4.0. 861 of them are
    in the public domain, 227 under CC BY: `licenses/syrinx-pitch-net/CREDITS.txt`
    names each of those with its author, and the built site carries that list at
    the end of this file.

  Modified: the recordings were cut, mixed, filtered and partly re-voiced for
  the training. Only fitted numbers ship, no recording. The pitch the network
  learned was measured with Praat (P. Boersma & D. Weenink, used through
  Parselmouth) or from the EGG; neither program is part of the app.
- **Resonance network** (draws the resonance line; `src/resonance-net/model.js`
  names the file, its size and sha256, and where it is loaded from). This
  project's own network, trained on LibriSpeech (1,140 readers), Mozilla Common
  Voice 22, English (2,685) and Samrómur Milljón (974), all as above. Its scale
  and the bands on the page are measured on 120 women and 120 men of the first
  two whom it was not trained on. Modified: only fitted numbers ship, no
  recording.
- **Voice maker** (makes the voiced parts of a changed sentence in the
  experimental Voice Shaper; `src/voice-preview/maker-model.js` names the file,
  its size and sha256, and where it is loaded from). This project's own network.
  Trained on:
  - CSTR VCTK Corpus 0.92, 100 readers — J. Yamagishi, C. Veaux, K. MacDonald,
    "CSTR VCTK Corpus: English Multi-speaker Corpus for CSTR Voice Cloning
    Toolkit (version 0.92)", University of Edinburgh, The Centre for Speech
    Technology Research, 2019, doi:10.7488/ds/2645 — CC BY 4.0;
  - LibriTTS-R, train-clean-100, 245 readers — Y. Koizumi, H. Zen, S. Karita,
    Y. Ding, K. Yatabe, N. Morioka, M. Bacchiani, Y. Zhang, W. Han, A. Bapna,
    "LibriTTS-R: A Restored Multi-Speaker Text-to-Speech Corpus", Interspeech
    2023, made available by Google LLC, https://www.openslr.org/141/ —
    CC BY 4.0;
  - LibriTTS, train-clean-100, the same 245 readers as they were recorded —
    H. Zen, V. Dang, R. Clark, Y. Zhang, R. J. Weiss, Y. Jia, Z. Chen, Y. Wu,
    "LibriTTS: A Corpus Derived from LibriSpeech for Text-to-Speech",
    Interspeech 2019, https://www.openslr.org/60/ — CC BY 4.0;
  - Samrómur Milljón, 388 readers, as above — CC BY 4.0;
  - Mozilla Common Voice 22, English (CC0), 956 readers.

  CC BY 4.0: https://creativecommons.org/licenses/by/4.0/. Modified: the
  recordings were cut, filtered, brought to one level, partly played faster or
  slower, and for a part of the training spoiled by calculated rooms, noises
  and microphones. Only fitted numbers ship, no recording. In the training only,
  and not in the file: HuBERT base by W.-N. Hsu et al.
  (https://huggingface.co/facebook/hubert-base-ls960, Apache-2.0), through
  which one of the training's judges listened, and the pitch network above,
  which helped to find the pulses of the voices.
- **What runs the pitch and the resonance network** (`src/net-kernel/net.wasm` and `pitch.wasm`): this
  project's own C code (`scripts/net-kernel/`), compiled with zig 0.17.1 and
  linked without any library, so there is no notice of others to pass on.
- **Resonance lab, experimental "Weight × clarity" view**
  (`public/resonance-lab/weight_v5.json`, fetched only when that view is
  opened; `measurements/weight-lab-prototype-2026-10-08.md`). A small learned
  model; only fitted numbers ship (no audio). It was trained on:
  - synthetic voices generated for the research (no third-party data);
  - CMU ARCTIC `bdl` and `slt` speech + EGG (http://festvox.org/cmu_arctic/).
    Modified: the model's weights were fitted on features of these
    recordings; no recording is redistributed. Notice, as the licence requires:

    ```
    Carnegie Mellon University
    Copyright (c) 2003
    All Rights Reserved.

    Permission to use, copy, modify,  and licence this software and its
    documentation for any purpose, is hereby granted without fee,
    subject to the following conditions:
     1. The code must retain the above copyright notice, this list of
        conditions and the following disclaimer.
     2. Any modifications must be clearly marked as such.
     3. Original authors' names are not deleted.

    THE AUTHORS OF THIS WORK DISCLAIM ALL WARRANTIES WITH REGARD TO
    THIS SOFTWARE, INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
    AND FITNESS, IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY
    SPECIAL, INDIRECT OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
    WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN
    AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION,
    ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
    THIS SOFTWARE.
    ```
  - VocalSet — J. Wilkins, P. Seetharaman, A. Wahl, B. Pardo, "VocalSet: A
    Singing Voice Dataset", ISMIR 2018, https://zenodo.org/records/1442513 —
    CC BY 4.0; numbers derived from it (modified).
  - Perceptual Voice Qualities Database — P. R. Walden, PVQD, Mendeley Data v4,
    doi:10.17632/9dz247gnyb.4 — CC BY 4.0; numbers derived from it (modified).

  The view's sceptic checks used AVID (M. Kodali, P. Alku, S. R. Kadiri,
  *AVID: Aalto Vocal Intensity Database*, Zenodo, doi:10.5281/zenodo.10524873,
  CC BY 4.0) for evaluation only; no shipped constant depends on it.
- **Resonance cue** (Dashboard): the same `vtln_warp.json` and
  `reference.json` as the resonance lab, plus `cue-bands.json` (bands of
  single 5 s readings of the same LibriSpeech test-clean readers) —
  LibriSpeech, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/);
  numbers derived from it (modified).
- **"Likely heard as" estimate** (experimental, on by default;
  `src/ml/heardAsCalibration.js`). Only fitted numbers ship — no audio and no
  per-stimulus tables: the shipped constants are derived from (modified
  from) the data below. Licence texts: CC BY 4.0
  https://creativecommons.org/licenses/by/4.0/, CC0 1.0
  https://creativecommons.org/publicdomain/zero/1.0/. The constants were
  fitted on:
  - Palette of Voices — B. Munson & D. Dolquist (2025), "The Perception of
    (Trans)masculinity in Speech: Effects of Acoustic Characteristics and
    Rater Identity", *JSLHR*, doi:10.1044/2025_JSLHR-24-00756; OSF n3twm —
    CC BY 4.0.
  - L. Meyer, L. Rachman, G. Araiza-Illan, E. Gaudrain & D. Başkent (2023),
    *PLOS ONE* 18:e0294328, doi:10.1371/journal.pone.0294328 — per-cell values
    digitised from Fig. 6B (CC BY 4.0); data doi:10.34894/IAGXVF (CC0 1.0).
  - V. G. Skuk, L. Kirchen, T. Oberhoffner, O. Guntinas-Lichius, C. Dobel &
    S. R. Schweinberger (2020), *JSLHR* 63(9):3155–3175,
    doi:10.1044/2020_JSLHR-20-00026; OSF f85tj — CC BY 4.0.
  - J. M. Hillenbrand & M. J. Clark (2009), "The role of f0 and formant
    frequencies in distinguishing the voices of men and women", *Attention,
    Perception, & Psychophysics* 71(5):1150–1166, doi:10.3758/APP.71.5.1150 —
    published condition rates, used as facts (stimuli rebuilt locally from the
    Hillenbrand et al. 1995 recordings and LibriSpeech; not redistributed).
  - S. Mohsenin & K. P. Munz (2024), "Gender-Ambiguous Voices and Social
    Disfluency", *Psychological Science*, doi:10.1177/09567976241238222;
    ResearchBox 695 / Zenodo doi:10.5281/zenodo.15038471 — listener data
    CC BY 4.0. The stimuli are vendor text-to-speech audio, which that
    licence does not cover: they were measured locally only, never
    redistributed, and only numbers derived from them ship (dropping this
    source moves the estimate by at most 0.12 logit).
  - LibriSpeech (above), CC BY 4.0, as the base audio of rebuilt stimuli.

  Sources used for validation only (no constant depends on them) are cited in
  `measurements/heard-as-calibration-2026-10-07.md`.
- **SwiftF0** (`tests/dsp/data/swift-f0/model.onnx`, used only by legacy test
  harnesses) — MIT, https://github.com/lars76/swift-f0.

## Data in this repository (tests only, not shipped)

| Data | Licence | Notes |
|---|---|---|
| Hillenbrand et al. (1995) vowels (`tests/dsp/data/men`, `women`, `vowdata.dat`) | Public domain | J. Hillenbrand, L. Getty, M. Clark, K. Wheeler, "Acoustic characteristics of American English vowels", JASA 97(5), 1995 |
| vocadito (`tests/dsp/data/vocadito`) | CC BY 4.0 | R. Bittner et al., vocadito — a dataset of solo vocals with f0, note and lyric annotations |
| LibriSpeech excerpts (`tests/resonance-lab/fixtures`) | CC BY 4.0 | See the fixtures README for item IDs and manipulations |
| "Likely heard as" golden file and test vectors (`tests/ml/fixtures/heard-as-*.json`) | CC BY 4.0 (derived from the LibriSpeech fixtures above) | Classifier logits and posted pitch of the three fixtures; calibration test vectors (numbers only) |
| Real-noise and long-tone clips (`tests/dsp/data/notch-real`) | CC0 (MS-SNSD) / CC BY 4.0 (VocalSet, PVQD) | Sources and attributions in `tests/dsp/data/notch-real/README.md` |

PTDB-TUG (ODbL / DbCL) and the CSTR FDA corpus are fetched on demand for local
testing and are not committed; see `tests/dsp/data/README.md`.
