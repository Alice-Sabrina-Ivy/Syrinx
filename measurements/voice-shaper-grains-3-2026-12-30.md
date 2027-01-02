# The grain engine takes too much for voice: one plain error and one rule (counted December 30, 2026)

**Nobody has listened to any of this.** Plan, material, measures and limits: [voice-shaper-grains-3-plan-2026-12-30.md](voice-shaper-grains-3-plan-2026-12-30.md), committed December 30, 12:12 AM, before any of these recordings was put through an engine. One run. The engine is `src/voice-preview/engine/grains.js`; no screen uses it yet.

**All seven limits hold, so the rule is in.** Two things changed:

- **At 44.1 kHz** the test "louder than the room" was dead: its step of 5 ms is 220.5 samples there, and between two samples there is no loudness. The step is a whole number of samples now.
- **What the engine finds by itself, further than 50 ms from every known pulse,** has to be the louder the further its pitch lies from this voice's usual one: at the usual pitch at most 30 dB under the loud voice, an octave off as loud as it (`ALONE_DB`).

## 1. The count

300 new sentences of 100 people of VCTK, 360 scenes with sounds not used before, 240 made-up whispers. "Old" is the engine before December 29, "before" the one of [voice-shaper-grains-2-2026-12-30.md](voice-shaper-grains-2-2026-12-30.md), "now" the one with both changes.

| | | old | before | now | limit | |
|---|---|---|---|---|---|---|
| h1 | a second of the line missing: voiced time at the old pitch, +6/+10; -3/-16 | 39.5; 37.6 % | 2.80; 1.69 % | 2.92; 1.79 % | +.3 points | holds |
| h1 | .3 s of every .9 s missing | 22.1; 20.5 % | 2.67; 1.63 % | 2.82; 1.76 % | +.3 points | holds |
| h2 | line as it is: pieces at the old pitch a minute, +6/+10; -3/-16 | 33.9; 12.3 | 24.1; 5.0 | 24.7; 5.6 | +2; +1.5 | holds |
| h3 | clearly voiced time without marks | 1.21 % | .68 % | .72 % | +.1 point | holds |
| m1 | 84 machines and signals in a pause: beginnings and ends of marks | 160 | 572 | 356 | .6 of what "before" has more | holds (.48) |
| m2 | 180 knocks, typing, drops, rain, breath | 94 | 641 | 236 | .4 | holds (.26) |
| m3 | 240 whispers, 899 s: seconds of marks | 1.8 | 34.8 | 7.8 | .4 | holds (.18) |
| r1 | 44.1 kHz: recordings of 100 with over 40 ms of marks where the same engine has none at 48 kHz | 1 | 37 | 1 | 8 | holds |

(13 sentences are left out of the first row, because the hole leaves hardly any line.) All such marks at 44.1 kHz together: .17, 4.04 and .31 s. 96 scenes with coughing, laughing, a crying child and animals, without a limit: 309, 742 and 477 beginnings and ends.

**Do the limits of the plan before still hold on these sentences?** Voiced time without marks (.65 of the old engine's): yes, .59. Holes (3 %): yes, but 2.92 and 2.82 are close. Pieces at +6/+10 (.7): no, .73; the engine before missed it here too (.71). Pieces at -3/-16 (.45): **just missed, .454; the engine before held it (.41).** That is what the rule costs: 4 pieces of 20 ms and more in 7 minutes of voice.

## 2. What is left

- **Machines are only half cured.** A horn or a vacuum cleaner that is loud and lies near the person's usual pitch, or half or a third of it does, is still taken for voice, and it still hops where its marks begin and end. Part of it the pitch line itself reads as a voice; then both engines mark it. By kind, beginnings and ends old, before, now: vacuum cleaner 36, 87, 77; washing machine 15, 77, 65; engine 23, 72, 33; train 22, 76, 55; airplane 35, 56, 46; alarm 5, 85, 28; horn 24, 119, 52. Sounds that run through the whole recording are not affected: they count as the room.
- **Voice that is left out now.** Real voice far from its usual pitch, softer than the rest, in a hole of the line: a rise at the end of a sentence, creak far down.
- **With Voice Shaper's own track** (a value every 25 ms from the earlier detector, which the count does not cover) the rule costs a little more. 86 recordings of known people, 2.9 minutes of voice, pieces a minute at +6/+10: old 27.6, before 14.5, now 16.9; at -3/-16: 20.0, 7.9, 9.7. It is mostly the eight deep voices (+6/+10: 75.5, 37.8, 50.3; three pieces more), some of whose creak lies half an octave and more under their usual pitch. Creaky voices gain nothing at +6/+10 with either change (36.9, 41.0, 41.0).
- **Weak ends next to known voice are not asked,** so the mouth ringing on after a word, or a puff of air right after it, can still get marks.
- The whispers and the scenes are made up. There was no real whisper, and nobody laughed or coughed into their own recording.

## 3. The throat signal

330 sentences of 23 people who wore a laryngograph (PTDB-TUG, CMU ARCTIC), seen before: a check, no proof.

| | old | before | now |
|---|---|---|---|
| surely voiced time without marks | 1.56 % | 1.45 % | 1.46 % |
| marks more than the old engine has | | 4.96 s | 4.48 s |
| of these surely voice; surely none; the rest undecided | | .90; .60 s | .88; .48 s |
| marks twice as far apart as the folds beat; twice as close | .46; 4.59 % | .21; 4.53 % | .21; 4.53 % |

## 4. The voice maker

Of its 23 measuring voices 21 have the same marks as before, to the sample. Two lose one short stretch each (58 ms at 129 Hz in a voice of 91 Hz, 26 ms at 480 Hz in a voice of 245 Hz). So its exam was not run again.

The counted engine is the one in the repo: sha256 `19d96dd128e8b000...` (line ends LF). At 48 kHz the first change alone alters nothing.
