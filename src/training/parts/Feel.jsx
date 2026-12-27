// Feel.jsx — screen 6: easy or tight, before any result. Still empty: heading, line, and on.
import { wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Screen } from "../ui/Screen.jsx";

export function Feel({ goal }) {
  const w = wordsOf("feel", goal);
  return <Screen heading={w.heading} line={w.line} foot={<Foot />} />;
}
