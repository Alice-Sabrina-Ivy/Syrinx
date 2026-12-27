# The learned resonance readout without ONNX Runtime (2026-12-21)

The test line's network (T2, 1.1 M weights) runs in ONNX Runtime Web, 120–180 ms of CPU per second of audio. A
prototype outside the repo (one C file, 21 KB of WebAssembly, int8 weights) did the same work in about a tenth of that. This note is the
plan for bringing it in, written before any result of the version in the repo was computed, and then the results.

## 1. Plan (committed before the measurements)

**What changes.** The network runs in the repo's own kernel; the capture-rate filter runs there too; the weight file is checked by size and
sha256; the worker recovers from errors and pauses on a device that is too slow; the own-voice rule compares pitch messages with each
other instead of with the audio clock. Network, features, readout and the own-voice level rule stay as they are.

**A. Values.** The old worker (base commit ba0b1ea, ONNX Runtime) and the new one get the same messages: 40 LibriSpeech dev-clean readers
(20 women, 20 men), 48 s each at 48 kHz, 25 ms chunks, with the posts the real pitch worker made for them. Pass: the posted line differs by at
most 0.01 u anywhere (0 = typical man, 1 = typical woman) in all three speeds, once the own-voice change is taken out (the new worker with
the old rule); and no post has a value in one and none in the other.

**B. Late pitch messages.** The rule: a moment counts as voiced while the newest pitch message is at most 0.15 s of audio past the last voiced one, and
messages still come (the newest at most 1 s old). Before: the last voiced message at most 0.2 s behind the audio. Same 40 readers, pitch messages 0, 100, 150,
200, 300 and 500 ms later than normal. Pass:
1. with normal timing, the share of sure moments (log certainty > −2.5) that count changes by at most 3 points for women and for men;
2. at every delay up to 500 ms that share is at least 90 % of what it is with normal timing;
3. at 500 ms the line (balanced) differs from the line with normal timing by a median of at most 0.03 u;
4. in ten seconds of room noise after speech, no more moments count than 0.7 s.

**C. CPU.** Built app before and after, 60 s of the same public speech in headless Chrome and in a separate Firefox. Pass: the network worker's thread
CPU in Chrome falls to a quarter or less, and no browser posts "slow" or an error. Firefox gives no thread times; its worker's own
busy time is reported.

A failed point is reported as failed.

## 2. Results of the first version (82b81ac)

A review corrected two claims and found more; the version that counts now is in section 6. Same day. The computer was near full load from other work in all timings. Public speech only (LibriSpeech dev-clean, CC BY 4.0).

**A. Values, with the old own-voice rule put back into the new worker (as planned): pass.** This says that the network, the filter and the averages are the same; the worker as shipped
also counts other moments, see section 6. 40 readers, the first 48 s of each, 48,000 posts, 142,224 values. Largest difference between old and new worker: fast 0.0037 u,
balanced 0.0037, steady 0.0036 (women 0.0037, men 0.0030; limit 0.01). No post with a value on one side only. Two posts differ in
`live` (a moment right at the certainty limit).

**B. Late pitch messages: three points pass, one fails at 500 ms.** Sure moments that count, pooled over 20 women and 20 men:

| messages later by | women, new rule | men, new rule | women, old rule | men, old rule | line against normal timing: median, 90 % (u) |
|---|---|---|---|---|---|
| 0 (normal) | 76.3 % | 70.0 % | 75.3 % | 68.8 % | – |
| 100 ms | 96.9 % of normal | 96.8 % | 81.8 % of normal | 80.7 % | 0.003, 0.016 |
| 150 ms | 95.5 % | 95.3 % | **0 %** | **0 %** | 0.004, 0.021 |
| 200 ms | 94.4 % | 93.8 % | not run | not run | 0.005, 0.024 |
| 300 ms | 92.3 % | 91.1 % | 0 % | 0 % | 0.007, 0.029 |
| 500 ms | **89.9 %** | **86.9 %** | not run | not run | 0.008, 0.034 |

1. Normal timing: +1.0 points for women, +1.2 for men (limit 3). Pass.
2. At least 90 % of normal at every delay: **fails at 500 ms** (women 89.9 %, men 86.9 %, worst reader 80 %). On these readers 300 ms still passes; on 40 others (section 4) it
   already fails for men (89.2 %), so 300 ms is the edge. What is lost is
   the start of each stretch of speech: until the first voiced message is there, nothing counts. Nothing was changed after seeing this.
3. Line at 500 ms: median difference 0.008 u, women 0.006, men 0.010 (limit 0.03). Pass.
4. Pink noise at −50 dBFS after 20 s of speech at about −28 dBFS, 8 readers, real pitch worker and voice detector: at most 0.12 s of moments count with normal
   timing, 0.16 s at 500 ms (limit 0.7). Pass. The level rule does most of this; the voicing rule alone would go on for the delay
   plus about 0.2 s (`tests/resonance-net/readout-test.js`).

**C. CPU: pass.** Built app before and after, 60 s of the same speech (one woman, one man), "Likely heard as" off.

