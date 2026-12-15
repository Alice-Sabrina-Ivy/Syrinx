# Pre-registration: pitch pairing, resonance evidence, prompt resonance display (2026-12-15)

Branch `live-timing`, from `main` b64ddc2. Committed before any result of a changed
version was computed. Public data only. Work chosen 2026-12-15 from an outside review of
the live pitch and resonance path (its findings 1, 2 and 4; 3 and 5 are not part of this).

Already seen, on `main`: a single pitch post followed by a stalled pitch worker is recorded
as 11 voiced frames; in Node, with both workers on their own threads, every display frame
used the pitch of the chunk before its own (920 of 920 frames; pitch arrived 1.4 ms after
the analysis, median); a 15 s pause put into the start collection of four PTDB-TUG speakers
moved the final start by −0.01 / −0.03 / +0.22 / −0.07 u, and the resume clock never
restarted.

## Part A. Each display frame uses its own chunk's pitch, once

**Now.** The hook keeps the newest pitch post and every DSP analysis frame reads it. A frame
that arrives just before its own pitch uses the previous chunk's; a post can be used again
for up to 250 ms, each time as a fresh detection.

**Design (one, fixed).** The pitch worker's post also carries `triggerTime`, the capture time
of the chunk whose arrival produced it (`contextTime` stays the decoded frame's, two chunks
earlier). Both workers get the same capture time for a chunk, so the main thread pairs on it
(`src/audio/hopPairing.js`, pure):

- an analysis frame is released when the pitch post with its trigger time is there, or after
  **20 ms**; frames leave in order;
- a frame released without its own pitch takes the newest post not used yet (as now); if
  there is none it has no fresh detection: the last confidence still feeds the silence gate
  and the 400 ms hold may bridge it, but it is not recorded as voiced and confirms nothing;
- before the first post, and after **4** frames in a row ran into the wait, frames are not
  held back; waiting resumes after **8** posts in a row came within 20 ms of their frame.

Hints to the DSP, ML and resonance workers, the steadiness window, the warning's pitch and
Voice Shaper's tap are sent on arrival, as now.

**Measurements.**

- *Arrival schedules:* the built app of `main`, desktop Chrome on both capture paths and
  Firefox if it can be driven, three 60 s runs each, logging when each pitch and analysis
  message reaches the page (a wrapper round `window.Worker` that only listens).
- *Replay:* the real workers with the voice gate over PTDB-TUG (180 files) and FDA, then the
  real hook, under pitch-first order, analysis-first, alternating, random delays of 0–15 ms,
  the recorded schedules, one stall of 100 / 200 / 300 ms every 5 s, and a pitch worker that
  is always 60 or 200 ms late.

| | Bar |
|---|---|
| A1 order | pitch-first, analysis-first, alternating and 0–15 ms delays: painted value, readout, style and recorded value the same on every hop (0 differences) |
| A2 age | recorded schedules: median age of the pitch evidence when its frame is handled ≥ 15 ms lower than now on every schedule where frames now use the previous chunk's pitch; 95th percentile ≤ now + 2 ms |
| A3 accuracy | recorded schedules, women and men: frames painted within 5 % of the reference ≥ now − 0.1 points; painted where the reference is unvoiced ≤ now + 0.1 points |
| A4 stalls | frames recorded as voiced without a new post: 0 (now: up to 11 a stall); painted within 5 % ≥ now − 0.5 points |
| A5 slow worker | always 60 / 200 ms late: painted frames ≥ now − 0.5 %; no frame waits once the rule has given up |
| A6 waits | frames that run into the 20 ms wait in the recorded schedules: reported, ≤ 1 % |
| A7 tests | one post cannot confirm an onset or record two voiced frames; three separate posts of the same Hz can; every existing test passes |

## Part B. Silence is not resonance evidence

**Now.** vtln gives a bin every 150 ms, empty in silence. An admitted empty bin still
restarts the "10 s without speech" clock, so the column never returns to "settling", and adds
another copy of the old readout to the samples whose median becomes "your start".

