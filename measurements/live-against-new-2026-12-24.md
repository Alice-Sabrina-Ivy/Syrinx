# The live version against the new page (2026-12-24)

Live: `main` at cfbce00e. New: the page with the two networks as it was at 49f8b1f, built with its weights; the later changes (room tone, pitch over 400 Hz, the graph in a whisper, late goal question, the code taken out before the pull request) are **not** in the measured page. Both pages got the same public recordings, one at a time or as pairs, in headless Chrome on a desktop PC that other work kept 30 to 87 % busy. What is scored is what the pages draw (`scripts/live-check`). "a → b" always means live → new.

**In short:** the new page's pitch is nearer to the voice in every kind of voice tested up to 400 Hz, for women and men, and its resonance stands more of the time and follows sooner. The live page is calmer for women, still shows a resonance for very thin soft voices, and is lighter. Saved sessions survive in both directions.

## Where the live version is better

- **A calmer line for women.** False jumps a minute 14 → 25, sudden false drops 1.5 → 5.6 (6.5 min of voice, about 90 → 159 and 10 → 36). Men the same: 10 → 10 and 1.0 → 1.1 (6.2 min). Of the 36 drops 23 (middle length .1 s) lie where the reference itself is silent or undecided, 10 are plain mistakes (.25 s), 3 lie in marked creak. Most of the extra jumps come from one woman whose voice often doubles (15 → 37; there the new line often lies an octave high), from talking over a video (5 → 16) and from creak. Where the new line lies an octave high in that woman's voice (318 moments of 10 ms), the live page draws nothing in 196, is right in 75 and errs in the rest.
- **Very thin, soft light voices** (made from clean speech; 2 women, 2 men): resonance stands 60 / 74 % of the time → 0; the new page says "can't be read right now". Pitch is better there. Women's light voices: 80 → 73 %, from one of the two women; two of the four very high women's voices: 40 and 21 points less, though the four together gain.
- **Whisper:** the row showed a resonance for 0 → 88 % of 12 s. Known ([next-page-2026-12-24.md](next-page-2026-12-24.md)) and still so: the later change only keeps the graph from showing more than the row.
- **Somebody else's voice from a video, alone:** line 34 → 40 s a minute, number 85 → 95 %, resonance 54 → 64 % of the time. After a woman has spoken, 10 and 14 dB softer than her (4 s each): line 91 / 79 → 99 / 99 %, resonance 54 / 66 → 100 / 100 %. After a man: line 96 / 90 → 100 / 99 %, resonance 41 → 100 % at 10 dB, but 29 / 70 → 0 / 0 % at 14 and 18 dB, where the new page is better.
- **The size of a change of the voice alone** (all formants 12 % lower for women, higher for men): the live page moves by 11.7 / 13.6 %, the new one by 9.5 / 9.9 %. It shows less than what happened.
- **Weight:** 60 to 85 ms more processor time per second of sound, about 100 MB more memory, 5.1 MB more on the first visit. At 3 Mbit/s "Likely heard as" comes 17 s later.
- **On a computer slowed four times** "Likely heard as" rests earlier (two men: 93 / 78 → 29 / 62 % of the time).

## What a user gets

Right: within one semitone of the true pitch, every voiced moment counted. Jump: the line leaps away from the voice; drop: it falls for a moment. Number: the large Hz number against the middle of the last 1.5 s. Resonance stands: share of the time while speaking in which a position is shown. The minutes are short: jumps and drops of one row rest on a few events.

