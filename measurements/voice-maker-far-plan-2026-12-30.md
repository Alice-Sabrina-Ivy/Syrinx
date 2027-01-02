# The voice maker, larger moves: plan of a trial (2026-12-30)

**State: the plan, committed before anything of the trial was scored.** Follows [voice-maker-moved-plan-2026-12-30.md](voice-maker-moved-plan-2026-12-30.md) and [voice-maker-next-round-plan-2026-12-30.md](voice-maker-next-round-plan-2026-12-30.md) ("the round's plan" here). Result: `voice-maker-far-2026-12-30.md`, when it exists. No limit is moved after its score has been seen; what is added later stands in section 7 with its time.

## 0. Why

The page's pitch slider is to go 12 semitones each way, further if it holds (user decision 2026-12-30; on the page it will say Hz, not semitones). The best network so far, **e1**, has practised moves of up to 9 semitones, up to 10 now and then. Who needs the large ones: low voices going up, 90 to 130 Hz to about 200 and more. And many will move the pitch alone and leave the resonance where it is; e1 has never practised that beyond the 3 % that real people differ from the line.

## 1. Is there a real person where a voice is moved to? (counted on the training's packs)

A moved voice learns beside a real person whose pitch lies within 1.5 semitones and whose size within 3 % of the place it was moved to. Share of the pieces with at least one such person, in the three packs (VCTK, LibriTTS, and Common Voice 22 with Samrómur Milljón):

| from | resonance | +6 | +9 | +12 | +14 | +16 | +18 |
|---|---|---|---|---|---|---|---|
| 60-100 Hz | on the line of real people | .99-1.0 | 1.0 | 1.0 | 1.0 | 1.0 | .83-1.0 |
| | a third of the line | 1.0 | 1.0 | .99-1.0 | .85-.97 | .66-.90 | .38-.80 |
| | left alone | .99-1.0 | .98-1.0 | .77-.92 | .39-.83 | .23-.31 | .03-.06 |
| 100-135 Hz | on the line | 1.0 | .99-1.0 | .98-1.0 | .95-1.0 | .93-1.0 | .67-.88 |
| | a third of the line | .95-1.0 | .85-.99 | .57-.89 | .32-.75 | .03-.67 | 0-.55 |
| | left alone | .91-.99 | .69-.96 | .19-.50 | .03-.24 | 0-.13 | 0-.02 |

- **On the line there are real people up to +18 for every low voice** (typically 19 to 58 of them at +12, still 1 to 16 at +18 from 100 to 135 Hz). Over that the places lie over 330 Hz, where the packs have nobody. So the trial goes to **18**: half as far again as the slider's 12, so that 12 to 16 lie inside of what was practised and not at its edge.
- **With the resonance left alone nobody real lives beyond about +12.** There the judges fall silent by themselves (a piece without a person who fits has no weight), and what is left is the ordered outline and breath: no wrong lesson, but a weak one. The ways home (section 2) do not need a real person: there the untouched recording is the answer. So the large moves with the resonance left alone are given mostly to them.
- Down: high voices (180-260 Hz) find real people on the line to -18 in .69 to .95 of the cases, with the resonance left alone at -9 in .43 to .79 and at -12 in .05 to .31. Low voices cannot go down that far (under 60 Hz).

Looked at and nothing to do: marks per piece (at most 504 of 576 places, with the large moves too, 250 batches), the upper edge after a move (the training reckons it for every piece; at -18 it lies at 8.7 kHz, and over it nothing is compared), the lowest pitch of the inputs (36 Hz; nothing gets under 55), the step that the network is told (semitones / 12 and the logarithm of the size / .2, straight on, nothing is cut: 1.5 and 1.2 at +18 on the line; the app does the same). The rule for the breath (so many dB an octave less in a higher voice) and the outline's smoothing go straight on as well; both were measured on people one octave apart.

## 2. What is changed

A new switch, `--far=18` (0 = as before, the same training bit for bit).

