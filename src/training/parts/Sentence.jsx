// Sentence.jsx — screen 2: the sentence in the usual voice. So far once; how often is judge.js's measurement to say.
import { sentence } from "../mic.js";
import { visit } from "../session.js";
import { SENTENCE, SHELL, wordsOf } from "../text.js";
import { Bars } from "../ui/Bars.jsx";
import { Button, Screen } from "../ui/Screen.jsx";
import { TurnBar } from "../ui/TurnBar.jsx";
import { useTurn } from "../ui/useTurn.js";

export function Sentence({ goal }) {
  const w = wordsOf("sentence", goal), turn = useTurn(() => sentence(), (take) => { visit.keep({ usual: [take] }); visit.next(); });
  return (
    <Screen heading={SENTENCE} line={w.line} say
      turn={<TurnBar who="you" title={SHELL.yourTurn} line={w.heading}>{turn && <Bars turn={turn} />}<Button small onClick={() => turn?.done()} data-training-done="">{SHELL.done}</Button></TurnBar>} />
  );
}
