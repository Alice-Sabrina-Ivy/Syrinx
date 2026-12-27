// Seek.jsx — over a picture of a sound: a tap plays from there; the same places for the keyboard.

/** left, width: where the picture's seconds lie, px; seconds: how many; label: what a tap does; onSeek(s): seconds from its beginning */
export function Seek({ left, width, seconds, label, onSeek }) {
  return (
    <>
      <button type="button" className="tr-seek" tabIndex={-1} aria-hidden="true" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(), at = ((e.clientX - r.left - left) / width) * seconds; onSeek(Math.min(seconds - 0.3, Math.max(0, at))); }} />
      <input type="range" className="tr-seek-keys" min={0} max={Math.floor(seconds)} step={1} defaultValue={0} aria-label={label} onKeyUp={(e) => { if (/Arrow|Home|End|Page/.test(e.key)) onSeek(Number(e.currentTarget.value)); }} />
    </>
  );
}
