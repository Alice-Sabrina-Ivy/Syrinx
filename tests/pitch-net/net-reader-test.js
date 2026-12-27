// net-reader-test.js — the pitch network at work: when it is there (src/pitch-net/netReader.js), and inside the REAL pitch worker, which posts its
// line beside the autocorrelation detector's fields. With a network put together by hand (pitch-test-lib.js): the real weights are not in the
// repository. If the app's file is there it is checked too.
//
//   node tests/pitch-net/net-reader-test.js
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { createPitchNet, readPitchNet } from "../../src/pitch-net/pitch-net.js";
import { createNetReader } from "../../src/pitch-net/netReader.js";
import { PITCH_NET } from "../../src/pitch-net/model.js";
import { DECODER, file, handNet, kernel, makeChecker, noise, pitchFile, REPO, tone } from "./pitch-test-lib.js";
const { check, done } = makeChecker(), turn = () => new Promise((r) => { setImmediate(r); });

const module = await kernel(), net = readPitchNet(pitchFile(handNet()).file), good = async () => ({ module, net }), RATE = 48000, HOP = 1200;
const chunks = (x, from = 0, size = HOP, rate = RATE) => Array.from({ length: Math.floor(x.length / size) }, (_, k) => [x.slice(k * size, (k + 1) * size), from + ((k + 1) * size) / rate]);
const later = () => { let give, fail; const p = new Promise((a, b) => { give = a; fail = b; }); return { load: () => p, give, fail }; };

