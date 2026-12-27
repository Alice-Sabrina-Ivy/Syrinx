// text.js — every word of Training (tests/training/shell-test.js: no other file of src/training/ has one; words-test.js counts them on every screen). Rules for
// the words: docs/training.md. A value is a string, a function, or by() where the goals differ. Without a goal: as "Just exploring".
import { directionLabel } from "../utils/trainingDirection.js";

/** The words App.jsx needs before this chunk is there; it holds copies. */
export const APP = Object.freeze({ tab: "Training", loading: "Loading training…", loadError: "Training could not load. Reload the page to try again." });

const BY = Symbol("by goal");
const by = (feminine, masculine, androgynous, exploring) => ({ [BY]: true, feminine, masculine, androgynous, exploring });

/** What is the same on every screen. */
export const SHELL = Object.freeze({
  close: "Close training", tight: "Feels tight?", progress: (at, of) => `Part ${at} of ${of}`,
  back: "Back", next: "Go on", done: "Done", play: (what) => `Play: ${what}`, stop: (what) => `Stop: ${what}`, playNow: "Play", tryAgain: "Try again",
  yourTurn: "Your turn", listen: "Listen", breathe: "Breathe in", moment: "One moment", stopped: "I stopped listening", listening: "I’m listening", keepTalking: "Keep talking",
  aloud: "Read it out loud", softly: "Softly, but no whisper", easily: "It should feel easy", thenYou: "Then it is your turn", tapFirst: "Plays when you tap", noLook: "Look wherever you like",
  left: (s) => (s === 1 ? "1 more second" : `${s} more seconds`), tries: (n, of) => `Try ${n} of ${of}`, once: (n, of) => `${n} of ${of}`,
  hz: (hz) => `${hz} Hz`, unit: "Hz", seconds: (s) => `${s} s`, from: (s) => `Playing from second ${s}`,
  micOff: "Your microphone is off", micOffLine: "Nothing you did here is lost.", micOn: "Turn the microphone on",
});

/** The sentence of the first visit, and as much of it as is left when it felt tight. */
export const SENTENCE = "I’ll be home around six, so let’s cook something nice.";
export const FIRST_WORDS = "I’ll be home around six.";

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
  changed: "Brighter", say: "Say “ee”.", feel: "Feel the sides of your tongue touch your upper back teeth.", then: "Then say the sentence and keep a little of that.", ask: ["Does it sound brighter, too?", "Does your last try sound brighter?"],
  words: { tongue: "Tongue", front: "From the front", touch: "upper back teeth", relaxed: "relaxed" },
  alt: "Side view of a mouth saying “ee”. The whole tongue is further forward and higher than relaxed. Seen from the front, the sides of the tongue touch the upper back teeth and the middle stays open.",
};
const OH = {
  changed: "Darker", say: "Say “oh”.", feel: "Feel your lips come forward and your jaw hang loose.", then: "Then say the sentence and keep a little of that.", ask: ["Does it sound darker, too?", "Does your last try sound darker?"],
  words: { tongue: "tongue", lips: "Lips forward", jaw: "Jaw hangs loose", relaxed: "relaxed" },
  alt: "Side view of a mouth saying “oh”. The lips are round and come forward, and the jaw hangs a little lower than relaxed. The tongue lies further back.",
};

