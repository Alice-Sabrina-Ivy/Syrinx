// The resonance worker's state-post clock: one post per POST_EVERY_S of
// audio, counted in samples.
//
// Until 2026-12-14 the worker added `chunk.length / sampleRate` to a float
// and posted once the sum reached 0.2 s. Eight 25 ms chunks sum to
// 0.19999999999999998, so it posted on the 9th chunk: every 225 ms, at every
// capture rate (44.1 kHz chunks are 1102 samples), and each post discarded
// the overshoot. Counting samples posts every 8 chunks at 16 / 48 kHz and,
// with the remainder carried, every 200 ms on average at 44.1 kHz.
// measurements/resonance-post-200ms-2026-12-14.md
//
// The worker and every study harness that replays its schedule import this
// module, so they cannot drift apart again. No imports: harnesses load it
// with a plain dynamic import.

export const POST_EVERY_S = 0.2; // of audio (deterministic: the audio clock, not wall time)

export function createPostClock(sampleRate, everyS = POST_EVERY_S) {
  if (!(sampleRate > 0) || !(everyS > 0)) throw new RangeError(`post clock: sampleRate ${sampleRate}, everyS ${everyS}`);
  const interval = Math.max(1, Math.round(everyS * sampleRate)); // 9600 @ 48 kHz, 8820 @ 44.1 kHz
  let acc = 0;
  return {
    interval,
    // Count n samples; true when a post is due. A due post keeps what is
    // left past the whole intervals, so posts stay on the 200 ms grid when a
    // chunk does not divide the interval. At most one post per chunk: a
    // chunk of two or more intervals (>= 400 ms; capture chunks are 5-50 ms)
    // posts once.
    add(n) {
      acc += n;
      if (acc < interval) return false;
      acc %= interval;
      return true;
    },
    // A full interval before the next post (init, and after a forced post).
    reset() { acc = 0; },
    get pending() { return acc; },
  };
}
