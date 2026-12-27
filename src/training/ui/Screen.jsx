// Screen.jsx — the frame of every screen: a heading that takes the focus when the screen is new, a middle that scrolls, buttons and the turn bar below it.
import { useEffect, useRef } from "react";
import { visit } from "../session.js";
import { useStore } from "./useStore.js";

let seen = 0; // visit's moves when a heading last took the focus

/** say: the heading is a sentence to be spoken (large and light); foot: buttons; turn: a <TurnBar> */
export function Screen({ heading, line, say = false, foot, turn, children }) {
  const ref = useRef(null), { moves } = useStore(visit);
  useEffect(() => {
    // Another screen, or the button that was pressed went with the old one. Opening the tab leaves the focus on the tab.
    if (moves !== seen || (moves && document.activeElement === document.body)) ref.current.focus({ preventScroll: true });
    seen = moves;
  }, [moves]);
  return (
    <>
      <div className="tr-body">
        <h2 ref={ref} tabIndex={-1} className={say ? "tr-say" : "tr-h"}>{heading}</h2>
        {line && <p className="tr-p">{line}</p>}
        {children}
      </div>
      {foot && <div className="tr-foot">{foot}</div>}
      {turn}
    </>
  );
}

/** go: the one button that leads on */
export function Button({ go = false, small = false, ...rest }) {
  return <button type="button" className="tr-btn" data-go={go || undefined} data-small={small || undefined} {...rest} />;
}
