# Pre-registration: on a full computer the voice model rests first (2026-12-23)

Committed before the change below was built or any run of it made. Public audio only.

**What it is about.** While the pitch or the DSP worker is more than 0.25 s behind, the page stops readers the pitch
line can do without, 3 s apart, each for 20 s and longer ([load-control-2026-12-21.md](load-control-2026-12-21.md)).
Today that is the resonance network, then the pitch network. The voice model of the experimental "Likely heard as"
panel is on by default, is among the largest consumers (100-148 ms of CPU per second of sound) and is never stopped.

**Seen before.** One run each way of a fault hunt (build f44dd14): the browser held to one logical processor of a busy
PC for 90 s, women's and then men's speech, not scored apart. With the voice model on, the resonance network stopped
twice and the pitch network three times, and 90.0 % of the drawn points were within 10 % of the truth (n 2,715). With it
switched off in Settings each stopped once and came back after about 30 s: 98.6 % (n 4,410). On two processors nothing
stopped. No number for the change itself.

**The change (one, no free number).** Order: voice model, resonance network, pitch network. The rest of the rule stays
(0.25 s, 3 s apart, 20 s doubling to 160 s, the last one stopped comes back first). Resting, the worker keeps its model
and the newest 0.75 s of sound and computes nothing: neither the classifier nor its speech detector. The panel says
"Paused, device busy".

## Runs

A = the page without the change, B = with it; the same commit otherwise. Chrome with a file as its microphone,
1280 x 800, "Likely heard as" on, all models in the cache, normal priority. Sounds: about a minute of LibriSpeech readers in
a room, repeated: one file of women, one of men, with the pitch known. Always in turn (A B, then B A, ...), because the load
of the PC cannot be held constant; it is reported.

| Part | Processors for the browser | Length after 30 s undisturbed | Runs |
|---|---|---|---|
| 1 | one logical | 90 s, then 60 s with all | 3 A and 3 B per sound |
| 2 | two logical | 60 s | 1 A and 1 B per sound |
| 3 | all | 60 s | 1 A and 1 B per sound |

A run in which the browser fails to start or the sound file ends is repeated. No other run is left out.

**Read.** (1) *Both run:* the share of the time in which the pitch network and the resonance network both work, from
their workers' own words. (2) *Right:* of the points of the pitch line drawn on the screen (a picture every 10 s, of
each only the points between 2 and 12 s old, so none counts twice), those within 10 % of the truth, where the truth has a pitch.
(3) *Covered:* of the 10 ms moments with a true pitch in those stretches, those with a right point within 25 ms.
Points of the three runs together; women and men always apart.

## Limits, each for women and for men

1. One processor: *both run* is at least 10 points higher in B (mean of the runs).
2. One processor: *right* in B is at most 0.5 points lower than in A, and *covered* at most 1 point.
3. Two processors, and all: *both run* at most 2 points lower, *right* at most 0.5 and *covered* at most 1 point lower.
4. All processors: the voice model never rests.

**Rule.** B is taken if every limit holds. If A stops no network on one processor in any run of a sound, that part says
nothing: up to 2 more runs each way, and if it stays so, B is not taken. Otherwise the order stays as it is.

*Reported, no limit:* how often and how long the voice model rests; how long after it goes on the panel shows a
reading; how late the newest point of the line is. **The price** is known beforehand: on a full computer the
panel shows nothing for 20 s and more.

## Second plan, 8:16 PM: the same change on a computer that is really full

Committed before any run of it. **Seen before:** three runs of the first plan, at one logical processor (women A and B,
men A; the fourth, men B, was still running and not looked at): neither network was ever stopped, the voice model never
rested, 99.5-99.7 % of the points were right. The browser had been started with more priority than the other work on
the PC, so one processor was enough for it, and such runs say nothing about the change. The first plan ends here; by
its rule the change is not taken on its runs. No run in which anything was stopped has been seen.

**What is different.** In parts 1 and 2 the browser runs at idle priority, so that every other program goes first (the
fault hunt's browser had shared a PC that was 95-100 % busy). In part 3 it keeps its usual priority. Everything else -
sounds, lengths, number and turn of the runs, what is read - is as above, and so are **the limits and the rule**, word for
word, with this instead of the last clause: if A stops no network on one processor in a run, that run and its B
partner say nothing and are repeated, at most twice per sound; with fewer than two pairs per sound in which A
stopped a network, the change is not taken. All runs are reported, those that say nothing too.
