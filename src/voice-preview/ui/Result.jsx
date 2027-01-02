// Result.jsx — the second screen: the big slider, "More masculine" to "More feminine", which moves pitch and resonance together; in a card below it a small one for each
// of the two; and at the foot the two sounds. What the sliders show plays as soon as they are let go.
import { useMemo, useState, useSyncExternalStore } from "react";
import { FAR, pressed } from "../master.js";
import { S, bigSaid, pitchSaid, soundSaid, soundWords } from "../strings.js";
import { goalOn, pctOf, pitchScale, SOUND_SCALE, soundGoalOn, standing, STEPS, stOf } from "../sliders.js";
import { Dots, Mic, Play, Stop } from "./icons.jsx";
import { MoreSheet } from "./More.jsx";
import { Slide } from "./Slide.jsx";
import { useFocus } from "./useFocus.js";

/** One of the two sounds. making: it is not there yet; off: it cannot be heard now, the line above says why */
function PlayButton({ which, kind, label, playing, making = false, off, onPress }) {
  const on = playing.playing === which, words = making ? S.making : label;
  return (
    <button type="button" className="vs-hear" data-kind={kind} data-play={which} data-on={on || undefined} data-making={making || undefined} aria-disabled={off || making || undefined}
      aria-label={making ? words : (on ? S.stop : S.play)(label)} aria-describedby={off ? "vs-line" : undefined} onClick={() => { if (!off && !making) onPress(which); }}>
      {making ? <Dots size={18} /> : on ? <Stop size={18} /> : <Play size={18} />}<span>{words}</span>
      {on && <i className="vs-run" key={playing.n} style={{ animationDuration: `${playing.seconds}s`, animationDelay: `${-playing.from}s` }} aria-hidden="true" />}
    </button>
  );
}

/** What stands behind the name of a small slider that has a green frame. stands: sliders.js standing() */
const Goal = ({ id, said, stands }) => <span className="vs-what" data-goal="" data-fits={stands === "fits" ? "" : undefined}><span className="vs-sr" id={id}>{said}</span><span aria-hidden="true">{S[stands || "goal"]}</span></span>;

