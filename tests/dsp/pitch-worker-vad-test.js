// pitch-worker-vad-test.js — drives the REAL pitch worker (src/dsp/pitch-worker.js)
// in Node with a fake `self` and a FAKE voice-detector model (try-out branch
// noise-detector-tryout; measurements/noise-detector-tryout-2026-10-20.md).
// The worker's test seam setVadModelLoaderForTests replaces only how the
// model is obtained (fetch + onnxruntime-web session); the in-order chain,
// the lag safeguard, the detector and the gate are the app's code.
//
// Checks
//   - a fast model: never "slow"; decisions on every hop once caught up; the
//     posted pitch is exactly the pitch without the detector;
//   - a model slower than real time (40, 60 ms per hop): the messages stay
//     within VAD_LIMIT_S + one call of the sound; at 60 ms the detector pauses
//     ("slow") and starts again after 20 s; no message lost, pitch unchanged
//     (measurements/load-control-2026-12-21.md, the same rule on real voices);
//   - time the worker spends between two chunks counts: a model of 30 ms a
//     call and 0.4 ms of that a chunk for 2 minutes never put the line later;
//   - the computer stops for 0.7 s, or for 10 s: no pause, decisions again
//     within 2 s; at once when nothing was recorded meanwhile, however long;
//   - a model call that fails: the detector starts afresh; the fourth within a
//     minute ends it;
//   - decisions without a score: what the hangover has already settled, and a
//     "no voice" of just now — so sound without a voice leaves no single dots;
//   - a model that is slow but within budget (10 ms per hop): never "slow";
//   - a burst (3 s of chunks delivered at once, as after a main-thread stall):
//     never "slow", every message posted in order;
//   - the model arriving after 20 s: the waiting audio is scored at most 50
//     frames per hop (diag vadMs per hop stays under one hop's 25 ms), never
//     "slow", decisions again within 10 hops;
//   - with the pitch network in the same worker the detector is not paused: the
//     page is told and stops others (measurements/pitch-network-live-2026-12-22.md);
//   - no `vad` in init (the Node harnesses): no detector, no vad fields.
// The clock is the test's own: a chunk is handled when it has come and the one
// before is done, and only the fake model's work takes time. So a full PC
// cannot make this test fail.
//
//   node tests/dsp/pitch-worker-vad-test.js

const posts = [];
let clock = 0; // ms
Date.now = () => clock;
Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });
globalThis.self = { postMessage: (m) => posts.push(m.type === "pitch" ? { ...m, late: clock - 1000 * m.triggerTime } : m) };
const W = await import("../../src/dsp/pitch-worker.js");
const { CATCHUP_FRAMES, FIRERED_GATE, KEEP_S } = await import("../../src/dsp/firered-vad.js");
const { readPitchNet } = await import("../../src/pitch-net/pitch-net.js"), { handNet, kernel, pitchFile } = await import("../pitch-net/pitch-test-lib.js");

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}${detail ? `  (${detail})` : ""}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}

const SR = 48000, CHUNK = 1200; // 25 ms chunks at 48 kHz, as the capture sends them
const nextMacrotask = () => new Promise((r) => setImmediate(r));

// A voiced-ish signal: 6 harmonics of a slowly gliding 150-250 Hz F0.
function makeChunks(seconds) {
  const out = [];
  let phase = 0, t = 0;
  for (let c = 0; c < Math.round(seconds / 0.025); c++) {
    const buf = new Float32Array(CHUNK);
    for (let i = 0; i < CHUNK; i++) {
      const f0 = 200 + 50 * Math.sin(2 * Math.PI * 0.3 * t);
      phase += (2 * Math.PI * f0) / SR; t += 1 / SR;
      let s = 0; for (let k = 1; k <= 6; k++) s += Math.sin(k * phase) / k;
      buf[i] = 0.2 * s;
    }
    out.push({ buf, contextTime: t });
  }
  return out;
}

