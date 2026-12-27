// candidates.mjs — the 25 pre-registered entries of the edge-drop study
// (measurements/resonance-edge-drop-prereg-2026-12-14.md): vtln.js options
// and the cue's edge rule (null = off, the cue before 2026-12-14). Only S0 and
// E80 run on the shipped code: the vtln.js options (F, H, Z, C) were removed
// when E80 shipped, so run.mjs refuses the others — check out 5ddfa5f for them.
const E80 = { windowS: 5, share: 0.8, minBins: 20 };
const F = (floorDb) => ({ floorDb }), H = (floorDb) => ({ floorDb, floorHard: true }), Z = (zCap) => ({ zCap }), C = (frameCap) => ({ frameCap });
const one = (vtln, edgeRule = null) => ({ vtln, edgeRule });
export const CANDIDATES = {
  S0: one({}),
  F30: one(F(30)), F35: one(F(35)), F40: one(F(40)), F45: one(F(45)),
  H35: one(H(35)), H40: one(H(40)),
  "Z2.5": one(Z(2.5)), "Z3.5": one(Z(3.5)), Z5: one(Z(5)),
  C10: one(C(10)), C20: one(C(20)), C40: one(C(40)),
  E80: one({}, E80),
  "F35+C20": one({ ...F(35), ...C(20) }), "F40+C20": one({ ...F(40), ...C(20) }),
  "F35+Z3.5": one({ ...F(35), ...Z(3.5) }), "F40+Z3.5": one({ ...F(40), ...Z(3.5) }),
  "Z3.5+C20": one({ ...Z(3.5), ...C(20) }),
  "F35+E80": one(F(35), E80), "F40+E80": one(F(40), E80),
  "Z3.5+E80": one(Z(3.5), E80), "C20+E80": one(C(20), E80),
  "F40+C20+E80": one({ ...F(40), ...C(20) }, E80), "F40+Z3.5+E80": one({ ...F(40), ...Z(3.5) }, E80),
};
export const needsOldVtln = (name) => Object.keys(CANDIDATES[name].vtln).length > 0;
export const parts = (name) => (name === "S0" ? 0 : name.split("+").length);
