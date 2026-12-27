// Own.jsx — screen 8, and the second door's last talk: own words for 20 seconds, then where to hear them again (judge.js ownWords). Still empty: heading, line, and on.
import { wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Screen } from "../ui/Screen.jsx";

export function Own({ goal }) {
  const w = wordsOf("own", goal);
  return <Screen heading={w.heading} line={w.line} foot={<Foot />} />;
}
