// deleteAll.js — "Delete all data on this device" (Settings, DataManagement.jsx) reaches more than the database: the last minute of sound, the lines, a
// recording under way, the Voice Shaper's phrase. Every part that holds something of the user's in memory answers one window event; what is kept in
// localStorage goes by the names it has there. Listening may go on. All of it comes after the database is empty (sessionFrames.js emptyDatabase): when
// that fails, nothing is deleted. Another tab of the page is told, and does the same with what it holds.

const DELETE_ALL = "syrinx:delete-all";
/** elsewhere: it was deleted in another tab */
export const deleteFromMemory = (elsewhere = false) => window.dispatchEvent(new CustomEvent(DELETE_ALL, { detail: { elsewhere } }));

/** fn({ elsewhere }): forget. -> stop listening for it */
export function onDeleteAll(fn) {
  if (typeof window === "undefined") return () => {};
  const on = (e) => fn({ elsewhere: e.detail?.elsewhere === true });
  window.addEventListener(DELETE_ALL, on);
  return () => window.removeEventListener(DELETE_ALL, on);
}

// An export reads one session after the other, so that a recording can go on meanwhile: whoever deletes everything waits for it, or most of the data
// would be neither in the file nor here ("Export first", and at once "Delete everything").
const exportsUnderWay = new Set();
/** done: a promise of "the file is complete"; it never rejects */
export function exporting(done) {
  exportsUnderWay.add(done);
  done.then(() => exportsUnderWay.delete(done));
}
/** -> is every export that was under way complete? If not, it has said so, and nothing may be deleted. */
export const exportsComplete = async () => (await Promise.all(exportsUnderWay)).every(Boolean);

let tabs = null;
/** Once for the page: from now on it hears the other tabs, and they can hear it. -> stop */
export function joinOtherTabs(open = () => new BroadcastChannel(DELETE_ALL)) {
  let mine;
  try { mine = open(); } catch { return () => {}; } // site data blocked, or a browser without it
  mine.onmessage = () => deleteFromMemory(true);
  tabs = mine;
  return () => { mine.close(); if (tabs === mine) tabs = null; };
}
export const tellOtherTabs = () => tabs?.postMessage("deleted");

/** The layout, the readers, the graphs that are on, and that the page has been here before. Other pages of the same address keep theirs. */
export function deleteKeptChoices(storage = () => localStorage) {
  try {
    const s = storage();
    for (const key of Object.keys(s)) if (key.startsWith("syrinx_")) s.removeItem(key);
  } catch { /* site data blocked */ }
}
