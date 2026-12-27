// Cant.jsx — in the place of a screen that needs a changed voice, where none can be made (the browser, or a worker that broke off): on to one's own words.
import { visit } from "../session.js";
import { wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Screen } from "../ui/Screen.jsx";

export function Cant({ goal }) {
  const w = wordsOf("which", goal);
  return <Screen heading={w.cantHeading} line={w.cantLine} stage="cant" foot={<Foot onNext={() => { visit.keep({ step: null }); visit.go("own"); }} />} />;
}
