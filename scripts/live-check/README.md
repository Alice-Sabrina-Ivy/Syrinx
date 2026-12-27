# Live check: the exam for a finished page

One command plays about 20 minutes of sound with known pitch to a finished page in headless Chrome, reads what the page **draws**, and scores it against
"Done means" of the desktop build plan. The page is not changed and does not know: the exam reads the canvas and the words on the screen, not what a worker
sends. So every test page, whatever is inside, gets the same questions.

```
# once: the sounds (2 minutes; needs the pitch study's development rows and the other recordings on this computer, see scenes.py)
python -I -W ignore scripts/live-check/scenes.py --sets=<dev.json> --teachers=<vvd.json> --mics=<folder of cheapmic.py> --out=<scenes> [--train=<train.json>,<train.i16.npy>]

# the exam, 10 to 12 minutes with 3 pages side by side on a busy PC
node scripts/live-check/run.mjs --scenes=<scenes> --out=<folder> --dist=<built page>          # served by the exam itself
node scripts/live-check/run.mjs --scenes=<scenes> --out=<folder> --url=<address of a served build>   # or a page that is served already

  --short                  6 scenes, about 3 minutes: held notes, real creak, changes of voice, silence, a video. No CPU
  --only=creak-men,quiet   these scenes only; add held: how late the line lies is measured there, without it every moving pitch reads 5 to 15 points worse
  --name=<label>           the title of the table (else the folder's name)
  --set=<key>=<value>,…    switches the page keeps in localStorage (else it is a first visit with the page's own defaults)
  --base=<table.json>      an earlier exam: main-thread time then has a goal (at most 15 % more)
  --side=3                 pages at the same time
  --step=18.0              what one step of the page's resonance scale (typical man to typical woman) is in percent of formant change; 14.6 if not
                           given (the earlier reading). The network's: its weight file's calibration, 100 * (women - men)
  --rescore                score the kept recordings of --out again, after a change of the scores; no browser

# two pages after the same exam, side by side in words a user would use (stricter: right = within one semitone, every voiced moment); no browser
node scripts/live-check/two-pages.mjs --scenes=<scenes> --a=<folder of one run> --b=<folder of the other> [--names=live,new]

# is the exam itself right? 5 minutes; and without a browser, with the other unit tests
node scripts/live-check/selftest.mjs --scenes=<scenes> --dist=<built page> --out=<folder>
node tests/live-check/score-test.js

# one private recording: no truth, so pictures and a few numbers, only under <out>/private/. Refuses an --out inside a git repository
node scripts/live-check/run.mjs --clip=<wav or 48 kHz .f32> --out=<folder> --dist=<built page> [--parts=0-10:one,10-20:two] [--goal=feminine]
```

