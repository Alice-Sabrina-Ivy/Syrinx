# A wait at a fall to half: no setting passes (2026-12-23)

Plan: [pitch-net-prereg-2026-12-21.md](pitch-net-prereg-2026-12-21.md), amendment 14 (rule, settings, order, limits; sections 1-10 before any score, section 11 with the frozen cells and the exact reading of the limits before the rule had run on them).
Network: candidate 5 of round 2 ([pitch-net-doubling2-2026-12-22.md](pitch-net-doubling2-2026-12-22.md)), 8 bits, 2,505,452 bytes, sha256 `7f58a49a...116b`, decoder `j24-l6-v2.5-o0.5-p0.5`, no hum veto. Public and synthetic sound only; the closed sets were not opened.

**The question.** In evenly doubled voice the network's line falls to exactly half for a moment and comes back. A rule on the finished line (`octaveWait.js`, no longer in the code) keeps such a fall back for at most .15 s: if the line returns, the piece is drawn an octave up, otherwise low, as heard. Does that calm the line without hiding real falls?

## What failed first

- **Setting A (first in the order) breaks what must not break**: 10 of 142 limits of "harm". So the plan asked for the careful setting C.
- **Setting C breaks 2 of the same 142 and helps too little**: 9 of its 79 limits of "help". So by the plan **no rule goes into the page**, B is not scored, and nothing else is tried.
- **Nothing here is "good enough for the test page".** Without a setting candidate 5 does not go there either (section 6 of the amendment); what happens next is a new decision.
- **The hum remedy of section 7 fails too** (below), whatever the rule.

## Why it cannot do much

Seen after the choice, over all voiced moments of the recordings; nothing was chosen by it. Where candidate 5 stands at half the truth, how did that piece of the line begin?

| | at half, % of the moments, women; men | the line begins low after a pause | a fall, at most .15 s | a fall, .15-.3 s | a fall, longer |
|---|---|---|---|---|---|
| real doubled vowels (R1), 140; 91 persons | 5.8; 5.5 | 50; 53 % | 5; 2 % | 16; 6 % | 28; 36 % |
| doubled voice made from readers (S1 + S3), 20; 20 | 12.6; 11.7 | 68; 55 % | 11; 13 % | 11; 15 % | 9; 18 % |
| held doubled notes (S4), 20; 20 | 59.1; 41.8 | 97; 93 % | 0; 0 % | 0; 0 % | 3; 7 % |

The rule reaches only falls out of a line that was right a moment ago, and only short ones. Half of the error or more is a syllable or note that is low from its first moment. A deep voice after a pause looks the same, so the rule leaves it alone on purpose. (These shares are over whole recordings; the cells below take the evenly doubled moments only.)

## The two settings

Right / half in % of the frames, octave steps a minute; in brackets the paired 90 % interval of the change against raw, persons drawn (half; steps). *Raw*: no rule. *Decided*: what stands in the end. *Live*: what stood at the tip when the message came.

