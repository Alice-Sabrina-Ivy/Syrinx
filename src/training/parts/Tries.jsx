// Tries.jsx — screen 5: listen, a breath, your turn, three times without a tap. While somebody copies there is no line and no curve: the sentence, whose turn it
// is, and a wave that shows that the page hears. After a try at most one hint, which stays under the sentence for the next one.
import { useEffect, useMemo, useState } from "react";
import { afterTry, clearest } from "../judge.js";
import { PART, VOICE_S } from "../mic.js";
import { player } from "../player.js";
import { visit } from "../session.js";
import { changeWords, FIRST_WORDS, sayFinding, SENTENCE, SHELL, wordsOf } from "../text.js";
import { firstWords } from "../ui/firstWords.js";
import { loudness } from "../ui/lines.js";
import { Saying } from "../ui/Saying.jsx";
import { Button, Pips } from "../ui/Screen.jsx";
import { TurnBar } from "../ui/TurnBar.jsx";
import { useStore } from "../ui/useStore.js";
import { useSentence } from "../ui/useTurn.js";
import { useVersions } from "../ui/useVersions.js";
import { Cant } from "./Cant.jsx";

const GROUP = 3, LEAD_MS = 900, READ_MS = 2200, NUDGE_S = 5;
/** The page counts as speaking for half a second after a sound (bridge.js): only then is it the user's turn. */
const BREATH_MS = 550;

/** A page that lay over it and is gone again: the running try begins anew. */
export function Tries(props) {
  const { held } = useStore(visit);
  return <Three key={String(held)} {...props} still={held !== null} />;
}

function Three({ goal, kept, still }) {
  const { step, soft, short, gaps } = kept, { silent } = useStore(player), take = clearest(kept.usual), usual = useMemo(() => (short ? kept.usual.map((u) => firstWords(u)) : kept.usual), [short, kept.usual]), groups = kept.tries ?? [[]], group = groups.at(-1), n = group.length, over = n >= GROUP, w = wordsOf("tries", goal);
  const made = useVersions(kept, take, [step]), whole = made.near(step), example = whole && (short ? firstWords(whole) : whole);
  // tap: it waits for a press (somebody could hear, the page was left, or the browser let nothing out); hear, breathe, you, after
  const [phase, setPhase] = useState(soft ? "tap" : "hear"), [hint, setHint] = useState(null), hearing = phase === "hear" && !over && !still && Boolean(example);
  const said = useSentence(phase === "you" && !over && !still, (t) => {
    const found = afterTry(usual, example, t), unread = found.key === "unread";
    if (found.key === "unheard") return false;
    visit.keep({ tries: [...groups.slice(0, -1), [...group, t]], ...(unread && { gaps: true }) });
    setHint(found.key === "fine" || (unread && gaps) ? null : found); setPhase("after"); // (that a creaky voice leaves gaps is said once)
    return true;
  }, n, { least: PART * (usual.reduce((s, u) => s + u.voicedS, 0) / usual.length), voiceS: short ? VOICE_S / 2 : VOICE_S });

  useEffect(() => {
    if (!hearing) return undefined;
    let gone = false;
    const id = setTimeout(async () => {
      const how = document.hidden ? "stopped" : await player.play(example.sound, { name: "example", from: Math.max(0, example.from - 0.15) });
      if (!gone && !visit.getState().held && visit.getState().part === "tries") setPhase(how === "end" ? "breathe" : "tap");
    }, LEAD_MS);
    return () => { gone = true; clearTimeout(id); };
  }, [hearing, example]);
  useEffect(() => {
    const [ms, then] = still ? [] : phase === "breathe" ? [BREATH_MS, () => setPhase("you")] : over ? [LEAD_MS, () => visit.next()] : phase === "after" ? [hint ? READ_MS : LEAD_MS, () => setPhase(soft ? "tap" : "hear")] : [];
    if (!then) return undefined;
    const id = setTimeout(then, ms);
    return () => clearTimeout(id);
  }, [phase, over, still, soft, hint]);

  if (made.ready(step) && !whole) return <Cant goal={goal} />;
  const press = () => { player.unlock(); setPhase("hear"); };
  const line = hint ? sayFinding("afterTry", hint, goal) : over ? w.all
    : n === 0 ? w.first(changeWords(example ?? step)) : n === 1 ? w.second[step.pct > 0 ? "ee" : step.pct < 0 ? "oh" : step.st > 0 ? "up" : "down"] : w.third;
  const shown = Math.min(n, GROUP - 1), heard = () => { const p = player.getState(); return p.playing === "example" ? loudness(example.sound)(p.from + (performance.now() - p.startedAt) / 1000) : 0; };
  return (
    <Saying words={short ? FIRST_WORDS : SENTENCE} said={said} on={phase === "you" && !over} line={line} how={SHELL.easily} lostLine={wordsOf("sentence", goal).lost} missed={{ unheard: SHELL.yourTurnNow, silent: SHELL.yourTurnNow, afterS: NUDGE_S }} who={phase === "hear" && !over ? "hear" : "none"} level={heard}
      eyebrow={<Pips at={phase === "after" ? shown - (over ? 0 : 1) : shown} of={GROUP} label={SHELL.tries(phase === "after" && !over ? shown : shown + 1, GROUP)} />}
      bar={over || phase === "after" || !example ? <TurnBar title={SHELL.moment} />
        : phase === "tap" ? <TurnBar who="hear" title={SHELL.listen} line={silent ? undefined : SHELL.tapFirst}>{silent && <Button small onClick={() => setPhase("breathe")} data-training-without="">{SHELL.without}</Button>}<Button small onClick={press} data-training-play="">{SHELL.playNow}</Button></TurnBar>
          : phase === "breathe" ? <TurnBar title={SHELL.breathe} /> : <TurnBar who="hear" title={SHELL.listen} line={SHELL.thenYou} />} />
  );
}
