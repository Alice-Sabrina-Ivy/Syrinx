// text.js — every word of Training (tests/training/shell-test.js: no other file of src/training/ has one). Rules for the words: docs/training.md.
// A value is a string, a function of a finding's numbers, or by() where the goals differ. Without a goal: as "Just exploring".
import { directionLabel } from "../utils/trainingDirection.js";

/** The words App.jsx needs before this chunk is there; it holds copies. */
export const APP = Object.freeze({ tab: "Training", loading: "Loading training…", loadError: "Training could not load. Reload the page to try again." });

const BY = Symbol("by goal");
const by = (feminine, masculine, androgynous, exploring) => ({ [BY]: true, feminine, masculine, androgynous, exploring });

/** What is the same on every screen. */
export const SHELL = Object.freeze({
  close: "Close training", tight: "Feels tight?", progress: (at, of) => `Part ${at} of ${of}`,
  back: "Back", next: "Go on", done: "Done", play: (what) => `Play: ${what}`, stop: (what) => `Stop: ${what}`,
  yourTurn: "Your turn", listen: "Listen", listening: "I’m listening", goesOn: "Then it goes on by itself.",
  micOff: "Your microphone is off", micOffLine: "Nothing you did here is lost.", micOn: "Turn the microphone on",
  resting: "resting",
});

/** "I'll be home …": the sentence of the first visit */
export const SENTENCE = "I’ll be home around six, so let’s cook something nice.";

/** One entry a screen: heading, line, then whatever that screen needs. */
export const PARTS = Object.freeze({
  start: {
    heading: "From the voice you have to the voice you want", line: "Say something. Hear what changed. Try one thing.",
    card: "Hear yourself one step further", start: "Start", privacy: "Nothing you say leaves this device.",
    goal: "Going for:", change: "Change", second: "I already have a second voice", soft: "Someone could hear me right now",
    honest: "No study has tested a page like this without a teacher.",
  },
  talk: { heading: "What did you do today?", line: "Talk for 20 seconds in your normal voice. Don’t try anything yet." },
  sentence: { heading: "Say this sentence", line: "In your normal voice." },
  which: {
    heading: "Which one would you like to sound like?", line: "This is you, changed by the computer.", same: "As you said it", none: "None of these",
    rows: { little: "A little", more: "More", lot: "A lot", higher: "Higher", lower: "Lower", brighter: "Brighter", darker: "Darker", both: "Some of both", one: "One", two: "Two", three: "Three", four: "Four" },
  },
  mouth: { heading: "One feeling for the mouth", line: "Start the sentence from there." },
  tries: { heading: "Now you", line: "Listen first. Then say it like that." },
  feel: { heading: "Did that feel easy?", line: "It should not feel tight." },
  came: { heading: "What came along", line: "Hear them one after the other." },
  own: { heading: by("What will you do tomorrow?", "What will you do tomorrow?", "What will you do tomorrow?", "What will you do tomorrow?"), line: "As near to that voice as you like. It may slip. That is what practice is for." },
  end: { heading: "How is your throat?", line: "Then you are done for today." },
  voices: { heading: "Your two voices", line: "Say the sentence in your everyday voice, then in the other one." },
  apart: { heading: "How far apart they are", line: "Hear them one after the other." },
  rest: { heading: "Stop here for a moment", line: "A voice should not hurt or feel tight.", again: "It is easy again", stop: "Stop for today" },
});

/** Placeholders until the screens stand: one sentence for each key of judge.js. */
export const FINDINGS = Object.freeze({
  usualVoice: { heard: ({ hz }) => `Your voice today is around ${hz} Hz. Nothing about that is good or bad.`, little: "I heard too little of your voice for a number." },
  afterTry: { fine: "", louder: "That was louder, or you came nearer. As softly as before?", far: "That was further than the one you heard. Less is enough.", unheard: "I didn’t hear you.", unread: "I can’t read this one." },
  compareSentence: {
    came: "Your pitch came along.", stayed: "Your pitch stayed near your usual voice.", other: "Your pitch went the other way.", beyond: "Your pitch went further than the one you heard.",
    louder: "That was louder, or you came nearer. As softly as before?", unread: "I can’t read this one.", nopitch: "", unsure: "Your pitch moved a little. I can’t tell more than that.",
  },
  compareVoices: { apart: ({ st }) => `They are about ${st} semitones apart in pitch.`, close: "In pitch they are close together.", unread: "I can’t read this one." },
  ownWords: { stayed: "You stayed near your other voice.", back: "Here it went back. Tap to hear it.", unread: "I can’t read this one." },
});

const plain = (v, goal) => (v?.[BY] ? v[goal] ?? v.exploring : v);
/** The words of one screen for a goal. */
export const wordsOf = (part, goal) => Object.fromEntries(Object.entries(PARTS[part]).map(([k, v]) => [k, plain(v, goal)]));
/** The sentence for a finding of judge.js; "" where nothing is to be said. */
export function sayFinding(fn, { key, numbers }, goal) {
  const s = plain(FINDINGS[fn][key], goal);
  return typeof s === "function" ? s(numbers) : s;
}
/** "more feminine", as after "Going for:" */
export const goalWords = (goal) => { const s = directionLabel(goal) ?? directionLabel("exploring"); return s[0].toLowerCase() + s.slice(1); };
