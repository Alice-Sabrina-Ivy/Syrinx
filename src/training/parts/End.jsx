// End.jsx — screen 9: the throat, one thing for outside, close. Still empty: heading, line, and on.
import { wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Screen } from "../ui/Screen.jsx";

export function End({ goal }) {
  const w = wordsOf("end", goal);
  return <Screen heading={w.heading} line={w.line} foot={<Foot />} />;
}
