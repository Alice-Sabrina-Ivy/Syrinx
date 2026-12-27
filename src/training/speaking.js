// speaking.js — the player says when the page speaks (bridge.js: what follows from it). Beside bridge.js only so that the page's first load stays small.
import { page, pageSpan } from "./bridge.js";

/** A room and a loudspeaker's buffer are over by then. */
export const TAIL_MS = 500;
const KEPT_MS = 20000; // sound that is still on its way through a busy computer

/** The page begins (true) or ends (false) to play a voice. later: ms from now until the end is heard (a Bluetooth loudspeaker). */
export function setPageSpeaking(on, later = 0) {
  const now = Date.now(), last = pageSpan();
  if (on === (last?.to === Infinity)) return;
  // One that is not over yet, or begins again within its tail, is the same one.
  page.spans = [...page.spans.filter((s) => s.to <= now && s.to > now - KEPT_MS), { from: last?.to > now ? last.from : now, to: on ? Infinity : now + later + TAIL_MS }];
  for (const fn of page.tell) fn(pageSpan());
}
