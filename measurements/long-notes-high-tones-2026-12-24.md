# Long notes in a still room, steady tones over 400 Hz: the result (2026-12-24)

Plan: [long-notes-high-tones-prereg-2026-12-24.md](long-notes-high-tones-prereg-2026-12-24.md), committed (8209604) before the sounds below were made. **page** = the page before both rules: over 400 Hz only what the detector hears in that very message, no memory of the room. **joined** = both rules as they were joined that morning. Women / men.

**Both faults are confirmed, and both are repaired with the plan's first choices.** Memory: the room is no more than 6 dB over the quietest .2 s of the last 30 s (`rise`, `long` in `src/audio/roomMemory.js`), and a moment of digital silence is no room. Over 400 Hz: an unbroken line stands without the detector after it has heard a voice in it for 1 s in all (`heardS` in `src/audio/highPitch.js`).

## The limits (448 recordings, 5.1 h; `long-high-test.mjs`)

| | page | joined | **now** | at most |
|---|---|---|---|---|
| **1. long notes sung, still room:** right values lost, % | 0 / 0 | .09 / .35 | **.00 / .01** | .1 |
| ... longest hole, s | - | .54 / 1.20 | **.06 / .19** | under .5 |
| long notes hummed: lost | 0 / 0 | .62 / .57 | **0 / .00** | .1 |
| ... longest hole | - | 1.77 / 1.55 | **0 / .07** | under .5 |
| **2. talk over a steady tone of 410-690 Hz:** a line in the pauses, % | .93 / 3.12 | 3.69 / 4.87 | **.93 / 3.10** | page + 1 |
| light voice over it | .43 / .54 | 1.31 / 2.24 | **.45 / .54** | page + 1 |
| **3. sung over 400 Hz:** no line, % | 3.75 / 0 | .27 / 0 | **.48 / 0** | women half of the page's, men the page's |
| ... through the made webcam | 3.73 / 0 | 0 / 0 | **1.11 / 0** | the same |
| **4. the fourth round's readings** (1,367 recordings) | | 97 of 97 | **97 of 97** | all |

Each cell of 1 has 129,000 to 140,000 values, of 2 between 44,000 and 48,000; of 3 7,650 / 884 and 7,719 / 905. All other pairs of the candidates hold too, but for those without a run over 400 Hz: they miss limit 3, as the page does. The rules as joined miss limits 1 and 2.

The same replay over the hostile check's own sounds, through the real hook (724 recordings, 14 women, 14 men): long sung notes lose .04 / .03 % (longest hole .28 s; as joined 1.05 / .86 %, 1.98 s), hummed ones nothing (1.87 / .70 %).

## In the built page

The pitch worker's own messages of a run, and the three rules over the same messages (headless Chrome, a quiet room before each sound; one run each, the first note two).

| seconds of line | joined against the page before | now against the page before |
|---|---|---|
| four long notes with the fault (two women, two men; 294 s): lost | .59 and 0; 1.80; 2.16; 2.34 | 0 in all five runs |
| talk and light voice over a high tone (two women, two men; 121 s): added in the pauses | 9.47; 3.20; 1.78; 2.54 | .73; 0; 0; 0 |

**A room's low tone that comes on after a few quieter seconds,** four of the fourth round's scenes, each three times in a row; a line in the pauses, women / men (two each):

| | page before | joined | now |
|---|---|---|---|
| first time (0 to 22-32 s) | 30.3 / 24.1 | 18.6 / 16.9 | **30.3 / 24.1** |
| second time | 35.7 / 25.1 | 10.3 / 4.6 | **16.5 / 8.5** |
| third time (from 43-63 s on) | 35.5 / 25.2 | 10.4 / 3.3 | **10.4 / 4.4** |

The true line is the same in all three to the last value (93-99 %). So nothing changes for the first half minute after the quiet, and the whole help is there after it. Where the tone is there from the moment the microphone starts it is learned in the first pause.

**One run of a long note says little about a page.** The note of the first woman was gone for 9 and 14 s in two of four runs, and in the run whose messages were kept under the old rules just as under the new ones: the voice detector's score there was .9 or .2 for the same sound. Without a browser that hangs on one thing, in nine of nine tries: which of three samples the way from 48 to 16 kHz begins with (these notes were raised from 16 kHz, so one of the three has 1.8 dB more at 6.5-8 kHz). How much the score swings with a real microphone was not measured.

## What is given up

- **A tone that comes on in a room that was still** is learned only once the quiet before it is half a minute away. In the first 35 s the line stands in 7.45 / 13.07 % of the pauses (joined 5.27 / 11.96, page 10.33 / 17.76), after that in 1.56 / 4.61 % (1.54 / 4.43; page 9.88 / 10.62). Fourth round: a tone just switched on 9.07 / 9.23 % (joined 6.25 / 7.31, page 9.07 / 11.38), the same tone through another microphone 5.28 / 4.92 (3.35 / 3.93; 9.55 / 9.92). Everything else there moves by less than .4 points.
- **High speech** (made: talk moved up over 400 Hz, fourth round, read after the choice) keeps as much of its line up there as on the page, not what the joined rule gave: still room 63.3 / 74.7 % on the page, 71.6 / 87.9 joined, 65.6 / 74.8 now; over a tone 52.2 / 60.7, 63.4 / 69.4, 52.2 / 62.9. Its pieces are shorter than a second. It is held notes that gain.

## What stays, known

- **Notes that die away on the pitch of the room's own tone:** the last piece, less than 6 dB over the room, is hidden earlier than on the page. Held notes lose 1.06 / .54 % of their right values, hummed ones 1.90 / 1.39 %, the longest piece .57 / .65 s (482 / 489 and 257 / 245 s of voice).
- The voice detector does not hear about half of a hummed note, on the page as before (no line in 52 / 51 % of the hostile check's long hums). Neither rule touches that.

## Commands

```
python -I scripts/pitch/net/tone_sets.py --seed=20261228 --out=<dir> --readers=<fourth round's readers.json> --shard=0/8 ... last
node scripts/net-kernel/run_pitch.mjs --file=<weights.bin> --list=<rows.json> --out=<raw>
node scripts/pitch-net/voice-feed.mjs --list=<rows.json> --out=<feed>
node scripts/pitch-net/long-high-test.mjs --list=<rows.json,..> --posts=<raw> --feed=<feed>
```
