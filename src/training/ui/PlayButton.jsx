// PlayButton.jsx — hear one sound; pressed again it stops. kind: "usual" (grey), "example" (green), "try" (violet). While it plays a line runs along with it.
import { player } from "../player.js";
import { SHELL } from "../text.js";
import { Play, Stop } from "./icons.jsx";
import { useStore } from "./useStore.js";

/** name: its own on this screen; label: what it is; wide: with the label on it; from: its first voice (s), it starts a little before; onPlay(): beside it */
export function PlayButton({ sound, name, label, kind = "example", from = 0, wide = false, onPlay }) {
  const on = useStore(player).playing === name, start = Math.max(0, from - 0.15);
  return (
    <button type="button" className={wide ? "tr-hear" : "tr-play"} data-kind={kind} data-on={on || undefined} disabled={!sound} aria-label={(on ? SHELL.stop : SHELL.play)(label)}
      onClick={() => { if (on) player.stop(); else { onPlay?.(); player.play(sound, { name, from: start }); } }}>
      {on ? <Stop size={wide ? 18 : 20} /> : <Play size={wide ? 18 : 20} />}
      {wide && <span>{label}</span>}
      {wide && on && <Run seconds={sound.pcm.length / sound.rate - start} />}
    </button>
  );
}

/** How far a sound is: a line that grows from the left. */
export const Run = ({ seconds }) => <i className="tr-run" style={{ animationDuration: `${seconds}s` }} aria-hidden="true" />;
