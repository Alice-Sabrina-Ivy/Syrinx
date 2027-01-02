# Voice Shaper: the false high sound where a voice ends, counted (2026-12-30)

**The repair is not in the app, and it stays out: it takes real voice.** At 11 of the 83 places it took on people with a throat signal the vocal folds do close, at five of them only 5 to 11 dB under the loud voice; moved up, such an end drops back to the old pitch (last section). The engine is as it was, **and the fault is still there: about two false ends a minute of voice.** By the letter of its [plan](voice-shaper-ends-plan-2026-12-30.md) (ea1e57a4) it was left out because it misses the first limit by one end in 49: 25 false ends are left, 24 were allowed. That miss depends on how the plan is read; the real voice does not. **Nobody here can hear.** These are measurements.

## The fault

Behind the last pulse a faint sound goes on at 150 to 350 Hz, and `pitchMarks()` takes that for more pulses. (This note first said that it is the mouth ringing on. For some ends that is so; for the sentence below it is not: last section.) Moved, it becomes a tiny high sound behind the last word: in the sentence it was found in four pulses at 185 to 198 Hz behind a voice of 54 to 67, moved to double 376 Hz, 30 dB under the loud voice.

On 1,090 sentences of 25 people with a throat signal 99 ends jump up by more than 1.4 (two pulses or more); at 80 of them the folds do not close, at 4 they do, 15 lie between. That is about two false ones a minute of voice.

## The count

T: 590 sentences, 13 people with a throat signal, 83 places. P: 200 sentences of 175 people, 32 places. M: the 23 measuring voices, 3 of them changed. Two marks or more, as in the plan's table.

| | | limit | counted | |
|---|---|---|---|---|
| a | T: false ends that jump up, left | at most half | **25 of 49 (51 %)** | **missed** |
| b1 | T: places taken, mostly false | at least 80 % | 86.7 % | holds |
| b2 | T: places taken, mostly true | at most 5 % | 4.8 % (4 of 83) | holds, just |
| b3 | T: marks taken at which the folds close | at most 20 % | 15.2 % (64 of 421) | holds |
| c1 | T: surely voiced time without marks | at most .05 points more | .047 (1.693 to 1.740 %) | holds, just |
| c2 | T and P: marked time taken | at most .4 % | .17 and .16 % | holds |
| d1 | T, P, M: stretches that lose nothing have the same marks | all | all (4,387, 1,567, 156) | holds |
| d2 | P: recordings that lose nothing, grain engine | the same bit for bit | 171 of 171 | holds |
| e1 | P: strongest swing over 1.35 times the recording's | at most 20 % | not counted |  |
| e2 | P: level there against the recording's, on the middle | within 3 dB | not counted |  |
| e3 | P: new ends with a flash over 6 kHz | at most 1 in 30 | not counted |  |
| f1 | M: called natural, mean change of 14 men / nine women | not worse than -.01 | -.0001 / .0000 | holds |
| f2 | P: the same over the changed recordings | not worse than -.01 | not counted |  |
| g | JavaScript against Python | -100 dB | not run: nothing goes in. The Python reads the app's own marks | |
| h | the sentence it was found in | no marks over 100 Hz in the last 40 ms | none (53 to 67 Hz) | holds |

With single pulses counted too, a is 29 of 54 (54 %): missed as well.

- **e and f2 were not counted here** (somebody else did it afterwards: last section). Their sounds on P were still to be made when a was already missed, and they could not change the outcome any more. On the 200 recordings the rule was looked at on (29 changed, 31 places, +12 / +18 %): the strongest swing went from 1.78 times the recording's to 1.00 on the middle, over 1.35 at 58 % of the places before and at none after; the level there 1.3 dB over the recording's; no flash; called natural -.009 on the mean, two of the 29 at -.074. So f2 would have been close.
- **Why a is missed.** In 19 of the 25 that are left the first pulse beyond the jump is less than 6 dB weaker than the voice, so the rule does not begin there; 5 stand under 120 Hz, which it leaves alone. In 11 of them some marks were taken, and what was left still jumps. The rule was chosen on 12 people on whom it left 10 of 31, and it does less well on others.
- **After the cut more ends are true than before** (8, were 2). All 8 lost marks at their end: with the ringing gone the share of real pulses in what is left is higher.
- **The four true places it took** are 8 to 44 ms long; the longest piece the second ruler calls voiced is 63 ms, a woman's end. What becomes of such places: last section.

