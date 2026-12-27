// TurnBar.jsx — the one place that says whose turn it is: "hear" = the page speaks (green, a loudspeaker), "you" (violet, a microphone), "none" while neither
// does. The words say it too, and a screen reader hears them; small, seen only (a countdown), is not read out.
import { Dots, Ear, Mic } from "./icons.jsx";

/** ring: <Ring> around the sign; children: what stands at the right (Done, Play) */
export function TurnBar({ who = "none", title, line, small, ring, children }) {
  const Sign = who === "you" ? Mic : who === "hear" ? Ear : Dots;
  return (
    <div className="tr-turn" data-who={who}>
      <span className="tr-turn-ic" key={who}><Sign size={24} />{ring}</span>
      <span className="tr-turn-tx"><span role="status"><b>{title}</b>{line && <span>{line}</span>}</span>{small && <span aria-hidden="true">{small}</span>}</span>
      {children}
    </div>
  );
}