| voice | | people, min | pitch right % | wrong line % | no line % | jumps / min | drops / min | number right % | resonance stands % |
|---|---|---|---|---|---|---|---|---|---|
| ordinary | women | 8, 1.9 | 90 → 92 | 5 → 6 | 5 → 2 | 13 → 27 | 1.6 → 5.3 | 69 → 84 | 66 → 93 |
| | men | 8, 1.8 | 93 → 98 | 4 → 1 | 3 → 0 | 5 → 4 | 0 → .6 | 66 → 81 | 61 → 93 |
| deep, on purpose | women | 2, .4 | 94 → 98 | 4 → 2 | 2 → 0 | 0 → 0 | 0 → 0 | 69 → 87 | 66 → 91 |
| | men | 2, .4 | 74 → 99 | 16 → 1 | 10 → 0 | 0 → 20 | 0 → 0 | 55 → 84 | 65 → 97 |
| light, on purpose | women | 2, .3 | 96 → 99 | 2 → 1 | 2 → 0 | 0 → 6 | 0 → 3.2 | 69 → 79 | 80 → 73 |
| | men | 2, .3 | 96 → 99 | 1 → 1 | 3 → 0 | 9 → 0 | 0 → 0 | 74 → 84 | 74 → 99 |
| creaky, real | women | 4, .5 | 61 → 76 | 20 → 20 | 19 → 4 | 32 → 53 | 1.9 → 7.6 | 40 → 73 | 58 → 98 |
| | men | 4, .5 | 69 → 80 | 20 → 13 | 12 → 7 | 4 → 22 | 0 → 5.5 | 42 → 59 | 56 → 99 |
| creaky, made | women | 5, .8 | 37 → 70 | 32 → 17 | 31 → 13 | 24 → 46 | 2.6 → 12.8 | 24 → 58 | 42 → 95 |
| | men | 5, .7 | 44 → 72 | 25 → 11 | 31 → 17 | 14 → 26 | 1.4 → 1.4 | 34 → 65 | 45 → 96 |
| high, up to 400 Hz | women | 4, .2 | 90 → 93 | 4 → 6 | 6 → 1 | – | – | – | – |
| | men | 4, .4 | 88 → 92 | 5 → 6 | 7 → 2 | – | – | – | – |
| high, over 400 Hz | women | 4, .3 | 5 → 3 | 40 → 2 | 56 → 94 | – | – | 23 → 79 (all high) | 39 → 63 (all high) |
| | men | 4, .1 | 4 → 7 | 64 → 8 | 32 → 85 | – | – | 41 → 76 (all high) | 59 → 93 (all high) |
| 8 and 12 dB softer | women | 3, .7 | 90 → 91 | 5 → 7 | 5 → 2 | 8 → 19 | 0 → 2.7 | 66 → 87 | 83 → 88 |
| | men | 3, .7 | 93 → 97 | 3 → 2 | 4 → 1 | 10 → 0 | 1.4 → 0 | 71 → 85 | 82 → 89 |
| soft and very thin | women | 2, .3 | 95 → 99 | 2 → 1 | 3 → 0 | 0 → 0 | 0 → 0 | 92 → 95 | 60 → **0** |
| | men | 2, .2 | 90 → 95 | 7 → 2 | 3 → 3 | 10 → 0 | 0 → 0 | 51 → 65 | 74 → **0** |
| poor microphone, noise, hum | women | 4, .5 | 63 → 84 | 21 → 10 | 15 → 6 | 31 → 11 | 7.7 → 1.9 | 42 → 70 | 56 → 83 |
| | men | 5, .5 | 45 → 80 | 20 → 10 | 35 → 11 | 20 → 9 | 0 → 0 | 19 → 55 | 23 → 85 |
| talking over a video | women | 1, .2 | 85 → 97 | 3 → 3 | 12 → 0 | 29 → 92 | 0 → 29 | 42 → 57 | 73 → 93 |
| | men | 1, .2 | 83 → 95 | 10 → 5 | 7 → 0 | 48 → 71 | 0 → 6 | 47 → 79 | 85 → 96 |
| **everything, held notes too** | women | 6.5 min | 76 → 85 | 12 → 7 | 12 → 8 | 14 → 25 | 1.5 → 5.6 | 56 → 79 | 60 → 84 |
| | men | 6.2 min | 78 → 90 | 11 → 5 | 11 → 6 | 10 → 10 | 1.0 → 1.1 | 54 → 75 | 58 → 87 |

