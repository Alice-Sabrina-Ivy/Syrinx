// resonance-header.mjs — a resonance network as the study exports it -> the app's weight file: the rule of the reading (how the two averages share, when a
// value is shown), which the export keeps in the study's readout.py, goes into the header beside the constants fitted with the weights. The weights are not touched.
//
//   node scripts/net-kernel/resonance-header.mjs --in=<exported .bin> --readout=<the study's readout.py> --out=public/resonance-net/<name>.bin
//
// The name in the header becomes the file's. Prints what src/resonance-net/model.js needs. Fails when the app could not run the result.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readNet } from "../../src/net-kernel/net-kernel.js";
import { checkInput } from "../../src/resonance-net/features.js";
import { readoutOf, scaleOf, STEP_S } from "../../src/resonance-net/readout.js";

/** the rule in readout.py -> { fast, give, all, hide, show } */
export function ruleOf(source) {
  const read = (names) => {
    const m = source.match(new RegExp(`^${names.join(", *")} *= *([^#\\n]+)`, "m")), v = m?.[1].split(",").map(Number);
    if (v?.length !== names.length || !v.every(Number.isFinite)) throw new Error(`readout.py: no line "${names.join(", ")} = ..."`);
    return v;
  };
  const [step] = read(["STEP"]), [fast, give, all] = read(["FAST", "GIVE", "ALL"]), [hide, show] = read(["HIDE", "SHOW"]);
  if (step !== STEP_S) throw new Error(`readout.py: a step of ${step} s, the app has ${STEP_S}`);
  return { fast, give, all, hide, show };
}

/** a weight file with calibration.readout and its new name */
export function withRule(file, rule, name) {
  const b = new Uint8Array(file), v = new DataView(b.buffer, b.byteOffset, 16), at = 16 + v.getUint32(8, true), head = JSON.parse(new TextDecoder().decode(b.subarray(16, at)));
  head.name = name; head.calibration = { ...head.calibration, readout: rule };
  let text = JSON.stringify(head); while (new TextEncoder().encode(text).length % 4) text += " ";
  const h = new TextEncoder().encode(text), out = new Uint8Array(16 + h.length + b.length - at);
  out.set(b.subarray(0, 8)); new DataView(out.buffer).setUint32(8, h.length, true); new DataView(out.buffer).setUint32(12, b.length - at, true); out.set(h, 16); out.set(b.subarray(at), 16 + h.length);
  const net = readNet(out); checkInput(net.head.input, net.head.shape, STEP_S); readoutOf(net.head); scaleOf(net.head);
  return out;
}

if (process.argv[1]?.endsWith("resonance-header.mjs")) {
  const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s)));
  const name = path.basename(arg.out, ".bin"), out = withRule(readFileSync(arg.in), ruleOf(readFileSync(arg.readout, "utf8")), name);
  writeFileSync(arg.out, out);
  console.log(`src/resonance-net/model.js:\n  name: "${name}.bin",\n  bytes: ${out.length},\n  sha256: "${createHash("sha256").update(out).digest("hex")}",`);
}
