# Voice Shaper: build and parity scripts

Voice Shaper (called "Voice preview", a Resonance lab view, until 2026-10-20; now its own tab;
files and identifiers keep the old name). The app code is in `src/voice-preview/`; the design and acceptance list in
[measurements/voice-preview-phase1-2026-10-19.md](../../measurements/voice-preview-phase1-2026-10-19.md).
The Phase 0 spike (its timing pages, parity runners and listening tools) is on the
`voice-preview-spike` branch.
(Note 2026-10-21: that branch was deleted on 2026-10-21 by the owner's decision; its
scripts and data were not kept, so `make-spike-parity.mjs` can no longer extract the
spike commit. The committed fixture stays.)

| Path | What |
|---|---|
| `build.mjs` | Pinned, reproducible build of WORLD (`8d79b88`) + `wasm/vp_world.cpp` with Emscripten 6.0.10 (SIMD and non-SIMD). `--ship` copies the result into `src/voice-preview/wasm/` and writes `BUILD.json`; `--check-shipped` rebuilds and requires byte-identity with the committed files |
| `wasm/vp_world.cpp` | Syrinx's C API over WORLD (float64, pyworld 0.3.5 defaults) and the formant envelope warp |
| `lib/paths.mjs` | Where the SDK, the WORLD source and the build output live (`VP_CACHE`, default `build/voice-preview`) |
| `noise-margin-eval.mjs` | The background-noise check (`checks.js` `levelMargin`) on public corpora (PTDB-TUG, FDA; gitignored), clean and with synthetic pink noise / fan hum: notice rates for the floor at the 10th and the 5th percentile (the fix step's change) |
| `make-spike-parity.mjs` | Expected renders for `tests/voice-preview/parity-test.js`, computed by the spike's own code (extracted from the spike commit) with the committed `.wasm`; posted tracks from the real pitch chain |
| `bundle-budget.mjs` | The bundle budget (design note §11, "Renamed and moved 2026-10-20"): builds the merge base with `origin/beta` (no Voice Shaper) and this tree with the same Vite settings; what every page load fetches (entry JS + main stylesheet) and the LabView chunk grow ≤ 1 KB gzip, the tab chunk (`VoiceShaperView` with its screens) ≤ 26 KB gzip and the worker chunk ≤ 15, the tab chunk is only a lazy import, no voice-preview strings in the entry or LabView chunks |
| `noise-study/` | Background-noise reduction measured through the real chain (the real pitch worker with FireRedVAD on public speech + real noise, the real engine, PESQ-WB / ESTOI / DNSMOS): `prep.py` → `track.mjs` → `den_ext.py` / `den_dfn3js.mjs` → `render.mjs` → `score.py` → `analyze.py`; `dfbench/` times DeepFilterNet 3 in a browser; data under the gitignored `build/vsn/` ([voice-shaper-noise-2026-10-25.md](../../measurements/voice-shaper-noise-2026-10-25.md)) |
| `../fetch-dfn3-model.mjs` | DeepFilterNet 3's three ONNX graphs (and `config.ini`), extracted from the pinned upstream archive and hash-checked, into `build/models/dfn3/` for the tests, or `--out=public/models/dfn3` for offline development while `DFN3_MODEL.mirrorCommit` is null |
| `wait.mjs` | how long it is silent after a press on a button of a slider, in the built app with the voice maker's network: press by press, four in a row, at once, and after listening to the end; the big slider and the small ones, both sides ([result](../../measurements/voice-shaper-small-presses-2026-12-30.md)). It also counts a build from before 2026-12-30, which had two sounds for a setting. `--slow=3`: on a page that is really slowed, about five times (Windows); two builds side by side need `--cpu=` each, and nothing else at normal priority beside them. Since 2026-12-31 it also says how long after a sound had begun all of it was there, and how often one ran dry ([result](../../measurements/voice-shaper-sooner-2026-12-31.md)). Since 2027-01-01 `voices`: when the first voice of every press came, not only its silence, and `--ways=quick`: six presses .7 s apart |
| `lead/` | a rule that leaves out the silence before a sentence, **counted and not taken** ([result](../../measurements/voice-shaper-lead-2027-01-01.md)): `lead.js` the rule, `rule-check.mjs` made-up sentences, `sets.py` who was used, `takes.mjs` says sentences into the real pitch worker, hook and `listen.js`, `count.mjs` counts. Its mark for where a sentence begins does not work on VCTK and EARS: don't count with it again |
| `low-swings/` | the slow swings that the network adds under a voice, and a cut that takes most of them away: **counted, UTMOS missed for noisy low voices, not taken** ([result](../../measurements/voice-shaper-low-swings-2027-01-01.md)): `sets.py` draws the people, `count.mjs takes` cuts their recordings as the page would, `count.mjs made` gives every order to two engines, `measure.py` measures the pairs and prints the limits, `count.mjs page` asks a built page for the same sounds. `cut.patch` is the cut with its tests (`git apply`; tried on 2027-01-01) |
| `seams.mjs` | a sound that is played part by part while it is made: what comes out of the app's own player where the parts meet, against the same sound in one go, and how it ends when the next part does not come. The real `playback.js` in headless Chrome, 36 sounds at three rates, each pressed at ten moments by chance (`--moments`); `--live`: on a running sound card, the next part handed over in the last moment; `--player=<file>`: another player, to compare; nothing is heard |
| `both-targets.mjs` | do the two big buttons bring pitch and resonance into that side's range together, and keep them in it: a rule file (`master.js`, or one that could take its place) against the limits of the [plan](../../measurements/voice-shaper-both-targets-plan-2026-12-31.md) ([result](../../measurements/voice-shaper-both-targets-2026-12-31.md): the app's rule misses three, rows 13, 15 and 16), with made-up hands on a grid of voices, in Node, some 15 s a rule. `--show="118/-0.05 k+3 m+7"`: one voice press by press; `--break=all`: are faults noticed? Its head says what a rule file has to export. `both-targets/before.mjs`: the rule of 2026-12-30, for comparison |
| `lib/model-host.mjs` | a server on this computer that stands in for the model host, for both browser scripts |
| `lib/person.mjs` | somebody at a microphone, for both browser scripts: speaks the committed public voices when told to, notes what the page plays, asks of its worker and reads out |
| `../voice-preview-smoke.mjs` | the tab in the built app, headless and muted, used as a person would use it with public voices: per view everything from a microphone that is off to deleting the sentence (nothing too small, cut off, scrolled or pale, nothing moves between two states); low laptop windows and letters at 150 and 200 %; by keyboard alone; "New sentence", which listens at once, from a microphone that hears the page's own sound, one that is off, and with nobody there; what goes wrong; the voice maker's network not found, damaged, or without an answer. With `--shots` a picture of every state. All but `--parts=open,lost` need a build with that network (`local-maker.mjs`) |
| `local-maker.mjs` | puts a voice maker network into this computer's build (gitignored files; nothing is published). Without one the tab has no changed sound |
| `word-ends/` | what stands behind the words of a changed voice in a room, counted against a known truth; the repair it was made for is not in the app ([result](../../measurements/voice-shaper-word-ends-2026-12-30.md), with the order of the scripts) |

```sh
export VP_CACHE=<folder with emsdk/ and world-src/>   # build.mjs --install fetches both
node scripts/voice-preview/build.mjs --check-shipped    # rebuild, compare with src/voice-preview/wasm/
node scripts/voice-preview/build.mjs --ship             # only when the C API or a pin changes
node --import ./scripts/session-oracle/lib/register.mjs scripts/voice-preview/make-spike-parity.mjs
```

```sh
node scripts/voice-preview/bundle-budget.mjs
npm run build && node scripts/voice-preview-smoke.mjs [--parts=walk,lost,..] [--shots=<dir>] [--models=build/models]
```

CI does not build WebAssembly: `tests/voice-preview/wasm-files-test.js` checks the committed
files against `BUILD.json` and the hashes recorded in the design note.

Reproducibility has been shown on **Windows x64** only (`--check-shipped` byte-identical there):
`build.mjs` pins the Windows emsdk archives (`PINS.emsdk.winArchives`); on Linux or macOS
`--install` fetches that platform's archives, whose hashes are recorded but not checked. The
commands above are written for a POSIX shell (Git Bash on Windows).
