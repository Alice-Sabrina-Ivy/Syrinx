# Line truth: is a jump of the pitch line false, and what does a calmer line cost?

The exam of the finished page (`../live-check/`) calls a step of 8 semitones or more within .3 s a false jump when its reference did not go there. Real creak,
where the reference is undecided or an average over five pulses, is counted against the line that way. The tools here ask the vocal folds themselves
(laryngograph) wherever there is one, keep "false", "true", "strong pulses of a doubled voice" and "nobody can say" apart, and count what a rule that takes
short pieces away would lose. No browser: about 0.1 s of processor for a second of sound.

```
# the line a version draws: its real pitch worker, DSP worker and hook on a clock of their own -> <out>/<id>.json (the format is at the top of the file)
node scripts/line-truth/session.mjs --list=<rows.json> --out=<dir> [--src=<another tree's src>] [--part=0/2]
# is that what the built page draws? against recordings of ../live-check/run.mjs
node scripts/line-truth/same-as-page.mjs --scenes=<scenes> --exam=<its --out> --session=<dir> --style=new|live
# the counts, as many lines side by side as you like
node scripts/line-truth/meter.mjs --list=<rows.json> --lines=live:<dir>:live --lines=new:<dir> [--lines=<a rule>:<dir>] [--out=<json>] [--strays=<json>] [--group] [--against=new]
# does a calmer line keep what its plan asks (measurements/calm-line-choice-prereg-2026-12-24.md)? every limit, women and men apart, then the plan's choice
# (none of its settings did, and the rule is not in the app: --lines takes the lines of whatever rule is tried next, against a new plan)
node scripts/line-truth/limits.mjs --list=<rows.json> --page=<dir> --live=<dir> --lines=A:<dir>,B:<dir> [--out=<json>]
node tests/live-check/line-truth-test.js
```

Versions that differ only in what the page makes of the pitch worker's messages are drawn ten times as quick with `--posts=<dir>`: the first run keeps the messages,
the next ones read them (the same bytes come out; about 6 MB a minute of sound).

A rule on the finished line is scored by writing its own `<id>.json` with changed `points` (and `looks`, if the number changes) into another folder. A point's
fourth value is the moment it can be seen: a rule that waits has to add its wait there, or the delay after a change of register comes out too short. A line
that lies later than the page's 80 ms is told so with `--late=<name>:<ms>`.

- `truth.mjs`: true short pieces (40 ms to .3 s, 8 semitones or more from what is beside them: creak at a phrase's end, creak inside, leaps), true changes
  of register, and what a stray piece was: `true`, `doubled`, `half`, `double`, `multiple`, `other`, `silent`; `unsure` / `undecided` where nobody can say.
  Without a laryngograph the sound alone cannot tell real creak from a mistake (tried: whether it repeats at the line's period; no better than guessing), so
  those pieces stay undecided and are counted apart.
- `look_set.py`: recordings with a laryngograph the study had used before, to look at what stray pieces are. Not for choosing or confirming a rule.
- `deciding_set.py`, `deciding-set.json`: the set that decides, its people and checksums. **Spent for the calmer line** (2026-12-24, four settings): a new rule
  needs other sounds. It still serves to compare a finished page with another one.

Two runs of the same page do not make the same jumps: where the 25 ms pieces of sound begin moves single readings (the live version agrees with itself in 92 % of
moments, 99.6 % when they begin at the same place). Compare lines from the same `--list`, and few jumps not at all.
