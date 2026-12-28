// useLines.js — lines to read out loud, one after the other, in one recording (mic.js read()): the next one comes by itself.
import { useState, useSyncExternalStore } from "react";
import { read } from "../mic.js";
import { drawLines } from "../phrases.js";
import { useTurn } from "./useTurn.js";

export const LINES = 5;
const never = () => () => {};

/** onTake: useTurn's; good: phrases.js. Others are drawn each time the screen comes. -> { turn, lines, at } */
export function useLines(onTake, good) {
  const [lines] = useState(() => drawLines(LINES, { good })), turn = useTurn(() => read({ voices: lines.map((l) => l.voiceS) }), onTake);
  const now = () => turn?.getState().line ?? 0, at = useSyncExternalStore(turn?.subscribe ?? never, now, now);
  return { turn, lines, at };
}
