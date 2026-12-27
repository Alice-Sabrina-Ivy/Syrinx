// Which.jsx — screen 3: which one would you like to sound like? One's own sentence, taken apart and put together again: as it was, and changed in three sizes
// (four without names for "Just exploring"). A row says what was really made. Playing one also chooses it.
import { useState } from "react";
import { usualVoice } from "../judge.js";
import { visit } from "../session.js";
import { choices, firstStep } from "../steps.js";
import { changeWords, SHELL, wordsOf } from "../text.js";
import { Foot } from "../ui/Foot.jsx";
import { Phones, Tick } from "../ui/icons.jsx";
import { middleHz } from "../ui/lines.js";
import { player } from "../player.js";
import { PlayButton, Run } from "../ui/PlayButton.jsx";
import { Button, Screen } from "../ui/Screen.jsx";
import { useStore } from "../ui/useStore.js";
import { useVersions } from "../ui/useVersions.js";
import { SetIt } from "./SetIt.jsx";

const AS_IT_WAS = { st: 0, pct: 0 };

export function Which({ goal, kept }) {
  const w = wordsOf("which", goal), take = kept.usual.at(-1), usualHz = usualVoice(kept.talk).numbers.hz ?? middleHz(take.pts) ?? 150, rows = choices(goal, usualHz), exploring = !goal || goal === "exploring";
  const [chosen, setChosen] = useState(null), [heard, setHeard] = useState({}), [own, setOwn] = useState(false), { playing } = useStore(player), [played, setPlayed] = useState(false);
  const first = firstStep(goal, usualHz, null); // what is copied whatever is chosen, for two of the goals: it is needed even if its row falls away
  const made = useVersions(kept, take, [AS_IT_WAS, ...rows.map(({ st, pct }) => ({ st, pct })), ...(first ? [first] : [])]), same = made.of(AS_IT_WAS);
  const on = (pick, name = null) => { visit.keep({ chosen: pick, chosenName: name, step: firstStep(goal, usualHz, pick) }); visit.next(); };

  if (made.problem === "voice") return <Screen heading={w.shortHeading} line={w.shortLine} stage="short" foot={<Button go onClick={() => { visit.keep({ usual: [], made: undefined }); visit.go("sentence"); }} data-training-again="">{w.shortGo}</Button>} />;
  if (made.problem) return <Screen heading={w.cantHeading} line={w.cantLine} stage="cant" foot={<Foot onNext={() => { visit.keep({ step: null }); visit.next(); }} />} />;
  if (own) return <SetIt goal={goal} kept={kept} take={take} onUse={(pick) => on(pick, w.rows.mine)} onBack={() => setOwn(false)} />;

  const shown = rows.map((r) => ({ ...r, version: made.of(r) })).filter((r) => r.version || !made.ready(r)), pick = shown.find((r) => r.id === chosen && r.version);
  const run = (version) => <Run seconds={version.sound.pcm.length / version.sound.rate - Math.max(0, version.from - 0.15)} />;
  return (
    <Screen heading={w.heading} line={w.line} stage="which"
      pic={
        <div className="tr-picks">
          <p className="tr-note" key={played}>{played ? <span className="tr-in">{made.loud ? w.loud : w.buzz}</span> : <><Phones size={18} />{w.aloud}</>}</p>
          {!exploring && (
            <div className="tr-pick" data-kind="usual">
              <PlayButton sound={same?.sound} from={same?.from} name="same" label={w.same} kind="usual" onPlay={() => setPlayed(true)} />
              <span className="tr-pick-tx"><b>{w.same}</b><span>{SHELL.hz(Math.round(middleHz(take.pts)))}</span></span>
              {playing === "same" && run(same)}
            </div>
          )}
          {shown.map((r) => (
            <div key={r.id} className="tr-pick" data-kind={exploring ? "try" : "example"} data-chosen={pick?.id === r.id || undefined} data-training-row={r.id}>
              <PlayButton sound={r.version?.sound} from={r.version?.from} name={r.id} label={w.rows[r.id]} kind={exploring ? "try" : "example"} onPlay={() => { setPlayed(true); setChosen(r.id); setHeard({ ...heard, [r.id]: (heard[r.id] ?? 0) + 1 }); }} />
              <button type="button" className="tr-pick-tx" aria-pressed={pick?.id === r.id} disabled={!r.version} onClick={() => setChosen(r.id)}>
                <span><b>{w.rows[r.id]}</b><span className={r.version ? "tr-in" : ""} key={r.version ? "made" : "making"}>{!r.version ? w.making : exploring ? w.heard(heard[r.id] ?? 0) : w.only[r.id] ?? changeWords(r.version)}</span></span>
                <span className="tr-tick"><Tick size={14} /></span>
              </button>
              {playing === r.id && run(r.version)}
            </div>
          ))}
          <p className="tr-s">{w.note}</p>
          <div className="tr-links">
            <button type="button" className="tr-link" disabled={!same} onClick={() => { player.stop(); setOwn(true); }} data-training-set="">{w.set}</button>
            <button type="button" className="tr-link" disabled={!same} onClick={() => on(null)} data-training-none="">{w.none}</button>
          </div>
        </div>
      }
      foot={<Foot next={w.pick} disabled={!pick} onNext={() => on({ st: pick.st, pct: pick.pct }, w.rows[pick.id])} other={<></>} />} />
  );
}
