// parts-test.js — when a sound may begin whose end is not made yet (src/voice-preview/parts.js): never so early that it runs dry, never later than when all of it is there.
//
// Run: node tests/voice-preview/parts-test.js
import { costOf, waitFor } from "../../src/voice-preview/parts.js";

let failed = 0, passed = 0;
const check = (name, ok, detail = "") => { if (ok) passed++; else failed++; console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${detail !== "" ? ` (${detail})` : ""}`); };
let seed = 1; const chance = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const near = (a, b) => Math.abs(a - b) < 1e-9;

check("nothing left: at once", waitFor([], 3, 0.01) === 0 && waitFor([{ cost: 50, ends: 3 }], 3, 0.01) === 0);
check("one piece left: its time and half as much again, .25 s to spare, less what can be heard until then", near(waitFor([{ cost: 100, ends: 4 }], 0.5, 0.02), 100 * 0.02 * 1.5 + 0.25 - 0.5));
check("... that is there long before it is needed: at once", waitFor([{ cost: 100, ends: 4 }], 3.5, 0.02) === 0);
check("the piece counts that comes latest against its time, not the last one", near(waitFor([{ cost: 100, ends: 1.2 }, { cost: 100, ends: 6 }, { cost: 10, ends: 7 }], 1, 0.02), 200 * 0.02 * 1.5 + 0.25 - 1.2));
check("a piece that ends no part is work all the same", near(waitFor([{ cost: 100, ends: 1 }, { cost: 100, ends: 2 }], 1, 0.02), 200 * 0.02 * 1.5 + 0.25 - 1));
check("the first piece of a stretch is cheaper for its frames than the others", near(costOf(87, true) / 87, 0.684) && near(costOf(48, false), 48) && costOf(10, false) > 10 && costOf(87, true) > costOf(48, false));

// sentences by chance, on devices of every speed: whoever begins at the first moment that may be
let dry = 0, late = 0, sooner = 0, n = 0, uneven = 0;
for (let k = 0; k < 3000; k++) {
  const pace = 0.003 * 2 ** chance(0, 4), pieces = [], jumps = k % 2 ? 1.45 : 1; let ends = 0.5;
  for (let i = 0; i < Math.floor(chance(3, 16)); i++) { if (chance(0, 1) < 0.7) ends += chance(0.1, 1.6); const first = i === 0 || chance(0, 1) < 0.1; pieces.push({ cost: costOf(first ? 87 : Math.round(chance(12, 48)), first), ends }); }
  let t = 0, spent = 0, begins = null; const at = []; // the pace is the first piece's; in every second sentence the later ones take up to 1.45 times as long
  for (const [i, p] of pieces.entries()) { const took = p.cost * pace * (i ? chance(1, jumps) : 1); if (begins === null || begins > t + took) begins = begins !== null && begins <= t + took ? begins : null; t += took; spent += p.cost; at.push(t); const w = waitFor(pieces.slice(i + 1), p.ends, t / spent); const may = t + w, next = i + 1 < pieces.length ? t + pieces[i + 1].cost * pace : Infinity; if (begins === null && may <= next) begins = may; }
  if (begins === null) begins = t; const need = (i) => begins + (i ? pieces[i - 1].ends : 0.5);
  n++; if (pieces.some((p, i) => p.ends > (i ? pieces[i - 1].ends : 0.5) && at[i] > begins && at[i] + 0.03 > need(i))) { dry++; if (k % 2) uneven++; } if (begins > t + 1e-9) late++; if (begins < t - 0.05) sooner++;
}
check("3000 sentences on devices of every speed, half of them with pieces that take up to 1.45 times as long as the first said: never dry", dry === 0, [dry, uneven]);
check("... never later than when all of it is there, mostly sooner", late === 0 && sooner > 0.9 * n, `${sooner} of ${n} sooner`);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
