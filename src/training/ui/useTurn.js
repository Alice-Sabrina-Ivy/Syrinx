// useTurn.js — a turn of the user's for as long as a screen shows it.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BEGUN_S, sentence, VOICE_S } from "../mic.js";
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
/** Whole seconds of voice so far: a render a second, not twenty. */
export function useSeconds(turn) {
  const now = () => Math.floor((turn?.getState().voicedS ?? 0) + 0.02);
  return useSyncExternalStore(turn?.subscribe ?? never, now, now);
}
/** level() for <Wave> */
export const useLevel = (turn) => useCallback(() => turn?.getState().level ?? 0, [turn]);
/** Has nobody spoken yet, after so many seconds? "noise": only a cough or the like was heard */
export function useSilence(turn, seconds) {
  const now = () => { const s = turn?.getState(); return s?.phase === "waiting" && s.seconds >= seconds && (s.forgot ? "noise" : true); };
  return useSyncExternalStore(turn?.subscribe ?? never, now, now);
}

const LEAST_S = 0.5, MOST = 3;
/**
 * A sentence of the user's, while `on`. A cough before it is forgotten (mic.js; not after "unheard": who is hardly heard is told at once). When nothing was heard, only a part, or the microphone went in the middle of it, it asks again by itself, and gives up
 * after the third time (lost) until retry(). least: seconds of voice in a whole one, asked for once (somebody may be that fast; but a noise, BEGUN_S, is never one) and not after Done; voiceS: mic.js. why: "unheard" | "part" | null,
 * what the last one was. onTake(take) may answer false: that was nothing. which: another sentence, another turn.
 */
export function useSentence(on, onTake, which, { least = VOICE_S, voiceS = VOICE_S } = {}) {
  const [{ missed, why }, setMiss] = useState({ missed: 0, why: null }), lost = missed >= MOST, begunS = BEGUN_S * (voiceS / VOICE_S);
  const turn = useTurn(() => (on && !lost ? sentence({ voiceS, begunS: why === "unheard" ? 0 : begunS }) : null), (take) => {
    const now = take.ended === "lost" || take.voicedS < LEAST_S ? "unheard" : take.ended === "pause" && (take.voicedS < begunS || (take.voicedS < least && why !== "part")) ? "part" : onTake(take) === false ? "unheard" : null;
    setMiss({ missed: now ? missed + 1 : 0, why: now });
  }, `${which} ${on} ${missed}`);
  return { turn, missed, why, lost, retry: () => setMiss({ missed: 0, why: null }) };
}
