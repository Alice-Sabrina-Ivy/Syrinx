// Rest.jsx — "Tight or stuck?", from every screen of a visit, and after "Tight". Back to where it was, except while copying: then only the first words, once.
import { useState } from "react";
import { visit } from "../session.js";
import { wordsOf } from "../text.js";
import { Right } from "../ui/icons.jsx";
import { Button } from "../ui/Screen.jsx";
import { Sheet } from "../ui/Sheet.jsx";

export function Rest({ goal, part, kept }) {
  const w = wordsOf("rest", goal), [stuck, setStuck] = useState(false), back = () => visit.hold(null), copying = part === "tries" || part === "feel", groups = kept.tries ?? [[]], less = copying && groups.length < 2;
  const done = groups.some((g) => g.length); // after the second group there is no third: on to listening, or to one's own words
  const again = less ? () => { visit.keep({ short: true, tries: [...groups, []] }); visit.go("tries"); } : copying ? () => visit.go(done ? "came" : "own") : back;
  return (
    <Sheet heading={w.heading} line={w.line} onClose={back}>
      <ol className="tr-steps">{w.steps.map((s) => <li key={s}><span>{s}</span></li>)}</ol>
      <p className="tr-name">{w.ask}</p>
      <div className="tr-foot">
        <Button onClick={() => { if (part === "end") visit.close(); else visit.go("end"); }} data-training-stop="">{w.stop}</Button>
        <Button go onClick={again} data-training-again="">{less ? w.less : copying && done ? w.listen : w.again}</Button>
      </div>
      <p className="tr-s">{w.doctor}</p>
      <button type="button" className="tr-row" aria-expanded={stuck} onClick={() => setStuck(!stuck)} data-training-stuck="">{w.stuck}<span className="tr-turnable"><Right size={16} /></span></button>
      {stuck && <dl className="tr-helps tr-in">{w.helps.map(([when, then]) => <div key={when}><dt>{when}</dt><dd>{then}</dd></div>)}</dl>}
    </Sheet>
  );
}
