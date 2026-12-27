// layoutSetting.js — the Dashboard's layout (Settings > Practice display):
// "rows" = line + meter (LineMeterRows.jsx), "meters" = two meters under a
// separate pitch graph (CueStrip.jsx). A choice for this screen, so it is
// kept in localStorage beside the graph switches (site data blocked: for the
// page visit only). The default is "rows".

export const LAYOUTS = Object.freeze([
  { id: "rows", label: "Line + meter" },
  { id: "meters", label: "Two meters" },
]);
export const LAYOUT_DEFAULT = "rows";
export const LAYOUT_KEY = "syrinx_layout";

export function loadLayout(storage = () => localStorage) {
  try {
    const v = storage().getItem(LAYOUT_KEY);
    return LAYOUTS.some((l) => l.id === v) ? v : LAYOUT_DEFAULT;
  } catch {
    return LAYOUT_DEFAULT;
  }
}
export function saveLayout(id, storage = () => localStorage) {
  try { storage().setItem(LAYOUT_KEY, id); } catch { /* site data blocked */ }
}
