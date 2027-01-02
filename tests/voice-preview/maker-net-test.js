// maker-net-test.js — the voice maker's runner (src/voice-preview/engine/maker-net.js) and where its file comes from (maker-model.js).
//
// With a little network of the real form (fixtures/maker-tiny.onnx: 12 and 8 channels, weights by chance; scripts/voice-maker/make-test-net.py) in the app's own ONNX Runtime:
// the training's code in torch gave the numbers it must give. Pieces against the whole, only some frames wanted, a newer order in between, wrong sizes, files that are not the one.
// The real file is held against the trained network by scripts/voice-maker/check.py and check.mjs.
//
// Run: node tests/voice-preview/maker-net-test.js
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createMakerNet, factsOf, loadMakerFile, makerModelSource, piecesOf, MAKER_MODEL, LOOK, COND, MAPS, BINS } from "../../src/voice-preview/engine/maker-net.js";
import { localMaker } from "../../src/voice-preview/maker-model.js";

let failed = 0, passed = 0;
function check(name, ok, detail = "") { if (ok) { passed++; console.log(`  ok   ${name}${detail ? ` (${detail})` : ""}`); } else { failed++; console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`); } }
const here = (f) => new URL(`fixtures/${f}`, import.meta.url), ROWS = MAPS * BINS;
/** the numbers make-test-net.py drew, -1..1 */
const chance = (n, s) => { const v = new Float32Array(n); for (let i = 0; i < n; i++) { s = (Math.imul(s, 1103515245) + 12345) | 0; v[i] = (s >>> 8) / 2 ** 23 - 1; } return v; };
const most = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return a.length === b.length ? m : Infinity; };
const why = async (f) => { try { await f(); } catch (e) { return e; } return null; };

const ort = await import("onnxruntime-web/wasm");
ort.env.wasm.numThreads = 1;
const bytes = new Uint8Array(readFileSync(here("maker-tiny.onnx"))), told = JSON.parse(readFileSync(here("maker-tiny.json"), "utf8")), F = told.frames;
const cond = chance(COND * F, 7), maps = chance(ROWS * F, 11), net = await createMakerNet({ bytes, ort });
const NEAR = 2e-5; // of numbers up to 1.5: rounding of 32-bit floats

console.log("1. the numbers");
const whole = await net.run(cond, maps, F, { piece: Infinity });
check("size of the result", whole.length === ROWS * F);
check("in one piece: what torch makes of it", most(Float32Array.from(told.out), whole.filter((_, i) => i % told.every === 0)) < NEAR, `largest difference ${most(Float32Array.from(told.out), whole.filter((_, i) => i % told.every === 0)).toExponential(1)}`);
for (const piece of [undefined, 1, 7, 40, 111]) { const y = await net.run(cond, maps, F, { piece }); check(`${piece ?? "the usual number of"} frames a piece: the same`, most(y, whole) < NEAR, `largest difference ${most(y, whole).toExponential(1)}`); }
for (const n of [1, 5, 39, 40, 41, 96, 135, 136]) { // short recordings, and ends that fall on a piece's edge
  const part = (x, rows) => { const y = new Float32Array(rows * n); for (let r = 0; r < rows; r++) y.set(x.subarray(r * F, r * F + n), r * n); return y; }, c = part(cond, COND), m = part(maps, ROWS);
  const a = await net.run(c, m, n, { piece: Infinity }), b = await net.run(c, m, n), d = most(a, b);
  check(`a recording of ${n} frames`, a.length === ROWS * n && d < NEAR && a.every(Number.isFinite) && a.some((v) => v !== 0));
}
check("no frames: nothing", (await net.run(new Float32Array(0), new Float32Array(0), 0)).length === 0);

console.log("2. only some frames");
for (const wanted of [[[70, 76]], [[0, 3]], [[F - 4, F + 9]], [[-5, 2], [148, 150]], [[10, 12], [60, 61]], [[60, 61], [10, 12]], [[100, 101], [2, 3], [98, 104], [50, 52]], [[60.4, 61.2]]]) {
  let went = 0; const y = await net.run(cond, maps, F, { wanted, piece: 20, onPiece: (done) => { went = done; } });
  let off = 0, zeros = true; for (let r = 0; r < ROWS; r++) for (let i = 0; i < F; i++) { const v = y[r * F + i]; if (wanted.some(([a, b]) => i >= Math.floor(a) && i < Math.ceil(b))) off = Math.max(off, Math.abs(v - whole[r * F + i])); else if (v !== 0 && Math.abs(v - whole[r * F + i]) > NEAR) zeros = false; }
  const need = new Uint8Array(F); for (const [a, b] of wanted) need.fill(1, Math.max(0, Math.floor(a) - LOOK), Math.max(0, Math.ceil(b) + LOOK)); // with their neighbours; a frame that two of them need is gone through once
  check(`frames ${JSON.stringify(wanted)}: the same as in the whole, the others zero or right, none gone through twice`, off < NEAR && zeros && went === need.reduce((s, v) => s + v, 0), `${went} of ${F} frames gone through`);
}
check("nothing wanted: zeros, nothing gone through", (await net.run(cond, maps, F, { wanted: [], onPiece: () => { throw new Error("a piece"); } })).every((v) => v === 0));

console.log("2 b. what is final after every piece");
for (const wanted of [null, [[70, 76]], [[0, 3], [145, 150]], [[-5, 2], [100, 104], [148, 150]], [[10, 12], [60, 61]]]) for (const piece of [7, 48]) {
  const pieces = piecesOf(wanted, F, piece), was = []; let asked = 0; const y = await net.run(cond, maps, F, { wanted, piece, onPiece: (done, all, out, i) => { asked += pieces[i].next - pieces[i].took; if (done === asked) was.push([pieces[i].upTo, out.slice()]); } });
  const right = was.every(([upTo, out]) => { for (let r = 0; r < ROWS; r++) for (let i = 0; i < upTo; i++) if (out[r * F + i] !== y[r * F + i]) return false; return true; }), grows = was.every(([u], i) => !i || u >= was[i - 1][0]), later = wanted && wanted.length > 1 && piece === 7;
  check(`frames ${JSON.stringify(wanted)}, ${piece} a piece: known beforehand which pieces there will be, and nothing before upTo changes any more; at the end that is all`, was.length === pieces.length && right && grows && was.at(-1)[0] === F, `${was.length} pieces, ${was.map(([u]) => u).join(" ")}`);
  if (later && F - wanted.at(-1)[0] < 60 && wanted[0][1] < 10) check("... after a stretch everything up to the next one is final: nothing is wanted there", was.some(([u]) => u === Math.max(0, wanted[1][0])));
}

console.log("3. a newer order");
const said = []; await net.run(cond, maps, F, { piece: 30, onPiece: (done, all) => said.push([done, all]) });
check("progress: rises to all the frames", said.length === Math.ceil((F - LOOK) / 30) && said.every(([d, all], i) => all === F && (!i || d > said[i - 1][0])) && said.at(-1)[0] === F, JSON.stringify(said));
{
  const stop = new AbortController(), c = new MessageChannel(); let pieces = 0; c.port1.onmessage = () => { stop.abort(); c.port1.close(); };
  const e = await why(() => net.run(cond, maps, F, { piece: 10, signal: stop.signal, onPiece: () => { if (++pieces === 2) c.port2.postMessage("another order"); } }));
  check("a message that comes during a run is read between two pieces, and stops it", e?.name === "AbortError" && pieces >= 2 && pieces <= 4, `${pieces} pieces of 12`);
  const early = new AbortController(); early.abort(); let any = false; check("stopped before it began: nothing is worked out", (await why(() => net.run(cond, maps, F, { signal: early.signal, onPiece: () => { any = true; } })))?.name === "AbortError" && !any);
  const late = new AbortController(); check("stopped after the last piece: no result either", (await why(() => net.run(cond, maps, F, { signal: late.signal, onPiece: (d, all) => { if (d === all) late.abort(); } })))?.name === "AbortError");
  check("the next run knows nothing of it", most(await net.run(cond, maps, F), whole) < NEAR);
}

console.log("4. what the file says about itself");
{
  const facts = factsOf(bytes), utf = (s) => [...new TextEncoder().encode(s)], field = (n, body) => [n * 8 + 2, ...(body.length < 128 ? [body.length] : [(body.length & 127) | 128, body.length >> 7]), ...body], pair = (k, v) => field(14, [...field(1, utf(k)), ...field(2, utf(v))]);
  check("form, reach, whether it is told the step, the breath it is ordered", facts.form === "8" && facts.look === String(LOOK) && facts.tell === "1" && net.tell === true && net.fall.length === 8 && net.fall[0] === -9, JSON.stringify(facts));
  const change = (from, to) => { const b = Uint8Array.from(bytes), a = utf(from), at = b.findLastIndex((_, i) => a.every((c, k) => b[i + k] === c)); b.set(utf(to), at); return b; };
  const other = await createMakerNet({ bytes: change("tell\x12\x011", "tell\x12\x010"), ort }); check("the other kind: never told", other.tell === false && other.fall !== null); await other.close();
  const old = await createMakerNet({ bytes: change("fall\x12", "tall\x12").map((c, i, b) => (i > 0 && String.fromCharCode(...b.subarray(i, i + 4)) === "tell" ? 84 : c)), ort }); check("a file from before that says neither: not told, the app's own breath", old.tell === false && old.fall === null); await old.close();
  check("a breath that is no eight numbers is refused", /not a file for this runner/.test((await why(() => createMakerNet({ bytes: change("-9,-8", "-9,x8"), ort })))?.message));
  const made = Uint8Array.from([8, 9, ...field(7, new Array(300).fill(114)), ...pair("tell", "0"), 5 * 8 + 1, 1, 2, 3, 4, 5, 6, 7, 8, ...pair("ä", ""), 41 * 8 % 128 + 128 + 5, 41 * 8 >> 7, 1, 2, 3, 4]);
  check("read past everything else in the file; cut short, it says so", JSON.stringify(factsOf(made)) === '{"tell":"0","ä":""}' && /ends too early/.test((await why(async () => factsOf(made.subarray(0, 200))))?.message));
}

console.log("5. what is not right");
check("sizes that do not fit", /not 149 frames/.test((await why(() => net.run(cond, maps, 149)))?.message));
check("bytes that are no network", (await why(() => createMakerNet({ bytes: new Uint8Array(1000), ort }))) !== null);
await net.close(); await net.close();
check("closed twice, then a run: says so", /closed/.test((await why(() => net.run(cond, maps, F)))?.message));

console.log("6. where the file comes from");
const sha = createHash("sha256").update(bytes).digest("hex"), model = { ...MAKER_MODEL, bytes: bytes.length, sha256: sha, mirrorCommit: null }, mirrored = { ...model, mirror: "someone/something", mirrorCommit: "abc" };
const web = (body, status = 200) => async (u) => { web.asked = u; return new Response(body, { status }); };
check("the file that maker-model.js names: a size, a sha256, a place on the project's account", /^[0-9a-f]{64}$/.test(MAKER_MODEL.sha256) && MAKER_MODEL.bytes > 1e6 && /^Alice-Sabrina-Ivy\/[\w-]+$/.test(MAKER_MODEL.mirror) && /^[\w-]+\.onnx$/.test(MAKER_MODEL.name));
if (MAKER_MODEL.mirrorCommit !== null) check("published: a whole commit, no branch's name", /^[0-9a-f]{40}$/.test(MAKER_MODEL.mirrorCommit) && makerModelSource().base.endsWith(`/resolve/${MAKER_MODEL.mirrorCommit}/`));
else { // nobody who opens the site would have a changed sound: so this fails where a pull request and the deploy are checked, and says why
  check("not published yet: no source, nothing to fetch", makerModelSource() === null);
  if (process.env.GITHUB_ACTIONS) check("the voice maker's file is published", false, "mirrorCommit in src/voice-preview/maker-model.js is null, so Voice Shaper has no changed sound: scripts/voice-maker/README.md, \"Putting it where the app finds it\"");
  else console.log("  NOT PUBLISHED: mirrorCommit in src/voice-preview/maker-model.js is null. On GitHub this test fails until it is there");
}
{
  const own = localMaker({ bytes: 5, sha256: sha }), from = makerModelSource({ model: own, appBaseUrl: "x/" });
  check("one that is tried out on this computer: the app's own folder, whatever is published", from.kind === "app" && from.base === "x/" && own.name === "voice-maker.onnx" && own.bytes === 5 && own.sha256 === sha && makerModelSource({ model: { ...own, mirrorCommit: null } }) === null);
}
check("the mirror at its commit; without one the app's own folder; without that nothing", makerModelSource({ model: mirrored }).base === "https://huggingface.co/someone/something/resolve/abc/" && makerModelSource({ model, appBaseUrl: "x/" }).kind === "app" && makerModelSource({ model }) === null);
for (const [kind, m] of [["app", model], ["mirror", mirrored]]) {
  const source = makerModelSource({ model: m, appBaseUrl: "https://app.example/m/" }), load = (fetchFn, mm = m) => loadMakerFile(source, { fetchFn, cachesApi: null, model: mm });
  check(`${kind}: the file`, most(await load(web(bytes)), bytes) === 0 && web.asked === source.base + m.name);
  const other = Uint8Array.from(bytes); other[500] ^= 1;
  for (const [what, f, mm] of [["a changed byte", web(other)], ["not there", web(null, 404)], ["no net", async () => { throw new TypeError("Failed to fetch"); }], ["another size", web(bytes), { ...m, bytes: bytes.length + 1 }]]) check(`${kind}, ${what}: "unavailable"`, (await why(() => load(f, mm)))?.code === "unavailable");
}
for (const [kind, m] of [["app", model], ["mirror", mirrored]]) { // a server that answers and then stands still, and one that never answers
  const source = makerModelSource({ model: m, appBaseUrl: "https://app.example/m/" }), still = (what) => Promise.race([what, new Promise((ok) => setTimeout(() => ok({ code: "still waiting" }), 3000))]);
  const halfway = async (u, { signal } = {}) => new Response(new ReadableStream({ start(c) { c.enqueue(bytes.subarray(0, 1000)); signal?.addEventListener("abort", () => { halfway.ended = true; c.error(signal.reason); }); } }));
  for (const [what, fetchFn] of [["the download stands still", halfway], ["no answer at all", () => new Promise(() => {})]]) { const e = await still(why(() => loadMakerFile(source, { fetchFn, cachesApi: null, model: m, seconds: 0.1 }))); check(`${kind}, ${what}: "unavailable" after the set time`, e?.code === "unavailable" && /not here after/.test(e.message), e?.message ?? e?.code); }
  check(`${kind}: the download itself is ended too`, halfway.ended === true);
}
check("no source: \"unavailable\"", (await why(() => loadMakerFile(null)))?.code === "unavailable");

console.log("7. the app's file on this disk, if there is one");
const real = ["build", "public"].map((d) => new URL(`../../${d}/models/voice-maker/voice-maker.onnx`, import.meta.url)).find((f) => existsSync(f) && createHash("sha256").update(readFileSync(f)).digest("hex") === MAKER_MODEL.sha256);
if (!real) console.log("  skip: no copy of it in build/ or public/ (scripts/voice-maker/README.md)");
else {
  const b = readFileSync(real), facts = factsOf(b); check("its size is the one that maker-model.js names, and it is told the step, with a breath of its own", b.length === MAKER_MODEL.bytes && facts.tell === "1" && facts.fall?.split(",").length === 8, JSON.stringify(facts));
  const n = await createMakerNet({ bytes: b, ort }), p = await n.run(cond, maps, F), q = await n.run(cond, maps, F, { piece: 33 }); await n.close(); let e = 0, s = 0; for (let i = 0; i < p.length; i++) { e += (p[i] - q[i]) ** 2; s += p[i] ** 2; } check("it runs; pieces give the same", s > 0 && e / s < 1e-10);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
