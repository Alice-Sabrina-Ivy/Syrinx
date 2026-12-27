# Plan: the resonance row says only what is true of the sound now (2026-12-23)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

Written and committed before any candidate below was scored. Commit ea9cb21, network P1 on trial. Two independent checks of the built page found, and I have repeated offline:

1. **A value stands at full strength on a sound that says nothing.** Counting, then a slide on /o/: the network gets about 250 units of information a second from the slide and 570,000 from counting; what counting left keeps the reading sure for up to 20 s. In 9 of 12 women and 7 of 12 men (N3: 4 and 2) the value was "of now" for 1 s or more with under 10 % of it from the slide.
2. **Single words with pauses get no value**: after a pause of 1.5 s the page waits for .5 s of voice without a gap; a counted number gives .2 to .45 s. In 15 / 12 of 20 people no value in eight words after 8 s of speech, in 13 / 13 of 20 none in eight words from the start.
3. **"Too quiet to read" or "can't be read right now" at once on a loud new sound after a pause:** the seconds without a value are still those of the sound before it.
4. **"Needs running speech" comes and goes** up to 7 times in one held vowel, and when the vowel ends the row is at full strength again, on that vowel alone.
5. **Going light is called "darker than your start"** for 2.2 s, when the deep voice before it was.

Women / men throughout, a limit holds for each. "%" beside a size = 100 ln of the formant position, one step of the scale 14.5 %. **Of now** as before: the value stands for the voice of this moment. **The page now** = ea9cb21.

## Voices

| | who | |
|---|---|---|
| guards | `reading`, `styles`, `creak`, `quiet`, `turns`, `steady`, `fresh` of the earlier plans | used |
| homes | the 34 / 34 people of Coswara (Indian Institute of Science, CC BY 4.0) of the P1 plan's choice, cut anew (below) | used |
| readers | the 36 / 36 of LibriSpeech train-other-500 (CC BY 4.0) of the P1 plan's choice | used |
| **last look** | 24 / 24 others of each: Coswara days nobody here has opened, drawn by lot among healthy people whose vowels and counting its makers call excellent; train-other-500 readers in no file of this project | **fresh, heard once** |

Streams from the homes, at -30 dBFS over a room at -60; the person's usual place = the median of the values of now while counting without a break:
- *words*: the counted numbers one by one, up to eight; `start`: 1.6 s of silence between them, nothing before; `then`: 8 s of counting and 2 s of silence before them; `other`: as `then`, but the words with every formant exactly 12 % away (Praat), up for one person, down for the next.
- *vowels*: 8 s of counting, .6 s, one vowel for 7 s, .4 s, 4 s of counting. `hold`: held; `slide`: its pitch an octave up and down in 3.5 s (WORLD). Each once as it is and once with every formant 12 % away during the vowel only (up / down in turn). The same for the vowels /a e o/ in turn from person to person.

## A. What is changed without a choice

- **The seconds without a value belong to the present sound:** when no voice has been heard for 1.5 s (`RETURN.awayS`), they start again. So finding 3 cannot happen. Before the first value of a session "keep talking…" may also count the voice heard before a pause.
- **After "needs running speech"** the row is at full strength again only from a moment that counted after that verdict had ended.

## B. A value is of now only if the sound now says something

**Rule:** not only all that is still in the averages must be sure enough, but also what was heard in the last **W** s: (a) *alone*: sqrt(c1 / K) of the information K heard in those W s (weighted as the reading weighs it) is at most **E**; or (b) *share*: K is at least the share **S** of all that the reading rests on. Otherwise the moment is one of a voice without a value: dim after .5 s, "can't be read right now" after the row plan's time.

**Candidates:** W = 1, 1.5, 2, 3 s; E = 1, 1.5, 2, 3, 6 times the network's own limit (5 %); S = 3, 5, 10, 15, 20 %; none.
**Known before writing** (used voices, no candidate scored): in reading aloud the last 2 s alone are at 2 % or better 99 % of the time, in acted voices 98 %; with only noise above 600 Hz 90 to 95 %.

