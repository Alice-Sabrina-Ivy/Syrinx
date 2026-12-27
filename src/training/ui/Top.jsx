// Top.jsx — the head of every screen of a visit: X, how far it is, "Tight or stuck?".
import { visit } from "../session.js";
import { SHELL } from "../text.js";
import { X } from "./icons.jsx";
import { useStore } from "./useStore.js";

export function Top() {
  useStore(visit);
  const { at, of, share } = visit.progress();
  return (
    <div className="tr-top">
      <button type="button" className="tr-x" onClick={() => visit.leave()} aria-label={SHELL.close} data-training-close=""><X size={18} /></button>
      <div className="tr-segs" role="img" aria-label={SHELL.progress(at + 1, of)}>
        {Array.from({ length: of }, (_, i) => <i key={i}><b style={{ transform: `scaleX(${i < at ? 1 : i === at ? share : 0})` }} data-done={i < at || undefined} /></i>)}
      </div>
      <button type="button" className="tr-tight" onClick={() => visit.hold("rest")} data-training-tight=""><span>{SHELL.tight}</span></button>
    </div>
  );
}
