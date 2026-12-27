// Start.jsx — screen 0: the way in.
import { useState } from "react";
import { TRAINING_DIRECTIONS } from "../../utils/trainingDirection.js";
import { player } from "../player.js";
import { visit } from "../session.js";
import { goalWords, wordsOf } from "../text.js";
import { Mic, Right } from "../ui/icons.jsx";
import { Button, Screen } from "../ui/Screen.jsx";

export function Start({ goal, listening, onStartListening, onDirectionChange }) {
  const w = wordsOf("start", goal), [choosing, setChoosing] = useState(false);
  const open = (door, kept) => { player.unlock(); visit.open(door, goal, kept); if (!listening) onStartListening(); };
  return (
    <Screen heading={w.heading} line={w.line}>
      <div className="tr-next" style={{ marginTop: 24 }}>
        <p className="tr-name">{w.card}</p>
        <Button go style={{ width: "100%", margin: "14px 0 10px" }} onClick={() => open("first")} data-training-start=""><Mic />{w.start}</Button>
        <p className="tr-s" style={{ textAlign: "center" }}>{w.privacy}</p>
      </div>
      <div className="tr-row" style={{ marginTop: 14, borderTop: 0 }}>
        <span>{w.goal} <b className="tr-goal">{goalWords(goal)}</b></span>
        <button type="button" className="tr-link" aria-expanded={choosing} onClick={() => setChoosing(!choosing)} data-training-change="">{w.change}</button>
      </div>
      {choosing && TRAINING_DIRECTIONS.map(({ id, label }) => <button key={id} type="button" className="tr-row" aria-pressed={id === goal} onClick={() => { onDirectionChange(id); setChoosing(false); }}>{label}</button>)}
      <button type="button" className="tr-row" onClick={() => open("second")} data-training-second="">{w.second}<Right size={16} /></button>
      <button type="button" className="tr-row" onClick={() => open("first", { soft: true })} data-training-soft="">{w.soft}<Right size={16} /></button>
      <p className="tr-s" style={{ marginTop: "auto", paddingTop: 16 }}>{w.honest}</p>
    </Screen>
  );
}