// ---- the reader alone
const reader = (o = {}) => { const said = [], r = createNetReader({ rate: RATE, load: good, say: (m) => said.push([m.status, m.reason].filter(Boolean).join(":")), ...o }); return { r, said }; };
const voice = tone(RATE, 3, () => 150);
{
  const { r, said } = reader(); check("not asked for: nothing loads", r.state === "off" && r.hear(voice.subarray(0, HOP), 0.025) === null);
  r.want(true); check("until it is loaded it says nothing", r.hear(voice.subarray(0, HOP), 0.025) === null); await turn();
  const got = chunks(voice, 7).map(([x, t]) => r.hear(x, t)), first = got.findIndex((l) => l !== null), alone = createPitchNet(module, net, RATE), want = chunks(voice, 7).flatMap(([x, t]) => alone.push(x, t).flatMap((s) => s.line));
  check("loading, ready; three chunks without an answer, then two values each", said.join() === "loading,ready" && first === 3 && got.slice(3).every((l) => l.length === 2), first);
  check("...the network's own, on the audio clock", JSON.stringify(got.slice(3).flat()) === JSON.stringify(want) && Math.abs(got[3][0].t - (7.1 - 0.09)) < 0.003);
  r.want(false); check("no longer asked for: gone at once", !r.working && r.hear(voice.subarray(0, HOP), 11) === null);
  r.want(true); check("asked for again: there at once, without a past", r.working && said.join() === "loading,ready,ready" && r.hear(voice.subarray(0, HOP), 11) === null);
}
{
  const slow = later(), { r, said } = reader({ load: slow.load }); r.want(true); r.want(false); slow.give({ module, net }); await turn();
  check("given up while it was loading: it does not come afterwards", !r.working && said.join() === "loading");
  r.want(true); await turn(); check("...and loads again when it is wanted", r.working && said.join() === "loading,loading,ready", said.join());
}
{
  const { r, said } = reader(); r.want(true); r.pause(); await turn(); check("the page said pause before it was loaded", !r.working && said.join() === "loading,slow", said.join());
  r.resume(); r.pause(); r.pause(); r.resume(); r.resume(); check("pause, go on", r.working && said.join() === "loading,slow,ready,slow,ready", said.join());
  r.pause(); r.want(false); r.resume(); check("not wanted any more during the pause: it stays away", !r.working); r.pause(); r.want(true); check("wanted again during a pause: slow, not nothing", !r.working && said.at(-1) === "slow"); r.resume(); check("...and back with its end", r.working);
}
for (const [name, o, word] of [
  ["no WebAssembly with SIMD", { canRun: () => false }, "error:browser"], ["no file", { load: () => Promise.reject(new Error("pitch.bin: HTTP 404")) }, "loading,error:reload"], ["no connection", { load: () => Promise.reject(new Error("pitch.bin: Failed to fetch")) }, "loading,error:load"],
  ["a file that is no network", { load: async () => ({ module, net: { head: { ...net.head, shape: { ...net.head.shape, d: 48 } }, data: net.data } }) }, "loading,error:load"],
]) {
  const { r, said } = reader(o); r.want(true); await turn(); check(`${name}: said, and nothing else happens`, said.join() === word && !r.working && r.hear(voice.subarray(0, HOP), 1) === null, said.join());
}
{
  const { r, said } = reader(), broken = new Float32Array(RATE), run = (from) => chunks(voice.subarray(0, 12 * HOP), from).map(([x, t]) => r.hear(x, t)); r.want(true); await turn(); run(0); // broken: a chunk of a second is refused
  const nothing = r.hear(broken, 1), back = run(1); check("a step that fails: a new instance, its values come again", nothing === null && r.working && said.join() === "loading,ready" && back.slice(0, 3).every((l) => l === null) && back.at(-1)[0].hz > 0);
  for (let k = 0; k < 2; k++) { r.hear(broken, 2 + k); run(2 + k); } check("...three times within a minute: still there", r.working);
  r.hear(broken, 5); check("...the fourth time it is over, and it says so", !r.working && said.at(-1) === "error:run", said.join());
  r.want(false); r.want(true); await turn(); check("...chosen again: a new try", r.working);
}
{
  const { r } = reader(); r.want(true); await turn(); for (const [x, t] of chunks(voice)) r.hear(x, t); const after = chunks(voice, 60).map(([x, t]) => r.hear(x, t)), fresh = createPitchNet(module, net, RATE), want = chunks(voice, 60).flatMap(([x, t]) => fresh.push(x, t).flatMap((s) => s.line));
  check("a minute without sound: the network starts without a past, times stay right", after.slice(0, 3).every((l) => l === null) && JSON.stringify(after.slice(3).flat()) === JSON.stringify(want));
}
{
  const veto = readPitchNet(pitchFile(handNet(), { decoder: { ...DECODER, veto: true } }).file); let asked = 0; const hum = () => { asked++; return [[150, 3]]; };
  const a = reader({ load: async () => ({ module, net: veto }) }).r, b = reader().r; a.want(true); b.want(true); await turn();
  const A = chunks(voice).map(([x, t]) => a.hear(x, t, hum)).at(-1), seen = asked, B = chunks(voice).map(([x, t]) => b.hear(x, t, hum)).at(-1);
  check("hum lines: for a network that knows them only", A.every((v) => v.hz === null) && seen > 50 && asked === seen && B.every((v) => v.hz > 0));
}
// ---- in the real pitch worker
let made = 0;
async function worker({ load = good, rate = RATE, vad = null, on = true, withNet = true } = {}) {
  const posts = []; globalThis.self = { postMessage: (m) => posts.push(m) };
  const W = await import(`../../src/dsp/pitch-worker.js?net=${++made}`), { self } = globalThis, port = {}; W.setNetLoaderForTests(load); if (vad) W.setVadModelLoaderForTests(vad);
  self.onmessage({ data: { type: "init", inputSampleRate: rate, ...(vad ? { vad: { modelBase: "test:" } } : {}), ...(withNet ? { net: { assetBase: "/", on } } : {}) } }); self.onmessage({ data: { type: "audioPort", port } }); await turn();
  const hear = async (list) => { for (const [x, t] of list) { globalThis.self = self; port.onmessage({ data: { buffer: x.slice().buffer, contextTime: t } }); await turn(); } };
  return { posts, hear, tell: (m) => self.onmessage({ data: m }), pitch: () => posts.filter((m) => m.type === "pitch"), says: () => posts.filter((m) => m.type === "net-status").map((m) => [m.status, m.reason].filter(Boolean).join(":")) };
}
const speech = (rate) => { const x = tone(rate, 9, (t) => (t % 1.5 < 1 ? 130 + 20 * Math.sin(3 * t) : 0)), n = noise(x.length, 0.0005, 5); return x.map((v, i) => v + n[i]); }; // words of 1 s, pauses of 0.5 s
const OLD = ["pitch", "confidence", "voiced", "contextTime", "triggerTime", "early", "levelDb", "own", "notchedFreqs"], old = (list) => JSON.stringify(list.map((m) => OLD.map((k) => m[k] ?? null)));
for (const rate of [44100, 48000]) {
  const list = chunks(speech(rate), 3, Math.floor(rate / 40), rate), A = await worker({ rate }), B = await worker({ rate, withNet: false }); await A.hear(list); await B.hear(list);
  const P = A.pitch(), alone = createPitchNet(module, net, rate), want = list.map(([x, t]) => alone.push(x, t).flatMap((s) => s.line)), first = P.findIndex((m) => m.detector === "net"), skip = list.length - P.length;
  check(`${rate} Hz: the autocorrelation detector's fields are those of a worker without a network`, P.length > 300 && old(P) === old(B.pitch()) && B.pitch().every((m) => m.detector === "ac") && B.says().length === 0);
  check(`${rate} Hz: from the first pause on the line is the network's, value by value`, first >= 0 && P.slice(first).every((m, i) => m.detector === "net" && JSON.stringify(m.line) === JSON.stringify(want[first + i + skip])) && P.slice(first).some((m) => m.line[0]?.hz > 0), first);
  check(`${rate} Hz: ...before it the other's`, P.slice(0, first).every((m) => m.detector === "ac" && m.line.length === 1 && m.line[0].hz === m.pitch));
  if (rate === 44100) { const tiny = chunks(speech(rate).subarray(0, 44100 * 5), 0, 700, rate), C = await worker({ rate }); await C.hear(tiny); check("chunks shorter than a step: messages without a value, none lost", C.pitch().filter((m) => m.detector === "net" && !m.line.length).length > 20 && C.pitch().filter((m) => m.detector === "net").flatMap((m) => m.line).every((v, i, l) => !i || Math.abs(v.t - l[i - 1].t - 0.0125) < 1e-6)); }
}
for (const rate of [16000, 48000]) { // a hum in the room: the notch works for the earlier detector alone, the network and the posted level have the microphone's sound (16 kHz is not resampled)
  const x = new Float32Array(14 * rate); x.set(speech(rate), 5 * rate); x.forEach((v, i) => { x[i] += 0.01 * Math.sin((2 * Math.PI * 120 * i) / rate); }); const list = chunks(x, 3, rate / 40, rate), A = await worker({ rate }); await A.hear(list);
  const P = A.pitch(), alone = createPitchNet(module, net, rate), want = list.map(([c, t]) => alone.push(c, t).flatMap((s) => s.line)), skip = list.length - P.length, late = P.findIndex((m) => m.notchedFreqs), dB = (c) => 10 * Math.log10(c.reduce((e, v) => e + v * v, 0) / c.length + 1e-12);
  check(`${rate} Hz with a hum: the network hears it as it came, before the hum filter`, late > 150 && late < 350 && P.slice(late).every((m, i) => m.detector === "net" && JSON.stringify(m.line) === JSON.stringify(want[late + i + skip])), late);
  check(`${rate} Hz with a hum: ...and so is the level that is posted`, P.slice(late).every((m) => Math.abs(m.levelDb - dB(list[Math.round((m.contextTime - 3) * 40) - 1][0])) < 1e-4));
}
{
  const x = speech(RATE), list = chunks(x), A = await worker(), who = () => A.pitch().map((m) => m.detector);
  await A.hear(list.slice(0, 120)); A.tell({ type: "net", on: false }); await A.hear(list.slice(120, 200)); const back = who().lastIndexOf("net"); A.tell({ type: "net", on: true }); await A.hear(list.slice(200, 280));
  check("chosen while it runs: the earlier detector, then the network again", who().at(110) === "net" && back > 100 && back < 190 && who().at(190) === "ac" && who().at(-1) === "net" && A.says().join() === "loading,ready,ready", A.says().join());
  A.tell({ type: "pause" }); await A.hear(list.slice(280, 282)); check("the computer is full: the earlier detector draws at once", who().at(-1) === "ac" && A.says().at(-1) === "slow");
  A.tell({ type: "resume" }); await A.hear(list.slice(282, 350)); check("...and the network again afterwards", who().at(-1) === "net");
  for (const load of [() => Promise.reject(new Error("HTTP 404")), () => new Promise(() => {})]) { const C = await worker({ load }), D = await worker({ withNet: false }); await C.hear(list); await D.hear(list); check("no file, or one that never comes: the earlier detector draws everything, message for message", JSON.stringify(C.pitch().map(({ ts, ...m }) => (void ts, m))) === JSON.stringify(D.pitch().map(({ ts, ...m }) => (void ts, m)))); }
  const E = await worker({ on: false }); await E.hear(list.slice(0, 80)); check("the earlier detector chosen before the start: nothing loads", E.says().length === 0 && E.pitch().every((m) => m.detector === "ac"));
}

