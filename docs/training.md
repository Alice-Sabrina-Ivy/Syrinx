# Training: how it is built

The Training tab is guided practice with one's own voice: read a few lines, hear a sentence one step further, copy it, see and hear all three beside each other, read on in that voice. It took the place of the nine lessons of October 2026 ([their design](archive/guided-exercises-design-2026-10.md); code and texts in git up to 94f5f962).

**State (2026-12-28): the screens stand,** every one of the first visit and of the second voice's door, for the four goals. What is heard, made and judged is real, too: the microphone, the changed voices, the player and the judge ([what holds and what was left out](../measurements/training-first-visit-2026-12-27.md)). Nothing the page loads is made up ([made-up.js](../tests/training/made-up.js) is for tests only, and `contract-test.js` fails if the page reaches for it). **No voice teacher has read it and no user has tried it yet.**

## Files, and who changes them

Everything is in [src/training/](../src/training/). While several people build at once, each file has one owner; a wish for another's file is told, not done.

| Owner | Files | Tests |
|---|---|---|
| **Sound** | `mic.js` (a turn: live level, live pitch, a take), `shaper.js` (versions from Voice Shaper's worker), `player.js` with `loudness.js` and `speaking.js`, `bridge.js` with its lines in [useAudioPipeline.js](../src/audio/useAudioPipeline.js) and the `page` message in [net-worker.js](../src/resonance-net/net-worker.js); what Voice Shaper has to open for it | `mic`, `shaper`, `player`, `page-speaking`, `page-silence`; `tests/voice-preview/` |
| **Judgement** | `mouthVisit.js` and `oneAtATime.js` (rules no screen uses yet), `judge.js` with [its plan](../measurements/training-first-visit-plan-2026-12-27.md), its measurement, `scripts/training/first-visit/` and `pitch-line/`; `steps.js` | `judge`, `steps`, `one-at-a-time` |
| **Screens** | `TrainingView.jsx`, `session.js`, `usual.js`, `text.js`, `training.css`, `parts/`, `ui/`, [training-smoke.mjs](../scripts/training-smoke.mjs), [training-gallery.mjs](../scripts/training-gallery.mjs) | `session`, `usual`, `shell`, `words`, `lines`, `numbers` |
| **All together** | `contract.js`, `made-up.js`, `contract-lib.js`: a change is agreed first, since the others build on it | `contract` |
| **Nobody for now** | `store.js`, which keeps one row a run in `exerciseResults`: nothing writes one yet. Rows of the old lessons are exported, imported and deleted as before | `store`, `tests/data/` |

`App.jsx` has the tab, its loading line and what the tab is given; it holds copies of three words of `text.js` (`shell-test.js` compares them).

## The contract

[contract.js](../src/training/contract.js) says what a take, a turn, a version and a finding are, which functions there are, and every key the judge may answer with. [contract-lib.js](../tests/training/contract-lib.js) checks a thing against it: `wrongTake`, `wrongVersion`, `wrongFinding`. The real modules are to pass the same checks.

`made-up.js` has made-up takes and an example of every finding (`EXAMPLES`) for the tests. All screens in every state as pictures: `node scripts/training-gallery.mjs --out=<folder>`.

What the screens can count on, and what they cannot:

- `useTurn` begins a turn when a screen comes and ends it when it goes, when a page lies over it ("Tight or stuck?", or X with something recorded), and when the microphone is off. A turn whose end was not the user's (`null`) is never handed on, and half a sentence (`ended: "lost"`: the microphone went in the middle of it) is asked for again.
- `useSentence` asks again when nothing was heard, and once when it was only a part (half the sentence); after the third time in a row it stops and waits for a press. A cough before the sentence (`BEGUN_S` in `mic.js`) is let go without a word, as long as the page has not asked again; so little voice is never taken for the sentence, unless somebody presses Done: then it comes back, even if it had been let go, as long as under .5 s of voice came after it. `listening` and `missing` in `mic.js` decide all this, `tests/training/sentence-test.js` plays it. Who presses Done has said that it was all. `useSilence` tells that nobody has spoken yet: the line then asks for the right microphone, or, 4 s after a noise was let go, says that the sentence has not been heard yet (it may have been one of which hardly anything arrived).
- `player.play` answers `"silent"` when the browser lets no sound out (a phone call, a blocked sound); the turn bar says so, and the tries go on without the example.
- For half a second after a new screen, or a new line to read, a tap on its buttons does nothing (`Screen.jsx`): the second tap of a double one would press what has come in the same place, and one that was meant for the line that has just gone by itself would skip the new one.
- A change of screen stops whatever sounds, and so does leaving the page for another window or browser tab; nothing begins there by itself. `player.play` stops what played before.
- A visit is outside React: another tab, or the microphone going on or off, changes nothing. A new goal takes the visit back to "Which one".
- **A take may be empty** (`voicedS` 0: Done pressed at once, or nothing heard): a sentence is asked for again, and after the third time the screen waits for a press. `versions` may come back with `problem`: `Which.jsx` then asks for the sentence again (`voice`) or says that this browser cannot do it (`browser`, `Cant.jsx`) and goes on with the last lines. A version that does not come after others did is not offered.
- The app draws the tab anew about five times a second while the microphone is on. What a screen gives to an effect has to be the same object each time (`wordsOf` and `firstWords` see to that).

## A visit

| Screen | What happens | File |
|---|---|---|
| start | the goal, the other door, how sure all this is | `Start`, `Sure` |
| talk | five lines in the usual voice, one after the other, the pitch line live; then its middle | `Talk`, `Reading` |
| sentence | one sentence, twice; a third time, once in a visit, where the two came out far apart (`usual.js`) | `Sentence` |
| which | the sentence as it was and changed in three sizes, four without names for exploring; by hand | `Which`, `SetIt` |
| mouth | the sound change alone, then one feeling: "ee" or "oh" | `OneFeeling` |
| tries | listen, a breath, your turn, three times; no line and no curve; one hint at most | `Tries` |
| feel | easy or tight, before any result; tight: rest, then only the first words, or stop | `Feel`, `Rest` |
| came | before, example, last try: to hear, and to see where the pitch was to change. What stands above them is about the last try, the one that can be heard. The page speaks of pitch only and asks about the sound. "Three more" once | `Came` |
| own | five other lines in the new voice, with no picture of it; then the middle line beside the first lines (five against five), or, where the pitch was to be left alone, how loud it was; to be heard from any place | `Own` |
| end | the throat, one small thing for outside | `End` |
| voices, apart | the second door: the sentence in the everyday and the trained voice, which one is higher, then `own` and `end` | `Voices`, `Apart` |

**What is chosen and what is copied.** Whatever is chosen on the way of the goal, the first step of that way is copied, and the screen says so ("You chose “More”. Today: the first step there."). A change set by hand that goes another way is copied itself, in small. "None of these" copies nothing: on to the last lines.

**Nobody has to make something up** (user decision, 2026-12-28: "i (and i think most other people) would prefer to just read lines instead"; until then the page asked "What did you do yesterday?" and "What will you do tomorrow?"). The lines are drawn by chance from `phrases.js` (535 everyday sentences, no two about the same thing in one reading, none twice while the page is open; after "ee" and "oh" such with enough of that sound). One recording runs through all five; the next line stands there 1.1 s after the last voice, or by hand, and the one before stays above it in small print: a step too early hides nothing (but after the last one the turn is over). **A screen reader over the loudspeaker counts as the user's voice:** each new line is read out while the page listens, and the page cannot tell the two apart; the start screen asks for headphones, for screen readers only. Not tried with a real one. What this gives up: whether a voice holds in one's own words is not practiced in this visit.

X asks before it drops recordings (`Leave.jsx`); the last screen says so without being asked, and also what stays: the Dashboard's last minute and a session that was recorded.

Two groups of three tries at most, whatever way it goes. Whose turn it is stands in one place (`TurnBar`), in words, a sign and a colour, and a screen reader says it; "Your turn" never stands there before the page listens.

## "The page is speaking"

What the page plays reaches the microphone. From the start of a sound until half a second after its end nothing of that is the user's (`bridge.js`; said by `player.js` through `speaking.js`):

- the resonance network hears silence for that time and gets no voice, no pitch and nobody's with every message;
- the rule that knows the user by loudness learns nothing from it;
- the numbers, the level and a recorded session count none of it; the chart draws it as another's voice;
- the pitch tap (`voice-preview/bridge.js`: what the microphone of the tab gets) says "no voice" and has no value of the line.

Each chunk and each pitch is judged by when its sound was heard, not by when it arrives, so a busy computer changes nothing. The pitch worker is not told: its slow memory for loudness can leave the pitch line slightly different for about two seconds after a loud sound.

**Without a sound nothing changes.** Shown on 2026-12-27 with the real hook and the real pitch, resonance and DSP workers in one process on a clock of its own: every message, state, recorded frame and drawn point the same, byte for byte, as at 94f5f962, in twelve runs (a woman and a man reading, 40 s and, with the earlier detector, 20 s each; noise, 20 s; a held vowel, 7 s; each with and without a tap), and again after the frame tap had given way to the pitch tap.

## What the sounds and the judge do

- **Listening** (`mic.js`). A take has only the values the pitch line draws (every 12.5 ms; every 25 ms from the earlier detector, `pitchStep.js`), the sound itself, and how much of the voice could not be read (uneven beats, holes over .1 s). A sentence is over 1.1 s after the last voice once there were 1.9 s of it (`VOICE_S`: fewer is not the whole sentence; then after 2 s, and the page asks once for all of it). What is over with less than .86 s of voice was a noise before the sentence: let go, once, and the page listens on ([measured](../measurements/training-whole-sentence-2026-12-28.md), section 5; two limits are missed: about one cough in five of men's still ends the turn, and 7.5 % of the sentences after a cough are called a part). A try with less than three quarters of the usual sentence's voice (`PART`) is asked for once more, too. Lines (`read`, `createLines`): the next one 1.1 s after the last voice once there was .775 of the voice it needs, 2 s after it with less, never under .4 (a cough); after the fifth the turn is over in the same way ([measured](../measurements/training-lines-2026-12-28.md)). Nobody heard for 8 s, at whatever line: the page says so (`useQuiet`). What is 12 dB softer than the loud part of a turn does not count for the number beside it (`NUMBER_DB`: a television in another room); one in the same room still spoils the number and keeps the turn open: then there is Done. Whatever happens, a turn ends 2 s after its longest time. Late values are waited for (.4 s at most). The page's own voice is never in a take. Another sentence on the first screens means other limits: 1.9 s belongs to these twelve syllables. **Known and not repaired:** half a sentence passes as whole when a laugh or an "um" is in the turn ([measured](../measurements/training-whole-sentence-2026-12-28.md), section 5).
- **Changed voices** (`shaper.js`). Voice Shaper's worker, one take analysed once, no noise reduction. "As you said it" goes through the same machine. Its limits (nobody's lowest tones under 75 Hz) make a deep voice's step smaller or nothing: a version says what was made. Its check for noise is not said on the screen: it called a clean sentence with few rests noisy. `lowestSt(take)` tells it beforehand.
- **Playing** (`player.js`). One sound at a time, 8 ms in and 20 ms out, every one at -24 LUFS, from .4 s before its first pitch on (`startOf`): a first "s" has none. "The page is speaking" lasts as long as the sound is heard, a late loudspeaker included, and ends also when a sound breaks off or is never let out.
- **The judge** (`judge.js`). Only pitch, only what held on people it was not made on. `afterTry` gives the hint between two tries (louder, too far, not read, or nothing). Where the pitch was to be left alone, a try that lies lower and is 6 dB or more softer than the everyday sentences gets none (`softDb`): a voice falls by itself then, and who says the everyday sentences loudly was told "Your pitch moved too" for nothing ([measured](../measurements/training-pitch-line-2026-12-28.md), section 5). From 3 to 6 dB softer that still happens, in 14 to 40 %. `compareTry` says how the two sounds lie that stand on the screen, the last try and "Before": higher or lower from 1.5 semitones on, less is "close together"; much further than the example; louder; not read, and which of the two. It names no semitones: the page counts the low, creaky end of a sentence, Praat calls it no voice, and the two then differ by up to 3. And it never says that something "came along": one sentence in five lies more than 2 semitones from the next by chance. `compareVoices` does the same for the second door: about as high, a little higher, higher (3 semitones), much higher (6), or lower, with the two numbers in the picture; under 6 the sentence says "here", for it holds for the two sentences that stand there. The last lines are drawn against the middle of the first ones, without a finding (`LIMITS.voices` is Infinity: "went back" held for reading on and on, not for free talk, and was not counted for five lines with rests between them). The numbers beside a chart are not the judge's: `pitchOf`, the middle of the very sound that can be heard there, so "before" is the same number on every screen and a perfect copy has the number of what it copies. What is changed is `clearest`: the last sentence, unless creak hides it.
- **Once more, in the everyday voice** (`usual.js`; [measured](../measurements/training-pitch-line-2026-12-28.md), sections 2 and 5). Two everyday sentences 3.5 semitones or more apart: somebody may have played, or already used the trained voice. The page says that they came out far apart, asks for the sentence once more, never twice in a visit, and goes on with the two that lie nearest to each other. For nothing it asks 3.8 / 4.4 % of women / men (limit 5). **Missed:** a voice 5 semitones off is noticed in 88 / 84 %, not in 90. 3.5 was picked after that count; on 88 / 88 other people it is 3.2 / 4.2 and 87 / 86, so the same limit is missed again. One reader in three is asked for nothing now and then, one of them in 40 % of the pairs. Two sentences that are both already in the trained voice nobody notices. The first talk and the second door ask nothing: not measured.
- **Measured, and on no screen:** `mouthVisit.js` with `pitchFact` (higher or lower in a visit about the mouth) and `EAR` ("Which one is brighter?"), which no build ships until a screen imports it; `restS` of `mic.js` (several short things in one go: 2.5 s, but 3.5 where the page itself asks for a breath in between); `takeSums.js` beside the resonance network ("The sound came along", which no ordinary visit says). That a pitch stayed "about as high as before" cannot be said of a try. A turn hears from .5 s after the page's own sound on: who answers a played example at once loses the beginning, little of a sentence, most of a short word ([short words](../measurements/training-short-words-2026-12-28.md), section 8).
- **For the ordinary day, of which nothing is built:** `oneAtATime.js`, when one small word is over so that the next can come (.9 s after its last voice). It runs ahead of whoever says "um", laughs or coughs, so its screen needs a way back that is always in sight ([measured](../measurements/training-one-at-a-time-2026-12-28.md)). And when one of many drawn sentences is whole: a number for each sentence, which lies with the phrase list, not here ([measured](../measurements/training-whole-sentence-2026-12-28.md), section 6).
- A change to any of this runs `scripts/training/first-visit/` again (`make.py`, `log.mjs`, then `ends`, `rules`, `findings`, `voices`, `versions`); a new rule needs its limit written down first.

## A whole visit without anybody

[scripts/training/visit/](../scripts/training/visit/) has made-up visitors with the voices of public recordings (`make.py`: a woman, a man, a light, a deep and a creaky voice, and one with two voices). They sit in front of the built page in a room whose microphone hears what the page plays, as loud as one likes (`person.js`), and speak when it is their turn; that they have finished the page has to notice by itself.

- `visit.mjs`: from the first tap to Close, for a goal or the second door, with pictures of every screen. It fails if the page plays during somebody's turn, does not hear the end, or asks another computer for anything. `--profile`: with the networks; without it the earlier detector does the work.
- `check.py`: the numbers on the screen against Praat, and whether the page's own voice got into a try.
- `trouble.mjs`: no microphone, refused, unplugged, nobody speaks, only noise, half a sentence, a double tap, another tab or window, X, no sound out, a session recording beside it, Voice Shaper missing or breaking off.

2026-12-27, after the second round, ten visits in headless Chrome with all networks (every goal, the second door, a phone and a wide window, a deep and a creaky voice, tries said loudly, Chrome's own file microphone; the page 10 or 20 dB louder at the microphone than the visitor): all came to Close, 42 sentences were over .5 to 1.2 s after the recording ended, none cut short, and nothing of what the page had played was found between the words of the last tries. The numbers beside the sentences and tries lay within .6 semitones of Praat; three loud tries were told that they were louder. In the first round 28 more, with noise, headphones and without the networks. A visit takes 2 to 3 minutes for somebody who reads nothing twice; how long a beginner takes nobody knows yet: the page says "A few minutes".

2026-12-28, four more with all networks: a woman and a man whose second everyday sentence was said high (3.9 and 5.8 semitones by Praat) were asked once more, the high one fell out and "Before" was their usual voice (185 and 113 Hz); a man who said both the usual way was asked for two; the second door once. Later that day, after the last changes, seven more with all networks (the four goals, one of them with a second sentence said high, and the second door; the page 10 or 20 dB louder at the microphone, twice with headphones): all came to Close, 33 sentences were over .5 to 1.2 s after the recording ended, the numbers beside the sentences and tries lay within .7 semitones of Praat, and nothing was asked of another computer. One of them said her tries 3 semitones lower, once as loud as the sentences ("Your pitch moved too") and once 8 dB softer (no hint).

## Words

- Every word is in `text.js`; `shell-test.js` finds any other, and any that no screen uses.
- At most 40 on a screen that asks for a sound, the sentence and the buttons included; at most 60 on the first one; at most 80 anywhere (`words-test.js`; `--print` shows all). Plain enough for somebody whose first language is not English.
- American spelling ("practice"), and the same word for the same thing in a picture and under it. "Much" is from 6 semitones on, wherever it stands (`changeWords`).
- No praise, no scores, no streaks, nothing about how feminine or masculine a voice is. People are compared with themselves and with the voice they chose.
- A sentence that states a finding holds for made-up people first: a perfect copy and a voice that did not change are told what their two sounds are, and never why; a louder one is told that it was louder; a creaky one has no number, and is told what hides it.
- The three sounds have the same names wherever they come: "Before", "Example", "Last try".
- An exercise or a claim has a source, or says that it is common teaching practice. No voice teacher or speech therapist has read any of it yet.

## Steps

`steps.js` has the numbers: which versions each goal is offered and which one is copied. They are a teaching choice, not a measurement. Two limits hold everywhere: resonance none or at least 8 %, pitch none or at least 2 semitones. Less than that neither the page nor an ear can tell.

## Look and size

`training.css` loads with the tab, and Tailwind does not look into `src/training/` (`@source not` in `index.css`), so nothing here can grow the page's first load. What does is `bridge.js`, the tab in `App.jsx` and the old results in export and import: with them the first load is 913 bytes (gzip) over the page without any exercises (aef0eb08), and the limit is 1 KB: `node scripts/voice-preview/bundle-budget.mjs --base=aef0eb08`. Grey is the usual voice, green the example, violet the user now; never the colour alone. Portrait phones first; from 1024 px on the words stand at the left and the picture at the right. A phone on its side has whose turn it is, and the buttons, beside the words; with very large text whose turn it is stands on top. Sizes are in rem, so they follow the browser's size of text. At twice the size of text the app's own bottom bar (`PracticeDock.jsx`, outside this tab) lies over itself below 640 px: "Record session" is wider than its button, and "Turn Mic off" leaves the window. Not repaired here. `ui/mouth.js` is the drawing of the mouth, made and checked against published measurements of real mouths outside this repository (a typical mouth, not the user's); only `ui/Mouth.jsx` knows it. The outline is "relaxed", "oh" never says to pull the tongue back, and it moves once when it comes and on a tap, never while somebody speaks.
