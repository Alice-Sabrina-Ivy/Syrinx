// build.mjs — reproducible WebAssembly builds of the app's own small networks: net.c (resonance) and pitch.c (pitch), a module each. What both
// need is in kernel.h and fir.h.
//
//   node scripts/net-kernel/build.mjs [--install] [--zig=<zig executable>] [--ship | --check-shipped]
//
//   --install        fetch the pinned compiler wheel from PyPI (~100 MB), check its sha256 and unpack it into
//                    build/net-kernel/zig (gitignored); later runs find it there
//   --zig=<path>     use this zig instead (it must be the pinned version; on Windows x64 also the pinned bytes)
//   (nothing)        build into build/net-kernel/ and print sizes and sha256
//   --ship           also write src/net-kernel/*.wasm and BUILD.json (pins, command lines, sha256 of the sources and the modules)
//   --check-shipped  build from an empty compiler cache, from a copy of the sources in another folder, and require the committed
//                    modules byte for byte (exit 1 otherwise); writes nothing in the repository's tracked files
//
// The compiler is only a tool: the sources use no library (-nostdlib), so nothing of it ends up in the modules. CI does not build;
// tests/net-kernel/build-test.js checks the committed modules and sources against BUILD.json. Byte-identity has been shown on Windows x64.
// Importing this file runs nothing.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, "../.."), WORK = path.join(REPO, "build", "net-kernel");
export const SHIP_DIR = path.join(REPO, "src", "net-kernel");
const SHARED = ["kernel.h", "gelu.h", "fir.h"];
/** module -> its sources, the one to compile first */
export const MODULES = { "net.wasm": ["net.c", ...SHARED], "pitch.wasm": ["pitch.c", ...SHARED, "path.h"] };

export const PINS = {
  compiler: "zig 0.17.1 (its clang and wasm-ld)",
  zig: "0.17.1",
  wheel: {
    project: "https://pypi.org/project/ziglang/0.17.1/",
    // file name and sha256 as PyPI lists them, by Node's platform-arch
    files: {
      "win32-x64": ["ziglang-0.17.1-py3-none-win_amd64.whl", "69c3dfc3aff6a297ec4017aa904782c0e450eb988982d7f675d83edce27526fb"],
      "linux-x64": ["ziglang-0.17.1-py3-none-manylinux_2_12_x86_64.manylinux2010_x86_64.musllinux_1_1_x86_64.whl", "ea6cc5d87b033cf0aedfbc8f9549a908cae6c50ac31f1698188fa48a74524b54"],
      "darwin-arm64": ["ziglang-0.17.1-py3-none-macosx_13_0_arm64.whl", "09953b6af7f64168b915180a42774f520f92d86ef6331b28e33915c7e1f0bb23"],
    },
  },
  // zig.exe inside the win_amd64 wheel: --zig= is checked against it too
  zigExeSha256: { "win32-x64": "8d6f248cdb0fc2ecd5e17c5282ef3f8a4b614beac12e6d27d12462cde59fe56b" },
};
export const FLAGS = ["cc", "-target", "wasm32-freestanding", "-mcpu=generic+simd128+sign_ext+nontrapping_fptoint+bulk_memory", "-O3", "-fno-builtin", "-Wall", "-Werror", "-nostdlib", "-Wl,--no-entry", "-Wl,-z,stack-size=65536", "-s"];

const args = process.argv.slice(2), flag = (n) => args.includes(`--${n}`), opt = (n) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const PLATFORM = `${process.platform}-${process.arch}`, EXE = process.platform === "win32" ? "zig.exe" : "zig";
const sha256 = (b) => createHash("sha256").update(b).digest("hex");
/** Sources are hashed with LF line ends: a Windows checkout may have CRLF, and the module does not depend on it. */
export const sourceSha256 = (file) => sha256(Buffer.from(readFileSync(file, "utf8").replace(/\r\n/g, "\n")));

function run(cmd, argv, o = {}) {
  const r = spawnSync(cmd, argv, { encoding: "utf8", maxBuffer: 1 << 26, ...o });
  if (r.error || r.status !== 0) throw new Error(`${path.basename(cmd)} ${argv.join(" ")} failed (${r.error?.message ?? r.status})\n${r.stdout ?? ""}${r.stderr ?? ""}`);
  return r.stdout.trim();
}

