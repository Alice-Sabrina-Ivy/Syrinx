// useFocus.js — who gets the focus when a screen has changed under it (session.js says so): a button that was pressed is not there any more, and a screen
// reader has to hear what is there now. Not on a mere visit to the tab: that leaves the focus on the tab.
import { useEffect, useRef } from "react";

let seen = 0;
/** focus: { to, n } -> a ref for the screen; the element in it with data-focus={to} gets the focus */
export function useFocus({ to, n }) {
  const screen = useRef(null);
  useEffect(() => {
    if (n === seen) return;
    seen = n;
    screen.current.querySelector(`[data-focus="${to}"]`)?.focus({ preventScroll: true });
  }, [to, n]);
  return screen;
}
