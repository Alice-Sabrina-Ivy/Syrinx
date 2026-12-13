// traceClock.js — puts the pitch trace's "now" on the clock its points are
// stamped with.
//
// The points carry the DSP worker's `performance.timeOrigin +
// performance.now()` (dsp-worker.js, `absoluteTime`); the trace draws against
// the page's. Chrome samples the wall-minus-monotonic offset behind
// `timeOrigin` separately for every context, when it is created (Blink
// performance.cc, `unix_at_zero_monotonic_`; w3c/hr-time#115 — the spec asks
// for one shared value). On Android the monotonic clock stops while the phone
// sleeps, so workers created at Start Listening after the phone has slept
// since the page loaded stamp their points ahead of the page's clock by the
// whole sleep. Every point then lies in the trace's future, to the right of
// the plot, and is clipped: an empty graph while the readouts work. A freshly
// loaded page (every phone check so far) never shows it.
//
// The offset is constant for a worker's lifetime (both contexts read the same
// monotonic clock). Each analysis message gives one sample of
// `dataTime − pageTimeAtArrival` = offset − delivery delay, and a delay is
// never negative, so the running maximum converges on the offset (to within
// the shortest delivery delay, ~1 ms). Reset whenever the workers are.

export function createTraceClock() {
  let offset = null;
  return {
    reset() { offset = null; },
    // dataTime: the point's stamp; pageTime: the page clock when it arrived.
    note(dataTime, pageTime) {
      const d = dataTime - pageTime;
      if (Number.isFinite(d) && (offset === null || d > offset)) offset = d;
    },
    // ms to add to the page clock to read the data clock (0 until measured).
    offset() { return offset ?? 0; },
  };
}
