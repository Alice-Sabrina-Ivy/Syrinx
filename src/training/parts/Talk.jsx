// Talk.jsx — screen 1: 20 seconds in the usual voice. Here nothing is to be copied, so the pitch line answers at once; then where the voice lies today.
import { usualVoice } from "../judge.js";
import { talk } from "../mic.js";
import { visit } from "../session.js";
import { sayFinding, SHELL, wordsOf } from "../text.js";
import { Chart } from "../ui/Chart.jsx";
import { Foot } from "../ui/Foot.jsx";
import { middleLine } from "../ui/lines.js";
import { LivePitch } from "../ui/LivePitch.jsx";
import { Ring } from "../ui/Ring.jsx";
import { Button, Screen } from "../ui/Screen.jsx";
import { TurnBar } from "../ui/TurnBar.jsx";
import { useLevel, useSeconds, useSilence, useTurn } from "../ui/useTurn.js";

const TALK_S = 20, QUIET_S = 8;

export function Talk({ goal, kept }) {
  const w = wordsOf("talk", goal), take = kept.talk, turn = useTurn(() => (take ? null : talk({ voicedS: TALK_S })), (t) => (t.ended === "lost" && usualVoice(t).key === "little" ? false : visit.keep({ talk: t })), Boolean(take)), s = useSeconds(turn), level = useLevel(turn), silent = useSilence(turn, QUIET_S);
  if (take) {
    const found = usualVoice(take), { hz } = found.numbers;
    const again = () => visit.keep({ talk: undefined });
    if (!hz) return <Screen heading={sayFinding("usualVoice", found, goal)} line={w.little} stage="after" foot={<><Button onClick={() => visit.next()} data-training-next="">{SHELL.next}</Button><Button go onClick={again} data-training-again="">{w.again}</Button></>} />;
    return (
      <Screen heading={sayFinding("usualVoice", found, goal)} line={w.after} stage="after"
        pic={<figure className="tr-fig"><Chart level lines={[{ name: "talk", kind: "try", long: true, pts: middleLine(take.pts), from: take.from, to: take.to }]} marks={[{ kind: "try", hz, text: SHELL.hz(hz) }]} label={`${w.afterCaption} ${SHELL.hz(hz)}`} /><figcaption className="tr-s">{w.afterCaption}</figcaption></figure>}
        foot={<Foot other={<Button onClick={again} data-training-again="">{w.again}</Button>} />} />
    );
  }
  return (
    <Screen say heading={w.heading} line={silent ? SHELL.notYet : w.line} pic={<figure className="tr-fig"><LivePitch turn={turn} label={w.caption} /><figcaption className="tr-s">{w.caption}</figcaption></figure>}
      turn={<TurnBar who="you" level={level} title={SHELL.listening} small={SHELL.left(Math.max(1, TALK_S - s))} ring={<Ring of={TALK_S} done={s} thick={5} />}><Button small onClick={() => turn?.done()} data-training-done="">{SHELL.done}</Button></TurnBar>} />
  );
}