In `<folder>`: `table.md` (for reading), `table.json` (the same rows with every scene's scores), `pictures/` (each scene as a sheet; the worst moments with the
page's own screen), `raw/` (what the pages showed; for `--rescore`). The scenes are recordings for evaluation, some of which must not be passed on: keep
the folders out of the repository.

## The scenes

20 scenes of about a minute (19 without `--train`), women and men in equal parts, always the same sounds. 48 kHz, and two scenes at 44.1 kHz.

| scene | sound | where its truth comes from |
|---|---|---|
| creak-women, creak-men | 4 + 4 speakers, the 13.5 s of each with the most creak | electrical signal of the larynx (AVID) |
| fry-women, fry-men | simulated creak of real readers: doubled pulses, slow uneven fry | the simulation |
| speech-…, at44-… | readers (LibriSpeech); at44 also creak and changes | agreement of several pitch trackers |
| switch-… | one person deep, then light, with 0.3 s between (acted styles) | the same |
| turns | a woman, then a man, five parts of about 5 s each: a deep voice that is doubled throughout (every second pulse weaker, duller, late), light, deep, light, deep. Half of the turns inside a word, half after a pause. Made with the study's makers from two readers no network was trained on (`--train` names the pack they are in) | the makers |
| teachers | 2 voice teachers, the same sentences deep and dark, then light and bright | Praat's two methods agree |
| soft-light | 4 light voices, thin and soft, quiet | the change made to them |
| video-… | the user alone; a video's voice of the other sex 10, 14, 18 dB below the user's, alone and with the user talking | both voices known |
| webcam-… | speech and creak through a made-up cheap webcam | as without it |
| held | glides 85–170 and 165–330 Hz, held notes, 4 singers | the synthesis; the singers' annotation |
| quiet | speech, then 9 and 8 s of silence; typing, knocks, cleaner, storm, dog, room noise | nobody speaks |
| hum-music | hum 50 Hz, fan 88 Hz, hum under speech, music without singing, whisper | nobody speaks |

The real creak's truth is itself uneven where the larynx beats irregularly; no page reaches 100 % there. Moments without a decided truth are left out.

## How it reads the page

`probe.js` runs before the page's own code. It wraps the canvas calls, so each stroke of the graphs is known to the exact point, with colour and strength
(the self-test compares them with the pixels: 90 % within half a pixel, which is a tenth of a semitone). The graph's own numbers and time marks give its axes, so any scale works. Twenty times a second it reads the
number, words, both markers and the guess ("Likely heard as"). The sound is played into the page by the page's own audio clock at the scene's rate,
because Chrome's file microphone always gives 44.1 kHz; the chunks on their way to the workers are matched to the scene sample by sample, so every
drawn point is compared with the sound it was drawn for. Lost sound is noticed and written above the table.

Each run is a first visit (fresh profile, models already in the browser's store), window 1280 × 800, and ends with Mic off.

A page draws a line somewhat later than the sound; "the line lies late by" is measured on the glides and up to 150 ms of it are made good, so that the
shares speak of the pitch and not of the delay. More is not made good.

The line is read when it is about 2 s old: what the page adds or takes back in the first moments is settled then. The end of the line is judged
apart ("line end, number, marker").

## What the numbers mean

A share is over moments of 10 ms in which the truth is known; in brackets how many. A goal passes only if **every** column passes: women, men, the
teachers, all. Under 50 moments there is no share.

- **right**: within 10 % of the true pitch; slow or irregular creak within 20 %. The line leaves the chart for a pitch outside it: where the
  voice is within 10 % of the chart's ends or beyond them and nothing is drawn, the moment does not count.
  A false drop of a deep voice to under the chart is a hole there, no longer an octave low: the page shows nothing.
  **an octave low / high**: half / double within the same limits. **elsewhere**: any other pitch. **nothing**: no line. Pale links over a hole count as a line; a line in grey
  (no hue) is how a page marks somebody else's voice and counts as nothing.
- **sudden drops**: the drawn points fall by 8 semitones or more, to well under the voice, and are back within a second. **jumps**: every such step, up or down. **holes**: 50 ms or more
  without a full-strength line while the voice goes on.
- **over 150 Hz**: seconds a minute with a line over 150 Hz while the true pitch is under 130 Hz.
- **number right after**: from the first sound of the new voice until the number lies among the pitches this voice has had in the last 1.5 s, 10 % to
  either side, and stays there for 0.4 s. **line right after**: the first moment of the new voice whose line is right (the line's delay is made good).
- **2b, the scene `turns`**: apart from everything above and below it, so that exams with and without it can be compared. **the line's tip right after a turn**: from the new voice's first sound until the end of the line, as it stood on the screen, lies among its pitches
  and stays there for 0.4 s; with the page's own delay, which the line read 2 s later cannot show.
- **resonance halfway after**: until the marker has passed the middle between the old and the new voice's place for good. Changes under a third of the way from a typical man to a
  typical woman are left out. The marker counts only at full strength.
- **guess tells the old voice**: how long "Likely heard as" still leans to the side it leaned to before the change.
- **first point after a pause**: from the voice's first sound to the first frame with a line for it, so with the whole delay.
- **live**: the resonance marker stands at full strength while somebody speaks. **wobble**: its scatter within one voice from 3 s on, in percent of
  formant change (the way from typical man to typical woman: `--step`). **swings**: there and back by over half that way.
- **line end, number, marker apart**: seconds in runs of over 0.5 s in which two of those that are shown at full strength differ by more than 1 semitone.
- **after the voice**: how long each reading stays at full strength once the voice has ended; the worst case (the number with its word "last heard" is dim).
- **a video's voice drawn as the user's**: share of the video's voiced time with a coloured line while the user is silent.
- **CPU**: thread time per second of sound, on an extra run without the probe.

### Goals

Where a goal comes from is written beside it: PLAN is the plan's "Done means" and its final verification, P1, P3 and P4 are its written-down limits. **OWN** goals were set
here because the plan has none; change them in `marks.mjs`:

| goal | why |
|---|---|
| creaky moments without a line: at most 5 points more than in ordinary voice | "no holes because of fry" |
| "Waiting for voice" while somebody speaks: 0 (up to 1 %) | it says the page does not hear |
| the start mark moves: 0 (up to 5 % of man to woman) | a start is a start |
| number, word, resonance line after the voice: at most 1 s | "silence draws nothing" |
| errors, workers left, other hosts: 0 | |

A goal of 0 has a small allowance, so that one moment does not fail a page: over 150 Hz 0.1 s/min; line in a silent room 0.3 s/min; in noise, hum, music, whisper 1 s/min; readings apart 1 %.

## What it cannot see

- **Your voice, your microphone.** The last line of "Done means" stays open until the user has tried the page. Simulated creak and acted voices are stand-ins.
- Firefox, Safari, phones, other window sizes, the other tabs (but for the number of resonance lines on the Pitch tab).
- The microphone's and the sound card's own delay, echo cancelling, a real loudspeaker in a real room.
- Whether resonance is *right*: only that it is live, steady, quick and moves. There is no truth for it here.
- How smoothly the graph runs, how it looks, whether the words are clear. The pictures are for looking at.
- A line's first two seconds of life where they differ from what stays, except its end.
- The page's times on a quiet PC: at full load they are worse. The load stands above the table; compare pages at similar load.
- With 6 to 8 changes a column, "90 % of changes" means all but none; differences of one change are chance.
