# Training: lines to read instead of a free talk. When does the next one come? (plan and result, 2026-12-28)

**User decision, 2026-12-28, 3:36 PM, after the first screen of the first visit:** "i don't like 'What did you do yesterday?' i (and i think most other people) would prefer to just read lines instead." So nobody is asked to make something up any more: where the visit asked for 20 seconds of free talk (its first screen, and "What will you do tomorrow?" near its end, both doors) it shows five lines, one after the other, drawn at random from 535 everyday sentences of 10 to 14 syllables, written for this page.

## 1. Plan (written before anything of it was counted)

One recording runs through all five lines; what is decided here is only when the next line stands there. The line before stays above it in small print, and a tap goes on at any time. So a step that comes too early cuts no sound and hides no word, and nothing on the page says which line was read.

- **The rule, one, not chosen among several:** a line is over 1.1 s after the last voice (`PAUSE_S`, as for the one sentence) once there was .4 of the voice that two machine voices need for it (`begunS` of the drawn sentence, [training-whole-sentence-2026-12-28.md](training-whole-sentence-2026-12-28.md): what has less is a cough). Not .775, "whole": whoever is hardly heard should not be held up, and half a line does no harm here.
- **Recordings:** the kept answers of the page's chain to the 176 readers of the score half of that note (70 women, 106 men; used before, so this is a check, not a new test) and its coughs.
- **Limits, women / men:** **L1** the next line comes before the sentence has ended: at most 1 %. **L2** it never comes by itself: at most 1 %. **L3** later than 1.5 s after the last voice: at most 5 %. **L4** five lines hold the 8 s of readable voice that the number beside the first chart needs (`todayS`): 95 % of the people, each with the voice of their own sentences scaled to five lines of the list's middle.
- **Said, without a limit:** how often a long breath inside a line (1.1 to 1.8 s, put in) brings the next one, and a cough before the first word.
- If L1 or L2 is missed, the rule does not go on the screen. If L3 or L4 is missed, it is written down, and for L4 a sixth line is added.

## 2. Result (counted once, after the plan was committed)

| | women | men | limit | |
|---|---|---|---|---|
| L1 the next line before the sentence has ended | 0.4 % | 0.3 % | 1 % | held |
| L2 it never comes by itself | 0 % | 0 % | 1 % | held |
| L3 later than 1.5 s after the last voice | 5.1 % | 5.5 % | 5 % | **missed, narrowly** (middle 1.19 / 1.20 s; 95 % within 1.51 / 1.53 s) |
| L4 five lines hold 8 s of readable voice | 100 % | 100 % | 95 % | held (least: 9.2 / 10.1 s; with four lines 98.6 / 100 % of the people) |

Said, without a limit: a long breath inside a line (1.1 to 1.8 s) brings the next one in **76.2 / 73.6 %**, a shorter one (.7 to 1.1 s) in 0.8 / 4.1 % (corrected the same day: 38.5 / 38.9 % stood here, which was both kinds together); a cough before the first word in 4.5 / 26.7 %; a laugh there in 59.1 / 50.0 %. Then the line before still stands above the new one, and one recording runs through all of them: nothing that was said is lost, but somebody may read a line that has just become small.

So the rule went on the screen, with five lines, L3 written down as missed. (Replaced the same day by the rule of section 3.)

**What this does not say.** The readers read sentences from books, one at a time, not five of these in a row; nobody has been counted on these screens. The voice of five lines is their own sentences' voice scaled to the middle of the list. And the visit no longer asks for one's own words anywhere: whether a new voice holds in free talk is neither practiced nor seen in it.

Again: `node scripts/training/whole-sentence/count.mjs … --half=score lines` (the folders: head of that script).

## 3. Addition to the plan: the last line (written before it was counted)

A review found what section 1 overlooks: "a step that comes too early cuts no sound" holds for four of the five lines. After the fifth the same rule ends the recording, so a long breath inside it, or a laugh before it, drops what comes after.

- **The rule for the last line, one, not chosen among several:** over 1.1 s after the last voice only once there was .775 of the voice that the line needs (what counts as a whole one for a drawn sentence, [training-whole-sentence-2026-12-28.md](training-whole-sentence-2026-12-28.md)), else after 2 s (`LONG_PAUSE_S`, as for the first visit's sentence). Lines 1 to 4 stay as they are.
- **Limits, women / men, the same recordings:** **M1** the turn over before the line has ended: at most 1 %. **M2** a long breath put in (1.1 to 1.8 s) ends it in at most half as many as with the rule of section 1 (at most 19 %). **M3** over later than 2.5 s after the last voice: at most 5 %; never: at most 1 %. Said without a limit: later than 1.5 s, and the cough and the laugh before the first word.
- Missed M1 or M3: the rule stays off the page and the text says what the old one drops. Missed M2: it is written down; the rule goes on the page if it is better than the old one.

**Counted once as written, and one thing in it was wrong.** M1 0.4 / 0.1 % (held), M2 18.0 / 15.5 % (held; the old rule 76.2 / 73.6, see the correction in section 2, so half of it is 38), M3 0.4 / 0 % and never 0 / 0 (held); later than 1.5 s 6.6 / 7.6 %. But "else after 2 s" also counts for a cough: before the last line it ends the turn in 52.3 / 50.0 % (a laugh 68.2 / 66.7), where the old rule did in 4.5 / 26.7 (59.1 / 50.0). That is no gain. **So, written before it was counted:** under .4 of the line's voice nothing ends the turn, as for the lines before. The same limits, and **M4**: a cough and a laugh before the last line end it no more often than with the old rule.

**Counted with that, women / men:** M1 0.4 / 0.1 %, M2 18.0 / 15.5 %, M3 0.4 / 0 %, never 0 / 0, M4 cough 0 / 18.3 % (old rule 4.5 / 26.7), laugh 45.5 / 36.7 (59.1 / 50.0): all held. Later than 1.5 s: 6.6 / 7.6 %.

**The same rule for all five lines** (decided after this count, so it is a choice, not a test). Section 1 took .4 because half a line does no harm. What was not seen then, because of the wrong number in section 2: a long breath inside a line brings the next one in three of four cases, not in two of five, and whoever stumbles over a new line does take such breaths. The careful rule does it in 18.0 / 15.5 %. Its price is L3, which was missed before and is missed by more now: later than 1.5 s in 6.6 / 7.6 % instead of 5.1 / 5.5 (limit 5); those wait .9 s longer. L1 and L2 stay held (0.4 / 0.1 and 0 / 0 %), L4 does not depend on it.
