// The REAL network worker (src/resonance-net/net-worker.js) in Node with a fake `self`, a small made-up network behind a fake fetch and a clock the test can slow
// down: loading, what a post holds, which moments count, broken samples, load errors, a failed step, repeated failures, audio that piles up, a device that is too slow.
// Public speech: the resonance lab's LibriSpeech fixtures.
import { createHash } from "node:crypto";
import { isFresh, isOfNow, isOld } from "../../src/resonance-net/asOfNow.js";
import { RETURN } from "../../src/resonance-net/standing.js";
import { CALIBRATION, file, makeChecker, resonanceNet, wav16, weightFile } from "../net-kernel/net-test-lib.js";

const made = resonanceNet().file, model = (b, name = "made-up.bin") => ({ key: "t", mirrorCommit: null, dir: "resonance-net/", name, bytes: b.length, sha256: createHash("sha256").update(b).digest("hex") });
const { check, done } = makeChecker();
let sink = [], change = null, served = made; // change(name, bytes) -> other bytes, or null for "not found"
globalThis.self = { postMessage: (m) => sink.push(m) };
let fetched = 0;
globalThis.fetch = async (url) => {
  fetched++; const name = String(url).split("/").pop(); let b = name.endsWith(".wasm") ? file(`src/net-kernel/${name}`) : served;
  if (change) b = change(name, b);
  return b ? { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) } : { ok: false, status: 404 };
};
// Every reading of the clock is `cost` ms after the one before, so each chunk (and each try of the probe) seems to take that long.
const realNow = performance.now.bind(performance); let cost = null, fake = 0;
performance.now = () => (cost === null ? realNow() : (fake += cost));
// The kernel's instances, counted; the next step can be made to trap.
const Real = WebAssembly.Instance; let instances = 0, resets = 0, trap = false;
WebAssembly.Instance = function (m, i) { const e = new Real(m, i).exports; instances++; return { exports: { ...e, reset() { resets++; e.reset(); }, step() { if (trap) { trap = false; throw new WebAssembly.RuntimeError("unreachable"); } return e.step(); } } }; };
await import("../../src/resonance-net/net-worker.js");

const SR = 48000, CHUNK = 1200, S = CHUNK / SR; // 25 ms
const up = (x) => Float32Array.from({ length: 3 * x.length }, (_, i) => { const k = Math.floor(i / 3), f = (i % 3) / 3; return x[k] * (1 - f) + (x[k + 1] ?? 0) * f; });
const speech = up(Float32Array.from(["ls_woman_high.wav", "ls_man_low.wav"].flatMap((n) => [...wav16(n)])));
let port, k;
async function init(sampleRate = SR, net = made, back = undefined) { sink = []; k = 0; served = net; await self.onmessage({ data: { type: "init", sampleRate, assetBase: "/", model: model(net), back } }); port = {}; self.onmessage({ data: { type: "audioPort", port } }); }
const hint = (contextTime, o) => self.onmessage({ data: { type: "pitch-hint", voice: true, voiced: true, own: true, contextTime, ...o } });
const settle = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); };
const send = (x = speech.slice((k * CHUNK) % (speech.length - CHUNK), ((k * CHUNK) % (speech.length - CHUNK)) + CHUNK)) => { k++; port.onmessage({ data: { buffer: x.buffer, contextTime: k * S } }); hint(k * S - 0.06); };
const play = async (seconds, x) => { for (let i = 0; i < Math.round(seconds / S); i++) { send(x?.()); await settle(); } };
const silent = async (seconds) => { for (let i = 0; i < seconds / S; i++) { k++; port.onmessage({ data: { buffer: new Float32Array(CHUNK).buffer, contextTime: k * S } }); hint(k * S - 0.06, { voice: false, voiced: false }); await settle(); } };
const posts = () => sink.filter((m) => m.type === "net"), states = () => sink.filter((m) => m.type === "status").map((m) => m.status + (m.restarted ? `:${m.restarted}` : "") + (m.reason ? `:${m.reason}` : "")).join(), lastStatus = () => sink.findLast((m) => m.type === "status");

