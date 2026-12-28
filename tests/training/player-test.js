// player-test.js — the page's voice in Training (src/training/player.js): one sound at a time, "the page is speaking" exactly as long as it plays.
//
//   node tests/training/player-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";

const { check, done } = makeChecker();
let now = 0, ids = 0; const timers = new Map();
globalThis.setTimeout = (fn, ms) => { timers.set(++ids, { fn, at: now + ms }); return ids; };
globalThis.clearTimeout = (id) => { timers.delete(id); };
const pass = (ms) => { now += ms; for (const [id, t] of [...timers]) if (t.at <= now) { timers.delete(id); t.fn(); } };
const { createPlayer, gainFor, startOf } = await import("../../src/training/player.js"), { loudness } = await import("../../src/training/loudness.js");

function setUp({ state = "suspended", refuses = false, breaks = null, latency = 0 } = {}) {
  const contexts = [], said = [], lasts = [];
  const createContext = () => {
    if (breaks === "context") throw new Error("no sound here");
    const c = {
      state, resumed: 0, nodes: [], gains: [], destination: {}, currentTime: 5, outputLatency: latency,
      resume() { c.resumed++; if (refuses) return Promise.reject(new Error("no press")); c.state = "running"; return Promise.resolve(); },
      createBuffer: (channels, length, rate) => ({ length, rate, copyToChannel(x) { this.x = x; } }),
      createBufferSource() { const n = { connect() {}, disconnect() { n.gone = true; }, start(at, from) { if (breaks === "start") throw new Error("cannot"); n.from = from; }, stop() { n.stopped = true; } }; c.nodes.push(n); return n; },
      createGain() { const g = { steps: [], connect() {}, disconnect() {} }; g.gain = Object.fromEntries(["setValueAtTime", "linearRampToValueAtTime", "setTargetAtTime", "cancelScheduledValues"].map((k) => [k, (...a) => g.steps.push([k, ...a])])); c.gains.push(g); return g; },
      close() { c.state = "closed"; return Promise.resolve(); },
    };
    contexts.push(c); return c;
  };
  return { contexts, said, player: createPlayer({ createContext, speaking: (on, later) => { said.push(on); if (!on) lasts.push(later); } }), lasts };
}
const sound = { pcm: new Float32Array(48000), rate: 48000 };

{
  const { contexts, said, player } = setUp(), states = []; player.subscribe((s) => states.push(s.playing));
  check("no context before a press", contexts.length === 0);
  player.unlock(); check("a press opens it, and nothing sounds", contexts.length === 1 && contexts[0].state === "running" && said.length === 0);
  const first = player.play(sound, { name: "usual", from: 0.25 });
  check("it plays, from the place asked for, and the page is speaking", player.getState().playing === "usual" && player.getState().from === 0.25 && contexts[0].nodes[0].from === 0.25 && said.join() === "true");
  check("to hear a voice from its first sound: .4 s before its first pitch, or from the beginning", Math.abs(startOf(0.52) - 0.12) < 1e-9 && startOf(0.3) === 0);
  const second = player.play(sound, { name: "example" });
  check("another sound: the first stops before it", await first === "stopped" && contexts[0].nodes[0].stopped && said.join() === "true,false,true" && states.join() === "usual,,example");
  contexts[0].nodes[0].onended?.(); check("...and its late end changes nothing", player.getState().playing === "example");
  contexts[0].nodes[1].onended();
  check("the end is told, the page is quiet, the context stays for the next", await second === "end" && player.getState().playing === null && said.at(-1) === false && contexts[0].state === "running" && contexts.length === 1);
  player.stop(); check("stop with nothing playing says nothing", said.length === 4);
  const third = player.play(sound); player.close();
  check("close: quiet, and the buffers are let go", await third === "stopped" && said.at(-1) === false && contexts[0].state === "closed");
  player.play(sound); check("usable again after it", contexts.length === 2 && player.getState().playing === "sound"); player.close();
}
{
  const { said, player } = setUp({ refuses: true }), over = player.play(sound, { name: "x" });
  pass(1500); check("a browser that lets nothing out yet: still waiting while the sound could play", player.getState().playing === "x");
  pass(1100); check("...then the page is quiet again and does not stay deaf", await over === "silent" && player.getState().playing === null && said.join() === "true,false");
  check("...and says that nothing came out, until the next sound", player.getState().silent && (player.play(sound), !player.getState().silent)); player.stop();
}
{
  const { contexts, said, player } = setUp();
  check("nothing to play: nothing happens", await player.play(null) === "stopped" && await player.play({ pcm: new Float32Array(0), rate: 48000 }) === "stopped" && await player.play(sound, { from: 1 }) === "stopped" && said.length === 0 && contexts.length === 0);
}
{ // no click, and a sound that breaks off
  const { contexts, said, lasts, player } = setUp({ latency: 0.2 }), over = player.play(sound), [g] = contexts[0].gains, [n] = contexts[0].nodes;
  check("it comes up from nothing and goes down to nothing", g.steps[0].join() === "setValueAtTime,0,5" && g.steps[1][0] === "linearRampToValueAtTime" && g.steps[1][2] - 5 < 0.02 && g.steps.at(-1).join() === "linearRampToValueAtTime,0,6");
  player.stop(); check("stopped in the middle: down first, then off", await over === "stopped" && g.steps.at(-1).slice(0, 2).join() === "setTargetAtTime,0" && n.stopped && !n.gone); n.onended(); check("...and let go", n.gone);
  check("a late loudspeaker: the page speaks until it is over there", lasts.join() === "200" && said.join() === "true,false");
  for (const breaks of ["start", "context"]) { const b = setUp({ breaks }); globalThis.console.warn = () => {}; check(`a sound that cannot be played (${breaks}): told, and the page is not speaking`, await b.player.play(sound) === "silent" && b.said.at(-1) !== true && b.player.getState().playing === null && b.player.getState().silent); }
}
{ // loudness (ITU-R BS.1770: a 997 Hz tone of full scale in one channel is -3.01 LUFS)
  const tone = (rate, hz, amp, seconds = 2, quiet = 0) => ({ pcm: Float32Array.from({ length: (seconds + quiet) * rate }, (_, i) => (i < seconds * rate ? amp * Math.sin((2 * Math.PI * hz * i) / rate) : 0)), rate });
  const at = [16000, 44100, 48000].map((r) => loudness(tone(r, 997, 1)));
  check("the standard's own tone, at every rate", at.every((v) => Math.abs(v + 3.01) < 0.1), at.map((v) => v.toFixed(2)).join()); check("silence is silence", loudness(tone(48000, 997, 0)) === -Infinity);
  check("rests do not make it softer", Math.abs(loudness(tone(48000, 300, 0.1)) - loudness(tone(48000, 300, 0.1, 2, 3))) < 0.5);
  const heard = [0.01, 0.05, 0.3].map((amp) => { const s = tone(48000, 200, amp); return loudness(s) + 20 * Math.log10(gainFor(s)); });
  check("soft and loud takes come out equally loud", Math.max(...heard) - Math.min(...heard) < 0.1, heard.map((v) => v.toFixed(1)).join());
  const click = { pcm: new Float32Array(48000), rate: 48000 }; click.pcm[100] = 0.5; check("...never over full scale, and silence stays silent", gainFor(click) * 0.5 <= 0.9 && gainFor({ pcm: new Float32Array(4800), rate: 48000 }) === 0);
}
done();
