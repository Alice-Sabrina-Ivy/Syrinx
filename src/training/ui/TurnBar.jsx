// TurnBar.jsx — the one place that says whose turn it is: "hear" = the page speaks (green, a loudspeaker), "you" (violet, a microphone that swells with the
// voice), "none" while neither does. The words say it too, and a screen reader hears them.
import { useEffect, useRef } from "react";
import { eachFrame } from "./frames.js";
import { Dots, Ear, Mic } from "./icons.jsx";

function Halo({ level }) {
  const ref = useRef(null);
  useEffect(() => { const halo = ref.current; let now = 0; return eachFrame(() => { now += (level() - now) * 0.3; halo.style.transform = `scale(${(1 + 0.4 * now).toFixed(3)})`; }); }, [level]);
  return <i className="tr-halo" ref={ref} aria-hidden="true" />;
}

/** level: () -> 0 to 1, one's own voice now; children: what stands at the right (Done, Play) */
export function TurnBar({ who = "none", title, line, level, children }) {
  const Sign = who === "you" ? Mic : who === "hear" ? Ear : Dots;
  return (
    <div className="tr-turn" data-who={who}>
      <span className="tr-turn-ic" key={who}>{level && <Halo level={level} />}<Sign size={24} /></span>
      <span className="tr-turn-tx"><span role="status"><b>{title}</b>{line && <span>{line}</span>}</span></span>
      {children}
    </div>
  );
}
