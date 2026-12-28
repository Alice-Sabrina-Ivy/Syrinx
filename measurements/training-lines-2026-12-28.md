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

Said, without a limit: a long breath inside a line (1.1 to 1.8 s) brings the next one in 38.5 / 38.9 %; a cough before the first word in 4.5 / 26.7 %; a laugh there in 59.1 / 50.0 %. Then the line before still stands above the new one, and one recording runs through all of them: nothing that was said is lost, but somebody may read a line that has just become small.

So the rule is on the screen, with five lines. L3 is written down as missed; nothing was changed for it.

**What this does not say.** The readers read sentences from books, one at a time, not five of these in a row; nobody has been counted on these screens. The voice of five lines is their own sentences' voice scaled to the middle of the list. And the visit no longer asks for one's own words anywhere: whether a new voice holds in free talk is neither practiced nor seen in it.

Again: `node scripts/training/whole-sentence/count.mjs … --half=score lines` (the folders: head of that script).
