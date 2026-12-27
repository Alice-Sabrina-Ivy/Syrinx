// Sheet.jsx — a page that lies over the screen, from the bottom: a dialog of the browser's own, so the rest is out of reach and Escape closes it.
import { useEffect, useRef } from "react";

export function Sheet({ heading, line, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current, before = document.activeElement;
    dialog.showModal();
    dialog.querySelector("h2").focus();
    return () => { dialog.close(); if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, []);
  return (
    <dialog ref={ref} className="tr-sheet" aria-labelledby="tr-sheet-h" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div>
        <h2 id="tr-sheet-h" className="tr-h" tabIndex={-1}>{heading}</h2>
        {line && <p className="tr-p">{line}</p>}
        {children}
      </div>
    </dialog>
  );
}
