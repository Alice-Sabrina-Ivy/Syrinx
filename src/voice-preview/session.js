// session.js — what Voice Shaper is doing, outside React, for the page visit: a change of tab keeps the sentence and its sliders, and the tab is not
// there while the browser asks for the microphone. Two screens: "say" (one sentence) and "result" (the sliders and the two sounds).
//
// The sentence is held here as well as in the worker (shaper-worker.js), so "As you said it" needs no worker, and a worker that was lost is started again
// with it. The last sentence stays until a new one is there. All of it is in memory only; deleting it, "Delete all data" and leaving the page let go of
// everything, the worker with its memory too.
//
// Of a setting there is one sound, the good one, and it takes a second or two; nothing quicker and rougher is ever played (user decision 2026-12-30). So the waiting is made small: a sound is made once,
// only of a place where a slider was let go, and while somebody listens, the places that their next press leads to are made ahead (wanted()). And it begins as soon as its first part is there and the
// rest will be in time (parts.js, playSoon()): the worker sends it part by part, and here they become the one sound that is played, kept and saved.
import { getVoicePreviewCapture, onVoicePreviewCapture } from "./bridge.js";
import { listen } from "./listen.js";
import { FAR, letGo, little, pressed, setTo, START } from "./master.js";
import { createPlayback } from "./playback.js";
import { another } from "./phrases.js";
import { pctOf, rangeOf, STEPS, stOf } from "./sliders.js";

/** After a recording ends the presses at the foot of the screen do nothing for so long: the finger that pressed Done may come down again. */
export const REARM_MS = 1000;
/** And "Done" does nothing for so long after "Say a sentence": it appears under the finger, and a double tap would end what it has begun. */
export const DOUBLE_MS = 600;
/** So long after the page's own sound nothing is listened to: its last bit is on its way through a loudspeaker and the room. */
export const ECHO_S = 0.7;
/** So long somebody has to read a new line before they begin to say it. */
export const READ_S = 30;
/** "Making it…" is shown only when it takes longer. */
export const SLOW_MS = 300;
/** A key or an end button: its sound plays after a pause (commit()), but once no other press has followed for so long it is asked for, so that it is there by then. */
export const ASK_MS = 120;
/** What is made ahead is aimed by where the voice lies by itself; after so long without an answer it is made as it is without one. */
export const HOME_MS = 2000;
/** The worker says every second that it is still at it (shaper-worker.js), however long a sound takes. Nothing of it for so long: it hangs. */
const STUCK_MS = 20000;
const LESS_STUCK_MS = 180000; // while it takes the noise out it says nothing; with the download of its model
const KEEP = 12; // so many sounds of a sentence are kept: back to one of them is at once. (All of one side of the big slider, and two more: on the way back nothing is made twice)
const WHY = { NotAllowedError: "blocked", NotFoundError: "none", NotReadableError: "busy" }; // (audio/startError.js)
/** Which words of the first screen say why a start has failed. */
export const whyOf = (error) => WHY[error] ?? "nostart";
const HERE = new Set(["lowest", "highest", "little", "none", "all", "further", "failed", "file", "unsaved", "silent", "cleaned", "unclean"]); // lines about what was just done: the next move ends them

/** The sound of a setting. */
const keyOf = (v) => `${v.to} ${v.k}`;

/**
 * start(): a worker (shaper-worker-start.js). The rest is for tests; ahead: is anything made that nobody has asked for yet?
 * -> { subscribe, getState, playback, .. }; state:
 *   now "say" | "hear" | "result"; why: which words stand over the sentence (strings.js say); words: the line to read; turn: listen()'s, while "hear"; byKey
 *   voice: null | { take { pcm, rate, seconds, pts }, clean: null | { pcm, pts }, own, hz, lowest, highest, home, to, k, m, part, less: "off" | "works" | "on" | "failed" }, the last sentence, also
 *     while a new one is said; clean: the same with less noise, once it was made; own, hz, lowest, highest: rangeOf() the one of the two that is used; home: where it lies by
 *     itself between dark and bright (engine/place.js), or null: nobody knows, yet; to: the pitch it is
 *     set to, in whole Hz, hz = as it was said; k: the step of the resonance; these two alone make the sound. m: the place of the big slider, -FAR (more masculine) to FAR, and part: master.js START
 *   line: which one stands on the result (strings.js line); asked, heard: a changed sound of this sentence was asked for, and was heard, since it was last as it was said; making
 *   focus: { to, n }: who gets the focus now, a new n every time
 */
