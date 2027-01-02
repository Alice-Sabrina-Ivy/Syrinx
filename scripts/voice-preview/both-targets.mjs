// both-targets.mjs — do the two big buttons of Voice Shaper, "More masculine" and "More feminine", bring pitch and resonance into that side's target range together, and keep both in it? Counts a rule file
// against the limits of measurements/voice-shaper-both-targets-plan-2026-12-31.md: made-up hands on the buttons, a grid of voices, no sound and no browser. What is a range is what the screen draws as one:
// goalOn() and soundGoalOn() of sliders.js, for "more feminine" on the right and "more masculine" on the left.
//
//   node scripts/voice-preview/both-targets.mjs [--rule=<file>,..] [--break=all | fast,jump,name,silent,early,forget,leap,back] [--people=<json>] [--random=12] [--threads=2] [--out=<json>] [--examples]
//   node scripts/voice-preview/both-targets.mjs --show="118/-0.05 k+3 m+7" [--rule=<file>]     one voice, press by press: own Hz / where it lies between dark and bright (0 the typical man, 1 the typical woman);
//                                                                                            m, p, k: the big slider, Pitch, Resonance; + or - and how often; "?" first: nobody knows where it lies; "!": now it is known
//
// --rule: default src/voice-preview/master.js; both-targets/before.mjs (the rule of 2026-12-30) is always counted beside it. --break: the same rules with a fault put in on purpose: is it noticed?
// --people: real sentences instead of the grid, [{ sex: "F" | "M", set, spk, own, hz, lowest, highest, u }] (set and spk: who it is, every person counts once; u: place.js's reading, 0 the typical man, 1 the typical woman). Ends with 1 when a limit is missed.
//
// WHAT A RULE FILE HAS TO EXPORT: what session.js and ui/Result.jsx use of master.js, so that it can take its place. All pure; the voice that they get is frozen.
//   FAR                            places of the big slider to either side
//   pressed(voice, side)           what a press on a big button changes, { to, k, m }; {}: there is no more of that side. The sound can change while the thumb stays where it is
//   setTo(voice, which, value)     what changes of the voice when that slider goes to a value, dragged or by a press: { m, to, k, .. }
//   letGo(voice, which, held)      what changes when it is let go; held: with a finger or the mouse
//   little(voice, side)            is all of that side a small change?
// and may export
//   START                          fields of its own that a voice begins with (default { m: 0 })
//   stepOf(voice, which, side)     instead of pressed(), as in both-targets/before.mjs: the place that a press on a big button leads to (which: "m"); the one that is there: there is no more of that side
// voice: { own, hz, lowest, highest (sliders.js rangeOf), home: { u, step, scale } or null: nobody knows, yet (engine/place.js), to: Hz, k: step, m: place of the big slider, and START's }
import { readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { PCT_MAX } from "../../src/voice-preview/controls.js";
import { PITCH_BY, SOUND_BY, STEPS, endsOf, goalOn, soundGoalOn, stOf } from "../../src/voice-preview/sliders.js";

const { values: arg } = parseArgs({ options: { rule: { type: "string", default: "src/voice-preview/master.js" }, break: { type: "string", default: "" }, people: { type: "string" }, random: { type: "string", default: "12" }, threads: { type: "string", default: "2" }, out: { type: "string" }, show: { type: "string" }, examples: { type: "boolean", default: false } } });
const BEFORE = "scripts/voice-preview/both-targets/before.mjs", SIDES = [1, -1], PARTS = ["to", "k"], CAP = 40; // CAP: a side that is not used up after so many presses has no end
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), other = (part) => (part === "to" ? "k" : "to"), EPS = 1e-9;

// ---- how large a change is to the ear: in steps that people just hear, 1.95 semitones of pitch and 1.73 of size (Gaudrain and Baskent 2018), both together as in master.js
const STEP = Math.log(1 + PCT_MAX / 100) / STEPS, JUST_ST = 1.95, JUST_K = (1.73 * Math.LN2) / 12 / STEP;
const spot = (v) => [stOf(v) / JUST_ST, v.k / JUST_K], heard = (a, b) => { const [x, y] = spot(a), [z, w] = spot(b); return Math.hypot(x - z, y - w); };
/** How far a sound lies beside the way through these sounds. */
function beside(v, way) {
  const [x, y] = spot(v); let least = heard(v, way[0]);
  for (let i = 1; i < way.length; i++) { const [a, b] = spot(way[i - 1]), [c, d] = spot(way[i]), l = (c - a) ** 2 + (d - b) ** 2, t = l ? clamp(((x - a) * (c - a) + (y - b) * (d - b)) / l, 0, 1) : 0; least = Math.min(least, Math.hypot(x - a - t * (c - a), y - b - t * (d - b))); }
  return least;
}

// ---- the voices
const SCALE = { menMedian: -0.0512, womenMedian: 0.0943, men: { q10: -0.1151, q90: 0.0045 }, women: { q10: 0.0316, q90: 0.1643 } }, WIDE = SCALE.womenMedian - SCALE.menMedian; // the resonance network's own (its weight file, rounded, as in tests/voice-preview/master-test.js)
const homeAt = (u) => Object.freeze({ u, step: STEP / WIDE, scale: SCALE });
// how real people lie: own pitch (Hz, semitones) and reading, from one sentence each time, of 201 women and 187 men of VCTK, LibriTTS and EARS (3,717 sentences, every person counts once); r: how the two go together
const REAL = { women: { hz: 195.8, st: 2.34, u: 1.02, by: 0.295, r: 0.34 }, men: { hz: 113.2, st: 3.13, u: 0.037, by: 0.311, r: 0.27 } };
const density = ({ hz, st, u, by, r }, p) => { const a = (12 * Math.log2(p.own / hz)) / st, b = (p.home.u - u) / by; return Math.exp(-(a * a - 2 * r * a * b + b * b) / (2 * (1 - r * r))); };

/** f: where a value stands in that side's range, for each of the two parts: 0 at the end where one comes in, .5 in its middle, 1 at the far end; far: how far from where one comes in (just heard steps); can: is
 *  there a place inside that the slider reaches; well: and one that is not close to an edge; end: the last one inside. null: the screen has no frame there. */
