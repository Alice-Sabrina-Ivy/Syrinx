# Three small rules for the joined page: results (2026-12-22)

Plan, first round and amendments: [last-fixes-prereg-2026-12-22.md](last-fixes-prereg-2026-12-22.md). Pitch network r2b (`pitch-r2b12000.bin`). Development streams of `scripts/voice-rules/sets.py`, public recordings only; the closed people were
not opened, so nothing here is confirmed on fresh voices. Scorer: `node scripts/voice-rules/last.mjs --out=<streams> --rule=breaks|catching|colour|low`.

| rule | result | in the page |
|---|---|---|
| 1. where the pitch line breaks, by slope | failed | no |
| 1, amended: a dive and back within 75 ms stands apart | misses one limit by one excursion | **off** (taken out of the code on 2026-12-24) |
| 2. a reading made mostly from another voice says "catching up" | keeps every limit | **on** (`CATCHING_UP`, `src/utils/catchingUp.js`) |
| 3. a quieter voice of the user's own keeps one colour | failed | no (`ownVoice.js` unchanged) |

## 1. Where the pitch line breaks

Breaks a minute of voice (limit: 2 more than today in `reading` and `styles`):

| | voice, min (women / men) | today | by slope | dives torn off |
|---|---|---|---|---|
| reading | 19.2 / 19.7 | 9.0 / 3.5 | 11.8 / 9.6 | 9.3 / 4.4 |
| styles | 31.9 / 31.7 | 17.6 / 6.2 | 24.8 / 13.5 | 18.8 / 7.2 |
| creak | 6.7 / 9.5 | 25.6 / 10.9 | 32.1 / 17.2 | 26.2 / 12.4 |

By slope alone the line would break at a voice's own register breaks too (still there in the truth: 80 / 76.5 % in `styles`, limit 90).

Dives and spikes of at most 75 ms, 4.75 semitones or more from both sides, that are joined to the line before them today: `reading` 5 / 12, `styles` 28 / 22, `creak` 3 / 9 (women / men), so about one in 1–4 minutes of voice. The second limit: the truth itself makes the same excursion in at
most 10 % of those where it is known.

| | known | the same in the truth |
|---|---|---|
| reading | 5 / 3 | 0 / 0 |
| styles | 17 / 4 | **2** / 0 |
| creak (no limit) | 10 / 13 | 2 / 1 |

Judged set by set, as the first round was, `styles` women are at 12 % (2 of 17) and miss it; with both sets in one count they are at 9 % (2 of 22). The plan does not say which. The stricter reading counts: by the plan the line stays as it is. The numbers are small, and the values would stay on the graph
either way; only the strokes to and from them would go. The rule is written and tested, and one word turns it on. That is the user's decision.

## 2. "Catching up"

7 semitones, half of the evidence. Women / men:

| | limit | resonance row | "Likely heard as" |
|---|---|---|---|
| on in reading | 2 % | 1.1 / 1.5 | 1.0 / 1.6 |
| on in four styles of one voice | 3 % | 2.0 / 1.8 | 1.9 / 1.8 |
| on in real creak | 10 % | 0.7 / 1.7 | 0.8 / 1.9 |
| a change of 9 semitones or more said within 2 s (n 65 / 97) | 80 % | 92.3 / 94.8 | 93.8 / 95.9 |
| said after, median | | 0.82 / 0.62 s | 0.81 / 0.62 s |
| stays for, median | | 2.3 / 2.3 s | 3.1 / 3.4 s |

Only 8 semitones with the same share keeps every limit too; it says fewer changes (84.6 / 93.8 % in the row). The first scoring, with all voice of the line as evidence, chose the same rule.

What it does not do: the reading does not follow any faster. The words end when half of the evidence is the new voice, one to three seconds before the resonance has gone all the way (in one played scene almost four, with "brighter than your start" still there from the voice before). A change of less than 7 semitones is not said. A voice that changes its resonance and not its pitch is not noticed.

## 3. A quieter voice of the user's own

