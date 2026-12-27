# Hums without a word before them, and what may take over a held note (plan, 2026-12-25)

The second and last round on the rule of [held-notes-2026-12-25.md](held-notes-2026-12-25.md) ([src/audio/heldLine.js](../src/audio/heldLine.js)). Written after practice on the 24 people of that round, on its sounds and on new ones made from their readings; before a recording of the test's people is opened and before a sound of the test is made. Women and men are read apart. The result goes into the second part of that note.

## 1. What is wrong with today's rule

- **A. People often hum without talking first, and begin with an open mouth.** Then the rule gives nothing. An open vowel of .5-1 s, then the mouth closes: within .1 s the sound falls by 10-20 dB, the pitch goes on without a break. The detector's score is near 1 in the vowel and near 0 half a second after the closing. Today's rule waits for talk, and takes the fall for the note's end. In made hums of this kind 100 % of what the page loses stays lost, with and without talk before.
- **B. The line comes and goes** four times or more in 32 % of men's and 16 % of women's hums over 3 s (page without the rule 2-3 %): at each limit the line goes back and forth.
- **C. Something else takes over.** A fan that starts under a held note, on its pitch, keeps the line for up to 20 s; so does somebody else's hum right after the user's.
- **D. Hums that grow out of talk** or begin .2-.6 s after it get nothing. In practice every form of the rule that gave a quarter of these back also drew fans after talk (1.2 points; the first plan allows 1). **Left as it is**; what the rule below gives them on the way is reported.

## 2. The rule (`scripts/pitch-net/held-line-2.mjs` at 0b96940a, not used by the page; since the result it is [src/audio/heldLine.js](../src/audio/heldLine.js))

The network, the decoder, the detector and the room memory stay as they are; the rule still only gives. What is new:

- **The closing mouth.** A fall of 10 dB or more within about .2 s, no later than 2 s after the line began or opened, without a break and without the pitch moving as in speech for .2 s around it, sets a new level to measure by instead of ending the line. A line that has closed and that the detector heard for .3 s is a voice's, with or without talk before. After it the line may be 4 dB nearer to the room (10 dB instead of 14).
- **A detector that was sure** (score .9 or more) for .5 s, or .8 s once somebody has talked, makes the line a voice's as well. This is what helps those who hum or sing with one shape of the mouth and have not talked, and what costs something where instruments play.
- **No to and fro.** A line that stands may be 4 dB worse than the limits, and a little steadier; one that a limit has ended comes back after half a second within the limits.
- **A takeover ends the line:** 4 dB less for good (medians of .2 s, .1 s apart), no closing, and at some moment of the second after it the detector does not hear a voice (it has to hear one all through that second for the line to go on). What was heard before counts on only after a breath.
- **The next note may be somebody else's.** It is held to the note before (if that one lasted a second): `less` dB softer, it does not stand; 5 dB softer, or `doubt` dB if the detector was never sure of it, it stands `bitMost` s only instead of 20.

| | `need`, s heard | `soft`, dB under the talk | `less` | `doubt` | `bitMost`, s |
|---|---|---|---|---|---|
| today | .5 | 8 | - | - | - |
| **A** | .5 | 7 | 7 | 0 | 7 |
| **B** | .5 | 6 | 6 | 2 | 7 |
| **C** | .4 | 6 | 5 | 2 | 6 |

## 3. What practice showed (24 people, 2920 recordings, 33 h)

-26 and -36 dBFS together; shares = how much of what the page loses stays lost:

| | today | A | B | C |
|---|---|---|---|---|
| closed part of low hums that begin open, nobody has talked, women / men | 1.00 / 1.00 | .29 / .27 | .29 / .27 | .29 / .27 |
| the first plan's hums, women / men | .40 / .39 | .40 / .38 | .40 / .37 | .35 / .35 |
| its sung notes, women / men | .39 / .31 | .32 / .33 | .32 / .35 | .31 / .33 |
| hums and notes that come and go, %, women / men (page .9 / 1.5) | 2.8 / 5.9 | .6 / 1.0 | .5 / .9 | .7 / 1.2 |
| a machine takes over, points over the page | 14.4 | 4.7 | 4.8 | 4.8 |
| somebody else's long hum right after | 19.2 | 12.1 | 11.5 | 11.7 |
| nobody has talked: a bowed instrument, at -26 / -36 / -46 | 0 | 3.2 / 3.9 / .8 | 4.1 / 3.9 / .8 | the same |

