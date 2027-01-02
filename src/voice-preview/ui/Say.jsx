// Say.jsx — the first screen: one sentence. While it listens, whose turn it is stands exactly in the place of the big button.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { S } from "../strings.js";
import { Dots, Mic } from "./icons.jsx";
import { Halo, Wave } from "./Voice.jsx";
import { HowSheet } from "./More.jsx";
import { useFocus } from "./useFocus.js";

const never = () => () => {};

/** session, state: session.js; micOn; recording: a session is being recorded; onStart(): turns the microphone on */
export function Say({ session, state, micOn, recording, onStart }) {
  const { now, why, words, turn, byKey, voice } = state, hear = now === "hear", screen = useFocus(state.focus), [how, setHow] = useState(false);
  const heard = useSyncExternalStore(turn?.subscribe ?? never, () => turn?.getState() ?? null), busy = hear && heard?.phase !== "turn", text = S.say[why];
  // with much larger letters it may lie under the edge, and it is what has to be read now; once more when the room for it changes: the bar at the foot comes a little after the microphone
  const sentence = useRef(null);
  useEffect(() => {
    if (!hear) return undefined;
    const e = sentence.current, o = new ResizeObserver(() => e.scrollIntoView({ block: "nearest" }));
    for (const q of [".vs", ".vs-body"]) o.observe(e.closest(q));
    return () => o.disconnect();
  }, [hear, words]);
  const level = useCallback(() => turn?.getState().level ?? 0, [turn]), listens = hear && !busy ? level : null;
  return (
    <section className="vs" ref={screen} data-screen="say" data-now={now} data-why={why} aria-label={S.tab}>
      <div className="vs-screen">
        <div className="vs-body">
          <div className="vs-words">
            <h2 className="vs-h" data-focus="heading" tabIndex={-1} aria-describedby="vs-line">{text.heading}</h2>
            <p className="vs-p" id="vs-line">{recording && why === "first" ? S.line.session : text.line}</p>
          </div>
          <div className="vs-pic">
            <p className="vs-read" id="vs-read">{S.read}</p>
            <p className="vs-say" ref={sentence} data-focus="words" tabIndex={-1} aria-describedby="vs-read">{words}</p>
            <div className="vs-stage"><Wave level={listens} /></div>
          </div>
        </div>
        <div className="vs-act" onClickCapture={(e) => { if (session.resting()) { e.preventDefault(); e.stopPropagation(); } }}>
          <div className="vs-place">
            <button type="button" className="vs-btn vs-go" data-focus="start" data-go="" data-off={hear || undefined} onClick={(e) => session.say({ byKey: e.detail === 0, onStart })} data-vs-say=""><Mic size={28} />{S.start}</button>
            {/* no live region here: nothing may be read out while the microphone is open */}
            <div className="vs-turn" data-who={listens ? "you" : "none"} data-off={hear ? undefined : ""}>
              <span className="vs-turn-ic"><Halo level={listens} />{busy ? <Dots size={24} /> : <Mic size={24} />}</span>
              <span className="vs-turn-tx"><span><b>{busy ? S.moment : S.turn}</b><span>{busy ? "" : heard?.stopsIn ? S.stopsIn(heard.stopsIn) : heard?.short ? S.short : heard?.quiet ? S.quiet : byKey ? S.byKey : S.listening}</span></span></span>
              <button type="button" className="vs-btn" data-focus="done" data-small="" data-off={!hear || heard?.phase === "moment" ? "" : undefined} onClick={() => session.done()} data-vs-done="">{S.done}</button>
            </div>
          </div>
          <div className="vs-under" data-kept={voice ? "" : undefined}>
            <span>{micOn ? S.stays : S.micGoesOn}</span>
            <button type="button" className="vs-link" data-off={(hear && !voice) || undefined} onClick={() => (voice ? session.back() : setHow(true))} data-vs-how={voice ? undefined : ""} data-vs-back={voice ? "" : undefined}>{voice ? S.back : S.how}</button>
          </div>
        </div>
        {how && <HowSheet onClose={() => setHow(false)} />}
      </div>
    </section>
  );
}
