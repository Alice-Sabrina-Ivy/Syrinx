// savedSwitch.js — a switch that must show what is saved, because the page goes by that ("Keep audio of my sessions", DataManagement.jsx). It moves with
// the press at once; when no press is under way any more it stands at the last value that was really saved.

/** read(): promise of the saved value; save(value): promise of "it is saved"; show(value). */
export function createSavedSwitch({ read, save, show, initial = false }) {
  let saved = initial, saves = 0, underWay = 0;
  return {
    /** What is saved now: at the start, or after everything was deleted. */
    async load() {
      const at = saves, value = await read().catch(() => initial); // site data blocked
      if (at === saves) saved = value;
      if (!underWay) show(saved);
    },
    /** -> saved? */
    async press(value) {
      underWay++;
      show(value);
      const ok = await save(value);
      if (ok) { saved = value; saves++; }
      if (--underWay === 0) show(saved);
      return ok;
    },
  };
}
