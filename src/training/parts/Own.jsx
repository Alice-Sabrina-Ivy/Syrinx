// Own.jsx — screen 8, and the second door's last talk: own words for 20 seconds with nothing to look at; then the line of them, to be heard from any place.
import { useMemo } from "react";
import { ownWords } from "../judge.js";
import { talk } from "../mic.js";
import { player } from "../player.js";
import { visit } from "../session.js";
import { sayFinding, SHELL, wordsOf } from "../text.js";
import { Chart } from "../ui/Chart.jsx";
import { Foot } from "../ui/Foot.jsx";
import { middleHz, middleLine } from "../ui/lines.js";
import { PlayButton } from "../ui/PlayButton.jsx";
import { Ring } from "../ui/Ring.jsx";
import { Button, Screen } from "../ui/Screen.jsx";
import { TurnBar } from "../ui/TurnBar.jsx";
import { useStore } from "../ui/useStore.js";
import { useLevel, useSeconds, useTurn } from "../ui/useTurn.js";
import { useVersions } from "../ui/useVersions.js";
import { Wave } from "../ui/Wave.jsx";

const TALK_S = 20, LEAST_S = 3, NOTHING = [];

export function Own(props) {
  return props.kept.own ? <Heard {...props} /> : <Talking {...props} />;
}

function Talking({ goal, kept }) {
  const w = wordsOf("own", goal), turn = useTurn(() => talk({ voicedS: TALK_S }), (own) => visit.keep({ own })), s = useSeconds(turn), level = useLevel(turn);
  return (
    <Screen say heading={w.heading} line={kept.b ? w.second : kept.step ? w.line : w.free}
      pic={<div className="tr-stage"><div className="tr-own"><Ring of={TALK_S} done={s}><Wave who="you" level={level} small /></Ring></div></div>}
      turn={<TurnBar who="you" level={level} title={SHELL.keepTalking} line={SHELL.noLook}><Button small onClick={() => turn?.done()} data-training-done="">{SHELL.done}</Button></TurnBar>} />
  );
}

function Heard({ goal, kept }) {
  const { own, a, b, step } = kept, w = wordsOf("own", goal), second = Boolean(b), take = kept.usual?.at(-1), example = useVersions(kept, take, step ? [step] : NOTHING).near(step ?? { st: 0, pct: 0 });
  const found = useMemo(() => (second && own.voicedS >= LEAST_S ? ownWords(own, a, b) : null), [second, own, a, b]), { playing, from } = useStore(player), line = useMemo(() => middleLine(own.pts), [own]);
  const again = <Foot other={<Button onClick={() => visit.keep({ own: undefined })} data-training-again="">{w.again}</Button>} />, hz = (takes) => Math.round(middleHz(takes.flatMap((t) => t.pts)));
  if (line.length < 4) return <Screen heading={w.after} line={w.little} stage="after" foot={again} />;
  const marks = second ? [{ kind: "usual", hz: hz(a), text: `${w.everydayMark} ${hz(a)}` }, { kind: "example", hz: hz(b), text: `${w.trainedMark} ${hz(b)}` }]
    : take ? [{ kind: "usual", hz: hz(kept.usual), text: `${w.usualMark} ${hz(kept.usual)}` }, ...(step?.st && example ? [{ kind: "example", hz: hz([example]), text: `${w.exampleMark} ${hz([example])}` }] : [])] : [];
  const seconds = Math.round(own.to - own.from);
  return (
    <Screen heading={found ? sayFinding("ownWords", found, goal) : w.after} line={w.afterLine} stage="after"
      pic={
        <div className="tr-came">
          <Chart level label={`${w.after}: ${marks.map((m) => m.text).join(", ")}`} lines={[{ name: "own", kind: "try", long: true, pts: line, from: own.from, to: own.to }]} marks={marks} places={found?.places} placeText={w.went}
            times={Array.from({ length: Math.floor(seconds / 10) + 1 }, (_, i) => 10 * i)} seekLabel={w.afterLine} onSeek={(t) => player.play(own.audio, { name: "own", from: t })} />
          <div className="tr-row tr-from">
            <PlayButton kind="try" name="own" label={w.hear} sound={own.audio} from={found?.places?.[0]?.from ?? own.from} />
            <span className="tr-name">{playing === "own" ? SHELL.from(Math.max(1, Math.ceil(from - own.from))) : w.hear}</span>
          </div>
        </div>
      } foot={again} />
  );
}