function framesOf(p) {
  return Object.fromEntries(SIDES.map((side) => {
    const dir = side > 0 ? "feminine" : "masculine", hz = goalOn(dir, p), k = soundGoalOn(dir, p.home), near = (g) => (side > 0 ? g.low : g.high), far = (g) => (side > 0 ? g.high : g.low), whole = (lo, hi) => Math.max(Math.ceil(lo - EPS), -STEPS) <= Math.min(Math.floor(hi + EPS), STEPS);
    const to = hz && { f: (v) => Math.log(v / near(hz)) / Math.log(far(hz) / near(hz)), far: (v) => Math.abs(12 * Math.log2(v / near(hz))) / JUST_ST, own: p.hz, last: side > 0 ? p.highest : p.lowest, end: side > 0 ? Math.min(hz.high, p.highest) : Math.max(hz.low, p.lowest), can: true, well: true };
    const sound = k && { f: (v) => (v - near(k)) / (far(k) - near(k)), far: (v) => Math.abs(v - near(k)) / JUST_K, own: 0, last: side * STEPS, end: clamp(side > 0 ? Math.floor(k.high + EPS) : Math.ceil(k.low - EPS), -STEPS, STEPS), can: whole(k.low, k.high), well: whole(k.low + (k.high - k.low) / 10, k.high - (k.high - k.low) / 10) };
    for (const part of [to, sound]) if (part) part.start = part.f(part.own);
    return [side, { to, k: sound }];
  }));
}
/** p5: how far the sentence's lowest pitches lie under its middle (75 Hz times that is the lowest it can be set to: rangeOf in sliders.js) */
const personAt = (own, u, p5) => { const hz = Math.round(own), { low, high } = endsOf(hz); return { own, hz, lowest: clamp(Math.ceil(75 * p5 - EPS), low, hz), highest: high, home: homeAt(u) }; };
/** A voice every semitone from 70 to 320 Hz, and every 1.3 steps of the resonance from far darker than typical men to far brighter than typical women, none exactly where another one lies. */
function grid() {
  const out = [];
  for (let i = 0; i < 27; i++) for (let j = 0; j < 21; j++) out.push(personAt(Math.min(320, 70 * 2 ** ((i + ((j * 0.382) % 1)) / 12)), -1.5 + 0.2 * (j + ((i * 0.618) % 1)), [1.15, 1.3, 1.5][(i + j) % 3]));
  return out.map((p) => ({ ...p, women: density(REAL.women, p), men: density(REAL.men, p) }));
}
function realPeople(file) {
  const rows = JSON.parse(readFileSync(file, "utf8")), n = {}; for (const r of rows) n[`${r.set} ${r.spk}`] = (n[`${r.set} ${r.spk}`] ?? 0) + 1;
  return rows.map((r) => { const w = 1 / n[`${r.set} ${r.spk}`]; return { own: r.own, hz: r.hz, lowest: r.lowest, highest: r.highest, home: homeAt(r.u), women: r.sex === "F" ? w : 0, men: r.sex === "M" ? w : 0 }; });
}
function ready(people) { const all = (k) => people.reduce((n, p) => n + p[k], 0), w = all("women"), m = all("men"); return people.map((p, i) => ({ ...p, i, women: p.women / w, men: p.men / m, frames: framesOf(p) })); }
/** Whom rule 6 speaks of: the typical man at the pitches of the masculine range, the typical woman at those of the feminine one. */
const TYPICAL = ready([[85, 155, 0], [165, 255, 1]].flatMap(([low, high, u]) => Array.from({ length: (high - low) / 2 + 1 }, (_, i) => ({ ...personAt(low + 2 * i, u, 1.2), women: 1, men: 1 }))));

// ---- a rule file, and the faults that can be put into one
const ruleOf = (M, name) => ({ name, FAR: M.FAR, START: M.START ?? { m: 0 }, setTo: M.setTo, letGo: M.letGo, little: M.little, pressed: M.pressed ?? ((v, side) => { const to = M.stepOf(v, "m", side); return to === v.m ? {} : M.setTo(v, "m", to); }) });
const BREAK = {
  fast: (R) => ({ ...R, pressed: (v, side) => { const p = R.pressed(v, side); return p.k !== undefined && p.k !== v.k ? { ...p, k: clamp(p.k + side, -STEPS, STEPS) } : p; } }), // the resonance goes on faster than the pitch
  jump: (R) => ({ ...R, pressed: (v, side) => { let w = v; for (let i = 0; i < (Math.abs(v.m) === 4 ? 4 : 1); i++) w = { ...w, ...R.pressed(w, side) }; return w === v || !Object.keys(R.pressed(v, side)).length ? {} : { ...w }; } }), // one press goes as far as four
  name: (R) => ({ ...R, pressed: (v, side) => { const p = R.pressed(v, side); return Math.abs(v.m) === 4 && Object.keys(p).length ? { ...p, k: clamp(v.k - side, -STEPS, STEPS) } : p; } }), // one press goes the wrong way in the resonance
  silent: (R) => ({ ...R, pressed: (v, side) => (v.m * side === 3 ? { m: v.m + side } : R.pressed(v, side)) }), // one press moves only the thumb
  early: (R) => ({ ...R, pressed: (v, side) => (v.m * side >= 5 ? {} : R.pressed(v, side)) }), // the side is used up half way
  forget: (R) => ({ ...R, pressed: (v, side) => { const p = R.pressed(v, side); return "part" in p ? { ...p, part: 0 } : p; } }), // every press starts from the whole step that is shown: what was earned of the next one is lost
  leap: (R) => ({ ...R, pressed: (v, side) => { const p = R.pressed(v, side); return Object.keys(p).length && v.m === side ? { ...p, m: side * R.FAR } : p; } }), // the thumb flies to its end with one press
  back: (R) => ({ ...R, pressed: (v, side) => { const p = R.pressed(v, side); return v.m * side < 0 && v.to !== v.hz && p.k !== undefined ? { ...p, k: v.k } : p; } }), // the way back is another one: first the pitch, then the resonance
};

