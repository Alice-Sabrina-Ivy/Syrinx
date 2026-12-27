// SetIt.jsx — "Set it myself": pitch and resonance by hand, in the place of the rows of screen 3. What is heard is what was last let go of.
import { useState } from "react";
import { wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { PlayButton } from "../ui/PlayButton.jsx";
import { Button, Screen } from "../ui/Screen.jsx";
import { useVersions } from "../ui/useVersions.js";

const RANGE = { st: [-6, 10, 1], pct: [-20, 24, 2] };

function Slide({ name, ends, of: [min, max, step], value, says, onChange }) {
  return (
    <label className="tr-slide">
      <span><b>{name}</b><span>{says}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={says} onChange={(e) => onChange(Number(e.target.value))} style={{ "--at": `${(100 * (value - min)) / (max - min)}%`, "--zero": `${(100 * -min) / (max - min)}%` }} />
      <span className="tr-ends" aria-hidden="true"><span>{ends[0]}</span><span>{ends[1]}</span></span>
    </label>
  );
}

export function SetIt({ goal, kept, take, onUse, onBack }) {
  const w = wordsOf("set", goal), [want, setWant] = useState({ st: 0, pct: 0 }), [asked, setAsked] = useState({ st: 0, pct: 0 });
  const made = useVersions(kept, take, [asked]), version = asked.st === want.st && asked.pct === want.pct ? made.near(want) : null, move = (part) => (v) => setWant({ ...want, [part]: v });
  return (
    <Screen heading={w.heading} line={w.line} stage="set"
      pic={
        <div className="tr-set" onPointerUp={() => setAsked(want)} onKeyUp={() => setAsked(want)}>
          <Slide name={w.pitch} ends={w.ends.pitch} of={RANGE.st} value={want.st} says={w.pitchIs(want.st)} onChange={move("st")} />
          <Slide name={w.sound} ends={w.ends.sound} of={RANGE.pct} value={want.pct} says={w.soundIs(want.pct)} onChange={move("pct")} />
          <PlayButton wide sound={version?.sound} from={version?.from} name="set" label={w.hear} />
        </div>
      }
      foot={<Foot next={wordsOf("which", goal).pick} disabled={!version || (want.st === 0 && want.pct === 0)} onNext={() => onUse({ st: version.st, pct: version.pct })} other={<Button onClick={onBack} data-training-others="">{w.others}</Button>} />} />
  );
}