await init();
check("loads, then ready, with the place scale of the weights", states() === "loading,ready" && lastStatus().scale.menMedian === CALIBRATION.men && lastStatus().scale.women.q90 === CALIBRATION.band_women[1] && lastStatus().scale.readers.women === 10, states());
await play(6);
{
  const p = posts(), l = p.at(-1);
  check("one post per 40 ms of audio", Math.abs(p.length - 150) <= 2, p.length);
  check("a post holds one reading, whether it is of now, the times and the cost", l.sure === true && Math.abs(l.u - 0.5) < 0.6 && l.quietS < 0.3 && l.ms > 0, JSON.stringify(l));
  const first = p.find((m) => m.sure), before = p.filter((m) => m.t < first.t); // the fixture begins with the voice
  check("nothing until there is as much voice as after a pause, then the reading at once", before.every((m) => m.u === null && !isOfNow(m)) && Math.abs(first.voicedS - RETURN.backS) < 0.05 && first.t < RETURN.backS + 0.3 && p.every((m) => !m.sure || m.u !== null), `${first.t.toFixed(2)} s`);
  check("goneS, heardS: since the last value of now, and how much voice since", l.goneS === 0 && l.heardS === 0 && before.at(-1).goneS === Infinity && Math.abs(before.at(-1).heardS - before.at(-1).voicedS) < 0.2, JSON.stringify(before.at(-1)));
  check("t is the newest step's end on the audio clock", Math.abs(l.t - k * S) < 0.03 && p.every((m, i) => !i || Math.abs(m.t - p[i - 1].t - 0.04) < 0.021), `${l.t.toFixed(3)} at ${(k * S).toFixed(3)}`);
  check("voicedS counts the seconds that entered", l.voicedS > 4 && l.voicedS <= 6 && l.missedS === 0, l.voicedS.toFixed(2));
}
{ // a network that says less: only the looser reading has a value (measurements/resonance-rough-prereg-2026-12-26.md)
  const times = 2, back = { ...RETURN, rough: { times } }, limit = 0.65 * times * CALIBRATION.readout.hide, held = 1 / (1 - 0.5 ** (0.02 / CALIBRATION.h_balanced));
  await init(SR, resonanceNet({ answer: [0.01, Math.log(CALIBRATION.c1 / (limit * limit * held)), -11] }).file, back); await play(6); const p = posts(), now = p.filter((m) => isOfNow({ ...m, sure: m.rough?.sure })), l = now.at(-1);
  check("with the rule for rough values a post says the newest value of any strength too: one of its own where full strength has none", p.every((m) => m.u === null && !m.sure && !isOfNow(m)) && now.length > 25 && now.every((m) => m.rough.goneS === 0 && m.rough.heardS === 0 && Math.abs(m.rough.u - 0.5) < 0.6), `${now.length} of ${p.length} posts, ${JSON.stringify(l?.rough)}`);
  await init(SR, made, back); await play(6); const full = posts().at(-1); check("...at full strength the same as that one", full.sure && full.rough.sure && full.rough.u === full.u && full.rough.goneS === 0, JSON.stringify(full));
  await init(); await play(6); check("...the page has that rule", posts().every((m) => "rough" in m)); await init(SR, made, { ...RETURN, rough: null }); await play(6); check("...and without it none", posts().every((m) => !("rough" in m)));
}
{ // silence without a voice for more than 10 s, then speech
  const last = posts().at(-1).u;
  await silent(11);
  const before = posts().at(-1); await play(1); const l = posts().at(-1);
  check("11 s without a voice: the last value stays, no longer of now, and nothing was missed; voicedS goes on", before.quietS > 10 && !isOfNow(before) && before.missedS === 0 && Math.abs(before.u - last) < 0.2 && isOfNow(l) && l.voicedS > before.voicedS && l.voicedS < before.voicedS + 1.01, `quiet ${before.quietS.toFixed(1)}, in all ${l.voicedS.toFixed(2)}`);
}
{ // which hint decides
  const enters = async (o) => { await init(); for (let i = 0; i < 80; i++) { k++; port.onmessage({ data: { buffer: speech.slice(i * CHUNK, (i + 1) * CHUNK).buffer, contextTime: k * S } }); hint(k * S - 0.06, o); await settle(); } return posts().at(-1).voicedS > 1; };
  check("the voice detector decides, not the pitch; without its word the pitch does; never a voice that is not the user's", await enters({ voiced: false }) && !(await enters({ voice: false })) && await enters({ voice: null }) && !(await enters({ voice: null, voiced: false })) && !(await enters({ own: false })) && await enters({ own: null }));
}
{ // a voice is heard, but none of it counts: 18 dB softer, another person's, or a pitch where the detector hears no voice
  const soft = () => speech.slice((k * CHUNK) % (speech.length - CHUNK), ((k * CHUNK) % (speech.length - CHUNK)) + CHUNK).map((v) => v / 8), one = async (o, x) => { for (let i = 0; i < 1.2 / S; i++) { const c = x?.() ?? speech.slice((k * CHUNK) % 400000, ((k * CHUNK) % 400000) + CHUNK); k++; port.onmessage({ data: { buffer: c.buffer, contextTime: k * S } }); hint(k * S - 0.05, o); await settle(); } return posts().at(-1); };
  for (const [name, o, x] of [["too soft", { heard: true }, soft], ["somebody else's", { heard: true, own: false }], ["a pitch without a voice for the detector", { voice: false, heard: false, voiced: true }]]) {
    await init(); await play(4); const before = posts().at(-1), l = await one(o, x);
    check(`${name}: the value is old after half a second`, isOfNow(before) && isOld(l) && !isOfNow(l) && l.u !== null && l.missedS > 0.7 && l.missedS < 1.3, `missed ${l.missedS.toFixed(2)} s, quiet ${l.quietS.toFixed(2)} s, sure ${l.sure}`);
    { const { t } = posts().at(-1); await play(3); const later = posts().filter((m) => m.t > t), at = later.findIndex(isOfNow); check("...and of now again, for good, as soon as the last seconds say enough", at >= 0 && later[at].t - t < RETURN.says.lastS / 2 && later.slice(at).every(isOfNow), `${(later[at]?.t - t).toFixed(2)} s`); }
  }
  await init(); await play(4); const l = await one({ voice: false, heard: false, voiced: false }, () => new Float32Array(CHUNK)); check("a pause misses nothing", l.missedS === 0 && !isFresh(l) && !isOfNow(l));
}
await init(); await play(2);