// ---- what is counted
class Book {
  never = new Map(); shares = new Map(); lists = new Map();
  /** Something that should never happen: has it, in this case? w: how common such a voice is; tell(): the case, in words; more: how bad it was */
  fault(name, bad, w, tell, more = 0) {
    const e = this.never.get(name) ?? { n: 0, of: 0, w: 0, ofW: 0, most: 0, best: -1, first: "" }; e.of++; e.ofW += w;
    if (bad) { e.n++; e.w += w; e.most = Math.max(e.most, more); if (w > e.best) { e.best = w; e.first = tell(); } }
    this.never.set(name, e);
  }
  share(name, yes, w) { const e = this.shares.get(name) ?? [0, 0]; e[0] += yes ? w : 0; e[1] += w; this.shares.set(name, e); }
  list(name, value, w) { const e = this.lists.get(name) ?? []; e.push([value, w]); this.lists.set(name, e); }
  pct(name) { const e = this.shares.get(name); return e?.[1] ? (100 * e[0]) / e[1] : NaN; }
  at(name, q) { const l = [...(this.lists.get(name) ?? [])].sort((a, b) => a[0] - b[0]), all = l.reduce((n, [, w]) => n + w, 0); let n = 0; for (const [v, w] of l) if ((n += w) >= q * all) return v; return NaN; }
  data() { return { never: [...this.never], shares: [...this.shares], lists: [...this.lists] }; }
  /** What another thread has counted. */
  add({ never, shares, lists }) {
    for (const [name, x] of never) { const e = this.never.get(name); this.never.set(name, e ? { n: e.n + x.n, of: e.of + x.of, w: e.w + x.w, ofW: e.ofW + x.ofW, most: Math.max(e.most, x.most), ...(x.best > e.best ? { best: x.best, first: x.first } : { best: e.best, first: e.first }) } : x); }
    for (const [name, x] of shares) { const e = this.shares.get(name) ?? [0, 0]; this.shares.set(name, [e[0] + x[0], e[1] + x[1]]); }
    for (const [name, x] of lists) this.lists.set(name, [...(this.lists.get(name) ?? []), ...x]);
    return this;
  }
  most(name) { return (this.lists.get(name) ?? []).reduce((m, [v]) => Math.max(m, v), 0); }
}
const from = (p, side) => (side > 0 ? p.men : p.women), there = (p, side) => (side > 0 ? p.women : p.men), any = (p) => p.women + p.men; // how common a voice is among those who press that button from the other side; among those who are there already

/** Somebody at the sliders. home: after so many presses it is known where the voice lies (0: from the start, Infinity: never); hands: the name of what they do; largest: no press may go further than so much */
function walker(rule, p, home, book, hands, largest = Infinity) {
  let v = Object.freeze({ own: p.own, hz: p.hz, lowest: p.lowest, highest: p.highest, home: home === 0 ? p.home : null, to: p.hz, k: 0, ...rule.START }), n = 0, known = home === 0, touched = false; const past = [], isOwn = (x) => x.to === x.hz && x.k === 0;
  /** Does it stand where its thumb's place has it, with nothing set by hand? */
  const onLine = () => { const x = { ...v, to: v.hz, k: 0, ...rule.START }, y = { ...x, ...rule.setTo(Object.freeze(x), "m", v.m) }; return y.to === v.to && y.k === v.k; };
  const out = { 1: { to: -Infinity, k: -Infinity }, "-1": { to: -Infinity, k: -Infinity } }; // so far out a small slider, or the time when nobody knew, has put it, while it is still past the far end
  const tell = (w, side) => () => `${p.own.toFixed(1)} Hz u ${p.home.u.toFixed(2)}${home ? (home === Infinity ? ", not known where it lies" : `, known after ${home}`) : ""}, ${hands}: ${past.slice(-12).join(" ")} | ${v.to} Hz ${v.k} at ${v.m} -> ${w.to} Hz ${w.k} at ${w.m}${side ? ` (range ${side > 0 ? "feminine" : "masculine"}: ${PARTS.map((q) => p.frames[side][q]?.f(w[q]).toFixed(2) ?? "-").join(" / ")})` : ""}`;
  const fault = (name, bad, w, side, more) => book.fault(name, bad, any(p), tell(w, side), more);
  const be = (patch) => { const w = { ...v, ...patch }; for (const x of Object.values(w)) if (x && typeof x === "object") Object.freeze(x); const whole = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi; fault("a value that cannot be", !(whole(w.to, p.lowest, p.highest) && whole(w.k, -STEPS, STEPS) && whole(w.m, -rule.FAR, rule.FAR)), w); return Object.freeze(w); };
  const counts = () => { n++; if (!known && n >= home) { known = true; touched ||= !isOwn(v); v = Object.freeze({ ...v, home: p.home }); past.push("!"); for (const side of SIDES) { const s = p.frames[side].k, f = s?.f(v.k); if (s && f > 1) out[side].k = Math.max(out[side].k, f); } } };
  /** The big slider has gone from v to w, towards side: does either part leave its range at the far end, does the one that is ahead go on? */
  function judge(w, side, dragged) {
    let bad = false; const F = p.frames[side];
    for (const part of PARTS) {
      const g = F[part], h = F[other(part)]; if (!g || (part === "k" && !known)) continue;
      const f = g.f(w[part]), on = f > g.f(v[part]) + EPS, q = h && (part === "k" || known) ? h.f(w[other(part)]) : null, gone = on && f > Math.max(1, g.start, out[side][part]) + EPS;
      fault("past the far end of its range", gone, w, side, f - 1); fault("... while the other one is not through its own middle", gone && q !== null && q < 0.5, w, side, f - 1);
      const letter = q !== null && !dragged && on && f > 0.5 + EPS && h.can && q < -EPS && w[other(part)] !== h.last;
      if (!dragged) { fault("the one that is ahead goes on, or goes home to an own voice that lies further out", letter, w, side, f); if (touched && g.start >= 0 && h?.start >= 0) fault("... after a small slider or a late answer, the own voice in that range", letter && !onLine(), w, side, f); }
      const waits = q !== null && !dragged && on && f > Math.max(0.5, g.start) + EPS && h.can && q < -EPS && w[other(part)] !== h.last; if (!dragged) fault("the one that is ahead goes on", waits, w, side, f); bad ||= gone || waits;
    }
    for (const s of SIDES) for (const part of PARTS) { const g = p.frames[s][part]; if (g && g.f(w[part]) <= 1) out[s][part] = -Infinity; }
    return bad;
  }
  const it = {
    get v() { return v; }, get known() { return known; }, get touched() { return touched; }, bad: false, moves: past,
    /** A press on a big button -> has it done something? */
    big(side) {
      const patch = rule.pressed(v, side); if (!Object.keys(patch).length || (patch.m === v.m && (patch.to ?? v.to) === v.to && (patch.k ?? v.k) === v.k)) return false;
      let w = be(patch); w = be({ ...w, ...rule.letGo(w, "m", false) }); past.push(side > 0 ? "m+" : "m-");
      const size = heard(v, w); fault("against its name", side * (w.to - v.to) < 0 || side * (w.k - v.k) < 0, w, side); fault("changes nothing", w.to === v.to && w.k === v.k, w, side); fault("the thumb goes the wrong way", side * (w.m - v.m) < 0, w, side); fault("a press larger than allowed", size > largest + EPS, w, side, size);
      if (judge(w, side, false)) it.bad = true;
      if (touched) { const way = Math.abs(w.m - v.m), far = way >= 4, home = w.m === 0 && isOwn(w); fault("the thumb leaps, four places or more", far && !home, w, side, way); fault("... of these where the voice stands as with nothing set by hand, and places that sound alike are passed", far && !home && onLine(), w, side, way); fault("... to You, where the sound is the own voice", far && home, w, side, way); book.share("after a small slider or a late answer: the thumb stays", way === 0, any(p)); book.share("after a small slider or a late answer: the thumb goes 2 or 3 places", way === 2 || way === 3, any(p)); }
      v = w; counts(); return true;
    },
    /** A press on an end button of a small one; or it is dragged to a value. */
    small(which, side, value = null) {
      const to = value ?? (which === "to" ? clamp(v.to + side * PITCH_BY, v.lowest, v.highest) : clamp(v.k + side * SOUND_BY, -STEPS, STEPS)); if (to === v[which]) return false;
      let w = be(rule.setTo(v, which, to)); fault("a small slider moves the other one, or not where it was put", w[which] !== to || w[other(which)] !== v[other(which)], w); w = be({ ...w, ...rule.letGo(w, which, value !== null) }); past.push(value === null ? `${which === "to" ? "p" : "k"}${side > 0 ? "+" : "-"}` : `${which === "to" ? "p" : "k"}=${to}`);
      fault("a small slider moves the other one, or not where it was put", w[which] !== to || w[other(which)] !== v[other(which)], w); fault("both at the own voice, but not the big one", w.to === w.hz && w.k === 0 && w.m !== 0, w);
      v = w; touched = !(isOwn(v) && v.m === 0); for (const s of SIDES) { const g = p.frames[s][which], f = g?.f(v[which]); out[s][which] = f > 1 ? f : -Infinity; } counts(); return true;
    },
    /** The big one is dragged to a place; it is still held. next: that is the next place, so it must be no jump */
    drag(m, next = false) { const side = Math.sign(m - v.m), w = be(rule.setTo(v, "m", m)); if (!side) return; past.push(`m=${m}`); if (next) fault("dragged by one place: a jump", heard(v, w) > largest + EPS, w, side, heard(v, w)); judge(w, side, true); v = w; },
    letGo() { const w = be(rule.letGo(v, "m", true)); if (v.m === 0) fault("let go on You: not the voice as it was said", w.to !== w.hz || w.k !== 0 || w.m !== 0, w); v = w; counts(); },
  };
  return it;
}

