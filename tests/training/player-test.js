// player-test.js — the page's voice in Training (src/training/player.js): one sound at a time, "the page is speaking" exactly as long as it plays.
//
//   node tests/training/player-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";

const { check, done } = makeChecker();
let now = 0, ids = 0; const timers = new Map();
globalThis.setTimeout = (fn, ms) => { timers.set(++ids, { fn, at: now + ms }); return ids; };
globalThis.clearTimeout = (id) => { timers.delete(id); };
const pass = (ms) => { now += ms; for (const [id, t] of [...timers]) if (t.at <= now) { timers.delete(id); t.fn(); } };
const { createPlayer } = await import("../../src/training/player.js");

function setUp({ state = "suspended", refuses = false } = {}) {
  const contexts = [], said = [];
  const createContext = () => {
    const c = {
      state, resumed: 0, nodes: [], destination: {},
      resume() { c.resumed++; if (refuses) return Promise.reject(new Error("no press")); c.state = "running"; return Promise.resolve(); },
      createBuffer: (channels, length, rate) => ({ length, rate, copyToChannel(x) { this.x = x; } }),
      createBufferSource() { const n = { connect() {}, disconnect() {}, start(at, from) { n.from = from; }, stop() { n.stopped = true; } }; c.nodes.push(n); return n; },
      close() { c.state = "closed"; return Promise.resolve(); },
    };
    contexts.push(c); return c;
  };
  return { contexts, said, player: createPlayer({ createContext, speaking: (on) => said.push(on) }) };
}
const sound = { pcm: new Float32Array(48000), rate: 48000 };

{
  const { contexts, said, player } = setUp(), states = []; player.subscribe((s) => states.push(s.playing));
  check("no context before a press", contexts.length === 0);
  player.unlock(); check("a press opens it, and nothing sounds", contexts.length === 1 && contexts[0].state === "running" && said.length === 0);
  const first = player.play(sound, { name: "usual", from: 0.25 });
  check("it plays, from the place asked for, and the page is speaking", player.getState().playing === "usual" && player.getState().from === 0.25 && contexts[0].nodes[0].from === 0.25 && said.join() === "true");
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
  pass(1100); check("...then the page is quiet again and does not stay deaf", await over === "stopped" && player.getState().playing === null && said.join() === "true,false");
}
{
  const { contexts, said, player } = setUp();
  check("nothing to play: nothing happens", await player.play(null) === "stopped" && await player.play({ pcm: new Float32Array(0), rate: 48000 }) === "stopped" && await player.play(sound, { from: 1 }) === "stopped" && said.length === 0 && contexts.length === 0);
}
done();