/** session, state: session.js; direction: the goal; recording: a session is being recorded; onStart(): turns the microphone on */
export function Result({ session, state, direction, recording, onStart }) {
  const { voice: v, line, asked, heard, making } = state, screen = useFocus(state.focus), [more, setMore] = useState(false), [said, setSaid] = useState({ words: "", n: 0 });
  const playing = useSyncExternalStore(session.playback.subscribe, session.playback.getState);
  const pct = pctOf(v.k), changed = v.to !== v.hz || v.k !== 0, goal = goalOn(direction, v), soundGoal = soundGoalOn(direction, v.home), scale = useMemo(() => pitchScale(v.hz), [v.hz]);
  const pitch = (now) => ({ you: now.hz, hz: now.to, st: stOf(now), stands: standing(goal, now.to, now.hz) }), sound = (now) => ({ pct: pctOf(now.k), k: now.k, of: STEPS, stands: standing(soundGoal, now.k, 0) });
  const big = (now) => ({ m: now.m, of: FAR, hz: now.to, pct: pctOf(now.k), changed: now.to !== now.hz || now.k !== 0 });
  /** What a screen reader is to say now, also if it is what it said last: a new element every time. Whatever else is done ends it. */
  const say = (words) => { if (words || said.words) setSaid(({ n }) => ({ words, n: n + 1 })); };
  const move = (which) => (value) => { say(""); return session.move(which, value); }, step = (which) => (side) => { say(""); return session.step(which, side); }, press = (which) => session.press(which);
  const spent = (which) => (side) => !Object.keys(pressed(v, side, which)).length;
  /** the new value, for who has pressed an end button without seeing it: read after this render */
  const speak = (which) => () => {
    const now = session.getState().voice;
    say(which === "m" ? bigSaid(big(now)) : which === "to" ? pitchSaid({ ...pitch(now), short: true }) : soundSaid(sound(now)));
  };
  const onLet = (ms) => session.commit(ms);
  // asked: somebody has pressed, and it has not been heard to its end yet. There is nothing to say, but the hint keeps its place
  const here = recording ? "session" : line !== "hint" ? line : v.less === "works" ? "works" : heard ? "computer" : asked ? "asked" : "hint";
  return (
    <section className="vs" ref={screen} data-screen="result" data-making={making ? "" : undefined} data-own={v.hz} data-hz={v.to} aria-label={S.tab}>
      <div className="vs-screen">
        <div className="vs-body">
          <div className="vs-words">
            <h2 className="vs-h" data-focus="heading" tabIndex={-1} aria-describedby="vs-line">{S.result}</h2>
            <div className="vs-line">
              <p role="status" id="vs-line"><span data-off={here === "asked" ? "" : undefined}>{S.line[here === "asked" ? "hint" : here]}</span></p>
              <button type="button" className="vs-link" data-off={changed || v.m !== 0 ? undefined : ""} aria-label={S.resetSaid} onClick={(e) => { say(""); session.reset(); session.commit(e.detail === 0 ? 1000 : 0); }} data-vs-reset="">{S.reset}</button>
            </div>
          </div>
          <div className="vs-pic">
            <div className="vs-slides">
              {/* its ten places to either side are laid out as the steps of the resonance */}
              <Slide id="main" name={S.big} now={v.m} least={-FAR} most={FAR} same={!changed} scale={SOUND_SCALE} ends={[S.masculine, S.feminine]} spent={spent("m")} middle={S.you}
                says={bigSaid(big(v))} on={move("m")} onStep={step("m")} onLet={onLet} onSaid={speak("m")} />
              <div className="vs-subs">
                <Slide id="pitch" name={S.pitch} now={v.to} least={v.lowest} most={v.highest} same={v.to === v.hz} scale={scale} ends={[S.lower, S.higher]} spent={spent("to")} goal={goal} describedBy={goal ? "vs-goal" : undefined}
                  beside={goal && <Goal id="vs-goal" said={S.goalSaid(goal)} stands={pitch(v).stands} />}
                  value={<><span className="vs-from" data-off={v.to === v.hz ? "" : undefined}>{S.from(v.hz)}</span> <strong>{S.hz(v.to)}</strong></>} says={pitchSaid(pitch(v))} on={move("to")} onStep={step("to")} onLet={onLet} onSaid={speak("to")} />
                <Slide id="sound" name={S.resonance} now={v.k} least={-STEPS} most={STEPS} same={v.k === 0} scale={SOUND_SCALE} ends={[S.darker, S.brighter]} spent={spent("k")} goal={soundGoal} describedBy={soundGoal ? "vs-sound-goal" : undefined}
                  beside={soundGoal && <Goal id="vs-sound-goal" said={S.soundGoalSaid(soundGoal, STEPS)} stands={sound(v).stands} />}
                  value={<strong>{soundWords(pct)}</strong>} says={soundSaid(sound(v))} on={move("k")} onStep={step("k")} onLet={onLet} onSaid={speak("k")} />
              </div>
            </div>
            <p className="vs-sr" role="status">{said.words && <span key={said.n}>{said.words}</span>}</p>
          </div>
        </div>
        <div className="vs-act" onClickCapture={(e) => { if (session.resting()) { e.preventDefault(); e.stopPropagation(); } }}>
          <div className="vs-both">
            <PlayButton which="same" kind="usual" label={S.same} playing={playing} off={recording} onPress={press} />
            <PlayButton which="changed" kind="try" label={S.changed} playing={playing} making={making} off={recording || !changed} onPress={press} />
          </div>
          <div className="vs-foot">
            <button type="button" className="vs-btn" onClick={(e) => session.again({ byKey: e.detail === 0, onStart })} data-vs-again=""><Mic />{S.again}</button>
            <button type="button" className="vs-btn" aria-haspopup="dialog" onClick={() => setMore(true)} data-vs-more="">{S.more}</button>
          </div>
        </div>
        {more && <MoreSheet session={session} voice={v} changed={changed} onClose={() => setMore(false)} />}
      </div>
    </section>
  );
}