/** On that side until there is no more of it -> { sounds, apart: by how many presses the two came into their ranges apart, or null: they did not both have a way of half a just heard step or more to go }. All of it from where the walker stands. */
function toEnd(w, p, side, book, kind) {
  const sounds = [w.v], F = p.frames[side], short = (part) => F[part]?.can && F[part].f(w.v[part]) < -EPS; let since = null;
  const begin = () => { since = { at: sounds.length - 1, touched: w.touched, over: side * w.v.m < 0, both: PARTS.every((part) => short(part) && F[part].far(w.v[part]) >= 0.5), in: {} }; }; if (w.known) begin();
  while (sounds.length <= CAP && w.big(side)) { sounds.push(w.v); if (!since) { if (w.known) begin(); continue; } for (const part of PARTS) if (F[part] && !short(part)) since.in[part] ??= sounds.length - 1 - since.at; }
  const words = () => `${p.own.toFixed(1)} Hz u ${p.home.u.toFixed(2)}, ${kind}: ${w.moves.slice(-16).join(" ")} | stands at ${w.v.to} Hz ${w.v.k}, thumb ${w.v.m} (${side > 0 ? "feminine" : "masculine"} ${PARTS.map((q) => F[q]?.f(w.v[q]).toFixed(2) ?? "-").join(" / ")})`;
  book.fault("a side without an end", sounds.length > CAP, any(p), words);
  for (const part of PARTS) if (F[part]?.can && (part === "to" || w.known)) book.fault("used up, but one is still short of its range", short(part) && sounds.length <= CAP, any(p), words, -F[part].f(w.v[part]));
  const apart = since?.both && since.in.to !== undefined && since.in.k !== undefined ? Math.abs(since.in.to - since.in.k) : null, longest = (l) => { let run = 0, most = 0; for (let i = 1; i < l.length; i++) { run = l[i] === l[i - 1] ? run + 1 : 0; most = Math.max(most, run); } return most; };
  /** The resonance has three steps or more to go, and both have come in: presses before it moves at all; and does it stand still anywhere for longer than its share (presses to coming in, for every step) and one more? */
  let still = null;
  if (apart !== null) {
    const ks = sounds.slice(since.at, since.at + since.in.k + 1).map((v) => v.k), steps = Array.from({ length: 2 * STEPS }, (_, i) => i + 1).find((i) => F.k.f(ks[0] + side * i) >= -EPS), share = Math.max(since.in.to, since.in.k) / steps, most = longest(ks);
    if (since.touched) for (const name of ["the resonance stands still for longer than its share", since.over ? "... on the way over You" : "... on to the side where the thumb stands"]) book.fault(name, most >= share + 1, any(p), () => `${words()}, resonance ${ks.join(" ")}`, most); if (steps >= 3) still = ks.findIndex((k) => k !== ks[0]) - 1;
  }
  if (w.touched) { const run = longest(sounds.map((v) => v.m)); book.list("the thumb stays in a row", run, any(p)); book.share("ways in which the thumb stays ten presses or more in a row", run >= 10, any(p)); }
  return { sounds, apart, still, words, inside: PARTS.every((q) => { const f = F[q]?.f(w.v[q]); return f >= -EPS && f <= 1 + EPS; }) };
}
const mulberry = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const WHEN = [0, 1, 3, 6, Infinity], said = (home) => (home === 0 ? "known" : home === Infinity ? "never" : "later");

/** The one way that everything is held against: only the big buttons, known from the start, by the rule of 2026-12-30 -> [side][person's number]: the size of its middle press; and of all. */
function reference(rule, people) {
  const book = new Book(), own = { 1: [], "-1": [] };
  for (const p of people) for (const side of SIDES) { const { sounds } = toEnd(walker(rule, p, 0, book, "alone"), p, side, book, "alone"), sizes = sounds.slice(1).map((v, i) => heard(sounds[i], v)); for (const s of sizes) book.list("press", s, any(p)); own[side][p.i] = [...sizes].sort((a, b) => a - b)[sizes.length >> 1]; }
  return { own, middle: book.at("press", 0.5), largest: book.most("press") };
}

