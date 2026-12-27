// End.jsx — screen 9: the throat, and one small thing for outside, unless the voice is tired or hurts. No sum of what was done, no "well done".
import { visit } from "../session.js";
import { mouthOf } from "../steps.js";
import { wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Choice, Screen } from "../ui/Screen.jsx";

export function End({ goal, kept }) {
  const w = wordsOf("end", goal), { throat, step } = kept, answers = { easy: w.easy, tired: w.tired, hurts: w.hurts };
  const take = w.outside[kept.b ? "hello" : !step ? "ear" : mouthOf(step) ?? "hi"];
  return (
    <Screen heading={w.heading}
      pic={
        <div className="tr-end">
          <p className="tr-name">{w.ask}</p>
          <Choice name="throat" label={w.ask} of={answers} value={throat} onChoose={(id) => visit.keep({ throat: id })} />
          <div role="status">
            {(!throat || throat === "easy") && <div className="tr-next tr-in"><p className="tr-eyebrow">{w.take}</p><p className="tr-p">{take.task}</p>{take.word && <p className="tr-say">{take.word}</p>}{take.why && <p className="tr-s">{take.why}</p>}</div>}
            {throat === "tired" && <p className="tr-p tr-in">{w.ifTired}</p>}
            {throat === "hurts" && <><p className="tr-p tr-in">{w.ifHurts}</p><p className="tr-s tr-in">{wordsOf("rest", goal).doctor}</p></>}
          </div>
          <p className="tr-s tr-gone">{w.gone}</p>
        </div>
      }
      foot={<Foot next={w.close} />} />
  );
}
