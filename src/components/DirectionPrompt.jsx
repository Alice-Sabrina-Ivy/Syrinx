// DirectionPrompt.jsx — "What are you trying to sound like?"
//
// Asked on every app load (no direction is ever assumed): the first visit
// gets the welcome sheet with the question in it (it replaced the separate
// Welcome overlay, 2026-10-25), later visits a bottom sheet with the last
// answer preselected so confirming it is one tap; the primary button also
// starts listening and "Not now" closes without the microphone.
// Changeable any time in Settings. Every option looks the same: only the
// targets behind them differ (a pitch band for the first three, plus the
// resonance cue's outline).
//
// A real modal: App makes everything behind it inert while it is open,
// the options show keyboard focus, Escape = "Not now", and the sheet
// scrolls on short (landscape) viewports.

import { useState, useRef, useEffect } from "react";
import {
  TRAINING_DIRECTIONS,
  pitchTargetFor,
  formatTarget,
} from "../utils/trainingDirection";

function optionHint(id) {
  const pitch = formatTarget(pitchTargetFor(id));
  if (!pitch) return "No targets, just the readings";
  return `Pitch target ${pitch}`;
}

// Radio group of the four directions; hc-option: the chosen one is marked
// under Windows high contrast too (index.css). The focus outline shows for
// keyboard focus only (:focus-visible), so a tap never leaves a purple ring
// that looks like the selected state (2026-10-19 review S-4c).
// `only` limits the list to some ids (the return-visit sheet shows last
// time's answer alone until "Change goal" is opened); `badgeFor` puts a
// small pill (e.g. "Last time") on that option. `tight`: closer together in low
// windows (the first-visit sheet, index.css sheetlow / sheetlower / sheettight).
export function DirectionOptions({ value, onChange, tight = false, name = "training-direction", only = null, badgeFor = null, badge = null }) {
  const list = only ? TRAINING_DIRECTIONS.filter((d) => only.includes(d.id)) : TRAINING_DIRECTIONS;
  return (
    <div role="radiogroup" aria-label="What are you trying to sound like?" className={`space-y-2 ${tight ? "sheetlow:space-y-1.5 sheettight:space-y-1" : ""}`}>
      {list.map((d) => {
        const selected = value === d.id;
        return (
          <label
            key={d.id}
            className={`hc-option flex items-center gap-3 rounded-xl border cursor-pointer transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-purple-300 px-3.5 py-2.5 ${tight ? "sheetlower:py-1.5 sheettight:py-0.5" : ""} ${
              selected
                ? "border-purple-500 bg-purple-500/10"
                : "border-neutral-700 bg-neutral-800/40 hover:border-neutral-500"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={d.id}
              checked={selected}
              onChange={() => onChange(d.id)}
              className="sr-only"
              data-direction={d.id}
            />
            <span
              aria-hidden="true"
              className={`hc-option-dot flex-shrink-0 w-4 h-4 rounded-full border-2 ${
                selected ? "border-purple-400 bg-purple-400 shadow-[inset_0_0_0_2px_rgb(23,23,23)]" : "border-neutral-500"
              }`}
            />
            <span className="text-left">
              <span className="block text-[15px] text-neutral-200">{d.label}</span>
              <span className="block text-[11px] text-neutral-400 mt-0.5">{optionHint(d.id)}</span>
            </span>
            {badge && badgeFor === d.id && (
              <span className="ml-auto flex-shrink-0 rounded-full border border-neutral-600 px-2.5 py-0.5 text-[11px] text-neutral-200" data-last-time>
                {badge}
              </span>
            )}
          </label>
        );
      })}
    </div>
  );
}


// A dimmed, static picture of the cue strip for the first-visit sheet —
// decoration only (aria-hidden); the caption under it says what it is. Drawn
// as the strip is since 2026-10-25 (the owner's "Twin columns"): two small
// vertical meters side by side, Pitch | Resonance, each a pill track with the
// typical women's band above the men's as soft fills (a hairline at the men's
// lower edge, dashed on resonance), an outlined target, a pill thumb and the
// "no voice yet" value beside it (2026-10-26 review: it still drew the old
// horizontal rows with round dots). Same 400 x 104 box as before.
function PreviewColumn({ ox, title, resonance = false }) {
  const band = resonance ? "rgba(163,163,163,0.13)" : "rgba(163,163,163,0.24)";
  return (
    <g>
      <text x={ox} y="11" fill="#d4d4d4">{title}</text>
      <rect x={ox + 78} y="18" width="18" height="84" rx="9" fill="#262626" stroke="#404040" />
      <rect x={ox + 78.5} y="34" width="17" height="18" fill={band} />
      <rect x={ox + 78.5} y="58" width="17" height="24" fill={band} />
      <line x1={ox + 78.5} x2={ox + 95.5} y1="82" y2="82" stroke="rgba(212,212,212,0.6)" strokeDasharray={resonance ? "3 2" : undefined} />
      <rect x={ox + 73} y="32" width="28" height="22" rx="4"
        fill={resonance ? "none" : "rgba(34,197,94,0.08)"} stroke={resonance ? "#737373" : "rgba(34,197,94,0.45)"} strokeDasharray={resonance ? "3 3" : undefined} />
      <g fill="#a3a3a3" textAnchor="end">
        <text x={ox + 68} y="41">typical</text>
        <text x={ox + 68} y="52">women</text>
        <text x={ox + 68} y="68">typical</text>
        <text x={ox + 68} y="79">men</text>
      </g>
      <rect x={ox + 71} y={resonance ? 66 : 62} width="32" height="8" rx="4" fill={resonance ? "#c4b5fd" : "#a3a3a3"} />
      <text x={ox + 110} y="64" fontSize="15" fill="#a3a3a3">{resonance ? "—" : "— Hz"}</text>
    </g>
  );
}
// The same for the "line + meter" layout: a line that runs into its meter.
const PREVIEW_LINES = {
  pitch: "M0 52 l9 -14 l8 10 l10 12 l8 -20 l9 4 M60 64 l10 -18 l9 -8 l9 16 l12 10 M112 50 l8 -12 l10 16 l12 -6",
  resonance: "M0 74 C 40 70 60 72 90 62 S 130 58 142 56",
};
function PreviewRow({ ox, title, resonance = false }) {
  const band = resonance ? "rgba(163,163,163,0.10)" : "rgba(34,197,94,0.08)", edge = resonance ? "#737373" : "rgba(34,197,94,0.45)";
  return (
    <g>
      <text x={ox} y="11" fill="#d4d4d4">{title}</text>
      <rect x={ox} y="32" width="166" height="26" fill={band} />
      <path d={`M${ox} 32 h160 M${ox} 58 h160`} stroke={edge} strokeDasharray="4 4" />
      <path d={PREVIEW_LINES[resonance ? "resonance" : "pitch"]} transform={`translate(${ox} 0)`} fill="none" stroke={resonance ? "#c4b5fd" : "#a3a3a3"}
        strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x={ox + 162} y="18" width="16" height="84" rx="8" fill="#262626" stroke="#404040" />
      <rect x={ox + 157} y="32" width="26" height="26" rx="4" fill="none" stroke={edge} />
      <rect x={ox + 155} y={resonance ? 52 : 44} width="30" height="8" rx="4" fill={resonance ? "#c4b5fd" : "#a3a3a3"} />
    </g>
  );
}
function CueStripPreview({ layout }) {
  const Part = layout === "rows" ? PreviewRow : PreviewColumn;
  return (
    <figure className="opacity-60 select-none" data-cue-preview>
      <svg viewBox="0 0 400 104" className="w-full h-auto" aria-hidden="true" focusable="false">
        <g fontSize="11" fontFamily="inherit">
          <Part ox={0} title="Pitch" />
          <line x1="200" x2="200" y1="2" y2="102" stroke="#262626" />
          <Part ox={212} title="Resonance" resonance />
        </g>
      </svg>
      <figcaption className="text-[11px] text-neutral-400 text-center mt-1">
        Preview · your pitch and resonance will show here
      </figcaption>
    </figure>
  );
}

// Focus without the browser's own scrolling, which opened the sheet past its top (the logo, the question) in low windows: it moves only as far as
// `top`, its first part, stays in view, or where somebody has scrolled that away already.
function focusInSheet(el, box, top) {
  if (!el) return;
  el.focus({ preventScroll: true });
  const at = (e) => e.getBoundingClientRect(), under = at(el.closest("label") ?? el).bottom - at(box).bottom, spare = at(top).top - at(box).top;
  if (under > 0 && (spare < 0 || under <= spare)) box.scrollTop += under;
}

const LATE_SETTLE_MS = 400;
const PRIMARY_BUTTON =
  "hc-button w-full min-h-11 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-neutral-700 disabled:text-neutral-400 disabled:cursor-not-allowed text-white text-[15px] font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300";
const LINK_BUTTON =
  "w-full min-h-11 px-4 py-2 rounded-xl text-sm font-medium text-purple-300 hover:text-purple-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300";

function LockIcon({ className = "" }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="3" y="7" width="10" height="7" rx="1.5" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  );
}

// The goal question, asked on every load (the owner's rule) as one of two
// sheets (approved 2026-10-25):
//   variant "first"  — the first visit (or no saved goal): logo, what the
//                      app does, the privacy line, a dimmed cue-strip
//                      preview, the four goals, "Start — allow the
//                      microphone" (disabled until a goal is chosen) and
//                      "Not now — look around first".
//   variant "return" — later visits with a saved goal: a bottom sheet,
//                      "Welcome back / Same goal as last time?", last
//                      time's goal preselected with a "Last time" pill,
//                      "Change goal" reveals the other three, "Start
//                      practicing" and "Not now — browse without the mic".
// onConfirm(direction, { start }) — start: true from the primary button,
// false from "Not now" / Escape with a goal chosen (applies it, mic off).
// onDismiss() — "Not now" / Escape with no goal chosen: closes, the goal
// stays unset (Start Listening asks again before the mic starts).
// onTouch() — somebody is at work in the sheet: a press, a key or a choice.
// late — this sheet took the place of an untouched first-visit one, because
// the saved goal came late (utils/savedGoal.js; App gives it a new key).
export function DirectionPrompt({ initial, onConfirm, onDismiss, onTouch, late = false, variant = "first", layout = "meters" }) {
  // App mounts this anew when the saved goal comes, so `initial` is final here.
  const [choice, setChoice] = useState(initial ?? null);
  const [expanded, setExpanded] = useState(false);
  const formRef = useRef(null);
  const isReturn = variant === "return" && initial != null;
  // Keyboard start point: the primary button when a goal is preselected
  // (one key/tap to confirm), otherwise the question itself — Tab then
  // reaches the first option. Focusing the first option drew its ring on a
  // first visit, which read as a preselected answer (2026-10-19 review
  // S-4c).
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const target = initial != null
      ? form.querySelector('button[type="submit"]')
      : form.querySelector("#direction-title");
    focusInSheet(target, isReturn ? form : form.parentElement, form.firstElementChild);
  }, [initial, isReturn]);

  // "Change goal" unmounts itself: keep keyboard focus in the list (on the
  // chosen goal) instead of losing it to the page.
  useEffect(() => {
    const form = formRef.current;
    if (expanded && form) focusInSheet(form.querySelector("input[type=radio]:checked"), form, form.firstElementChild);
  }, [expanded]);

  useEffect(() => {
    if (!onTouch) return undefined;
    const kinds = ["pointerdown", "keydown", "click"]; // click: a screen reader's choice
    const touch = (e) => { if (!["Alt", "AltGraph", "Control", "Meta", "Shift"].includes(e.key)) onTouch(); }; // alone they do nothing here (Alt+Tab to another window)
    for (const k of kinds) window.addEventListener(k, touch, true);
    return () => { for (const k of kinds) window.removeEventListener(k, touch, true); };
  }, [onTouch]);
  // A press that was on its way to the sheet before must not start the microphone.
  const [settled, setSettled] = useState(!late);
  useEffect(() => {
    if (settled) return undefined;
    const id = setTimeout(() => setSettled(true), LATE_SETTLE_MS);
    return () => clearTimeout(id);
  }, [settled]);

  const choiceRef = useRef(choice);
  useEffect(() => { choiceRef.current = choice; }, [choice]);
  const notNowRef = useRef(null);
  useEffect(() => {
    notNowRef.current = () => {
      if (choiceRef.current != null) onConfirm(choiceRef.current, { start: false });
      else onDismiss?.();
    };
  }, [onConfirm, onDismiss]);
  // Escape = "Not now".
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      notNowRef.current?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    if (choice != null && settled) onConfirm(choice, { start: true });
  };

  if (isReturn) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/60"
        role="dialog"
        aria-modal="true"
        aria-labelledby="direction-title"
        aria-describedby="direction-desc"
        data-dialog="direction"
        data-variant="return"
      >
        <form
          ref={formRef}
          onSubmit={submit}
          className="w-full max-w-lg max-h-full sm:max-h-[calc(100%-1.5rem)] overflow-y-auto bg-neutral-900 border border-neutral-700 border-b-0 sm:border-b sm:mb-6 rounded-t-2xl sm:rounded-2xl px-5 pt-5 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl"
        >
          <p className="text-sm text-neutral-400">Welcome back</p>
          <h2 id="direction-title" tabIndex={-1} className="text-xl font-medium text-white mt-1 outline-none">
            Same goal as last time?
          </h2>
          <p id="direction-desc" className="text-sm text-neutral-400 mt-1 mb-4">
            It sets your pitch target for this visit.
          </p>
          <DirectionOptions
            value={choice}
            onChange={setChoice}
            only={expanded ? null : [initial]}
            badgeFor={initial}
            badge="Last time"
          />
          {!expanded && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-expanded="false"
              className="mt-2 min-h-11 inline-flex items-center gap-1.5 px-1 text-sm font-medium text-purple-300 hover:text-purple-200 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300"
              data-change-goal
            >
              Change goal
              <svg viewBox="0 0 12 12" className="w-3 h-3" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
            </button>
          )}
          <button type="submit" disabled={choice == null} className={`${PRIMARY_BUTTON} mt-4`} data-start-listening>
            Start practicing
          </button>
          <button type="button" onClick={() => notNowRef.current?.()} className={`${LINK_BUTTON} mt-2`} data-not-now>
            Not now — browse without the mic
          </button>
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-400 text-center mt-1">
            <LockIcon className="w-3 h-3 flex-shrink-0" />
            Start turns on the microphone. Everything stays on this device.
          </p>
        </form>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center-safe justify-center bg-neutral-950/95 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="direction-title"
      aria-describedby="welcome-desc"
      data-dialog="direction"
      data-variant="first"
    >
      <form ref={formRef} onSubmit={submit} className="w-full max-w-md px-5 py-6 sheetlow:py-3 sheettight:py-2">
        <div className="text-center">
          <img src={`${import.meta.env.BASE_URL}Syrinx.svg`} alt="" className="w-10 h-10 mx-auto" />
          <p className="text-2xl font-medium text-white mt-2 sheetlow:mt-1">Syrinx</p>
          <p id="welcome-desc" className="text-[15px] text-neutral-300 mt-1 leading-snug">
            Live feedback on your pitch and resonance while you speak.
          </p>
        </div>
        <p className="flex items-start gap-2.5 mt-4 sheetlow:mt-3 sheettight:mt-2 rounded-xl border border-neutral-800 bg-neutral-900 px-3.5 py-2.5 sheetlower:py-1.5 text-[13px] text-neutral-300 leading-snug" data-privacy-line>
          <LockIcon className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-neutral-400" />
          <span>Everything runs on this device. No account, nothing uploaded. Saving audio stays off unless you turn it on.</span>
        </p>
        <div className="mt-4 sheetlow:mt-2.5 sheettight:mt-1.5">
          <CueStripPreview layout={layout} />
        </div>
        <h2 id="direction-title" tabIndex={-1} className="text-lg font-medium text-white mt-5 sheetlow:mt-3 sheettight:mt-2 outline-none">
          What are you trying to sound like?
        </h2>
        <p className="text-[13px] text-neutral-400 mt-1 mb-3 sheetlow:mb-2 sheettight:mb-1.5">
          Sets your target range. You can change it any time in Settings.
        </p>
        <DirectionOptions value={choice} onChange={setChoice} tight />
        <button type="submit" disabled={choice == null} className={`${PRIMARY_BUTTON} mt-5 sheetlow:mt-3 sheettight:mt-2`} data-start-listening>
          Start — allow the microphone
        </button>
        <button type="button" onClick={() => notNowRef.current?.()} className={`${LINK_BUTTON} mt-2 sheetlow:mt-1`} data-not-now>
          Not now — look around first
        </button>
        <p className="text-[11px] text-neutral-400 text-center mt-1">Your browser will ask for microphone access next.</p>
      </form>
    </div>
  );
}
