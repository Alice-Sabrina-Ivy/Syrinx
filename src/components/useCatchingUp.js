// useCatchingUp.js — which readings are still made mostly from another voice
// than the one on the pitch line now (utils/catchingUp.js). It reads the
// points of the pitch graph as they come, in App, whichever tab is open.

import { useEffect, useState } from "react";
import { READINGS_TOP_HZ } from "../audio/pitchPost.js";
import { createCatchingUp, READING_WINDOWS } from "../utils/catchingUp.js";

/** -> read(data): the points of the graph's list that are new since the last read (at first: since `seen`). */
export function createNewPoints(seen = []) {
  let last = seen.at(-1) ?? null;
  return (data) => {
    let i = data.length;
    while (i > 0 && data[i - 1] !== last) i--;
    last = data.at(-1) ?? null;
    return data.slice(i);
  };
}

const NONE = Object.freeze({ resonance: false, heardAs: false });

/** Takes the graph's list each time it grew -> { resonance, heardAs }: the same object while nothing changes. A pause
 *  changes nothing: what was catching up still is. */
export function createCatchingUpReader(seen = [], rule = undefined) {
  const fresh = createNewPoints(seen), each = Object.entries(READING_WINDOWS).map(([name, window]) => [name, createCatchingUp(window, rule)]);
  let is = NONE;
  return (data) => {
    for (const p of fresh(data)) {
      if (!p.voiced || p.held || p.own === false || p.stands) continue; // no reading is made of a held note that only the line shows
      const level = p.heardLevel ?? p.level;
      // No reading gets a pitch up there. The guess goes on standing with the voice before, so that one is compared; the resonance row says by itself
      // that this voice cannot be read, and its 5 s of voice would wait for as long as it lasts.
      const high = Math.max(p.pitch, level) > READINGS_TOP_HZ;
      const now = Object.fromEntries(each.map(([name, c]) => [name, high && name === "resonance" ? is[name] : c.push(p.time, p.pitch, level, !p.unread && p.pitch <= READINGS_TOP_HZ)]));
      if (now.resonance !== is.resonance || now.heardAs !== is.heardAs) is = now;
    }
    return is;
  };
}

export function useCatchingUp({ pitchTraceRef, subscribeTrace, epoch }) {
  const [is, setIs] = useState(NONE);
  useEffect(() => {
    const read = createCatchingUpReader(pitchTraceRef.current), unsubscribe = subscribeTrace(() => setIs(read(pitchTraceRef.current)));
    return () => { unsubscribe(); setIs(NONE); };
  }, [pitchTraceRef, subscribeTrace, epoch]);
  return is;
}