| | before | after |
|---|---|---|
| Chrome 159, network worker, thread CPU per second of audio | 173.5 ms | 23.8 ms (0.14 ×, limit 0.25) |
| Chrome 159, main thread + all workers | 567 ms | 406 ms |
| Firefox 162, network worker, its own busy time (median of the posts) | 484 ms | 25 ms |
| Chrome 159, the same measure | 237 ms | 18 ms |
| network file | 4.42 MB | 1.35 MB, and 22 KB of WebAssembly |

The busy times are wall-clock and grow with the load of the computer; the thread times do not. No "slow", no error, no restart in the six
browser runs. The balanced line before against after in the browser (separate live runs, shifted for the start): median difference 0.006 u in Chrome, 0.007 in Firefox (n = 1,250 and
1,216 points). In Firefox with the pitch messages held back by 160 ms the line was visible 37 % of the time before, 97 % after.

**Kernel against the float network** (tests/net-kernel/reference-test.js, three public clips of 5 s): at most 0.004 u on sure moments (n = 670), 0.012 u on any.

**In the built app, Chrome and Firefox:** weight file, kernel or worker script missing: the page says "could not be loaded; reload the page to try again" and the rest
goes on. Mic off and Start again within two seconds: the graph starts empty (before: the old session's line was still there). The second start takes the weight file from the browser's cache.

## 3. Not covered

Phones and Safari. A real device that is too slow (tried with a worker slowed down by hand, Chrome and Firefox). A real sleep of the computer (tried with a jump of the audio clock in Node). A network
from the Hugging Face mirror (`mirrorCommit` is null, nothing is uploaded yet; 2026-12-25: hosted). The network's own quality: unchanged by this.

## 4. Second round: plan (committed before the rule was written or scored)

A review ran part B on 40 other readers (LibriSpeech train-other-500, 20 women, 20 men). There the 90 % mark already fails at 300 ms for men (89.2 %; women 91.5 %;
at 500 ms 84.9 and 87.7 %). It also found the opposite case: when this worker itself runs behind, the messages are ahead of its audio, a new
"no voice" message ends a stretch of speech too early, and 80 to 88 % count at 0.5 to 0.9 s.

**The rule.** Both come from judging a moment by whatever message is newest. Instead, each moment is judged by the messages up to 0.06 s before it (live, on time, the
newest message is 0.055 to 0.075 s behind the audio, in Chrome and in Firefox): it counts when the newest of those is at most 0.15 s past the last voiced one.
If they are not all in yet: a stretch that was still going on counts at once, so the line does not wait; otherwise the moment waits for its messages, up to 1 s, and
is added to the readout afterwards. The level rule sees the same moments in the same order as before.

**Data.** The two sets above (first 48 s each) and one that nobody has used for this rule: the 40 people of EARS reading in their normal voice (for testing only).
The real worker, 25 ms chunks, the real pitch worker's posts. Compared with the rule of 82b81ac ("present").

**Pass**, for women and for men in each of the three sets (share = own-voice moments among the sure ones, log certainty > −2.5):
1. on time the share is within 1 point of the present rule, and the balanced line within a median of 0.01 u of it;
2. messages 100, 150, 200, 300 and 500 ms late: the share is 90 to 110 % of what it is on time;
3. this worker 250, 500 and 900 ms behind its messages: 90 to 110 %;
4. messages held back and delivered together every 0.4 s: 90 to 110 %;
5. at 500 ms late the balanced line differs from the line on time by a median of at most 0.03 u;
6. ten seconds of noise after speech (as B4): at most 0.7 s of moments count, on time and at 500 ms.

## 5. The rule of section 4 fails; second candidate: plan (committed before it was written or scored)

**Result of section 4: fails point 2** at 500 ms on EARS men (111.9 % of the on-time share; limit 110). "Counts at once" lets the pauses in that a late message has not
reported yet. The other points passed, but some of the runs are void: the worker's speed guard paused it because the replay itself got too little processor time.
The runs below use a clock that stands still, so the guard cannot trip.

**Second candidate.** A moment counts when one of the messages from 0.23 to 0.06 s before it is voiced. A yes is final as soon as such a message is there, so the line does
not wait while the speaker goes on (up to 0.17 s of lateness); a no needs all of them, and until then the moment waits, up to 1 s, and is added afterwards. Lateness
then cannot change which moments count, only when. On time the window ends where the rule of 82b81ac ended (0.21 to 0.23 s after the last voiced message).

**Pass:** the six points of section 4 on its three sets, and also on EARS' low and high voices (the same 40 people, not looked at for this rule so far; 30 s each). Messages
100, 200, 300, 500 ms late, this worker 500 and 900 ms behind, and bursts every 0.4 s. The network's outputs are computed once per reader and reused in the other runs.

## 6. Second round: results

**Own voice, second candidate: all six points pass in all ten groups.** Real worker, 20 women and 20 men per set; share of the sure moments that count (dev-clean, train-other-500 and EARS normal:
48 s each; EARS low and high: 30 s).

| set | on time, women / men (rule of 82b81ac) | 100 | 200 | 300 | 500 ms late | bursts | worker 0.5 and 0.9 s behind | line at 500 ms, median (u) |
|---|---|---|---|---|---|---|---|---|
| dev-clean | 76.6 / 70.3 % (76.3 / 70.0) | 100.0 / 100.0 % of on time | 99.9 / 99.9 | 99.7 / 99.7 | 99.3 / 99.4 | 99.5 / 99.6 | 100.0 / 100.0 | 0.016 / 0.016 |
| train-other-500 | 73.1 / 66.6 (72.8 / 66.3) | 100.0 / 100.0 | 99.9 / 99.9 | 99.7 / 99.7 | 99.3 / 99.2 | 99.6 / 99.6 | 100.0 / 100.0 | 0.017 / 0.015 |
| EARS normal | 81.5 / 78.7 (81.0 / 78.3) | 100.0 / 100.0 | 99.9 / 99.9 | 99.6 / 99.6 | 99.3 / 99.1 | 99.5 / 99.4 | 100.0 / 100.0 | 0.017 / 0.018 |
| EARS low | 80.9 / 77.8 (80.3 / 77.3) | 100.0 / 99.9 | 99.8 / 99.7 | 99.5 / 99.4 | 98.8 / 98.7 | 99.1 / 99.2 | 100.0 / 100.0 | 0.018 / 0.021 |
| EARS high | 69.1 / 69.5 (68.5 / 69.0) | 100.0 / 100.0 | 99.8 / 99.8 | 99.4 / 99.4 | 98.7 / 98.9 | 99.1 / 99.2 | 100.0 / 100.0 | 0.016 / 0.018 |

- What is missing to 100 % is the end of each recording: its last messages had not come yet. Worst single reader 97 %.
- On time the balanced line differs from the one of 82b81ac by a median of at most 0.0008 u (limit 0.01).
- The price: with messages 500 ms late the start of a stretch, and speech after more than 0.17 s of lateness, enters that much later, so the line at 500 ms is a little further from the line on time
  than with the first rule (median 0.015 to 0.021 u against 0.008; limit 0.03).
- Noise after speech (8 readers): at most 0.12 s count on time, at most 0.6 s at 500 ms (limit 0.7); the latter is mostly the end of the speech, entering late.
- The first candidate of section 4 again with the clock standing still: EARS at 500 ms 111.3 % (women) and 111.9 % (men). It stays failed.

**Values, old worker (ONNX Runtime) against this one.** 121 public streams, up to 48 s: the 40 dev-clean readers, and 81 the first version was not tried on (train-other-500 soft, steep, noisy,
pitched down, at 8 / 16 / 44.1 / 96 kHz, clipped, with an offset, gated, very quiet; EARS high / low / loud; recordings of voice teachers).
- With the old own-voice rule: dev-clean at most 0.0037 u; the 81 others at most 0.0052 u, except one post of one stream (0.081 u at 0.64 s, "steady"). So: within 0.01 u except in the first moments
  of a session, when next to nothing has been heard and a tiny difference is magnified. n = 124,696 posts, no value on one side only.
- As shipped, with the new own-voice rule: balanced median 0.0014 u, 99 % within 0.021 u, 6 % of the values more than 0.01 u apart; largest 0.41 u. Of the 65 largest differences per
  stream and speed that exceed 0.1 u, 63 lie in the first second.

**Other findings of the review, each fixed with a test that fails without the fix** (22 of 22 fixes taken out one at a time were noticed):
- A wrong copy of the weight file in the browser's HTTP cache survived a reload of the page. It is now fetched once more past that cache. Chrome and Firefox, server with a wrong file, then the right
  one: one reload is enough (before: still wrong after two).
- The capture filter wrote past its output below 16 kHz when given its largest chunk (the app sends smaller ones). Module now 22,215 bytes, rebuilt byte for byte.
- Sizes in a weight file's header were cut to 32 bits; now exact, with upper limits. The header's input must fit the shape and features.js; weights that give no numbers are refused.
- A browser without WebAssembly SIMD says so ("this browser or computer cannot run it") and downloads nothing. A download that never ends fails after 60 s.
- After Mic off and Start the page said "starts with the microphone" until the worker's first word: 0 of 20 restarts now (the review saw 22 of 42).
- A hole in the audio (computer asleep) counts as a pause of that length and ends the network's past.
- Waiting audio is skipped above 5 s instead of 1 s, and said once. A worker blocked for 3 s: nothing is lost in Chrome and Firefox (before: about 3 s of the line in Chrome). Blocked for 8 s: Chrome skips 5.0 s
  and says so; Firefox hands over one chunk at a time and works all of it off. Posts that come all at once are drawn where their sound was.

**CPU, again, 60 s of trace in Chrome 159** (computer at full load): network worker 188.1 ms per second of audio before, 25.1 after (0.13 ×); main thread and workers 581 and 417 ms.
Six live sessions of 60 s: no "slow", no error, no restart of the network. The worker's own busy time (wall clock, median): Chrome 742 before, 24 after; Firefox 162 412 and 33. Balanced line before against after: median 0.007 u in Chrome,
0.006 in Firefox (n = 1,250 each). Firefox with the pitch messages held back by 160 ms: visible 9 % before, 99 % after, and the same 43.6 s of own voice as without the delay.
