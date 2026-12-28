// text.js — every word of Training (tests/training/shell-test.js: no other file of src/training/ has one; words-test.js counts them on every screen). Rules for
// the words: docs/training.md. A value is a string, a function, or by() where the goals differ. Without a goal: as "Just exploring".
import { directionLabel } from "../utils/trainingDirection.js";

/** The words App.jsx needs before this chunk is there; it holds copies. */
export const APP = Object.freeze({ tab: "Training", loading: "Loading Training…", loadError: "Training could not load. Reload the page to try again." });

const BY = Symbol("by goal");
const by = (feminine, masculine, androgynous, exploring) => ({ [BY]: true, feminine, masculine, androgynous, exploring });

/** What is the same on every screen. */
export const SHELL = Object.freeze({
  close: "Close training", tight: "Tight or stuck?", progress: (at, of) => `Part ${at} of ${of}`,
  back: "Back", next: "Go on", done: "Done", play: (what) => `Play: ${what}`, stop: (what) => `Stop: ${what}`, playNow: "Play", tryAgain: "Try again",
  yourTurn: "Your turn", listen: "Listen", breathe: "Breathe in", moment: "One moment", stopped: "I stopped listening", listening: "I’m listening",
  aloud: "Read it out loud", softly: "Softly, but no whisper", easily: "It should feel easy", thenYou: "Then it is your turn", tapFirst: "Plays when you tap", noLook: "You don’t have to look here",
  // nobody was heard yet, or not all of it; no sound came out of the page
  notYet: "I don’t hear you yet. Is the right microphone on?", yourTurnNow: "It is your turn now. The sentence, please.", part: "That was only a part. The whole sentence, please.",
  silent: "No sound comes out. Is the sound on, or a call open?", without: "Go on without",
  left: (s) => (s === 1 ? "1 more second" : `${s} more seconds`), tries: (n, of) => `Try ${n} of ${of}`, once: (n, of) => `${n} of ${of}`,
  hz: (hz) => `${hz} Hz`, unit: "Hz", seconds: (s) => `${s} s`, from: (s) => `Playing from second ${s}`,
  micOff: "Your microphone is off", micOffLine: "Training needs it to hear you. You go on where you were.", micOn: "Turn the microphone on",
});

/** The sentence of the first visit, and as much of it as is left when it felt tight. */
export const SENTENCE = "I’ll be home around six, so let’s cook something nice.";
export const FIRST_WORDS = "I’ll be home around six.";

/** -1.5 -> "1½" */
const halves = (st) => { const v = Math.abs(st), whole = Math.floor(v); return v % 1 ? `${whole || ""}½` : `${whole}`; };

/** What a changed voice is, in words: { st, pct } -> "slightly higher and brighter" */
export function changeWords({ st, pct }) {
  const size = (v, little, much) => (v < little ? "slightly " : v < much ? "" : "much ");
  const pitch = Math.abs(st) < 0.5 ? "" : size(Math.abs(st), 3, 6) + (st > 0 ? "higher" : "lower"), sound = Math.abs(pct) < 3 ? "" : size(Math.abs(pct), 12, 16) + (pct > 0 ? "brighter" : "darker");
  if (!pitch || !sound) return pitch ? `${pitch}, same brightness` : sound ? `${sound}, same pitch` : "as you said it";
  const [first, then] = pct < 0 && st < 0 ? [sound, pitch] : [pitch, sound], bare = then.split(" ").at(-1); // darker comes before lower: the mouth does it
  return first.split(" ").slice(0, -1).join() === then.split(" ").slice(0, -1).join() ? `${first} and ${bare}` : `${first}, ${then}`;
}

// The picture shows the whole vowel; a sentence keeps only a little of it. words: what stands in the picture (ui/mouth.js). It never says to pull the tongue back.
const EE = {
  changed: "Brighter", say: "Say “ee”, as in “see”.", feel: "Feel the sides of your tongue touch your upper back teeth.", then: "Keep a little of that through the whole sentence.", ask: "Is “Last try” brighter than “Before”?",
  words: { tongue: "Tongue", front: "From the front", touch: "upper back teeth", relaxed: "relaxed" },
  alt: "Side view of a mouth saying “ee”. The whole tongue is further forward and higher than relaxed. Seen from the front, the sides of the tongue touch the upper back teeth and the middle stays open.",
};
const OH = {
  changed: "Darker", say: "Say “oh”, as in “home”.", feel: "Feel your lips come forward and your jaw hang loose.", then: "Keep a little of that through the whole sentence.", ask: "Is “Last try” darker than “Before”?",
  words: { tongue: "Tongue", lips: "Lips forward", jaw: "Jaw hangs loose", relaxed: "relaxed" },
  alt: "Side view of a mouth saying “oh”. The lips are round and come forward, and the jaw hangs a little lower than relaxed. The tongue lies further back.",
};

