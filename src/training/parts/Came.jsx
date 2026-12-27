// Came.jsx — screen 7: usual, example and last try beside each other, to see and to hear; all three sounds are named on it, and what is said is about them. The
// page speaks about the pitch only; whether the sound came along the person hears for themselves, and the answer decides nothing but the next line of text.
// Where the pitch was not to change there is no line of it: the three sounds are the screen.
import { useMemo } from "react";
import { clearest, compareTry, pitchOf } from "../judge.js";
import { visit } from "../session.js";
import { mouthOf } from "../steps.js";
import { changeWords, sayFinding, SHELL, wordsOf } from "../text.js";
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
  const found = useMemo(() => (example ? compareTry(base, example, last, usual) : null), [usual, example, last, base]);
  if (!found || !was) return <Screen heading={SHELL.moment} />;
  const ask = shape && wordsOf("mouth", goal)[shape].ask, more = tries.length < 2, reply = answer === "yes" ? w.reply.yes[shape] : answer === "not" ? (more ? w.reply.not[shape] : w.reply.enough) : w.reply.cant;
  const { key, numbers } = found, said = sayFinding("compareTry", found, goal), line = key === "beyond" ? w.line.beyond(numbers) : w.line[key], louder = key === "louder";
  const sounds = [["usual", w.usual, w.usualMark, was.sound, was.from, louder ? null : pitchOf(base)], ["example", w.example, w.exampleMark, example.sound, example.from, louder ? null : pitchOf(base, example.st)], ["try", w.try, w.tryMark, last.audio, last.from, louder ? null : pitchOf(last)]];
  const marks = sounds.filter(([, , , , , hz]) => hz);
  return (
    <Screen heading={said} line={line}
      pic={
        <div className="tr-came">
          {example.st === 0 ? (
            <div className="tr-picks tr-sounds">
              {sounds.map(([kind, name, , sound, from]) => (
                <div key={kind} className="tr-pick">
                  <PlayButton kind={kind} name={kind} label={name} sound={sound} from={from} />
                  <span className="tr-pick-tx"><b>{name}</b><span>{kind === "example" ? changeWords(example) : w.rows[kind](kind === "usual" ? numbers.usualHz : numbers.tryHz)}</span></span>
                </div>
              ))}
            </div>
          ) : (
            <>
              <Chart label={`${said} ${marks.map(([, name, , , , hz]) => `${name} ${SHELL.hz(hz)}`).join(", ") || line}`}
                lines={[{ name: "example", kind: "example", ...example }, { name: "usual", kind: "usual", ...was }, { name: "try", kind: "try", ...last }]}
                marks={marks.map(([kind, , mark, , , hz]) => ({ kind, hz, text: `${mark} ${hz}` }))} />
              <div className="tr-three">{sounds.map(([kind, name, , sound, from]) => <PlayButton key={kind} wide kind={kind} name={kind} label={name} sound={sound} from={from} />)}</div>
            </>
          )}
          {shape && (
            <div className="tr-ask">
              <p className="tr-name">{ask}</p>
              <Choice name="came" label={ask} of={w.answers} value={answer} onChoose={(id) => visit.keep({ came: id })} />
              <p className="tr-s" role="status">{answer && <span className="tr-in" key={answer}>{reply}</span>}</p>
            </div>
          )}
        </div>
      }
      foot={<Foot other={more ? <Button onClick={() => { visit.keep({ tries: [...tries, []], came: undefined }); visit.go("tries"); }} data-training-more="">{w.more}</Button> : <></>} />} />
  );
}
