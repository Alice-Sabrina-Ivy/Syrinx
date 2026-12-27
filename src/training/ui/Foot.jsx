// Foot.jsx — Back and "Go on".
import { visit } from "../session.js";
import { SHELL } from "../text.js";
import { Button } from "./Screen.jsx";

/** other: a button in the place of Back */
export function Foot({ next = SHELL.next, onNext = () => visit.next(), disabled = false, other }) {
  return (
    <>
      {other ?? (visit.canGoBack() && <Button onClick={() => visit.back()} data-training-back="">{SHELL.back}</Button>)}
      <Button go disabled={disabled} onClick={onNext} data-training-next="">{next}</Button>
    </>
  );
}
