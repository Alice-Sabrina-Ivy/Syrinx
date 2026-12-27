// Came.jsx — screen 7: usual, example and last try beside each other (judge.js compareSentence). Still empty: heading, line, and on.
import { wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Screen } from "../ui/Screen.jsx";

export function Came({ goal }) {
  const w = wordsOf("came", goal);
  return <Screen heading={w.heading} line={w.line} foot={<Foot />} />;
}
