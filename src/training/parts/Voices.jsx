// Voices.jsx — the second door: the sentence in the everyday voice and then in the trained one.
import { useEffect, useState } from "react";
import { visit } from "../session.js";
import { sayFinding, SENTENCE, SHELL, wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Saying } from "../ui/Saying.jsx";
import { Button, Pips, Screen } from "../ui/Screen.jsx";
import { useSentence } from "../ui/useTurn.js";

const REST_MS = 1000;

export function Voices({ goal, kept }) {
  const w = wordsOf("voices", goal), both = [kept.a, kept.b], n = both.filter(Boolean).length, [came, setCame] = useState(n === 2), [rest, setRest] = useState(false), on = n < 2 && !rest;
  const said = useSentence(on, (take) => { visit.keep(n === 0 ? { a: [take] } : { b: [take] }); setRest(true); }, n);
  useEffect(() => {
    if (!rest) return undefined;
    const id = setTimeout(() => { if (n === 2) visit.next(); else setRest(false); }, REST_MS);
    return () => clearTimeout(id);
  }, [rest, n]);
  if (came) return <Screen heading={w.heading} line={w.after} foot={<Foot other={<Button onClick={() => { visit.keep({ a: undefined, b: undefined }); setCame(false); }} data-training-again="">{w.again}</Button>} />} />;
  return (
    <Saying words={SENTENCE} how={kept.soft ? SHELL.softly : SHELL.aloud} said={said} on={on} line={[w.line, w.second, w.after][n]} lostLine={wordsOf("sentence", goal).lost} missed={{ unheard: sayFinding("afterTry", { key: "unheard", numbers: {} }, goal), silent: SHELL.notYet }}
      eyebrow={<Pips at={Math.min(n, 1)} of={2} label={SHELL.once(Math.min(n + 1, 2), 2)} />} />
  );
}
