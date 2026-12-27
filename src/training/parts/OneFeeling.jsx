// OneFeeling.jsx — screen 4: one feeling for the mouth (steps.js mouthOf(kept.step), ui/Mouth.jsx). Still empty: heading, line, and on.
import { wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Screen } from "../ui/Screen.jsx";

export function OneFeeling({ goal }) {
  const w = wordsOf("mouth", goal);
  return <Screen heading={w.heading} line={w.line} foot={<Foot />} />;
}
