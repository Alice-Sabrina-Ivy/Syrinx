// MicNotice.jsx — "quiet sounds are being cut out": something between the
// microphone and Syrinx removes noise and takes the soft parts of a voice with
// it (micCut, the capture check's answer). MicNotice stands in the page's
// header, on every tab, in the place of the title and as tall as it, so
// nothing moves when it comes or goes; MicHelp is the sheet behind its button.
// It only warns: no reading, colour or word changes with it.
//
// The steps are the makers' own; where each was read:
// measurements/line-meter-layout-2026-12-21.md §"The microphone notice".

import { SideSheet } from "./SideSheet";
import { systemOf } from "../utils/system";

export function MicNotice({ buttonRef, onHelp }) {
  return (
    <div className="max-lg:mr-10 lg:mx-auto lg:w-fit lg:max-w-[calc(100%-6rem)] h-[50px] flex items-center justify-center gap-2.5 min-[400px]:gap-3 rounded-xl border border-amber-400/45 bg-amber-400/[0.07] pl-3 pr-1 lg:px-4 text-left" data-mic-notice="">
      <span aria-hidden="true" className="shrink-0 text-amber-300 text-[15px] leading-none">⚠</span>
      <span className="min-w-0 text-[13px] leading-tight text-amber-100">
        <span className="lg:hidden">Quiet sounds are being cut out</span>
        <span className="max-lg:hidden">Something is cutting quiet sounds out before they reach Syrinx. Pitch and resonance can be off, most of all for a deep voice.</span>
      </span>
      <button
        ref={buttonRef}
        type="button"
        onClick={onHelp}
        data-mic-help=""
        className="relative shrink-0 h-10 px-3 rounded-lg border border-amber-600 text-[13px] font-semibold text-amber-100 whitespace-nowrap hover:bg-amber-400/10 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300 before:absolute before:-inset-y-1 before:inset-x-0 before:content-['']"
      >
        How to fix
      </button>
    </div>
  );
}

const Path = ({ children }) => <b className="font-semibold text-neutral-100">{children}</b>;
const SYSTEMS = [
  {
    id: "windows",
    name: "Windows",
    steps: <>
      <Path>Settings › System › Sound</Path>, under Input choose your microphone, then set <Path>Audio enhancements</Path> to <Path>Off</Path>.
      <span className="block mt-1 text-neutral-400">
        Not there? Open Additional device properties. On the Enhancements tab disable all of them, or on the Advanced tab clear “Enable audio enhancements”.
      </span>
    </>,
  },
  {
    id: "mac",
    name: "Mac",
    steps: <>While Syrinx is listening, click the video symbol in the menu bar, then <Path>Mic Mode › Standard</Path>, not Voice Isolation.</>,
  },
  {
    id: "ios",
    name: "iPhone and iPad",
    steps: <>While Syrinx is listening, open Control Center, tap the browser’s controls at the top and choose <Path>Standard</Path> under Mic Mode.</>,
  },
];
const DEVICES = [
  {
    id: "headset",
    name: "Headset",
    steps: <>
      Many headsets remove noise themselves. Look for a noise button on the headset or a noise setting in its app, and turn it off.
      <span className="block mt-1 text-neutral-400">
        Audeze Maxwell 2: the noise button (AINR) on the left ear cup steps through Low, High and Off; stop at Off. Logitech headsets that have it: G HUB › Microphone › Device settings › Noise reduction.
      </span>
    </>,
  },
  {
    id: "webcam",
    name: "Webcam and call software",
    steps: <>
      Turn noise removal off in the webcam’s or microphone’s own app. If your browser listens to a microphone that such an app made, choose the real one instead.
      <span className="block mt-1 text-neutral-400">With NVIDIA Broadcast the made one is called “Microphone (NVIDIA Broadcast)”.</span>
    </>,
  },
];

const Card = ({ id, name, steps, hint = null }) => (
  <section className="rounded-xl border border-neutral-700 bg-neutral-800/40 px-3.5 py-3" data-mic-help-card={id}>
    <h3 className="text-sm font-semibold text-neutral-100">{name}{hint && <span className="font-normal text-neutral-400"> · {hint}</span>}</h3>
    <p className="mt-1 text-[13px] leading-relaxed text-neutral-300">{steps}</p>
  </section>
);

export function MicHelp({ cut, onClose }) {
  const here = systemOf();
  const mine = SYSTEMS.filter((s) => s.id === here), others = SYSTEMS.filter((s) => s.id !== here);
  return (
    <SideSheet name="mic-help" title="When quiet sounds are cut out" closeLabel="Close" onClose={onClose}>
      <p className="mt-4 text-sm leading-relaxed text-neutral-300">
        Something between your microphone and Syrinx removes noise by turning quiet sounds into silence. That is made for calls. It
        takes soft and deep parts of a voice with it, so pitch and resonance can be wrong. Syrinx asks your browser not to do this;
        here are the other places where it can be on.
      </p>
      {/* The answer to a change shows here, while the sheet is open (so the
          title above is one that stays true). */}
      <p role="status" data-mic-help-state={cut ? "cut" : "whole"}
        className={`mt-3 min-h-14 flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-[13px] leading-snug ${cut ? "border-amber-400/40 text-amber-100" : "border-green-400/40 text-green-200"}`}>
        <span aria-hidden="true" className={`shrink-0 w-2 h-2 rounded-full ${cut ? "bg-amber-300" : "bg-green-400"}`} />
        {cut
          ? "Still being cut out. After a change, keep talking and pausing for about 20 seconds; this note goes by itself."
          : "Not cut out any more, as far as Syrinx can hear."}
      </p>
      <div className="mt-3 space-y-2.5">
        {mine.map((s) => <Card key={s.id} {...s} hint="your system" />)}
        {DEVICES.map((s) => <Card key={s.id} {...s} />)}
        <details>
          <summary className="min-h-11 flex items-center text-[13px] text-neutral-300 underline underline-offset-2 cursor-pointer hover:text-neutral-100">
            {mine.length ? "Other systems" : "Windows, Mac, iPhone and iPad"}
          </summary>
          <div className="space-y-2.5">{others.map((s) => <Card key={s.id} {...s} />)}</div>
        </details>
      </div>
    </SideSheet>
  );
}
