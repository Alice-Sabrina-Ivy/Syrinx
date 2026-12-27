// Start.jsx — screen 0: the way in.
import { useState } from "react";
import { TRAINING_DIRECTIONS } from "../../utils/trainingDirection.js";
import { player } from "../player.js";
import { visit } from "../session.js";
import { goalWords, wordsOf } from "../text.js";
import { Mic, Right, Tick } from "../ui/icons.jsx";
import { Button, Screen } from "../ui/Screen.jsx";
import { Sure } from "./Sure.jsx";

export function Start({ goal, listening, onStartListening, onDirectionChange }) {
  const w = wordsOf("start", goal), [choosing, setChoosing] = useState(false), [soft, setSoft] = useState(false), [sure, setSure] = useState(false);
  const open = (door) => { player.unlock(); visit.open(door, goal, soft ? { soft } : {}); if (!listening) onStartListening(); };
  return (
    <>
      <Screen heading={w.heading} line={w.line} pic={
        <div className="tr-start">
          <div className="tr-next">
            <Button go onClick={() => open("first")} data-training-start=""><Mic />{w.start}</Button>
            <p className="tr-s"><span>{w.minutes}</span><span>{w.privacy}</span></p>
          </div>
          <div className="tr-row">
            <span>{w.goal} <b className="tr-goal">{goalWords(goal)}</b></span>
            <button type="button" className="tr-link" aria-expanded={choosing} onClick={() => setChoosing(!choosing)} data-training-change="">{w.change}</button>
          </div>
          {choosing && (
            <div className="tr-goals">
              {TRAINING_DIRECTIONS.map(({ id, label }) => <button key={id} type="button" className="tr-row" aria-pressed={id === (goal ?? "exploring")} onClick={() => { onDirectionChange(id); setChoosing(false); }}>{label}<span className="tr-tick"><Tick size={14} /></span></button>)}
            </div>
          )}
          <button type="button" className="tr-row" onClick={() => open("second")} data-training-second="">{w.second}<Right size={16} /></button>
          <button type="button" className="tr-row" role="switch" aria-checked={soft} onClick={() => setSoft(!soft)} data-training-soft="">{w.soft}<i className="tr-switch" aria-hidden="true" /></button>
          {soft && <p className="tr-s tr-in">{w.softOn}</p>}
          <p className="tr-s tr-honest">{w.honest} <button type="button" className="tr-link" onClick={() => setSure(true)} data-training-sure="">{w.more}</button></p>
        </div>
      } />
      {sure && <Sure goal={goal} onClose={() => setSure(false)} />}
    </>
  );
}
