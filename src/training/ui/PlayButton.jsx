// PlayButton.jsx — hear one sound; pressed again it stops. kind: "usual" (grey), "example" (green), "try" (violet).
import { player } from "../player.js";
import { SHELL } from "../text.js";
import { Play, Stop } from "./icons.jsx";
import { useStore } from "./useStore.js";

/** name: its own on this screen; label: what it is, for a screen reader; from: its first voice (s), it starts a little before */
export function PlayButton({ sound, name, label, kind = "example", from = 0 }) {
  const on = useStore(player).playing === name;
  return (
    <button type="button" className="tr-play" data-kind={kind} data-on={on || undefined} disabled={!sound} aria-label={(on ? SHELL.stop : SHELL.play)(label)}
      onClick={() => { if (on) player.stop(); else player.play(sound, { name, from: Math.max(0, from - 0.15) }); }}>
      {on ? <Stop size={18} /> : <Play size={18} />}
    </button>
  );
}
