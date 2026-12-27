// Voices.jsx — the second door: the sentence in the everyday voice and in the trained one. Still empty: heading, line, and on.
import { wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Screen } from "../ui/Screen.jsx";

export function Voices({ goal }) {
  const w = wordsOf("voices", goal);
  return <Screen heading={w.heading} line={w.line} foot={<Foot />} />;
}
