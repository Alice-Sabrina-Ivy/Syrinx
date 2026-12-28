// contract.js — what the parts of Training promise each other. The sounds (mic.js, shaper.js, player.js), the judgement (judge.js, steps.js) and the
// screens (parts/, ui/, text.js, session.js) are built apart and meet only here. Who owns which file: docs/training.md.
//
//   mic.js      read({ voices, maxS }) -> Turn       lines one after the other, one recording: over after the last one, at done(), or after maxS
//               sentence({ maxS, voiceS, begunS }) -> Turn   over 1.1 s after the voice ends once there was a sentence's worth of it, at done(), or after maxS
//               cancel()                             whatever turn is on. One at a time: a new one cancels the one before.
//   shaper.js   prepare()                            a screen or two before versions are wanted: fetches and starts what it needs
//               versions(take, steps, onVersion) -> Promise<Made>    onVersion(version) as each is there, in the order asked for
//               dispose()                            lets go of everything; prepare() or versions() start afresh
//   player.js   player: Player
//   judge.js    pure; no words, only keys (KEYS below) and numbers
//               usualVoice(take)                          screen 1
//               afterTry(usual, example, take)            the one hint after a try
//               compareTry(before, example, take, usual)  screen 7
//               compareVoices(a, b)                       the second voice's door
//               ownWords(take, usual, trained)            the same, afterwards: where it went back
//               onceMore(usual), everyday(usual)          screen 2 (usual.js): are two everyday sentences too far apart, and which two of three count
//   steps.js    pure: which versions to offer and which one to copy
//   session.js  visit: where the visit stands, and what it has collected
//
// Every store (a turn, the player, the visit) has subscribe(fn) -> off and getState() -> the same object until something changed: ui/useStore.js.

/**
 * A moment of pitch. t: seconds from the start of the take's sound; out: it is drawn and used for the changed voice, but not for a number.
 * @typedef {{ t: number, hz: number, out?: true }} Point
 *
 * Mono.
 * @typedef {{ pcm: Float32Array, rate: number }} Sound
 *
 * semitones up or down, percent of resonance: brighter above 0, darker below. { st: 0, pct: 0 } is "As you said it", taken apart and put together again.
 * @typedef {{ st: number, pct: number }} Step
 */

/**
 * What one turn of the user's leaves behind. If nothing was heard: voicedS 0, no pts. A voice
 * without a pitch (creak, breath, noise) has voicedS and no pts either: nothing can be read in it, creak 1.
 * @typedef {object} Take
 * @property {Point[]} pts       the pitch wherever there was one, in order of time; a hole is a missing stretch
 * @property {number} from       the first voiced moment (s): drawings are lined up here, play buttons start a little before it
 * @property {number} to         the last one
 * @property {number} seconds    length of the sound
 * @property {number} voicedS    seconds of voice in it
 * @property {number} levelDb    how loud the voice was, dB. Good for comparing takes of one visit, for nothing else
 * @property {number} creak      0 to 1: share of holes and doubtful points where there was voice; pauses are none
 * @property {Sound} audio
 * @property {"pause" | "done" | "limit" | "lost"} ended    how it came to its end; lost: the microphone went
 * @property {unknown} source    shaper.js's own (what Voice Shaper needs beside the sound); nobody else reads it
 */

/**
 * @typedef {object} TurnState
 * @property {"waiting" | "voice" | "pause" | "over"} phase    waiting: nothing heard yet
 * @property {number} level      0 to 1, for the bars
 * @property {Point | null} point    the newest pitch; null: none at this moment
 * @property {Point[]} pts       all of it so far (screen 1 draws it)
 * @property {number} voicedS
 * @property {number} seconds
 * @property {number} line       read(): which line is up, from 0
 * @property {number} quietS     since the last voice, or since the turn began while there was none
 * @property {boolean} forgot    a noise before the sentence was let go: all of the above began anew after it (Done brings it back, if hardly anything came after it)
 */

/**
 * @typedef {object} Turn
 * @property {(fn: () => void) => () => void} subscribe
 * @property {() => TurnState} getState    changes about 20 times a second
 * @property {() => void} next             read(): the next line; after the last one: done
 * @property {() => void} done             "Done": over now, the take counts
 * @property {() => void} cancel           over now, nothing is kept
 * @property {Promise<Take | null>} result    null: cancelled, or there is no microphone
 */

/**
 * One's own voice, changed. It can stand wherever a take is compared: pts, from and to are the take's, moved by st.
 * @typedef {object} Version
 * @property {Step} want     what was asked for
 * @property {number} st     what was made: Voice Shaper has limits
 * @property {number} pct
 * @property {Sound} sound
 * @property {Point[]} pts
 * @property {number} from
 * @property {number} to
 */

/**
 * @typedef {object} Made
 * @property {Version[]} versions    in the order asked for; where the limits make two the same, only the first
 * @property {boolean} loud          Voice Shaper's check calls the recording noisy. Not said on the screen: a clean sentence with few rests is called so, too
 * @property {null | "voice" | "browser"} problem    nothing could be made: too little voice in the take, or this browser cannot
 */

/**
 * @typedef {object} PlayerState
 * @property {string | null} playing    the name given to play()
 * @property {number} from              where in the sound it began, s
 * @property {number} startedAt         performance.now() then
 * @property {boolean} silent           the last sound was never let out: the browser, a call, no loudspeaker
 */

/**
 * @typedef {object} Player
 * @property {(fn: (s: PlayerState) => void) => () => void} subscribe
 * @property {() => PlayerState} getState
 * @property {() => void} unlock    in the handler of a press, before sounds are to come by themselves (an iPhone allows them only then)
 * @property {(sound: Sound, options?: { name?: string, from?: number }) => Promise<"end" | "stopped" | "silent">} play    stops what plays
 * @property {() => void} stop
 * @property {() => void} close
 */

/**
 * The numbers are rounded as they are to be said: Hz whole, semitones to halves, dB whole. Which ones there are: EXAMPLES in tests/training/made-up.js.
 * @typedef {object} Finding
 * @property {string} key
 * @property {Record<string, number>} numbers
 * @property {{ from: number, to: number }[]} [places]    ownWords only: stretches of the take, s
 */

/** Every key a function of judge.js may answer with; text.js has a sentence for each. */
export const KEYS = Object.freeze({
  usualVoice: ["heard", "little"], // little: not enough voice for a number
  afterTry: ["fine", "louder", "far", "unheard", "unread"], // fine: no hint; unread: "I can't read this one"
  // the last try against the sentence before: moved, or about the same; beyond: further than the example by 3 or more; nopitch: the example leaves the pitch alone, so nothing is said about it
  compareTry: ["moved", "same", "beyond", "louder", "unread", "nopitch"],
  compareVoices: ["apart", "close", "unread"],
  ownWords: ["stayed", "back", "unread"],
});