function count(rule, people, typical, ref, rounds) {
  const book = new Book(), LARGEST = 1.1 * ref.largest, alone = new Map();
  /** One way of the hands is over: is it one of those that were complained about? */
  const over = (w, p, kind, apart = null) => { book.share(`ways with one too far or running ahead, ${kind}`, w.bad, any(p)); if (apart !== null) { book.share(`both come in within one press, ${kind}`, apart <= 1, any(p)); book.fault(`they come in ${kind === "alone" ? "3" : "4"} presses or more apart, ${kind === "alone" ? "alone" : "after a small slider or a late answer"}`, apart >= (kind === "alone" ? 3 : 4), any(p), () => `${p.own.toFixed(1)} Hz u ${p.home.u.toFixed(2)}, ${kind}: ${w.moves.join(" ")}, ${apart} apart`, apart); book.list(`apart, ${kind}`, apart, any(p)); } };

  const stands = (still, p, kind) => { if (still !== null) { book.share(`resonance still for three presses or more at first, ${kind}`, still >= 3, any(p)); book.list(`resonance still at first, ${kind}`, still, any(p)); } }, inside = (p, side) => PARTS.every((q) => p.frames[side][q]?.start >= 0);

  for (const p of people) {
    for (const home of WHEN) for (const side of SIDES) {
      // ---- only the big button of one side
      const kind = home === 0 ? "alone" : home === Infinity ? "alone, never known" : "alone, known later", w = walker(rule, p, home, book, "alone", LARGEST), { sounds, apart, still, words, inside: both } = toEnd(w, p, side, book, kind), F = p.frames[side], sizes = sounds.slice(1).map((v, i) => heard(sounds[i], v)), n = sizes.length, whole = heard(sounds[0], sounds.at(-1));
      over(w, p, kind, apart); stands(still, p, kind); alone.set(`${p.i} ${home} ${side}`, sounds);
      for (const [who, by] of [["from the other side", from], ["there already", there]]) {
        const k = F.k, f = k?.f(w.v.k); book.share(`both inside at the end, ${who}, ${said(home)}`, both, by(p, side)); if (k) { book.share(`resonance past at the end, ${who}, ${said(home)}`, f > 1 + EPS && f > k.start + EPS, by(p, side)); }
        if (home === 0) { const most = { ...sounds[0], to: F.to && side * (F.to.end - p.hz) > 0 ? F.to.end : p.hz, k: k && side * k.end > 0 ? k.end : 0 }; book.share(`no way that could be heard without leaving a range, ${who}`, heard(sounds[0], most) < 0.35, by(p, side)); book.share(`a way that is hardly heard, ${who}`, whole < 0.35, by(p, side)); book.list(`presses to the end, ${who}`, n, by(p, side)); if (n) book.list(`press, ${who}`, [...sizes].sort((a, b) => a - b)[n >> 1], by(p, side)); book.list(`where the pitch ends, ${who}`, F.to ? F.to.f(w.v.to) : 0, F.to ? by(p, side) : 0); book.list(`where the resonance ends, ${who}`, k ? f : 0, k ? by(p, side) : 0); }
      }
      if (home === 0) {
        for (const s of sizes) book.list("press", s, any(p)); if (n && ref.own[side][p.i]) { const r = [...sizes].sort((a, b) => a - b)[n >> 1] / ref.own[side][p.i]; book.list("press against before", r, any(p)); book.share("a voice's middle press from 2/3 to 1.5 times what it was", r >= 2 / 3 && r <= 1.5, any(p)); }
        const out = PARTS.filter((q) => F[q]?.can && F[q].well && F[q].start < 0); if (out.length) book.share("who came in ends well inside", out.every((q) => { const f = F[q].f(w.v[q]); return f >= 0.1 - EPS && f <= 0.9 + EPS; }), any(p));
        const by = sounds.slice(1).map((v, i) => Math.abs(v.m - sounds[i].m)); if (n) { book.fault("the thumb is not at its end when the side is used up", Math.abs(w.v.m) !== rule.FAR, any(p), words); book.share("the thumb goes evenly", Math.max(...by) <= (2 * rule.FAR) / n + EPS, any(p)); book.list("largest way of the thumb", Math.max(...by), any(p)); }
        book.share("\"only a small change\" is said where it is one", rule.little(w.v, side) === whole < 1.1, any(p)); if (JSON.stringify(rule.pressed(sounds[0], side)) !== JSON.stringify(rule.pressed(sounds[0], side))) throw new Error("not a pure function");
      } else if (home !== Infinity) book.list("largest way of the thumb, known later", Math.max(0, ...sounds.slice(1).map((v, i) => Math.abs(v.m - sounds[i].m))), any(p));

      // ---- so many presses there, as many back, and on to the end of the other side
      for (const there of [1, 2, 3, 5, 8, CAP]) {
        const w = walker(rule, p, home, book, `${there === CAP ? "all" : there} there and back`, LARGEST), way = [w.v]; while (way.length <= there && w.big(side)) way.push(w.v); const n = way.length - 1; if (n < there && there !== CAP) continue;
        const { sounds } = toEnd(w, p, -side, book, "there and back"), back = sounds[Math.min(n, sounds.length - 1)], near = Math.min(...sounds.map((v) => heard(v, way[0]))), first = sounds.slice(1).findIndex((v) => heard(v, way[0]) <= near + EPS) + 1, off = Math.max(0, ...sounds.slice(1, first + 1).map((v) => beside(v, way)));
        over(w, p, "there and back"); if (home !== 0 && home !== Infinity) { book.list("known on the way, as many back: from the own voice", heard(back, way[0]), any(p)); continue; }
        const tell = () => `${p.own.toFixed(1)} Hz u ${p.home.u.toFixed(2)}, ${said(home)}, ${n} there: ${way.map((v) => `${v.to}/${v.k}`).join(" ")}, back: ${sounds.slice(1, n + 2).map((v) => `${v.to}/${v.k}`).join(" ")}`;
        if (n) { book.share("the way back comes by the own voice", near <= 0.25, any(p)); book.fault("the way back passes the own voice by", near > 0.5, any(p), tell, near); book.share("the way back is the way there", off <= 0.25, any(p)); book.fault("the way back is another one", off > 0.5, any(p), tell, off); book.share("as many back: exactly the voice as it was said", heard(back, way[0]) === 0, any(p)); book.list("as many back: from the own voice", heard(back, way[0]), any(p)); }
        const you = sounds.find((v) => v.to === v.hz && v.k === 0); if (you) book.fault("the own voice, but the thumb is not in the middle", you.m !== 0, any(p), tell);
      }

      // ---- a small slider first, or in the middle of the way
      for (const which of PARTS) for (const by of SIDES) {
        for (let c = 1; c <= 8; c++) { const w = walker(rule, p, home, book, "a small slider first", LARGEST); let i = 0; while (i < c && w.small(which, by)) i++; if (i < c) break; const { apart, still } = toEnd(w, p, side, book, "a small slider first"); over(w, p, "a small slider first", apart); if (c === 1) stands(still, p, "one press on a small slider first"); stands(still, p, "a small slider first"); if (home === 0) book.share("ways with one too far or running ahead, a small slider first, known from the start", w.bad, any(p)); }
        for (const n of [3, 7]) for (const c of [2, 6]) for (const then of SIDES) {
          const w = walker(rule, p, home, book, "a small slider on the way", LARGEST); let i = 0; while (i < n && w.big(side)) i++; for (i = 0; i < c && w.small(which, by); i++); const moved = i > 0;
          const stood = w.v; if (c === 2 && then === side) { const x = walkFrom(rule, stood, side); if (x !== null) book.list("after a small slider, one on and one back: from where it stood", x, any(p)); }
          const { apart, still } = toEnd(w, p, then, book, "a small slider on the way"); over(w, p, "a small slider on the way", then === side ? apart : null); if (then === side) stands(still, p, "a small slider on the way");
          else if (moved && apart !== null) { stands(still, p, "turned round after a small slider"); book.share("both come in within one press, turned round after a small slider, wherever the own voice lies", apart <= 1, any(p)); if (inside(p, then)) { const name = "turned round after a small slider, the own voice in that range"; book.share(`both come in within one press, ${name}`, apart <= 1, any(p)); book.fault(`they come in 4 presses or more apart, ${name}`, apart >= 4, any(p), () => `${p.own.toFixed(1)} Hz u ${p.home.u.toFixed(2)}: ${w.moves.join(" ")}, ${apart} apart`, apart); } }
        }
      }
    }

    // ---- the big slider is dragged: place by place, at once, away and back; then the buttons go on. And with a small one set before
    for (const home of [0, Infinity]) for (const side of SIDES) {
      const way = alone.get(`${p.i} ${home} ${side}`), places = Array.from({ length: rule.FAR }, (_, i) => side * (i + 1)), w = walker(rule, p, home, book, "dragged", LARGEST), at = [w.v], tell = (v, m) => () => `${p.own.toFixed(1)} Hz u ${p.home.u.toFixed(2)}, ${said(home)}, dragged to ${m}: ${v.to}/${v.k}; by presses ${way.map((v) => `${v.to}/${v.k}`).join(" ")}; place by place ${at.map((v) => `${v.to}/${v.k}`).join(" ")}`;
      for (const m of places) { const v = w.v; w.drag(m, true); at.push(w.v); book.fault("dragged on, but back in pitch or resonance", side * (w.v.to - v.to) < 0 || side * (w.v.k - v.k) < 0, any(p), tell(w.v, m)); const off = beside(w.v, way); book.share("dragged: on the way of the presses", off <= 0.25, any(p)); book.fault("dragged: another way than the presses", off > 0.5, any(p), tell(w.v, m), off); }
      for (const m of [3, 6, rule.FAR]) { const x = walker(rule, p, home, book, "dragged at once"); x.drag(side * m); const off = heard(x.v, at[m]); book.fault("dragged at once: another sound than place by place", off > 0.25, any(p), tell(x.v, m), off); }
      w.drag(-side * rule.FAR); w.drag(side * 6); { const off = heard(w.v, at[6]); book.fault("dragged away and back: another sound", off > 0.25, any(p), tell(w.v, 6), off); } w.letGo(); toEnd(w, p, side, book, "dragged, then pressed");
      const y = walker(rule, p, home, book, "dragged, and let go on You"); y.drag(side * 7); y.small("k", -side); y.drag(0); y.letGo();
      for (const which of PARTS) for (const by of SIDES) { const x = walker(rule, p, home, book, "a small slider, then dragged", LARGEST); for (let i = 0; i < 4 && x.small(which, by); i++); for (let m = x.v.m + side; Math.abs(m) <= rule.FAR; m += side) x.drag(m, true); x.letGo(); toEnd(x, p, side, book, "a small slider, then dragged, then pressed"); }
      const z = walker(rule, p, home, book, "both small ones back"); for (let i = 0; i < 4; i++) z.big(side); z.small("k", 0, 0); z.small("to", 0, p.hz);
    }

    // ---- anything, in any order
    const rnd = mulberry(p.i * 7919 + 20261231), pick = (l) => l[Math.floor(rnd() * l.length)];
    for (let r = 0; r < rounds; r++) {
      const w = walker(rule, p, pick(WHEN), book, "anything", LARGEST); let side = pick(SIDES);
      for (let i = 0; i < 16; i++) { const x = rnd(); if (rnd() < 0.25) side = -side; if (x < 0.5) w.big(side); else if (x < 0.82) w.small(pick(PARTS), pick(SIDES)); else if (x < 0.88) w.small(...(rnd() < 0.5 ? ["to", 0, Math.round(p.lowest + rnd() * (p.highest - p.lowest))] : ["k", 0, Math.round((2 * rnd() - 1) * STEPS)])); else { const to = x < 0.93 ? 0 : Math.round((2 * rnd() - 1) * rule.FAR); if (to !== w.v.m) { w.drag(to); w.letGo(); } } }
      toEnd(w, p, pick(SIDES), book, "anything"); over(w, p, "anything");
    }
  }
  // ---- nobody knows where the voice lies: a typical man or woman must not be taken out of the range
  for (const p of typical) for (const side of SIDES) { const w = walker(rule, p, Infinity, new Book(), "typical"); let n = 0; do { const g = p.frames[side].k, f = g.f(w.v.k); book.fault("not known: a typical voice past the far end", f > Math.max(1, g.start) + EPS, 1, () => `${p.own} Hz, the typical ${p.home.u ? "woman" : "man"}, ${side > 0 ? "feminine" : "masculine"}: ${w.v.to} Hz ${w.v.k} (${f.toFixed(2)})`, f - 1); } while (n++ < CAP && w.big(side)); }
  return book;
}
/** One press on and one back from there: how far from where it stood? null: there is no press to be had */
function walkFrom(rule, v, side) { const go = (x, s) => { const p = rule.pressed(x, s); if (!Object.keys(p).length) return null; const y = Object.freeze({ ...x, ...p }); return Object.freeze({ ...y, ...rule.letGo(y, "m", false) }); }, a = go(v, side), b = a && go(a, -side); return b ? heard(v, b) : null; }

