# Pre-registration: the pitch line's tip one hop early (2026-12-15)

Branch `live-timing`. Committed before any result. Public data only. Asked for 2026-12-15 on
the condition that it breaks and degrades nothing, so every bar below except E4 is about that.

**Idea.** The path tracker decides each frame two 25 ms hops late. When all its current states
come from the same state one hop back, that frame's result can no longer change and is known one
hop early. Already seen (the outside review, with its own copy of the tracker): 84 % of voiced
posts, no disagreement in 34,520 checks, before the hum filter, the range limit, the harmonic
guard, the smoothing and the paint gate, which all come later.

**Design (one, fixed).** Nothing that exists is moved.

- *Worker:* the normal post stays as it is. When the next frame's result is fixed it also
  carries `early`: that result after the same checks (hum-filter veto with the lines of this
  moment, range limit, harmonic guard read without changing its count).
- *Page:* after a frame has been handled, the smoothing and the paint gate are asked what the
  next frame would draw with that pitch, on copies. If it would draw, the pitch line gets a
  **tip**: that value, between the newest point and "now". The next frame replaces it with the
  real point. Recording, history, the readouts, the meter, steadiness, resonance and the panel
  never see it.
- No tip for an unvoiced result, while the voice gate hides the pitch, or when a frame went
  without its own post.

**Reference arm (not a candidate):** the tracker with one hop of delay for everything
(`lookback` 1), which saves 25 ms on every frame; shown only for its cost.

**Material.** PTDB-TUG, FDA, vocadito (singing), Hillenbrand; PTDB-TUG over a 120 Hz hum with
harmonics and over a slowly wobbling fan tone, both 10 dB under the speech and starting 8 s into
joined streams (the hum filter switches on and off there); the recorded message schedules of
[live-timing-2026-12-15.md](live-timing-2026-12-15.md) for the page's part.

| | Bar |
|---|---|
| E1 exact | `early` equals the post that comes one hop later: 0 differences on the four corpora; with hum ≤ 0.1 % of early results, each one where the hum filter's lines changed in between |
| E2 nothing else changes | every post without its `early` field, and every painted value, readout, style and recorded value: 0 differences with and without it |
| E3 the tip keeps its word | a tip the next frame does not draw with the same value: ≤ 0.1 % of tips on every corpus and schedule, with hum ≤ 0.5 % |
| E4 worth it | women and men each: ≥ 70 % of painted points were on screen one hop earlier; mean gain ≥ 15 ms |
| E5 no jerkier | the line's tip moves per hop, 99th percentile (semitones): ≤ 1.1 × without it |
| E6 no new false line | no painted point that the version without it would not paint |
| E7 CPU | pitch worker ≤ + 1 ms per audio second (Node); main thread in Chrome ≤ + 5 % |
| E8 looks | no tip: canvas identical to the version before; with tips: checked by eye in screenshots |

Adopted into the branch only if every bar is met. Otherwise it stays out and the note says why.

## Amendment 1 (2026-12-15, after the first replay, before the changed version was run)

Seen so far: E1 met (0 wrong of 39,559 on PTDB-TUG, FDA, vocadito and a sixth of Hillenbrand;
19 of 29,216 with hum, the filter on each time). E2 met (0 of 182,476 posts differ and no
display value). **E4 missed as written:** 52–67 % of the speech's painted points and 13–17 ms,
because a third of them only bridge a gap with the last pitch and have nothing new to show; of
the points with a new detection 84–95 % and 21–24 ms. **E3 missed on some schedules** (up to
0.33 %) and **E5 for PTDB men** (1.12 ×). On speech and singing every tip not kept came from a
next post that reached the page late; on even schedules there was none. Reference arm:
`lookback` 1 everywhere changes the painted points within 5 % by +0.04 to −0.38 points.

**Change.** A frame whose own post has not come after 20 ms, when the post before it already
carried that pitch as `early`, uses it (that post's voice decision, confidence 0.5); the late
post is then dropped. This can also mend A3 of the pitch pairing in Firefox.

- E3 stands as written.
- E2 is judged on frames that did not run into the wait; on those that did, the painted value
  must be the one an on-time post would have given.
- A3 and A1 of [live-timing-prereg-2026-12-15.md](live-timing-prereg-2026-12-15.md) are run
  again with their bars.
- E4's and E5's misses stay misses. The work moves to the branch `early-tip`; whether it joins
  is decided with the result in view.
