// pitchStep.js — how much time one value of a take's pitch stands for. The network draws one every 12.5 ms; the earlier detector, which draws while the
// network is not there (still loading, switched off, not possible on this device), one every 25 ms. Pure.
const FINE_S = 0.0125, COARSE_S = 0.025;

/** pts: [{ t }] in order -> seconds from one value to the next, holes left out */
export function stepOf(pts) {
  let fine = 0, all = 0;
  for (let i = 1; i < pts.length; i++) { const d = pts[i].t - pts[i - 1].t; if (d < 1.5 * COARSE_S) { all++; if (d < 1.5 * FINE_S) fine++; } }
  return 4 * fine >= all ? FINE_S : COARSE_S;
}