// ---- the limits of the plan. row: its number there; is(book, ref) -> number; none: how often it may happen: never; least, most: a share, or a size against the rule of 2026-12-30
const none = (row, name) => ({ row, name, none: true, is: (b) => b.never.get(name)?.n ?? 0 }), pct = (row, name, least) => ({ row, name, least, unit: "%", is: (b) => b.pct(name) }), told = (name, is, unit = "") => ({ row: "", name, is, unit }), HANDS = ["a small slider first", "a small slider on the way", "alone, known later"], GROUPS = ["from the other side", "there already"];
const LIMITS = [
  none("1", "past the far end of its range"), { ...none("", "... while the other one is not through its own middle"), none: false }, none("2", "the one that is ahead goes on"), { ...none("", "the one that is ahead goes on, or goes home to an own voice that lies further out"), none: false }, none("14", "... after a small slider or a late answer, the own voice in that range"),
  ...["alone", "alone, known later", "a small slider first", "a small slider first, known from the start", "a small slider on the way", "there and back", "anything"].map((k) => told(`ways with one too far or running ahead, ${k}`, (b) => b.pct(`ways with one too far or running ahead, ${k}`), "%")),
  pct("3", "both come in within one press, alone", 95), none("3", "they come in 3 presses or more apart, alone"), ...HANDS.map((k) => pct("3", `both come in within one press, ${k}`, 90)), none("3", "they come in 4 presses or more apart, after a small slider or a late answer"), pct("14", "both come in within one press, turned round after a small slider, the own voice in that range", 90), none("14", "they come in 4 presses or more apart, turned round after a small slider, the own voice in that range"), told("both come in within one press, turned round after a small slider, wherever the own voice lies", (b) => b.pct("both come in within one press, turned round after a small slider, wherever the own voice lies"), "%"),
  ...["alone", "one press on a small slider first", "alone, known later"].map((k) => ({ row: "15", name: `resonance still for three presses or more at first, ${k}`, most: 5, unit: "%", is: (b) => b.pct(`resonance still for three presses or more at first, ${k}`) })), ...["a small slider first", "a small slider on the way", "turned round after a small slider"].map((k) => told(`resonance still for three presses or more at first, ${k}`, (b) => b.pct(`resonance still for three presses or more at first, ${k}`), "%")), none("15", "the resonance stands still for longer than its share"), { ...none("", "... on to the side where the thumb stands"), none: false }, { ...none("", "... on the way over You"), none: false },
  told("apart, alone: middle", (b) => b.at("apart, alone", 0.5)), told("apart, alone: nine in ten", (b) => b.at("apart, alone", 0.9)),
  none("4", "used up, but one is still short of its range"), pct("4", "who came in ends well inside", 95), ...GROUPS.map((g) => told(`both inside at the end, ${g}, known`, (b) => b.pct(`both inside at the end, ${g}, known`), "%")), ...GROUPS.flatMap((g) => ["pitch", "resonance"].map((q) => told(`where the ${q} ends, ${g}: middle (0 to 1)`, (b) => b.at(`where the ${q} ends, ${g}`, 0.5)))),
  { row: "5", name: "the middle press, against before", least: 85, most: 115, unit: "%", is: (b, ref) => (100 * b.at("press", 0.5)) / ref.middle }, pct("5", "a voice's middle press from 2/3 to 1.5 times what it was", 90), none("5", "a press larger than allowed"), none("5", "dragged by one place: a jump"), told("the middle press (just heard steps)", (b) => b.at("press", 0.5)), told("the largest press, alone", (b) => b.most("press")), ...GROUPS.flatMap((g) => [told(`the middle press, ${g}`, (b) => b.at(`press, ${g}`, 0.5)), told(`presses to the end, ${g}: middle`, (b) => b.at(`presses to the end, ${g}`, 0.5))]),
  none("6", "against its name"), none("7", "changes nothing"), none("7", "a side without an end"),
  pct("8", "the way back comes by the own voice", 95), none("8", "the way back passes the own voice by"), pct("8", "the way back is the way there", 95), none("8", "the way back is another one"), told("as many back: exactly the voice as it was said", (b) => b.pct("as many back: exactly the voice as it was said"), "%"), told("as many back: from the own voice, nine in ten", (b) => b.at("as many back: from the own voice", 0.9)), told("known on the way, as many back: from the own voice, nine in ten", (b) => b.at("known on the way, as many back: from the own voice", 0.9)), told("after a small slider, one on and one back: from where it stood, nine in ten", (b) => b.at("after a small slider, one on and one back: from where it stood", 0.9)),
  none("9", "the thumb goes the wrong way"), none("9", "the thumb is not at its end when the side is used up"), pct("9", "the thumb goes evenly", 95), none("9", "the own voice, but the thumb is not in the middle"), none("16", "the thumb leaps, four places or more"), { ...none("", "... of these where the voice stands as with nothing set by hand, and places that sound alike are passed"), none: false }, { ...none("", "... to You, where the sound is the own voice"), none: false }, told("after a small slider or a late answer: the thumb stays", (b) => b.pct("after a small slider or a late answer: the thumb stays"), "%"), told("after a small slider or a late answer: the thumb goes 2 or 3 places", (b) => b.pct("after a small slider or a late answer: the thumb goes 2 or 3 places"), "%"), told("the thumb stays in a row: nine in ten", (b) => b.at("the thumb stays in a row", 0.9)), told("the thumb stays in a row: worst", (b) => b.most("the thumb stays in a row")), told("ways in which the thumb stays ten presses or more in a row", (b) => b.pct("ways in which the thumb stays ten presses or more in a row"), "%"), told("largest way of the thumb, known later: worst", (b) => b.most("largest way of the thumb, known later")),
  pct("10", "dragged: on the way of the presses", 95), none("10", "dragged: another way than the presses"), none("10", "dragged at once: another sound than place by place"), none("10", "dragged away and back: another sound"), none("10", "dragged on, but back in pitch or resonance"),
  none("11", "not known: a typical voice past the far end"), ...GROUPS.map((g, i) => ({ row: "11", name: `not known: resonance past at the end, ${g}`, most: [10, 40][i], unit: "%", is: (b) => b.pct(`resonance past at the end, ${g}, never`) })), ...GROUPS.flatMap((g) => ["later", "never"].map((h) => told(`both inside at the end, ${g}, ${h === "later" ? "known later" : "never known"}`, (b) => b.pct(`both inside at the end, ${g}, ${h}`), "%"))),
  none("12", "a small slider moves the other one, or not where it was put"), none("12", "both at the own voice, but not the big one"), none("12", "let go on You: not the voice as it was said"), none("12", "a value that cannot be"),
  { row: "13", name: "a way that is hardly heard, there already", most: 5, unit: "%", is: (b) => b.pct("a way that is hardly heard, there already") }, told("no way that could be heard without leaving a range, there already", (b) => b.pct("no way that could be heard without leaving a range, there already"), "%"), { row: "13", name: "a way that is hardly heard, from the other side", most: 1, unit: "%", is: (b) => b.pct("a way that is hardly heard, from the other side") }, told("\"only a small change\" is said where it is one", (b) => b.pct("\"only a small change\" is said where it is one"), "%"),
];
const kept = (l, x) => (Number.isNaN(x) ? null : l.none ? x === 0 : l.least !== undefined || l.most !== undefined ? (l.least === undefined || x >= l.least - EPS) && (l.most === undefined || x <= l.most + EPS) : null);