- Over 400 Hz the graph ends in both versions. The live page then draws a wrong, lower line for much of the time, the new one mostly none; its number reads such voices.
- Person by person the pitch was right in as much or more of the time for nearly everybody; more than 1 point worse for one woman (−2) and one teacher's light voice (−2).
- The line lies behind the sound by 120 → 85 ms. Two voice teachers: deep 97 → 99 %, light 91 → 92 % right; the light voice had no line 1 → 3 % of the time.
- When nobody speaks: in a quiet room a number stood 37 → 0 % of the time; over noises 27 → 0 %, false line 2.2 → .1 s a minute; over music 8.2 → 2.5 s a minute (14 s of sound).

**After a change of voice** (deep and light in turn), seconds, middle / slowest:

| | women | men |
|---|---|---|
| number right (8 changes each) | .62 / .91 → .57 / .77 | .86 / .98 → .77 / 1.08 |
| "Likely heard as" follows | 2.97 / 5.14 → .35 / .69 (4) | 4.32 / 5.28 → .71 / .98 (5) |
| resonance halfway, acted voices | 2.36 / 4.80 (5) → 2.48 / never (4) | 2.91 / 5.82 (4) → .99 / 2.52 (6) |

In acted voices nobody knows how much the resonance really changed. "Never" is one woman, twice: her light voice could not be read for more than half of its time. In the next table the change is known.

**One person, one thing changed at a time** (6 women, 6 men, 90 s each, all through the same vocoder; pitch is not scored there):

| resonance | women | men |
|---|---|---|
| first value after | 7.7 → .8 s | 8.2 → .8 s |
| stands while speaking | 72 → 96 % | 71 → 97 % |
| unchanged voice: scatter | 2.4 → 1.1 % | 1.7 → 1.2 % |
| unchanged voice: lowest to highest | 9.6 → 5.0 % | 6.0 → 5.8 % |
| **only the pitch** changed by 5 semitones: moves by (should be 0) | −2.8 → −1.5 % | 2.3 → .8 % |
| **only the voice** changed by 12 %: moves by | 11.7 → 9.5 % | 13.6 → 9.9 % |
| halfway there after, middle / slowest of 12 | 2.3 / 5.6 → .9 / 2.2 s | 3.4 / 6.8 → 1.0 / 1.7 s |

So both follow the voice and not the pitch, the new one more clearly. Part of its calm is its smaller swing: measured against the size of its own moves, the scatter falls by a good 40 % for women and hardly at all for men.

## What it costs

Four pairs per cell; middle (lowest to highest). Difference = middle of the pairs.

| processor, ms per s of sound | live | new | difference |
|---|---|---|---|
| woman, "Likely heard as" on | 353 (299–365) | 390 (351–455) | +64 (−2 to 90) |
| man, on | 315 (298–357) | 410 (358–497) | +83 (55 to 170) |
| woman, off | 241 (195–288) | 318 (271–353) | +76 (65 to 79) |
| man, off | 226 (187–281) | 285 (245–371) | +61 (55 to 90) |

By thread: page +21 to 28, pitch worker +17 to 26, the new resonance network's thread 22 to 26; the others as before. The graphics process adds another 21 to 84. No late frame in either version (180 a second, none over 25 ms), the pitch graph 60 times a second in both.

After Start: first line .55–.70 → .37–.65 s, number .7 s in both, resonance 8.4–9.5 → 1.0–1.3 s, "Likely heard as" 3.3–4.0 → 3.5–3.8 s.

Memory of a browser with this one page: after 1 min 742 (734–758) → 854 (841–858) MB, after 10 min 772 (754–783) → 872 (868–881) MB. Both grow by 18 to 30 MB in that time and do not run away.

