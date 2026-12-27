// TrainingView.jsx — the Training tab: the head, one screen (parts/), and what lies over it ("Tight or stuck?", X). App.jsx loads it when the tab is first opened, with the
// microphone on or off. What a visit has collected is not here but in session.js. Plan, contract and who owns which file: docs/training.md.
import { useEffect } from "react";
import { cancel } from "./mic.js";
import { Apart } from "./parts/Apart.jsx";
import { Came } from "./parts/Came.jsx";
import { End } from "./parts/End.jsx";
import { Feel } from "./parts/Feel.jsx";
import { Leave } from "./parts/Leave.jsx";
import { OneFeeling } from "./parts/OneFeeling.jsx";
import { Own } from "./parts/Own.jsx";
import { Rest } from "./parts/Rest.jsx";
import { Sentence } from "./parts/Sentence.jsx";
import { Start } from "./parts/Start.jsx";
import { Talk } from "./parts/Talk.jsx";
import { Tries } from "./parts/Tries.jsx";
import { Voices } from "./parts/Voices.jsx";
import { Which } from "./parts/Which.jsx";
import { player } from "./player.js";
import { NEEDS_MIC, visit } from "./session.js";
import "./training.css";
import { MicOff } from "./ui/MicOff.jsx";
import { Top } from "./ui/Top.jsx";
import { useStore } from "./ui/useStore.js";

const SCREENS = { start: Start, talk: Talk, sentence: Sentence, which: Which, mouth: OneFeeling, tries: Tries, feel: Feel, came: Came, own: Own, end: End, voices: Voices, apart: Apart };

/** app: { listening, direction, onDirectionChange(id), onStartListening() }; a screen gets all of it, and goal and kept */
export default function TrainingView(app) {
  const { door, part, goal, kept, held } = useStore(visit), spoken = (part === "talk" && kept.talk) || (part === "own" && kept.own); // then there is only something to see and hear
  const Part = NEEDS_MIC.includes(part) && !app.listening && !spoken ? MicOff : SCREENS[part];
  useEffect(() => () => { cancel(); player.stop(); }, []); // another tab: nobody listens and nothing sounds behind it
  useEffect(() => { visit.setGoal(app.direction); }, [app.direction]);
  return (
    <div className="tr" data-training={part}>
      {door && <Top />}
      <Part key={part} {...app} goal={door ? goal : app.direction} kept={kept} />
      {held === "rest" && <Rest goal={goal} part={part} kept={kept} />}
      {held === "leave" && <Leave goal={goal} />}
    </div>
  );
}
