# Plan: three small rules for the joined page (2026-12-22)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

Written and committed before any candidate below was scored. A check of the joined page (pitch network r2b, 12 ms between values) found three faults whose cause is a rule of the page, not the network.
Everything else fixed in the same round has no constant of its own (words, places, which reason is shown) and is not in this plan.

Material: the development streams of `scripts/voice-rules/sets.py` with their posts from the shipped pitch network (`posts.mjs`): 80 readers (`reading`), 40 people in four voices (`styles`), real and simulated creak (`creak`), one person changing voice
(`same`), two people in turn (`two`), three teachers (`teacher`). Truth: Praat's two methods in agreement (the sets' `.ref`). Women and men are always printed apart and a limit holds for each. The closed sets stay closed.

## 1. Where the pitch line breaks

The graph lifts the pen where two neighbouring points are 9.5 semitones or more apart (`EXCURSION_SEMI`). That was set for one point per 25 ms. The network gives one per 12.5 ms, so the same dive of the line now passes in two steps of half the size and is
stroked: a steep spike down and up around four or five wrong values.

**Rule:** the same slope as before: a break where the step is at least 9.5 semitones x min(1, distance in time / 25 ms), so 4.75 at 12.5 ms. No other candidate. The value itself is never hidden, moved or held.

**Limits.** In `reading` and `styles` at most 2 more breaks a minute of voice than now; of the added breaks at least 90 % where the truth itself does not move by 4.75 semitones in those 12.5 ms (no real voice does; a check that no true glide is torn).
**Reported:** breaks a minute in every set; how many dives (at most 75 ms, 4.75 semitones or more under both sides) are still joined to the line, before and after.

## 2. "Catching up": a reading made mostly from another voice

The resonance row (last 5 s of voice, newest counting most) and "Likely heard as" (last 8 s) go on describing the voice before for seconds after a change. The rule that wanted to *recognise* a new voice failed (voice-switch-2026-12-22.md). This one asks less:
does the pitch the page shows now contradict the pitch of the sound the reading was made from?

**Rule:** the share of the reading's own evidence (its window, its weights) whose pitch lies **N** semitones or more from the current 1.5 s pitch level. While that share is **S** or more, the reading is dim (row) or away (dome) and says that it is catching up. It ends
by itself, when enough of the window is the present voice. Nothing is reset, learned or started again.

**Candidates:** N = 5, 6, 7, 8; S = 0.5, 0.35, 0.25. Windows: the row's 5 s of voice with half-life 2.5 s; the dome's 8 s of time, all alike.

**Limits,** for both windows:

| | at most / at least |
|---|---|
| `reading`: share of voiced time called "catching up" | 2 % |
| `styles` (one voice throughout) | 3 % |
| `creak` (real creak) | 10 % |
| `same`: changes of 9 semitones or more, said within 2 s of the new voice's first sound | 80 % |

**Choice:** among those that keep every limit the one with the most changes said; within 2 points of the best the smaller S (it lasts longer), then the larger N. If none keeps them for both windows, each window is chosen alone; if none keeps them for a window, that
window gets no rule. **Reported:** how long the words stay after a change; `two` and `teacher`; changes of 5 to 9 semitones.

## 3. A quieter voice of the user's own flips between coloured and grey

`ownVoice.js` answers anew at every moment of an utterance, so a user near its limit (8 dB under how softly they usually speak) changes colour several times in one phrase.

**Rule:** once an utterance has counted as the user's for **K** moments (25 ms each) in a row, it stays the user's until a pause of **G** s. A "no" may still become a "yes" in mid-phrase, as now. The safe side is kept: the rule can only refuse less.

**Candidates:** K = 6, 12, 20; G = 0.25 (an utterance's pause now), 0.4. Everything else of `OWN_VOICE` unchanged.

**Limits:** (a) every limit of own-voice-prereg-2026-12-22.md and its amendments that the rule of today keeps on these posts is still kept; the one it misses (another voice at -18 dB after 20 s: worst tenth at most 30 %, today 22 % women, 31 % men) is at most 5 points
worse; (b) in the user's own voice 10, 12, 14 and 16 dB softer after 20 s (`reading`, by calculation) the changes of colour inside a phrase (between two pauses of 0.25 s) are at most half of today's.
**Choice:** among those the fewest changes of colour; within 10 % of the fewest the one that lets less of another voice through at -14 dB. If none: unchanged.

## Results of the first round, and an amendment (same day, committed before the amended rule was scored)

- **Rule 1 failed.** Breaks a minute of voice: `reading` 9.0 -> 11.8 (women), 3.5 -> 9.6 (men), `styles` 17.6 -> 24.8, 6.2 -> 13.5; the limit was 2 more. In `styles` 80 / 76.5 % of the added breaks lay where the truth does not move, the limit was 90 %: a voice's own
  register break is as quick. It is not used.
- **Rule 2:** N = 7, S = 0.5 keeps every limit for both windows and is chosen as planned.
- **Rule 3 failed:** no candidate keeps another voice at -18 dB out (worst tenth 34 % or more for women, today 22 %) and halves the changes of colour. `ownVoice.js` stays as it is.

**Amendment to rule 1.** The fault is a *dive*: down and back up within a moment. So only that is taken off the line: where the line leaves by 4.75 semitones or more and is back by 4.75 or more within 75 ms (up or down, all values between as far away), it breaks at both ends of the
excursion. Its values stay where they are, as a separate speck. It is known only when the line is back, at most 75 ms after its first value. No candidates. **Limits:** in `reading` and `styles` at most 2 more breaks a minute of voice; the truth itself makes the same excursion in at
most 10 % of those where it is known on both sides and inside. If it fails, the line stays as it is.

**Amendment to rule 2** (same day, before it was scored again; a look at the page in the browser showed the two gaps). "The reading's own evidence" was scored as all voice of the pitch line. It is less, and later:

- only voice the reading gets counts: both readings rest on the earlier detector's pitch, which misses much of a creaky voice. After a change from a light voice to a creaky one the row went on describing the light one, and the rule was already content;
- it is as much later as the middle of the piece of sound each value is made from: half of the resonance's 1 s windows (0.5 s), half of the classifier's 0.75 s (0.375 s).

The current level stays the page's. Same candidates, limits and choice.
