// Tries.jsx — screen 5: listen, half a second, your turn, three times without a tap (ui/useTurn.js, player.js, judge.js afterTry). Still empty: heading, line, and on.
import { wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Screen } from "../ui/Screen.jsx";

export function Tries({ goal }) {
  const w = wordsOf("tries", goal);
  return <Screen heading={w.heading} line={w.line} foot={<Foot />} />;
}
