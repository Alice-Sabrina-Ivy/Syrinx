// Feel.jsx — screen 6: easy or tight, before any result. "Tight" opens the rest page, which goes on with only the first words, or ends the visit.
import { visit } from "../session.js";
import { wordsOf } from "../text.js";
import { Screen } from "../ui/Screen.jsx";

export function Feel({ goal, kept }) {
  const w = wordsOf("feel", goal), say = (feel) => visit.keep({ feel: [...(kept.feel ?? []), feel] });
  return (
    <Screen heading={w.heading} line={w.line}
      pic={
        <div className="tr-feel">
          <button type="button" className="tr-big" onClick={() => { say("easy"); visit.next(); }} data-training-easy="">{w.easy}</button>
          <button type="button" className="tr-big" onClick={() => { say("tight"); visit.hold("rest"); }} data-training-istight="">{w.tight}</button>
        </div>
      } />
  );
}
