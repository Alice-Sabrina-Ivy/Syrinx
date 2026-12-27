// The committed kernel modules are the recorded builds of the committed sources (CI has no compiler: a source changed without
// `node scripts/net-kernel/build.mjs --ship` fails here), and BUILD.json names no local path.
import { FLAGS, MODULES, PINS, sourceSha256 } from "../../scripts/net-kernel/build.mjs";
import { createHash } from "node:crypto";
import path from "node:path";
import { file, makeChecker, REPO } from "./net-test-lib.js";
const T = makeChecker(), text = new TextDecoder().decode(file("src/net-kernel/BUILD.json")), info = JSON.parse(text);
T.check("pins as in build.mjs", JSON.stringify(info.pins) === JSON.stringify(PINS));
T.check("no local path", !/\b[A-Za-z]:[\\/]|\/(home|Users)\//.test(text));
T.check("the modules of build.mjs, no others", Object.keys(info.modules).join() === Object.keys(MODULES).join(), Object.keys(info.modules).join());
for (const [name, sources] of Object.entries(MODULES)) {
  const m = info.modules[name], wasm = file(`src/net-kernel/${name}`);
  T.check(`${name}: size and sha256 as recorded`, wasm.length === m.wasm.raw && createHash("sha256").update(wasm).digest("hex") === m.wasm.sha256, `${wasm.length} B`);
  for (const f of sources) T.check(`${name}: ${f} unchanged since the build`, sourceSha256(path.join(REPO, "scripts/net-kernel", f)) === m.sources[f]);
  T.check(`${name}: flags as in build.mjs`, FLAGS.every((f) => m.command.includes(f)));
  const module = new WebAssembly.Module(wasm);
  T.check(`${name}: imports nothing`, WebAssembly.Module.imports(module).length === 0);
  T.check(`${name}: exports as recorded`, JSON.stringify(WebAssembly.Module.exports(module).map((e) => e.name).sort()) === JSON.stringify(m.exports));
}
T.done();