/** One voice, press by press. */
function show(rule, words) {
  const [who, ...moves] = words.trim().split(/\s+/), [own, u] = who.split("/").map(Number), p = ready([{ ...personAt(own, u, 1.2), women: 1, men: 1 }])[0]; let blind = moves[0] === "?", v = Object.freeze({ own: p.own, hz: p.hz, lowest: p.lowest, highest: p.highest, home: blind ? null : p.home, to: p.hz, k: 0, ...rule.START });
  const at = (x, side) => PARTS.map((q) => { const f = p.frames[side][q]?.f(x[q]); return f === undefined ? "no range" : `${f.toFixed(2).padStart(5)}${f < 0 ? " short" : f > 1 ? " PAST " : " in   "}`; }).join("  "), row = (name, x, y) => console.log(`${name.padEnd(5)} ${String(x.to).padStart(4)} Hz ${String(x.k).padStart(3)} | thumb ${String(x.m).padStart(3)} | feminine ${at(x, 1)} | masculine ${at(x, -1)}${y ? ` | ${heard(x, y).toFixed(2)}` : ""}`);
  console.log(`${rule.name}: own ${p.hz} Hz (${p.lowest} to ${p.highest}), lies at ${u}${blind ? ", which nobody knows" : ""}; where pitch and resonance stand in either range (0 comes in, .5 middle, 1 far end); last: the press, in just heard steps`); row("own", v);
  for (const move of moves) {
    if (move === "?") continue; if (move === "!") { v = Object.freeze({ ...v, home: p.home }); blind = false; console.log("now it is known"); continue; }
    const [, what, sign, times] = move.match(/^([mpk])([+-])(\d+)$/) ?? []; if (!what) throw new Error(`not a move: ${move}`); const side = sign === "+" ? 1 : -1, which = { m: "m", p: "to", k: "k" }[what];
    for (let i = 0; i < Number(times); i++) { const x = v, patch = which === "m" ? rule.pressed(v, side) : rule.setTo(v, which, which === "to" ? clamp(v.to + side * PITCH_BY, v.lowest, v.highest) : clamp(v.k + side, -STEPS, STEPS)); if (!Object.keys(patch).length) { console.log(`${what}${sign}    there is no more of that side`); break; } v = Object.freeze({ ...v, ...patch }); v = Object.freeze({ ...v, ...rule.letGo(v, which, false) }); row(`${what}${sign}`, v, x); }
  }
}

