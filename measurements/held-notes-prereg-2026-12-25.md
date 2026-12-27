# Long held notes and hums stay on the pitch line (plan, 2026-12-25)

Written after practice on sounds that earlier studies had used up or that were made from their readers, before a sound of the test below was made and before a recording of its people was opened. Women and men are read apart. The result goes into `held-notes-2026-12-25.md`.

## 1. What is wrong

With "Only show pitch while I'm speaking" on, the page hides the line 2 s after the voice detector last heard a voice. The detector gives up inside held sound: its score begins near .95, sinks to .03-.05 after about a second and stays there, although the line goes on. In made hums of 5-20 s it gives up for more than 2 s in 70 / 71 % (women / men), after a median .40 / .11 s of hearing; a fifth to two fifths of those it never hears at all.
Right values that the page hides, practice, %, at -26 / -36 / -46 dBFS:

| | women | men |
|---|---|---|
| hums | 41 / 58 / 87 | 47 / 56 / 74 |
| long sung notes | 13 / 27 / 60 | 22 / 37 / 66 |
| held fry | 30 / 45 / 70 | 41 / 39 / 60 |
| lip trills | 54 / 60 / 84 | 53 / 55 / 78 |
| through a straw | 50 / 61 / 81 | 54 / 48 / 78 |
| talk in the same recordings | .1 / .1 / .2 | .1 / .2 / .4 |

**All of these held sounds are made** from twelve natural cycles of a reader; there are no real hums, straws or lip trills on this computer. The few real long tones at hand (six tones of 9-13 s recordings, sung, and low-passed as a stand-in for humming) lose 4 / 13 / 42 %. In them the rule below saves little (19.6 -> 17.9 % over all): two of them the detector never hears at their beginning, and in others the notes follow each other faster than the rule allows.

## 2. The rule (`scripts/pitch-net/held-line.mjs`, committed with this plan, not used by the page)

Over 400 Hz the page already lets an unbroken line stand once a voice was heard in it for 1 s in all. This is the same idea for every pitch. No second look of the detector, no change of its threshold or its 2 s. The rule only gives: what the page shows stays as it is.

A line stands although the decision hides it, if
- **somebody has talked:** the detector has heard .5 s in all, in the last 10 minutes, of a pitch that moves as in speech (half a semitone within 50 ms). Instruments, fans, tones and most engines alone hardly ever get there;
- **it began as a held note begins:** at least .7 s after the last pitch, and the detector heard a voice within its first .3 s;
- **the detector has heard a voice in it** for `need` s in all, and it was then no more than 8 dB softer than the user's talk (the median of the last 5 s of moving voice);
- **it has not broken:** no gap over .05 s, no step over one semitone from value to value. A line that comes back on the same pitch within .5 s goes on; so does one that begins within 12 s and 5 semitones, after the sound had fallen by 10 dB: hums in a row with breaths between them;
- **it has not faded:** no more than `drop` dB under its loudest heard moment, and 14 dB or more over the room, both as the room memory (`roomMemory.js`) measures them;
- **it lives:** from value to value (12.5 ms) a real voice moves by a cent or more (1st percentile over seconds: 1.06 cents in the real tones, 1.1-1.4 in real vowels drawn out). Tones, beeps, fans and organs mostly move less (medians .05-1.1). Under .8 cents, in the median of the last second, is no voice;
- **for at most 20 s** after the detector last heard a voice in it.

Over 400 Hz it sees only what `highPitch.js` leaves. Where the detector has no decision it says nothing.

| | need | drop |
|---|---|---|
| **A** | .5 s | 10 dB |
| **B** | .7 s | 12 dB |
| **C** | .7 s | 10 dB |

## 3. What practice showed (24 readers of an earlier study, 572 recordings, 8.7 h, and 6 h of machines, music and instruments)

| lost against the page's, -26 and -36 together | A | B | C |
|---|---|---|---|
| hums, women / men | .45 / .36 | .48 / .38 | .48 / .40 |
| sung notes, women / men | .39 / .35 | .48 / .41 | .46 / .44 |
| instruments that play long notes after talk, points more of a line | 1.13 / .85 / .09 | .96 / .85 / .09 | .96 / .53 / .09 |