// the voice detector and the network in one worker (its model: a stand-in that takes its time)
{
  const cmvn = { mean: new Float32Array(80), istd: new Float32Array(80).fill(1) }; let hold = 0, scored = 0;
  const vad = async () => ({ cmvn, runner: { reset() {}, async run(f) { scored += f.length; for (let i = 0; i < hold; i++) await turn(); return new Float32Array(f.length).fill(0.9); } } });
  const list = chunks(speech(RATE)), A = await worker({ vad }), B = await worker(); hold = 1; await A.hear(list); await turn(); await turn(); hold = 0; await B.hear(list);
  const line = (P) => JSON.stringify(P.map((m) => [m.triggerTime, m.detector, m.line]));
  check("with the voice detector: the same line, in order, each message with its decision", line(A.pitch()) === line(B.pitch()) && A.pitch().slice(20).every((m) => m.vad?.voice === true) && scored > 800, `${scored} frames`);
}

{ // the app's own file, where there is one
  const p = `public/${PITCH_NET.dir}${PITCH_NET.name}`;
  if (!existsSync(`${REPO}/${p}`)) console.log(`SKIP  ${p} is not there`);
  else { const b = file(p), h = readPitchNet(b).head; check("the app's file: size, sha256, a pitch network", b.length === PITCH_NET.bytes && createHash("sha256").update(b).digest("hex") === PITCH_NET.sha256 && h.kind === "pitch"); }
}
done();
