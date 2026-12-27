# Pre-registration: what stops when the computer is full (2026-12-21)

Committed before any candidate below was built or scored. Public and synthetic audio only.

**Seen before.** The pitch worker's lag guard (`noteLag`, `VAD_MAX_LAG_S` 0.5 s) switched the voice
detector off for the rest of the session in one Chrome run on a full PC (555 ms) and in one Firefox run
after two page freezes of 0.7 s (688 ms). Without the detector noise is no longer hidden, and low
pitches that only it can confirm (`LOW_GUARD`) are lost until the microphone is switched off and on. No
number for any rule below has been computed.

## Part A. The voice detector comes back

"Behind" stays today's estimate: per chunk + the time it took (wall clock) - its own length, never below 0.

**Rule (one design, one free number).**
1. A hop that starts while the worker is more than **LIMIT** behind does without the detector: its sound
   waits (at most the last 4 s, as while the model loads; if more was dropped the model starts from
   empty caches), the pitch is posted at once. The next hop within LIMIT goes on as after loading (at
   most 50 waiting frames a hop).
2. A hop without a score still gets the decision "voice" while the 2 s hangover after the last score
   that said so covers it: no score could change it. Otherwise it carries no decision, as today.
3. If more than half of the last 10 s went without a score (`createOverloadGuard`, its defaults: first
   3 s not counted, judged from 5 s on), the detector pauses: no work at all for 20 s, doubling to 160 s,
   then a fresh detector with the same model. Status "slow", then "ready".

Nothing else changes: model, operating point, frame rule, posted pitch. A session that is never more than
LIMIT behind is bit-identical.

**Candidates:** LIMIT 0.1, 0.25, 0.5 s.

**Replay.** The real pitch worker, today's (base 48c48d8) and each candidate, on a clock of its own: a
chunk is handled when it has come and the one before is done; costs are given, not measured. Costs per
chunk: pitch 0.6 ms, detector 1.0 ms a call + 0.08 ms a frame. Three voices with pauses (women, men),
each scene 120 s, S7 600 s:

| Scene | Load |
|---|---|
| S1 | none |
| S2 | one stop of 0.7 s |
| S3 | eight stops of 0.7 s, 3.7 s apart |
| S4 | one stop of 3 s |
| S5 | one stop of 10 s |
| S6 | full PC: every cost x a log-normal factor (median 2, sigma 1), 2 % of chunks + 30-300 ms |
| S7 | slow device: the detector 15, 24, 30, 60 ms a call |
| S8 | the detector's costs x 40 for 60 s, then normal |
| S9 | the model arrives after 20 s |

*Read:* how late each post is (post minus the end of its chunk): longest, and seconds with posts more than
0.25 s late; share of hops with a decision; after the last stop or load, the time until 95 % of the
following 5 s carry one; decisions that differ from S1's.

**Guards, every scene and voice, against today's rule:** longest lateness at most today's + 25 ms; time
more than 0.25 s late at most today's + 1 % of the scene; no decision that contradicts S1's in rule 2's
hops; S1 and S9 bit-identical to today's; posted pitch the same but for the low pitches rule 2 confirms.
**Bars:** S2-S6: decisions back within 2 s after the last stop, and in S6 on at least 90 % of the hops.
**Choice:** the largest LIMIT that passes every guard and bar. None passes: today's rule stays.

## Part B. The hook stops the optional readers

Fixed, not selected (from the merged plan, `overloadGuard.js` for the pauses):
- Every worker reports once per second of audio the *smallest* value "behind" had in that second.
- Pitch or DSP worker more than **0.25 s** behind for a whole second: the first running reader of the order
  *resonance network, pitch network* stops; the next one not before **3 s** later.
- Each comes back after **20 s**, doubling to 160 s on each repeat, the last one stopped first, one at a
  time, 3 s apart, and only when neither worker was late in the last 3 s.
- The voice detector is not in the order.

**Bars:** no stop in S1-S3 (short stops are not load); in S8 with the pitch part's cost at 30 ms a chunk the
resonance network stops first; every reader runs again after the load.

## Part C. In the browsers

The built app before (48c48d8) and after, Chrome and the separate Firefox, on this PC as full as it is, a
public clip through a replaced microphone, 60 s each: untouched; eight page freezes of 0.7 s; 15 s at idle
priority. *Reported, one run each, no bar:* detector status changes, hops with a decision, lateness of the
posts, stops of the network. **Bar:** at the end of every run of the new build the detector runs or is in
an announced pause.

## Amendment 1 (2026-12-21, before any further number)

**Seen when it was written:** one voice (woman 84) in S1-S5, every rule. In S5 (one stop of 10 s) all three
candidates failed the bar in the same way: the worker had caught up 0.1 s after the stop, but the 400 hops it
had posted without a score counted as "more than half of the last 10 s", and the detector paused for 20 s.
A stop is not the detector's doing.

**Changed, for all candidates alike:** rule 3 counts a hop without a score only while the worker would be
more than LIMIT behind (or the detector is catching up) *if no chunk had ever cost more than 0.25 s*
(`STALL_MS`, as in `net-worker.js`: longer is a stop of the computer). Other hops without a score are left
out of the count. Everything else stays, scenes, guards, bars and choice too.

