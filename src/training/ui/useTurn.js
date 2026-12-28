// useTurn.js — a turn of the user's for as long as a screen shows it.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { listening, missing, sentence } from "../mic.js";
import { visit } from "../session.js";
import { useStore } from "./useStore.js";

/**
 * begin() -> Turn (mic.js), null: not now; onTake(take) when it has come to its end; false: that was nothing, once more. Starts over after a page that lay
 * over the screen, and when `again` changes. -> the turn, or null
 */
export function useTurn(begin, onTake, again = 0) {
  const { held } = useStore(visit), [turn, setTurn] = useState(null), [round, setRound] = useState(0), calls = useRef(null);
  useEffect(() => { calls.current = { begin, onTake }; });
  useEffect(() => {
    if (held) return undefined;
    const mine = calls.current.begin();
    let gone = false;
    setTurn(mine);
    mine?.result.then((take) => { if (take && !gone && calls.current.onTake(take) === false) setRound((n) => n + 1); });
    return () => { gone = true; mine?.cancel(); setTurn(null); };
  }, [held, again, round]);
  return turn;
}

const never = () => () => {};
/** level() for <Wave> */
export const useLevel = (turn) => useCallback(() => turn?.getState().level ?? 0, [turn]);
const AFTER_NOISE_S = 4;
/** Has nobody spoken yet, after so many seconds? "noise": something was heard, and let go: a cough, or somebody who is hardly heard and should not wait long */
export function useSilence(turn, seconds) {
  const now = () => { const s = turn?.getState(); return s?.phase === "waiting" && s.seconds >= (s.forgot ? Math.min(AFTER_NOISE_S, seconds) : seconds) && (s.forgot ? "noise" : true); };
  return useSyncExternalStore(turn?.subscribe ?? never, now, now);
}

/** Has nobody been heard for so long, at whatever place of the turn? true: not once yet; "noise": something was */
export function useQuiet(turn, seconds) {
  const now = () => { const s = turn?.getState(); return Boolean(s) && s.phase !== "over" && s.quietS >= seconds && (s.voicedS > 0 ? "noise" : true); };
  return useSyncExternalStore(turn?.subscribe ?? never, now, now);
}

const MOST = 3;
/**
 * A sentence of the user's, while `on`. When nothing was heard, only a part, or the microphone went in the middle of it, it asks again by itself, and gives up
 * after the third time (lost) until retry(). A cough before it is let go without a word the first time. whole: { least: seconds of voice in a whole one, voiceS } (mic.js:
 * listening, missing). why: "unheard" | "part" | null, what the last one was. onTake(take) may answer false: that was nothing. which: another sentence, another turn.
 */
export function useSentence(on, onTake, which, whole) {
  const [{ missed, why }, setMiss] = useState({ missed: 0, why: null }), lost = missed >= MOST;
  const turn = useTurn(() => (on && !lost ? sentence(listening(why, whole)) : null), (take) => {
    const now = missing(take, why, whole) ?? (onTake(take) === false ? "unheard" : null);
    setMiss({ missed: now ? missed + 1 : 0, why: now });
  }, `${which} ${on} ${missed}`);
  return { turn, missed, why, lost, retry: () => setMiss({ missed: 0, why: null }) };
}
