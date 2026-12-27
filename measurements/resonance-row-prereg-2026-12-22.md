# Plan: the marker and the words beside the resonance line, after two checks (2026-12-22)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

Written and committed before any candidate below was scored. Commit 90a5737 = "as built" below. Two independent checks found the network's values right and in time, and the words and the marker beside them not:

- the words name the wrong side of the start (8 to 10 s in scenes of 110 s), say "about where you started" for 2 s at 14 to 33 % away, and for about 6 s after the voice is back at its start they still say "brighter";
- "too quiet or unclear to read" stands for 2 s beside a full marker and a running line after a pause;
- "Set start" soon after a change of voice stores a mix of both voices;
- the row turns dim for 0.1 to 0.6 s about ten times a minute in ordinary reading (the page before: 2.6);
- a value of the voice before is drawn for up to a second when another voice begins after a pause; tall strokes at a change; flicker while a video plays;
- on 33 women and 33 men nobody had used, "brighter / darker" is wrong 15.1 / 8.8 % of the time on an unchanged voice. The limit was 10 %, and the first plan's own 80 readers had given 9.1 / 8.5 %.

The network is still the stand-in N3; every constant below is chosen again by the same commands with other weights (`scripts/resonance-line/README.md`). **Known before writing:** the numbers above; that on those same 66 voices 4.5 and 5 % instead of 3.5 % give 6.8 / 3.5 and 4.4 / 2.0 %; that 2 to 4 s after a change the value at the press is a better start (5 to 21 % wrong words) than the mean of 5 s (46 to 89 %).

**Material** (public, development; women and men apart, a limit holds for each): `reading`, `styles`, `creak`, `quiet`, `same`, `two`, `teacher` of the first plan; `steady` = its 80 readers, 90 s unchanged and 48 s with an exact change of 6 or 12 % at 24 s; `fresh` = the 66 readers of the check, 90 s each (now used);
`turns`, new: each of the 80 readers in eleven turns of 7 s from `steady` (unchanged, +12, unchanged, -12, unchanged, unchanged, +12, unchanged, -12, unchanged, unchanged) with pauses of 0.5, 1, 2, 4 and 8 s in turn between them, the order of the pauses shifted from reader to reader; `video`, the check's 20 scenes of a user and a video 10, 14 and 18 dB softer.
**Fresh, for one confirmation at the end:** the 40 readers of LibriSpeech test-clean. No rule of this page was ever scored on them; the study took its place scale partly from them, which no rule below uses.

"%" = 100 ln of the formant position, one step of the scale = 18.0 %. **Of now** = as before: sure, a moment counted within 0.65 s, not old. The line goes on following that. The page is modelled from the posts as the hook makes its flags of them (a pitch holds 0.4 s, the pitch row turns dim 0.65 s later) and is compared with the built page at the end.

## 1. When the marker turns dim

**Rule:** the marker, the words and the button are of one state. They stay at full strength until the last value of now is **G** s old, but never longer than the pitch row beside them (a voice without a pitch, creak, does not end them) and never while the pitch row says "quieter, not counted". Coming back is at once.
**Candidates:** G = 0 (as built), 0.3, 0.5, 0.8, 1.1. **Limits:** (1) dim for less than 1 s between two stretches at full strength: at most 3 times a minute in `reading`; (2) when the voice becomes 14 or 18 dB softer the marker stands for at most 2 s more (median); (3) in creak at most 1 % of the time of now is dim.
**Choice:** the smallest G inside the limits; none, then the one with the fewest short dims that keeps (2) and (3).

## 2. When the row says that it cannot read

**Rule:** only after a voice has been heard for **U** s since the last value of now, and no longer than until the next one. The words say which it is: too quiet, or not to be read right now. Until then the last value stands dim with its words.
**Candidates:** U = 1, 1.5, 2, 3 s. **Limit:** said at most 0.5 times a minute in `reading` and in `turns`. **Choice:** the smallest inside it. **Reported:** how soon it is said in `quiet`, and how often in `styles` and `creak`.

## 3. After a pause

