// resonanceReader.js — whose value is the page's one resonance line? The trained network's (resonance-net/net-worker.js) while it runs, else the
// earlier reading's (resonance/resonance-worker.js). That one always runs: "Likely heard as" is built on it, and it says whether the sound is of phone
// quality or a held vowel, which goes for both. Each has a scale of its own, so everything that is drawn or said asks for the reader first.
// Pure: messages go in, the snapshot to show comes out.
import { anyValue, createHeld } from "../resonance-net/rowState.js";

/** No value for so much sound though its worker runs: it hangs, and what it said last must not stand. */
const LOST_S = 3;

/** told: called when there is something new to show or to say. */
export function createResonanceReader(told = () => {}) {
  let earlier = null, net = null, status = "idle", reason = null, ref = null, draws = "earlier", clock = -Infinity; // clock: the newest sound, s
  let held = createHeld();
  const lost = () => status === "ready" && net !== null && clock - net.t > LOST_S;
  function decide() {
    if (status !== "ready" || net === null || lost()) draws = "earlier";
    else if (anyValue(net).u !== null || earlier?.u == null) draws = "net"; // back from a pause it waits for a value of its own, a rough one too; then it stays
  }
  return {
    /** The earlier reading's newest post, or null: it has none to show. */
    earlier(post) { earlier = post; held.take(post?.verdict === "sustained", clock); decide(); told(); },
    /** A message of the network's worker (its values, and its status with the scale); status "ended": Mic off, "idle": switched off. */
    net(m) {
      if (m.type === "net") { const { type: _, ms: __, ...of } = m; net = of; clock = Math.max(clock, m.t); }
      else {
        if (m.scale) ref = m.scale;
        if (m.status !== status) net = null;
        if (m.status === "loading") { clock = -Infinity; held = createHeld(); } // a new session
        if (m.status !== "ended") { status = m.status; reason = m.reason ?? null; }
        else if (status !== "error") { status = "idle"; reason = null; } // (what went wrong stays, for Settings)
      }
      decide(); told();
    },
    /** The sound has come so far (s, audio clock). */
    heardTo(t) {
      const drew = draws;
      if (t < clock - LOST_S) net = null; // the audio clock was set back
      clock = t; decide();
      if (draws !== drew) told();
    },
    /** "net" or "earlier" */
    draws: () => draws,
    /** What Settings says of the network: { status: idle | loading | ready | slow | error, reason }. */
    state: () => (lost() ? { status: "slow", reason: null } : { status, reason }),
    /** null, or the earlier reading's post as it is, or { reader: "net", ref: its scale, t ... clock (net-worker.js "net"), verdict (rowState.js createHeld), heldAt, narrowband }. */
    snapshot: () => (draws === "net" ? { reader: "net", ref, ...net, verdict: held.is(clock) ? "sustained" : earlier?.verdict === "sustained" ? null : earlier?.verdict ?? null, heldAt: held.lastAt(), narrowband: earlier?.narrowband ?? null } : earlier),
  };
}
