// Own.jsx — screen 8, and the second door's last: five other lines in the new voice, without a picture of it; then the line of them all, to be heard from any place.
import { useMemo } from "react";
import { clearest, compareVoices, ownWords, usualVoice } from "../judge.js";
import { player } from "../player.js";
import { visit } from "../session.js";
import { mouthOf } from "../steps.js";
import { sayFinding, SHELL, wordsOf } from "../text.js";
import { Chart } from "../ui/Chart.jsx";
import { Foot } from "../ui/Foot.jsx";
import { middleLine, secondsOf } from "../ui/lines.js";
import { Loud } from "../ui/Loud.jsx";
import { PlayButton } from "../ui/PlayButton.jsx";
import { Reading } from "../ui/Reading.jsx";
import { Button, Screen } from "../ui/Screen.jsx";
import { useLines } from "../ui/useLines.js";
import { useStore } from "../ui/useStore.js";
import { madeOf } from "../ui/useVersions.js";
import { Wave } from "../ui/Wave.jsx";

const LEAST_S = 3;

export function Own(props) {
  return props.kept.own ? <Heard {...props} /> : <Reads {...props} />;
}

function Reads({ goal, kept }) {
  // lines with enough of the sound that the mouth has just learned
  const w = wordsOf("own", goal), good = { ee: "e", oh: "o" }[!kept.b && kept.step && mouthOf(kept.step)] ?? "", reading = useLines((own) => (own.ended === "lost" && own.voicedS < LEAST_S ? false : visit.keep({ own })), good);
  return <Reading reading={reading} line={kept.b ? w.second : kept.step ? w.line : w.free} pic={(level) => <div className="tr-stage"><Wave who="you" level={level} /></div>} />;
}

function Heard({ goal, kept }) {
  const { own, a, b, step } = kept, w = wordsOf("own", goal), second = Boolean(b);
  const found = useMemo(() => (second && own.voicedS >= LEAST_S ? ownWords(own, a, b) : null), [second, own, a, b]), { playing, from } = useStore(player), line = useMemo(() => middleLine(own.pts), [own]);
  const again = <Foot other={<Button onClick={() => visit.keep({ own: undefined })} data-training-again="">{w.again}</Button>} />;
  if (line.length < 4) return <Screen heading={w.after} line={w.little} stage="after" foot={again} />;
  // these lines against the first ones, five against five. What could not be read has no line
  const { aHz, bHz } = second ? compareVoices(a, b).numbers : {}, take = second ? null : clearest(kept.usual), st = take && step && madeOf(kept, take).near(step)?.st, talkHz = second ? null : usualVoice(kept.talk).numbers.hz;
  const marks = (second ? [["usual", aHz, w.everydayMark], ["example", bHz, w.trainedMark]] : [["usual", talkHz, w.talkMark], ["example", st && talkHz && Math.round(talkHz * 2 ** (st / 12)), st && w.stepMark(st)]]).filter(([, hz]) => hz).map(([kind, hz, name]) => ({ kind, hz, text: `${name} ${hz}` }));
  const find = step && !second ? w.find : w.findAny, all = { name: "own", times: secondsOf(own.to - own.from), seekLabel: find, onSeek: (t) => player.play(own.audio, { name: "own", from: t }) };
  return (
    <Screen heading={found ? sayFinding("ownWords", found, goal) : w.after} line={find} stage="after"
      pic={
        <div className="tr-came">
          {!second && step && step.st === 0 ? <Loud {...all} sound={own.audio} from={own.from} to={own.to} label={w.loud} />
            : <Chart level label={[w.after, ...marks.map((m) => m.text)].join(", ")} lines={[{ name: "own", kind: "try", long: true, pts: line, from: own.from, to: own.to }]} marks={marks} places={found?.places} placeText={w.went} {...all} />}
          <div className="tr-row tr-from">
            <PlayButton kind="try" name="own" label={w.hear} sound={own.audio} from={found?.places?.[0]?.from ?? own.from} />
            <span className="tr-name">{playing === "own" ? SHELL.from(Math.max(1, Math.ceil(from - own.from))) : w.hear}</span>
          </div>
        </div>
      } foot={again} />
  );
}
