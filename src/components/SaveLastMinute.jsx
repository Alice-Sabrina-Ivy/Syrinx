// SaveLastMinute.jsx — the last minute of the microphone as a sound file, for
// showing what went wrong. onSave null: nothing to save (yet), so nothing to
// see; its place stays, so that nothing beside it moves when it comes. Shorter
// words under 400 px, where it shares a row with the graphs' switches.

export function SaveLastMinute({ onSave }) {
  return (
    <button
      type="button"
      onClick={onSave ?? undefined}
      disabled={!onSave}
      title="Saves the last minute of your microphone as a sound file on this device. Nothing is sent anywhere."
      data-save-last-minute=""
      className="h-9 px-2.5 rounded-lg border border-neutral-700 text-xs text-neutral-200 whitespace-nowrap cursor-pointer disabled:invisible relative before:absolute before:-inset-y-1 before:inset-x-0 before:content-['']"
    >
      <span className="max-[399px]:hidden">Save last minute</span>
      <span className="min-[400px]:hidden">Save 1 min</span>
    </button>
  );
}
