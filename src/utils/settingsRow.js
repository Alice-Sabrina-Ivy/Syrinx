// settingsRow.js — the one row of the Dexie `settings` table, and the one way it is written. A setting is saved by reading the row and putting it back
// changed, both in one transaction: two that are saved at the same instant would otherwise overwrite each other where there is no row yet (a first
// visit: the goal and, right after it, a switch in Settings). Pass db.settings.

export const SETTINGS_ROW_ID = "default";

/** change: { field: value }. -> saved? (site data blocked: false; the choice then holds for the page visit) */
export async function saveSettings(settingsTable, change) {
  try {
    await settingsTable.db.transaction("rw", settingsTable, async () => {
      const row = await settingsTable.get(SETTINGS_ROW_ID), now = Date.now();
      await settingsTable.put({ createdAt: now, ...row, ...change, id: SETTINGS_ROW_ID, updatedAt: now });
    });
    return true;
  } catch {
    return false;
  }
}
