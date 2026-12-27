# Training: how it is built

The Training tab is guided practice with one's own voice: talk, hear the same words one step further, copy them, see and hear what came along, talk freely. It took the place of the nine lessons of October 2026 ([their design](archive/guided-exercises-design-2026-10.md); code and texts in git up to 94f5f962).

**State (2026-12-27): the frame.** Both ways through a visit can be walked from beginning to end in the page, but the voices, the versions and the judgements are made up ([standIn.js](../src/training/standIn.js)), and most screens hold a heading, a line and the way on. `node tests/training/contract-test.js` prints what is still made up. **Nothing here may go to users while it prints anything.**

## Files, and who changes them

Everything is in [src/training/](../src/training/). While several people build at once, each file has one owner; a wish for another's file is told, not done.

| Owner | Files | Tests |
|---|---|---|
| **Sound** | `mic.js` (a turn: live level, live pitch, a take), `shaper.js` with `hear.js` and `hearShaper.js` (versions from Voice Shaper), `record.js`, `player.js`, `bridge.js` with its lines in [useAudioPipeline.js](../src/audio/useAudioPipeline.js) and the `page` message in [net-worker.js](../src/resonance-net/net-worker.js); what Voice Shaper has to open for it | `record`, `player`, `frame-tap-hook`, `page-speaking`, `page-silence` |
| **Judgement** | `judge.js` with its plan, its measurement and its scripts; `steps.js` | `steps`, and one of its own |
| **Screens** | `TrainingView.jsx`, `session.js`, `text.js`, `training.css`, `parts/`, `ui/`, [training-smoke.mjs](../scripts/training-smoke.mjs) | `session`, `shell` |
| **All together** | `contract.js`, `standIn.js`, `contract-lib.js`: a change is agreed first, since the others build on it | `contract` |
| **Nobody for now** | `store.js`, which keeps one row a run in `exerciseResults`: nothing writes one yet. Rows of the old lessons are exported, imported and deleted as before | `store`, `tests/data/` |

`App.jsx` has the tab, its loading line and what the tab is given; it holds copies of three words of `text.js` (`shell-test.js` compares them).

## The contract

[contract.js](../src/training/contract.js) says what a take, a turn, a version and a finding are, which functions there are, and every key the judge may answer with. [contract-lib.js](../tests/training/contract-lib.js) checks a thing against it: `wrongTake`, `wrongVersion`, `wrongFinding`. The real modules are to pass the same checks.

A stand-in goes like this: write the real functions into the file, delete `STAND_IN` and the import of `standIn.js`. No other file changes. When the last one is gone, `fakeTake` and the others stay for the tests; no file that the page loads may import `standIn.js` then.

To see a state without a microphone: `npm run dev`, then in the console `(await import("/Syrinx/src/training/standIn.js")).fake.hz = 190` (also `speed`, `creak`, `db`, `heard`). An example of every finding: `EXAMPLES`.

Three things the screens can count on, and one they cannot:

- `useTurn` begins a turn when a screen comes and ends it when it goes, when "Feels tight?" is pressed, and when the microphone is off. A turn whose end was not the user's (`null`) is never handed on.
- A change of screen stops whatever sounds. `player.play` stops what played before.
- A visit is outside React: another tab, or the microphone going on or off, changes nothing. A new goal takes the visit back to "Which one".
- **A take may be empty** (`voicedS` 0: Done pressed at once, or nothing heard), and `versions` may come back with `problem`. `Which.jsx` does not say so yet.

## "The page is speaking"

What the page plays reaches the microphone. From the start of a sound until half a second after its end nothing of that is the user's (`bridge.js`; set only by `player.js`):

- the resonance network hears silence for that time and gets no voice, no pitch and nobody's with every message;
- the rule that knows the user by loudness learns nothing from it;
- the numbers, the level and a recorded session count none of it; the chart draws it as another's voice;
- the frame tap (`setTrainingFrameTap`, a session's frames for the tab's own counting; nothing uses it yet) is silent.

Each chunk and each pitch is judged by when its sound was heard, not by when it arrives, so a busy computer changes nothing. The pitch worker is not told: its slow memory for loudness can leave the pitch line slightly different for about two seconds after a loud sound.

**Without a sound nothing changes.** Shown on 2026-12-27 with the real hook and the real pitch, resonance and DSP workers in one process on a clock of its own: every message, state, recorded frame and drawn point the same, byte for byte, as at 94f5f962, in twelve runs (a woman and a man reading, 40 s and, with the earlier detector, 20 s each; noise, 20 s; a held vowel, 7 s; each with and without the frame tap).

## Words

- Every word is in `text.js`; `shell-test.js` finds any other.
- At most 40 on a screen that asks for a sound, the sentence included; at most 60 on the first one. Plain enough for somebody whose first language is not English.
- No praise, no scores, no streaks, nothing about how feminine or masculine a voice is. People are compared with themselves and with the voice they chose.
- A sentence that states a finding holds for made-up people first: a perfect copy is told so; a voice that did not change, one that is only louder, and one nearer to the microphone are not; a creaky one is "I can't read this one".
- An exercise or a claim has a source, or says that it is common teaching practice. No voice teacher or speech therapist has read any of it yet.

## Steps

`steps.js` has the numbers: which versions each goal is offered and which one is copied. They are a teaching choice, not a measurement. Two limits hold everywhere: resonance none or at least 8 %, pitch none or at least 2 semitones. Less than that neither the page nor an ear can tell.

## Look and size

`training.css` loads with the tab, and Tailwind does not look into `src/training/` (`@source not` in `index.css`), so nothing here can grow the page's first load. What does is `bridge.js`, the tab in `App.jsx` and the old results in export and import: with them the first load is 0.9 KB (gzip) over the page without any exercises (aef0eb08); the limit is 1 KB. Grey is the usual voice, green the example, violet the user now; never the colour alone. Portrait phones first. `ui/Mouth.jsx` is an empty frame until the new drawing is ready; the old tongue drawings are not to be used.
