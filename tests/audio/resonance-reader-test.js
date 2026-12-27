// resonance-reader-test.js — whose value the one resonance line shows (src/audio/resonanceReader.js), Settings' choice and its words
// (src/utils/resonanceReaderSetting.js), and what the page makes of the trained network's values: states and words (src/resonance-net/rowState.js, asOfNow.js,
// src/components/cueStripModel.js). The start: start-mark-test.js. The hook and the graph with both readers: tests/resonance-net/lifecycle-test.js.
//
//   node tests/audio/resonance-reader-test.js
import { readFileSync } from "node:fs";
import { createResonanceReader } from "../../src/audio/resonanceReader.js";
import { bandsFor, cueRowStates, cueSummary, dotOpacity, highlightFor, NET_QUIET_WORDS, NET_UNCLEAR_WORDS, resonanceHeader, shownResonance } from "../../src/components/cueStripModel.js";
import { createLastMinuteLines } from "../../src/components/lastMinuteLines.js";
import { createResonanceTrace } from "../../src/components/resonanceTraceModel.js";
import { AS_OF_NOW, isOfNow } from "../../src/resonance-net/asOfNow.js";
import { createHeld, NET_HELD, NET_ROW } from "../../src/resonance-net/rowState.js";
import { loadResonanceReader, RESONANCE_READER_DEFAULT, RESONANCE_READER_KEY, RESONANCE_READERS, resonanceReaderText, saveResonanceReader } from "../../src/utils/resonanceReaderSetting.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";
const { check, done } = makeChecker(), src = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8"), near = (a, b, e = 1e-9) => Math.abs(a - b) < e;

const REF = { menMedian: -0.08, womenMedian: 0.12, men: { q10: -0.14, q90: -0.02 }, women: { q10: 0.04, q90: 0.18 }, readers: { men: 7, women: 8 } }; // one step = 20 %
const post = (t, u, more) => ({ type: "net", t, u, sure: u !== null, quietS: 0, missedS: 0, goneS: 0, heardS: 0, softS: 0, voice: true, voicedS: 1, clock: null, ms: 20, ...more }), status = (s, more) => ({ type: "status", status: s, ...more });
const earlier = (u, more) => ({ type: "state", u, verdict: "score", narrowband: { on: false, decided: true }, ...more });

