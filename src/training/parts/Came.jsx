// Came.jsx — screen 7: usual, example and last try beside each other, to see and to hear. The page speaks about the pitch only; whether the sound came along
// the person hears for themselves, and the answer decides nothing but the next line of text.
import { useMemo } from "react";
import { clearest, compareSentence, pitchOf } from "../judge.js";
import { visit } from "../session.js";
import { mouthOf } from "../steps.js";
import { sayFinding, SHELL, wordsOf } from "../text.js";
import { Chart } from "../ui/Chart.jsx";
import { firstWords } from "../ui/firstWords.js";
import { Foot } from "../ui/Foot.jsx";
import { PlayButton } from "../ui/PlayButton.jsx";
import { Button, Choice, Screen } from "../ui/Screen.jsx";
import { useVersions } from "../ui/useVersions.js";

export function Came({ goal, kept }) {
  const { step, short, tries } = kept, take = clearest(kept.usual), w = wordsOf("came", goal), made = useVersions(kept, take, [{ st: 0, pct: 0 }, step]), whole = made.near(step), before = made.near({ st: 0, pct: 0 });
  const group = tries.filter((g) => g.length).at(-1), last = group.at(-1), shape = mouthOf(step), answer = kept.came;
  const [usual, example, was, base] = useMemo(() => { const cut = short ? (x) => x && firstWords(x) : (x) => x; return [kept.usual.map(cut), cut(whole), cut(before), cut(take)]; }, [short, kept.usual, whole, before, take]);
  // the numbers are those of the three sounds that can be heard here, not the judge's (of all sentences and all tries)
  const [found, hz] = useMemo(() => (example ? [compareSentence(usual, example, group), [pitchOf(base), example.st && pitchOf(base, example.st), pitchOf(group.at(-1))]] : []), [usual, example, group, base]);
  if (!found || !was) return <Screen heading={SHELL.moment} />;
  const ask = shape && wordsOf("mouth", goal)[shape].ask, more = tries.length < 2, reply = answer === "yes" ? w.reply.yes[shape] : answer === "not" ? (more ? w.reply.not[shape] : w.reply.enough) : w.reply.cant;
  const { key, numbers } = found, said = sayFinding("compareSentence", found, goal), too = key === "came" || key === "beyond" ? 0 : 1;
  const marks = numbers.tryHz === undefined ? [] : [["usual", hz[0], w.usualMark, w.usual], ["example", hz[1], w.exampleMark, w.example], ["try", hz[2], w.tryMark, w.try]].filter(([, v]) => v); // (nothing to compare: none)
  return (
    <Screen heading={said} line={w.line[key]}
      pic={
        <div className="tr-came">
          <Chart label={`${said} ${marks.map(([, hz, , name]) => `${name} ${SHELL.hz(hz)}`).join(", ") || w.line[key]}`}
            lines={[{ name: "example", kind: "example", ...example }, { name: "usual", kind: "usual", ...was }, { name: "try", kind: "try", ...last }]}
            marks={marks.map(([kind, hz, name]) => ({ kind, hz, text: `${name} ${hz}` }))} />
          <div className="tr-three">
            <PlayButton wide kind="usual" name="usual" label={w.usual} sound={was.sound} from={was.from} />
            <PlayButton wide kind="example" name="example" label={w.example} sound={example.sound} from={example.from} />
            <PlayButton wide kind="try" name="try" label={w.try} sound={last.audio} from={last.from} />
          </div>
          {shape && (
            <div className="tr-ask">
              <p className="tr-name">{ask[too]}</p>
              <Choice name="came" label={ask[too]} of={w.answers} value={answer} onChoose={(id) => visit.keep({ came: id })} />
              <p className="tr-s" role="status">{answer && <span className="tr-in" key={answer}>{reply}</span>}</p>
            </div>
          )}
        </div>
      }
      foot={<Foot other={more ? <Button onClick={() => { visit.keep({ tries: [...tries, []], came: undefined }); visit.go("tries"); }} data-training-more="">{w.more}</Button> : <></>} />} />
  );
}
