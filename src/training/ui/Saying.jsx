// Saying.jsx — a sentence to be read out, with nothing to look at but the answer to the voice: screens 2 and 5, and the second voice's door.
import { SHELL } from "../text.js";
import { Button, Screen } from "./Screen.jsx";
import { TurnBar } from "./TurnBar.jsx";
import { Wave } from "./Wave.jsx";
import { useLevel, useSilence } from "./useTurn.js";

const QUIET_S = 8;

/** said: useSentence()'s; on: it is the user's turn; lostLine: when nobody was heard three times; missed: { unheard, silent, afterS }: the lines for nothing, and for nothing yet; bar: the turn bar while it is not */
export function Saying({ words, eyebrow, line, missed, said, on, how, lostLine, bar, who = "none", level }) {
  const mine = useLevel(said.turn), { lost, why } = said, silent = useSilence(said.turn, missed.afterS ?? QUIET_S);
  return (
    <Screen say heading={words} dim={!on || lost} eyebrow={eyebrow} line={lost ? lostLine : on && silent ? (silent === "noise" ? SHELL.yourTurnNow : missed.silent) : why === "part" ? SHELL.part : why ? missed.unheard : line}
      pic={<div className="tr-stage"><Wave who={on && !lost ? "you" : who} level={on ? mine : level} /></div>}
      turn={lost ? <TurnBar title={SHELL.stopped}><Button small onClick={said.retry} data-training-retry="">{SHELL.tryAgain}</Button></TurnBar>
        : on ? <TurnBar who="you" level={mine} title={SHELL.yourTurn} line={how}><Button small onClick={() => said.turn?.done()} data-training-done="">{SHELL.done}</Button></TurnBar>
          : bar ?? <TurnBar title={SHELL.moment} />} />
  );
}
