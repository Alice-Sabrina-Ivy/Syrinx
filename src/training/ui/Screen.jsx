// Screen.jsx — the frame of every screen: words with a heading that takes the focus when the screen is new, a picture (on a wide window beside the words), and
// below them what is to be done: the turn bar or buttons, always in the same place, near the thumb.
import { useEffect, useRef } from "react";
import { visit } from "../session.js";
import { useStore } from "./useStore.js";

let seen = 0; // visit's moves when a heading last took the focus

/** say: the heading is something to say, or to talk about (large and light), dim: not yet; stage: another word, another screen in the same place; pic: the picture; turn: <TurnBar>; foot: buttons */
export function Screen({ eyebrow, heading, line, say = false, dim = false, stage = "", pic, turn, foot, children }) {
  const ref = useRef(null), was = useRef(stage), { moves } = useStore(visit);
  useEffect(() => {
    // Another screen, or the button that was pressed went with the old one. Opening the tab leaves the focus on the tab.
    if (moves !== seen || was.current !== stage || (moves && document.activeElement === document.body)) ref.current.focus({ preventScroll: true });
    seen = moves; was.current = stage;
  }, [moves, stage]);
  return (
    <div className="tr-screen" key={stage}>
      <div className="tr-body">
        <div className="tr-words">
          {eyebrow && <div className="tr-eyebrow">{eyebrow}</div>}
          <h2 ref={ref} tabIndex={-1} className={say ? "tr-say" : "tr-h"} data-dim={dim || undefined}>{heading}</h2>
          {line && <p className="tr-p" key={say ? line : undefined}>{line}</p>}
          {children}
        </div>
        {pic && <div className="tr-pic">{pic}</div>}
      </div>
      {(turn || foot) && <div className="tr-act">{turn}{foot && <div className="tr-foot">{foot}</div>}</div>}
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
