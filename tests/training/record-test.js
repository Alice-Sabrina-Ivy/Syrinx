// record-test.js — Training's plumbing for sound: the recorder (src/training/record.js) with a made-up capture handle, and several versions of one recording
// (src/training/hear.js) with a made-up Voice Shaper controller. The player: player-test.js.
//
//   node tests/training/record-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { createHear, versionKey } from "../../src/training/hear.js";
import { recordTake, TAKE_MIN_S } from "../../src/training/record.js";

const { check, done } = makeChecker();

function fakeHandle(rate = 48000) {
  let t = 7;
  const h = {
    sampleRate: rate, ports: [], disconnected: [],
    connect() { const p = { onmessage: null, closed: false, close() { this.closed = true; } }; h.ports.push(p); return p; },
    disconnect(p) { h.disconnected.push(p); return true; },
    send(n, value = 0.1) { t += n / rate; h.ports.at(-1).onmessage?.({ data: { buffer: new Float32Array(n).fill(value).buffer, contextTime: t } }); },
  };
  return h;
}

{
  const h = fakeHandle(), chunks = []; let take = null;
  const r = recordTake(h, { maxS: 60, onChunk: (x, at, s) => chunks.push([x.length, at, s]), onDone: (t) => { take = t; } });
  for (let i = 0; i < 40; i++) h.send(1200, i / 100);
  check("while it runs: every chunk with its time and the seconds so far", chunks.length === 40 && chunks[39][0] === 1200 && Math.abs(chunks[39][1] - 8) < 1e-9 && Math.abs(chunks[39][2] - 1) < 1e-9 && r.seconds() === 1 && !r.done);
  r.stop(); r.stop();
  check("whole chunks at the capture rate, in order", take.pcm.length === 48000 && take.rate === 48000 && take.seconds === 1 && take.pcm[0] === 0 && Math.abs(take.pcm[1200] - 0.01) < 1e-7 && Math.abs(take.pcm[47999] - 0.39) < 1e-7);
  check("from: when its first sample was heard", Math.abs(take.from - 7) < 1e-9, take.from);
  check("the capture is let go, once", h.disconnected.length === 1 && h.ports[0].closed && h.ports[0].onmessage === null && r.done);
}
for (const maxS of [8, 30]) {
  const h = fakeHandle(); let take = null;
  recordTake(h, { maxS, onDone: (t) => { take = t; } });
  for (let i = 0; i < 50 * maxS && !take; i++) h.send(1200);
  check(`stops by itself at ${maxS} s`, take.seconds <= maxS && take.seconds > maxS - 0.03 && h.disconnected.length === 1, take?.seconds);
}
{
  const h = fakeHandle(); let take = "unset";
  const r = recordTake(h, { maxS: 8, onDone: (t) => { take = t; } });
  h.send(1200); r.stop();
  check(`under ${TAKE_MIN_S} s: nothing`, take === null);
  check("without a microphone: nothing", recordTake(null, { maxS: 8 }) === null);
}

function fakeController() {
  let state = { phase: "loading", analysis: null, original: null, rebuild: null, preview: null, rendering: null, level: null, analysingStage: null, error: null };
  const listeners = new Set(), c = {
    renders: [], again: 0, recorded: 0,
    set(patch) { state = { ...state, ...patch }; for (const fn of listeners) fn(state); },
    subscribe(fn) { listeners.add(fn); fn(state); return () => listeners.delete(fn); },
    getState: () => state, readyInMs: () => 0,
    record() { c.recorded++; c.set({ phase: "recording" }); return true; },
    stop() {}, recordAgain() { c.again++; return true; },
    render(st, pct) { c.renders.push(versionKey(st, pct)); c.set({ rendering: { st, pct } }); return true; },
    rendered() { const { st, pct } = state.rendering; c.set({ rendering: null, error: null, preview: { st, pct, pcm: new Float32Array([st, pct]), rate: 44100 } }); },
    fail() { c.set({ rendering: null, error: { stage: "render" } }); },
    dispose() { c.disposed = true; },
  };
  return c;
}
const analysed = (take, more) => ({ phase: "preview", analysis: { take, captureRate: 48000, rate: 44100, medianHz: 120 }, original: new Float32Array(48000), rebuild: new Float32Array(44100), preview: null, ...more });
{
  const ctl = fakeController(), hear = createHear({ wanted: [{ st: 2, pct: 8 }, { st: 0, pct: 0 }, { st: 4, pct: 12 }], createController: () => ctl });
  hear.record(); ctl.set({ phase: "analysing" });
  check("nothing is made before the analysis", ctl.renders.length === 0);
  ctl.set(analysed(1));
  const s = hear.getState();
  check("then the first version, the recording, the rebuild and what the worker knows of it", ctl.renders.join() === "2/8" && s.original.rate === 48000 && s.rebuild.rate === 44100 && s.analysis.medianHz === 120);
  ctl.rendered();
  check("the next as soon as that one is there; unchanged is the rebuild and is not made", ctl.renders.join() === "2/8,4/12" && hear.getState().versions["2/8"].pcm[1] === 8);
  ctl.fail();
  check("one that cannot be made is said and not asked for again", ctl.renders.length === 2 && hear.getState().failed.join() === "4/12" && Object.keys(hear.getState().versions).join() === "2/8");
  hear.setWanted([{ st: 2, pct: 8 }, { st: 0, pct: -10 }]);
  check("another wish: only what is missing", ctl.renders.join() === "2/8,4/12,0/-10");
  ctl.rendered();
  hear.recordAgain(); check("again: through the controller's own way", ctl.again === 1);
  ctl.set(analysed(2, { rebuild: new Float32Array(20) }));
  check("a new recording: the old versions go, its own rebuild comes", Object.keys(hear.getState().versions).length === 0 && hear.getState().failed.length === 0 && hear.getState().rebuild.pcm.length === 20 && ctl.renders.length === 4);
  hear.dispose(); check("dispose ends the controller", ctl.disposed === true);
}
{
  const ctl = fakeController(), hear = createHear({ wanted: [], createController: () => ctl });
  ctl.set(analysed(1, { analysis: { take: 1, captureRate: 192000, rate: 48000 } }));
  check("above 96 kHz the recording is at the engine's rate (as Voice Shaper's card)", hear.getState().original.rate === 48000);
}
done();
