// More.jsx — what is not needed every time, on a sheet that lies over the screen: a dialog of the browser's own, so the rest is out of reach and Escape
// closes it.
import { useEffect, useRef, useState } from "react";
import { S, fileName } from "../strings.js";
import { encodeWav } from "../wav.js";
import { Right } from "./icons.jsx";

function Sheet({ heading, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current, before = document.activeElement;
    dialog.showModal();
    dialog.querySelector("h2").focus();
    return () => { dialog.close(); if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, []);
  return (
    <dialog ref={ref} className="vs-sheet" aria-labelledby="vs-sheet-h" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div>
        <h2 id="vs-sheet-h" className="vs-h" tabIndex={-1}>{heading}</h2>
        {children}
        <button type="button" className="vs-btn" onClick={onClose} data-vs-close="">{S.close}</button>
      </div>
    </dialog>
  );
}

const How = ({ hidden }) => <div className="vs-how" hidden={hidden}>{S.howItWorks.map((t) => <p key={t}>{t}</p>)}</div>;
export const HowSheet = ({ onClose }) => <Sheet heading={S.how} onClose={onClose}><How /></Sheet>;

function save({ set, less, sound }) {
  const url = URL.createObjectURL(new Blob([encodeWav(sound.pcm, sound.rate)], { type: "audio/wav" })), a = document.createElement("a");
  a.href = url; a.download = fileName(set, less);
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function MoreSheet({ session, voice, changed, onClose }) {
  const [how, setHow] = useState(false), on = voice.less === "on" || voice.less === "works";
  const onSave = async () => {
    onClose();
    // (the page is not told whether the browser kept the file, so the line does not say that it did)
    try { const s = await session.toSave(); if (s) { save(s); session.tell("file"); } } catch (e) { console.warn("Voice Shaper could not save", e); session.tell("unsaved"); }
  };
  return (
    <Sheet heading={S.more} onClose={onClose}>
      <button type="button" className="vs-row" onClick={onSave} data-vs-save=""><span>{S.save}<span>{changed ? S.saveChanged : S.saveSame}</span></span></button>
      <button type="button" className="vs-row" role="switch" aria-checked={on} aria-labelledby="vs-less" aria-describedby="vs-less-line" onClick={() => session.less(!on)} data-vs-less={voice.less}>
        <span><b id="vs-less">{S.less}</b><span id="vs-less-line" role="status">{S.lessLine[voice.less]}</span></span><i className="vs-switch" aria-hidden="true" />
      </button>
      <button type="button" className="vs-row" aria-expanded={how} onClick={() => setHow(!how)} data-vs-how=""><span>{S.how}</span><span className="vs-turnable"><Right /></span></button>
      <How hidden={!how} />
      <button type="button" className="vs-row" onClick={() => { onClose(); session.remove(); }} data-vs-remove=""><span>{S.remove}</span></button>
    </Sheet>
  );
}
