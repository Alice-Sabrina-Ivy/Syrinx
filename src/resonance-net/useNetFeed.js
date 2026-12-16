// useNetFeed.js — test branch resonance-desktop: draws the learned readout's values as the resonance graph's
// second line. It shows while the network hears a voice, dims for 5 s of pause (as the shipped line does) and
// dims on held notes (the shipped cue's own verdict: a held vowel says which vowel it is, not where you sit).
import { useEffect, useRef, useState } from "react";

const KEY = "syrinx-resonance-net-speed";
export const SPEEDS = [{ id: "fast", label: "Fast" }, { id: "balanced", label: "Balanced" }, { id: "steady", label: "Steady" }];
const saved = () => { try { const v = localStorage.getItem(KEY); return SPEEDS.some((s) => s.id === v) ? v : "balanced"; } catch { return "balanced"; } };

export function useNetFeed({ trace, netListenerRef, resonanceRef }) {
  const [speed, setSpeedState] = useState(saved);
  const [info, setInfo] = useState({ status: "idle", ms: null });
  const speedRef = useRef(speed);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => {
    let lastInfo = 0;
    netListenerRef.current = (m) => {
      if (m.type === "status") { setInfo({ status: m.status, message: m.message, ms: null }); return; }
      const held = resonanceRef.current?.verdict === "sustained", time = performance.now();
      trace.pushNet({ time, value: m.u[speedRef.current], opacity: m.quietS > 5 ? null : m.quietS > 1 || held ? 0.4 : 1 });
      if (m.ms !== null && time - lastInfo > 2000) { lastInfo = time; setInfo({ status: "ready", ms: m.ms }); }
    };
    return () => { netListenerRef.current = null; };
  }, [trace, netListenerRef, resonanceRef]);
  const setSpeed = (v) => { setSpeedState(v); try { localStorage.setItem(KEY, v); } catch { /* site data blocked */ } };
  return { speed, setSpeed, info };
}
