// Talk.jsx — screen 1: five lines, read in the usual voice. Here nothing is to be copied, so the pitch line answers at once; then where the voice lies today.
import { usualVoice } from "../judge.js";
import { visit } from "../session.js";
import { sayFinding, SHELL, wordsOf } from "../text.js";
import { Chart } from "../ui/Chart.jsx";
import { Foot } from "../ui/Foot.jsx";
import { middleLine } from "../ui/lines.js";
import { LivePitch } from "../ui/LivePitch.jsx";
import { Reading } from "../ui/Reading.jsx";
import { Button, Screen } from "../ui/Screen.jsx";
import { useLines } from "../ui/useLines.js";

export function Talk(props) {
  return props.kept.talk ? <Said {...props} /> : <Reads {...props} />;
}

function Reads({ goal }) {
  const w = wordsOf("talk", goal), reading = useLines((t) => (t.ended === "lost" && usualVoice(t).key === "little" ? false : visit.keep({ talk: t })));
  return <Reading reading={reading} line={w.line} pic={<figure className="tr-fig"><LivePitch turn={reading.turn} label={w.caption} /><figcaption className="tr-s">{w.caption}</figcaption></figure>} />;
}

function Said({ goal, kept: { talk: take } }) {
  const w = wordsOf("talk", goal);
  const found = usualVoice(take), { hz } = found.numbers;
  const again = () => visit.keep({ talk: undefined });
  if (!hz) return <Screen heading={sayFinding("usualVoice", found, goal)} line={w.little} stage="after" foot={<><Button onClick={() => visit.next()} data-training-next="">{SHELL.next}</Button><Button go onClick={again} data-training-again="">{w.again}</Button></>} />;
  return (
    <Screen heading={sayFinding("usualVoice", found, goal)} line={w.after} stage="after"
      pic={<figure className="tr-fig"><Chart level lines={[{ name: "talk", kind: "try", long: true, pts: middleLine(take.pts), from: take.from, to: take.to }]} marks={[{ kind: "try", hz, text: SHELL.hz(hz) }]} label={`${w.afterCaption} ${SHELL.hz(hz)}`} /><figcaption className="tr-s">{w.afterCaption}</figcaption></figure>}
      foot={<Foot other={<Button onClick={again} data-training-again="">{w.again}</Button>} />} />
  );
}
