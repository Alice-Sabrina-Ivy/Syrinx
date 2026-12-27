// Leave.jsx — X in the middle of a visit: asked once, because it cannot be taken back.
import { visit } from "../session.js";
import { wordsOf } from "../text.js";
import { Button } from "../ui/Screen.jsx";
import { Sheet } from "../ui/Sheet.jsx";

export function Leave({ goal }) {
  const w = wordsOf("leave", goal), stay = () => visit.hold(null);
  return (
    <Sheet heading={w.heading} line={w.line} onClose={stay}>
      <div className="tr-foot">
        <Button onClick={() => visit.close()} data-training-leave="">{w.close}</Button>
        <Button go onClick={stay} data-training-stay="">{w.stay}</Button>
      </div>
    </Sheet>
  );
}
