// readout.js — the learned readout's line: an average of its values weighted by how sure it was, recent
// moments counting more (half-life in seconds). Silence and noise come with next to no certainty; once
// nothing certain is left in the average it stands still instead of drifting.
export const STEP_S = 0.02;
export const HALF_LIVES = Object.freeze({ fast: 0.3, balanced: 0.6, steady: 1.2 });
const HOLD_BELOW = 0.2; // one sure moment weighs ~1.5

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

/**
 * The network follows a change fast but can put a whole voice in the wrong place (a deep voice with bright low formants
 * read halfway to a woman's, 2026-12-16); the shipped line reads other voices too bright or too dark, and is slow. Their errors
 * differ, so the shown value is the network's plus half (share) of a slow average of (shipped - network): half-life halfLifeS of
 * speech, pulled to 0 until priorS of it is in. measurements/resonance-desktop-2026-12-16.md section 6.
 * scripts/resonance/desktop/anchor.py measured it.
 */
export const ANCHOR = Object.freeze({ halfLifeS: 20, priorS: 3, share: 0.5 });
export function createAnchor({ halfLifeS, priorS, share } = ANCHOR) {
  let a = 0, b = 0;
  return {
    /** dt seconds of speech with both values present */
    note(shipped, network, dt) { if (shipped === null || network === null) return; const d = 0.5 ** (dt / halfLifeS); a = a * d + (shipped - network) * dt; b = b * d + dt; },
    offset: () => (share * a) / (b + priorS),
    reset() { a = 0; b = 0; },
  };
}