- **A quarter of the moved pieces (6 a batch) and a quarter of the ways home (4 a batch)** go 9 to 18 semitones instead of the usual step, evenly spread. Two of three go up. A quarter, because the usual steps must stay the main thing: the ways up by 4 to 9 fall from 42 to 32 % of the moved pieces. In 8,000 steps that makes about 8,000 moved pieces and 5,400 ways home that go up by over 9. The share is drawn once a piece: where nobody real is found, another person and another step are drawn, but it stays a large one.
- **Resonance.** Moved pieces: three of four on the line of real people (+- 3 %), one of four 0 to a third of it. Ways home: half and half, because there every place has a true answer.
- **The large ways home:** a real voice, mostly a woman's (198 Hz in the middle), is first moved down by 9 to 18 (to 90 Hz in the middle) by the network's own running mean, measured there like any recording, and moved home again. The answer is the recording itself.
- Who is moved: up from 107 Hz in the middle (82 to 162), to 229 (163 to 335); of these pieces 94 % have a real person who fits, 4 % nobody. Down from 199 Hz to 95.
- Everything else is e1: the same start (part A's last state, step 228,735), data order, judges (trained ears counting 15), 8,000 steps, cooling (1e-4 to 2e-5). **So e1 itself is the control.** The chance numbers of the steps that are not large differ from e1's, because one more number is drawn for every moved piece and every way home; the pieces that are only given back are e1's.

About 16 minutes on a free card.

## 3. What is measured

The 23 measuring voices, as the app makes the sound (the measuring's folder with the corrections at use), the running mean of the weights at the last step. **One count, with e1 in it.**

| | what | places |
|---|---|---|
| D, N, AASIST | as in the round's plan | rebuilt; +4/+7, +6/+10; **+12/+18, +14/+21, +16/+24** (on the line); **+12/0, +14/0, +16/0**: 14 men. -3/-5, -3/-16, -12/-15, -12/0: 9 women |
| U | UTMOS against the person's own recording | the same |
| obeys, breath, tones, speaker | as in the round's plan; pitch, outline and standing line at the new steps too | |

- D and N are given against real people of the place's pitch. Over 260 Hz the packs that are measured against have hardly anybody, so at +16 the plain numbers say little. **The differences between two networks do not depend on that:** the same voice at the same step, the same real people taken off both.
- UTMOS was only trusted under 230 Hz so far. At +12 nine of the 14 men stay under it, at +14 four, at +16 three. So here it is counted for all 14, as a difference between two networks at the same pitch, and once more for those under 230 Hz alone.
- **How much breath the trial's file orders** (`FALL`, new or as taught) is decided first, by the rule in scripts/voice-maker/README.md, on +4/+7 and +6/+10 alone; e1 has "new". Both copies stand in the same count.

## 4. The rule

Voice by voice, against e1; "standard error" = that of the mean difference.

**A gain:** at one or more of the six places +12, +14, +16 (on the line, and with the resonance left alone)
- D is nearer by more than 3 standard errors, or U better by more than 3 and by at least .02 (all 14 men; it does not count if the voices under 230 Hz alone point the other way);
- and at none of the six places D or U is worse by more than 2.

**The price:** at +4/+7, +6/+10 and -3/-16 none of D, N, U is worse by more than 2 standard errors.

**The limits of the round's plan, section 4,** with e1 in the control's place: rebuilt U (men) at most .03 under e1's; at the seven usual steps middle pitch within 5 cents and outline within 2 dB; ripple of the old pitch under .3 dB at +4/+7, +6/+10, -3/-5, -3/-16; no standing line over 1.5 dB from 600 Hz up (0/0, +6/+10, -3/-16); harmonics to noise rebuilt within 1 dB; breath of moved voices in the mean within 1 dB of the order; likeness to the own recording at most .03 lower and at most one voice fewer in the first place (+6/+10, -3/-16); AASIST not worse by more than 2 standard errors at +6/+10 and -3/-16.
**New, at the large steps:** middle pitch within 5 cents, outline within 2 dB and no standing line over 1.5 dB (+12/+18, +16/+24), or, where e1 misses that itself, no worse than e1.

With a gain, the price kept and no limit missed the trial is **taken**: its switch goes into the next long run. If it has a gain and falls by one look alone, by under 3 standard errors, it is named "turned away, perhaps by chance", as in the round's plan. If it has a gain at the large steps and a price at the usual ones, that is said too: then a smaller share (`--far-share`) would be the next try, and somebody has to weigh it.

**By chance alone:** six places and two measures are twelve looks at 3 standard errors, but D at +12, +14 and +16 of the same men goes up and down together. Independent they would give a false gain in one of 16 cases at most. The price is nine looks at 2 standard errors and AASIST two more: up to a quarter of the good trials are turned away by it.

## 5. Signs that something is wrong (the training's log, no limit)

Mel distance of rebuilt held-back voices over 1.08 (e1 1.062), moved ones over 1.6 dB from the order (e1 1.02), standing line over 2 dB, matched judges right in over .75, broken steps.

## 6. What this does not prove

- D, N and U are guesses about hearing, and relatives of the ears that taught e1. **An ear has to say whether +12 sounds like a real voice.** Whether a man's voice at +12 with the resonance left alone can sound like a real person at all is another question: hardly anybody real has that pitch with that size.
- 14 men, 9 women, clean recordings.
- 8,000 steps say whether practising large moves helps, not how far it goes in a long run.
- Not tried: another share than a quarter, another furthest step than 18, together with a winner of the round.

## 7. Added later

**9:15 AM, after the count.** Result: [voice-maker-far-2026-12-30.md](voice-maker-far-2026-12-30.md). No limit and no rule was changed. The program that prints the tables and says what the rule says had to be repaired for reading its own files: a dry run on older networks showed that before the trial was counted, and the first repair was wrong, which showed only after the count (it found no line at all of one kind). By then the tables of pitch, outline, standing line and likeness had been seen, not yet those of D, N and U. Only the pattern that finds the lines was changed. The rows of the pitch and the outline are kept for all steps now, and three looks were added that the plan did not have: the standing line voice by voice, the long run at the large steps, the old pitch an octave down.