{ // the computer sleeps for ten minutes in the middle of a sentence
  const before = posts().at(-1), had = resets; sink = []; k += 600 / S; await silent(0.2); const [a] = posts(); await play(1); const l = posts().at(-1);
  check("a hole of ten minutes in the audio is a pause: the value before it stays, no longer of now", before.quietS < 0.2 && a.quietS > 599 && Math.abs(a.u - before.u) < 0.1 && !a.sure, `quiet ${a.quietS.toFixed(1)} s`);
  check("...the network forgets, no word about it", l.sure && resets > had && states() === "", states());
}
{ // speech in stretches of 0.6 s, silence between; the pitch messages on time, late, and ahead of the audio this worker is at
  const own = {}; for (const [name, chunks] of [["on time", 0], ["0.5 s late", 20], ["0.5 s ahead", -20], ["0.9 s ahead", -36]]) {
    await init(); const said = (i) => hint(i * S - 0.05, { voice: (i * S) % 1 <= 0.6 }); for (let i = 1; i <= -chunks; i++) said(i);
    for (let i = 1; i <= 10 / S; i++) { const at = (i - 1) * CHUNK; port.onmessage({ data: { buffer: ((i * S) % 1 <= 0.6 ? speech.slice(at % 400000, (at % 400000) + CHUNK) : new Float32Array(CHUNK)).buffer, contextTime: i * S } }); await settle(); if (i > chunks) said(i - chunks); }
    own[name] = posts().at(-1).voicedS;
  }
  check("messages late or ahead: as much of the voice enters as on time", Object.values(own).every((v) => Math.abs(v / own["on time"] - 1) < 0.1) && own["on time"] > 3, Object.entries(own).map(([n, v]) => `${n} ${v.toFixed(1)} s`).join(", "));
}