// Fake model: one probability per frame from its features (no state), an
// optional cost per call / per frame, a stop of the computer in one call
// ({ call, ms }), calls that fail, and a record of call sizes and resets.
function fakeModel({ msPerCall = 0, msPerFrame = 0, stop = null, fails = () => false } = {}) {
  const calls = [], resets = [];
  return {
    calls, resets,
    model: {
      cmvn: { mean: new Float64Array(80), istd: new Float64Array(80).fill(1) },
      runner: {
        async run(frames) {
          calls.push(frames.length);
          if (fails(calls.length)) throw new Error("no");
          clock += msPerCall + msPerFrame * frames.length + (calls.length === stop?.call ? stop.ms : 0);
          return Float32Array.from(frames, (f) => 1 / (1 + Math.exp(-(f[10] - 8) / 2)));
        },
        reset() { resets.push(calls.length); },
      },
    },
  };
}

// One worker session. readyAt: the chunk index at which the model loader
// resolves (null: no vad in init). burst: [from, to) chunk indices delivered
// without yielding (a main-thread stall); otherwise every chunk is its own
// macrotask, as port messages are in the browser. outside: ms between two
// chunks. lost: nothing is recorded while the computer stops for so many ms
// (call 400 of the model). netMs: a pitch network runs too and takes so long a
// chunk; obey: what the page answers to a message, or nothing.
async function session(chunks, { model = null, readyAt = 0, burst = null, diag = false, outside = 0, lost = 0, netMs = null, obey = () => null } = {}) {
  posts.length = 0; clock = 0; let stood = 0;
  let resolveModel = null;
  W.setVadModelLoaderForTests(model ? () => new Promise((r) => { resolveModel = r; }) : null);
  W.setNetLoaderForTests(netMs === null ? null : async () => { const net = readPitchNet(pitchFile(handNet()).file), { decoder, ...head } = net.head; return { module: await kernel(), net: { data: net.data, head: { ...head, decoder: { ...decoder, get veto() { clock += netMs; return decoder.veto; } } } } }; }); // it is read once a chunk (netReader.js)
  self.onmessage({ data: { type: "init", inputSampleRate: SR, ...(diag ? { diag: true } : {}), ...(model ? { vad: { modelBase: "test:" } } : {}), ...(netMs === null ? {} : { net: { assetBase: "/", on: true } }) } });
  if (netMs !== null) for (let i = 0; i < 5; i++) await nextMacrotask();
  const port = {};
  self.onmessage({ data: { type: "audioPort", port } });
  const pitchIndexAtReady = { n: null }; let answered = 0;
  for (let c = 0; c < chunks.length; c++) {
    if (model && c === readyAt) {
      resolveModel(model);
      await nextMacrotask();
      pitchIndexAtReady.n = posts.filter((m) => m.type === "pitch").length;
    }
    const { buf, contextTime } = chunks[c], inBurst = burst && c >= burst[0] && c < burst[1] - 1;
    if (lost && !stood && clock > 1000 * contextTime + lost / 2) stood = lost;
    const sentAt = stood + 1000 * (burst && c < burst[1] && c >= burst[0] ? chunks[burst[1] - 1].contextTime : contextTime);
    clock = Math.max(clock, sentAt);
    // a copy: the worker reads msg.buffer as its own (transferred in the browser)
    port.onmessage({ data: { buffer: buf.slice().buffer, contextTime, sentAt } });
    if (!inBurst) await nextMacrotask();
    clock += outside;
    for (; answered < posts.length; answered++) { const data = obey(posts[answered]); if (data) self.onmessage({ data }); }
  }
  for (let i = 0; i < 20; i++) await nextMacrotask();
  W.setVadModelLoaderForTests(null);
  const pitch = posts.filter((m) => m.type === "pitch");
  const statuses = posts.filter((m) => m.type === "vad-status").map((m) => m.status);
  // pitch messages posted before the "slow" status
  let slowAfter = null, nPitch = 0;
  for (const m of posts) {
    if (m.type === "pitch") nPitch++;
    if (m.type === "vad-status" && m.status === "slow") { slowAfter = nPitch; break; }
  }
  return { pitch, statuses, slowAfter, readyPitch: pitchIndexAtReady.n, posts: posts.slice() };
}

const inOrder = (pitch) => pitch.every((m, i) => i === 0 || m.contextTime > pitch[i - 1].contextTime);
const samePitch = (a, b) => a.length === b.length && a.every((m, i) => m.pitch === b[i].pitch && m.confidence === b[i].confidence && m.contextTime === b[i].contextTime);