| cell, persons, frames | raw | A decided | A live | C decided | C live |
|---|---|---|---|---|---|
| R1 real doubled vowels, women, 140, 13,996 | 86.7 / 13.2 / 33 | 87.7 / 12.2 / 24 (-1.6 to -.5; -15 to -5) | 89.8 / 10.0 / 22 (-4.2 to -2.3; -16 to -7) | 87.2 / 12.7 / 28 (-1.0 to -.2; -9 to -2) | 89.0 / 10.8 / 27 (-3.3 to -1.6; -10 to -2) |
| men, 90, 8,554 | 91.4 / 8.4 / 20 | 91.8 / 8.1 / 15 (-.7 to -.1; -8 to -1) | 93.1 / 6.7 / 15 (-2.9 to -.7; -10 to -1) | 91.6 / 8.3 / 18 (-.3 to 0; -5 to 0) | 92.6 / 7.2 / 18 (-2.2 to -.5; -6 to +1) |
| its most strongly doubled fifth, women, 88, 2,800 | 63.7 / 36.2 / 73 | 64.9 / 35.0 / 54 (-2.4 to -.3; -33 to -7) | 73.2 / 26.3 / 45 (-13.4 to -6.7; -46 to -12) | 64.2 / 35.6 / 64 (-1.6 to 0; -18 to -2) | 70.5 / 29.4 / 58 (-9.6 to -4.4; -28 to -4) |
| men, 47, 1,711 | 71.8 / 27.8 / 63 | 73.7 / 25.9 / 49 (-3.6 to 0; -30 to 0) | 79.7 / 19.4 / 49 (-12.7 to -4.4; -32 to +4) | 72.3 / 27.3 / 56 (-1.6 to 0; -22 to 0) | 77.3 / 21.9 / 60 (-9.6 to -2.5; -23 to +14) |
| R1 in a room, women, 140, 13,996 | 89.7 / 10.2 / 27 | 90.2 / 9.7 / 21 (-.8 to -.2; -10 to -3) | 91.6 / 8.1 / 18 (-2.8 to -1.4; -14 to -6) | 90.0 / 9.8 / 23 (-.6 to -.1; -8 to -2) | 91.2 / 8.6 / 20 (-2.2 to -1.0; -11 to -4) |
| men, 90, 8,554 | 89.6 / 10.0 / 25 | 90.3 / 9.3 / 18 (-1.4 to -.2; -13 to -3) | 91.6 / 7.9 / 15 (-3.3 to -1.2; -17 to -3) | 89.9 / 9.7 / 22 (-.7 to 0; -7 to -1) | 90.7 / 8.9 / 22 (-1.8 to -.5; -7 to -1) |
| S1 made doubled speech, women, 20, 21,531 | 86.4 / 12.2 / 37 | 87.9 / 10.8 / 21 (-1.9 to -1.0; -21 to -13) | 89.2 / 8.8 / 16 (-4.2 to -2.7; -26 to -17) | 87.4 / 11.3 / 27 (-1.3 to -.6; -14 to -8) | 88.4 / 9.7 / 24 (-3.2 to -1.9; -17 to -10) |
| men, 20, 19,893 | 89.9 / 9.1 / 33 | 91.2 / 7.8 / 18 (-1.8 to -.9; -20 to -11) | 92.3 / 6.5 / 15 (-3.2 to -2.0; -24 to -13) | 90.8 / 8.1 / 23 (-1.3 to -.6; -15 to -7) | 91.4 / 7.4 / 21 (-2.1 to -1.2; -17 to -9) |
| S4 held doubled notes, women, 20, 36,981 | 63.7 / 36.3 / 3 | 63.7 / 36.3 / 2 (0 to 0; 0 to 0) | 64.0 / 36.0 / 2 (-.4 to -.1; 0 to 0) | as A | as A |
| men, 20, 33,132 | 92.1 / 7.9 / 3 | 92.2 / 7.8 / 2 (-.2 to 0; -2 to 0) | 92.6 / 7.4 / 2 (-.8 to -.2; -2 to 0) | as A | as A |

The live line has less at half than the decided one because a wait that ends low stood high until then; at real falls the same thing is the harm.

### Every limit missed

| setting | limit | value | allowed |
|---|---|---|---|
| A, harm | a true fall by about an octave, right within .5 s, live: light voice into deep, women, webcam (n 167) | 98.2 -> 94.6 % | 2 points less |
| | the same in a room (n 167) | 98.2 -> 95.8 % | 2 |
| | into slow creak, men, room (n 282) | 97.9 -> 94.7 %; within .3 s 94.0 -> 77.3 | 2 |
| | true low parts of .15-.4 s drawn high in the end, men, room (n 317) | 4.7 -> 10.4 % | 4 points more |
| | ordinary held notes, women, room, live, at twice (n 53,849) | .17 -> .28 % | .1 more |
| | waits a minute in slow voice: webcam, women; men | 10.1; 13.6 | 8 |
| | the same in a room | 9.5; 15.8 | 8 |
| | the bench, live: simulated fry, men (19 speakers), quality | -2.1 (-3.6 to -1.2) | not below -2 and clearly so |
| A, help | octave steps against raw, R1, men, live | .75, 95 % interval .53 to 1.00 | .8, and surely fewer |
| | of the half that goes, turned into right, S3 clear, women, live | .77 | .8 |
| C, harm | into slow creak, men, room (n 282), as above | 97.9 -> 94.7 %; within .3 s 94.0 -> 84.8 | 2 |
| | waits a minute in slow voice, room, men | 8.4 | 8 |
| C, help | octave steps against raw, R1, decided, women; men | .85; .89 | .8 |
| | the same, live | .82; .89 | .8 |
| | R1 in a room, decided, women; men | .83; .86 | .8 |
| | the same, live, men | .86 | .8 |
| | of the half that goes, turned into right, live, women: S1; S3 clear | .79; .75 | .8 |