## Corrected in the plan

Its section 3 says that 7 of the 31 false ends of the first people were left. Of those 31 it is 7; with three that are counted as false ends only after the cut it is 10. The limits do not rest on it, but with 7 the rule looked safer than it was.

## Tried afterwards, proves nothing

About 50 settings of the rule, on the people of both counts, so nothing is left there to check them on. With the plan's own measure of loudness, taking away more brings a to .31 to .43 and costs true ends (b2 5.4 to 9.8 %). Weighing only the low sound tells ringing from pulses better; three such settings would have kept a to b3 on T, the best of them (under 400 Hz, 4 dB for 6) with a .37, b1 91 %, b2 4.5 %, b3 13 %. It was picked because it looks good on T, so these numbers say little. It would need a plan of its own and people nobody has looked at.

## Found, not repaired

- **Beginnings.** 48 of 95 beginnings of T that jump up are false, 31 are true. A mirror of the rule, counted on the first people only, would have taken 64: 56 false, 4 true. It was not carried on: folds that swing without touching do not show in the throat signal, so "false" is less sure where a voice grows.
- **Ends that jump down** are creak about as often as not (19 true, 18 false of 44 on T; 32 and 5 of 47 on the first people).

## After a second look (2026-12-30): why it stays out

Somebody else tried to break the rule. What follows was counted again before it was written here, except where it says so.

- **It takes real voice, and no limit of the plan shows it.** b2 asks for places where the folds close at .7 of the marks or more: 4 of 83. At more than .4 it is 11. Five of the 11 lie 5 to 11 dB under the loud voice and are 17 to 54 ms long. In the app's own sound, moved to double: a man's end that lies at 252 to 289 Hz today falls to 126 to 145 with the rule, another's from 370 to 184. An octave down in the last moment of a word is a worse fault than the one it was to repair.
- **Why: "6 dB weaker" is counted for each pulse, not for the time.** A higher pulse is a shorter one; from 62 to 178 Hz 4.6 of the 6 dB come from that alone. A made-up voice that comes out of creak into its usual pitch, only 3 dB softer, loses all its marks (62 to 178, 62 to 220, 52 to 220 Hz); just as loud it keeps them. The rule's own test has a louder voice and does not see it.
- **The cause given for the sentence it was found in is wrong.** After his last pulse the sound between 120 and 400 Hz falls by 24 dB in 12 ms and then **grows again by 15 dB** in the next 16 ms (by 10 with a filter that sees only the past). What only rings on cannot do that. Perhaps his folds swing softly without touching; that recording has no throat signal, so this is not known.
- **Nor is it known for the others.** "False" says only that the folds do not close. At 16 of the 80 false ends the throat signal swings along with the marks all the same, at 23 the sound grows again by 6 dB or more behind the last pulse (made-up ringing: 5.5 at the most, not counted again). It is a mixture.
- **Limit a can be read in two ways.** Of today's 49 false ends 23 are left, 47 %, which would hold. The other two of the 25 were there before, but the ruler looks only at the last 40 ms and missed them. Which reading is meant the plan does not say, and to take the kinder one after the number was seen would be moving a limit. With the people drawn anew (4,000 times) the share left lies between 37 and 73 %.
- **The limits that had not been counted hold** (the other person's count, on P: 29 changed recordings, 32 places): e1 3 % (today 38 %), e2 +1.0 dB, e3 none, f2 -.007. The worst sentence of f2 (-.199) is one where real voice is cut off.
- **In the sentence itself nothing is gained that could be shown:** its marks are right with the rule, but Praat reads practically the same pitch before and after, and a much louder "s" lies over the place (the other person's count).

**A next try needs** loudness for each moment instead of each pulse; a limit for real voice taken, and one for ends left at the old pitch; a ruler that looks back 60 ms at least; and people nobody has looked at. Before that, somebody should listen to whether the fault is heard at all.