console.log("pitch worker with the try-out voice detector (fake model)");
const chunks4 = makeChunks(4);
const plain = await session(chunks4);
{
  check("no vad in init: no detector status, no vad fields", plain.statuses.length === 0 && plain.pitch.every((m) => !("vad" in m) && !("vadMs" in m)));
  check("no vad in init: a pitch message per chunk after the warm-up", plain.pitch.length >= chunks4.length - 8, `${plain.pitch.length} of ${chunks4.length}`);
}
{
  const fast = fakeModel();
  const r = await session(chunks4, { model: fast.model, readyAt: 0 });
  const decided = r.pitch.filter((m) => m.vad && typeof m.vad.voice === "boolean");
  check("fast model: ready, never slow", r.statuses.includes("ready") && !r.statuses.includes("slow"), r.statuses.join(","));
  check("fast model: a decision on every message", decided.length === r.pitch.length, `${decided.length} of ${r.pitch.length}`);
  check("fast model: the posted pitch is exactly the pitch without the detector", samePitch(r.pitch, plain.pitch));
  check("fast model: in order", inOrder(r.pitch));
}
const share = (pitch) => pitch.filter((m) => m.vad).length / pitch.length;
{
  const chunks = makeChunks(40), ref = await session(chunks);
  const r40 = await session(chunks, { model: fakeModel({ msPerCall: 40 }).model }), late40 = Math.max(...r40.pitch.map((m) => m.late));
  check("model slower than real time (40 ms per 25 ms hop): some hops do without it, no pause", !r40.statuses.includes("slow") && share(r40.pitch) > 0.5, `${(100 * share(r40.pitch)).toFixed(0)} % decided`);
  check("... never more than the limit + one call late", late40 < 1000 * W.VAD_LIMIT_S + 41, `${late40.toFixed(0)} ms`);
  const m60 = fakeModel({ msPerCall: 60 }), r = await session(chunks, { model: m60.model }), late = Math.max(...r.pitch.map((m) => m.late));
  check("60 ms per hop: it pauses, starts again, pauses for longer", r.statuses.slice(-4).join() === "ready,slow,ready,slow", r.statuses.join(","));
  const said = r.posts.flatMap((m, i) => (m.type === "vad-status" && /slow|ready/.test(m.status) ? [r.posts.slice(0, i).filter((p) => p.type === "pitch").length] : []));
  check("... after 8 to 13 s of sound, for 20 s", said[1] * 0.025 > 7.8 && said[1] * 0.025 < 13 && Math.abs((said[2] - said[1]) * 0.025 - 20) < 0.2, said.map((n) => (n * 0.025).toFixed(1)).join(" "));
  check("... no decision during the pause (the display is not gated)", r.pitch.slice(said[1] + 1, said[2]).every((m) => !("vad" in m)));
  check("... fresh after it: empty caches, a decision within 0.5 s", m60.resets.length === 1 && r.pitch.slice(said[2], said[2] + 20).some((m) => m.vad), `${m60.resets.length} reset`);
  check("... never more than the limit + one call late", late < 1000 * W.VAD_LIMIT_S + 61, `${late.toFixed(0)} ms`);
  check("... no message lost, in order, pitch unchanged", [r40, r].every((x) => samePitch(x.pitch, ref.pitch) && inOrder(x.pitch)));
}
{
  const chunks = makeChunks(60), short = (r) => r.posts.flatMap((m, i) => (m.short ? [r.posts.slice(0, i).filter((p) => p.type === "pitch").length * 0.025] : []));
  const r = await session(chunks, { model: fakeModel({ msPerCall: 10 }).model, netMs: 22 }), said = short(r), late = Math.max(...r.pitch.slice(4).map((m) => m.late));
  check("the network costs too much (22 ms, detector 10): the detector is not paused, the page is told", !r.statuses.includes("slow") && said.length >= 3 && said[0] > 7.8 && said[0] < 13, said.map((s) => s.toFixed(1)).join(" "));
  check("... never more than the limit + one step of both late", late < 1000 * W.VAD_LIMIT_S + 32, `${late.toFixed(0)} ms`);
  const q = await session(chunks, { model: fakeModel({ msPerCall: 10 }).model, netMs: 22, obey: (m) => (m.short ? { type: "pause" } : null) }), at = Math.round(short(q)[0] / 0.025);
  check("... the page pauses the network: a decision on every message from then on, the earlier detector's line", short(q).length === 1 && q.pitch.slice(at + 10).every((m) => m.vad && m.detector === "ac") && q.pitch.slice(100, at).some((m) => m.detector === "net"));
  const w = await session(chunks, { model: fakeModel({ msPerCall: 60 }).model, netMs: 1, obey: (m) => (m.short ? { type: "pause" } : null) });
  check("... without the network too slow as well: then it pauses as ever", w.statuses.slice(0, 3).join() === "loading,ready,slow" && short(w).length === 1, w.statuses.join());
}
{
  const r = await session(makeChunks(120), { model: fakeModel({ msPerCall: 30 }).model, outside: 0.4 }), late = Math.max(...r.pitch.map((m) => m.late)), behind = r.posts.filter((m) => m.type === "load").map((m) => m.behindS);
  check("30 ms a call and 0.4 ms between two chunks, for 2 minutes: never more than the limit + one call late", late < 1000 * W.VAD_LIMIT_S + 32 && share(r.pitch) > 0.95, `${late.toFixed(0)} ms, ${(100 * share(r.pitch)).toFixed(0)} % decided`);
  check("... and the worker reports what it is, once a second", Math.abs(behind.length - 120) <= 5 && behind.slice(10).every((s) => s > 0.05 && s < W.VAD_LIMIT_S + 0.032), `${behind.length} reports`);
}
{
  const chunks = makeChunks(30), full = await session(chunks, { model: fakeModel().model });
  for (const ms of [700, 10000, 3.6e6]) {
    const r = await session(chunks, { model: fakeModel({ stop: { call: 400, ms } }).model, lost: ms });
    check(`the computer sleeps for ${ms / 1000} s, no sound meanwhile: a decision on every message, not behind`, r.pitch.every((m) => m.vad) && !r.statuses.includes("slow") && r.posts.every((m) => m.type !== "load" || m.behindS < 0.01), `${r.pitch.filter((m) => !m.vad).length} without`);
  }
  const once = fakeModel({ fails: (n) => n === 400 }), r1 = await session(chunks, { model: once.model }), at = r1.pitch.findIndex((m) => !m.vad);
  check("one model call fails: the detector starts afresh, decisions again within 0.5 s", r1.statuses.join() === "loading,ready" && once.resets.length === 1 && r1.pitch.filter((m) => !m.vad).length <= 20 && r1.pitch.slice(at + 20).every((m) => m.vad), `${r1.pitch.filter((m) => !m.vad).length} without`);
  const never = fakeModel({ fails: (n) => n >= 400 }), r2 = await session(chunks, { model: never.model });
  check("... every call fails: the fourth ends it", r2.statuses.join() === "loading,ready,error" && never.calls.length === 403 && samePitch(r2.pitch, full.pitch), `${r2.statuses.join()} ${never.calls.length}`);
  for (const ms of [700, 10000]) {
    const f = fakeModel({ stop: { call: 400, ms } }), r = await session(chunks, { model: f.model }), from = Math.round(400 + (ms + 2000) / 25);
    check(`the computer stops for ${ms / 1000} s: no pause`, !r.statuses.includes("slow"), r.statuses.join(","));
    check("... a decision on every message from 2 s after it", r.pitch.slice(from).every((m) => m.vad), `${r.pitch.filter((m) => !m.vad).length} without`);
    check("... no decision that the full run did not make", r.pitch.every((m, i) => !m.vad || m.vad.voice === full.pitch[i].vad.voice));
    check("... what waited longer than 4 s is left out, from empty caches", f.resets.length > 0 === ms > 4000, `${f.resets.length} resets`);
  }
}
{
  // Voice for 6 s, then silence: with every call too slow, "voice" may stand without a score only as long as the hangover holds.
  const chunks = makeChunks(12); for (const c of chunks.slice(240)) c.buf.fill(0);
  const full = await session(chunks, { model: fakeModel().model }), r = await session(chunks, { model: fakeModel({ msPerCall: 60 }).model });
  const wrong = r.pitch.filter((m, i) => m.vad && m.vad.voice !== full.pitch[i].vad.voice).length, last = r.pitch.findLastIndex((m) => m.vad?.voice);
  check("decisions without a score: never against the full run", wrong === 0 && share(r.pitch) < 1, `${wrong} wrong, ${(100 * share(r.pitch)).toFixed(0)} % decided`);
  check("... 'voice' ends with the hangover", r.pitch[last].contextTime < 6 + FIRERED_GATE.hangoverMs / 1000 + 0.2, `${r.pitch[last].contextTime.toFixed(2)} s`);
}
{
  // Silence, then a voice: a device slightly too slow skips hops in both.
  const chunks = makeChunks(16); for (const c of chunks.slice(0, 320)) c.buf.fill(0);
  const full = await session(chunks, { model: fakeModel().model }), r = await session(chunks, { model: fakeModel({ msPerCall: 40 }).model });
  const quiet = r.pitch.filter((m) => m.triggerTime < 8.01), starts = (p) => p.pitch.find((m) => m.vad?.voice).triggerTime;
  check("skipped hops in sound without a voice: 'no voice', no single dots", quiet.length > 300 && quiet.every((m) => m.vad?.voice === false), `${quiet.filter((m) => !m.vad).length} without`);
  check("... and the voice after it is there at most KEEP_S later", starts(r) - starts(full) <= KEEP_S + 1e-9, `${(1000 * (starts(r) - starts(full))).toFixed(0)} ms`);
}
{
  const ok = fakeModel({ msPerCall: 10 });
  const r = await session(chunks4, { model: ok.model, readyAt: 0 });
  check("a slower model within budget (10 ms per hop): never slow", !r.statuses.includes("slow") && r.pitch.every((m) => m.vad), r.statuses.join(","));
}
{
  const fast = fakeModel();
  const chunks = makeChunks(6);
  const ref = await session(chunks);
  const r = await session(chunks, { model: fast.model, readyAt: 0, burst: [40, 160] });
  check("a 3 s burst of chunks (as after a main-thread stall): never slow", !r.statuses.includes("slow"), r.statuses.join(","));
  check("... every message posted, in order, pitch unchanged, decisions throughout", samePitch(r.pitch, ref.pitch) && inOrder(r.pitch) && r.pitch.every((m) => m.vad));
}
{
  // The model arrives after 20 s of audio; scoring costs 0.15 ms per frame
  // plus 0.5 ms per call (about 1.5x this PC's ORT-web cost). Without a cap and
  // a per-hop budget, the first ready hop would score all 2,000 waiting frames
  // at once (~300 ms of stalled pitch posts).
  const late = fakeModel({ msPerCall: 0.5, msPerFrame: 0.15 });
  const chunks = makeChunks(24);
  const r = await session(chunks, { model: late.model, readyAt: 800, diag: true });
  const after = r.pitch.slice(r.readyPitch);
  const firstDecided = after.findIndex((m) => m.vad);
  const catchUp = after.slice(0, firstDecided + 1);
  const maxMs = Math.max(...catchUp.map((m) => m.vadMs ?? 0));
  check("model after 20 s: no decision before it", r.pitch.slice(0, r.readyPitch).every((m) => !("vad" in m)));
  check(`model after 20 s: the waiting audio scored at most ${CATCHUP_FRAMES} frames per call`, Math.max(...late.calls) <= CATCHUP_FRAMES, `largest call ${Math.max(...late.calls)} frames`);
  check("model after 20 s: decisions again within 10 hops, then on every message", firstDecided >= 0 && firstDecided <= 10 && after.slice(firstDecided).every((m) => m.vad),
    `first decision ${firstDecided + 1} hops after ready`);
  check("model after 20 s: detector time per hop while catching up < 25 ms (no stalled pitch post)", catchUp.every((m) => typeof m.vadMs === "number") && maxMs < 25,
    `max ${maxMs.toFixed(1)} ms`);
  check("model after 20 s: never slow", !r.statuses.includes("slow"), r.statuses.join(","));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
