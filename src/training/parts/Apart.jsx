// Apart.jsx — the second door: the two voices beside each other, to see and to hear, and how far apart they lie in pitch.
import { useMemo } from "react";
import { compareVoices } from "../judge.js";
import { sayFinding, SHELL, wordsOf } from "../text.js";
import { Chart } from "../ui/Chart.jsx";
import { Foot } from "../ui/Foot.jsx";
import { PlayButton } from "../ui/PlayButton.jsx";
import { Screen } from "../ui/Screen.jsx";

export function Apart({ goal, kept }) {
  const w = wordsOf("apart", goal), a = kept.a.at(-1), b = kept.b.at(-1), found = useMemo(() => compareVoices(kept.a, kept.b), [kept.a, kept.b]), { aHz, bHz } = found.numbers, said = sayFinding("compareVoices", found, goal);
  return (
    <Screen heading={said} line={found.key === "unread" ? w.line.unread(found.numbers) : w.line[found.key]}
      pic={
        <div className="tr-came">
          <Chart label={[said, aHz && `${w.a} ${SHELL.hz(aHz)}`, bHz && `${w.b} ${SHELL.hz(bHz)}`].filter(Boolean).join(" ")} lines={[{ name: "a", kind: "usual", ...a }, { name: "b", kind: "try", ...b }]}
            marks={[["usual", aHz, w.aMark], ["try", bHz, w.bMark]].filter(([, hz]) => hz).map(([kind, hz, name]) => ({ kind, hz, text: `${name} ${hz}` }))} />
          <div className="tr-two">
            <PlayButton wide kind="usual" name="a" label={w.a} sound={a.audio} from={a.from} />
            <PlayButton wide kind="try" name="b" label={w.b} sound={b.audio} from={b.from} />
          </div>
        </div>
      }
      foot={<Foot next={w.go} />} />
  );
}
