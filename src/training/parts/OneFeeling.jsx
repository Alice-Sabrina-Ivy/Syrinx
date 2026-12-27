// OneFeeling.jsx — screen 4: hear only the sound change, at one's own pitch, then one feeling to look for. One thing for the mouth, never five.
import { clearest } from "../judge.js";
import { visit } from "../session.js";
import { mouthOf } from "../steps.js";
import { changeWords, wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Mouth } from "../ui/Mouth.jsx";
import { PlayButton } from "../ui/PlayButton.jsx";
import { Screen } from "../ui/Screen.jsx";
import { useVersions } from "../ui/useVersions.js";
import { Cant } from "./Cant.jsx";

export function OneFeeling({ goal, kept }) {
  const { step, chosen, chosenName } = kept, take = clearest(kept.usual), shape = mouthOf(step), w = wordsOf("mouth", goal), of = w[shape], sound = { st: 0, pct: step.pct };
  const made = useVersions(kept, take, [{ st: 0, pct: 0 }, sound, step]), was = made.near({ st: 0, pct: 0 }), now = made.near(sound);
  if (made.ready(sound) && !now) return <Cant goal={goal} />;
  return (
    <Screen heading={w.heading[shape][step.st ? "and" : "only"]} eyebrow={chosen && (!goal || goal === "exploring" ? <span>{w.was(chosenName, changeWords(chosen))}</span> : (chosen.st !== step.st || chosen.pct !== step.pct) && <span>{w.today(chosenName)}</span>)}
      pic={
        <div className="tr-feeling">
          <div className="tr-two">
            <PlayButton wide kind="usual" name="usual" label={w.before} sound={was?.sound} from={was?.from} />
            <PlayButton wide name="changed" label={of.changed} sound={now?.sound} from={now?.from} />
          </div>
          <Mouth shape={shape} words={of.words} alt={of.alt} again={w.again}><b>{of.say}</b> {of.feel} {of.then}</Mouth>
        </div>
      }
      foot={<Foot next={w.go} onNext={() => visit.next()} />} />
  );
}
