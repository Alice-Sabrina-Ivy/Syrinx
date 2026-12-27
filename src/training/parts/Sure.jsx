// Sure.jsx — "How sure is this?": what was tested, by whom, and what is only practice. From the first screen.
import { wordsOf } from "../text.js";
import { Button } from "../ui/Screen.jsx";
import { Sheet } from "../ui/Sheet.jsx";

export function Sure({ goal, onClose }) {
  const w = wordsOf("sure", goal);
  return (
    <Sheet heading={w.heading} line={w.line} onClose={onClose}>
      <ul className="tr-sure">
        {[...w.items, w.own].map(([says, from]) => <li key={from}>{says} <cite>{from}</cite></li>)}
        <li>{w.practice}</li>
        <li>{w.nobody}</li>
      </ul>
      <div className="tr-foot"><Button onClick={onClose} data-training-sure-close="">{w.close}</Button></div>
    </Sheet>
  );
}
