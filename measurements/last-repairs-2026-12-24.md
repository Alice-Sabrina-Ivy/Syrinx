# Last repairs on the joined page (2026-12-24)

Two people tried to break the page of [page-join-2026-12-24.md](page-join-2026-12-24.md), one as a careless user, one with voices. What they found worse than on the page of 33c7a84, or cheap to repair, was first repeated on that page and is settled here. Before it, the lines at 500 and 600 Hz of the extended range came in ([last-fixes](last-fixes-2026-12-22.md)).

## The page

Built page, headless Chrome, public speech as its microphone; "before" is the joined page.

| | before | after |
|---|---|---|
| a note is being typed and the microphone is lost (1280 x 800 with and without a recording; phone size) | the focus went to "Start Listening", the next space or Enter turned the microphone on again and began a recording (3 of 3) | nothing starts, the note is saved with its session (3 of 3) |
| Enter held on Start, then on Turn Mic off | .55 and .9 s: 1 and 5 empty sessions; the microphone was on again after "off" | .55, .9 and 2.5 s: on, then off, no session |
| Space after Start or Mic off with the mouse | began a recording; turned the microphone on again | nothing |
| the same with the keyboard | the focus goes to the button that comes next | the same |
| Cancel while an allowed microphone sends nothing | the microphone stayed on (its light too) for up to 5 s | off at once |
| "Session saved" and Cancel, 640 x 400 and 890 x 360 | the message lay over Cancel | it goes when Cancel comes |
| both readers switched to the earlier ones while the networks load (4 Mbit/s) | the voice model began to load at 92 s | after the voice detector, before 28 s; ready at 90 s |
| the last second of kept audio when the microphone is lost | missing in 1 of 6 | there in 6 of 6 (it is waited for, 2 s at most) |
| History over a time without sound (> .3 s) | a line across it | a gap |

## The guess above 400 Hz

The panel's readings get no pitch over 400 Hz. After a jump over it the guess was still about the voice before, and since the join nothing said so. Now those values count for "Your voice has changed - catching up". One man's voice, 113 to 485 Hz and back, 80 s in the built page, looks with the number over 400 Hz: a guess in 124 of 191 before, in 1 of 187 after ("catching up" 0 and 120; the rest says that a voice with pitch is needed). A man's voice that stays under 400 Hz: "catching up" in 317 of 512 looks before, 314 of 514 after.
The resonance row is left out on purpose: it says itself that the voice can't be read there, and what it waits for (5 s of read voice) would never come.

## Whose resonance: the second loudness rule is back

Rule A of [resonance-rules-2026-12-23.md](resonance-rules-2026-12-23.md) is switched off again. Without the second rule, somebody 18 to 24 dB softer who talks before the user has given about 10 s of voice was read as the user 87 to 97 % of the time (0 to 5 % with it). Two ideas for a repair did not help on the same scenes, and loudness alone cannot tell that case from the user's own ordinary voice after a loud one. That ordinary voice is therefore read less again: numbers and the other side there.

## Left as they are

Repaired since, all but the soft voice and the animals: [next-page-2026-12-24.md](next-page-2026-12-24.md).

- The panel says "Needs voiced (pitched) speech - whispering gets no reading" over a clearly pitched voice above 400 Hz and over a voice that is "quieter, not counted". Other words are the user's decision.
- The user's own soft voice (12 dB softer after 32 s of a louder one) is grey on the pitch line for more than half of the phrase in 30 of 40 people (EARS, 20 women, 20 men); 21 of them get no resonance value at all in it, as on the page of 33c7a84.
- Cats, dogs, hens and the like draw a pitch line up to 700 Hz where the voice detector takes them for a voice.
- Whispered speech moves the resonance graph while row and number show nothing.
- **After a start of the browser the page now and then asks for the goal as on a first visit,** although one is saved: the sheet comes without it when the browser's storage has not answered after 1.5 s, or not at all (`DIRECTION_LOAD_TIMEOUT_MS`, October; the same on 33c7a84). The goal is not lost. Seen in 3 of 16 runs of the cue-strip smoke, which breaks off there; in 14 restarts of a simpler probe the answer took .2 to .3 s. Showing the late answer in a sheet nobody has touched yet would settle it.

## The final checks

On the last commit that changes the page (the ones after it change notes only). Desktop PC shared with other work, 15 to 90 % busy, browser at idle priority.

- **Lint** clean; **unit suite** 130 of 130.
- **Cue-strip smoke:** desktop rows 113 of 113, meters 110 of 110; phone 107 of 107, 104 of 104; 360 px rows 107 of 107, meters 103 of 104 (the steadiness button is 42 px wide, 44 wanted, as before). Desktop and phone with meters broke off once at the goal question above and passed when repeated.
- **Voice gate** 32 of 33 (catch-up after the model has loaded: 28.8 ms, 25 allowed; 31.7 on the joined page).
- **Capture fallback** 66 of 71 with a tone, 65 with speech. The pitch row does not go live on a plain tone, speech is not at the tone's 200 Hz; new, once: 7 new points of the line in the look at "no first frame" with speech, 10 wanted (39 before, and 46 with the tone): the sound had a pause there.
- **Ten minutes** with a recording and its audio, two other tabs visited: 601 s saved, 24,032 frames, no hole over 50 ms, 600.5 s of audio, memory flat (page 6 to 20 MB, each worker under 50), five workers and one microphone all along, none after Mic off. One picture came 1.0 s late.
- **Page exam** against 33c7a84, 20 scenes in turn, one run each: **30 of 42 goals before, 29 after.** The one between them is music without singing (.6 -> 1.0 s a minute, 14 s of music). Of the moments that both charts can show 30 and 28: "nothing drawn in creaky moments" 2.2 / 2.2 -> 4.4 / 5.9 % (women / men), as in the join note.

| moments that both charts can show, women / men | 33c7a84 | now |
|---|---|---|
| creaky: an octave low; elsewhere wrong | 13.3 / 3.1; 14.1 / 12.2 % | 13.1 / 2.2; 12.8 / 10.2 % |
| creaky: right, real doubled pulses (239 / 191) | 78.2 / 78.0 % | 78.7 / 78.0 % |
| creaky: right, real slow and irregular (316 / 267) | 38.3 / 48.3 % | 38.6 / 45.3 % |
| creaky: right, simulated slow fry (152 / 153) | 48.7 / 73.2 % | 39.5 / 68.0 % |
| creaky: sudden drops; jumps the voice did not make, a minute | 15.5 / 10.9; 80.6 / 62.1 | 12.4 / 4.4; 66.1 / 31.6 |
| number right after a change, middle | .57 / .77 s | .50 / .67 s |
| a video alone: resonance stands (168 looks each) | 86.3 / 33.3 % | 88.1 / 33.3 % (97 / 97 with rule A) |
