// TurnBar.jsx — the one place that says whose turn it is: "hear" = the page speaks (green, a loudspeaker), "you" (violet, a microphone that swells with the
// voice), "none" while neither does. The words say it too, and a screen reader hears them; small, seen only (a countdown), is not read out.
import { useEffect, useRef } from "react";
import { eachFrame } from "./frames.js";
import { Dots, Ear, Mic } from "./icons.jsx";

function Halo({ level, most }) {
  const ref = useRef(null);
  useEffect(() => { const halo = ref.current; let now = 0; return eachFrame(() => { now += (level() - now) * 0.3; halo.style.transform = `scale(${(1 + most * now).toFixed(3)})`; }); }, [level, most]);
  return <i className="tr-halo" ref={ref} aria-hidden="true" />;
}

/** level: () -> 0 to 1, one's own voice now; ring: <Ring> around the sign; children: what stands at the right (Done, Play) */
export function TurnBar({ who = "none", title, line, small, level, ring, children }) {
  const Sign = who === "you" ? Mic : who === "hear" ? Ear : Dots;
  return (
    <div className="tr-turn" data-who={who}>
      <span className="tr-turn-ic" key={who}>{level && <Halo level={level} most={ring ? 0.22 : 0.4} />}<Sign size={24} />{ring}</span>
      <span className="tr-turn-tx"><span role="status"><b>{title}</b>{line && <span>{line}</span>}</span>{small && <span aria-hidden="true">{small}</span>}</span>
      {children}
    </div>
  );
}