{ // who draws
  let told = 0; const r = createResonanceReader(() => { told++; });
  check("before anything: the earlier reading, which has nothing yet", r.draws() === "earlier" && r.snapshot() === null && r.state().status === "idle");
  r.net(status("loading")); r.net(status("ready", { scale: REF })); check("ready, no word yet: still the earlier one", r.draws() === "earlier" && r.state().status === "ready");
  r.net(post(1, null)); check("neither has a value: the network, so that its first value shows at once", r.draws() === "net" && r.snapshot().u === null && r.snapshot().ref === REF);
  const e = earlier(1.5); r.earlier(e); check("the earlier one's first value does not take the line back", r.draws() === "net" && r.snapshot().u === null && r.snapshot().verdict === "score");
  r.net(post(1.04, 0.4)); check("the snapshot: the network's value and the earlier worker's two verdicts", r.snapshot().reader === "net" && r.snapshot().u === 0.4 && r.snapshot().narrowband === e.narrowband);
  r.net(status("slow")); check("it pauses: the earlier reading's own post, as it is", r.draws() === "earlier" && r.snapshot() === e && r.state().status === "slow");
  r.net(status("ready", { scale: REF })); r.net(post(30, null)); check("back without a value: the earlier line is not cut off for nothing", r.draws() === "earlier"); r.net(post(33, 0.6)); check("...with its first one it draws", r.draws() === "net");
  { const q = createResonanceReader(); q.earlier(earlier(1.5)); q.net(status("ready", { scale: REF })); q.net(post(1, null, { rough: { u: null } })); const none = q.draws(); q.net(post(2, null, { rough: { u: 0.9 } })); check("...with a rough one too", none === "earlier" && q.draws() === "net" && q.snapshot().rough.u === 0.9); }
  r.heardTo(35.9); check("late by less than 3 s: nothing", r.draws() === "net"); const n = told; r.heardTo(36.1); check("no word for 3 s of sound: it hangs, the earlier reading draws and the page is told once", r.draws() === "earlier" && r.state().status === "slow" && told === n + 1); r.heardTo(36.2); check("...once", told === n + 1);
  r.net(post(36.2, 0.7)); check("it speaks again", r.draws() === "net" && r.state().status === "ready");
  r.heardTo(0.5); check("the audio clock was set back: not taken for a hang", r.state().status === "ready"); r.net(post(0.5, 0.7)); check("...and it goes on", r.draws() === "net");
  r.earlier(null); check("the earlier one has none: the network does not need it", r.draws() === "net" && r.snapshot().u === 0.7 && r.snapshot().verdict === null);
  r.net(status("error", { reason: "run" })); r.net(status("ended")); check("what went wrong stays after Mic off", r.state().status === "error" && r.state().reason === "run" && r.draws() === "earlier" && r.snapshot() === null); r.net(status("idle")); check("...until it is switched off", r.state().status === "idle" && r.state().reason === null);
}
{ // any order of messages: a value never comes with the other one's scale, and never from a network that does not run
  let seed = 7, bad = "", nets = 0, olds = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let run = 0; run < 200 && !bad; run++) {
    const r = createResonanceReader(); let t = 0, runs = false, heard = 0;
    for (let i = 0; i < 200; i++) {
      const x = rnd(); t += 0.04;
      if (x < 0.5) { if (runs) { r.net(post(t, rnd() < 0.2 ? null : rnd())); heard = t; } }
      else if (x < 0.8) r.earlier(rnd() < 0.1 ? null : earlier(10 + rnd()));
      else if (x < 0.9) { t += rnd() < 0.1 ? 4 : 0; r.heardTo(t); }
      else { const s = ["ready", "slow", "error", "loading", "idle", "ended"][Math.floor(rnd() * 6)]; r.net(status(s, s === "ready" ? { scale: REF } : {})); runs = s === "ready"; }
      const s = r.snapshot(); if (!s) continue;
      if (s.reader === "net") { nets++; if (!runs || s.ref !== REF || s.u > 1 || t - heard > 3.1) bad = `run ${run}, message ${i}: ${JSON.stringify(s)}`; } else { olds++; if (s.u !== null && s.u < 10) bad = `run ${run}, message ${i}`; }
    }
  }
  check("40,000 messages in any order: no value on the other one's scale, none of a network that does not run", !bad && nets > 5000 && olds > 5000, bad || `${nets} of the network, ${olds} of the earlier reading`);
}
{ // "needs running speech": the earlier worker's verdict, five times a second -> the words
  const { inS, outS } = NET_HELD, run = (verdicts) => { const h = createHeld(); return [...verdicts].map((v, i) => { h.take(v === "h", i / 5); return h.is(i / 5) ? "h" : "."; }).join(""); };
  check("they come when the verdict has stood for a while, stay over a short gap and go after a longer one", inS === 0.2 && outS === 0.8 && run("..h...hh...hh....hh.....") === ".......hhhhhhhhh..hhhh..");
  const r = createResonanceReader(), tell = (t, verdict) => { r.net(post(t, 0.4)); r.earlier(earlier(1, { verdict })); return r.snapshot().verdict; }; r.net(status("loading")); r.net(status("ready", { scale: REF }));
  check("in the snapshot: not with the first verdict, with the second", tell(1, "sustained") === null && tell(1.2, "sustained") === "sustained" && tell(1.4, "score") === "sustained" && r.snapshot().heldAt === 1.2);
  r.earlier(null); for (let t = 1.44; t < 2.5; t += 0.04) r.net(post(t, 0.4)); check("...and not for ever when that worker says nothing more", r.snapshot().verdict === null);
  tell(3, "sustained"); tell(3.2, "sustained"); r.net(status("loading")); r.net(status("ready", { scale: REF })); r.net(post(0.04, 0.4)); check("a new session: nothing is held", r.snapshot().verdict !== "sustained" && r.snapshot().heldAt === -Infinity);
}
{ // Settings
  const kept = {}, box = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }, blocked = () => { throw new Error("no"); };
  check("the network by default, also with a word nobody knows or without site data", RESONANCE_READER_DEFAULT === "net" && loadResonanceReader(() => box) === "net" && loadResonanceReader(blocked) === "net" && loadResonanceReader(() => ({ getItem: () => "x" })) === "net");
  saveResonanceReader("earlier", () => box); saveResonanceReader("earlier", blocked); check("kept, apart from the pitch reader's", kept[RESONANCE_READER_KEY] === "earlier" && Object.keys(kept).length === 1 && loadResonanceReader(() => box) === "earlier");
  const cases = [["earlier", "idle"], ["earlier", "loading"], ["earlier", "ready"], ["net", "ready"], ["earlier", "slow"], ["earlier", "error", "browser"], ["earlier", "error", "load"], ["earlier", "error", "reload"], ["earlier", "error", "run"]], words = cases.map((c) => resonanceReaderText("net", ...c));
  check("a word for each thing that can happen, all different, plain and short, and it says who draws", new Set(words).size === cases.length && words.every((w) => /^[A-Z].*\.$/.test(w) && w.length <= 130 && !/[_{}]|undefined|WebAssembly|worker/.test(w)) && words.filter((w) => w.startsWith("The earlier reading draws the line")).length === 7 && /microphone off and on/.test(resonanceReaderText("net", "earlier", "error", "load")) && resonanceReaderText("earlier", "earlier", "error", "load") === "The earlier reading draws the line.", words.join(" | "));
  const app = src("src/App.jsx"), settings = src("src/components/DataManagement.jsx");
  check("Settings shows the choice; Delete all data brings the default back", RESONANCE_READERS.length === 2 && /options=\{RESONANCE_READERS\} value=\{resonanceReader\}/.test(settings) && /setResonanceReaderState\(loadResonanceReader\(\)\)/.test(app) && /setResonanceReader\(resonanceReader === "net"\)/.test(app) && /resonanceNetStatus=\{resonanceNetStatus\}/.test(app));
  check("\"Likely heard as\" and the hold of the last values keep the earlier reading, untouched", /useShownVoice\(\{[^}]*resonanceRef: resonanceWarpRef, resonanceStatus: earlierStatus \}\)/.test(app) && /<HeardAsPanel[^]*?resonanceRef=\{resonanceWarpRef\}/.test(src("src/components/CombinedDashboard.jsx")));
}