// ---- all of it
os.setPriority(os.constants.priority.PRIORITY_LOW);
const load = async (file) => ({ ...ruleOf(await import(pathToFileURL(path.resolve(file)).href), path.basename(file).replace(/\.m?js$/, "")), file }), rules = [await load(BEFORE)]; for (const file of arg.rule.split(",").filter(Boolean)) if (path.resolve(file) !== path.resolve(BEFORE)) rules.push(await load(file));
if (arg.break) { const which = arg.break === "all" ? Object.keys(BREAK) : arg.break.split(","), whole = rules.at(-1); for (const b of which) rules.push({ ...BREAK[b](whole), name: `${b}!` }); }
if (arg.show) for (const r of rules) show(r, arg.show);
else {
  const began = performance.now(), people = ready(arg.people ? realPeople(arg.people) : grid()), ref = reference(rules[0], people), parts = Number(arg.threads);
  if (!isMainThread) parentPort.postMessage(rules.map((r) => count(r, people.filter((p) => p.i % workerData.parts === workerData.part), workerData.part === 0 ? TYPICAL : [], ref, Number(arg.random)).data()));
  else {
    const all = await Promise.all(Array.from({ length: parts }, (_, part) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), workerData: { part, parts } }); w.on("message", ok); w.on("error", no); })));
    tellAll(rules.map((_, i) => all.reduce((b, x) => b.add(x[i]), new Book())), people, ref, (performance.now() - began) / 1000);
  }
}
/** The code of a rule file without its comments: how much there is of it. */
function sizeOf({ file, START }) { const code = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "").replace(/\s+/g, " "); return `${code.length} characters of code, fields of its own: ${Object.keys(START).join(" ")}`; }
function tellAll(books, people, ref, seconds) {
  let missed = 0;
  console.log(`${people.length} ${arg.people ? "real sentences" : "voices of the grid"}, ${rules.length} rules, ${seconds.toFixed(0)} s. A press by the rule of 2026-12-30, only the big buttons: middle ${ref.middle.toFixed(3)}, largest ${ref.largest.toFixed(3)} just heard steps.`);
  for (const r of rules) if (!r.name.endsWith("!")) console.log(`${r.name}: ${sizeOf(r)}`);
  console.log(`Never: how many cases, and in brackets how common they are among real people. ! a limit is missed.\n${"".padEnd(111)}${"limit".padEnd(12)}${rules.map((r) => r.name.slice(0, 17).padEnd(18)).join("")}`);
  const table = LIMITS.map((l) => {
    const x = books.map((b) => l.is(b, ref)), ok = x.map((v) => kept(l, v)); if (ok.at(-1) === false) missed++;
    const cell = (v, i) => { const e = books[i].never.get(l.name), s = Number.isNaN(v) ? "-" : e || l.none ? `${v}${e?.n ? ` (${+((100 * e.w) / e.ofW).toPrecision(2)} %)` : ""}` : l.unit === "%" ? `${v.toFixed(1)} %` : `${+v.toFixed(3)}`; return `${ok[i] === false ? "!" : " "}${s}`.padEnd(18); };
    const limit = l.none ? "never" : l.least !== undefined && l.most !== undefined ? `${l.least} to ${l.most} %` : l.least !== undefined ? `>= ${l.least} %` : l.most !== undefined ? `<= ${l.most} %` : "told";
    console.log(`${String(l.row).padStart(2)} ${l.name.padEnd(108)}${limit.padEnd(12)}${x.map(cell).join("")}`); return { row: l.row, name: l.name, limit, values: Object.fromEntries(rules.map((r, i) => [r.name, { value: x[i], kept: ok[i] }])) };
  });
  if (arg.examples) for (const [i, r] of rules.entries()) { console.log(`\n${r.name}: of each kind that should never happen the case with the most ordinary voice`); for (const [name, e] of books[i].never) if (e.n) console.log(`  ${name} (${e.n} of ${e.of}${e.most ? `, worst ${e.most.toFixed(2)}` : ""}): ${e.first}`); }
  if (arg.out) writeFileSync(arg.out, JSON.stringify({ people: people.length, ref: { middle: ref.middle, largest: ref.largest }, rules: rules.map((r) => r.name), table, never: Object.fromEntries(rules.map((r, i) => [r.name, Object.fromEntries(books[i].never)])) }, null, 1));
  console.log(missed ? `\n${rules.at(-1).name}: ${missed} limits missed` : `\n${rules.at(-1).name}: all limits kept`);
  process.exitCode = missed ? 1 : 0;
}
