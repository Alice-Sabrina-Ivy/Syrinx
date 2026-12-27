# The wait at a fall to half, and candidate 5, in the page (2026-12-23)

Plan of the rule: amendment 14 of [pitch-net-prereg-2026-12-21.md](pitch-net-prereg-2026-12-21.md). This note is about the wiring only: which setting is taken, and what it cures, is measured
elsewhere ([pitch-net-wait-2026-12-23.md](pitch-net-wait-2026-12-23.md): none passes; the page has setting C, the closest, against the plan and on trial). Down to "The other rules" everything ran with setting A (`OCTAVE_WAIT` in `octaveWait.js`), from there with C, always with the network `pitch-c5.bin` (candidate 5, sha256 `7f58a49a...`), on public recordings, sound made from them,
and made-up tones. The page exam and parts A, B, E and G of [pitch-network-live-2026-12-22.md](pitch-network-live-2026-12-22.md) have not been run with these weights.

*(Added 2026-12-24.)* **The wait was switched off later on 2026-12-23** (`OCTAVE_WAIT` was `null`), as the plan says when no setting passes, and on 2026-12-24 the rule and the wiring below were taken out of the code; "the page has setting C" above is about the hours before.

## How it is wired

The rule sits in the pitch worker, between the network and everybody who reads its line (`src/pitch-net/netReader.js`). It keeps undecided values back; what has been said is never changed, so
nothing on the graph is redrawn. The earlier detector's line never passes it.

| reader | while the line waits | afterwards |
|---|---|---|
| graph, the level at each point, "Save last minute" | the line gets no new end; the dot stays where it was, on the piece before if the last one is shorter than 75 ms (`DOT_AFTER_MS`, as without a wait) | the values kept back, each once and where its sound was |
| Hz, note, marker, voiced flags, silence gate, whose voice it is, the resonance network's hint | the last pitch said (`waiting` in the message, `hopValue()`) | |
| steadiness | nothing new | each moment's own pitch, at its time (`waitedHops.js`) |
| recorded frames | recorded at once, held in order by the recorder (`recordQueue.js`) | get their own pitch, keep their own time |

- **Clock:** the rule counts the network's values, 12.5 ms apart, not the page's times, which are up to 2.7 ms uneven behind an audio worklet. So the page says the same as the study's scorer, and the rule's `room` stays 1e-9.
- **The network begins afresh in a wait** (no sound for over a second, a failed step): what was kept back is said as it was heard. **It goes** (switched off, a full computer, the fourth failure, Mic off): what was kept back is dropped,
  .2 s of line at most, and its recorded frames have no pitch.
- **The two readers change hands in a wait:** in time order, nothing twice.

## Checked

| what | result |
|---|---|
| `octave-wait-page-test.js`: the REAL worker, hook and recorder's queue, a made-up network that falls to half for .1 / .3 / .5 / 1 s or for good, changes register, starts again, loses its sound; late messages, Mic off, a softer second person; every scene also without the rule | 84 of 84 |
| the page's reader against the scorer's decided line, 28 streams of practice voice (7.2 min; 14 of women, 14 of men), chunks on time and on a worklet's clock | 34,520 of 34,520 values the same, twice; 57 said an octave higher, none later than .2 s |
| the same through the real worker, from where the network draws | 33,670 of 33,670 |
| the earlier detector, chosen or as the fallback, against the source before (`same-session.mjs`, 44 runs each) | no difference |
| the built page in headless Chrome, 45 s of the practice voice at 44.1 kHz | the page's line is its reader's value for value (1,815 to 1,827 messages a run, 2 to 4 of them in a wait), every pitch is on the graph, unchanged; a separate Firefox at 48 kHz the same. Each at its moment within 15.4 ms (Firefox .5). With both browsers and a scorer running at once that last check failed (60.9 and 26.0 ms, 25 allowed); it was not compared with the page before on an equally full computer |

## A steady fan is drawn as a voice

Candidate 5 decodes without the hum veto, and the voice detector does not hide the network's line. 12 tones each (47 to 300 Hz, 12 partials, 25 s, no voice), through the real worker; share of the time after 5 s with a pitch on the graph:

| | network B, with veto (until now) | candidate 5 |
|---|---|---|
| fan (.2 % wobble, noise 10 dB below) | .8 % (at most 2) | **54.4 %**; 100 % at 87, 143, 150, 180, 230 and 300 Hz |
| mains (no wobble, noise 20 dB below) | .4 % (at most 2) | 4.1 % (49 % at 150 Hz, else 0) |

The voice detector heard no voice in the fans (0 % of the time) and one in 8 % of the mains. Amendment 14, section 7, allows one remedy (the hum lines go to the decoder while the voice detector hears no voice) and makes it a
condition of the test page. It is not built here.

## The other rules on candidate 5's line

The streams of [scripts/voice-rules](../scripts/voice-rules/README.md) (805 streams, 716 min) and the pitch in the posts of [scripts/resonance-line](../scripts/resonance-line/README.md) made again with candidate 5.

