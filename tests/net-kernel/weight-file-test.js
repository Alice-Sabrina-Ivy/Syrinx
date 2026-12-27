// What the app says to a weight file that is damaged or does not fit the kernel (src/net-kernel/net-kernel.js), and where weight files come
// from (net-files.js): pinned size and sha256, a cache of its own, the app's copy until the mirror is named.
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { createNet, dataBytes, loadKernel, readNet } from "../../src/net-kernel/net-kernel.js";
import { loadNetFile, netFileUrl, NET_CACHE_PREFIX } from "../../src/net-kernel/net-files.js";
import { MODEL_CACHE_NAME } from "../../src/ml/speech-detector.js";
import { FIRERED_CACHE_PREFIX } from "../../src/dsp/firered-vad.js";
import { checkInput, INPUT } from "../../src/resonance-net/features.js";
import { readoutOf, scaleOf, STEP_S } from "../../src/resonance-net/readout.js";
import { ruleOf, withRule } from "../../scripts/net-kernel/resonance-header.mjs";
import { PITCH_NET } from "../../src/pitch-net/model.js";
import { RESONANCE_NET } from "../../src/resonance-net/model.js";
import { CALIBRATION, file, kernel, makeChecker, randomNet, REPO, resonanceNet, thrown, weightFile } from "./net-test-lib.js";
const T = makeChecker(), module = await kernel(), sha = (b) => createHash("sha256").update(b).digest("hex");
const shape = { bins: 64, channels: 2, stem: [8, 16, 8], d: 48, dil: [1, 3], outputs: 5 }, { data, file: good } = randomNet(shape, 5);

console.log("damaged files");
const says = (name, f, words) => { const m = thrown(f); T.check(name, m !== null && words.test(m), m ?? "accepted"); };
T.check("a good one is read", readNet(good).data.length === dataBytes(shape) && createNet(module, readNet(good)).step(new Float32Array(128), new Float32Array(128)).length === 5);
T.check("... from an ArrayBuffer and from the middle of another one", readNet(good.slice().buffer).data.length === data.length && readNet(new Uint8Array([9, 9, 9, ...good]).subarray(3)).data.length === data.length);
says("an HTML page instead", () => readNet(new TextEncoder().encode("<!doctype html><title>404</title>")), /not a SYXNET01 file/);
says("nothing", () => readNet(new Uint8Array(0)), /not a SYXNET01 file/);
says("cut short", () => readNet(good.subarray(0, good.length - 100)), /bytes, its header says/);
says("something behind it", () => readNet(new Uint8Array([...good, 0, 0, 0, 0])), /bytes, its header says/);
says("header not JSON", () => { const b = good.slice(); b[17] = 1; readNet(b); }, /unreadable header/);
console.log("headers that do not fit");
const H = (o) => () => readNet(weightFile({ shape: { ...shape, ...o } }, data));
says("no shape", () => readNet(weightFile({}, data)), /no shape/);
for (const h of [null, 5, "x", []]) says(`the header is ${JSON.stringify(h)}`, () => readNet(weightFile(h, data)), /no shape/);
for (const big of [{ bins: 65536, channels: 1, stem: [8, 8, 8], d: 65536, dil: [1], outputs: 1 }, { bins: 8, channels: 1, stem: [8, 8, 8], d: 46352, dil: [1], outputs: 1 }])
  says(`a size beyond 32 bits: ${JSON.stringify(big)}`, () => readNet(weightFile({ shape: big }, new Uint8Array(Math.min(4e6, Math.max(64, dataBytes(big)))))), /shape\.\w+ is \d+, not a number from 1 to/);