console.log("\nthe row and the line");
const snap = (more) => ({ reader: "net", ref: REF, t: 1, u: 0.4, sure: true, quietS: 0, missedS: 0, goneS: 0, heardS: 0, softS: 0, voicedS: 1, voice: true, verdict: "score", narrowband: { on: false }, ...more });
const state = (more, flags) => { const p = { pitchVoiced: true, pitchHolding: true, quiet: false, noPitch: false, pitchLevel: 180, workerStatus: "ready", ...flags }, s = snap(more); return shownResonance(cueRowStates({ ...p, snap: s }).resonance, { ...p, snap: s }); };
{
  const NONE = { pitchVoiced: false, pitchHolding: false, quiet: true }, HELD = { pitchVoiced: false, pitchHolding: true, quiet: true }, CREAK = { pitchVoiced: false, pitchHolding: false, quiet: true, noPitch: true }, OTHER = { ...HELD, noPitch: "quieter" };
  const { dimS, unreadS, talkS } = NET_ROW, gone = (s, more) => ({ sure: false, goneS: s, heardS: s, ...more });
  check("of now, with a pitch or in creak without one: live", state() === "live" && state({}, CREAK) === "live");
  check("no state of the earlier reading's: nothing settles or waits for its worker", state({}, { workerStatus: "error" }) === "live" && state({ fill: 0.1, voicedS: 0.1, sinceResumeS: 0 }) === "live");
  check("not for longer than the pitch row beside it, and never while that one says that it is somebody else's voice", state({}, HELD) === "holding" && state({}, OTHER) === "holding" && state({}, { ...OTHER, pitchHolding: false }) === "idle");
  check("a gap in the reading that is over in a moment does not dim it", state(gone(dimS)) === "live" && state(gone(dimS + 0.04)) === "holding" && dotOpacity("holding") === 0.5);
  check("a voice that cannot be read: said after a while, dim, with the reason", state(gone(unreadS - 0.04)) === "holding" && state(gone(unreadS)) === "unclear" && state(gone(unreadS), CREAK) === "unclear" && dotOpacity("unclear") === 0.5
    && resonanceHeader("unclear", snap(gone(2))) === NET_UNCLEAR_WORDS && resonanceHeader("unclear", snap(gone(2, { softS: 1.9 }))) === NET_QUIET_WORDS && ![NET_UNCLEAR_WORDS, NET_QUIET_WORDS].includes(resonanceHeader("unclear", { u: 1 })));
  check("after the voice: held, dim, then nothing", state({ quietS: 1, goneS: 0.4 }, HELD) === "holding" && state({ quietS: 6, goneS: 5.4 }, HELD) === "idle" && state({ quietS: 9, goneS: 8.4 }, NONE) === "idle");
  check("a new voice after a long pause: no value of the one before, no words for the moment until there is one, then that it cannot be read", state(gone(9, { heardS: Math.min(talkS, unreadS) - 0.04 })) === "idle" && state(gone(9, { heardS: unreadS })) === "unread");
  check("somebody else's voice is a pause, not an unclear one", state(gone(3), OTHER) === "holding" && state({ u: null, ...gone(3) }, OTHER) === "idle");
  const none = (heardS, more) => ({ u: null, sure: false, quietS: Infinity, goneS: Infinity, heardS, voicedS: heardS, ...more });
  check("no value yet: after a while, keep talking; nobody speaks: nothing; too soft to be read: said", state(none(talkS)) === "idle" && state(none(talkS + 0.1)) === "warming" && state(none(talkS + 0.1), NONE) === "idle" && state(none(unreadS, { softS: unreadS, voicedS: 0 })) === "unread" && resonanceHeader("unread", snap(none(2, { softS: 2 }))) === NET_QUIET_WORDS);
  check("five seconds of the user's voice without a value: more talking does not help, and nobody is told to", state(none(4.9)) === "warming" && state(none(5)) === "unread" && resonanceHeader("unread", snap(none(5))) === NET_UNCLEAR_WORDS && state(none(9), NONE) === "idle");
  check("a voice that never had a value begins again after a pause: nothing said until this sound was heard for a while, then that it cannot be read", state(none(0.1, { voicedS: 9, softS: 0.1 })) === "idle" && state(none(unreadS - 0.04, { voicedS: 9 })) === "idle" && state(none(unreadS, { voicedS: 9 })) === "unread");
  check("phone-quality sound and a held vowel, by the earlier worker: paused; dim", state({ narrowband: { on: true } }) === "narrowband" && state({ verdict: "sustained" }) === "sustained" && state({ verdict: "sustained", u: null, sure: false, quietS: Infinity, goneS: Infinity, missedS: 6 }) === "sustained" && state({ verdict: "sustained", quietS: 1, goneS: 0.4 }, HELD) === "holding");
  check("what was heard while a note was held does not stand at full strength when the words go; the next moment that counts does", state({ t: 9, quietS: 0.2, goneS: 0, heldAt: 8.9 }) === "holding" && state({ t: 9, quietS: 0.04, goneS: 0, heldAt: 8.9 }) === "live");
  check("before the first value the voice before a pause counts for \"keep talking\"", state(none(0.1, { voicedS: talkS + 0.1 })) === "warming" && state(gone(9, { heardS: 0.1, voicedS: 20 })) === "idle");
  check("another voice in the earlier reading's window does not matter here", shownResonance("live", { quiet: false, snap: snap(), following: true }) === "live");
  check("quiet is the page's own", AS_OF_NOW.quietS * 1000 === Number(/QUIET_AFTER_MS = (\d+)/.exec(src("src/components/useShownVoice.js"))[1]) && isOfNow(snap()) && !isOfNow(snap({ quietS: 0.66 })));
}
{ // bands and outline from the weights
  const b = bandsFor("resonance", REF), x = (v) => ((v + 0.08) / 0.2 + 1) / 3.2;
  check("the bands and the typical speakers come from the weights' own scale", near(b.men.x0, x(-0.14)) && near(b.men.x1, x(-0.02)) && near(b.women.x0, x(0.04)) && near(b.women.x1, x(0.18)) && near(b.men.xm, 1 / 3.2) && near(b.women.xm, 2 / 3.2));
  const h = (d, ref = REF) => highlightFor("resonance", d, ref); check("the outline: a band, or the gap between the two; none where they overlap", near(h("feminine").x0, b.women.x0) && near(h("masculine").x1, b.men.x1) && near(h("androgynous").x0, b.men.x1) && near(h("androgynous").x1, b.women.x0) && h("androgynous", { ...REF, men: { q10: -0.1, q90: 0.05 } }) === null);
}
{ // the words
  check("no start: said", resonanceHeader("live", snap()) === "no start set");
  check("read aloud: the same words, with the bands of the weights", cueSummary("resonance", { state: "live", snap: snap({ u: 0.1 }), start: 0.4, said: -1, vtlnRef: REF }) === "Resonance (approximate): inside the typical men's band, darker than your start.");
  check("past the end of the scale", resonanceHeader("live", snap({ u: 3 }), 2.4, 1, 1) === "brighter than the scale");
  check("the earlier reading's rule is as it was", resonanceHeader("live", { u: 1.6 }, 1.2, 0, 0) === "brighter than your start" && resonanceHeader("live", { u: 1.4 }, 1.2, 0, 1) === "about where you started");
}
{ // the graph and the last minute hold one reader's points
  const g = createResonanceTrace(), L = createLastMinuteLines(() => 1000), feed = () => L.addResonance(g.points, g.meta()); g.subscribe(feed); L.addPitch([{ time: 1, pitch: 200, voiced: true }]);
  const A = { men: 1 }, B = { men: 2 }; g.setMeta({ bands: A }); g.push({ time: 100, state: "live", value: 1 }); g.push({ time: 300, state: "live", value: 1 });
  g.setMeta({ reader: "net", bands: B }); check("another reader: an empty graph", g.points.length === 0 && g.meta().bands === B && L.lines().resonance.length === 2 && L.bands() === A);
  g.push({ time: 340, state: "live", value: 0 }); check("...and the last minute begins anew with it, bands too", L.lines().resonance.length === 1 && L.bands() === B);
  g.setMeta({ bands: A }); g.clear(); check("Mic off: the last minute keeps what it has, with its bands", L.lines().resonance.length === 1 && L.bands() === B); L.clear(); check("the next start clears it", L.bands() === null && !L.lines().resonance.length);
}
done();