**Made precise:** "after the last stop" is after its *end* (start + length). S8p, for part B: S8 with the
pitch part at 30 ms a chunk instead of the detector's costs.

## Amendment 2 (2026-12-21, after a review, before any number for what it changes)

**Seen when it was written** (the review's cases, repeated): with the detector at 30 ms a call and 0.3 ms a
chunk spent *outside* the handling of a chunk, amendment 1's rule is 7.3 s late after 10 minutes and still
falling behind, while the worker reports 0.077 s; in Chrome 0.41 s at the start and 0.98 s after 3 minutes.
After a stop in which no sound was recorded (sleep) the worker believes it is behind by the length of the
stop: 10 s, 120 s and for the rest of the run without the detector after stops of 10 s, 2 minutes and 1 hour.
A hop without a decision in sound without a voice is not hidden: single dots. Cause of the first two:
"behind" was added up from handling times, not measured. Nothing below has been run.

**Changed.**
1. **"Behind" is measured:** how long a chunk has waited when its turn comes. The capture writes into every
   chunk when it was sent (`sentAt`, `Date.now()`), for every worker. A chunk without it (tools) has not waited.
   A stuck page or a sleeping computer sends nothing, so they do not count.
2. **Reports** go out once per second of *wall clock* (before: of audio), with the smallest value since the last
   report, that one's own included. So a stop of any length is no load when its sound is worked off within a second.
3. **Rule 3** counts every hop again (amendment 1's exceptions go), but only as much sound as time has passed
   (at most 0.25 s in reserve): 10 s of sound worked off in 0.2 s after a stop count for 0.25 s.
4. **New rule 4:** a hop without a score that the hangover does not cover keeps "no voice" when the last score
   that said so is at most **KEEP** old. The price is the start of a voice hidden for as long while the worker is
   behind.
5. **Pauses** start at 20 s again after 5 minutes without another one (detector, resonance network, the page's
   order). The shipped resonance worker keeps its rule.
6. **A model call that fails** starts the detector afresh; the fourth failure within 60 s ends it (the numbers
   of `net-worker.js`). A model that cannot be loaded stays off until the next start, as before.

**Candidates.** LIMIT 0.1, 0.25, 0.5 s, chosen again, with KEEP 0. Then KEEP 0.05, 0.1, 0.2, 0.3 s at that LIMIT
(it changes no time).

**New scenes** (each S7-like one 600 s):

| Scene | Load |
|---|---|
| S7-40 | the detector 40 ms a call |
| S10 | S7-30, and 0.3 ms a chunk outside its handling |
| S11-10, S11-120 | the computer sleeps 10 s / 120 s inside a chunk: no sound meanwhile |
| S12 | the page is stuck for 3 s: its chunks are sent at once |
| S13 | S7-30, and the model's arrival holds the worker up for 0.4 s |

**Guards.** Those of part A stay (S7-40, S10 to S13 against today's rule too). New, for every S7, S10 and S13
cell: from 5 s after the model's arrival no post later than LIMIT + one call + 25 ms, and the last minute's
median at most 10 ms above that of the minute after the first. S11: 95 % of the hops decided from 1 s after
the stop on, no report above LIMIT from then on. S12: back within 2 s.
**Choice of LIMIT:** as before, the largest that passes everything. A candidate that has failed a cell need not
run the others.
**Choice of KEEP:** the smallest that, in each of S6, S7-30, S7-40 and S8 (voices together, hops while the
detector works), hides at least 90 % of the hops without a decision that S1 calls "no voice", and in each
scene and voice hides at most 0.5 % of the hops S1 calls "voice". None: KEEP 0, and the dots are reported.

**Part B, bars:** as before, and no reader stops in S2 to S5, S11 and S12.

**Part C.** The new build only (the old one's runs stand), Chrome and the separate Firefox, one run each:
untouched, eight freezes, 15 s at idle priority (60 s each), and a detector that takes 30 ms longer a call
(3 minutes). Lateness = arrival of the pitch post at the page minus that of the DSP post of the same chunk, so
no clock enters it. **Bar for the slow detector:** the median of every 10 s from 10 s on at most 0.18 s, and
the last 10 s at most 0.03 s above the second. The other bars stay. Chrome only: the whole browser stopped for
4 s, ten times: in the 2 s before the next stop at least 90 % of the hops decided.

## Amendment 3 (2026-12-21, after seeing KEEP's counts for two of the three voices)

**Seen when it was written:** LIMIT 0.1 s on two voices in all scenes, the third not finished; KEEP's counts for
those two. As amendment 2 stands, **every KEEP fails**: in S8 each hides 0.66 and 0.70 % of the voice hops (limit
0.5 %). In all other scenes it is at most 0.11 %. All but 5 to 7 of those hops lie in the 1.4 s after the
detector's pause ended, in a silence that the full run still bridges with its hangover. The fresh detector has
none, so the *scored* hops between them say "no voice" as well: the kept decision agrees with the detector that
is running, not with one that never paused.

**Changed:** hops in the first 2 s (the hangover) after a pause has ended do not count as "voice hidden". Nothing
else, for every KEEP alike.
**Because this was changed after looking,** the KEEP it chooses must pass the same two limits once on five fresh
streams: two women and two men not used for this yet, and noise without a voice, which the three voices lack
(only the first limit applies there), in S6, S7-30, S7-40 and S8. If it fails, KEEP is 0.