{ // no WebAssembly with SIMD: an old browser or processor, or switched off
  const real = WebAssembly.validate, W = WebAssembly; fetched = 0;
  WebAssembly.validate = () => false; await init(); const a = states(); WebAssembly.validate = real; globalThis.WebAssembly = undefined; await init(); globalThis.WebAssembly = W;
  check("a browser that cannot run it: its own reason, nothing is downloaded", a === "loading,error:browser" && states() === a && fetched === 0, `${a}, ${fetched} requests`);
}
for (const [name, other, wanted, reason = "load"] of [
  ["the weight file is missing", (n, b) => (n.endsWith(".bin") ? null : b), /made-up\.bin.*404/, "reload"],
  ["the kernel is missing", (n, b) => (n.endsWith(".wasm") ? null : b), /net\.wasm.*404/, "reload"],
  ["the weight file is damaged", (n, b) => { if (n.endsWith(".bin")) { b = b.slice(); b[b.length >> 1] ^= 1; } return b; }, /made-up\.bin/],
]) {
  change = other; await init(); change = null;
  const e = lastStatus();
  check(`${name}: an error with its reason`, states() === `loading,error:${reason}` && wanted.test(e.message), e.message);
  await play(0.5);
  check("...no values", posts().length === 0 && states() === `loading,error:${reason}`);
}
{ // whole and unharmed, but not a file this page can read
  const { head, data } = resonanceNet(), { readout: _, ...older } = head.calibration;
  await init(SR, weightFile({ ...head, calibration: older }, data)); check("weights without the reading's constants: refused, in words", states() === "loading,error:load" && /calibration\.readout/.test(lastStatus().message), lastStatus().message);
}

{ // broken samples from the sound card or a filter: they never reach the network
  const run = async (at, v) => { await init(); let i = 0; await play(6, () => { const x = speech.slice(i * CHUNK, (i + 1) * CHUNK); if (i === 120) for (const j of at) x[j] = v; i++; return x; }); return posts(); }, plain = await run([], 0), all = Array.from({ length: CHUNK }, (_, i) => i);
  for (const [name, at, v] of [["one NaN", [7], NaN], ["one endless sample", [7], Infinity], ["one sample at a million times full scale", [7], -1e6], ["one at 30 times", [7], 30], ["a whole chunk of NaN", all, NaN]]) {
    const p = await run(at, v), off = p.findLastIndex((m, i) => m.sure !== plain[i].sure || Math.abs(m.u - plain[i].u) > 0.05);
    check(`${name}: the reading is itself again within a second, nothing restarts`, states() === "loading,ready" && p.length === plain.length && (off < 0 || p[off].t < 4), off < 0 ? "never off by 0.05" : `${(p[off].t - 3).toFixed(2)} s`);
  }
}
await init(); await play(4);
{ // a step that fails
  const fail = async () => { trap = true; await play(S); }, before = posts().at(-1), had = instances; sink = []; await fail(); await play(1);
  const l = posts().at(-1);
  check("a trap in the kernel: says so, goes on with a new instance", states() === "ready:step" && /unreachable/.test(lastStatus().message) && posts().length >= 23 && instances === had + 1, `${states()}, ${posts().length} posts`);
  check("...with the reading and the user's level it had", l.voicedS > before.voicedS && posts()[0].u !== null && l.sure, `${before.voicedS.toFixed(2)} -> ${l.voicedS.toFixed(2)}`);
  for (let i = 0; i < 3; i++) { await fail(); await play(0.5); }
  check("the fourth failure within a minute ends it, with a reason", states() === "ready:step,ready:step,ready:step,error:run", states());
  sink = []; await play(1); check("...for good", sink.length === 0);
}
await init(); await play(1);
{ sink = []; for (let i = 0; i < 5; i++) { trap = true; await play(S); await play(21); } check("failures 21 s apart do not", states() === Array(5).fill("ready:step").join(), states()); }