| seconds after opening the address | 20 Mbit/s | 3 Mbit/s | from the cache |
|---|---|---|---|
| number | 4.9 (3.9–5.5) → 4.1 (3.6–5.0) | 4.9 (4.2–6.3) → 4.9 (4.1–6.3) | 3.5 (3.3–5.4) → 4.2 (3.2–4.9) |
| pitch from the new network | 7.8 (7.0–8.4) | 26 (25–29) | 4.2 (2.8–5.2) |
| resonance | 13.2 (11.8–14.1) → 7.6 (7.1–9.1) | 13.2 (12.9–15.2) → 13.8 (12.6–16.1) | 12.0 (10.9–14.2) → 4.5 (3.8–5.2) |
| "Likely heard as" | 22.9 (22.8–25.4) → 26.0 (25.0–27.4) | 92 (91–92) → 108 (108–110) | 6.7 (5.8–8.7) → 7.5 (6.3–7.8) |
| sent | 30.2 → 35.3 MB | the same | 0 |

Until its network is there the new page draws with the live version's detector. The goal question came at the same speed (8 later visits each: .13–.25 → .15–.26 s, live once 1.4 s; last time's goal chosen in all 16).

## On a slow computer

All of the page's processes held back 4 and 6 times, or the browser kept to one or two logical processors; two women, two men, about 80 s each, one run per cell.

| pitch right %, women / men | live | new |
|---|---|---|
| not slowed (1 woman, 1 man) | 91 / 92 | 97 / 98 |
| two processors | 91, 96 / 71, 89 | 96, 98 / 98, 91 |
| one processor | 77, 89 / 89, 83 | 93, 98 / 90, 85 |
| 4 times slower | 90, 95 / 90, 86 | 96, 98 / 98, 94 |
| 6 times slower | 54, 89 / 76, 84 | 87, 95 / 93, 91 |

The new page goes on drawing everywhere. Its line lies 80 to 100 ms behind (live 120 to 180), the number stood 95 to 99 % of the time (86 to 96), resonance 89 to 98 % (67 to 78). At 6 times frames get late in both (99 of 100 within 22 to 56 ms).

**What rests first is "Likely heard as"**: 0 to 3 % of the time at 6 times in both versions. The live page also switched its voice detector off in 3 of 8 slowed runs (4 and 6 times), the new one never; its resonance network rested once in 8, at 6 times. **Neither version says so.** The panel reads "Waiting for running speech" while somebody is speaking.

## Saved sessions, both ways

A database written by the live page in Chrome (three sessions, two goals, one goal changed in the middle, a note with special characters, one kept recording, changed settings) and its export:

- **Opened with the new page** (same profile): 3 sessions and 4,591 frames unchanged, value by value; goal, switches, note, recording there. Everything is drawn.
- **Live export into an empty new page; new export (4 sessions, 6,246 frames) into the live page and into an empty new one:** all sessions, frames, notes and figures there and drawn. Going back to the live page after the new one has used the database works too.
- As before, an export has no recordings in it, in either version.

What looks different on old sessions in the new page: the line is green on target and otherwise neutral, no longer red; 0 % on target is no longer red (1 % still is); an extra row "Pitch read by: Earlier detector"; the scale runs from 50 to 400 Hz in even musical steps instead of 75 to 400; time marks every 5 s; the player shows the recording's length (live: none).

New sessions in the live page: figures are the same. It draws them in its own colours, and pitch under 75 or over 400 Hz is cut off at the edge of its graph (tried with one creaky and one very high session: 41–150 and 232–559 Hz).

## How far this goes

- The exam's scenes come from recordings that were used to choose the new network (not to train it), so its figures may flatter it a little. The high, softer-voice and one-person scenes come from recordings kept for evaluation.
- "True" pitch is where two methods agree; in real creak it is itself uneven. Creak "made" and thin voices are computed, not spoken.
- 1 to 8 people per row, English readers, one desktop, one browser. No phone, no Safari, no Firefox, no real microphone, and apart from two voice teachers nobody who trains their voice.
- Slowing was made by stopping and starting the processes; a truly slow computer may behave otherwise.
- Not measured: the repairs after 49f8b1f.

Again: play the scenes to both built pages with `node scripts/live-check/run.mjs`, then `scripts/live-check/two-pages.mjs --scenes=… --a=… --b=…` prints the tables. The high, soft and one-person scenes are local.