Counts: A 10 of 142 harm, 2 of 80 help; C 2 of 142 and 9 of 79 (with C one share is not formed, too little goes). Latest value: .200 s behind its usual moment for both (limit .225).

**Closest: C.** It hardly harms, but takes only 11-17 % of the steps out of real doubled vowels where 20 % were asked. A takes out 21-31 % and pays with real falls.

### Real falls

- F1, real recordings, falls that raw shows low, then drawn an octave high in the end: A 13 of 59 (women) and 2 of 46 (men); C 5 of 59 and 1 of 46 (limit 35 % together, 45 % each). Raw itself shows 47 of 110 and 11 of 60 high.
- F5, very fast yodels, low parts under .4 s drawn high in the end (reported, no limit), clean: raw 6.0; 7.6 %, A 15.6; 18.8, C 8.4; 10.1 (n 533; 536). In a room 13.5; 19.4 -> A 24.4; 33.6, C 16.9; 25.0.
- Ordinary speech, held and sung notes: no change worth a number, except the row above.

### The earlier limits

- The 92 of "what must not break": decided 0 missed with A and C. Live one, the same with both: webcam, from doubled into slow voice, late, men (8.1 -> 9.1 %, allowed 8.8).
- The 48 of the cure: raw misses 17, A 15 decided and 12 live, C 16 and 14. **Not cured.**
- D (right minus half in even doubled voice), women; men: raw 73.3; 77.3, A 75.2; 78.7 decided and 78.3; 81.4 live, C 74.5; 78.3 and 76.9; 79.9.
- The bench: the two guards candidate 5 misses without the rule stay missed and do not move (ordinary speech of men wrong in 1.03 %, worker .56; "as recorded", women, right in 97.3 %, worker 98.4). Selection score 71.00 -> 71.29 (A), 71.23 (C).

## Hum

The page draws the network's line also where the voice detector hears no voice, so a steady hum alone is drawn as a voice 13.7 % of the time after 5 s (allowed 5). The one remedy the plan allows gives the decoder the hum lines only while the voice detector hears no voice.

| read without the voice detector | hum alone after 5 s, shown | 120 held notes, right, women; men |
|---|---|---|
| no veto | 13.7 % | 99.9; 97.3 % |
| **the remedy** | .6 % | 99.2; **92.2** % |
| veto always | .4 % | 87.1; 80.6 % |

It cures the hum and costs men's held notes 5.1 points (allowed 1): in very even notes the voice detector itself hears no voice. No other guard moves. So this too fails, and the plan leaves the choice to the user.

## Thirty pictures

Of setting A: 15 random pieces of 3 s and 15 of the worst; then the worst of C as well.

- **Random**: in 14 of 15 the three lines are the same. In one the rule removes a false dip of a few hundredths of a second. Two still show a syllable at half that begins low after a pause, and in one the network itself misses a real fall at the end of a phrase.
- **Decided wrong where the network was right** (5): all are fast yodels in a webcam or a room; low notes of about .1-.15 s vanish into the high line.
- **Still wrong in real doubled vowels** (4): two stand at half for over a second, one of them from the first to the last moment. In the other two the measured truth goes below half and the network stays high. The rule touches none of the four.
- **Live wrong** (6): at the falls the tip stays high about .15 s too long, then drops. In one of C's (a woman between light and deep voice, webcam) the network itself draws several deep words an octave high.

## Checks

- Fresh posts of candidate 5 against the stored ones: 9,266 of 9,266 streams the same byte for byte. 8 against 32 bits: a pitch on one side only in .2 to 1.1 % of the values, over 10 semitones apart in .2 to .4 %.
- Raw gives round 2's verdicts: 0 of the 92, 17 of the 48, the same guards.
- The scorer with the rule switched off gives raw exactly.

## Not checked

- The F cells were made and the rule was run by the same person, against section 10 of the plan; no second pair of eyes has gone over either.
- F2-F5 are made sound; real falls are few (F1: 12 women, 10 men).
- Nothing on the page, no live exam, no 20 streams page against scorer: they were due only for a setting that passes.
- No private recordings, no closed set. The hum runs were made with a runner that is not in the repo.
