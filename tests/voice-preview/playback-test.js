// playback-test.js — Voice Shaper's two sounds (src/voice-preview/playback.js) against a made-up AudioContext with a clock moved by hand: one at a time, equally loud, the other one goes on
// at the same place; a sound that never comes out; nothing is held on to; and a sound that begins while the rest of it is still being made.
//
// Run: node tests/voice-preview/playback-test.js
import { readFileSync } from "node:fs";
import { createPlayback, gainOf } from "../../src/voice-preview/playback.js";
import { loudness } from "../../src/voice-preview/loudness.js";

let failed = 0, passed = 0;
const check = (name, ok, detail = "") => { if (ok) passed++; else failed++; console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${detail !== "" ? ` (${detail})` : ""}`); };
const near = (a, b, d = 0.002) => Math.abs(a - b) <= d;

let ctx = null, made = 0; const timers = new Map(); let id = 0;
class Fake {
  constructor() { made++; ctx = this; this.currentTime = 0; this.state = "suspended"; this.nodes = []; this.destination = {}; this.baseLatency = 0; this.work = 0; this.held = 0; } // work: s that a buffer takes to be made; held: s that the page is held up while it orders a sound
  resume() { this.state = "running"; return Promise.resolve(); } suspend() { this.state = "suspended"; return Promise.resolve(); } close() { this.state = "closed"; return Promise.resolve(); }
  createBuffer(_, n, rate) { this.currentTime += this.work; return { n, rate, copyToChannel(x) { this.pcm = x; } }; }
  createGain() { const g = { events: [], line: [], disconnect() {}, connect(to) { g.out = to; } }, add = (k) => (...a) => { g.events.push([k, ...a]); if (k === "cancel") g.line = g.line.filter(([, , t]) => t < a[0]); else g.line.push([k, ...a]); }; g.gain = { set value(v) { add("set")(v, ctx.currentTime); }, setValueAtTime: add("set"), linearRampToValueAtTime: add("to"), setTargetAtTime: add("target"), cancelScheduledValues: add("cancel") }; return g; }
  createBufferSource() { const s = { onended: null, connect(g) { s.out = g; }, disconnect() { s.gone = true; }, start(at, from = 0) { ctx.currentTime += ctx.held; s.at = Math.max(at, ctx.currentTime); s.from = from; }, stop(at) { s.stopAt = at ?? 0; } }; this.nodes.push(s); return s; }
}
const make = () => createPlayback({ createContext: () => new Fake(), setTimer: (f, ms) => { timers.set(++id, { f, ms }); return id; }, clearTimer: (t) => timers.delete(t) });
const run = (ms) => { for (const [k, t] of [...timers]) if (t.ms === ms || ms === null) { timers.delete(k); t.f(); } };
const RATE = 16000, tone = (s, hz, level, f = () => 1) => ({ rate: RATE, pcm: Float32Array.from({ length: s * RATE }, (_, i) => level * f(i / RATE) * Math.sin((2 * Math.PI * hz * i) / RATE)) });
const playing = () => ctx.nodes.filter((n) => n.stopAt === undefined);

console.log("one at a time");
{
  const p = make(), seen = []; p.subscribe(() => seen.push(p.getState())); check("nothing is made before a press", made === 0); check("a sound that is not there does not play", p.play("same") === false && made === 0);
  p.set("same", tone(4, 200, 0.1)); p.set("changed", tone(4, 300, 0.02)); p.play("same"); check("a press: it plays from the beginning", made === 1 && ctx.state === "running" && playing().length === 1 && playing()[0].from === 0 && p.getState().playing === "same" && p.getState().seconds === 4);
  ctx.currentTime = 1.5; p.play("changed"); check("the other one goes on at the same place", playing().length === 1 && near(playing()[0].from, 1.5) && p.getState().playing === "changed" && near(p.getState().from, 1.5));
  check("... the first one stays until then, and goes as that comes", ctx.nodes[0].out.events.find((e) => e[0] === "target")[2] === ctx.nodes[1].at && ctx.nodes[0].stopAt > ctx.nodes[1].at && ctx.nodes[1].at > 1.5);
  p.stop(); check("stopped: faded out, not cut off", playing().length === 0 && ctx.nodes[1].out.events.some((e) => e[0] === "target") && ctx.nodes[1].stopAt > 1.5 && p.getState().playing === null);
  p.play("changed"); check("then from the beginning again", playing()[0].from === 0); playing()[0].onended(); check("it ends by itself", p.getState().playing === null && !p.getState().silent);
  run(10000); check("ten seconds later the sound card is let go", ctx.state === "suspended"); p.play("same"); check("... and is there at the next press", ctx.state === "running" && made === 1);
  p.set("same", tone(4, 210, 0.1)); check("another sound in its place: it stops", p.getState().playing === null); const old = ctx; p.close(); check("closed: nothing is held on to", old.state === "closed" && !p.has("same") && !p.has("changed") && p.play("same") === false); check("every change was told", seen.length >= 6);
}

console.log("equally loud");
{
  const p = make(), a = tone(3, 200, 0.5), b = tone(3, 200, 0.004); p.set("same", a); p.set("changed", b); p.play("same"); const g1 = playing()[0].out.events.find((e) => e[0] === "to")[1]; p.play("changed"); const g2 = playing()[0].out.events.find((e) => e[0] === "to")[1];
  const f = p.heard("changed"), h = p.heard("same"); check("for a file they are as loud as they are heard, and the sounds themselves stay as they were", near(loudness(f), -24, 0.1) && near(loudness(h), -24, 0.1) && f.rate === RATE && Math.max(...b.pcm) < 0.005, `${loudness(b).toFixed(0)} -> ${loudness(f).toFixed(1)}, ${loudness(a).toFixed(0)} -> ${loudness(h).toFixed(1)}`);
  const at = (s, g) => loudness({ rate: RATE, pcm: s.pcm.map((v) => v * g) }); check("a loud and a soft one come out at -24 LUFS", near(at(a, g1), -24, 0.1) && near(at(b, g2), -24, 0.1), `${at(a, g1).toFixed(1)}, ${at(b, g2).toFixed(1)}`); p.close();
  const spiky = tone(3, 200, 0.02); for (let i = 100; i < spiky.pcm.length; i += 4000) spiky.pcm[i] = 0.9; const q = make(); q.set("same", a); q.set("changed", spiky); q.play("changed"); const h2 = playing()[0].out.events.find((e) => e[0] === "to")[1]; q.play("same"); const h1 = playing()[0].out.events.find((e) => e[0] === "to")[1];
  check("one with high peaks is not clipped, and the other one is no louder than it", h2 * 0.9 <= 0.901 && near(at(a, h1), at(spiky, h2), 0.2), `${at(a, h1).toFixed(1)}, ${at(spiky, h2).toFixed(1)}`); q.close(); check("silence stays silent", gainOf({ rate: RATE, pcm: new Float32Array(RATE) }) === 0);
}

console.log("it begins while the rest is still being made");
{
  /** What a gain is at the time t, from what was set last and what it goes to. */
  const gainAt = (g, t) => { const l = [...g.line].sort((a, b) => a[2] - b[2]); let v = 1, from = 0; for (const [k, to, at] of l) { if (k === "set") { if (at > t) return v; v = to; from = at; } else if (k === "to") { if (at > t) return v + ((to - v) * (t - from)) / (at - from); v = to; from = at; } } return v; };
  /** What comes out from the time a on, n samples: every node through its gains. As in the browser: a sound begins at the sample nearest to its time, and what a gain is, is asked at the time of every sample. */
  const out = (a, n) => { const A = Math.round(a * RATE); return Float64Array.from({ length: n }, (_, i) => { const t = (A + i) / RATE; let s = 0; for (const { buffer: b, at, from, stopAt, out: g } of ctx.nodes) { const k = A + i - Math.round(at * RATE) + Math.round(from * RATE); if (A + i < Math.round(at * RATE) || k >= b.n || (stopAt !== undefined && t >= stopAt)) continue; let v = b.pcm[k]; for (let e = g; e?.gain; e = e.out) v *= gainAt(e, t); s += v; } return s; }); };
  const whole = tone(4, 200, 0.1, (t) => 0.6 + 0.4 * Math.sin(3 * t)), n = whole.pcm.length, coming = (s) => { const c = { pcm: new Float32Array(n), rate: RATE, there: 0, loud: loudness(whole), top: 0.1 }; c.more = (to) => { c.pcm.set(whole.pcm.subarray(c.there, to * RATE), c.there); c.there = to * RATE; return c; }; return c.more(s); }, seen = [];
  const p = make(); p.set("same", tone(4, 150, 0.1)); const s = coming(1); p.set("changed", s); check("a part of it is not all of it", !p.has("changed") && p.sound("changed") === s); p.subscribe(() => seen.push(p.getState())); p.play("changed"); const T = ctx.nodes[0].at, n1 = p.getState().n;
  check("a part is there: it plays, as long as the whole will be", p.getState().playing === "changed" && p.getState().seconds === 4 && ctx.nodes.length === 1 && ctx.nodes[0].buffer.n === RATE);
  ctx.currentTime = T + 0.4; s.more(1.02); p.set("changed", s); check("next to nothing more: that waits for the next one", ctx.nodes.length === 1); s.more(2.2); p.set("changed", s); check("the next part lies behind it, long before its turn; nobody is told", ctx.nodes.length === 2 && near(ctx.nodes[1].at, T + 0.99) && seen.length === 1);
  ctx.nodes[0].onended?.(); check("the first one ends: it goes on", p.getState().playing === "changed"); ctx.currentTime = T + 1.9; s.more(4); p.set("changed", s); check("all of it is there", p.has("changed") && ctx.nodes.length === 3 && p.getState().playing === "changed");
  const g = playing()[0].out.out.line.find((e) => e[0] === "to")[1], y = out(T, n), off = y.reduce((m, v, i) => (i < 0.008 * RATE || i > n - 0.02 * RATE - 2 ? m : Math.max(m, Math.abs(v - g * whole.pcm[i]))), 0); check("what comes out is the sound, also where the parts meet", off < 1e-6 * g, off.toExponential(1)); check("... as loud as all of it would be", near(loudness({ rate: RATE, pcm: whole.pcm.map((v) => v * g) }), -24, 0.05));
  ctx.nodes[2].onended(); check("its end is its end", p.getState().playing === null && !p.getState().dry); p.play("changed"); check("once more: in one go, as loud as before, and it says that it has begun anew, for the bar in the button", p.getState().n > n1 && readFileSync(new URL("../../src/voice-preview/ui/Result.jsx", import.meta.url), "utf8").includes('className="vs-run" key={playing.n}') && ctx.nodes.length === 4 && ctx.nodes[3].buffer.n === n && ctx.nodes[3].out.line.find((e) => e[0] === "to")[1] === g); p.stop();

  { // the next part does not come, or too late
    const q = make(), d = coming(1.2), told = []; q.subscribe(() => told.push(q.getState())); q.set("changed", d); q.play("changed"); const t = ctx.nodes[0].at, z = out(t, 1.3 * RATE); check("the next part does not come: it has faded out by then, nothing breaks off", Math.abs(z[Math.round(1.2 * RATE) - 2]) < 1e-3 && Math.max(...z.slice(1.1 * RATE, 1.17 * RATE)) > 0.02 && z.slice(1.2 * RATE + 1).every((v) => v === 0));
    check("... that no sound comes out is not said before all of it should have been heard", [...timers.values()].some((v) => near(v.ms, 5500, 60)) && ![...timers.values()].some((v) => v.ms > 1500 && v.ms < 5400)); ctx.currentTime = t + 1.175; d.more(4); q.set("changed", d); check("one that comes as it fades out is too late", ctx.nodes.length === 1 && q.has("changed")); ctx.nodes[0].onended(); check("... it says that it has run dry", q.getState().playing === null && q.getState().dry && !q.getState().silent && told.length === 2); q.play("changed"); check("... and plays from the beginning, all of it", ctx.nodes[1].from === 0 && ctx.nodes[1].buffer.n === n && !q.getState().dry); q.close(); }
  { const q = make(), d = coming(1.2); q.set("changed", d); q.play("changed"); ctx.currentTime += 0.3; d.more(2.5); q.set("changed", d); q.stop(); check("stopped: every part of it, also the one whose turn has not come", ctx.nodes.length === 2 && ctx.nodes.every((v) => v.stopAt !== undefined) && q.getState().playing === null); const k = ctx.nodes.length; d.more(4); q.set("changed", d); check("... what comes later does not begin by itself", ctx.nodes.length === k && q.has("changed")); q.close(); }
  { const q = make(), d = coming(2); q.set("same", tone(4, 150, 0.1)); q.set("changed", d); q.play("same"); ctx.currentTime += 0.7; q.play("changed"); check("in the place of the other one: from where that was", near(playing().at(-1).from, 0.7) && playing().at(-1).buffer.n === 2 * RATE); ctx.currentTime += 0.3; d.more(4); q.set("changed", d); check("... the next part at its own moment", near(ctx.nodes.at(-1).at - ctx.nodes[1].at, 2 - 0.01 - 0.7)); q.set("changed", tone(4, 300, 0.1)); check("another sound in its place: it stops", q.getState().playing === null && playing().length === 0); q.close(); }

  { // pressed at any moment: where a part begins it is not heard twice as loud, not for one sample
    let most = 0, first = 0; for (let k = 0; k < 40; k++) { const q = make(), d = coming(9620 / RATE); q.set("changed", d); q.unlock(); ctx.currentTime = (k * 37 * 128) / RATE; q.play("changed"); const t = ctx.nodes[0].at; for (const to of [20981, 28345, 46420, n]) { d.more(to / RATE); // (where the tone is not just at nought)
       q.set("changed", d); } const y = out(t, 3.5 * RATE), g = ctx.nodes[0].out.out.line.find((e) => e[0] === "to")[1]; first = Math.max(first, Math.abs(y[0]), Math.abs(y[1])); for (let i = 200; i < y.length; i++) most = Math.max(most, Math.abs(y[i] - g * whole.pcm[i]) / g); q.close(); }
    check("pressed at 40 moments: what comes out is the sound every time", most < 1e-9 && first < 1e-3, [most, first].map((v) => v.toExponential(1))); }
  { const q = make(), d = coming(1.2); q.set("changed", d); q.unlock(); ctx.currentTime = 3; ctx.work = 0.04; q.play("changed"); const [a] = ctx.nodes, f = a.out.out.line; check("a slow page: the work is done before the clock is asked, so it begins with its beginning, and comes in softly", a.from === 0 && a.at >= ctx.currentTime && f.some((e) => e[0] === "set" && e[1] === 0 && e[2] === a.at) && f.find((e) => e[0] === "to")[2] > a.at && gainAt(a.out.out, a.at - 1e-9) === 0);
    ctx.work = 0; d.more(4); q.set("changed", d); check("... and the next part lies where it belongs", near(ctx.nodes[1].at - a.at, 1.19, 1e-9)); q.close(); }
  { const q = make(), d = coming(1.2); q.set("changed", d); q.unlock(); ctx.currentTime = 3; ctx.held = 0.3; q.play("changed"); ctx.held = 0; const [a] = ctx.nodes; d.more(4); q.set("changed", d); check("held up just as it is ordered: it begins that much later, the next part and its way in and out, too", near(a.at, 3.3, 1e-9) && a.from === 0 && near(ctx.nodes[1].at - a.at, 1.19, 1e-9) && a.out.out.line.some((e) => e[0] === "to" && near(e[2], a.at + 0.008, 1e-9)) && a.out.line.some((e) => near(e[2], a.at + 1.2, 1e-9))); q.close(); }
  for (const [left, there] of [[0.15, true], [0.12, false]]) { const q = make(), d = coming(1.2); q.set("changed", d); q.unlock(); ctx.baseLatency = 0.1; q.play("changed"); const [a] = ctx.nodes; if (there) check("a sound card that takes .1 s at once: what it has already is not counted on, a sound begins behind it", a.at >= 0.1); ctx.currentTime = a.at + 1.2 - left; d.more(4); q.set("changed", d); check(there ? "... the next part in time" : "... or too late, and then it is not joined at all", ctx.nodes.length === (there ? 2 : 1)); a.onended(); check(there ? "... goes on" : "... it says so", q.getState().dry === !there); q.close(); }
  { const q = make(), d = coming(0), told = []; q.set("same", tone(4, 150, 0.1)); q.set("changed", d); q.subscribe(() => told.push(1)); check("nothing of it is there yet: it cannot begin, and nobody is told that it plays", !q.ready("changed") && q.play("changed") === false && told.length === 0); d.more(0.03); check("... next to nothing: the same", !q.ready("changed") && q.play("changed") === false); d.more(0.5); check("... then it can", q.ready("changed")); q.play("same"); ctx.currentTime += 0.3; check("... also where the other one is by now", q.ready("changed")); ctx.currentTime += 0.3; check("... but not when that is further than what is there: the other one goes on", !q.ready("changed") && q.play("changed") === false && q.getState().playing === "same" && playing().length === 1); d.more(4); check("all of it always", q.ready("changed")); q.close(); }
}

console.log("it does not come out");
{
  const p = make(); p.set("same", tone(2, 200, 0.1)); p.play("same"); run(3500); check("1.5 s after its end it has not ended: it says so", p.getState().silent && p.getState().playing === null); p.play("same"); check("the next press takes it back", !p.getState().silent && p.getState().playing === "same"); p.close();
  const q = createPlayback({ createContext: () => { throw new Error("made up"); } }), warn = console.warn; console.warn = () => {}; q.set("same", tone(1, 200, 0.1)); q.unlock(); check("no sound on this device: it says so and does not break", q.play("same") === false && q.getState().silent);
  const r = make(); r.set("same", tone(2, 200, 0.1)); r.set("changed", tone(2, 300, 0.1)); r.play("same"); ctx.createBuffer = () => { throw new Error("made up"); }; check("the other one cannot be played: it says so, and what was heard does not go on by itself", r.play("changed") === false && r.getState().silent && r.getState().playing === null && playing().length === 0); r.close(); console.warn = warn;
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