| rule | on candidate 5's line |
|---|---|
| whose voice (`OWN_VOICE`, on) | the rule in use misses a limit: another voice 18 dB softer after 20 s of the user gets through in the worst tenth 34.5 / 33.2 % (women / men; network B 22.4 / 31.0; at most 30). Of the plan's 24 rules one keeps every limit, 6 dB, 200 s, 0.1 (7.8 / 11.9 %): **taken**. Its price: [own-voice-2026-12-22.md](own-voice-2026-12-22.md), last section |
| catching up (`CATCHING_UP`, on) | the constants of the page are chosen again |
| the number's restart, the voice jump (off) | again no candidate keeps the false alarms under the limits, without the wait, with A and with C |
| the resonance row: held notes (`now.mjs --rule=held`), dim, cannot be read, needs running speech (`row.mjs`) | all four choose the page's constants again |

The scorers hear what the page's readers hear, waits included (`hopLine()` in `scripts/voice-rules/lib.mjs`; against `netReader.js` and `hopValue()` over 24 streams, 42,345 chunks: no difference with C, none with A).

The wait itself, on the same streams: the line breaks at an octave step 13.6 / 7.4 times a minute in real creak without it, 11.9 / 6.1 with it (6.6 / 9.5 min of voice); 5.3 / 2.9 and 4.7 / 2.4 in read speech (19.0 / 19.7 min).
With setting C, the page's: 12.5 / 6.9 and 4.9 / 2.8. This was seen after the plan was committed and chooses nothing.

## The page exam, with setting C

[scripts/live-check](../scripts/live-check/README.md), the new page against the page before it (network B, no wait, the own-voice rule before), one full run each and two more of the scenes with creak, hum and noise. A new scene, `turns`: a deep doubled
voice turns light and back, 4 times for a woman and 4 for a man, half of the turns inside a word. **28 of 42 goals; the page before 30.** Women / men, full run; the two repeats agree.

| | page before | new page |
|---|---|---|
| deep and doubled, `turns`: right | 97.6 / 95.7 % | 97.3 / 99.5 % |
| ... sudden drops and back, a minute | 0 / 18.8 | **0 / 0** |
| real creak, doubled pulses: right (239 / 191 moments) | 69.9 / 78.0 % | 77.4 / 78.5 % |
| real creak, slow and irregular: right (468 / 513) | 51.7 / 60.8 % | 45.9 / 60.0 % |
| simulated creak, doubled: right (1801 / 1438) | 83.3 / 88.0 % | **71.6** / 87.3 % |
| simulated creak, slow fry: right (1061 / 1125) | 74.8 / 79.3 % | 80.9 / 81.6 % |
| creaky moments an octave low | 5.4 / 2.8 % | **9.8** / 3.0 % |
| ordinary deep; light voice: right | 98.6 / 97.4; 99.4 / 99.5 % | 98.5 / 97.4; 99.1 / 99.5 % |
| the line's tip right after a turn, slowest of 8, three runs | 0.22, 0.40, 0.39 s | 0.19, 0.20, 0.15 s |
| the number right after a turn, middle | 1.04 / 0.71 s | 0.96 / 0.83 s |
| line drawn in hum, s a minute | 0.2 | **7.9** |
| ... in music without singing; in noise | 0; 1.6 | **3.7; 5.5** |

- **Better:** the man's deep doubled voice no longer drops to half. **Worse:** the women's simulated doubled voice. About half of it is one piece that begins an octave low after silence (.5 to .8 s in three runs, before .13 to .15), where a wait cannot help; the rest are pieces of .2 to .3 s. And everything that hums.
- **The line's tip is right within .2 s of a turn, the number is not within .5 s** (0 of 8 on both pages): it is the middle of the last 1.5 s.
- In the light parts of `turns` both pages make short dives the voice did not make (the woman's 91 to 102 jumps a minute, the man's 24 to 36).

**A wait, looked at frame by frame** in the built page (4 waits in two scenes, 3 frames each during the wait and 10 after): the line gets no new end for .13 to .15 s and moves on to the left; then the piece appears at once, where its sound was. Hz, note and marker
go on with the last pitch said. The dot stands on the piece before if the last one had only just begun. Waits are rare with C: 8 in seven scenes of creak and changes, none in `turns`, so what `turns` shows is the network's doing.

**CPU** by thread, ms per second of sound, desktop Chrome with the guess panel on, middle of 3 runs in turn on a busy PC (women's / men's speech): pitch worker 137 / 141 before, 130 / 143 now; main thread 205 / 211 and 197 / 224; single runs differ by up to 60. No difference to be seen.

**Browser checks with C:** the page's line is its reader's, value for value, in Chrome and a separate Firefox (25 of 25 checks each), the resonance row 29 of 29 and 24 of 24. Cue-strip smokes, five sizes in both layouts: all pass but one, which fails on the page before too (360 px wide, meters: the
steadiness button is 42 px wide, 44 asked); two more failed once and passed when repeated (the same check on the landscape rows; the order of the resonance row's states on the desktop rows). Voice gate: 32 of 33 (the detector's catch-up after its model has loaded, 36 and 32 ms, 25 allowed: open since October). Four runs, two of them on the page before, stopped because the page did not come up within
30 s after a second start in the same profile; 30 reloads in a row could not bring it about (longest .4 s). Cause unknown.

## Not measured

Parts A, B, E and G and the long even held notes with candidate 5 (they wait for the hum question); phones.