const MINE = "Set by you";
const BETWEEN = [["For voices in between there is one small study, with four people and a teacher. Reading aloud, each moved the way they wanted; in talking, three did. Two of the four were happier with their voice afterwards.", "Chadwick and others 2023"]];

/** One entry a screen: heading, line, then whatever that screen needs. */
export const PARTS = Object.freeze({
  start: {
    heading: "Hear your own voice, changed. Then copy it.",
    line: by("Say one sentence. Hear it brighter and a little higher. Then say it like that.", "Say one sentence. Hear it darker, at your own pitch. Then say it like that.",
      "Say one sentence. Hear it a little changed. Pick a change and copy it.", "Say one sentence. Hear it changed in four ways. Copy one, if you like."),
    minutes: "A few minutes", start: "Start", privacy: "Nothing leaves this device.", goal: "Goal:", change: "Change",
    second: "I already have a trained voice", soft: "Someone could hear me right now", softOn: "Use a soft voice, not a whisper. Microphone close, headphones in. Nothing plays until you tap.",
    honest: "No study has shown yet that this works without a teacher.", more: "More",
  },
  sure: {
    heading: "How sure is this?", line: "Some of it was tested. Some is only common practice.",
    // says: what was found; from: who found it. Each checked against the paper's abstract; Mills, and the semitones of Södersten, against the full text (2026-12-27).
    items: by(
      [["With a teacher, voices change: 74 people came up 3 to 5 semitones on average in 8 to 12 lessons. Three months later a part of that was gone.", "Södersten, Oates and others 2024"],
        ["Ten people practiced spread lips and a tongue further forward, five times. Most were then heard as more feminine. There was no group to compare with.", "Carew, Dacakis, Oates 2007"]],
      [["Ten trans men took two workshops. The five without testosterone came down by half a semitone to one and a half.", "Mills, Stoneham, Davies 2019"],
        ["On testosterone, pitch comes down by itself: 125 Hz on average after a year, very different from person to person.", "Nygren and others 2016"],
        ["In one study about eight cis women rounded their lips every day for four weeks, with a teacher. Their speaking pitch came down, as it did with two other exercises. How dark a voice sounds was not measured.", "Myers, Mathy, Roy 2022"]],
      BETWEEN, BETWEEN,
    ),
    own: ["People copy recordings of their own singing better than those of others. Nobody has tested that with a changed speaking voice.", "Pfordresher, Mantell 2014"],
    practice: "Starting from “ee” or “oh”, sliding over a crack, asking about your throat, showing nothing while you speak: common teaching practice, or our own idea. Not tested.",
    nobody: "No voice teacher has read these texts yet.", close: "Close",
  },
  talk: {
    heading: "What did you do yesterday?", line: "Talk for 20 seconds in your everyday voice. Pauses are fine.", caption: "This is your pitch: how high or low your voice is.",
    after: "Nothing about that is good or bad. It is where you start.", afterCaption: "Your pitch while you talked. Up is higher.", again: "Once more", little: "I need about ten seconds of it. A creaky or very soft voice, or noise, can hide some. You can go on without a number, too.",
  },
  // apart: measured (measurements/training-pitch-line-2026-12-28.md, 2)
  sentence: { line: "Now one sentence, the same way.", second: "Once more, the same way.", apart: "Those two came out far apart in pitch. Once more, in your everyday voice.", after: "I have both.", afterThird: "I have what I need.", again: "Say it again", lost: "I still don’t hear you. Is the right microphone on?" },
  which: {
    heading: by("Which one would you like to sound like?", "Which one would you like to sound like?", "Which one would you like to sound like?", "Which one would you like to hear again?"),
    aloud: by("This is you, changed by the computer. It plays out loud. Headphones?", "This is you, changed by the computer. It plays out loud. Headphones?", "This is you, changed by the computer. It plays out loud. Headphones?", "All four are you, changed by the computer. There is no right one. Headphones?"), same: "As you said it", sameHz: (hz) => `this sentence, ${hz} Hz`,
    rows: { little: "A little", more: "More", lot: "A lot", higher: "Higher", lower: "Lower", brighter: "Brighter", darker: "Darker", both: "Both", one: "One", two: "Two", three: "Three", four: "Four", mine: MINE },
    only: { higher: "same brightness", lower: "same brightness", brighter: "same pitch", darker: "same pitch" },
    heard: (n) => (n === 0 ? "not heard yet" : n === 1 ? "heard once" : n === 2 ? "heard twice" : `heard ${n} times`), making: "Making it…",
    buzz: by("This is you, changed by the computer. That can add a little buzz.", "This is you, changed by the computer. That can add a little buzz.", "This is you, changed by the computer. That can add a little buzz.", "All four are you, changed by the computer, which can add a little buzz. There is no right one."),
    pick: by("I want to sound like this", "I want to sound like this", "I want to sound like this", "Try this one"), none: "None of these", set: "Set it myself",
    shortHeading: "That was too little to change", shortLine: "I need about two seconds of clear voice. A creaky or very soft voice, or noise, can hide some.", shortGo: "Say the sentence again",
    cantHeading: "This browser can’t change your voice", cantLine: "You can still practice with your own words.",
  },
  set: {
    heading: "Set it yourself", line: "Move one, then listen.", pitch: "Pitch", sound: "Resonance", ends: { pitch: ["lower", "higher"], sound: ["darker", "brighter"] },
    pitchIs: (v) => (v === 0 ? "as it is" : `${Math.abs(v)} semitone${Math.abs(v) === 1 ? "" : "s"} ${v > 0 ? "higher" : "lower"}`), soundIs: (v) => (v === 0 ? "as it is" : `${Math.abs(v)} % ${v > 0 ? "brighter" : "darker"}`),
    hear: "Hear it", others: "Back", use: "Take this one",
  },
  mouth: {
    // and: the pitch comes along later, in the tries
    heading: { ee: { and: "First, only brighter", only: "Brighter, at your own pitch" }, oh: { and: "First, only darker", only: "Darker, at your own pitch" } }, today: (name) => `${name === MINE ? "You set it yourself." : `You chose “${name}”.`} Today: the first step there.`,
    ee: EE, oh: OH, before: "Before", go: "Try it", again: "Show the movement again", was: (name, change) => `${name} was ${change}.`,
  },
  tries: {
    // the line under the sentence: for the first try, then for the second and the third unless there is a hint
    first: by((c) => `Like the one you hear: ${c}.`, (c) => `Like the one you hear: ${c}. Don’t push your voice down.`, (c) => `Like the one you hear: ${c}.`, () => "Like the one you hear, or as near as you like."),
    second: { ee: "Start with the “ee” again.", oh: by("Start with the “oh” again.", "Start with the “oh” again. Jaw loose.", "Start with the “oh” again.", "Start with the “oh” again."), up: "A little higher, no louder.", down: "A little lower. Don’t push your voice down." },
    third: by("Once more, no louder.", "Once more. Slow and loose is fine.", "Once more, no louder.", "Once more, any way you like."), all: "I have all three.",
  },
  feel: { heading: "Did that feel easy?", line: "Strange is fine. Tight is when it presses, scratches or squeezes in your throat.", easy: "Easy", tight: "Tight" },
  came: {
    usual: "Before", example: "Example", try: "Last try", usualMark: "before", exampleMark: "example", tryMark: "you",
    // measured: one sentence in five lies more than 2 semitones from the next by itself (measurements/training-first-visit-2026-12-27.md)
    line: { moved: "One try can land there by chance. Hear them one after the other.", same: "In pitch “Before” and “Last try” lie close together. Hear them one after the other.", beyond: "The example moved less. Half as far is enough.",
      louder: "A louder voice goes up by itself. I can only compare it when it is as soft as before.", unread: "A creaky voice or noise leaves gaps. Your ears can still compare.", nopitch: "This is about the sound, not the pitch. Here your ears are the judge." },
    // without a pitch to copy: the three sounds are the screen
    rows: { usual: (hz) => `your everyday voice${hz ? `, ${hz} Hz` : ""}`, try: (hz) => `you, just now${hz ? `, ${hz} Hz` : ""}` },
    answers: { yes: "Yes, a bit", not: "Not yet", cant: "Can’t tell" },
    reply: { yes: { ee: "Then take that “ee” into your own words.", oh: "Then take that “oh” into your own words." }, not: { ee: "Three more, from “ee” each time?", oh: "Three more, from “oh” each time?" }, enough: "Then leave it there for today.", cant: "Play “Before”, then “Last try” right after." },
    more: "Three more",
  },
  own: {
    heading: "What will you do tomorrow?",
    line: by("Talk for 20 seconds, as near to the example as is easy. If you lose it, keep talking.", "Talk for 20 seconds, with that loose jaw. If you lose it, keep talking.", "Talk for 20 seconds, as near to the example as is easy. If you lose it, keep talking.", "Talk for 20 seconds, in the voice you tried or in your own. Change it, if you like."),
    free: "Talk for 20 seconds, in any voice you like. Change it while you talk.", second: "Talk for 20 seconds in your trained voice. If you lose it, keep talking.",
    after: "Your own words", find: by("Find one place that sounds like the example. Tap there to hear it.", "Find one place that sounds like the example. Tap there to hear it.", "Find one place that sounds like the example. Tap there to hear it.", "Find one place you like. Tap there to hear it."), findAny: "Find one place you like. Tap there to hear it.",
    talkMark: "first talk", stepMark: (st) => `${halves(st)} ${st > 0 ? "higher" : "lower"}`, loud: "How loud your voice was, moment by moment", everydayMark: "everyday", trainedMark: "trained", hear: "Hear it", again: "Once more", went: "went back", little: "I heard too little of your voice to draw it.",
  },
  end: {
    heading: "That’s it for today", ask: "How does your throat feel?", easy: "Easy", tired: "Tired", hurts: "It hurts", take: "One small thing for outside",
    ifTired: "Then leave it until tomorrow, or longer. Tired means enough.", ifHurts: "Then stop here. Wait until it feels normal again. Talk softly, don’t whisper.",
    outside: {
      ee: { task: "Once today, say one word in that voice:", word: "“Easy.”", why: "It starts with the “ee”." },
      oh: by({ task: "Once today, say one word in that voice:", word: "“Okay.”", why: "It starts with the “oh”." }, { task: "The next time you say this anyway, say it with that loose jaw:", word: "“Okay.”", why: "It starts with the “oh”." },
        { task: "Once today, say one word in that voice:", word: "“Okay.”", why: "It starts with the “oh”." }, { task: "Once today, say one word in that voice:", word: "“Okay.”", why: "It starts with the “oh”." }),
      hi: { task: "Once before you go to bed, to yourself, in that voice:", word: "“Hi.”", why: "One word is enough." },
      ear: { task: "Listen for one voice today that you like. What is it that you like?" },
      hello: { task: "Greet one person in your trained voice, where you feel safe:", word: "“Hello.”", why: "One word is enough." },
    },
    // the Dashboard's own memory (components/LastMinute.jsx) and a session know nothing of this tab
    gone: "Close drops these recordings. “Your last minute” on the Dashboard stays until you start again or close the page. A session you record stays, too.", close: "Close",
  },
  voices: { heading: "Your two voices", line: "First in your everyday voice.", second: "Now in the voice you trained. Take your time.", after: "I have both.", again: "Say them again" },
  apart: { a: "Everyday", b: "Trained", aMark: "everyday", bMark: "trained", line: { apart: "Hear them one after the other.", close: "Listen: is the difference in the sound?", unread: ({ aHz, bHz }) => `${aHz ? "The trained voice has" : bHz ? "Your everyday voice has" : "They have"} too many gaps for a number. A creaky voice does that. You can still hear both.` }, go: "Talk in the trained one" },
  rest: {
    heading: "Stop here for a moment", line: "A voice should not hurt or feel tight.", steps: ["Drink some water.", "Sigh once, out loud. Let the air fall out.", "Hum one soft “mmm”, wherever it is easy."],
    ask: "Is it easy again?", again: "Yes, go on", less: "Yes, only the first words", listen: "Yes, hear what changed", stop: "No, stop for today",
    doctor: "Hoarse for three weeks, or pain that comes back: see a doctor. Trouble breathing or swallowing, or blood when you cough: at once.",
    stuck: "It’s not my throat, I’m stuck",
    helps: [["It sounds fake", "Say it less carefully: bored, then annoyed."], ["I can’t get there", "Do less: only the first words, half as much."], ["My voice cracks", "That can happen while a voice is new, or on testosterone. Slide over it softly: one long “whoa”, from high to low."], ["You don’t hear me well", "Come nearer. Nobody else talking, no TV. A creaky or very soft voice leaves gaps."], ["I don’t like hearing myself", "Many people feel that. You only need the example. You can skip “Last try”."]],
  },
  leave: { heading: "Close and drop these recordings?", line: "After that they are gone.", close: "Close", stay: "Stay" },
});

