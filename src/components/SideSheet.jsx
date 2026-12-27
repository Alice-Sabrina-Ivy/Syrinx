// SideSheet.jsx — the frame of Settings and of the microphone help: at lg+ a
// 440 px sheet on the right over a light backdrop without blur, so the page
// behind stays visible; below lg a bottom sheet with a grab handle, a 44 px
// close button and a sticky Done. A modal dialog (App makes the page behind
// it inert): the close button gets the focus when it opens, Escape closes it
// unless onEscape() takes it (returns true). name: its data hooks
// (data-dialog, data-<name>-sheet, data-<name>-done).

import { useEffect, useRef } from "react";

const ICON_BUTTON =
  "flex items-center justify-center rounded-[10px] bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-neutral-100 transition-colors cursor-pointer leading-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300";

export function SideSheet({ name, title, closeLabel, onClose, onEscape = null, children }) {
  const closeRef = useRef(null);
  const latest = useRef({ onClose, onEscape });
  useEffect(() => { latest.current = { onClose, onEscape }; });
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (!latest.current.onEscape?.()) latest.current.onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const titleId = `${name}-title`;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby={titleId} data-dialog={name}>
      {/* The page behind is inert (App), so this is the only thing a click
          outside the sheet hits. */}
      <div className="absolute inset-0 bg-black/60 lg:bg-black/35" aria-hidden="true" onClick={onClose} />

      {/* Phones / tablets: a bottom sheet from 48 px below the top. lg+: a
          440 px sheet on the right, full height. */}
      <div
        className="absolute inset-x-0 bottom-0 top-12 sm:mx-auto sm:max-w-lg flex flex-col bg-neutral-900 border border-neutral-700 border-b-0 rounded-t-2xl shadow-xl lg:inset-y-0 lg:left-auto lg:right-0 lg:mx-0 lg:w-[440px] lg:max-w-none lg:rounded-none lg:border-y-0 lg:border-r-0 lg:border-l-neutral-800 lg:shadow-[-16px_0_40px_rgba(0,0,0,0.5)]"
        {...{ [`data-${name}-sheet`]: "" }}
      >
        {/* Sticky header */}
        <div className="shrink-0 border-b border-neutral-800 px-4 lg:px-6">
          <div className="lg:hidden flex justify-center pt-2" aria-hidden="true">
            <span className="block w-10 h-1 rounded-full bg-neutral-600" />
          </div>
          <div className="flex items-center justify-between gap-3 py-2 lg:py-3">
            <h2 id={titleId} className="text-lg font-semibold text-neutral-100">{title}</h2>
            <button ref={closeRef} type="button" onClick={onClose} aria-label={closeLabel} className={`${ICON_BUTTON} shrink-0 w-11 h-11 text-xl`}>
              &times;
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 lg:px-6 pb-4">{children}</div>

        {/* Phones / tablets: Done in thumb reach */}
        <div className="lg:hidden shrink-0 border-t border-neutral-800 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-12 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-[15px] font-medium cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300"
            {...{ [`data-${name}-done`]: "" }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
