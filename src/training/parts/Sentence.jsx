// Sentence.jsx — screen 2: the sentence in the usual voice, twice, and a third time where the two came out far apart (usual.js).
import { useEffect, useState } from "react";
import { visit } from "../session.js";
import { prepare } from "../shaper.js";
import { sayFinding, SENTENCE, SHELL, wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Saying } from "../ui/Saying.jsx";
import { Button, Pips, Screen } from "../ui/Screen.jsx";
import { useSentence } from "../ui/useTurn.js";
import { saidUsual, TIMES } from "../usual.js";

const REST_MS = 1000, READ_MS = 2200;

export function Sentence({ goal, kept }) {
  const w = wordsOf("sentence", goal), third = kept.apart === "asks", [n, setN] = useState(kept.usual?.length ?? 0), enough = n >= TIMES && !third, of = Math.max(TIMES + third, n), [came, setCame] = useState(enough), [rest, setRest] = useState(false);
  const said = useSentence(!enough && !rest, (take) => { visit.keep(saidUsual(kept, take)); setN(n + 1); setRest(true); }, n);
  useEffect(() => { prepare(); }, []);
  useEffect(() => {
    if (!rest) return undefined;
    const id = setTimeout(() => { if (enough) visit.next(); else setRest(false); }, third ? READ_MS : REST_MS);
    return () => clearTimeout(id);
  }, [rest, enough, third]);
  if (came) return <Screen heading={SENTENCE} say line={w.after} foot={<Foot other={<Button onClick={() => { visit.keep({ usual: [] }); setN(0); setCame(false); }} data-training-again="">{w.again}</Button>} />} />;
  return (
    <Saying words={SENTENCE} how={kept.soft ? SHELL.softly : SHELL.aloud} said={said} on={!enough && !rest} line={third ? w.apart : n > TIMES ? w.afterThird : enough ? w.after : n ? w.second : w.line} lostLine={w.lost} missed={{ unheard: sayFinding("afterTry", { key: "unheard", numbers: {} }, goal), silent: SHELL.notYet }}
      eyebrow={<Pips at={rest ? n - 1 : n} of={of} label={SHELL.once(Math.min(of, rest ? n : n + 1), of)} />} />
  );
}