await init(); await play(4);
{ // 5.5 s of audio arrives at once
  const before = posts().at(-1), had = resets; sink = []; for (let i = 0; i < 220; i++) send(); for (let i = 0; i < 240; i++) await settle();
  const s = lastStatus(), p = posts();
  check("more than five seconds waiting: skips to the newest and says so", states() === "ready:behind" && Math.abs(s.skippedS - 5) < 0.03 && /5\.0 s/.test(s.message), `${states()}, ${s?.skippedS}`);
  check("...the network starts without a past", resets > had);
  check("...the rest is worked off", Math.abs(p.at(-1).t - k * S) < 0.03 && p[0].t - before.t > 4.98 && p.length >= 11, `${p.length} posts, ${(p[0].t - before.t).toFixed(2)} s apart`);
  sink = []; for (let i = 0; i < 1200; i++) send(); for (let i = 0; i < 240; i++) await settle();
  check("30 s at once: said once, with all that was skipped", states() === "ready:behind" && Math.abs(posts()[0].t - posts().at(-1).t) < 5 && Math.abs(lastStatus().skippedS + 0.04 * posts().length - 30) < 0.1, `${states()}, ${lastStatus().skippedS.toFixed(1)} s and ${posts().length} posts`);
  sink = []; for (let i = 0; i < 120; i++) send(); for (let i = 0; i < 140; i++) await settle();
  check("3 s waiting (the worker was blocked): all of it is worked off", states() === "" && Math.abs(posts().length - 75) <= 1, `${states()} ${posts().length} posts`);
}

const at = async (ms, seconds) => { cost = ms; await play(seconds); cost = null; };
await init(); sink = []; await at(0.5, 30);
check("20 ms per second: never paused", states() === "", `${posts().at(-1).ms.toFixed(0)} ms/s`);
await at(15, 8);
check("600 ms per second: paused within 8 s", states() === "slow", states());
sink = []; await at(0.5, 15);
check("...no values while paused", sink.length === 0);
await at(0.5, 8);
check("...ready again after 20 s, with a fresh start", states() === "ready" && posts().length > 50 && posts()[0].voicedS < 0.1 && lastStatus().scale.menMedian === CALIBRATION.men, `${states()}, ${posts().length} posts`);
await init(); await at(0.5, 10); sink = []; await at(3000, S); await at(0.5, 10);
check("one 3 s stall of the computer does not pause it", states() === "", states());
cost = 100; await init(); cost = null;
check("a device that needs 500 ms per second starts paused", states() === "loading,slow", states());
await at(0.5, 21);
check("...and is tried again", states() === "loading,slow,ready", states());
{ // the page needs the computer for the pitch line (audio/loadControl.js)
  const say = (type) => self.onmessage({ data: { type } });
  await init(); await at(0.5, 4); sink = []; say("pause"); await at(0.5, 30); check("the page says pause: no values until it says resume", states() === "slow" && posts().length === 0, states());
  const had = resets; say("resume"); await at(0.5, 4); check("...then a fresh start", states() === "slow,ready" && resets > had && posts()[0].voicedS < 0.1 && posts().length > 50, `${states()}, ${posts().length} posts`);
  const loading = init(); say("pause"); await loading; await at(0.5, 2); check("paused while it loads: starts paused", states() === "loading,slow", states()); say("resume"); check("...ready with resume", states() === "loading,slow,ready", states());
  await at(15, 8); say("pause"); await at(0.5, 5); say("resume"); check("its own pause goes on after the page's", states() === "loading,slow,ready,slow", states()); await at(0.5, 21); check("...to its end", states() === "loading,slow,ready,slow,ready", states());
}

for (const [sr, n] of [[44100, 1764], [16000, 400], [96000, 2400]]) {
  await init(sr); for (let i = 1; i <= 60; i++) { port.onmessage({ data: { buffer: Float32Array.from({ length: n }, (_, j) => 0.1 * Math.sin((2 * Math.PI * 150 * ((i - 1) * n + j)) / sr)).buffer, contextTime: (i * n) / sr } }); await settle(); }
  check(`${sr} Hz, chunks of ${n}`, states() === "loading,ready" && Math.abs(posts().length - (60 * n) / sr / 0.04) <= 2, `${posts().length} posts`);
}
done();
