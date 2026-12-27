# Plan: two rules for network P1 on the page (2026-12-22)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

Written and committed before any candidate below was scored on the voices named here. The resonance line gets the weights P1 of the study's fourth round, on trial. The attack on them, seen through the page's rules, left two faults that are the page's, not the network's:

1. A held or sung vowel with nothing before it, or after a pause of 1.5 s (the reading then starts afresh), is shown as the user's size: seldom (14 / 11 % of the time), but then mostly wrong. The earlier reader's verdict "held note" caught 9 / 21 % of that time.
2. After a turn of 5 s in another voice, "brighter than your start" stood for 44 to 57 % of the next 5 s in the first voice.

Women / men throughout, a limit holds for each. "%" beside a size = 100 ln of the formant position; one step of P1's scale is 14.5 %. **Of now** as before: the value stands for the voice of this moment.
**The page now** = the constants after the plans of the line and of the row were run again for P1 (they choose by their own rules, before anything here is scored); it stands beside every candidate.

## Voices

| | who | fresh? |
|---|---|---|
| readers | LibriSpeech train-other-500 (CC BY 4.0), five shards of the 64 for the choice (36 / 36 readers), three others for the last look (24 / 24) | yes: not in the network's training (clean-100 and clean-360 only), not among the 40 readers of this part used before, no rule of the page has seen them |
| home recordings | Coswara (Indian Institute of Science, CC BY 4.0), three days of April 2020: healthy people whose three held vowels and slow counting were all marked "excellent" by its makers; 34 / 34 for the choice, 24 / 24 for the last look, drawn by lot | yes: never used in Syrinx |
| guards | `reading`, `styles`, `creak` and `quiet` of the earlier plans | no, used before; they can only forbid |

Real singing on one vowel by people nobody has used was not found under a free licence (all 20 of VocalSet were heard in the attack). So a melody is put on each held vowel of the home recordings (WORLD): an octave up and down in steps, with vibrato. The people for the last look are chosen before anything is scored and their streams are made and heard only when both rules are committed.

An ordinary voice at -30 dBFS over a room at -60, the page's chain as in the earlier plans (resampler, voice detector, pitch network, whose voice, kernel).

## A. No first value from one vowel

