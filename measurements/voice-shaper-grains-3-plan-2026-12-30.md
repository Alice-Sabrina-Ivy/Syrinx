# The grain engine takes too much for voice: one rule against it (plan, 2026-12-30)

**State: the plan, committed before any recording of section 2 was put through any engine.** Result: `voice-shaper-grains-3-2026-12-30.md`. No limit is moved after its number has been seen; what is added later stands in section 5 with its time.

Since [voice-shaper-grains-2-2026-12-30.md](voice-shaper-grains-2-2026-12-30.md) the engine of Voice Shaper that keeps the recording (`src/voice-preview/engine/grains.js`, used by no screen yet) looks by itself for voice that the pitch line has missed. A second look at that change found two faults:

1. **At 44.1 kHz the test "louder than the room" was dead.** Its step of 5 ms is 220.5 samples there, and every second loudness was not a number. So rumble between the words got pulse marks. That is a plain error; the step is a whole number of samples now, and no number decides about that.
2. **It also takes other things for voice:** a machine or a horn in a pause, knocks, typing, a whisper. They are cut into pieces that hop between the old and the new pitch.

**The rule against the second.** What is found further than 50 ms from every known pulse has to be the louder the further its pitch lies from this voice's usual one: at the usual pitch at most 30 dB under the loud voice, an octave off as loud as it, evenly in between (`ALONE_DB`). What touches known voice, the weak beginnings and ends, is not asked. **Nobody here can hear.** These are measurements.

## 1. What was known when this was written

The rule was found on 109 recordings of people already seen, with holes made in their pitch lines (there the whole line knows what is voice), on 960 made-up scenes (two sentences of one person, two seconds with another sound between them) and 240 made-up whispers, all of them seen before. Some 60 forms and strengths of a rule were tried on single pieces and six in the engine; the next stricter one (22 dB, 20 dB an octave) left less of the noise and cost more voice. Old: the engine before the change; present: as it is in the repo.

| | old | present | with the rule |
|---|---|---|---|
| a second of the line missing: voice without marks | 25.2 % | 5.15 % | 5.26 % |
| .3 s of every .9 s missing | 22.6 % | 5.94 % | 5.99 % |
| 84 machines and signals in a pause: beginnings and ends of marks there | 137 | 482 | 280 |
| 180 knocks, typing, drops, rain, breath | 92 | 651 | 218 |
| 280 whispers: marks | 3.6 s | 51.1 s | 12.0 s |

With the line as it is the rule leaves out 11 of the stretches that the present engine adds in these 109 recordings, 19 to 58 ms long, .38 s in all. Eight of them lie 1.5 to 2.6 times over the person's usual pitch: rather the mouth ringing than a voice. The other three are probably voice. The ruler of the old pitch then finds 5 pieces more at +6/+10 and 3 more at -3/-16 in about 4 minutes of voice. With holes in the line it also leaves out real voice that rises far: the worst was 185 ms at the end of a sentence, nearly an octave over the usual pitch.

The engine that is counted has sha256 `19d96dd128e8b000...` (line ends LF), the present one `6b8d0ede58461196...`, the old one `2b7a5885ab240103...`.

## 2. On what

New recordings, not new people: nearly all of VCTK has been used up as people.

- **Voices.** The 100 people of the count before this one, three other sentences each: of those of 3.2 to 5 s the first three by crc32 of "grains-3" and the sentence's name that were not counted then. The pitch line, the holes *hole1* and *hole3* and the leaving-out are as in [voice-shaper-grains-2-plan-2026-12-29.md](voice-shaper-grains-2-plan-2026-12-29.md).
- **Scenes.** 40 of these people (20 women, 20 men, by crc32 of "scene-2" and the name): the first sentence, two seconds with one sound, the second sentence. The sounds: ESC-50, folds 1 to 4, 30 kinds, 12 each that were not used before, as loud against the voice as before (machines -15 dB, horn and alarm -10, knocks and noise -10 to -20). Fold 5 stays closed.
- **Whispers, made up.** The same 40 people, the second sentence as noise through the speaker's own outline, made in the three ways of before, 15 and 25 dB under the voice. There is no real whisper here.
- **44.1 kHz.** The first new sentence of each of the 100, brought to 44.1 kHz.

## 3. Limits

| | limit |
|---|---|
| h1 voiced time at the old pitch with *hole1* and with *hole3*, at +6/+10 and at -3/-16 | no more than .3 points over the present engine |
| h2 line as it is: pieces at the old pitch a minute of voice, +6/+10; -3/-16 | no more than 2; 1.5 over the present engine |
| h3 line as it is: clearly voiced time without marks | no more than .1 point over the present engine |
| m1 machines and signals (vacuum cleaner, washing machine, engine, train, airplane, horn, alarm): beginnings and ends of marks in the pause | at most .6 is left of what the present engine has more than the old one |
| m2 knocks, typing, drops, rain, breath and the like (15 kinds): the same | at most .4 |
| m3 whispers: seconds of marks | at most .4 of what the present engine has more than the old one |
| r1 at 44.1 kHz: recordings with over 40 ms of marks where the same engine has none at 48 kHz | at most 8 of 100 (present engine, other sentences: 27) |

Reported beside it, without a limit: the old engine on everything, coughing, laughing, animals and a crying child, and whether the limits of the plan before (.7 and .45 of the old engine's pieces, 3 % with holes) hold on these sentences.

## 4. How it is decided

The rule goes in if every h holds. If an m is missed it still goes in as long as less is left than with the present engine, and the miss is named. If an h is missed it stays out, and the fault is described instead. The whole step at 44.1 kHz stays in any case. One run; the recordings are used up by it.

## 5. Added later

Nothing yet.