All three hold everything below in practice; the older tests (limit 6) were run on their old sounds and hold as well. Two limits are tight: men's sung notes against today's rule, and somebody else's hum. Drawn again and again from the 24 people, one of the three settings holds both in 87 of 100 draws of 12 women and 24 men; one setting alone in 62-72. **This can fail.**

## 4. The sounds, made after this plan is committed

- **People** whom no study here has heard, in neither round's lists, with steady pitch readings (`tone_sets.py strangers`) and more than 35 s: all the women there are (about 11), and 24 men by lot (seed 20261227). There are no more such women; men are more because their sung notes are a tight limit.
- **New ([scripts/pitch/net/mouth_sets.py](../scripts/pitch/net/mouth_sets.py)),** all people, low (85-130 Hz) and light (200-300 Hz) voices in equal number, clean and webcam: `hums` (open then closed, five in a row, one alone, after talk; closed - open, closed - open - closed, open - closed - open), `plain` (closed or sung from the first moment on, nobody has talked), `grows`, `takes` (a fan, an uneven fan, an engine on the note's pitch), `theirs` (somebody else's hum, four recordings each, or note, two each), `strange` (nobody talks: bowed and blown notes, a television that sings, engines on one pitch, somebody else hums across the room). The closed part is made from the same person's own m, n and ng, laid at the moments of the vowel's cycles; there are no real hums in the test.
- **The first plan's,** made again: `long` and `session` twice (seeds 20261227 and 20261229), all people; `after`, `begins`, `others`, `voices`, `rooms`, `meets` with the women and the first 12 men; `alone`. Recorded machines, music and instrument samples are partly those of the first round: there are no others here.
- All at -26 / -36 / -46 dBFS as before.

## 5. The limits

[held-test-2.mjs](../scripts/pitch-net/held-test-2.mjs), women and men each where a voice is judged, -26 and -36 together unless a level is named:

1. **Low hums that begin open and close, nobody has talked** (in rows and alone): of what the page loses in the closed part at least half comes back.
2. **Today's gain stays:** of what the page loses in the first plan's hums, and in its sung notes, at most .05 more stays lost than with today's rule.
3. **Hums and notes over 3 s that come and go four times or more** are no commoner than on the page alone (all hums and notes of both plans).
4. **A machine that takes over** the user's note, and **somebody else's long hum** right after it: at most two thirds of today's points, each.
5. **Nobody has talked:** instruments (both plans'), a television that sings, engines on one pitch: at most **6 points** over the page at every level. Somebody else who hums across the room: at most 20.
6. **The first plan's limits** ([held-test.mjs](../scripts/pitch-net/held-test.mjs), `long-high-test.mjs`, `noise4-test.mjs`), all but one: instruments that play while nobody has talked go by limit 5 now.
7. If one is chosen and built: talk replayed through the page's workers and hook is the same message for message.

**Why 6 points is a fair price.** The page alone already draws a line for such an instrument in 48 / 40 / 20 % of the time, because the detector takes it for a voice; the rule makes some of these lines longer, by a few seconds each. It happens only where an instrument, a singing television or an engine is within reach of the microphone and nobody has said a word. Against that stands somebody who hums into a tool for the voice and sees nothing. Music, recorded noises, fans, still rooms and microphones' pauses keep the first plan's 1 point. Somebody else's hum across the room, with nobody else there, is the same sound as the user's own from further away; nothing in the rule can tell them apart, and the page alone draws it in 77 / 55 / 25 % of the time.

**Choice, literally.** Of the settings that hold every limit, the one with the smallest mean of the six shares of limits 1 and 2. Those within .02 of the smallest count as equal, and of them the one with the smallest mean of the points of limits 4 and 5 is taken. If none holds every limit, the page keeps today's rule. There is no second scoring.

Reported, not judged: light hums, those after talk, the turning ones, `plain`, `grows`, each level, somebody else's note, and how often the network's own line is an octave off in soft low hums.
