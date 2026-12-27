// Rest.jsx — "Feels tight?", from every screen of a visit. Its three small things to do are still to come.
import { visit } from "../session.js";
import { wordsOf } from "../text.js";
import { Button } from "../ui/Screen.jsx";
import { Sheet } from "../ui/Sheet.jsx";

export function Rest({ goal }) {
  const w = wordsOf("rest", goal), back = () => visit.rest(false);
  return (
    <Sheet heading={w.heading} line={w.line} onClose={back}>
      <div className="tr-foot"><Button go onClick={back} data-training-again="">{w.again}</Button><Button onClick={() => visit.close()} data-training-stop="">{w.stop}</Button></div>
    </Sheet>
  );
}
