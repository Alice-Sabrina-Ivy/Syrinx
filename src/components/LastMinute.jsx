// LastMinute.jsx — after Mic off: the last minute to look at and to listen to,
// a cursor running over both lines. The sound is the file of "Save last
// minute", played from memory; nothing is written anywhere, and it is gone with
// the next start or the page. Only shown while the microphone is off, so what
// is played can never reach the live lines or a session.

import { useEffect, useRef, useState } from "react";
import { SaveLastMinute } from "./SaveLastMinute";
import { drawLastMinute, PAD, PLOTS } from "./lastMinuteGraph";
import { fromHere, soundAt, stepped } from "./lastMinuteLines";
import { usePitchScale } from "./pitchScale";
import { formatElapsed } from "../utils/formatElapsed";
import { pitchTargetFor } from "../utils/trainingDirection";

const wavSeconds = (buffer) => { const v = new DataView(buffer); return v.getUint32(40, true) / v.getUint32(28, true); };

/** wavRef: the hook's lastMinuteRef, filled a moment after Mic off. lines: createLastMinuteLines(). */
export function LastMinute({ wavRef, lines, direction, onSave }) {
  const canvasRef = useRef(null), cursorRef = useRef(null), audioRef = useRef(null);
  const { axis } = usePitchScale();
  const [kept] = useState(() => lines.lines()), bands = lines.bands();
  const [wav, setWav] = useState(null); // { seconds, url }
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(() => lines.place()); // s; kept with the lines, so that a look at another tab does not lose the place
  const seconds = wav?.seconds ?? kept.spanMs / 1000;

  useEffect(() => {
    let url = null;
    const look = () => {
      if (!wavRef.current) return;
      clearInterval(id);
      url = URL.createObjectURL(new Blob([wavRef.current], { type: "audio/wav" }));
      setWav({ seconds: wavSeconds(wavRef.current), url });
    };
    const id = setInterval(look, 100);
    return () => { clearInterval(id); if (url) URL.revokeObjectURL(url); };
  }, [wavRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const observer = new ResizeObserver(() => drawLastMinute(canvas, kept, seconds * 1000, pitchTargetFor(direction), bands, axis));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [kept, seconds, direction, bands, axis]);

  // The cursor follows the sound itself, on every frame while it plays.
  useEffect(() => {
    let id = 0;
    const place = () => {
      const cursor = cursorRef.current;
      if (cursor) cursor.style.transform = `translateX(${(100 * (playing ? audioRef.current.currentTime : at)) / seconds}%)`;
      if (playing) id = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(id);
  }, [playing, at, seconds]);

  useEffect(() => { lines.setPlace(at); }, [lines, at]);

  const seek = (s) => { if (audioRef.current) audioRef.current.currentTime = soundAt(s, seconds); setAt(s); };
  const play = () => {
    if (fromHere(at, seconds) !== at) seek(0);
    audioRef.current.play().catch(() => setPlaying(false));
  };
  const step = (e) => {
    const to = stepped(e.key, at, seconds);
    if (to === null) return;
    e.preventDefault();
    seek(to);
  };
  if (kept.spanMs < 1000) return onSave ? <SaveLastMinute onSave={onSave} /> : null;
  return (
    <section className="w-full max-w-3xl lg:max-w-none rounded-xl border border-neutral-800 bg-neutral-900/60 p-3" aria-label="Your last minute" data-last-minute={wav ? "ready" : "waiting"}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={!wav}
          onClick={() => { if (playing) audioRef.current.pause(); else play(); }}
          className="min-w-[84px] h-11 px-4 rounded-xl border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-sm font-medium text-neutral-100 cursor-pointer disabled:opacity-50"
          data-last-minute-play=""
        >
          {playing ? "Pause" : "Play"}
        </button>
        <h2 className="text-sm font-medium text-neutral-300 max-[399px]:sr-only">Your last minute</h2>
        <span className="text-xs text-neutral-400 tabular-nums" data-last-minute-time="">{formatElapsed(Math.floor(at))} / {formatElapsed(Math.floor(seconds))}</span>
        <span className="ml-auto">{onSave && <SaveLastMinute onSave={onSave} />}</span>
      </div>
      {wav && (
        <audio ref={audioRef} src={wav.url} preload="auto" onPlay={() => setPlaying(true)} onPause={(e) => { setPlaying(false); setAt(e.currentTarget.currentTime); }}
          onLoadedMetadata={(e) => { if (at > 0) e.currentTarget.currentTime = soundAt(at, seconds); }} onEnded={() => setPlaying(false)}
          onTimeUpdate={(e) => { if (!e.currentTarget.paused) setAt(e.currentTarget.currentTime); }} />
      )}
      <div className="relative mt-2 h-[clamp(210px,38dvh,380px)] rounded has-[:focus-visible]:outline-2 outline-purple-400" data-last-minute-graph="">
        <canvas ref={canvasRef} role="img" aria-label="Pitch and, below it, resonance over your last minute" className="absolute inset-0 w-full h-full" />
        {/* Clipped: the moved box reaches out of the page to the right. */}
        <div className="absolute inset-y-0 overflow-hidden pointer-events-none" style={{ left: PAD.left - 1, right: PAD.right - 1 }}>
          <div ref={cursorRef} className="absolute inset-0" data-last-minute-cursor="">{PLOTS.map((p, i) => <div key={i} className="absolute left-0 w-0.5 bg-neutral-100" style={p} />)}</div>
        </div>
        {/* The whole graph is the slider: a press, a drag or the arrow keys move the cursor. */}
        <input
          type="range" min={0} max={seconds} step={0.1} value={Math.min(at, seconds)} disabled={!wav}
          onChange={(e) => seek(Number(e.target.value))} onKeyDown={step}
          aria-label="Where to listen" aria-valuetext={`${Math.floor(at)} of ${Math.floor(seconds)} seconds`}
          className="absolute inset-y-0 m-0 h-full opacity-0 cursor-pointer touch-pan-y"
          style={{ left: PAD.left - 8, width: `calc(100% - ${PAD.left + PAD.right - 16}px)` }}
        />
      </div>
      <p className="mt-1 text-[11px] leading-4 text-neutral-400">Kept in memory only, until you start again or close the page.</p>
    </section>
  );
}
