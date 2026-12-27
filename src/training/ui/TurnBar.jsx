// TurnBar.jsx — the one place that says whose turn it is: "hear" = the page speaks (green, a loudspeaker), "you" (violet, a microphone), "none" while neither
// does. The words say it too, and a screen reader hears them.
import { Ear, Mic } from "./icons.jsx";

/** children: what stands at the right (bars, Done, a ring) */
export function TurnBar({ who = "none", title, line, children }) {
  return (
    <div className="tr-turn" data-who={who}>
      <span className="tr-turn-ic">{who === "you" ? <Mic size={24} /> : <Ear size={24} />}</span>
      <span className="tr-turn-tx" role="status"><b>{title}</b>{line && <span>{line}</span>}</span>
      {children}
    </div>
  );
}
