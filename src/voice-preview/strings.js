// strings.js — every word of the Voice Shaper tab. No verdict, no score, no praise, and no word for a kind of voice: "higher", "darker", never what that is. But "more
// masculine" and "more feminine" where the big slider is named (user decision 2026-12-30): never without "more", never "much more", and no number on it.
// (App.jsx carries `tab`, `loading` and `loadError` itself: they are needed before this file is there. tests/voice-preview/strings-test.js holds them together.)

/** How large a change is: "a little" under 3 semitones (stOf() in sliders.js; no word of them on the screen) or 12 %, "much" from 6 or 16 on. */
const size = (v, little, much) => (v < little ? "a little " : v < much ? "" : "much ");
export const pitchWords = (st) => (st === 0 ? "" : size(Math.abs(st), 3, 6) + (st > 0 ? "higher" : "lower"));
export const soundWords = (pct) => (pct === 0 ? "" : size(Math.abs(pct), 12, 16) + (pct > 0 ? "brighter" : "darker"));

/** A step of the resonance slider in the middle of a sentence that is read out. */
const stepSaid = (k) => (k === 0 ? "as you said it" : `${Math.abs(k)} ${k > 0 ? "brighter" : "darker"}`);

export const S = {
  tab: "Voice Shaper",
  loading: "Loading Voice Shaper…",
  loadError: "Voice Shaper could not load. Reload the page to try again.",

  // the first screen: heading and line, by what has just happened (session.js `why`)
  say: {
    first: { heading: "Hear your voice, changed", line: "An experiment: say one sentence, then hear it more feminine or more masculine." },
    unheard: { heading: "I didn’t hear a voice", line: "Is the right microphone on? Say the sentence again." },
    later: { heading: "No hurry", line: "I have stopped listening. Press when you are ready to read it." },
    little: { heading: "That was too little", line: "Say a whole sentence, please." },
    whisper: { heading: "That was too little", line: "Say a whole sentence, please. Speak, don’t whisper." }, // no pitch in it at all
    lost: { heading: "The microphone went off", line: "Say the sentence again, please." },
    broke: { heading: "That did not work", line: "Say the sentence again, please." },
    // the microphone did not start
    blocked: { heading: "The microphone is blocked", line: "Allow it for this site in your browser, then press again." },
    none: { heading: "No microphone found", line: "Plug one in, then press again." },
    busy: { heading: "The microphone is in use", line: "Another program has it. Close that one, then press again." },
    nostart: { heading: "The microphone did not start", line: "Press again, or reload the page." },
  },
  read: "Read this, or say anything, in any language:",
  start: "Say a sentence",
  turn: "Your turn", listening: "I am listening", byKey: "Then press Done", quiet: "I don’t hear you yet", short: "A whole sentence, please", stopsIn: (s) => `Stops in ${s} s`, done: "Done", moment: "One moment",
  stays: "Nothing leaves this device.", micGoesOn: "This turns the microphone on. Nothing leaves this device.", back: "Back to my last sentence",

  // the second screen
  result: "Now change it",
  line: {
    hint: "Press “More masculine” or “More feminine” a few times.",
    computer: "Made by the computer. Practice will sound different.",
    lowest: "This is as low as the computer can go.", highest: "This is as high as the computer can go.",
    little: "This is only a small change. The small sliders can go further.", none: "There is no more on this side. The small sliders can go further.",
    all: "There is no more on this side.", further: "The slider is at its end. The button can go further.",
    session: "A session is being recorded. Nothing plays here until you stop it below.",
    silent: "No sound comes out. Is it on silent, or are you in a call?",
    failed: "The changed sound could not be made. Are you online? Press again to try.",
    works: "Less noise: working on it…", cleaned: "Less noise: done, for both sounds.", unclean: "Less noise did not work now.",
    file: "Look for the file in your downloads.", unsaved: "That could not be saved.",
  },
  reset: "Reset", resetSaid: "Reset: as you said it",
  masculine: "More masculine", feminine: "More feminine", big: "More masculine or more feminine",
  pitch: "Pitch", lower: "Lower", higher: "Higher",
  resonance: "Resonance", darker: "Darker", brighter: "Brighter",
  you: "You", from: (hz) => `${hz} →`, hz: (hz) => `${hz} Hz`,
  goal: "your goal", fits: "fits your goal", past: "past your goal", goalSaid: ({ low, high }) => `Your goal: ${low} to ${high} hertz.`, soundGoalSaid: ({ low, high }, of) => `Your goal: from ${stepSaid(Math.max(-of, Math.ceil(low)))} to ${stepSaid(Math.min(of, Math.floor(high)))}, of ${of}.`,
  same: "As you said it", changed: "Changed", making: "Making it…", play: (what) => `Play: ${what}`, stop: (what) => `Stop: ${what}`,
  again: "New sentence", more: "More",

  // the sheet
  save: "Save as a file", saveChanged: "The changed sound", saveSame: "The sound as you said it",
  less: "Less noise", lessLine: { off: "The first time, this downloads 8 MB.", works: "Working on it…", on: "It can make a soft voice duller.", failed: "That did not work now." },
  how: "How it works",
  howItWorks: [
    "Pitch is how high or low a voice is. Resonance is how dark or bright it sounds at the same pitch.",
    "Each big button moves both toward that side’s usual range. The small ones move one at a time.",
    "The green frame is your goal: where most women’s voices lie, or most men’s. For resonance it comes from one sentence, so it may be a little off. A goal in between has none there.",
    "This is your own recording, changed by the computer. It is not how you will sound after practice.",
    "A quiet room gives a cleaner sound. Another voice in it moves the frames.",
    "Your sentence stays on this device. It is gone when you say a new one, delete it, or close the page.",
  ],
  remove: "Delete this sentence", close: "Close",
};

/** What a screen reader says of the big slider: "more feminine, 8 of 10: 182 hertz, a little brighter"; m: its place, of so many to a side; changed: is anything changed at all? */
export const bigSaid = ({ m, of, hz, pct, changed }) => (m === 0 && !changed ? "as you said it" : `${m === 0 ? "in the middle" : `${m > 0 ? "more feminine" : "more masculine"}, ${Math.abs(m)} of ${of}`}: ${hz} hertz${pct ? `, ${soundWords(pct)}` : ""}`);
const andGoal = (stands) => (stands ? `, ${S[stands]}` : "");
/** And of the pitch slider: "217 hertz, higher, fits your goal. You: 172"; st: how far that is (stOf()); stands: "fits", "past" or "" (sliders.js standing()); short: what it says after a press on "Higher". */
export const pitchSaid = ({ you, hz, st, stands = "", short = false }) => (st === 0 ? `${you} hertz, as you said it${andGoal(stands)}` : `${hz} hertz, ${pitchWords(st)}${andGoal(stands)}${short ? "" : `. You: ${you}`}`);
/** And of the resonance: with the step, so that every step sounds different. */
export const soundSaid = ({ pct, k, of, stands = "" }) => (k === 0 ? "as you said it" : `${soundWords(pct)}, ${Math.abs(k)} of ${of}`) + andGoal(stands);

/** "syrinx-voice-shaper-162hz-resonance+9.wav"; set null: "syrinx-voice-shaper-as-you-said-it-less-noise.wav" */
export const fileName = (set, less = false) => `syrinx-voice-shaper-${set ? `${set.hz}hz-resonance${set.pct > 0 ? "+" : ""}${set.pct}` : "as-you-said-it"}${less ? "-less-noise" : ""}.wav`;
