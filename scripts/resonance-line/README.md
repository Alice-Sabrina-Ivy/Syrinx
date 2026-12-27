# The page's resonance line, measured outside the page

What the page draws with a set of weights (`src/resonance-net/`), replayed on recordings with the page's own modules, and the scorers for the rules around it. Plans with the rules of choice: [the line](../../measurements/resonance-line-prereg-2026-12-22.md), [the marker and the words beside it](../../measurements/resonance-row-prereg-2026-12-22.md); [no value from one vowel, words that let go](../../measurements/resonance-p1-prereg-2026-12-22.md), [only what is true of the sound now](../../measurements/resonance-now-prereg-2026-12-23.md); results with the stand-in N3: [line](../../measurements/resonance-line-2026-12-22.md), [row](../../measurements/resonance-row-2026-12-22.md); with P1, which the page has now: [P1](../../measurements/resonance-p1-2026-12-22.md), [now](../../measurements/resonance-now-2026-12-23.md). Women and men are always counted apart.

## New weights of the same shape

1. **The file.** `node scripts/net-kernel/resonance-header.mjs --in=<export.py's .bin> --readout=<that study's net-bench/readout.py> --out=public/resonance-net/<new name>.bin`. It copies the rule of the reading into the header beside the fitted constants and fails when the page could not run the file. Always a new name: caches on the way may keep an old file under the old one.
2. **The entry.** Put the printed `name`, `bytes`, `sha256` into `src/resonance-net/model.js` (`mirrorCommit` once the file is on the project's mirror, then `node scripts/net-weights-smoke.mjs`; null = the page serves its own copy). No constant of the weights stands anywhere else: scale, bands, number of readers, calibration, limits of the input and the rule of the reading come from the header.
3. **Is it the network that was judged?** All four must pass (`--net=<weights.bin>` asks it of weights that are not in the page yet):

```
node scripts/resonance-line/parity.mjs --ref=<export.py's .ref>
python -I scripts/resonance-line/readout_ref.py --bench=<net-bench folder> --set=<bench>/live --raw=<raw dir>/<net> --gate=app --rows=0,40,80 --out=<f>
node scripts/resonance-line/parity.mjs --readout=<f>
node --import ./scripts/session-oracle/lib/register.mjs scripts/resonance-line/parity.mjs --bench=<bench> --raw=<raw dir>/<net>-int8 --set=live
node scripts/resonance-line/parity.mjs --out=<streams> --raws=<raws> --sets=teacher,quiet --n=6
```

4. **The rules, again.** One command: the new weights' answers to every stream, then every candidate of every rule against its limits.

```
NOW=<now> bash scripts/resonance-line/all.sh <weights.bin> <streams> <row> <bench> <answers> [<older answers>]
```

Every choice ends with "chosen: ..., as in the page" or "NOT in the page". In the second case put it into the file of the table and run that rule and the ones after it again (each of them is one line at the end of `all.sh`; `row.mjs --rule=words --one` scores the page's words alone). `<streams>`: `scripts/voice-rules/sets.py` (its README) with the posts of `voice-rules/posts.mjs`.
`<row>`: `readers.py --sets=fresh,video` (LibriSpeech dev-other and test-other) and `--sets=turns` (from the bench). `<bench>`: the study's net-bench folder with `steady`. `<answers>`: a new folder for each set of weights. What does not depend on the weights (pitch, voice detector, the shipped reading) is taken from `<older answers>`. `<now>`: `now_sets.py homes --name=choice` (Coswara), then `voice-rules/posts.mjs --sets=choice-vowels` for the present detector.

| rule | constant in the page | chosen by |
|---|---|---|
| whose voice it is | none of its own since 2026-12-23: the pitch line's word (`src/audio/ownVoice.js`), which comes with its messages; `hintsOf` in `lib.mjs` makes it from the posts' `level` | rules, A (`deciding.mjs`, commit c39d2d0) |
| when a value is old | `AS_OF_NOW` (`src/resonance-net/asOfNow.js`) | line, A |
| broken samples | `createFeatures` (`src/resonance-net/features.js`) | line, B; does not depend on the weights, only checked |
| whisper | none: no rule kept its limits | line, C |
| held notes | the earlier reader's verdict dims the line | line, D |
| "catching up" | none for this line; look at `halfway in "same"` (P1: just over the plan's limit) | line, F |
| after a pause | `RETURN` (`src/resonance-net/standing.js`); N3 started afresh, P1 keeps what it heard | row, 3 (`return`) |
| no value from one vowel alone | none: the rule missed its last look | P1, A |
| is there anything of the sound now in the value? | `RETURN.says` | now, B (`now.mjs --rule=says`) |
| a rough value where full strength has none | `RETURN.rough`, second plan [rough 2](../../measurements/resonance-rough-2-prereg-2026-12-26.md), [held](../../measurements/resonance-rough-2-2026-12-26.md); the [first](../../measurements/resonance-rough-2026-12-26.md) was missed | rough (`rough_sets.py`, `rough.mjs`: below) |
| single words with pauses between them | none: every rule that showed a value earlier showed the voice before the pause | now, C and C2 (commit 57afe25) |
| "needs running speech" comes and goes | `NET_HELD` (`src/resonance-net/rowState.js`) | now, D (`now.mjs --rule=held`) |
| when the marker turns dim | `NET_ROW.dimS` (`src/resonance-net/rowState.js`) | row, 1 (`dim`) |
| "too quiet to read", "can't be read right now" | `NET_ROW.unreadS` | row, 2 (`unread`) |
| "keep talking…" before a first value | `NET_ROW.talkS` | row, 8 (`talk`) |
| a step in the line | `APART.steps` (`src/components/resonanceTraceModel.js`) | row, 4 (`step`) |
| the start | `NET_START` (`src/components/startMark.js`) | row, 5 (`start`); a start that listens for longer missed one limit: rules, B (`deciding.mjs`, commit 672615d) |
| "brighter / darker than your start" | `NET_WORDS` (`src/components/startMark.js`) | row, 6 (`words`); how long the old word stands: `letgo.mjs`; longer waits and the stated error lost: rules, C (`deciding.mjs`) |

The order matters: a changed `RETURN` or `NET_ROW.unreadS` moves what the rules after it choose, so run them all once more at the end (P1: "keep talking…" only then became 0.75 s).

`deciding.mjs` ([plan](../../measurements/resonance-rules-prereg-2026-12-23.md), [result](../../measurements/resonance-rules-2026-12-23.md)) reads `rules_sets.py`'s, heard by `steady.mjs --level`; its women (Common Voice, Samromur) are nearly all used up. `letgo.mjs` reads its own streams, made by `p1_sets.py` from people nobody had used and heard by `steady.mjs` (`--set=<name>-readers|<name>-homes`); the voices named `last` there, those of `now_sets.py --name=last` and the readers named `now` are used up. `graph.mjs` runs the page's own hooks and says when the graph draws while the row shows nothing (`ROW_WAIT_MS`, `src/components/resonanceTraceModel.js`). `why.mjs` tells why a light voice has no value and whether the withheld one would have been right; it chooses nothing.

**Rough values** (in the page by the [second plan](../../measurements/resonance-rough-2-prereg-2026-12-26.md), [result](../../measurements/resonance-rough-2-2026-12-26.md); the [first](../../measurements/resonance-rough-prereg-2026-12-26.md) was [missed](../../measurements/resonance-rough-2026-12-26.md)): how far off are the values that only the looser limits show, and what do they cost? `rough_sets.py --part=choice|scoring` and `rough_more.py` make the streams (light, thin, soft, high, creaky voices, one word said again and again, held vowels, noises, other people), `steady.mjs --level` hears them (`--set=voices.0` and so on), `scripts/closed-check/replay.mjs --list=` gives the whole page's verdict "needs running speech" where it matters, `rough.mjs --plan=2 --raws= --sets= --pages=` scores a limit against the second plan's conditions (without `--plan`: the first's seven), `--marker=` puts the live version's marker beside it and `--proof` shows that full strength is untouched. The 40 readers of the choice and the 48 of the scoring are used; 40 others of that archive are not.

A new choice by the plan's own rule needs no new plan; another candidate or limit does. The confirmation (`row.mjs --rule=confirm`) used up LibriSpeech test-clean; other weights need readers nobody has used, once, after everything is fixed.

5. **In the page.** Build, `scripts/live-check` with `--step=<percent per step of the scale>` (printed first by every script here), CPU by thread (`scripts/main-thread/mt-cpu.mjs`), `cue-strip-smoke.mjs`, `voice-gate-smoke.mjs`, and every way back to the earlier reading in Chrome and Firefox: `node scripts/resonance-line/page-check.mjs --wav=<48 kHz speech> --dist=<build> [--firefox=<exe>]`. The two sentences of known faults in `src/utils/buildInfo.js` and the "i" text in `src/components/useCueRows.js` are written for P1: read them again.

`readout_fixture.py` and `features_fixture.py` write the fixtures of `tests/resonance-net/` from the study's Python; they do not depend on the weights. The unit tests use a small made-up network, so they stay as they are.
