// Talk.jsx — screen 1: 20 seconds in the usual voice. Shows how a turn is used; the pitch line is still to come.
import { talk } from "../mic.js";
import { visit } from "../session.js";
import { SHELL, wordsOf } from "../text.js";
import { Bars } from "../ui/Bars.jsx";
import { Button, Screen } from "../ui/Screen.jsx";
import { TurnBar } from "../ui/TurnBar.jsx";
import { useTurn } from "../ui/useTurn.js";

export function Talk({ goal }) {
  const w = wordsOf("talk", goal), turn = useTurn(() => talk({ voicedS: 20 }), (take) => { visit.keep({ talk: take }); visit.next(); });
  return (
    <Screen heading={w.heading} line={w.line}
      turn={<TurnBar who="you" title={SHELL.listening} line={SHELL.goesOn}>{turn && <Bars turn={turn} />}<Button small onClick={() => turn?.done()} data-training-done="">{SHELL.done}</Button></TurnBar>} />
  );
}
