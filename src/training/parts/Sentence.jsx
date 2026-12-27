// Sentence.jsx — screen 2: the sentence in the usual voice, twice: one alone wanders too much to compare with.
import { useEffect, useState } from "react";
import { visit } from "../session.js";
import { prepare } from "../shaper.js";
import { sayFinding, SENTENCE, SHELL, wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Saying } from "../ui/Saying.jsx";
import { Button, Pips, Screen } from "../ui/Screen.jsx";
import { useSentence } from "../ui/useTurn.js";

const TIMES = 2, REST_MS = 1000;

export function Sentence({ goal, kept }) {
  const w = wordsOf("sentence", goal), usual = kept.usual ?? [], n = usual.length, enough = n >= TIMES, [came, setCame] = useState(enough), [rest, setRest] = useState(false);
  const said = useSentence(!enough && !rest, (take) => { visit.keep({ usual: [...usual, take] }); setRest(true); }, n);
  useEffect(() => { prepare(); }, []);
  useEffect(() => {
    if (!rest) return undefined;
    const id = setTimeout(() => { if (enough) visit.next(); else setRest(false); }, REST_MS);
    return () => clearTimeout(id);
  }, [rest, enough]);
  if (came) return <Screen heading={SENTENCE} say line={w.after} foot={<Foot other={<Button onClick={() => { visit.keep({ usual: [] }); setCame(false); }} data-training-again="">{w.again}</Button>} />} />;
  return (
    <Saying words={SENTENCE} how={kept.soft ? SHELL.softly : SHELL.aloud} said={said} on={!enough && !rest} line={enough ? w.after : n ? w.second : w.line} lostLine={w.lost} missed={{ unheard: sayFinding("afterTry", { key: "unheard", numbers: {} }, goal), silent: SHELL.notYet }}
      eyebrow={<Pips at={rest ? n - 1 : n} of={TIMES} label={SHELL.once(Math.min(TIMES, rest ? n : n + 1), TIMES)} />} />
  );
}
