// hopPairing.js — gives each DSP analysis frame the pitch of its own chunk, once.
//
// The capture source sends every 25 ms chunk to the DSP worker and to the
// pitch worker; their results reach the page independently, the pitch a
// little later (1.5–3 ms in desktop Chrome and Firefox). Until 2026-12-15 a
// frame read the newest pitch post at once, so practically every frame drew
// the previous chunk's pitch, and a stalled pitch worker's last post counted
// as a new detection on every frame for up to 250 ms.
//
// Frames are held until the pitch post their chunk triggered arrives (both
// carry the chunk's capture time), at most WAIT_MS, and leave in order. A
// frame that goes without its own pitch takes the newest post no frame has
// used; with none it gets null: no new detection. But when the post before
// already said what this one would be (`foretell`, the worker's `early`), the
// frame gets that, and its own post is dropped when it comes after all.
//
// Frames are no longer held after GIVE_UP frames in a row ran into the wait
// (a pitch worker that is behind or gone; START_GIVE_UP before the first
// post, which comes ~150 ms into a session): the display then works as it
// did, a post late but without the wait. The first post, or RESUME posts in a
// row within WAIT_MS of their frame, end that.
//
// Pure: the caller passes the clock and the timer. A hidden page slows timers
// down, so every arrival also releases the frames whose time is up.
// measurements/live-timing-2026-12-15.md

export const WAIT_MS = 20;
export const GIVE_UP = 4;
export const START_GIVE_UP = 40; // 1 s
export const RESUME = 8;
const MAX_POSTS = 40; // 1 s of posts no frame has used
const MAX_SEEN = 80;

/**
 * release(frame, pitch, info): called in order for every frame. pitch = the
 * post to use as a new detection, or null; info = { waitedMs, own }.
 * foretell(post): the post after this one, when this one already tells it, or
 * null.
 */
export function createHopPairing({ release, now, foretell = () => null, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let frames = []; // held: { t, frame, at }
  let posts = []; // unused: { t, post }
  let seen = []; // recent frames' arrivals, for the lateness of their posts: { t, at }
  let holding = true;
  let started = false; // a post has come
  let missed = 0;
  let onTime = 0;
  let timer = null;
  let before = null; // the own post the last frame got, or null
  let told = null; // the chunk whose post a frame got from the one before

  const isTime = (t) => typeof t === "number" && Number.isFinite(t);

  function letGo(f, own) {
    let pitch = null;
    const next = own || before === null ? null : foretell(before);
    before = own ? own.post : null;
    if (own) {
      pitch = own.post;
      posts = posts.filter((p) => p.t > f.t);
    } else {
      // The newest unused post from a chunk up to this one (all of them when
      // the times can't be compared).
      const usable = isTime(f.t) ? posts.filter((p) => !isTime(p.t) || p.t <= f.t) : posts;
      if (usable.length) {
        pitch = usable[usable.length - 1].post;
        posts = posts.filter((p) => !usable.includes(p));
      } else if (next && isTime(f.t)) {
        pitch = next;
        told = f.t;
      }
    }
    release(f.frame, pitch, { waitedMs: now() - f.at, own: !!own });
  }

  function flush() {
    const t = now();
    while (frames.length) {
      const f = frames[0];
      const own = isTime(f.t) ? posts.find((p) => p.t === f.t) : null;
      // A later chunk's post is here: this frame's will not come any more.
      const passed = posts.some((p) => isTime(p.t) && p.t > f.t);
      const timeUp = t - f.at >= WAIT_MS;
      if (!own && holding && isTime(f.t) && !passed && !timeUp) break;
      frames.shift();
      if (own) missed = 0;
      else if (holding && timeUp && ++missed >= (started ? GIVE_UP : START_GIVE_UP)) { holding = false; onTime = 0; }
      letGo(f, own);
    }
    if (timer !== null) { clearTimer(timer); timer = null; }
    if (frames.length) timer = setTimer(() => { timer = null; flush(); }, Math.max(0, frames[0].at + WAIT_MS - t));
  }

  return {
    /** A DSP analysis frame; t = its chunk's capture time (s). */
    frame(t, frame) {
      const at = now();
      if (isTime(t)) { seen.push({ t, at }); if (seen.length > MAX_SEEN) seen.shift(); }
      frames.push({ t, frame, at });
      flush();
    },
    /** A pitch post; t = the capture time of the chunk that triggered it (s). */
    post(t, post) {
      const first = !started;
      started = true;
      if (first) missed = 0;
      if (told === null || t !== told) posts.push({ t, post });
      if (posts.length > MAX_POSTS) posts.shift();
      if (!holding && isTime(t)) {
        const f = seen.find((s) => s.t === t);
        onTime = !f || now() - f.at <= WAIT_MS ? onTime + 1 : 0;
        if (first || onTime >= RESUME) { holding = true; missed = 0; }
      }
      flush();
    },
    reset() {
      if (timer !== null) { clearTimer(timer); timer = null; }
      frames = []; posts = []; seen = []; before = null; told = null;
      holding = true; started = false; missed = 0; onTime = 0;
    },
    get held() { return frames.length; },
    get holding() { return holding; },
  };
}