Every other group without a speaker gets at most .1 point more. **The one real price is an instrument played with breath or bow right after somebody has talked:** the detector takes it for a voice, just as it does on the page today (a line in 27 / 15 / 5 % of the time). First forms of the rule, without "somebody has talked", cost 3-20 points there and up to 5 at a tone that begins as a phrase ends.
What stays lost: lines the detector never hears, or not at their beginning; the time until `need` is reached; hums before the user has said anything.
**At -46 dBFS no form halves the loss** (hums 87 -> 80 % for women, 74 -> 56-59 % for men): the detector hears next to nothing there. The help is therefore judged at -26 and -36 together, and -46 is reported.
The fourth round's test: 96 of its 97 readings hold with all three. The 97th, "nothing is shown that the page's opening rule hides", is what this rule is for; limit 2 stands in its place.

## 4. The sounds, made after this plan is committed (seed 20261225)

- **People:** 12 women and 12 men whom no study here has heard, by lot from those whose recordings are over 50 s long and whose pitch readings are steady (`tone_sets.py strangers`; recorded in the claims list by an id before a file is opened). If the readers' voices give too few phrases for a set, that set goes without them; how many is said.
- **Held (`held_sets.py`):** *long*: five phrases of talk, then four notes of 5-20 s with pauses of .5-5 s: sung, hummed (both clean and through the made webcam), lip trill, straw, held fry (clean). *session*: talk, two hums, talk, two sung notes, talk; clean and webcam.
- **Tones of 75-400 Hz that begin** .3-1 s before a phrase ends or within .05 s of its end, near the voice's pitch (up to .7 semitones) or far from it (4 or more), 0-24 dB under the voice, 4-10 s long; twice each person.
- **After talk:** 25 s of machines that start up (four each person), a fan, instruments that play long notes (six; recorded samples of 14 instruments), real music (two), recorded noise (one), 0-24 dB under the voice.
- **Nobody speaks at all:** still rooms and knocks, fans, machines, instruments, music and noises (first those no study here has heard), the pauses of real microphones.
- **Others:** across the room, behind a door, a television; alone and in the user's pauses.
- **The usual voices (`tone_sets.py voices, rooms, meets`):** talk, soft, light, deep, creaky, single words, notes, fry; in still rooms, over tones and machines, on a tone's own pitch.
- Everything at -26, -36 and -46 dBFS (the level is a constant in the detector's bands; the pitch network does not see it).

## 5. The limits (`scripts/pitch-net/held-test.mjs`)

1. **It helps.** Of the right values that the page loses in hums and in long sung notes, women and men each, at -26 and -36 together: at most half stay lost. And in more than half of the notes over 3 s the longest hole is under .5 s.
2. **No voice worse off:** no value that the page shows is hidden, in any recording.
3. **A line where nobody speaks:** at most 1 point over the page in every group, at every level: still rooms, fans, machines, instruments, music, noises, microphones' pauses, each alone and each after talk; the tones that begin, near and far, women's and men's recordings each.
4. **Other people and a television,** alone and in the user's pauses: at most 1 point over the page, at every level.
5. **The pauses of the user's own practice** (still rooms, over tones, over machines and loud noise, on a tone's pitch): at most .5 point over the page.
6. **The earlier rounds:** the fourth round's readings (`noise4-test.mjs`), all but the one named above; the four limits of `long-high-test.mjs`, on its sounds made again from its seed.
7. **The line comes no later and nothing once drawn is taken back:** counted with limit 2; a value's answer is given in its own message and never changed.

**Choice, literally.** Of the settings that hold every limit, the one with the smallest mean of the four shares of limit 1. Those within .02 of the smallest count as equal, and of them the one with the smallest mean of the points of limits 3-5 is taken. If none holds every limit, nothing is built, and the result note gives the whole table and what the nearest setting would cost.

Reported, not judged: held fry, lip trills, straw; -46; the real long tones.

If one is chosen, only the pitch line, its last minute, the number, note name and steadiness, the recorded frames, History and the saved figures follow it. The resonance row, the hint to the earlier resonance worker, "Likely heard as" and the dock's voice status stay as they are, and so does the earlier detector's line.