**Limits:** (1) time of now lost in `reading`, `styles`, real and made creak: at most 1 point each; in `quiet`, 10 and 14 dB softer, at most 2; (2) dim for less than 1 s at most 3 times a minute in `reading` (row plan, 1); (3) "cannot read" at most .5 times a minute in `reading` and in `turns` (row plan, 2).
**Choice** inside the limits: the least time at full strength **at the old place** in the vowels that are 12 % away (a value of now nearer the usual place than the new one, from 1 s after the vowel's start on, % of that time; mean of `hold` and `slide`, the larger of women and men); within 2 points of it the least time lost under (1); then (a) before (b), the larger E or smaller S, W nearest 2 s.
**Reported:** the same time in `hold` and `slide` unchanged; light voices (the bench's `light` and `switches`): what is withheld and whether it would have been right.
If the best takes away less than a third of the page's time at the old place, the page stays as it is.

## C. After a pause

**Rule:** after 1.5 s without a moment that counts a value is shown again
- `now`: after .5 s of voice that counts without a gap of .65 s;
- `whole`: after N = 0, .2, .3 s of it, without a gap;
- `adds`: after .5 s, which may add up over several words until a value has been shown;
- `agrees`: as `adds`, or as soon as what was heard since the pause (at least .1 s) is sure enough by itself (its own error, sqrt(c1 / K), within the network's limit) and lies within **G** of the value that would be shown; G = 2, 3, 4, 5, 6, 8 %.

In all but `now` the first .5 s of a session may add up as well. With the rule of B in place.
**Limits:** (1) `turns` with pauses of 1 s and more, as in the row plan's rule 3: in the first 2 s off by at most .2 points more than the page now, in another voice and in the same; first value after at most .7 s (median) and 1.5 s (slowest tenth); (2) words `other`: at the old place at most 15 % of the time of now; (3) limits (2) and (3) of B.
**Choice** inside them: the most time of now inside the words (`start`, `then`, the smaller; of women and men the smaller); within 5 points of it the least time at the old place in `other`; then `whole` before `adds` before `agrees`, the larger N, the smaller G.
**Good enough** = at most one person in ten without any value in `start` and in `then`. If it is missed the best is taken all the same when it halves the page's number, and the note says so.
Then B once more with the choice of C; if B's choice changes, C again, and that stands.

## C2. After a pause, second round (added 2026-12-23, 1:08 AM, after B and C were scored, before any candidate of this section was)

**What is known.** B chose *alone*, W = 1.5 s, E = 1 (time at the old place 45.1 -> 17.7 %); it is in the page for everything below. C chose nothing: limit 2 (words of the other voice at the old place at most 15 % of the time of now) is missed by all 11 candidates and by the page now (43.5 / 25.5 %; with B 25.7 / 11.2). `adds` came nearest (14.3 / 20.6 %; nobody's value in `start` 13 / 8 of 34 / 33 instead of 27 / 19, in `then` 8 / 3 instead of 27 / 21); `agrees` and `whole` 14 to 25 / 21 to 29. The limits stay as they are: a round that follows a failed one must not loosen them.

**Why they miss it.** After 2 s of silence the slow average still holds more than a third of the eight seconds before; a word of .3 s adds little to it. Whatever shows a value earlier shows the old place.

**Rule:** what is heard since the pause is averaged by itself as well, with the same constants and an empty start. As soon as that is sure by the network's own limit, with at least .1 s of voice: within **G** % of the old reading the old one goes on; further away the reading starts with what was heard since the pause, and what was before counts no longer. Until then
- `old`: after .5 s of voice, added up over the words, the old reading is shown;
- `own`: nothing is shown.

**Candidates:** G = 0 (always its own), 3, 4, 5, 6, 8, 10 %, each with `old` and `own`. **Limits and choice:** those of C; for the last tie `old` before `own`, then the larger G. **None inside the limits:** the page keeps its rule after a pause, and the single words go to the user as an open question with these numbers.
B once more with the choice, as planned. The last look's criteria for C hold unchanged.

## D. "Needs running speech"

**Rule:** the words come when the earlier reader's verdict has stood for **I** s, and go when it has been absent for **O** s.
**Candidates:** I = 0, .2, .4, .6; O = 0, .4, .8, 1.2 s. **Limits:** in `reading` and `styles` the words stand at most .5 % of the time; after a vowel the counting gets its first value at full strength at most .3 s later (median) than with 0 and 0.
**Choice:** the fewest stays of less than 1 s of any words of the row during the vowels (from .5 s after the start to the end; unchanged `hold` and `slide`, per vowel, the larger of women and men); within .1 of it the smallest I + O, then the smaller O.

## E. Words that let go of the old side

The shown value waits until both averages agree that something has changed; the fast one alone (half of it from the last .5 s) is there earlier.
**Rule:** "brighter" / "darker than your start" is taken back as soon as the fast average has been at most **B** % from the start on that side, or on the other side of it, for **R** s; then the times for saying it begin again. Beside it all the page's rules as they are.
**Candidates:** B = 0, 1, 2, 3; R = .1, .2, .4, .6, .8 s; none.
**Limits,** on the readers' streams as in the P1 plan, against the page with B to D: (1) wrong words in an unchanged voice no more; (2) in turns of pitch alone at most 1 point more; (3) right words after 6 % and after 12 % at most 1 point less; (4) at most 3 changes of the words a minute; (5) 7 % or more away without the right word at most 5 % of the time, or no more than without the rule.
**Choice:** the shortest time the old word stands in the first 5 s back in the first voice, after 12 % (the larger of women and men); within 2 points of it the most right words after 6 %, then the smaller B, the longer R. Better by less than 5 points: no rule.

## F. The row plan's own rules again

`dim`, `unread`, `step`, `start`, `words`, `talk` by their own commands, limits and rules of choice, in that order, with everything above in place; twice, until nothing moves. E is chosen after them.

## Last look (24 / 24 homes, 24 / 24 readers, once, after a commit with everything fixed)

Kept, each rule for itself, if for women and for men:
- B: time at the old place in the changed vowels at most two thirds of ea9cb21's; at most 1 point less time of now in 90 s of reading;
- C: at most half as many people without a value in `start` and `then` together as with ea9cb21; in `other` at the old place at most 20 % of the time of now;
- D: at most half as many short stays as with 0 and 0;
- E: wrong words in an unchanged voice at most 1 point more than without it, right words at most 2 points less after 6 and 12 %, the old word stands shorter.

What fails is switched off or, where the page before is worse still, kept and said so; nothing is chosen again from it.

## Which pitch line

The resonance network does not hear the pitch line, but three things here do: whether a voice without the detector's decision counts, which moments are somebody else's, and the row's flags beside it. Everything above is therefore scored a second time with the pitch line taken away completely (no pitch in any post) as the widest bound for other pitch weights; nothing is chosen from that.
