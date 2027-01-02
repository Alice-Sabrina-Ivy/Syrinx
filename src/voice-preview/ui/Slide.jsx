// Slide.jsx — one slider: "you" is exactly in the middle with a grey mark, the way from there to the thumb is violet, what this voice cannot reach is dotted,
// the goal is a thin green frame. Two shapes of it: the big one ("More masculine" to "More feminine"), its two buttons below it with "You" between them; and the
// small ones for Pitch and Resonance, with their name and value above and the two buttons at the rail's ends. The buttons do the same on all three: a small step
// (about a twentieth of the rail), and it plays as soon as no other press follows. Only at its end the big one's, which are what most people press, still play what is there.
//
// The browser's own slider lies under it, with fine places (scale.ticks); what a place means, Hz or a step, says the scale (sliders.js). A finger is as wide as 60 Hz of the pitch slider, so three
// things are done here for who wants an exact pitch: the thumb stays under the finger where it was taken hold of, instead of jumping there with its middle; it
// does not jump either when the browser tells of the first movement only after some 15 px, as Chrome does (while the finger goes on
// the thumb catches up with it, or the slider's end would lie beyond the edge of a phone); and a finger that rolls a little as it is lifted does not
// change what it had rested on. On the mark in the middle a finger's thumb holds fast: that is "you", to the Hz. And a finger that comes down beside the thumb
// moves nothing before it goes sideways or is lifted: most of those want to scroll the page.
import { useEffect, useRef } from "react";
import { restedOn } from "../sliders.js";

/** With a key the sound waits until a screen reader has said the new value; after a button until it is known that no other tap follows. */
const KEY_MS = 1000, TAP_MS = 350;
const MARK = 4; // px: so close to the middle is the middle, for a finger
const NEAR = 24, LATE = 16, LONG = 0.3; // px: a finger that comes down so close to the middle of the thumb has taken hold of it (the mouse: on the thumb itself); so far a finger may be when the browser first says that it moves; the way, as a share of the rail, on which the thumb catches up with the finger
const KEYS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }, clamp = (v) => Math.min(1, Math.max(0, v));

/** A finger that had only touched the rail is lifted: there it goes, and plays. Not if it has gone up or down, on a page that has nothing to scroll. */
const tapped = ({ to, dx, dy }, { on, onLet }) => { if (to === null || dy > Math.max(dx, LATE / 2)) return; on(to); onLet(0); };

/**
 * id, name; says: the value for a screen reader; now: where it stands, least, most: its ends for this voice; same: is it all as it was said? then the thumb is grey; scale: sliders.js;
 * ends: [darker, brighter]; spent(-1 or 1): is there no more of that button's side?; on(value) -> has it moved?, onStep(-1 or 1), a press on a button -> has anything changed? (The thumb of the big one may stay.); onLet(ms): it was let go; onSaid(): after an end button by key
 * the big one: middle: what stands under the middle (a small one has none)
 * a small one: beside: what stands behind the name; value: what stands at the right; goal: { from, to } 0 to 1
 */
