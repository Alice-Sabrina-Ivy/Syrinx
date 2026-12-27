// Which.jsx — screen 3: which one would you like to sound like? Shows how versions are made and played; "Set it myself" is still to come.
import { useEffect, useState } from "react";
import { usualVoice } from "../judge.js";
import { visit } from "../session.js";
import { versions } from "../shaper.js";
import { choices, firstStep } from "../steps.js";
import { wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { PlayButton } from "../ui/PlayButton.jsx";
import { Screen } from "../ui/Screen.jsx";

export function Which({ goal, kept }) {
  const w = wordsOf("which", goal), take = kept.usual?.at(-1), [made, setMade] = useState([]), [chosen, setChosen] = useState(null);
  const { hz } = usualVoice(kept.talk).numbers, rows = choices(goal, hz);
  useEffect(() => {
    let gone = false;
    versions(take, [{ st: 0, pct: 0 }, ...rows], (v) => { if (!gone) setMade((all) => [...all, v]); });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for a take
  }, [take]);
  const of = ({ st, pct }) => made.find((v) => v.want.st === st && v.want.pct === pct), same = of({ st: 0, pct: 0 });
  const on = (pick) => { visit.keep({ chosen: pick, step: firstStep(goal, hz, pick) }); visit.next(); };
  return (
    <Screen heading={w.heading} line={w.line} foot={<Foot disabled={!chosen} onNext={() => on({ st: chosen.st, pct: chosen.pct })} />}>
      <div className="tr-pick" style={{ margin: "18px 0 9px", border: 0, background: "none" }}><PlayButton sound={same?.sound} from={same?.from} name="same" label={w.same} kind="usual" /><span>{w.same}</span></div>
      {rows.map((r) => (
        <div key={r.id} className="tr-pick" style={{ marginBottom: 9, borderColor: chosen?.id === r.id ? "var(--mark)" : undefined }} data-training-row={r.id}>
          <PlayButton sound={of(r)?.sound} from={of(r)?.from} name={r.id} label={w.rows[r.id]} />
          <button type="button" className="tr-name" style={{ flex: 1, minHeight: 44, textAlign: "left", cursor: "pointer" }} aria-pressed={chosen?.id === r.id} onClick={() => setChosen(r)}>{w.rows[r.id]}</button>
        </div>
      ))}
      <button type="button" className="tr-link" onClick={() => on(null)} data-training-none="">{w.none}</button>
    </Screen>
  );
}