export function createSession({ start, playback = createPlayback(), begin = listen, random = Math.random, ahead = true, now = () => performance.now(), setTimer = (f, ms) => setTimeout(f, ms), clearTimer = (t) => clearTimeout(t) }) {
  const listeners = new Set(), timers = {}, lines = []; // lines: those that stood there to be read, in this visit
  const nextLine = () => { lines.push(another(lines, random)); return lines.at(-1); };
  let state = { now: "say", why: "first", words: nextLine(), turn: null, byKey: false, voice: null, line: "hint", asked: false, heard: false, making: false, focus: { to: null, n: 0 } };
  let owed = null; // a save that waits for its sound: gets true once it is there, false when it cannot be had, null when it is not wanted any more
  let wish = null; // hear()'s: "Say a sentence" was pressed and the microphone is not there yet
  let later = null; // the sentence with less noise, while the other one still plays
  let play = false; // the sliders' sound plays as soon as it is there
  let sounds = new Map(); // the sounds that are there, by keyOf(), the newest last
  let running = null; // the one that the worker is making: { key, sound: as far as it has come (playback.js), or null, may: from when on it may begin, whole: it has run dry, so now all of it is waited for }
  let moving = false; // a slider moves, or more taps may follow
  let last = { which: "m", side: 0 }; // the slider that was moved last, and to which side; 0: none was yet
  let held = null; // the big slider is being dragged: the voice as it was when that began, so that every place has one sound until it is let go
  let away = false; // another tab is there
  let homes = {}; // { said, clean }: state.voice.home of either
  let worker = null, newest = 0, sent = null, takes = 0, rearmed = 0, begun = 0, ended = -Infinity, blocked = () => false;
  const set = (patch, to = null) => { state = { ...state, ...patch, ...(to ? { focus: { to, n: state.focus.n + 1 } } : {}) }; for (const f of listeners) f(); };
  const never = (...names) => { for (const n of names) { clearTimer(timers[n]); timers[n] = null; } };
  const after = (name, ms, f) => { never(name); timers[name] = setTimer(() => { timers[name] = null; f(); }, ms); };
  const change = (patch, more = {}) => set({ ...more, voice: { ...state.voice, ...patch } });
  const changed = (v = state.voice) => Boolean(v) && (v.to !== v.hz || v.k !== 0);

  const broken = (e) => { console.warn("Voice Shaper's worker", e); lost(); };
  const pay = (there) => { const f = owed; owed = null; f?.(there); };

  // ---- the worker
  function endWorker() {
    never("stuck", "slow", "less", "home");
    const w = worker; worker = null; sent = later = null;
    if (w) { w.onmessage = w.onerror = null; try { w.terminate(); } catch { /* gone already */ } }
  }
  function ready() {
    if (!worker) {
      const w = worker = start();
      w.onmessage = ({ data }) => { if (worker === w) answer(data); };
      w.onerror = (e) => { e?.preventDefault?.(); if (worker === w) lost(); };
      w.onmessageerror = w.onerror;
    }
    return worker;
  }
  /** The worker with this sentence in it. */
  function holding() {
    const w = ready(), { take, less, clean } = state.voice;
    if (sent !== take) {
      sent = take;
      w.postMessage({ type: "take", id: ++takes, pcm: take.pcm, rate: take.rate, pts: take.pts, clean, less: less === "on" }); // copies: the page keeps its own
      if (less === "works") w.postMessage({ type: "less", on: true });
    }
    return w;
  }
  /** It died, it hangs, or the sound cannot be had: the network's file cannot be fetched, is damaged, or does not run here. Whoever waits is told, and the next press has another worker, which tries all of it
   *  again, the file too. What is there can still be heard. */
  function lost() {
    endWorker();
    if (!state.voice) return;
    if (state.voice.less === "works") change({ less: "failed" }, { line: "unclean" });
    without();
  }
  /** The sound cannot be had: whoever waits for it, or hears its beginning, is told. */
  function without() { const waits = drop() || play || owed; play = false; set({ making: false, ...(waits ? { line: "failed" } : {}) }); pay(false); }
  /** What the worker was making comes to nothing. The part that is there counts for nothing then: it stops. -> was it being heard? */
  function drop() {
    const half = Boolean(running?.sound) && playback.sound("changed") === running.sound, heard = half && playback.getState().playing === "changed";
    never("stuck"); running = null;
    if (half) playback.set("changed", null);
    return heard;
  }
  /** A sign of life. The time until lost() has two halves: when a phone has slept, the first is over at once, and what the worker has said meanwhile comes in the second. */
  function alive(twice = true) { after("stuck", (state.voice.less === "works" ? LESS_STUCK_MS : STUCK_MS) / 2, () => { if (twice) alive(false); else lost(); }); }

  function answer(m) {
    const v = state.voice;
    if (m.type === "less") {
      if (v?.less !== "works" || (!m.on && !m.failed)) return; // switched off meanwhile
      never("less");
      if (m.failed) { change({ less: "failed" }, { line: "unclean" }); if (m.dropped) dropped(); return; } // everything that is there stays
      if (drop()) play = true;
      later = m; // (what it makes from now on has less noise already, and the sentence that still plays has not: clean() asks anew)
      if (!playback.getState().playing) clean(); // else when that is over
      return;
    }
    if (m.type === "home") {
      if (!v || m.id !== takes || sent !== v.take) return;
      homes[m.less ? "clean" : "said"] = m.home; // (the sentence with less noise may still wait for the other one to end: turnTo())
      if (m.less === (v.less === "on")) { never("home"); change({ home: m.home }); go(); }
      return;
    }
    if (m.id !== newest || !v || !running) return;
    if (m.type === "busy") { alive(); return; }
    if (m.type === "failed") { if (v.less !== "works") broken(m.message); else without(); return; } // (it goes on taking the noise out, which needs nothing of what is missing)
    const { from = 0, n = m.pcm.length } = m, { key } = running, got = running.sound ??= { pcm: new Float32Array(n), rate: m.rate, there: 0, loud: m.loud, top: m.top }, all = m.type === "sound";
    got.pcm.set(m.pcm, from); got.there = from + m.pcm.length;
    if (all) {
      never("stuck"); running = null;
      sounds.set(key, got);
      while (sounds.size > KEEP) sounds.delete(sounds.keys().next().value);
    } else { running.may = now() + 1000 * m.wait; alive(); }
    if (key === keyOf(v)) {
      playback.set("changed", got); // (the same one: what plays of it goes on)
      if (all) { never("slow"); if (state.making) set({ making: false }); pay(true); }
      playSoon();
    }
    if (all) go();
  }
  /** The sentence is another one, or its noise: nothing that was made or is being made counts any more. */
  function fresh() { never("stuck"); sounds = new Map(); newest++; running = held = null; play = false; playback.set("changed", null); }
  /** From now on the sentence is this one, with or without the noise: its sound, its numbers, and the sliders' sound anew. */
  function turnTo({ pcm, pts }, patch, line) {
    const { take, own, hz, lowest, highest, to } = state.voice, read = rangeOf(pts), is = read.hz ? read : { own, hz, lowest, highest }, waits = play;
    const next = { ...patch, ...is, home: homes[patch.less === "on" ? "clean" : "said"] ?? state.voice.home, to: to === hz ? is.hz : Math.min(is.highest, Math.max(is.lowest, to)) }; // the pitch that was wanted stays, however the voice itself is read now, and so does the big slider
    fresh();
    playback.set("same", { pcm, rate: take.rate });
    change(next, { line });
    if (!changed()) pay(true); // (a save: the voice is read now as it was wanted, so the sentence itself is that sound)
    if (waits) settle(); // (after a key or a button a moment ago its sound comes when its pause is over)
    soon();
  }
  function clean() { const { pcm, pts } = later; later = null; turnTo({ pcm, pts }, { less: "on", clean: { pcm, pts } }, "cleaned"); }

  // ---- what the worker makes: one sound at a time, none that is there already, and only while somebody can hear it
  /** The settings whose sound is wanted, the most wanted first: where the sliders stand; and ahead, while nobody waits, where the next press on the slider that was moved last leads to, on the side it went to,
   *  then on the other one. So who goes on one way has one more made with every press, the one they are about to ask for; who stops leaves two unheard at the most. Nothing on another tab or while a session is
   *  recorded, but for a file that is to be saved. */
  function wanted() {
    const v = state.voice, here = state.now === "result" && !away && !blocked(), { which, side } = last;
    const both = ahead && here && v.less !== "works" && homes[ofIt()] !== undefined ? [side || 1, -side || -1].map((d) => ({ ...v, ...pressed(v, d, which) })) : [];
    if (!side) both.sort((a, b) => Math.abs(stOf(b)) - Math.abs(stOf(a))); // (nowhere yet: the longer way first)
    return [...(here || owed ? [v] : []), ...both].filter(changed);
  }
  const ofIt = () => (state.voice.less === "on" ? "clean" : "said");
  /** Something has changed: what is made now? What is wanted goes on. The sound that somebody waits for does not wait for one that is made ahead. */
  function go() {
    const v = state.voice;
    if (!v || moving || later) return;
    const all = wanted(), next = all.find((at) => !sounds.has(keyOf(at)));
    for (const at of all) { const key = keyOf(at), there = sounds.get(key); if (there && sounds.delete(key)) sounds.set(key, there); } // (they are the last ones to go)
    if (!all.some((at) => keyOf(at) === running?.key)) rest();
    if (!next || (running && (next !== v || running.key === keyOf(v)))) return;
    try { holding().postMessage({ type: "order", id: ++newest, st: stOf(next), pct: pctOf(next.k), parts: true }); } catch (e) { broken(e); return; }
    running = { key: keyOf(next), sound: null, may: 0, whole: false }; alive();
  }
  function rest() { if (!running) return; drop(); newest++; worker?.postMessage({ type: "rest" }); }
  /** A slider has been let go, and no other tap has followed. */
  function still() { never("ask"); moving = false; go(); }
  /** The sentence is there, or another one of its two: what is made ahead waits until it is known where the voice lies, or that nobody will know, but not for ever. */
  function soon() { if (homes[ofIt()] === undefined) after("home", HOME_MS, () => { homes[ofIt()] ??= null; go(); }); go(); }
  /** What the worker was working on it has dropped for the noise's sake: it is asked for once more. */
  function dropped() { if (drop()) { play = true; say(); } go(); }

  // ---- playing
  function sound(which) { if (!blocked()) playback.play(which); }
  /** Somebody waits for the sliders' sound: when it takes longer, the page says that it is being made. */
  const say = () => after("slow", SLOW_MS, () => { if (play || (owed && playback.getState().playing !== "changed")) set({ making: true }); });
  /** Somebody waits for the sliders' sound: it begins once all of it is there, or as soon as the rest will be in time. In the place of the sentence as it was said it goes on where that is, and may do so only
   *  that much later; the sentence goes on meanwhile, so that is asked again whenever something comes, or when it is over. */
  function playSoon() {
    if (!play) return;
    if (!playback.has("changed")) {
      if (running?.key !== keyOf(state.voice) || !running.sound || running.whole || !playback.ready("changed")) return;
      const at = playback.place(), ms = running.may + 1000 * at - now();
      if (ms > 0) { if (!at) after("may", ms, playSoon); return; }
    }
    play = false;
    if (state.making) set({ making: false });
    sound("changed");
  }
  let was = null;
  playback.subscribe(() => {
    const p = playback.getState(), before = was;
    was = p.playing;
    if (before && !p.playing) ended = now();
    if (p.dry) { play = true; if (running?.sound && running.sound === playback.sound("changed")) running.whole = true; set({ making: true }); } // from its beginning, once all of it is there (it may be by now, and the next place in the making)
    if (owed && !p.playing) say(); // (a file is waited for, and nothing is heard any more)
    if (later && !p.playing) clean(); else if (!p.playing) playSoon();
    if (p.dry) return;
    if (p.silent) { if (state.voice) set({ line: "silent" }); return; }
    if (p.playing && state.line === "silent") set({ line: "hint" });
    if (before === "changed" && p.playing !== "changed" && !state.heard) set({ heard: true });
  });
  /** What the sliders show plays, now or as soon as it is there. */
  function settle() {
    never("tap", "slow"); play = false;
    if (!state.voice) return;
    if (!changed()) { if (state.asked || state.heard) set({ asked: false, heard: false }); sound("same"); } // (their own recording plays, and no computer has made that)
    else if (!blocked()) {
      set({ asked: true, line: state.line === "failed" ? "hint" : state.line });
      if (playback.getState().playing !== "changed") { play = true; say(); playSoon(); } // (a press on a button of the big slider that is at its end, while it plays: that goes on)
    }
    still();
  }

  // ---- the sliders
  /** What is to be said where a slider has come to now, or null. at: the voice there; side: of the button that was pressed, or 0; moves: has anything changed? */
  function lineAt(which, at, side, moves) {
    if (which !== "m") return which === "k" ? null : at.to === at.lowest ? "lowest" : at.to === at.highest ? "highest" : null;
    const end = Math.abs(at.m) === FAR && side !== -Math.sign(at.m), way = side || Math.sign(at.m), more = (slider) => Object.keys(pressed(at, way, slider)).length > 0;
    if (end ? !changed(at) : side && !moves) return more("to") || more("k") ? "none" : "all";
    return !end ? null : more("m") ? "further" : little(at, way) ? "little" : null; // (after a small slider the thumb can be at its end before the voice is)
  }
  /** One of them goes on. how(voice): what changes of it. Then what plays stops: it is no longer what the sliders show. Where nothing changes, at an end, everything goes on: a key is held down. side: a button's, that was pressed */
  function slide(which, how, side = 0) {
    playback.unlock();
    const news = (patch) => Object.keys(patch).some((key) => patch[key] !== state.voice[key]), moves = news(how(state.voice));
    if (side) last = { which, side }; // (also where there is no more of that side: the next press may be on the other one)
    if (moves) { stop(); pay(null); } // (and the sentence with less noise may have come in the place of the other one)
    const v = state.voice, then = how(v), at = { ...v, ...then }, line = lineAt(which, at, side, moves) ?? (HERE.has(state.line) ? "hint" : state.line);
    if (!moves) { if (line !== state.line) set({ line }); return false; }
    moving = true; if (!side) last = { which, side: Math.sign(at[which] - v[which]) };
    change(then, { line });
    const key = keyOf(state.voice), ahead = running?.key === key; // they have come to what is being made ahead for them
    if (!ahead) rest();
    playback.set("changed", sounds.get(key) ?? (ahead ? running.sound : null));
    return true;
  }

  // ---- listening
  /** words: a new line, which they have to read first. */
  function hear({ byKey = false, words = null }) {
    wish = null; stop();
    try { ready().postMessage({ type: "fetch" }); } catch (e) { console.warn("Voice Shaper's worker", e); } // its network is made ready while the user speaks
    const turn = begin({ byKey, skipS: Math.max(0, ECHO_S - (now() - ended) / 1000), ...(words ? { waitS: READ_S } : {}) });
    begun = now();
    set({ now: "hear", why: "first", turn, byKey, ...(words ? { words } : {}) }, "done"); go();
    turn.result.then((r) => {
      if (state.turn !== turn) return;
      rearmed = now() + REARM_MS;
      if (!r) { set({ now: "say", why: "first", turn: null }); return; }
      if (!r.take) { set({ now: "say", why: words && r.why === "unheard" ? "later" : r.why, turn: null }, r.why === "first" ? "start" : "heading"); return; }
      const { pcm, rate, seconds, pts } = r.take, range = rangeOf(pts);
      if (!(range.hz > 0)) { set({ now: "say", why: "whisper", turn: null }, "heading"); return; }
      never("less", "home"); stop(); fresh();
      later = null; homes = {}; last = { which: "m", side: 0 }; pay(null);
      playback.set("same", { pcm, rate });
      set({ now: "result", why: "first", turn: null, line: "hint", asked: false, heard: false, making: false, voice: { take: { pcm, rate, seconds, pts }, clean: null, ...range, home: null, to: range.hz, k: 0, ...START, less: "off" } }, "heading");
      try { holding(); } catch (e) { broken(e); return; }
      soon();
    });
  }
  const offCapture = onVoicePreviewCapture((handle) => { if (handle && wish) hear(wish); });
  function stop() { moving = play = false; if (state.making) set({ making: false }); playback.stop(); never("tap", "ask", "slow"); }

  function forget() {
    const { turn } = state;
    pay(null); wish = later = null; stop(); endWorker(); fresh(); playback.close();
    set({ now: "say", why: "first", turn: null, voice: null, line: "hint", making: false });
    turn?.cancel();
  }

  const it = {
    subscribe(f) { listeners.add(f); return () => { listeners.delete(f); }; },
    getState: () => state,
    playback,
    /** blocked(): is a session being recorded? Then nothing may play: it would be in it. */
    guard(f) { blocked = f; },
    /** Are the presses at the foot of the screen to be ignored still? */
    resting: () => now() < rearmed,

    /** "Say a sentence". byKey: pressed with a key or by a screen reader. onStart(): turns the microphone on */
    say({ byKey = false, onStart }) {
      if (state.now === "hear") return;
      playback.unlock();
      if (getVoicePreviewCapture()) { hear({ byKey }); return; }
      wish = { byKey };
      onStart();
    },
    /** "New sentence": another line, and it listens. By key only the line: a screen reader reads it out, into the open microphone, so there "Say a sentence" is a press of its own. */
    again({ byKey = false, onStart }) {
      const words = nextLine();
      stop();
      if (!byKey) playback.unlock();
      if (!byKey && getVoicePreviewCapture()) { hear({ words }); return; }
      set({ now: "say", why: "first", words }, "words"); go();
      if (byKey) return;
      rearmed = now() + DOUBLE_MS; // the foot of the other screen is under the finger now
      wish = { words };
      onStart();
    },
    done() { if (now() - begun >= DOUBLE_MS) state.turn?.done(); },
    /** Does a press on this tab wait for the microphone still? */
    waits: () => wish !== null,
    /** The tab is there with the microphone off: a wish that is left was given up, or the start has failed (error: its name). */
    micIsOff(error = null) {
      if (!wish) return;
      wish = null;
      if (error) set({ now: "say", why: whyOf(error) }, "heading"); else set({}, "start");
    },
    /** The tab is on the screen; it is not any more. When it is not back at once (the page is laid out anew when the microphone goes on or off), another one was
     *  chosen: nobody listens and nothing plays. */
    enter() { never("leave"); if (away) { away = false; go(); } },
    leave: () => after("leave", 0, () => { away = true; stop(); go(); if (state.now === "hear") { const { turn } = state; set({ now: "say", why: "first", turn: null }); turn.cancel(); } }),
    /** A session is being recorded: silence, now, and no work; or not any more. */
    quiet(on) { if (on) stop(); go(); },
    /** "Back to my last sentence", also while it listens to the next one. */
    back() {
      const { turn } = state;
      if (!state.voice || state.now === "result" || (turn && now() - begun < DOUBLE_MS)) return;
      wish = null;
      set({ now: "result", turn: null, line: "hint" }, "heading");
      turn?.cancel();
      soon();
    },
    /** "Delete this sentence" */
    remove() { forget(); set({}, "heading"); },
    dispose() { forget(); offCapture(); listeners.clear(); },
    forget,

    // ---- the sliders. which: "to" (Hz) | "k" (steps) | "m" (places of the big one, which moves the other two). -> has anything changed?
    /** To this value, dragged or with a key. */
    move(which, value) {
      const ends = ({ lowest, highest }) => (which === "to" ? [lowest, highest] : which === "m" ? [-FAR, FAR] : [-STEPS, STEPS]), within = (v) => { const [least, most] = ends(v); return Math.min(most, Math.max(least, Math.round(value))); };
      if (which !== "m") held = null;
      return slide(which, (v) => setTo(which === "m" ? (held ??= v) : v, which, within(v)));
    },
    /** A press on its button of that side, 1 or -1. */
    step(which, side) { held = null; return slide(which, (v) => pressed(v, side, which), side); },
    /** Let go: what they show plays, after `ms` (a button: another tap may follow; a key: the value is read out first). */
    commit(ms = 0) {
      const then = moving ? letGo(state.voice, last.which, !ms) : {}; held = null;
      if (Object.keys(then).length) change(then);
      playback.unlock();
      if (!ms) { settle(); return; }
      after("tap", ms, settle); after("ask", ASK_MS, still);
    },
    reset() { stop(); pay(null); playback.unlock(); last = { which: "m", side: 0 }; change({ to: state.voice.hz, k: 0, ...START }, { line: "hint", asked: false, heard: false }); playback.set("changed", null); set({}, "main"); go(); },
    /** One of the two play buttons. */
    press(which) {
      playback.unlock(); never("tap"); // (what this button does is the newer wish)
      if (playback.getState().playing === which) { playback.stop(); return; }
      if (blocked()) return;
      if (which === "same") { play = false; never("slow"); if (state.making) set({ making: false }); sound("same"); return; }
      if (changed()) settle();
    },
    less(on) {
      stop(); never("less");
      const { take, clean: made, less } = state.voice, there = sent === take;
      later = null;
      if (there) worker.postMessage({ type: "less", on });
      if (on && !made) {
        // what is there can still be heard, and more of it made, until the new one is ready
        change({ less: "works" }, { line: "hint" });
        try { holding(); } catch (e) { broken(e); return; }
        after("less", LESS_STUCK_MS, lost); if (running) alive(); go(); // (from now on the worker may be silent for longer)
      } else if (on) turnTo(made, { less: "on" }, "hint");
      else if (less === "on") turnTo(take, { less: "off" }, "hint");
      else { change({ less: "off" }, { line: "hint" }); dropped(); } // given up before it was ready: nothing has changed
    },
    /** What "Save as a file" saves: the sound that the buttons play, as loud as they play it; one that is still being made is waited for.
     *  set: { hz, pct } or null, as it was said. null: something else is wanted meanwhile */
    async toSave() {
      const there = playback.has(changed() ? "changed" : "same") || (await new Promise((ok) => { pay(null); owed = ok; say(); still(); }));
      if (there === false) throw new Error("the sound could not be made");
      const { to, k, less } = state.voice ?? {}, which = changed() ? "changed" : "same"; // (as it is now: less noise may have come meanwhile)
      return there && { set: which === "changed" ? { hz: to, pct: pctOf(k) } : null, less: less === "on", sound: playback.heard(which) };
    },
    tell(line) { set({ line }); },
  };
  return it;
}
