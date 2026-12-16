// NetControls.jsx — test branch resonance-desktop: which line is which, and how fast the new one follows.
import { SPEEDS } from "./useNetFeed";

const STATUS = { idle: "starts with the microphone", loading: "loading…", error: "could not start" };

export function NetControls({ speed, setSpeed, info, cut, save }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-neutral-300 shrink-0" data-net-controls="">
      {cut && <p role="status" data-net-cut="" className="basis-full text-center text-sm text-amber-300">Your microphone is cutting sounds out (noise suppression), so pitch and resonance can be wrong, most of all for a deep voice.</p>}
      <span className="flex items-center gap-2"><span aria-hidden="true" className="inline-block w-5 h-0.5 bg-violet-300" />Now in the app</span>
      <span className="flex items-center gap-2"><span aria-hidden="true" className="inline-block w-5 h-0.5 bg-amber-400" />New (test){STATUS[info.status] ? `: ${STATUS[info.status]}` : ""}</span>
      <span role="radiogroup" aria-label="How fast the new line follows" className="flex rounded-lg border border-neutral-700 overflow-hidden">
        {SPEEDS.map((s) => (
          <button key={s.id} type="button" role="radio" aria-checked={speed === s.id} onClick={() => setSpeed(s.id)} data-net-speed={s.id}
            className={`h-11 px-3 cursor-pointer ${speed === s.id ? "bg-neutral-700 text-neutral-50" : "text-neutral-300"}`}>{s.label}</button>
        ))}
      </span>
      <button type="button" onClick={save} disabled={info.ms === null} data-net-save="" title="Saves the last minute of your microphone as a file on this PC. Nothing is sent anywhere."
        className="h-11 px-3 rounded-lg border border-neutral-700 text-neutral-200 cursor-pointer disabled:text-neutral-500 disabled:cursor-default">Save last minute</button>
      {info.ms !== null && <span data-net-ms={info.ms.toFixed(1)}>{(info.ms / 10).toFixed(1)} % of one processor core</span>}
    </div>
  );
}
