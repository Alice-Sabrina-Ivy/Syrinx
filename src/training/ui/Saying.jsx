// Saying.jsx — a sentence to be read out, with nothing to look at but the answer to the voice: screens 2 and 5, and the second voice's door.
import { SHELL } from "../text.js";
import { Button, Screen } from "./Screen.jsx";
import { TurnBar } from "./TurnBar.jsx";
import { Wave } from "./Wave.jsx";
import { useLevel } from "./useTurn.js";

/** said: useSentence()'s; on: it is the user's turn; lostLine: when nobody was heard three times; bar: the turn bar while it is not */
export function Saying({ words, eyebrow, line, hint, said, on, how = SHELL.aloud, lostLine, bar, who = "none", level }) {
  const mine = useLevel(said.turn), { lost } = said;
  return (
    <Screen say heading={words} dim={!on || lost} eyebrow={eyebrow} line={lost ? lostLine : hint || line}
      pic={<div className="tr-stage"><Wave who={on && !lost ? "you" : who} level={on ? mine : level} /></div>}
      turn={lost ? <TurnBar title={SHELL.moment}><Button small onClick={said.retry} data-training-retry="">{SHELL.tryAgain}</Button></TurnBar>
        : on ? <TurnBar who="you" level={mine} title={SHELL.yourTurn} line={how}><Button small onClick={() => said.turn?.done()} data-training-done="">{SHELL.done}</Button></TurnBar>
          : bar ?? <TurnBar title={SHELL.moment} />} />
  );
}