**Design.** Only bins with evidence restart the clock and add a start sample. Voiced-time
accounting, the readouts and the moment the start is complete are unchanged. The clock is
also read when a state is posted: after ≥ 10 s without evidence `sinceResumeS` is 0 at once,
not from the next valued bin on. Candidates for "evidence":

- **K** the bin's value entered the readout (after the edge rule),
- **F** the bin has a value,
- **V** the bin added voiced time.

**Harness.** The real resonance worker, fed the real pitch worker's posts with the voice
gate; all candidates and the current rule (S0) run side by side on the same calls.

**Dev:** the 40 LibriSpeech test-clean readers (already used, fine for choosing), the first
≥ 100 s each. **Confirmation, once:** the 10 women and 10 men with the lowest ids who have
≥ 100 s in shards 0000 and 0020 of LibriSpeech train-other-500 (a set never used here).
Conditions: as read; a pause of 6, 15 or 30 s put in at a natural gap when a quarter, half or
three quarters of the start is collected (digital silence, and −60 dBFS noise for the 15 s
one), with unvoiced hints; the same readers as a very soft voice over room noise
(the soft-voice study's `steep12`), as read.

Bars, women and men separately unless stated:

| | Bar |
|---|---|
| B1 start | change of the final start by a pause: median ≤ 0.01 u, 95th percentile ≤ 0.05 u, largest ≤ 0.10 u |
| B2 settling | after 15 and 30 s pauses the first post with voice again says "settling" in every case and "live" only after ≥ 2 s of new voiced time; after 6 s never |
| B3 start quality | as read: \|start − long-run value\| 90th percentile ≤ S0 + 0.05 u; false "brighter / darker" ≤ S0 + 2 points; first start word ≤ S0 + 0.3 s; start complete ≤ S0 + 0.5 s (medians) |
| B4 rest | every other posted field identical to S0 on every post |
| B5 no new "settling" | as read ≤ 0.5 % of posts more than S0; soft voice in noise ≤ 2 % |
| B6 warning | the pitch-only warning, replayed as in [resonance-post-200ms-2026-12-14.md](resonance-post-200ms-2026-12-14.md) §5 with the same bars (hits within 10 s \|Δ\| ≤ 0.03 for each base sex; false alarms \|Δ\| ≤ 0.3 points; no reader above 5 %, or above S0 if S0 is already above) |

**Choice:** of the candidates that pass B1–B5 on dev, the lowest 95th percentile in B1; within
0.005 u, K before F before V. B6 and the confirmation are run for the chosen one only. If none
passes, nothing is adopted without a decision.

## Part C. A new resonance reading is shown when it arrives

**Now.** The worker posts every 200 ms; the cue strip and the resonance graph look every
250 ms, so a reading waits about 125 ms on average.

**Design (one, fixed).** The hook tells subscribers when a resonance state arrives or is
cleared. The cue strip then updates the value, header and start ring (at most once per
animation frame); the graph adds a point. The 250 ms tick stays as it is for the hold, the
trails, the screen-reader text and as the fallback in a hidden page. Worker messages and the
warning's inputs are untouched.

| | Bar |
|---|---|
| C1 delay | built app, desktop Chrome: from the state's arrival to the page showing it, median ≤ 25 ms, 95th percentile ≤ 50 ms |
| C2 CPU | main thread, panel off: ≤ now + 5 % (three alternating pairs) |
| C3 unchanged | the hold, trails and screen-reader text see the same ticks and inputs as before |
| C4 no stale reading | stop, overload and error clear the column without waiting for the tick |
| C5 graph | pitch-trace redraws a second and their 99th percentile gap within run-to-run spread |

## All parts

`npm run lint`, `npm run test:unit`, `npm run test:resonance-lab`, `npm run build`, the cue
strip smoke on phone and desktop. Phone timing and CPU need the phone and are reported as not
measured unless it is connected. A missed bar is reported as missed.