/** The trained voice beside the everyday one. "Much" is as much as in changeWords. "Here": of these two sentences, for others of the same person can lie 3 semitones elsewhere. */
const trained = ({ aHz, bHz, st }) => `${st < 6 ? "Here your" : "Your"} trained voice is ${st < 1.5 ? "about as high as" : `${st < 3 ? "a little " : st < 6 ? "" : "much "}${bHz > aHz ? "higher" : "lower"} than`} your everyday one.`;

/** One sentence for each key of judge.js. */
export const FINDINGS = Object.freeze({
  usualVoice: { heard: ({ hz }) => `Just now your pitch was around ${hz} Hz.`, little: "I heard too little of your voice for a number." },
  afterTry: {
    fine: "", louder: "That was louder, or you came nearer. Say it as softly as before.",
    far: ({ st, wantSt }) => (wantSt === 0 ? "Your pitch moved too. Leave it alone, only the mouth moves." : `${st > wantSt ? "Higher" : "Lower"} than the one you heard. Half of that is enough.`),
    unheard: "I didn’t hear you. Come a little nearer.", unread: "I couldn’t measure that one. A creaky voice leaves gaps. Go on, your ears are enough.",
  },
  // only what the two sounds are: whether a pitch came along cannot be told from a few tries (measurements/training-first-visit-2026-12-27.md)
  compareTry: {
    moved: ({ st }) => `Your last try was ${st > 0 ? "higher" : "lower"} than before.`, same: "Now hear all three", beyond: ({ st }) => `Your last try was much ${st > 0 ? "higher" : "lower"} than before.`,
    louder: "That was louder, or you came nearer.", unread: ({ tryHz }) => (tryHz ? "I couldn’t measure “Before”." : "I couldn’t measure your last try."), nopitch: "Now hear all three",
  },
  compareVoices: { apart: trained, close: trained, unread: ({ aHz, bHz }) => (aHz ? `Everyday: around ${aHz} Hz.` : bHz ? `Trained: around ${bHz} Hz.` : "I couldn’t measure these two.") },
  // unread is all the page gets (judge.js LIMITS.voices): nothing is claimed, the screen says what it shows
  ownWords: { stayed: "It did not go back to your everyday voice.", back: "Here and there it went back to your everyday voice.", unread: "Your own words" },
});

const plain = (v, goal) => (v?.[BY] ? v[goal] ?? v.exploring : v);
const deep = (v, goal) => { const p = plain(v, goal); return p && typeof p === "object" && !Array.isArray(p) ? Object.fromEntries(Object.entries(p).map(([k, x]) => [k, deep(x, goal)])) : p; };
const known = new Map();
/** The words of one screen for a goal; the same object every time. */
export function wordsOf(part, goal) {
  const key = `${part} ${goal}`;
  if (!known.has(key)) known.set(key, deep(PARTS[part], goal));
  return known.get(key);
}
/** The sentence for a finding of judge.js; "" where nothing is to be said. */
export function sayFinding(fn, { key, numbers }, goal) {
  const s = plain(FINDINGS[fn][key], goal);
  return typeof s === "function" ? s(numbers) : s;
}
/** "more feminine", as after "Goal:" */
export const goalWords = (goal) => { const s = directionLabel(goal) ?? directionLabel("exploring"); return s[0].toLowerCase() + s.slice(1); };
