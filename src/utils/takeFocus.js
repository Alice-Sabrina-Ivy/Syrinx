// takeFocus.js — a pressed button that goes with its screen leaves the keyboard's focus on the page itself, and the next Tab begins at the top. The one
// that takes its place takes the focus too: the first of the selectors that is there. Whatever has the focus keeps it. Only after a press on the keyboard:
// when a screen goes by itself, a key that was meant for something else (a note being typed) must not press a button.
export function takeFocus(...selectors) {
  if (document.activeElement && document.activeElement !== document.body) return;
  for (const s of selectors) {
    const e = document.querySelector(s);
    if (e) { e.focus({ preventScroll: true }); return; }
  }
}

/** One for a page: keyDown and pointerDown go on its outermost element (capture). pressed(): a button did something that may take its screen away;
 *  move(...selectors): takeFocus(), if that press came from the keyboard; settled(): the new screen stands. */
export function createFocusMover() {
  let byKey = true, open = false;
  return {
    keyDown(e) {
      byKey = true;
      // Enter held down presses a button again and again, and would go on with the one that took the focus.
      if (e.repeat && e.key === "Enter" && e.target.closest?.("button")) e.preventDefault();
    },
    pointerDown() { byKey = false; },
    pressed() { open = true; },
    move(...selectors) { if (open && byKey) takeFocus(...selectors); },
    settled() { open = false; },
  };
}
