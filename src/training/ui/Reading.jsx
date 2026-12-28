// Reading.jsx — a screen with lines to read (useLines.js): the one that is up large, the one before small above it, so that a step
// that came too early hides nothing. (After the last one the turn is over: what is said later is not in the take.)
import { SHELL } from "../text.js";
import { Button, Pips, Screen } from "./Screen.jsx";
import { TurnBar } from "./TurnBar.jsx";
import { useLevel, useQuiet } from "./useTurn.js";

const QUIET_S = 8;

/** reading: useLines()'s; line: how to read; pic: the picture below, or a function of the voice's level */
export function Reading({ reading: { turn, lines, at }, line, pic }) {
  const level = useLevel(turn), quiet = useQuiet(turn, QUIET_S), last = at === lines.length - 1;
  return (
    <Screen say reads={at} heading={lines[at].words} eyebrow={<Pips at={at} of={lines.length} label={SHELL.once(at + 1, lines.length)} />}
      above={<><div className="tr-how"><p className="tr-p" data-gone={Boolean(quiet) || undefined}>{line}</p><div role="status">{quiet && <p className="tr-p">{quiet === "noise" ? SHELL.notWhole : SHELL.notYet}</p>}</div></div><p className="tr-was">{lines[at - 1]?.words}</p></>} pic={typeof pic === "function" ? pic(level) : pic}
      turn={<TurnBar who="you" level={level} title={SHELL.yourTurn} line={last ? SHELL.lastLine : SHELL.byItself}>
        <Button small onClick={() => turn?.next()} {...(last ? { "data-training-done": "" } : { "data-training-line": at })}>{last ? SHELL.done : SHELL.nextLine}</Button>
      </TurnBar>} />
  );
}
