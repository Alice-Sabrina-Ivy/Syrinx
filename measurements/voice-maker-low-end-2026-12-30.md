# The voice maker's low end: the level is counted without what lies under the voice (2026-12-30)

Plan, with the limits and what was added while it went on: [voice-maker-low-end-plan-2026-12-29.md](voice-maker-low-end-plan-2026-12-29.md). Code: `join()` in `src/voice-preview/engine/maker.js`. **Nobody has listened,** and nothing of it is on a screen yet.

- **The fault:** the network's voice was made as loud as everything under 11 kHz that the grain engine's sound has inside the voice, rumble, hum and offset included. The network makes none of those, so its voice came out too loud against the consonants.
- **The cure:** both levels are counted behind a high-pass at 100 Hz, for measuring only; what is heard is not filtered. And the finished sound is no longer brought to the whole recording's loudness a second time.
- **How much:** rumble as strong as in some real recordings (6 dB under the voice) made the voice .8 dB too loud, rumble as strong as the voice 2.4, an offset 3.0; now .03, .08 and .15 dB (20 people nobody had looked at). In the real recordings here it was 1.9 and 2.2 dB at worst.
- A first cure kept its limits on 30 people and was still not taken, because it cost harmonics to noise and UTMOS (section 1).

## 1. The first cure, not taken

The plan's first idea was a lower crossing: the grain engine's sound stays under the voice too, as it does over 11 kHz. Chosen on 16 known people (a): S68, the grain engine's up to 50 Hz, the network's from 86 Hz. Confirmed on 30 people of EARS nobody had looked at (b), it kept every limit of section 4 (worst kind .16 dB away on the mean, largest single one 1.83 dB with strong rumble, limit 2; fundamental -.23 dB at -10/-16).

**It missed two of the four checks beside it**, on the training's 23 measuring voices against the join as it was: harmonics to noise -.40 to -.58 dB (limit .05; single voices to -3.1), UTMOS -.012 to -.028 (limit .005; single voices to -.15). Pitch (.12 cents) and outline (.000 dB) stayed. The reason is the cure itself: the rumble then runs on through the voice, and until now the network's sound left it out there. So it was dropped, and the smaller cure named in the plan before it was scored.

## 2. The second cure: which high-pass

The 16 known people, six kinds of dirt under the voice, three steps. Mean distance from 0 of the voice's level (150 Hz to 5 kHz, finished sound against the grain engine's, less the same number of the clean recording); in brackets the largest single one. dB.

| kind | as it was | H80 | **H100** | H120 |
|---|---|---|---|---|
| the recording as it is | .24 (1.90) | .01 (.25) | **.01 (.18)** | .00 (.10) |
| rumble, 6 dB under the voice | .80 (1.35) | .03 (.14) | **.02 (.08)** | .01 (.06) |
| 50 Hz hum, 6 dB under | .33 (1.10) | .08 (.23) | **.05 (.16)** | .03 (.10) |
| 60 Hz hum, 6 dB under | .41 (1.09) | .10 (.38) | **.07 (.27)** | .04 (.18) |
| rumble as strong as the voice | 2.35 (3.60) | .11 (.39) | **.07 (.29)** | .04 (.19) |
| an offset as strong as the voice | 2.91 (4.69) | .15 (.91) | **.09 (.74)** | .05 (.45) |
| clean recordings against the join as it was: mean, largest (limits .1, .5) | | .03, **.51 missed** | .04, .498 | .05, .49 |

Beside the voice (consonants, pauses) never more than .05 dB on the mean. H100 by the rule: within .05 dB of the best one, and lower. It keeps the limit of .5 dB for clean recordings by a hair: one woman (p276) at +6/+10, alike with all three.

## 3. Confirmed on 20 people nobody had looked at for this

PTDB-TUG, 10 women and 10 men, one sentence each, once.

| kind | as it was | **H100** | limits |
|---|---|---|---|
| the recording as it is | .00 (.01) | .00 (.01) | .2 (1) |
| rumble, 6 dB under the voice | .81 (1.48) | **.03 (.13)** | .2 (1) |
| 50 Hz hum, 6 dB under | .41 (1.43) | **.05 (.18)** | .2 (1) |
| 60 Hz hum, 6 dB under | .53 (2.03) | **.07 (.27)** | .2 (1) |
| rumble as strong as the voice | 2.36 (3.87) | **.08 (.34)** | .4 (2) |
| an offset as strong as the voice | 2.95 (4.55) | **.15 (1.59)** | .4 (2) |
| beside the voice, worst kind | .04 (.38) | .03 (.41) | .2 (1) |
| clean recordings against the join as it was: mean, largest | | .03, .31 | .1, .5 |

**Every limit is kept.** These recordings have no rumble of their own; real rumble is in the row "as it is" of section 2 (.24 dB on the mean, 1.90 at most, now .01 and .18).

**The four checks beside it**, on the training's 23 measuring voices (0/0 through the network, +4/+7, +6/+10, -3/-16), against the join as it was, largest mean of the four steps: middle pitch .01 cents (limit .5), outline .000 dB (.05), harmonics to noise -.004 dB (.05), UTMOS -.002 (.005); no click in either. All kept. `join()` takes as long as before (34 to 37 ms for 5 s of sound here).

## 4. What it does not say

- Whether anybody hears it. On quiet recordings with rumble the voice was up to 2 dB too loud beside its consonants; on clean ones nothing changes (.03 dB on the mean).
- Hum has partials in the voice's own band. The network does not make those either; they are counted as before.
- The rumble still stops where the network's voice begins and comes back behind it, as before. The first cure would have let it run on. Taking it off the whole recording would do both, but would also take the fundamental of a deep voice that is moved down; not tried.
- **The training's own measuring counts the old way.** For 23 voices that made no difference that any of its measures shows. (Later the same day: a copy of that code counts as the app does, and everything is measured with that one: `scripts/voice-maker/README.md`, "The corrections at use".)
- Seen on the way, not changed: which way up the network's voice is put in (`way`) can differ between two steps of one recording. On clean recordings it did in 2 of 66 people (+6/+10 against the other two), with strong dirt in 11 more. Then the two sounds are neither alike nor opposite, and neither way is clearly the right one; nobody has listened to such a crossing.
