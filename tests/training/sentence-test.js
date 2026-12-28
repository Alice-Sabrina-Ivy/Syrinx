// sentence-test.js — how the page asks for a sentence (useSentence, useSilence: src/training/ui/useTurn.js) in the real React, with a made-up microphone (room-lib.js) and a
// made-up person: what stands on the screen when, after a cough, and for somebody of whom hardly anything is heard.
//
//   node tests/training/sentence-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { room } from "./room-lib.js";

// (as much of a page as React asks for before it draws nothing)
const nop = () => {}, el = (tag) => ({ nodeType: 1, nodeName: tag, tagName: tag, namespaceURI: "http://www.w3.org/1999/xhtml", addEventListener: nop, removeEventListener: nop, appendChild: nop, removeChild: nop, insertBefore: nop, setAttribute: nop, textContent: "", style: {}, firstChild: null, childNodes: [] });
globalThis.window = { addEventListener: nop, removeEventListener: nop, event: undefined, location: { protocol: "http:" }, HTMLIFrameElement: class {} };
globalThis.document = { nodeType: 9, addEventListener: nop, removeEventListener: nop, hidden: false, createElement: el, documentElement: el("HTML"), body: el("BODY"), activeElement: null, defaultView: globalThis.window };
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { act, createElement } = await import("react"), { createRoot } = await import("react-dom/client"), { useSentence, useSilence } = await import("../../src/training/ui/useTurn.js");
const { check, done } = makeChecker(), near = (a, b, d) => Math.abs(a - b) <= d;

/** Somebody says the sentence (voiced s of voice) a second after each turn has begun, and again when the page has not heard it yet. cough: they cough first; press: Done so
 * many s after the voice; whole: useSentence's; n: so many sentences; helped: when the page has stopped they press Try again, and are heard. -> what stood there when: [[s, "part"], ..], what was taken, how often they spoke */
async function visitor({ voiced, cough = false, press = null, whole, upTo = 70, only = Infinity, n = 1, helped = false }) {
  const all = [voiced].flat();
  const r = room(), seen = [], takes = []; let t = 0, on = true, stops = 0, said, turn = null, line = null, spoke = 0, begin = null, pressed = false;
  const speak = () => { if (!on || said.lost || spoke >= only) return; voiced = all[Math.min(spoke, all.length - 1)]; begin = t + (cough && !spoke ? 3.2 : 1); pressed = false; spoke++; };
  function Asks() {
    said = useSentence(on, (take) => { takes.push(take); on = takes.length < n; }, takes.length, whole); const silent = useSilence(said.turn, 8);
    const now = said.lost ? "lost" : silent === "noise" ? "not yet, after a noise" : silent ? "silent" : said.why ?? "asks"; if (now !== line) { line = now; seen.push([t, now]); if (silent === "noise") speak(); } if (said.turn && said.turn !== turn) { turn = said.turn; speak(); } return null;
  }
  const box = el("DIV"); box.ownerDocument = globalThis.document; const root = createRoot(box); await act(async () => root.render(createElement(Asks)));
  const talks = (s) => (cough && s <= 0.5 ? [9, 320, true] : [9, begin !== null && t > begin && t <= begin + voiced ? 200 : null, begin !== null && t > begin && t <= begin + voiced]);
  while (on && (!said.lost || helped) && t < upTo) {
    if (said.lost) { stops++; await act(async () => said.retry()); }
    t += 0.025; await act(async () => { r.run([talks(t)], 0.025); });
    if (press !== null && !pressed && begin !== null && t > begin + voiced + press) { pressed = true; await act(async () => { said.turn?.done(); await new Promise((ok) => { setTimeout(ok, 450); }); }); }
  }
  await act(async () => root.unmount()); return { seen: seen.map(([s, what]) => `${s.toFixed(1)} ${what}`).join(", "), at: (what) => seen.find(([, w]) => w === what)?.[0], takes, spoke, stops, t };
}

{
  const plain = await visitor({ voiced: 2.2 }); check("a sentence: taken at once", plain.takes.length === 1 && plain.seen === "0.0 asks" && near(plain.t, 1 + 2.2 + 1.1, 0.2), `${plain.seen}; ${plain.t}`);
  const cough = await visitor({ voiced: 2.2, cough: true }); check("a cough, and the sentence 2.7 s later: nothing is said about it, the sentence is taken, the cough is not in it", cough.takes.length === 1 && cough.seen === "0.0 asks" && near(cough.takes[0].voicedS, 2.2, 0.15) && cough.takes[0].pts.every((p) => p.hz === 200), cough.seen);
  const half = await visitor({ voiced: 1.2 }); check("a part is asked for once; the second time it is taken", half.takes.length === 1 && half.spoke === 2 && near(half.at("part"), 1 + 1.2 + 2, 0.2), half.seen);
}
{ // what was with one sentence is forgotten with the next, and after Try again
  const two = await visitor({ voiced: [1.2, 1.2, 2.2, 2.2], n: 2 }); check("the second sentence is asked for as the first one was: nothing of its part stays", two.takes.length === 2 && two.spoke === 3 && two.seen.split(", ").at(-1).endsWith("asks"), `${two.seen}; ${two.spoke}`);
  const parts = await visitor({ voiced: 1.2, n: 4 }); check("...a part of it is asked for again, too, and the misses of four sentences do not add up", parts.takes.length === 4 && parts.spoke === 8, `${parts.seen}; ${parts.spoke}`);
  const heard = await visitor({ voiced: 2.2, n: 3 }); check("...three sentences, each heard at once: three turns", heard.takes.length === 3 && heard.spoke === 3 && heard.seen === "0.0 asks", `${heard.seen}; ${heard.spoke}`);
  const again = await visitor({ voiced: [0.3, 0.3, 0.3, 0.3, 0.3, 2.2], helped: true }); check("stopped after three misses; after Try again a noise is let go once more, and the sentence counts", again.stops === 1 && again.takes.length === 1 && again.spoke === 6 && again.seen.split("after a noise").length === 3 && near(again.takes[0].voicedS, 2.2, 0.15), `${again.seen}; ${again.spoke} sayings`);
}
{ // hardly heard: some seconds, a line that is true, three misses, and an end
  for (const [voiced, what] of [[0.3, "unheard"], [0.7, "part"]]) {
    const p = await visitor({ voiced }); check(`${voiced} s of voice are heard: told so within 7 s, then every time; after four sayings the page stops`, !p.takes.length && near(p.at("not yet, after a noise"), 1 + voiced + 2 + 4, 0.3) && p.at(what) > 0 && p.at("lost") > 0 && p.spoke === 4 && p.t < 40, `${p.seen}; ${p.spoke} sayings`);
  }
  const once = await visitor({ voiced: 0.7, press: 3, only: 1, upTo: 12 }); check("...Done, a second after it was let go: it is taken all the same", once.takes.length === 1 && near(once.takes[0].voicedS, 0.7, 0.1) && once.takes[0].ended === "done", `${once.seen}; ${once.takes.length}`);
  const soft = await visitor({ voiced: 0.8, whole: { least: 0.75 } }); check("...a try as long as their usual sentence is never too short", soft.takes.length === 1 && soft.spoke === 1, soft.seen);
  const nobody = await visitor({ voiced: 0, only: 0, upTo: 9 }); check("nobody speaks: asked for the microphone after 8 s, as ever", near(nobody.at("silent"), 8, 0.2) && nobody.at("not yet, after a noise") === undefined, nobody.seen);
}
done("sentence");