No candidate halves the changes of colour and still keeps another voice out. Another voice 18 dB softer, worst tenth of the pairs: today 22.4 / 31.0 % let through, with the candidates 31.7–56.8 / 37.6–76.5 % (limit: 5 points more). Changes of colour a minute at −12 dB: today 22.7 / 21.1, with the candidates
10.7–19.1 / 12.0–18.1. (The script's candidates stand around the shipped rule; written into it, where it learns from what it kept, they were judged first and failed the same way.) A user far below their usual loudness still sees one phrase in two colours. A headset helps, because the voice is then far
louder than the room.

## The charts' lower end: 35 Hz (superseded the same day: 50 Hz)

**Superseded 2026-12-22, evening:** back to 50 Hz. 35 was far too low for the display: by the figures below it gave a seventh of the chart to about 1 % of the line. A pitch under 50 Hz ran along the lower edge and the number said its true value. The exam reads the axis from the page, so its creak
scores counted a voice under 50 Hz as right at the edge again; compare them only between pages with the same axis. (Since 2026-12-23 neither: next section.)

Not a rule on trial: the axis has to hold what the network finds. Values of its line under 50 / 40 / 35 Hz, women and men: reading 0.21 / 0.05 / 0.02 and 0.62 / 0.26 / 0.13 %, real creak 0.89 / 0.42 / 0.28 and 1.23 / 0.65 / 0.44 %, free talk 0.83 / 0.36 / 0.22 and 0.92 / 0.40 / 0.25 %. With the axis at 50 Hz a deep creak ran
flat along the lower edge. The earlier detector still finds nothing under 50 Hz.

## Outside the scale: the line leaves the chart, and an extended range (2026-12-23)

User: "Showing pitch as 50 or 400 when it's actually not that is misleading", and a settings toggle for more range. No rule on trial, so nothing was scored.

- **Every pitch chart** (graph in both layouts, Pitch & Resonance tab, History, last minute): the line is drawn to the true height of a reading outside, and the chart's clip cuts it at the edge. Between two readings past the same edge nothing is drawn, so nothing lies along 50 or 400 Hz
  and no dot or glow stands there. One step from under the chart to over it crosses the whole chart. Octave breaks, number, note, level, steadiness, goal words and saved figures are unchanged. The meters pin their marker at the end of the scale with a chevron, as before; number and
  screen-reader text say the true value.
- **Settings → Practice display → "Extended pitch range"**, off for everybody: the charts and both layouts' meters show 30 Hz to `PITCH_LINE_CEILING_HZ` (constants.js, 700). Under 75 Hz 12 % of the height (8 % otherwise), 75–400 Hz 66 %. One choice for all of them (`components/pitchScale.js`),
  drawing only; it goes into an export, an imported file never sets it.
- The ceiling is the one the kernel's line will have. `pitch-axis-test.js` compares it with `CEILING` in `scripts/net-kernel/path.h` as soon as that is no longer 400; until then the line ends at 400 Hz and the part above stays empty.
- **Lines at 500 and 600 Hz** (user, 2026-12-23: 400 to 700 was too big a gap): the extended charts have a line at 30, 50, 75, 100, 150, 200, 300, 400, 500, 600 and 700 Hz. 400, 500 and 600 are named on every live graph. Where the labels would touch, 50 goes first (under 187 px of plot), then 700 (under 164 px);
  under 138 px (History, the last minute in a low window) 30, 100, 200, 300, 500 and 700 are named. Labels may stand 0.9 of their size apart there, 1.1 on the normal scale, which is unchanged.
- **Page exam**: near an end of the chart (10 %) and beyond it a moment with nothing drawn no longer counts, neither right nor missing. It also read the squeezed scale (433739a) as an even one: a line at 75 Hz as 68, at 90 as 83, at 400 as 421 on a 467 px graph. Exam scores of deep voices taken between that commit and this one are not comparable.

## The page exam

`scripts/live-check`, all 19 scenes, the PC 72–91 % busy: 28 of 38 goals (the joined page before these changes: 27 of 39; the row about the automatic start is empty now).

| | before | now |
|---|---|---|
| the guess no longer tells the old voice within 1.5 s (women 4, men 5, teachers 4 changes) | 75 / 0 / 25 % | 100 / 100 / 100 % |
| resonance marker at full strength in the light voice (women / men / teachers) | 72 / 90 / 100 % | 66 / 76 / 68 % |
| resonance halfway after a change, middle | 2.4 / 2.9 / 2.8 s | 2.9 / 3.0 / 2.9 s |
| real slow creak right (women / men) | 54 / 62 % | 51 / 59 % |
| simulated slow fry right | 71 / 81 % | 74 / 76 % |
| sudden drops and back in creak, a minute | 13 / 6 | 23 / 7 |

- The resonance is no faster and no slower: the exam counts a marker only at full strength, and it is dim while it catches up. Counted dim too: 2.4 / 3.0 / 2.6 s, live 88 / 100 / 100 %.
- The charts' new lower end makes the creak scores stricter: before, a voice at 40 Hz drawn at the 50 Hz edge counted as right.
- The drops come from the network, and one play of three short scenes is not enough to compare pages by them. Three scenes with women's creak, played twice to each page: 21.4 and 22.5 a minute before, 21.4 and 22.5 now.
- Still failed: real slow creak in women, sudden drops in creak, over 150 Hz in a deep voice (women's creak), the number within 0.5 s of a change (middle 0.6–0.8 s), resonance halfway (limit 1.5 s), wobble (teachers), number against line end, a line in noise (2 s a minute), the number at full strength 1.3 s
  after the voice (limit 1), another voice 18 dB softer drawn as the user's.

Browser smokes on the same build: `cue-strip-smoke.mjs` 110 and 104 (line + meter, desktop and phone), 107 and 101 (two meters), all passed; `voice-gate-smoke.mjs` 33 of 33.

## Fixed beside the rules (no constant of their own)

- The resonance start is set by hand ("Set start"); until then the row compares with nothing and says "no start set". The pitch-only warning keeps the worker's own start.
- Where the network hears a voice and the earlier detector, which the readings rest on, has no pitch for it, the row and the dome say "voice too creaky or unclear" and "Can't read this voice …" instead of "keep talking".
- "about where you started" and "brighter / darker than …" change only after 2 s in the new state.
- The Pitch & Resonance tab has the resonance words and the button too.
