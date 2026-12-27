// useTurn.js — a turn of the user's for as long as a screen shows it.
import { useEffect, useRef, useState } from "react";
import { visit } from "../session.js";
import { useStore } from "./useStore.js";

/** begin() -> Turn (mic.js), null: not now; onTake(take) when it has come to its end. Starts over after "Feels tight?", and when `again` changes. -> the turn, or null */
export function useTurn(begin, onTake, again = 0) {
  const { tight } = useStore(visit), [turn, setTurn] = useState(null), calls = useRef(null);
  useEffect(() => { calls.current = { begin, onTake }; });
  useEffect(() => {
    if (tight) return undefined;
    const mine = calls.current.begin();
    let gone = false;
    setTurn(mine);
    mine?.result.then((take) => { if (take && !gone) calls.current.onTake(take); });
    return () => { gone = true; mine?.cancel(); setTurn(null); };
  }, [tight, again]);
  return turn;
}