T.check("sizes are not cut to 32 bits", dataBytes({ bins: 65536, channels: 1, stem: [8, 8, 8], d: 65536, dil: [1], outputs: 1 }) > 1.7e10);
says("1000 blocks that remember 80 s each", () => readNet(weightFile({ shape: { ...shape, dil: Array(1000).fill(1024) } }, data)), /1000 blocks, at most 64/);
says("the input has other bins than the shape", () => readNet(weightFile({ shape, input: { ...INPUT, bins: 63 } }, data)), /its input has 63 bins, its shape 64/);
for (const [name, o, words] of [
  ["another width", { d: 64 }, /a network of this shape has/], ["one block more", { dil: [1, 3, 1] }, /a network of this shape has/], ["one output more", { outputs: 6 }, /a network of this shape has/],
  ["other stem", { stem: [8, 24, 8] }, /a network of this shape has/], ["other bins", { bins: 80 }, /a network of this shape has/],
  ["width 40", { d: 40 }, /multiple of 16/], ["stem width 12", { stem: [8, 12, 8] }, /steps of 8/], ["two stem layers", { stem: [8, 8] }, /three widths/],
  ["bins 63", { bins: 63 }, /multiple of 8/], ["no blocks", { dil: [] }, /per block/], ["dilation 0", { dil: [1, 0] }, /dilation of 1 to 1024/], ["a dilation that would need gigabytes", { dil: [1, 200000000] }, /dilation of 1 to 1024/],
  ["outputs missing", { outputs: undefined }, /shape\.outputs/], ["a text for a number", { d: "48" }, /shape\.d/], ["negative", { channels: -2 }, /shape\.channels/],
]) says(name, H(o), words);
{ const fits = { ...shape, bins: 112 }, input = (o, s = fits) => () => checkInput(o === undefined ? o : { ...INPUT, ...o }, s, STEP_S);
  T.check("input: the study's constants fit", thrown(input({})) === null, thrown(input({})) ?? "");
  for (const [name, f, words] of [["missing", input(undefined), /no input/], ["another rate", input({ sampleRate: 8000 }), /8000 Hz, the app feeds 16000/], ["hop 0", input({ hop: 0 }), /hop of 0/], ["a hop of 12.5 ms", input({ hop: 200 }), /hop of 200/], ["window 500", input({ window: 500 }), /window of 500/],
    ["a constant missing", input({ floor: undefined }), /input\.floor/], ["bins above half the rate", input({ highHz: 9000 }), /9000 Hz/], ["three channels", input({}, { ...fits, channels: 3 }), /takes 3 x 112/]]) says(`input: ${name}`, f, words);
}
says("weights that are not numbers", () => { const d = data.slice(); new DataView(d.buffer).setFloat32(d.length - 4, NaN, true); createNet(module, readNet(weightFile({ shape }, d))); }, /gives no numbers/);
says("columns of the wrong length", () => createNet(module, readNet(good)).step(new Float32Array(128), new Float32Array(112)), /columns of 128 values/);
says("a second resampler on one instance", () => { const n = createNet(module, readNet(good)); n.resampler(48000); n.resampler(44100); }, /already has a resampler/);
{ // every weight of a wide row at 127: the sums could overflow
  const wide = { bins: 8, channels: 1, stem: [8, 8, 8], d: 2080, dil: [1], outputs: 1 }, w = randomNet(wide, 1), b = w.data.slice(), a0 = dataBytes({ ...wide, dil: [1], outputs: 1 }) - 4 * (2080 + 1) - (4 * 2080 + 2080 * 2080 + 4 * 2080) - (8 * 2080 + 2 * 2080 * 2080 + 8 * 2080);
  b.fill(127, a0 + 8 * 2080, a0 + 8 * 2080 + 2080); says("weights too large for 32-bit sums", () => createNet(module, readNet(weightFile({ shape: wide }, b))), /too large for the kernel's sums/);
}

console.log("the resonance network's header: every constant of the reading, none in the code");
{
  const read = (o, head) => () => { const { head: h } = readNet(resonanceNet({ calibration: o, head }).file); checkInput(h.input, h.shape, STEP_S); readoutOf(h); scaleOf(h); }, rule = CALIBRATION.readout;
  T.check("a whole one is read", thrown(read({})) === null, thrown(read({})) ?? "");
  for (const [name, o, words] of [["no gain", { gain: undefined }, /calibration\.gain/], ["no typical man", { men: null }, /calibration\.men/], ["men and women the same", { men: 0.1 }, /make no sense/], ["no band", { band_women: undefined }, /band of typical women/],
    ["the export without the reading's rule (resonance-header.mjs adds it)", { readout: undefined }, /calibration\.readout\.fast/], ["a rule with a hole", { readout: { ...rule, show: undefined } }, /readout\.show/], ["shown only above what hides it", { readout: { ...rule, show: 0.06 } }, /make no sense/]]) says(name, read(o), words);
  says("two outputs", read({}, { outputs: [{ range: [-1, 1] }, { range: [-1, 1] }] }), /three outputs/); says("an output without a range", read({}, { outputs: [{}, {}, {}] }), /three outputs/);
  const { calibration, ...rest } = resonanceNet().head, plain = weightFile({ ...rest, calibration: { ...calibration, readout: undefined } }, resonanceNet().data), text = "STEP = 0.02\nFAST, GIVE, ALL = 4, 1.5, 3.5   # x\nHIDE, SHOW = 0.06, 0.05\n", made = readNet(withRule(plain, ruleOf(text), "new"));
  T.check("resonance-header.mjs: the rule from readout.py into the header, the weights untouched", made.head.name === "new" && JSON.stringify(made.head.calibration.readout) === '{"fast":4,"give":1.5,"all":3.5,"hide":0.06,"show":0.05}' && sha(made.data) === sha(resonanceNet().data));
  says("... a readout.py without it", () => ruleOf(text.replace("HIDE", "HID")), /no line "HIDE, SHOW/); says("... another step", () => ruleOf(text.replace("0.02", "0.01")), /a step of 0\.01 s/);
}

console.log("the app's file");
{
  const p = `public/${RESONANCE_NET.dir}${RESONANCE_NET.name}`;
  if (!existsSync(path.join(REPO, p))) console.log(`(skipped: ${p} is not here)`);
  else {
    const b = file(p), { head } = readNet(b);
    T.check("size and sha256 as pinned", b.length === RESONANCE_NET.bytes && sha(b) === RESONANCE_NET.sha256, `${b.length} B ${sha(b).slice(0, 12)}`);
    T.check("its input and its reading are what the app can make, men below women", thrown(() => { checkInput(head.input, head.shape, STEP_S); readoutOf(head); }) === null && scaleOf(head).menMedian < scaleOf(head).womenMedian);
    T.check("no local path in its header", !/\b[A-Za-z]:[\\/]|\/(home|Users)\//.test(JSON.stringify(head)));
  }
}

console.log("where it comes from");
{
  const model = { key: "t", mirror: "x/y", mirrorCommit: null, dir: "nets/", name: "t.bin", bytes: good.length, sha256: sha(good) }, stores = new Map(), asked = [];
  const cachesApi = { async open(n) { if (!stores.has(n)) stores.set(n, new Map()); const m = stores.get(n); return { match: async (k) => (m.has(k) ? { arrayBuffer: async () => m.get(k) } : undefined), put: async (k, r) => { m.set(k, await r.arrayBuffer()); }, delete: async (k) => m.delete(k.url ?? k), keys: async () => [...m.keys()].map((url) => ({ url })) }; } };
  let served = good, status = 200; const fetchFn = async (u) => { asked.push(String(u)); if (status === 0) throw new TypeError("Failed to fetch"); return { ok: status === 200, status, arrayBuffer: async () => served.slice().buffer }; };
  const load = (o = {}) => loadNetFile({ ...model, ...o }, { assetBase: "https://example.test/Syrinx/", fetchFn, cachesApi }), fails = async (p) => { try { await p; return "accepted"; } catch (e) { return e.message; } };
  stores.set(FIRERED_CACHE_PREFIX + "onnx", new Map([["https://voice.detector/", 1]]));
  T.check("no mirror commit: the app's own copy", (await load()).byteLength === good.length && asked.join() === "https://example.test/Syrinx/nets/t.bin", asked.join());
  await load(); T.check("the second time from Cache Storage", asked.length === 1);
  T.check("its own cache; the voice detector's is left alone", stores.get(NET_CACHE_PREFIX + "t").size === 1 && stores.get(FIRERED_CACHE_PREFIX + "onnx").size === 1 && ![MODEL_CACHE_NAME, FIRERED_CACHE_PREFIX].some((n) => n.startsWith(NET_CACHE_PREFIX) || NET_CACHE_PREFIX.startsWith(n)));
  const C = "0123456789abcdef0123456789abcdef01234567";
  await load({ mirrorCommit: C }); T.check("with a commit: the mirror at that commit, and the app's copy leaves the cache", asked.at(-1) === `https://huggingface.co/x/y/resolve/${C}/t.bin` && stores.get(NET_CACHE_PREFIX + "t").size === 1, asked.at(-1));
  stores.clear(); served = good.slice(); served[good.length - 1] ^= 1; T.check("one wrong byte is refused", /^t\.bin: hash mismatch/.test(await fails(load())), await fails(load()));
  served = good; T.check("another size than pinned is refused", /bytes, expected/.test(await fails(load({ bytes: 5 }))));
  stores.clear(); status = 404; T.check("missing", /^t\.bin: HTTP 404$/.test(await fails(load())), await fails(load())); status = 0; T.check("offline", /^t\.bin: Failed to fetch$/.test(await fails(load())), await fails(load()));
  { // the browser's own HTTP cache still holds an old or damaged copy, and hands it out until it is a day old
    stores.clear(); const bad = good.slice(); bad[99] ^= 1; let http = bad; const modes = [];
    const browser = async (u, { cache = "default" } = {}) => { modes.push(cache); if (cache === "reload") http = good; return { ok: true, status: 200, arrayBuffer: async () => http.slice().buffer }; };
    const get = () => loadNetFile(model, { assetBase: "https://example.test/Syrinx/", fetchFn: browser, cachesApi }).then((b) => sha(new Uint8Array(b)) === model.sha256, (e) => e.message);
    T.check("a wrong copy in the browser's cache is fetched again past it", (await get()) === true && modes.join() === "default,reload", modes.join());
    await get(); T.check("... once: then it comes from Cache Storage", modes.length === 2);
  }
  { // a server that never answers
    stores.clear(); const alive = setTimeout(() => {}, 5000), never = (u, { signal } = {}) => new Promise((_, no) => signal?.addEventListener("abort", () => no(signal.reason)));
    const soon = (p) => Promise.race([fails(p), new Promise((r) => { setTimeout(() => r("still waiting"), 1000); })]), o = { fetchFn: never, cachesApi, limitMs: 30 };
    const a = await soon(loadNetFile(model, o)), b = await soon(loadKernel(never, 30)); clearTimeout(alive);
    T.check("no answer: an error after the time limit, weights and kernel", /^t\.bin: .*(timeout|timed out)/i.test(a) && /timeout|timed out/i.test(b), `${a} | ${b}`);
  }
  // null is for a trial on this computer: a deploy has no copy of its own
  for (const m of [PITCH_NET, RESONANCE_NET]) T.check(`${m.name} comes from the mirror, at a full commit`, /^[0-9a-f]{40}$/.test(m.mirrorCommit ?? "") && netFileUrl(m, "/Syrinx/") === `https://huggingface.co/${m.mirror}/resolve/${m.mirrorCommit}/${m.name}`, String(m.mirrorCommit));
}
T.done();