/** One entry a screen: heading, line, then whatever that screen needs. */
export const PARTS = Object.freeze({
  start: {
    heading: "From the voice you have to the voice you want", line: "Say a sentence. Hear your own voice, a little changed. Then say it that way.",
    minutes: "About 6 minutes", start: "Start", privacy: "Nothing leaves this device.", goal: "Goal:", change: "Change",
    second: "I already have a second voice", soft: "Someone could hear me right now", softOn: "Use a soft voice, not a whisper. Microphone close, headphones in. Nothing plays until you tap.",
    honest: "No study has tested this without a teacher.", more: "More",
  },
  sure: {
    heading: "How sure is this?", line: "Some of it was tested. Some is only common practice.",
    // says: what was found; from: who found it. Each checked against the paper's abstract, Mills against the full text (2026-12-27).
    items: by(
      [["With a teacher, voices change: 74 people came up 3 to 5 semitones in 8 to 12 lessons. Three months later a part of that was gone.", "Södersten, Oates and others 2024"],
        ["Ten people practised spread lips and a tongue further forward, five times. Most were then heard as more feminine. There was no group to compare with.", "Carew, Dacakis, Oates 2007"]],
      [["Ten trans men took two workshops. The five without testosterone came down by half a semitone to one and a half.", "Mills, Stoneham, Davies 2019"],
        ["On testosterone, pitch comes down by itself: 125 Hz on average after a year, very different from person to person.", "Nygren and others 2016"],
        ["Rounding the lips every day lowered the speaking pitch in four weeks. The 32 people in that study were cis women.", "Myers, Mathy, Roy 2022"]],
      [["For voices in between there is one small study, with four people. Each moved the way they wanted.", "Chadwick and others 2023"]],
      [["For voices in between there is one small study, with four people. Each moved the way they wanted.", "Chadwick and others 2023"]],
    ),
    own: ["People copy recordings of their own singing better than those of others. Nobody has tested that with a changed speaking voice.", "Pfordresher, Mantell 2014"],
    practice: "Starting from “ee” or “oh”, asking about your throat, showing nothing while you speak: common teaching practice, or our own idea. Not tested.",
    nobody: "No voice teacher has read these texts yet.", close: "Close",
  },
  talk: {
    heading: "What did you do today?", line: "Talk for 20 seconds in your normal voice. Don’t try anything yet.", caption: "This is your pitch: how high or low your voice is.",
    after: "Nothing about that is good or bad. It is where you start.", afterCaption: "The line is the middle of your voice, moment by moment.", again: "Once more", little: "I need about ten seconds of it. Creak, a very soft voice or noise can hide some. You can go on without a number, too.",
  },
  sentence: { line: "Now one sentence, the same way.", second: "Once more, the same way.", after: "I have both.", again: "Say it again", lost: "I still don’t hear you. Is the right microphone on?" },
  which: {
    heading: by("Which one would you like to sound like?", "Which one would you like to sound like?", "Which one would you like to sound like?", "Which one would you like to hear again?"),
    line: by("Each one is you, changed by the computer.", "Each one is you, changed by the computer.", "Each one is you, changed by the computer.", "Four times you, changed by the computer. None of them is the right one."),
    aloud: "Your changed voice will play out loud. Headphones?", same: "As you said it",
    rows: { little: "A little", more: "More", lot: "A lot", higher: "Higher", lower: "Lower", brighter: "Brighter", darker: "Darker", both: "Some of both", one: "One", two: "Two", three: "Three", four: "Four", mine: "Set by you" },
    only: { higher: "only the pitch", lower: "only the pitch", brighter: "only the resonance", darker: "only the resonance" },
    heard: (n) => (n === 0 ? "not heard yet" : n === 1 ? "heard once" : n === 2 ? "heard twice" : `heard ${n} times`), making: "Making it…",
    buzz: "The little buzz comes from the computer, not from you.",
    note: by("You get there in small steps.", "The mouth makes the dark sound, so it comes first. How low a voice goes depends on the body.",
      "In between is wide. You can take another one tomorrow.", "Afterwards you see what was changed."),
    loud: "There is noise in your room. You hear it in these too.",
    pick: by("This is where I want to go", "This is where I want to go", "This is where I want to go", "Try this one"), none: "None of these", set: "Set it myself",
    shortHeading: "That was too little to change", shortLine: "I need about two seconds of clear voice. Creak, a very soft voice or noise can hide some.", shortGo: "Say the sentence again",
    cantHeading: "This browser can’t change your voice", cantLine: "You can still practise with your own words.",
  },
  set: {
    heading: "Set it yourself", line: "Move one, then listen.", pitch: "Pitch", sound: "Resonance", ends: { pitch: ["lower", "higher"], sound: ["darker", "brighter"] },
    pitchIs: (v) => (v === 0 ? "as it is" : `${Math.abs(v)} semitone${Math.abs(v) === 1 ? "" : "s"} ${v > 0 ? "higher" : "lower"}`), soundIs: (v) => (v === 0 ? "as it is" : `${Math.abs(v)} % ${v > 0 ? "brighter" : "darker"}`),
    hear: "Hear it", others: "Back", use: "Take this one",
  },
  mouth: {
    heading: { ee: "Brighter, same pitch", oh: by("Darker, same pitch", "Darker, not lower", "Darker, same pitch", "Darker, same pitch") },
    ee: EE, oh: OH, before: "Before", go: "Try it", again: "Show the movement again", was: (name, change) => `${name} was ${change}.`,
  },
  tries: {
    // the line under the sentence: for the first try, then for the second and the third unless there is a hint
    first: by((c) => `Like the one you hear: ${c}.`, (c) => `Like the one you hear: ${c}. Nothing is pushed down.`, (c) => `Like the one you hear: ${c}.`, () => "Like the one you hear, or as near as you like."),
    second: { ee: "From “ee” again.", oh: by("From “oh” again.", "From “oh” again. Jaw loose, pitch left alone.", "From “oh” again.", "From “oh” again."), up: "A little higher, no louder.", down: "A little lower. Nothing is pushed down." },
    third: by("Once more, just as softly.", "Once more. It may sound lazy.", "Once more, just as softly.", "Once more, any way you like."),
  },
  feel: { heading: "Did that feel easy?", line: "Tight is when it presses, scratches or squeezes in your throat.", easy: "Easy", tight: "Tight" },
  came: {
    usual: "Before", example: "To copy", try: "Last try", usualMark: "before", exampleMark: "to copy", tryMark: "you",
    line: { came: "Hear them one after the other.", stayed: "Hear them one after the other.", other: "Hear them one after the other.", unsure: "From a few tries I can’t tell whether your pitch came along. What do you hear?", beyond: "Half of that is enough.", louder: "I can only compare it when it is as soft as before.", unread: "Creak or noise can do that. Your ears can still compare.", nopitch: "The pitch was meant to stay as it is." },
    answers: { yes: "Yes, a bit", not: "Not yet", cant: "Can’t tell" },
    reply: { yes: { ee: "Then keep that “ee”.", oh: "Then keep that “oh”." }, not: { ee: "Three more, from “ee” each time?", oh: "Three more, from “oh” each time?" }, enough: "Then leave it there for today.", cant: "Play the first and the last, right after each other." },
    more: "Three more",
  },
  own: {
    heading: "What will you do tomorrow?",
    line: by("As near to that voice as you like. It may slip. That is what practice is for.", "With that loose jaw, as far as you like. It may slip. That is what practice is for.", "As near to that voice as you like. It may slip. That is what practice is for.", "In the voice you tried, or your own. Change it while you talk, if you like."),
    free: "In any voice you like. Change it while you talk.", second: "In your trained voice. It may slip. That is what practice is for.",
    after: "Your own words", afterLine: "Tap the line to hear any place.", usualMark: "before", exampleMark: "to copy", everydayMark: "everyday", trainedMark: "trained", hear: "Hear it", again: "Once more", went: "went back", little: "I heard too little of your voice to draw it.",
  },
  end: {
    heading: "That’s it for today", ask: "How does your throat feel?", easy: "Easy", tired: "Tired", hurts: "It hurts", take: "Take it with you",
    ifTired: "Then leave it until tomorrow, or longer. Tired means enough.", ifHurts: "Then stop here. Wait until it feels normal again. Talk softly, don’t whisper.",
    outside: {
      ee: { task: "Once today, say one word in that voice:", word: "“Easy.”", why: "It starts with the “ee”." },
      oh: by({ task: "Once today, say one word in that voice:", word: "“Okay.”", why: "It starts with the “oh”." }, { task: "Next time you would say it anyway:", word: "“Okay.”", why: "It starts with the “oh”. Loose jaw, own pitch." },
        { task: "Once today, say one word in that voice:", word: "“Okay.”", why: "It starts with the “oh”." }, { task: "Once today, say one word in that voice:", word: "“Okay.”", why: "It starts with the “oh”." }),
      hi: { task: "Once before you go to bed, to yourself, in that voice:", word: "“Hi.”", why: "One word is enough." },
      ear: { task: "Listen for one voice today that you like. What is it that you like?" },
      hello: { task: "Greet one person in your trained voice, where you feel safe:", word: "“Hello.”", why: "One word is enough." },
    },
    gone: "Nothing is kept. When you close this, your recordings are gone.", close: "Close",
  },
  voices: { heading: "Your two voices", line: "First in your everyday voice.", second: "Now in the voice you trained. Take your time.", after: "I have both.", again: "Say them again" },
  apart: { a: "Everyday", b: "Trained", aMark: "everyday", bMark: "trained", line: { apart: "Hear them one after the other.", close: "Listen: is the difference in the sound?", unread: "Creak leaves gaps, so I can’t give you a number. You can still hear both." }, go: "Talk in the trained one" },
  rest: {
    heading: "Stop here for a moment", line: "A voice should not hurt or feel tight.", steps: ["Drink some water.", "Sigh once, out loud. Let the air fall out.", "Hum one soft “mmm”, wherever it is easy."],
    ask: "Is it easy again?", again: "Yes, go on", less: "Yes, only the first words", listen: "Yes, hear what changed", stop: "No, stop for today",
    doctor: "Hoarse for three weeks, or pain that comes back: see a doctor. Trouble breathing or swallowing, or blood when you cough: at once.",
    stuck: "It’s not my throat, I’m stuck",
    helps: [["It sounds fake", "Say it less carefully: bored, then annoyed."], ["I can’t get there", "Do less: only the first words, half as much."], ["You don’t hear me well", "Come nearer. One voice at a time. Creak and soft voices leave gaps."], ["I don’t like hearing myself", "You can go on without playing yourself back."]],
  },
});