export function Slide({ id, name, beside, value, says, now, least, most, same, scale, ends, spent, middle, goal, describedBy, on, onStep, onLet, onSaid }) {
  const ref = useRef(null), calls = useRef(null), hand = useRef(null); // hand: a finger or the mouse has it: { place: where it is, grip: how far beside the middle of the thumb, gain: so much of it goes away with every step of the way, last: where it was before, late: LATE as a share of the rail, until it moves, way: how many px the thumb can go, from: where the thumb was, x, y: where it came down, dx, dy: how far it is from there, waits: it has not said yet whether it wants to scroll, to: the value for it, if not, gone: it did, seen: [{ at (ms), value }] }
  const at = scale.at(now), tick = Math.round((2 * at - 1) * scale.ticks), big = middle !== undefined;
  useEffect(() => { calls.current = { on, onLet, scale }; });
  // the browser's own "change" (React's is its "input"): a finger or the mouse has let go, or a screen reader has moved it, which says the new value first
  useEffect(() => {
    const el = ref.current, change = () => {
      const h = hand.current, c = calls.current;
      hand.current = null;
      if (h?.gone) return;
      if (h?.waits) { tapped(h, c); return; }
      const back = h?.finger ? restedOn(h.seen, performance.now(), c.scale.at, h.way) : null;
      if (back !== null) c.on(back);
      c.onLet(h ? 0 : KEY_MS);
    };
    el.addEventListener("change", change);
    return () => el.removeEventListener("change", change);
  }, []);
  /** Where the pointer is on the rail, 0 to 1; beyond its ends, too. */
  const thumbOf = () => parseFloat(getComputedStyle(ref.current).getPropertyValue("--t")) * parseFloat(getComputedStyle(document.documentElement).fontSize); // px; --t: how wide it is, in rem (shaper.css)
  const placeOf = (e) => { const r = ref.current.getBoundingClientRect(), thumb = thumbOf(); return (e.clientX - r.left - thumb / 2) / (r.width - thumb); };
  const take = (e) => {
    const place = placeOf(e), wide = ref.current.getBoundingClientRect().width, way = wide - thumbOf(), finger = e.pointerType === "touch", held = Math.abs(place - at) * wide <= (finger ? NEAR : thumbOf() / 2);
    hand.current = { place, grip: held ? place - at : 0, gain: 0, last: place, late: held && finger ? LATE / wide : 0, way, finger, from: at, x: e.clientX, y: e.clientY, dx: 0, dy: 0, waits: finger && !held, to: null, seen: [{ at: performance.now(), value: now }] };
  };
  const goes = (e) => { const h = hand.current; if (h) { h.place = placeOf(e); h.dx = Math.abs(e.clientX - h.x); h.dy = Math.abs(e.clientY - h.y); } };
  const free = (e) => {
    const h = hand.current; if (!h) return;
    goes(e);
    // the browser says nothing of a way of some 15 px: that short one from the thumb to the mark is seen here
    if (h.late && h.from !== 0.5 && h.dx > 1.5 * MARK && Math.abs(h.place - 0.5) * h.way <= MARK) { hand.current = null; on(scale.from(0.5)); onLet(0); return; }
    setTimeout(() => { if (hand.current !== h) return; hand.current = null; if (h.waits) tapped(h, calls.current); }, h.waits ? 60 : 300); // (nothing had moved: there is no "change")
  };
  /** The browser has taken the finger away. To scroll the page: then nothing has happened here. */
  const lost = () => { const h = hand.current; if (h?.waits) h.gone = true; setTimeout(() => { if (hand.current === h) hand.current = null; }, 300); };
  const moved = (e) => {
    const n = Number(e.target.value), h = hand.current, there = (n / scale.ticks + 1) / 2;
    // a screen reader goes on by one of the fine places, which may be less than a whole Hz; on the big one as its buttons do
    if (!h) { const to = scale.from(there), by = n - tick; if (big && Math.abs(by) === 1) onStep(by); else on(to === now ? now + Math.sign(by) : to); return; }
    if (h.gone) return;
    if (h.waits && h.dx <= h.dy) { h.to = scale.from(there); return; }
    h.waits = false;
    const place = Math.abs(clamp(h.place) - there) < 0.02 ? h.place : there, by = place - h.grip - at;
    if (h.late && by) { h.grip += Math.sign(by) * Math.min(Math.abs(by), h.late); h.late = 0; h.gain = Math.abs(h.grip) / LONG; }
    else h.grip -= Math.sign(h.grip) * Math.min(Math.abs(h.grip), h.gain * Math.max(0, (place - h.last) * Math.sign(h.grip)));
    h.last = place;
    const mid = (p) => h.finger && Math.abs(p - 0.5) * h.way <= MARK; // the finger is on the mark, and the thumb still behind it; or the thumb is
    if (mid(place) && (place - h.grip - 0.5) * (h.from - 0.5) > 0) h.grip = 0;
    const thumb = clamp(place - h.grip), to = scale.from(mid(thumb) ? 0.5 : thumb);
    if (to !== h.seen.at(-1).value) { h.seen.push({ at: performance.now(), value: to }); if (h.seen.length > 200) h.seen.shift(); }
    on(to);
  };
  const keys = (e) => {
    const by = KEYS[e.key], to = by ? now + by : e.key === "PageUp" ? now + scale.page : e.key === "PageDown" ? now - scale.page : e.key === "Home" ? least : e.key === "End" ? most : null;
    if (to === null) return;
    e.preventDefault(); hand.current = null;
    if (big && by ? onStep(by) : on(to)) onLet(KEY_MS);
  };
  // several taps in a row are one move
  const press = (e, d) => { const byKey = e.detail === 0; if (!onStep(d) && !big) return; if (byKey) onSaid(); onLet(byKey ? KEY_MS : TAP_MS); };
  const end = (d) => {
    const right = d > 0 ? 1 : 0, last = spent(d), off = last && !big; // (there one of the big one's plays what is there once more: it is not off)
    return <button type="button" className="vs-end" aria-disabled={off || undefined} data-spent={last && big ? "" : undefined} onClick={(e) => { if (!off) press(e, d); }} data-vs-by={d}>{big ? ends[right] : <span>{ends[right]}</span>}</button>;
  };
  const down = end(-1), up = end(1), named = big ? { "aria-label": name } : { "aria-labelledby": `vs-${id}` };
  const rail = (
    <div className="vs-rail" style={{ "--place": at }}>
      {goal && <i className="vs-goal" style={{ "--low": goal.from, "--high": goal.to }} />}
      <input ref={ref} className="vs-track" data-focus={id} type="range" min={-scale.ticks} max={scale.ticks} step={1} value={tick} {...named} aria-describedby={describedBy} aria-valuetext={says} data-same={same ? "" : undefined}
        style={{ "--from": Math.min(0.5, at), "--to": Math.max(0.5, at), "--least": scale.at(least) }} onPointerDown={take} onPointerUp={free} onPointerCancel={lost} onPointerMove={goes} onChange={moved} onKeyDown={keys} />
    </div>
  );
  return big ? (
    <div className="vs-big" role="group" aria-label={name} data-part={id}>
      {rail}
      <div className="vs-ends">{down}<span className="vs-you" aria-hidden="true">{middle}</span>{up}</div>
    </div>
  ) : (
    <div className="vs-sub" role="group" aria-label={name} data-part={id}>
      <div className="vs-top"><b id={`vs-${id}`}>{name}</b>{beside}<span aria-hidden="true" data-value="">{value}</span></div>
      <div className="vs-bar">{down}{rail}{up}</div>
    </div>
  );
}
