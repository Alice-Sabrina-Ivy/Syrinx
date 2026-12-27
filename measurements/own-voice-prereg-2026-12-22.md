# Plan: whose voice is it (2026-12-22)

*(Edited 2026-12-24 for the public repository: some words were taken out. No number, limit or decision was changed.)*

Written and committed before any rule below was scored on this material.

A video or a call through the computer's speakers is a voice too: the pitch line, the resonance line and every reading follow it while the user is silent. The microphone hears it, so the page can only tell by how it sounds.
The first clue is loudness: the user is usually much louder at their own microphone. This plan is about one rule, `src/audio/ownVoice.js`: is this stretch of voice the user's?

**What a "no" does:** the line is drawn thin and grey, never hidden, and does not count: not for the number, level, meters, "Likely heard as", the start of the resonance row, or session figures. **The wrong mistake is to take away the user's
own voice.** So the limits on that side come first, and a "no" ends by itself.

## The rule

Voiced moments (25 ms) of the pitch line with the loudness of their sound. An **utterance** ends after 0.25 s without a voice. Its loudness is the 80th percentile of its last 1.2 s of voice; the user's own loudness is the 70th percentile of the last 8 s of
voice that counted as theirs. An utterance is the user's while its loudness is at least (own loudness - **limit** + 2) dB; the 2 dB are the usual distance of the two percentiles. In the first 0.15 s of an utterance the last answer stays, unless it is loud enough at
once. There is no answer (null, treated as the user's) before 0.5 s of voice were heard. **A "no" expires:** after as much refused voice as the user's voice heard so far, at least 8 s and at most 20 s, the rule starts over with the voice it hears.

Not in the rule: who is speaking. No voice print is made.

**Candidates: a limit of 10, 12 or 14 dB.** Everything else is as in an earlier comparison on the present detector's voicing (other rules: per moment; faster expiry), where this form was the best one: on 40 other readers it let 52 / 4 / 2 % of another voice through at
14 / 18 / 22 dB under the user's, and 2 of 40 people lost more than 20 % of their low voice after their high one. The same people are used here again; new is the voicing (the pitch network's), the room noise, and every test marked *.

## Material (public)

- **Readers:** 40 LibriSpeech dev-clean and 40 train-other-500 readers (half women), 50 s each at an ordinary loudness over room noise 30 dB under it, and another 22 s each at 10, 14 and 18 dB less over the same noise.
- **EARS**, 40 people (half women), the same passage in the usual, a high, a low and a loud voice at each person's real loudness, over the same noise.
- **Fresh, opened once, after the choice is committed:** 66 LibriSpeech dev-other / test-other readers, the same way.
- **Closed, not opened here:** 23 EARS people, scored once by the same command with the final pitch network.

Voicing: the pitch network through the app's kernel with the voice detector's gate (stand-in weights; repeated with the final ones by one command, `scripts/voice-rules/README.md`, and the limits are checked again then). Counted a second time on the present detector.

## Tests and limits

A share is always a share of the voiced moments; "loses more than 20 %" = more than 20 % of the voiced moments get a "no". Women and men are printed apart; limits marked (each) must hold for both.

**Another voice is not let through.** 20 s of a user, then 12 s of another reader's voice alone (two other readers per user, 160 pairs):

| | limit |
|---|---|
| 18 dB under the user | at most 10 % let through (median), at most 30 % in the worst tenth (each) |
| 10 and 14 dB under; 6 and 22 dB by calculation | reported |

**The user keeps their voice:**