**Rule:** after a fresh start (the microphone's, or a pause of 1.5 s or more; only the microphone's, if the row plan's rule for P1 keeps what was heard over a pause) a value is shown only when the sound has been varied enough since then. Once it was, that holds until the next fresh start: who holds a vowel after speaking keeps the reading that speech gave. The measure is made from the network's own input, on the moments that count:
the shape of the spectrum from **f** Hz up (its mean taken out), of that its **K** slowest cosine components, c.

- `var`: their variance since the start, summed; `ratio`: the same divided by the mean of |c|² (0: always the same shape, near 1: no shape stays).
- **Candidates:** f = 400, 500, 700 Hz; K = 2, 3, 4; `var` from 6, 7, 8, 9, 10, 12, 14 on, `ratio` from .20, .25, .30, .35, .40, .45 on; and with each: or after **L** s of voice that counts, L = 6, 10, never. Beside them, to see whether waiting alone would do: a value only after 1, 1.5, 2 or 3 s of voice.

**Known before writing** (used voices: the attack's singers and slides, 80 readers in turns): `var` with f = 500, K = 2 from 8.6 on is reached by 2 % of the singers' streams and no slide, in running speech after .22 s (slowest tenth .7 s); a voice 14 and 18 dB softer reaches it late or never (9 to 40 % within 10 s), `ratio` does (3 to 5 %). As the page waits for .5 s of voice anyway,
**the price I expect is .05 s in the median and .3 s in the slowest tenth.**

**Measured** (streams of 2 s of room noise, then the sound):
- *vowels* (home recordings; each person's three vowels): held; sung; held after 8 s of counting and a pause of 2.5 s. In how many streams is a value of now shown during the vowel for .2 s or more; what share of the vowel's time; how far off it is from the same person's counting.
- *speech*: ten pieces of 5 s of each reader with pauses of 2 to 4 s between them, and the counting of the home recordings: from the first heard sound of a piece to its first value of now; pieces without any.
- *guards*: share of the heard time with a value of now. And *kept*: 8 s of counting, .3 s of silence, the held vowel: the time with a value of now must be the page's now, within 1 point.

**Limits:** (1) the first value of readers and of counting later than now by at most .2 s in the median and .6 s in the slowest tenth; (2) pieces without a value at most 2 points more; (3) guards: at most 2 points of the time lost in each set (`quiet`: 10 and 14 dB; 18 dB is reported); (4) *kept* as above.
**Choice** inside the limits: the smallest share of vowel streams that show a value (mean of the three kinds, the larger of women and men); within 1 point of it the shorter price (median plus slowest tenth, the larger of all groups); then the smaller K, then L = never.
**Good enough** = at most 5 % of the streams of each kind. If the best is worse, it is still taken when it at least halves the page's share, and the note says that the goal is missed.

**Last look** (24 / 24 readers, 24 / 24 home recordings, once): kept if a value shows in at most 5 % of the vowel streams of each kind (or half of the page's now, if that is what the choice reached), and limits (1) and (2) hold.

## B. "brighter / darker than your start"

The rule of the page (`startMark.js`): said from **D** % after **T** s, from **F** % after **S** s; taken back at once on the other side of the start, and under **B** % after **R** s. New: also taken back at once when the value has fallen to the share **H** of the farthest it has been since the word was said; the times for saying it then begin again.

**Candidates:** D = 3, 3.5, 4, 4.5, 5; T = 1, 1.5, 2 s; F = 7, 8, 10; S = .3, .5 s; B = 2, 3, D; R = 0, .5, 1 s; H = none, .4, .5, .6, .7 (every combination: 4,050; the attack's "3.5 to say, 2 to drop" is among them, only as a candidate).

**Measured** on the fresh readers, the start pressed on the page's own way:
- *still*: 90 s unchanged, pressed at 8, 16, 24, 32, 40 s, the next 40 s;
- *steps*: 20 s unchanged, 22 s with the formants exactly 6 or 12 % away (each reader one of each, one up and one down, in turn), 22 s unchanged; pressed at 16 s;
- *turns*: 20 s of the reader, then six turns of 5 s, the first, third and fifth in another voice: the pitch 1.7 times (women: divided by 1.7) and the formants 0, 6 or 12 % away in the same direction; pressed at 16 s.

**Limits,** each against the page now on the same streams, women and men: (1) wrong words in *still* no more; (2) wrong words in the *turns* without a change of the formants at most 1 point more; (3) right words from 3 s after the change to its end no less, after 6 % and after 12 %; (4) at most 3 changes of the words a minute in *still*;
(5) 7 % or more away without the right word, from 1 s after a change of 12 % on: at most 5 % of the time, or no more than now.
**Choice** inside the limits: the smallest share of the first 5 s back in the first voice (*steps* and *turns* of 12 %) in which the old word still stands, the larger of women and men; within 2 points of it the most time with the right words after 6 % (the lower of women and men); within 1 point of that the larger D, then the shorter T, the larger F, no H before a larger one.
**Reported:** the right word at the end of a turn of 6 and 12 % (last 1.2 s); how long the old word stands in seconds; the old rule's numbers on the first plan's voices (`steady`, 33 / 33 readers) with the new one's beside them.
If no candidate is better than the page now by 5 points or more, the page keeps its rule.

**Last look** (24 / 24 readers, once): kept if for women and for men wrong words in *still* are at most 1 point more than the page now, right words at most 2 points less after 6 and after 12 %, and the old word stands shorter.

## After that

The constants of the row that rest on when a first value comes ("cannot be read", "keep talking…", dim) are chosen again by the row plan's own rules with the new reading; the same for the words' neighbours. Nothing is chosen from the last look. What fails is written down as failed.

## Addendum: what step 1 changes (same day, committed before any candidate was scored)

With P1 the row plan's rule 3 names **keeps** (P 1.5 s, N .5 s): after a pause the reading goes on with what it has heard, of which half is forgotten every 2.5 s. So by the words of A only the microphone's start would be a fresh start. But after 7 s of pause the first .5 s of new voice weigh as much as everything before (2.5 s x log2(180 / 25) = 7.1 s), and a vowel is as good as alone again. Therefore, fixed and not a candidate:

- For rule A a pause of 7 s or more is a fresh start too (of the rule only; the reading goes on as rule 3 says).
- A fourth kind of vowel stream, *late*: counting, 10 s of pause, the vowel. *Held*, *sung* and *late* are the three kinds of the choice and of "good enough". *After* (2.5 s of pause), where the reading that speech gave is still there, is only reported, with how far off it is.
- The price is measured as if every piece of a reader began a session (reading and rule both start afresh at each of its pauses): the harder case, and ten pieces a person instead of one.
- **The measure forgets as the reading does** (half every 2.5 s of voice that counts; a constant of the weights). Taken over everything since the start, as A says, speech that follows a vowel held for 12 s would have to go on for many seconds before it counts as varied; a unit test with made-up sound found that. In the first second it makes next to no difference. Reported beside it: the first value of the counting when a held vowel came right before it.
