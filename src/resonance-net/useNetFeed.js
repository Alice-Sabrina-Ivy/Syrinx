// useNetFeed.js — test branch resonance-desktop: draws the learned readout's values as the resonance graph's
// second line. It shows while the network hears a voice, dims for 5 s of pause (as the shipped line does) and
// dims on held notes (the shipped cue's own verdict: a held vowel says which vowel it is, not where you sit).
import { useEffect, useRef, useState } from "react";
import { createAnchor } from "./readout";

const KEY = "syrinx-resonance-net-speed";
export const SPEEDS = [{ id: "fast", label: "Fast" }, { id: "balanced", label: "Balanced" }, { id: "steady", label: "Steady" }];
const saved = () => { try { const v = localStorage.getItem(KEY); return SPEEDS.some((s) => s.id === v) ? v : "balanced"; } catch { return "balanced"; } };

function saveFile(buffer) {
  const d = new Date(), p = (n) => String(n).padStart(2, "0"), a = document.createElement("a"), url = URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
  a.href = url; a.download = `syrinx-test-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.wav`;
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function useNetFeed({ trace, netListenerRef, netSendRef, resonanceRef }) {
  const [speed, setSpeedState] = useState(saved);
  const [info, setInfo] = useState({ status: "idle", ms: null });
  const [cut, setCut] = useState(false);
  const speedRef = useRef(speed);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => {
    let lastInfo = 0;
    const anchor = createAnchor();
    // After a pause in which the shipped line moved (someone else's voice reached it), it needs a few seconds of the
    // user's voice before it says anything about them again.
    let before = null, waitS = 0;
    netListenerRef.current = (m) => {
      if (m.type === "wav") { saveFile(m.buffer); return; }
      if (m.type === "mic") { setCut(m.cut); return; }
      if (m.type === "status") { if (m.status === "loading") { anchor.reset(); setCut(false); } setInfo({ status: m.status, message: m.message, ms: null }); return; }
      const shipped = resonanceRef.current, held = shipped?.verdict === "sustained", time = performance.now();
      const s = shipped && !shipped.narrowband?.on ? shipped.u ?? null : null;
      if (m.quietS > 2) before ??= s;
      else if (m.live) {
        if (before !== null) { if (s !== null && Math.abs(s - before) > 0.15) waitS = 5; before = null; }
        if (waitS > 0) waitS -= 0.04;
        else if (!held) anchor.note(s, m.u.balanced, 0.04);
      }
      const v = m.u[speedRef.current];
      trace.pushNet({ time, value: v === null ? null : v + anchor.offset(), opacity: m.quietS > 5 ? null : m.quietS > 1 || held ? 0.4 : 1 });
      if (m.ms !== null && time - lastInfo > 2000) { lastInfo = time; setInfo({ status: "ready", ms: m.ms }); }
    };
    return () => { netListenerRef.current = null; };
  }, [trace, netListenerRef, resonanceRef]);
  const setSpeed = (v) => { setSpeedState(v); try { localStorage.setItem(KEY, v); } catch { /* site data blocked */ } };
  return { speed, setSpeed, info, cut, save: () => netSendRef.current?.({ type: "save" }) };
}