| test | limit |
|---|---|
| nothing changes, 50 s | at most 1 of 40 loses more than 5 % (each) |
| high voice, then low (EARS, 15 s then 12 s) | at most 3 of 40 people lose more than 20 % (the build plan's 2 of 27) |
| loud voice, then usual | at most 6 of 40 (the build plan's 4 of 27) |
| *usual deep voice, then a light voice 8 dB softer than it | at most 6 of 40 |
| a loud start: 4 s at +14 dB, then usual | at least 80 % of the next 10 s kept (median, each) |
| *twice as far from the microphone (6 dB less), from one moment to the next | at most 2 of 80 lose more than 20 % |
| *any lasting change, down to 20 dB | the voice counts again after at most 20 s of voice, for everyone |
| *10 dB less; loud voice, then low; a 2 s laugh or shout at +14 dB, then usual | reported |

**Reported, no limit:** *a video first, for 20 s, then the user (kept?) and then the video again (let through?); *a video of 60 s while the user is silent, per 10 s; *user and video in turn every 5 s for 2 minutes; whispering (no pitch, so nothing to refuse:
the share of whispered time with a "no" from the network's rare values).

## Choice

Among the limits (10, 12, 14 dB) that keep "18 dB under": the one with the fewest people losing more than 20 % in the three EARS tests with a limit, added up; if equal, the larger one (it refuses less).
**Passed** = the chosen one keeps every limit on the development readers, and on the fresh ones the 18 dB row and the rows of the readers (nothing changes, loud start, twice as far). **Failed** = anything else: the rule stays off (`OWN_VOICE` null), and the
page advises headphones.

## A second clue (exploration, not a candidate yet)

Loudness cannot tell a video apart that is as loud as the user, and it cannot know who spoke first. So, separately and after the rule above is scored: does the sound of the room help? Real impulse responses of rooms (OpenSLR 28: REVERB, Aachen, RWCP; the same room
near and far) make a near user and a far loudspeaker out of public voices. Looked at: how fast the sound falls after a syllable, treble against middle, the peakedness of the prediction residual, the voice detector's certainty; each as "how much farther than the user
so far", over 1 s and over 3 s of voice. A clue is worth a rule only if, at equal loudness, it tells near and far apart (area under the curve) by at least **0.90** in rooms and voices it was not tuned on, women and men each, while the same person's change of voice (usual, high,
low, loud) and the user's own moving to twice the distance look like "farther" in at most 5 %. Then an amendment with candidates follows before anything is scored with it. Otherwise the note reports the numbers and the rule stays with loudness.

## Amendment 1: how soon a "no" expires early in a session (2026-12-22, 3:12 AM; before any rule below was scored)

**What the first scoring showed** (development material, the pitch network's voicing). 10 dB: misses "a loud start" (the next 10 s kept: women 40 %, men 17 %) and "loud voice, then usual" (11 of 40 lose more than 20 %). 12 dB: keeps every limit but "a loud start" (women 70 %,
men 55 %; needed 80 %). 14 dB: lets too much of a voice 18 dB softer through (worst tenth 50 %). So by the plan: failed, by one limit. The fresh readers have not been built or opened.

**Why.** After 4 s of a loud voice the rule knows very little, yet it holds on to it for 8 s of refused voice. Trust in "how loud the user is" should grow with what was heard.

**The change.** A "no" expires after `own x min(1, own / T)` s of refused voice, where own = the user's voice heard so far (s), and after 20 s at most; the least of 8 s is gone. **T = 5 or 8 s.** After T s of voice nothing changes against the rule above. Also, what was first
taken for the user can still turn out to be somebody else (`since`) when an expiry happened before own reached T; until now no expiry was allowed before it.

What it costs is known: when the user has said only a few words and then a video begins, the video counts after a few seconds. The user's own louder voice counts at once whenever it comes back. To see it, one more reported row: 4 s of the user, then 12 s of another voice at -18 dB.

**Candidates:** limits of 10, 12, 14 dB with T = 5 and 8 s: six rules. Tests, limits, choice (if equal, the larger limit, then the larger T) and the confirmation on the fresh readers as above. If none passes, the rule stays off.

**Chosen on the development material (3:14 AM, before the fresh readers were built or opened): 12 dB, T = 8 s.** It is the only one of the six that keeps every limit on the pitch network's voicing (18 dB softer: let through 3.1 / 2.9 % in the median, worst tenth 22.4 / 12.3 %, women / men;
a loud start: 86.7 / 84.6 % kept; 6 people over the three EARS tests). The fresh readers are scored once with it.

## Amendment 2: how loud the user is, remembered for longer (2026-12-22, 4:47 AM; before any rule below was scored)

**What a review found in the rule of amendment 1** (12 dB, T = 8 s; reproduced, nothing in the page calls it yet). It knows only the user's last 8 s of voice, so about 8 s of a louder voice make the user's usual voice somebody else's. 40 people (EARS, development) in one session of 17 short parts at their real
loudness lose 3.6 / 8.5 % of their voice (median, women / men), the worst 32 / 30 %; of calm talk after 12 s of angry talk 11 of 20 women and 15 of 20 men lose more than 20 %. In 80 readers 20 s usual, x s at +14 dB, usual again: 3 / 3, 13 / 17, 23 / 23 of 40 lose more than 20 % at x = 6, 8, 10 s.
A soft and a loud voice of one person in turn (8 s each, 14 dB apart): the soft one is refused again in every round, 27 / 26 of 40 lose more than 20 % of the eighth. A loud start of 8 s (not 4) leaves 59 / 46 % of the next 10 s. An hour of silence does not make the old loudness any older. The tests above could not see this: their
shouts lasted 2 s, their loud start 4 s. So that rule **failed**, whatever the tables say, and `OWN_VOICE` goes back to null until the outcome of this amendment.

**What cannot be told apart by loudness:** "soft, then loud, then soft again" is the user who laughed, and it is a video that ran before the user spoke. The wrong mistake is to take away the user's voice, so a softer voice that has once counted keeps counting while it is remembered. The price is known: a video that ran first is not refused later
(the first rule let 8 % of it through), and a video in turn with the user counts once 20 s of its voice were refused.

**The rule now.** Every voiced moment carries the loudness of its utterance (as before: the 80th percentile of its last 1.2 s).
- **How softly the user speaks:** of the moments that counted as theirs, the last `memoryS` seconds of voice, none older than 5 minutes, the level under which the softest `share` of them lie (never more than `longestS` seconds of them: what was refused for so long and then counts must count from then on). An utterance is refused when it is more than `belowDb` softer than that. (One reader's softest sixth lies about 4 dB under their usual loudness, so
  6, 8, 10 dB here are roughly the 10, 12, 14 dB of before.)
- **Nothing is refused** before `trustS` seconds of the user's voice are remembered. That is the loud start.
- **A "no" ends** when the refused moments of the last 5 minutes add up to 20 s (`longestS`), in one go or in many; the user's own voice does not take them back any more. The refused voice then joins what the user sounds like; nothing is forgotten.
- What an utterance's first 0.15 s cannot decide yet teaches nothing.
- `since()` ("what was heard first was somebody else, begin again") goes: a louder voice is no proof of it. In the 40 sessions of one person it moved for 5 women and 11 men.

**Candidates:** `belowDb` 6, 8, 10; `memoryS` / `share` 120 / 0.15 or 200 / 0.1; `trustS` 10, 12; `longestS` 12, 20. 24 rules.

**More material.** *Development:* the same 40 EARS people in two **practice sessions** each, at their real loudness: usual voice, laugh, neutral, sad, calm, puzzled, angry and content talk, low, high and loud reading, clearing the throat, filler words, singing, 5 to 22 s each; once in a fixed order, once in an order drawn per person. *Fresh, opened
once, after the choice is committed:* the 40 readers of LibriSpeech test-clean (as the readers above), and the 91 actors of CREMA-D (ODbL, evaluation only), whose twelve sentences exist in a neutral and in an angry voice at their real loudness.

**Limits** (all of them; "each" = women and men each):

| test | limit |
|---|---|
| another voice at -18 dB, 12 s, after 20 s of the user and after 50 s | let through at most 10 % (median), 30 % (worst tenth), each |
| nothing changes, 50 s | at most 1 of 40 loses more than 5 % (each) |
| high voice, then low; loud, then usual; usual deep, then a light one 8 dB softer (EARS) | at most 3, 6, 6 of 40 lose more than 20 % |
| twice as far from one moment to the next | at most 2 of 80 lose more than 20 % |
| any lasting change, down to 20 dB | the voice counts again after at most 20 s of voice |
| a loud start of 4, 8 **and** 12 s at +14 dB | at least 80 % of the next 10 s kept (median, each) |
| *20 s usual, 6, 12 or 20 s at +14 dB, 20 s usual | at most 2 of 80 lose more than 20 % of the last 20 s, for each length |
| *practice sessions, two per person | of the whole session lost: at most 1 % in the median, 5 % in the worst tenth (each) |
| *one person's loud and soft voice in turn, 14 and 16 dB apart, 8 rounds of 8 + 8, 15 + 15 and 40 + 10 s | nobody loses more than 20 s of voice in all; of rounds 5 to 8 at most 2 of 80 lose more than 20 % |
| *20 s of the user, 6 minutes of silence, then 14 dB softer (the microphone was moved) | at most 2 of 80 lose more than 20 % of the next 20 s |

Reported: another voice at -6, -10, -14, -22 dB; a video that ran first; a video of 60 s; user and video in turn; the first 4 s of the user, then a video; loud then low; whispering.

**Choice:** among the rules that keep every limit, the one with the fewest people losing (more than 20 % in the three EARS tests, plus more than 5 % of a practice session); if equal, the one that lets least of a video through in "user and video in turn at -18 dB"; if still equal, the larger `belowDb`.

**Passed** = it keeps every limit on the development material, and on the fresh people: the rows of the readers (all but the EARS rows and the practice sessions; "of 80" becomes 2 of 40), and with CREMA-D's actors (1) neutral, angry, neutral again: at most 5 of 91 lose more than 20 % of the last part; (2) an angry start of 4, 8, 12 s: at least
80 % of the next 10 s kept (median, each); (3) neutral and angry in turn, 8 rounds of 8 s each: nobody loses more than 20 s in all, and at most 5 of 91 more than 20 % of rounds 5 to 8. **Failed** = anything else: `OWN_VOICE` stays null, and the page advises headphones.

**Chosen on the development material (5:05 AM, before the fresh readers and actors were built or opened): `belowDb` 8, `memoryS` 120, `share` 0.15, `trustS` 10, `longestS` 12.** Two of the 24 rules keep every limit; this one loses 8 people, the other (6, 200, 0.1, 10, 12) 9. Another voice at -18 dB: let through 2.5 / 2.6 % in the median,
22.5 / 19.3 % in the worst tenth after 20 s of the user; practice sessions: 1 of 80 loses more than 5 % (6.6 %). The fresh people are scored once with it.

**After the confirmation: a mistake in the code, no change of the plan (5:20 AM).** With the rule switched on, its unit test showed that a voice 16 dB softer was refused for 24 s in all, not 12. The first moments of the utterance after a refused one were stored with their own, loud level among the refused ones, against "what an utterance's first 0.15 s
cannot decide yet teaches nothing", so the refused voice did not count from then on. Corrected; no number was touched. All 24 rules were scored again on the development material (the same two keep every limit, the same one is chosen, 8 people), and the chosen one a second time on the fresh people: every row is the same to the decimal
but "most lost, 40 + 10 s in turn", 17.6 → 13.2 and 14.1 s. Strictly, the fresh people have now been scored twice.

## Amendment 3: the user's second voice, softer than the first (2026-12-23, 10:25 AM; before the rows it decides by were scored)

**What was seen.** On candidate 5's line the plan's choice was made again and named the other rule that keeps every limit, 6 dB, 200 s, 0.1 instead of 8 dB, 120 s, 0.15 (both with 10, 12 s); the page has it since this morning. Without the wait at a fall to half the choice is the same (scored today).
An independent check then let 47 readers go on softer after 25 s. At 10 dB the share taken for somebody else rises from 10.7 to 19.0 % (25 women) and from 8.8 to 18.0 % (22 men), people losing over 20 % from 4 to 6 and from 2 to 8; at 6 dB nobody loses that much with either rule. In the choice's own reported row
(10 dB less after 15 s) it is 0 and 1 of 40 with the rule before, 6 and 3 with the rule now; on the fresh readers 4 and 0 of 20, 6 and 2. **The plan has no limit for this**, though its first sentence on limits says that taking away the user's voice is the wrong mistake. People who practise two voices, one of them soft, are whom the page is for.

**What is decided, and between what.** Only between these two rules; no new constant. The rows are new: 40 people (EARS, development), their real deep and light voices, 15 s of the one, then 12 s of the other, 10 and 12 dB softer than the first: deep then light, light then deep. Four rows, 160 cases.
**The page goes back to 8 dB, 120 s, 0.15 if the rule now loses at least 4 people more over the four rows together** (more than 20 % of the second voice); otherwise it keeps 6 dB, 200 s, 0.1.

**The price of going back is known and accepted beforehand:** the limit "another voice 18 dB softer, after 20 s of the user, worst tenth at most 30 %" is then missed on the development readers (34.5 / 33.2 %; on the fresh ones 9.5 / 6.6 and kept). So by the plan's own words the rule before is then no pass on this line but an exception,
on trial like the network's weights; what it lets through is a video's voice, for at most the 12 s after which it counts with either rule. With the final network all of this is scored again.

**Outcome (10:26 AM): back to 8 dB, 120 s, 0.15.** People losing over 20 % of the second voice, of 40 (women + men), the rule before / the rule now: deep, then light 10 dB softer 4 + 2 / 5 + 2; light, then deep 10 dB softer 0 + 5 / 1 + 6; deep, then light 12 dB softer 8 + 4 / 10 + 3; light, then deep 12 dB softer 2 + 7 / 4 + 6.
Together 32 / 37 of 160, one more than the four asked. A small difference, and a voice 12 dB softer loses with both. (The time in this heading said 10:27 AM when it was committed at 10:25; corrected.)