/** One sentence for each key of judge.js. */
export const FINDINGS = Object.freeze({
  usualVoice: { heard: ({ hz }) => `Just now your pitch was around ${hz} Hz.`, little: "I heard too little of your voice for a number." },
  afterTry: {
    fine: "", louder: "That was louder, or you came nearer. As softly as before?",
    far: ({ st, wantSt }) => (wantSt === 0 ? "Your pitch moved too. Leave it alone, only the mouth moves." : `${st > wantSt ? "Higher" : "Lower"} than the one you heard. Half of that is enough.`),
    unheard: "I didn’t hear you. A little nearer?", unread: "I couldn’t read that one. Creak or noise can do that.",
  },
  // unsure is what most first visits get: for an example of 2 semitones one's own sentences differ too much (measurements/training-first-visit-plan-2026-12-27.md)
  compareSentence: {
    came: "Your pitch came along.", stayed: "Your pitch stayed near your usual voice.", other: "Your pitch went the other way.", beyond: "Your pitch went further than the one you heard.",
    louder: "That was louder, or you came nearer.", unread: "I can’t read this one.", nopitch: "Now hear all three", unsure: "Now hear all three",
  },
  // of the two sentences, not of the two voices: other sentences of the same person can lie 3 semitones elsewhere
  compareVoices: { apart: ({ st }) => `These two are about ${st} semitones apart in pitch.`, close: "In pitch these two are close together.", unread: "I can’t read this one." },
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
