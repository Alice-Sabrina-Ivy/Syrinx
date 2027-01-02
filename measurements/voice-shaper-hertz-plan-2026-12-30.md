# Voice Shaper: a pitch slider in whole Hz, and "New sentence" that listens at once (plan, 2026-12-30)

**State: the plan, committed before anything of section 2 was counted.** Result: `voice-shaper-hertz-2026-12-30.md`. No limit is moved after its number has been seen.

## 1. What changes (asked for by the user on 2026-12-30)

- The pitch slider stands for the pitch wanted, in whole Hz ("162 Hz"), no longer for a number of semitones. The engine is given 12 log2(wanted / own middle pitch), not rounded. Places on the rail are logarithmic, the voice's own pitch is in the middle, the ends are one constant (`FAR_ST`, 12 semitones to begin with) away.
- "New sentence" shows the new line and listens in one press.

Nothing in the engine is changed: `grains.js`, `maker*.js` and the worker have to take fractions as they are.

## 2. What is counted, and the limits

1. **Does the made sound have the pitch that the screen says?** The voice maker's 23 measuring voices, eight of them evenly from the lowest to the highest, six wanted pitches each (own pitch times 0.75, 0.9, 1.1, 1.37, 1.7, 2.0, rounded to whole Hz; one that the 75 Hz rule forbids is left out), formants 0 %, the grain engine and the network. The middle pitch of the made sound is read with Praat's autocorrelation (`To Pitch (ac)`, 5 ms steps; floor and ceiling half and double the wanted pitch), its median over voiced frames, and so is the recording's own (floor and ceiling around its own). Two numbers a sound: (a) made / wanted; (b) made / wanted after the recording's own reading has been brought to the page's number, which takes out what Praat reads differently from the app. **Limit: (a) within 1 Hz or 1 %, whichever is more, in every sound.** If (a) fails and (b) does not, the page's own number for the recording is what differs, and that is said.
2. **Is the engine in the browser the measuring's own at fractions?** `scripts/voice-maker/whole.py` on two voices, a low one and a high one, three fractional steps each: **the script's own limit, 100 dB under the sound**; pulses and grain sounds number for number.
3. **Dragging.** The built app in headless Chrome, a phone's size (402 px), a finger that goes to and fro over the whole slider for 5 s with a move every 16 ms, a sentence of about 4 s, three times. Main thread: the share of the 5 s that it is busy (tracing), its longest task. Worker: orders sent, sounds that came back, the time from lifting the finger to the first sound. **Limits: longest task under 50 ms; lifted, it plays within 500 ms; the sound that plays is the one of the Hz that stands on the screen; no sound of an older Hz arrives after that.** Beside it the same drag on the build before this change, with no limit: is it dearer?
4. **A finger.** From the geometry: Hz a pixel at 360 px for voices of 91 and 220 Hz. In the built app: every whole Hz between the ends can be reached, by keys and by a finger that moves by a third of a pixel; the number does not change when the finger is lifted where it was, nor when the thumb is touched again beside its middle. **Limit: all of them, no exception.**
5. **"New sentence" right after a playing sound.** A made-up microphone that hears the page's own sound with a tail: that sound is played into it up to 0.4 s after the page stops it. **Limit: nothing of it in the sentence that is taken, and it does not begin the sentence.**

What is not counted: a real finger, a real loudspeaker, a screen reader, an iPhone.

## 3. After a review (added on 2026-12-30, committed before anything of this section was run)

A review in the built app found: a tap of a finger shorter than .12 s on a slider moves it but plays nothing (an error in the handler); two murmurs while a new line is still being read end the listening ("That was too little"); a halt of 2.3 or 3 s inside the sentence ends it and the half is taken; with the mouse a click 16 to 23 px beside the thumb does nothing; at the lower end of the slider a high voice is told nothing. What changes:

- A new line is there to be read (`READ_S`): murmurs in that time, each with less voice than `BEGUN_S`, are let go as often as they come, not once.
- In that same case only, a sentence with less than 2 s of voice (`HALF_S`; the lines take 2.2 to 2.8 s) is over after 3.5 s of rest (`HALT_S`), not after 2. Both numbers are chosen here, not fitted. After "Say a sentence" everything stays as it is.

Counted in the built app at 402 px, with the review's own scripts and voices and the real voice detector. **Limits, no exception:**

1. Taps of 0, 40, 70, 100, 140, 200 and 400 ms on the rail, both sliders: all play by themselves; so does a flick of .1 s.
2. After "New sentence": two murmurs of .45 s, 4 s apart: it still listens, and the sentence after them is taken, without them. One murmur, a cough, a chair, a cough and a chair, two loud coughs: as before.
3. Halts of 1.2, 1.7, 2.3 and 3 s after 1.6 s of speech: the whole sentence is taken.
4. The price: a line said without a halt (4 s of speech) is still over within 2.6 s after its last sound.