async function install() {
  const [name, want] = PINS.wheel.files[PLATFORM] ?? [];
  if (!name) throw new Error(`no pinned compiler for ${PLATFORM}; pass --zig=<zig ${PINS.zig}>`);
  const list = await (await fetch(`https://pypi.org/pypi/ziglang/${PINS.zig}/json`)).json();
  const url = list.urls.find((u) => u.filename === name)?.url;
  if (!url) throw new Error(`PyPI does not list ${name}`);
  const bytes = Buffer.from(await (await fetch(url)).arrayBuffer()), got = sha256(bytes);
  if (got !== want) throw new Error(`${name}: sha256 ${got}, expected ${want}`);
  const dir = path.join(WORK, "zig");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(WORK, name), bytes);
  run(process.platform === "win32" ? "python" : "python3", ["-I", "-m", "zipfile", "-e", path.join(WORK, name), dir]);
  if (process.platform !== "win32") run("chmod", ["+x", path.join(dir, "ziglang", EXE)]);
  rmSync(path.join(WORK, name));
  console.log(`installed ${name}`);
}

function findZig() {
  const zig = opt("zig") ?? path.join(WORK, "zig", "ziglang", EXE);
  if (!existsSync(zig)) throw new Error("no compiler: run with --install, or pass --zig=<path>");
  const v = run(zig, ["version"]), want = PINS.zigExeSha256[PLATFORM];
  if (v !== PINS.zig) throw new Error(`zig ${v}, expected ${PINS.zig}`);
  if (want && sha256(readFileSync(zig)) !== want) throw new Error("this zig is not the one in the pinned wheel");
  return zig;
}

const command = (name) => [...FLAGS, "-o", name, MODULES[name][0]];

/** a module's sources copied to `dir`, compiled there with a compiler cache of its own -> the module's bytes */
function build(zig, dir, name) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const f of MODULES[name]) writeFileSync(path.join(dir, f), readFileSync(path.join(HERE, f)));
  const cache = path.join(dir, "cache");
  run(zig, command(name), { cwd: dir, env: { ...process.env, ZIG_LOCAL_CACHE_DIR: cache, ZIG_GLOBAL_CACHE_DIR: cache } });
  const wasm = readFileSync(path.join(dir, name));
  if (!WebAssembly.validate(wasm)) throw new Error(`${name} does not validate`);
  rmSync(cache, { recursive: true, force: true });
  console.log(`${name} ${wasm.length} B (gzip ${gzipSync(wasm, { level: 9 }).length}) sha256 ${sha256(wasm)}`);
  return wasm;
}

async function main() {
  if (flag("install")) await install();
  const zig = findZig(), names = Object.keys(MODULES);
  if (flag("check-shipped")) {
    for (const name of names) {
      const same = build(zig, path.join(WORK, "check", "elsewhere"), name).equals(readFileSync(path.join(SHIP_DIR, name)));
      console.log(`${same ? "byte-identical to" : "DIFFERENT from"} src/net-kernel/${name}`);
      if (!same) process.exitCode = 1;
    }
    rmSync(path.join(WORK, "check"), { recursive: true, force: true });
    return;
  }
  const built = names.map((name) => [name, build(zig, path.join(WORK, "out", name.replace(/\.wasm$/, "")), name)]);
  if (!flag("ship")) return;
  mkdirSync(SHIP_DIR, { recursive: true });
  for (const [name, wasm] of built) writeFileSync(path.join(SHIP_DIR, name), wasm);
  const info = {
    note: "Built by scripts/net-kernel/build.mjs --ship; rebuild and compare with --check-shipped. Byte-identity shown on Windows x64.",
    pins: PINS,
    modules: Object.fromEntries(built.map(([name, wasm]) => [name, {
      command: ["zig", ...command(name)].join(" "),
      sources: Object.fromEntries(MODULES[name].map((f) => [f, sourceSha256(path.join(HERE, f))])),
      exports: WebAssembly.Module.exports(new WebAssembly.Module(wasm)).map((e) => e.name).sort(),
      wasm: { sha256: sha256(wasm), raw: wasm.length, gzip9: gzipSync(wasm, { level: 9 }).length },
    }])),
  };
  writeFileSync(path.join(SHIP_DIR, "BUILD.json"), JSON.stringify(info, null, 1) + "\n");
  console.log("shipped to src/net-kernel/");
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
