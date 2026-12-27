// Apart.jsx — the second door: how far apart the two voices lie in pitch (judge.js compareVoices). Still empty: heading, line, and on.
import { wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Screen } from "../ui/Screen.jsx";

export function Apart({ goal }) {
  const w = wordsOf("apart", goal);
  return <Screen heading={w.heading} line={w.line} foot={<Foot />} />;
}
