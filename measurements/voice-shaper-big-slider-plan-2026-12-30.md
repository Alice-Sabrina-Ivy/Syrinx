# Voice Shaper: the rules of the big slider, without its look (plan, 2026-12-30)

**State: the plan, committed before anything of section 2 was counted.** Result: `voice-shaper-big-slider-2026-12-30.md`. No limit is moved after its number has been seen. Where the slider leads: [voice-shaper-big-slider-sound-2026-12-30.md](voice-shaper-big-slider-sound-2026-12-30.md).

The user wants to see and change the look before it is built. So the page stays as it is, with its two sliders; what is built is what lies under it. "Large move": over 6 semitones up or 4 down. "Quick": the grain engine's sound, "better": the network's.

## 1. What changes

1. The Pitch slider goes up to double the own pitch, or to 255 Hz where that is more.
2. `master.js`: which pitch and which resonance belong to a place of the big slider, what a press does, what becomes of what was set by hand. `session.js` can be asked for all of it; nothing on the page asks yet.
3. **Live on today's page, for both sliders:** after a large move the quick sound is not played first any more. The page is silent, says "Making it…" after .3 s, and plays the better sound when it is there; after 4 s without it, the quick one, and the better one takes over in a rest. Where no better one comes (no network, a damaged one, a computer that is too slow) the quick one plays at once. Small moves stay as they are.
4. The first press of both sides made ahead, while the person reads: built, but switched off by one constant (`BIG`, session.js) until the big slider is on the page.
5. Rough ends of phrases (pitches more than 7 semitones under the middle) do not say how low a voice can be made. A commit of its own.

## 2. What is counted, and the limits

**1. How long is it silent after letting go?** The built app in headless Chrome, 402 x 750, a finger on the slider, the microphone and the page's other networks running, three public voices (the committed test voices: a woman, a man, a deep man), sentences of about 4 s, two small and two large moves each, up and down, every pitch a new one, three rounds. Counted from the lifted finger to the first sound that is let out; who made it, and when the better one is there. The computer is not idle; how busy it was is written beside it.

- Small moves: the quick sound first, **within 500 ms** (the limit of the slider in whole Hz), in every one.
- Large moves with the network: what is heard first is the better sound; the quick one never within 4 s. **Middle of all large moves 2 s or less, none over 4.3 s.**
- "Making it…" stands on the button from .3 s on (**.25 to .45 s** after the finger is lifted) until the sound begins, and not a moment while it plays.
- No network, and a damaged one: after a large move the quick sound **within 500 ms**, in every one.
- The better sound held back by 6 s (in the test, not in the app): the quick one plays **4.0 to 4.4 s** after the finger was lifted, and the better one takes its place while it plays or is there for the next press.

**2. Made ahead.** A build for the test only, with the constant switched on; the same three voices, three rounds.

- Both sounds are there **within 6 s** after the result has appeared.
- A press on a side whose sound is there plays **within 150 ms**.
- A press on a side whose sound is being made: the worker does not begin again (one order for it, not two).
- A small move of the finger in that time: the quick sound within 500 ms, as in part 1.
- No order goes out ahead while a session is recorded.

**3. Today's page.** `scripts/voice-preview-smoke.mjs`, all parts, five widths, with the network, without it and with a damaged one: **all as wanted**. A check may be changed only where section 1 changes what is right, and the result says which.

**4. Rough ends of phrases.** One sentence each of 110 VCTK and 100 LibriTTS people (those of section 5 of the note on the sound), read by the app's pitch network, whose line is what a sentence on the page carries. (Corrected on 2026-12-30 before anything of this part was counted: the plan said "earlier pitch detector", which is only the fallback.) Counted: whose lowest pitch changes, by how much. Those whose lowest pitch goes down by 5 Hz or more (the twelve largest if there are more) are made at the masculine end of the big slider with the network, with the rule. **Limits, those of the study: UTMOS less the own recording -.32 or better in the mean, no voice at -.80 or under; the middle pitch within 10 cents; at most 7 % of the voiced time lost (here: in the mean, and every voice over it is named).** If one is missed, that is said, and the commit can be taken out by itself.

**5. The rules themselves** (no numbers, tests): every own pitch from 70 to 330 Hz; the events of the big slider; the waiting; made ahead.

What is not counted: a real finger, a phone, Safari and Firefox, a slow computer (only the held-back sound stands for it), an ear.

## 3. After a second look (added on 2026-12-30, 2:26 PM, before anything of this section was counted)

Somebody else used the built app of section 1 for hours to find what is wrong with it. What they found and what changes for it:

1. **While the network's file is still on its way, every large move was 4 s of silence**, although nothing better could come (25 s late: the first four moves; a server that never answers: all eight). Now the page waits for the better sound only once the network is there; until then the quick one plays at once, and the better one takes over in a rest if it comes meanwhile.
2. **After a large move by key it was silent for 2.3 to 2.9 s, by "Lower" and "Higher" 1.7 to 2.1 s**: the better sound was asked for only when the pause before the sound (1 s by key, so that the value can be read out; .35 s by button) was over. Now it is asked for .12 s after the last press, and played when the pause is over or when it is there.
3. Two sounds that could be lost or come twice (a key just before "Less noise" is ready; "As you said it" within the second after a key) and a worker that was well and was thrown away: tests, no counting.
4. **The three voices of part 1 were not what the plan says.** The page reads them as 276, 157 and 147 Hz; one of them is a recording that had been raised. No low voice was in it, and so nobody whose slider ends at 255 Hz.

**6. Part 1 once more, with the change and with three voices that are what they are called:** one sentence each of VCTK p276, p258 and p245 (about 226, 118 and 91 Hz), as three files beside the repository; the same moves, and one more large one a round, up to the end of the slider (for the two men that is 255 Hz). The page of before beside it. The limits of part 1, all of them, for small and for large moves.

**7. The network's file 25 s late, and a server that never answers.** Eight large moves a visit, one every 4 to 5 s, one visit each with the woman and the deep man; the page of before beside it.

- As long as the network is not there: the quick sound **within 500 ms** in every one, and "Making it…" never.
- From the first move on that is let go 3 s or more after the late file has arrived: the better sound is the first one heard, within 4.3 s.

**8. By key and by button.** Large moves with the network there, two arrow presses in a row, or one press on "Lower" / "Higher", which end beyond 6 semitones up or 4 down; four each and voice, from the last press on; the page of before beside it.

- **Middle 2.0 s or less for keys and for buttons, none over 4.3 s;** the better sound is the first one heard, in every one.
- Never before the pause is over: 1.0 s by key, .35 s by button.

**9. The page as it is** (part 3): all parts of the browser test at five widths with the network; "walk" at 402 px also without it, with a damaged one and with a server that never answers. All as wanted.
