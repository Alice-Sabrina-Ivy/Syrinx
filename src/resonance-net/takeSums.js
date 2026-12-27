// takeSums.js — one resonance reading for a whole take: what the network said from its first voiced moment to its last, each moment weighed by how much
// it told, nothing fading. Pure. Same constants as the live reading (readout.js), which shows the voice of now and is of no use for "this sentence
// against that one". measurements/training-take-reading-2026-12-27.md
import { STEP_S } from "./readout.js";

/** keepS: so far back a take can still be asked for; lagS: the network says a moment's value a little after it. */
export const TAKE_SUMS = Object.freeze({ keepS: 90, lagS: 0.06 });

/** constants: readout.js readoutOf(head) */
export function createTakeSums({ gain, c, ranges }, { keepS, lagS } = TAKE_SUMS) {
  const size = Math.ceil(keepS / STEP_S), at = new Float64Array(size).fill(-Infinity), X = new Float64Array(size), W = new Float64Array(size), B = new Float64Array(size); let n = 0;
  const within = (x, k) => Math.min(ranges[k][1], Math.max(ranges[k][0], x));
  return {
    /** One moment ending at t (s, audio clock) with the network's three answers. Every one, whoever speaks: a take is the user's turn. */
    step(t, [v, la, lb]) { const i = n++ % size; at[i] = t; X[i] = gain * within(v, 0); W[i] = Math.exp(within(la, 1)); B[i] = Math.exp(within(lb, 2)); },
    /** from, to: the take's first and last voiced moment (s, audio clock). value: ln, as the live reading's; error: its stated one; told: 1 / ln^2. null: nothing heard, or gone. */
    between(from, to) {
      let K = 0, A = 0, b = 0, steps = 0;
      for (let i = 0; i < Math.min(n, size); i++) if (at[i] > from + 1e-9 && at[i] <= to + lagS + 1e-9) { K += W[i]; A += W[i] * X[i]; b += W[i] * B[i]; steps++; }
      return K > 0 ? { value: A / K, error: Math.sqrt(c[0] / K + (c[1] * b) / K), told: K, seconds: steps * STEP_S } : null;
    },
    /** another audio clock */
    clear() { at.fill(-Infinity); n = 0; },
  };
}