**Rule:** after **P** s without a moment that counts the reading (a) keeps what it has (as built) or (b) starts afresh; and a value is shown again only after **N** s of voice that counts, without a gap of 0.65 s in it.
**Candidates:** P = 1, 1.5, 2, 3 s; (a) with N = 0.3, 0.5; (b) with N = 0, 0.3, 0.5; as built. **Scored** on `turns`, pauses of 1 s and more: the mean distance between the value shown and the true one (the reader's own middle over 90 s, plus the exact change) over the first 2 s from the first heard sound of a turn, where a value is shown; and when the first one is shown.
**Limits:** the first value after at most 0.7 s (median) and 1.5 s (slowest tenth); on turns in the same voice as before the pause at most 0.3 points more distance than as built; in `reading` at most 1 % less time at full strength. **Choice:** the smallest distance on turns in another voice; within 0.2 points of it the fewest changes of strength a minute in the `video` stretches, then the smaller change (a before b, longer P, shorter N).

## 4. A step in the line

**Rule:** where the value moves by **J** steps or more within 0.12 s, the line ends before the move and begins after it, as the pitch line does at a change of register. The values stay as they are.
**Candidates:** J = 0.25, 0.3, 0.4, 0.5, none. **Limit:** at most 0.3 such breaks a minute in `reading`, `styles` and real creak. **Choice:** the smallest J inside it. **Reported:** strokes of 0.4 steps or more that are left in `same`, `teacher` and `turns`.

## 5. The start

**Rule:** the mean of the values of now of the last 5 s, but only of the stretch before the press in which they lie within **C** % of the stretch's own mean, going back from the newest (0.2 s outside it ends the stretch). If that stretch is shorter than **L** s the start goes on taking in values, and is worked out again with each, until it is L s long, at most 5 s after the press; until then the words say "about where you started".
The button works until 5 s after the last value of now.
**Candidates:** C = 3, 4, 5, 6 %; L = 0, 1, 2, 3 s; the mean of 5 s (as built); the value at the press. **Scored** on `steady`: pressed 1, 2, 3, 4 and 6 s after the exact change: distance between the start and the mean of that voice's values from 5 s after the change on. **Limits:** (1) pressed at 8, 16, 24, 32, 40 s of an unchanged voice the distance to the mean of the following 40 s is at most 0.2 points more than as built;
(2) pressed 1, 2 or 3 s before the change, it is at most 0.5 points more than as built from the mean of the voice before the change. **Choice:** the smallest mean distance after a change; within 0.2 points the smaller L, then the larger C.

## 6. The words

With the start of section 5. d = the distance from the start now.

**Rule:** "brighter" / "darker" is said when d has been **D** or more on that side for **T** s, or **F** or more for **S** s. It goes back to "about where you started" at once when d reaches the other side of the start, and when d has been under **B** for **R** s.
**Candidates:** D = 4, 4.5, 5, 5.5, 6 %; T = 1, 1.5, 2 s; F = 7, 8, 10 %, S = 0.3, 0.5 s; B = 2, 3 % and D; R = 0, 0.5, 1 s. As built (3.5 %, 2 s, no F, no way back of its own) beside them.
**Limits:** `steady` and `fresh` each: (1) on an unchanged voice wrong words at most 10 % of the time of now, (2) at most 3 changes of the words a minute; `steady`: (3) after 12 % the right words at least 90 % of the time from 3 s after the change on, (4) from 1 s after the change on, at most 5 % of the time 7 % or more away from the start without the right word;
(5) back in the voice of the start (the changed part, then an unchanged part of the same reader) "about where you started" first after at most 3 s (median) and at least 75 % of the time from 3 s on. **Choice**, as in the first plan: the most time with the right words after 6 % (the lower of women and men); within 2 points of the best the larger D, then the shorter T, then the smaller B, then the larger F.
If nothing keeps all limits: those that keep (1), (2) and (3), the one that misses the others by least, and it is said so.

## 7. Without a number of their own

- A word is never on the other side of the marker (6), and a "cannot read" never beside a value of now (1, 2).
- In a pause the kept value stands still: it is the last one made while a moment counted. (As built it slides back towards the voice before.)
- Where the network is not sure the line ends; it is not drawn on as a flat dim piece. Unsure for less than 0.6 s: it is joined, as over a consonant.
- The start is drawn so that it is seen beside the marker at 4 % too.
- The network's posts carry the capture's clock, as the pitch's do, so that both lines lie right after an audio clock that stood still.
- "brighter" / "darker" stand beside the graph of the tab, not in it.

## Confirmation

Once, with everything above fixed by a commit: the 40 readers of test-clean, 90 s unchanged, and the same person in two voices (22 s, 20 s, 20 s; formants exactly 12 % apart and the pitch 1.8 times, resynthesised, a pause of 0.4 s) with the start set at 20 s. **Kept** = limits (1), (2) of section 6, (1) of section 1; in the second set (3), (5) of section 6; and pressed 2 and 4 s after the first change, wrong words at most 10 % of the rest of that turn.
What fails is written down as failed; nothing is chosen again from it.

## 8. "keep talking…" (added Dec 22, 4:12 PM, after the browser smoke; everything above was fixed and confirmed before)

While there is no value yet, or none for 5 s, the row says "keep talking…" once a voice has been heard for W = 0.5 s. That is a number nobody had chosen, and the first value comes after 0.5 s too: on the 66 readers of `fresh` (seen before this was written) the words stand in 53 of 66 beginnings, in 36 of them for less than 0.1 s.

**Rule:** the words come after **W** s of voice without a value; before that "—" stands.
**Candidates:** W = 0.5, 0.75, 1, 1.5 s.
**Measured** on `reading`, `styles`, `creak` and the turns with pauses, women and men apart: of all values that come after none (the first of a stream, or after 5 s without), in how many the words stood for less than 0.5 s before it (a flash).
**Limit:** a flash in at most 10 %. **Choice:** the smallest W that keeps it; if none does, 1.5 s, the time after which "cannot be read" is said.
