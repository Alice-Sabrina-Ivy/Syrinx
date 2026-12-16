// readout.js — the learned readout's line: an average of its values weighted by how sure it was, recent
// moments counting more (half-life in seconds). Silence and noise come with next to no certainty; once
// nothing certain is left in the average it stands still instead of drifting.
export const STEP_S = 0.02;
export const HALF_LIVES = Object.freeze({ fast: 0.3, balanced: 0.6, steady: 1.2 });
const HOLD_BELOW = 0.05;

export function createWeightedReadout(halfLifeS) {
  const d = 0.5 ** (STEP_S / halfLifeS);
  let a = 0, b = 0;
  return {
    add(value, logCertainty) {
      const w = Math.exp(Math.min(8, Math.max(-12, logCertainty)));
      if (b * d + w < HOLD_BELOW && b > 0) return;
      a = a * d + w * value; b = b * d + w;
    },
    value: () => (b >= HOLD_BELOW / 2 ? a / b : null),
  };
}
