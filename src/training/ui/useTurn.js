// useTurn.js — a turn of the user's for as long as a screen shows it.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { sentence } from "../mic.js";
import { visit } from "../session.js";
import { useStore } from "./useStore.js";

/**
 * begin() -> Turn (mic.js), null: not now; onTake(take) when it has come to its end; false: that was nothing, once more. Starts over after "Feels tight?",
 * and when `again` changes. -> the turn, or null
 */
export function useTurn(begin, onTake, again = 0) {
  const { tight } = useStore(visit), [turn, setTurn] = useState(null), [round, setRound] = useState(0), calls = useRef(null);
  useEffect(() => { calls.current = { begin, onTake }; });
  useEffect(() => {
    if (tight) return undefined;
    const mine = calls.current.begin();
    let gone = false;
    setTurn(mine);
    mine?.result.then((take) => { if (take && !gone && calls.current.onTake(take) === false) setRound((n) => n + 1); });
    return () => { gone = true; mine?.cancel(); setTurn(null); };
  }, [tight, again, round]);
  return turn;
}

const never = () => () => {};
/** Whole seconds of voice so far: a render a second, not twenty. */
export function useSeconds(turn) {
  const now = () => Math.floor((turn?.getState().voicedS ?? 0) + 0.02);
  return useSyncExternalStore(turn?.subscribe ?? never, now, now);
}
/** level() for <Wave> */
export const useLevel = (turn) => useCallback(() => turn?.getState().level ?? 0, [turn]);

const LEAST_S = 0.5, MOST = 3;
/**
 * A sentence of the user's, while `on`. When nothing was heard, or the microphone went in the middle of it, it asks again by itself, and gives up after the
 * third time (lost) until retry(). onTake(take) may answer false: that was nothing. which: another sentence, another turn.
 */
export function useSentence(on, onTake, which) {
  const [missed, setMissed] = useState(0), lost = missed >= MOST;
  const turn = useTurn(() => (on && !lost ? sentence() : null), (take) => { if (take.ended === "lost" || take.voicedS < LEAST_S || onTake(take) === false) setMissed(missed + 1); else setMissed(0); }, `${which} ${on} ${missed}`);
  return { turn, missed, lost, retry: () => setMissed(0) };
}
