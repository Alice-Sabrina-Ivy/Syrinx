// siteData.js — what the page says when the database refuses something. That the browser keeps this page from storing anything (all cookies blocked, or this
// site's data) is named only when it is so: then reading localStorage throws. A single call that fails, or a database that is only slow, says nothing about
// it, and may work the next time.

export function siteDataBlocked(storage = () => localStorage) {
  try { storage(); return false; } catch { return true; }
}

const reason = (blocked, why) => (blocked ? `: the browser doesn't let this page ${why}.` : ". Please try again.");
export const notSaved = (blocked = siteDataBlocked()) => `That couldn't be saved, so nothing has changed${reason(blocked, "store anything")}`;
export const notDeleted = (blocked = siteDataBlocked()) => `That couldn't be deleted, so nothing has changed${reason(blocked, "use its storage")}`;
/** With storage that works the error itself says more (a file that is no export). */
export const notExported = (err, blocked = siteDataBlocked()) => (blocked ? `That couldn't be exported${reason(true, "use its storage")}` : `Export failed: ${err.message}`);
export const notImported = (err, blocked = siteDataBlocked()) => (blocked ? `That couldn't be imported, so nothing has changed${reason(true, "use its storage")}` : `Import failed: ${err.message}`);
/** Stop & save; endLost: its last frames could not be written; soundLost: its sound should have been kept, and there is none */
export const savedWords = ({ endLost = false, soundLost = false } = {}) => {
  const lost = [endLost && "end", soundLost && "sound"].filter(Boolean);
  return `Session saved${lost.length ? ` without its ${lost.join(" and ")}` : ""}`;
};
/** The export; sound: there are kept sound recordings, which its file cannot carry (exportFormat.js) */
export const exportedWords = (sound) => (sound ? "Export complete, without the sound recordings" : "Export complete!");
export const exportFirstWords = (sound) => (sound ? "Export first (without the sound)" : "Export first");
/** History: one session */
export const SESSION_NOT_DELETED = "Couldn't delete this session. Please try again.";
/** Record */
export const notStarted = (blocked = siteDataBlocked()) => (blocked ? "Couldn't start recording — session storage is unavailable in this browser." : "Couldn't start recording. Please try again.");
/** History: its list, and the graphs in a card */
export const notListed = (blocked = siteDataBlocked()) => (blocked
  ? { title: "Session storage unavailable", text: "Your browser is blocking site storage, so sessions can't be saved or shown." }
  : { title: "Couldn't load your sessions", text: "Please try again." });
export const notDrawn = (blocked = siteDataBlocked()) => (blocked ? "Couldn't load traces (session storage unavailable)" : "Couldn't load traces. Please try again.");
