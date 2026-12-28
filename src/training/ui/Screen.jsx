// Screen.jsx — the frame of every screen: words with a heading that takes the focus when the screen is new, a picture (on a wide window beside the words), and
// below them what is to be done: the turn bar or buttons, always in the same place, near the thumb.
import { useEffect, useRef } from "react";
import { player } from "../player.js";
import { visit } from "../session.js";
import { SHELL } from "../text.js";
import { useStore } from "./useStore.js";

let seen = 0; // visit's moves when a heading last took the focus
const TWICE_MS = 500; // the second tap of a double one must not press what has come in the same place; nor one that was meant for the line that has just gone by itself (there Enter, too)

/** say: the heading is something to say (large and light), dim: not yet; reads: one of several lines, which: another one comes in the same place; above: what stands over it; stage: another word, another screen in the same place; pic: the picture; turn: <TurnBar>; foot: buttons */
export function Screen({ eyebrow, above, heading, line, say = false, reads, dim = false, stage = "", pic, turn, foot, children }) {
  const ref = useRef(null), was = useRef(stage), { moves } = useStore(visit), { silent } = useStore(player), since = useRef(0), place = turn ? "turn" : "foot";
  useEffect(() => { since.current = performance.now(); }, [stage, place, reads]);
  useEffect(() => {
    // Another screen, or the button that was pressed went with the old one. Opening the tab leaves the focus on the tab.
    if (moves !== seen || was.current !== stage || (moves && document.activeElement === document.body)) ref.current.focus({ preventScroll: true });
    seen = moves; was.current = stage;
  }, [moves, stage]);
  useEffect(() => { if (say && !dim) ref.current.scrollIntoView({ block: "nearest" }); }, [say, dim]); // very large text: what is to be read stands there when it is one's turn
  return (
    <div className="tr-screen" key={stage}>
      <div className="tr-body">
        <div className="tr-words">
          {eyebrow && <div className="tr-eyebrow">{eyebrow}</div>}
          {above}
          <h2 ref={ref} tabIndex={-1} className={say ? "tr-say" : "tr-h"} data-dim={dim || undefined} data-reads={reads} aria-live={reads === undefined ? undefined : "polite"}>{reads === undefined ? heading : <span className="tr-in" key={reads}>{heading}</span>}</h2>
          {say ? <div role="status">{line && <p className="tr-p tr-in" key={line}>{line}</p>}</div> : line && <p className="tr-p">{line}</p>}
          {children}
        </div>
        {pic && <div className="tr-pic">{pic}</div>}
      </div>
      {(turn || foot) && (
        <div className="tr-act" onClickCapture={(e) => { if ((e.detail > 0 || reads !== undefined) && performance.now() - since.current < TWICE_MS) { e.preventDefault(); e.stopPropagation(); } }}>
          <p className="tr-s tr-silent" role="status">{silent && SHELL.silent}</p>
          {turn}{foot && <div className="tr-foot">{foot}</div>}
        </div>
      )}
    </div>
  );
}

/** go: the one button that leads on */
export function Button({ go = false, small = false, ...rest }) {
  return <button type="button" className="tr-btn" data-go={go || undefined} data-small={small || undefined} {...rest} />;
}

/** One of a few answers. of: { id: words }; value: the id chosen, or undefined */
export function Choice({ label, of, value, onChoose, name }) {
  return (
    <div className="tr-choice" role="group" aria-label={label}>
      {Object.entries(of).map(([id, words]) => <button key={id} type="button" className="tr-chip" aria-pressed={value === id} onClick={() => onChoose(id)} data-training-answer={`${name}-${id}`}>{words}</button>)}
    </div>
  );
}

/** "Try 2 of 3", seen as three small signs */
export const Pips = ({ at, of, label }) => <span className="tr-pips"><span>{label}</span><span aria-hidden="true">{Array.from({ length: of }, (_, i) => <i key={i} data-at={i < at ? "was" : i === at ? "now" : "next"} />)}</span></span>;
