# Whose voice is it, and has another voice begun

Test streams and scorers for small rules of the page (pure modules, each decided by a plan written before anything was scored):

| rule | code | plan | result |
|---|---|---|---|
| the pitch number starts afresh at a voice switch; the dome and the resonance row are told | none: no rule passed; the code is gone | [plan](../../measurements/voice-switch-prereg-2026-12-22.md) | [result](../../measurements/voice-switch-2026-12-22.md) |
| a reading made mostly from another voice says "catching up"; two that failed: a dive of the line stands apart, a quieter voice keeps one colour | `src/utils/catchingUp.js` `CATCHING_UP`; the other two are gone | [plan](../../measurements/last-fixes-prereg-2026-12-22.md) | [result](../../measurements/last-fixes-2026-12-22.md) |
| a much softer voice (a video, a call) is not the user's | `src/audio/ownVoice.js` `OWN_VOICE` | [plan](../../measurements/own-voice-prereg-2026-12-22.md) | [result](../../measurements/own-voice-2026-12-22.md) |

## When other weights of the pitch network come: one command

```
bash scripts/voice-rules/all.sh <weights.bin> <data> <out> [<EARS folders> <people.json>]
```

`<data>` = the public study data (the folders `dev`, `conf`, `ears`, `vvd`, `work/creak`), `<out>` = the folder with the streams, kept from the last run (it builds them when they are missing). The last two (the development people's folders with the files named in `sets.py` `PARTS`, and `{person: "F"|"M"}`) are needed
once, for the practice sessions and the free talk; without those streams that part is left out and said so. It runs the
network over all streams, two processes at a time, below normal priority (and the present detector, an hour's work, where a stream has no posts yet), and prints every candidate against every limit (one rule: `--only=shipped`).
The 23 EARS people nobody has opened are scored once, with the final weights:

```
python -I scripts/voice-rules/sets.py --data=<data> --out=<out>/closed --sets=closed,closed-same --ears=<their folders> --people=<{person: "F"|"M"}>
node --import ./scripts/session-oracle/lib/register.mjs scripts/voice-rules/posts.mjs --file=<weights.bin> --out=<out>/closed --sets=closed,closed-same --line
node scripts/voice-rules/own.mjs --out=<out>/closed --closed --only=shipped
```

## The parts

- `sets.py` builds the streams (its head lists the sets), `posts.mjs` writes what the page would hear and draw of each: the pitch network's line, the present detector's pitch and what is drawn of it, the voice detector, the level.
  It needs the voice detector's files once: `node scripts/fetch-firered-model.mjs`. `points()` in `lib.mjs` makes of them what is drawn: of the network (`net`), the present detector, which is the fallback (`ac`), or a perfect line (`truth`).
- `last.mjs --rule=catching|colour|low`: the small rules, and how much of real speech lies near the charts' lower end.
- `own.mjs`: the scenes with a user and another voice, from the posts of single recordings; `--practice` adds whole practice sessions of one person at their real loudness, `--fresh` / `--actors` the confirmation. The page gives no answer on the present detector's line, where the rule's first form missed two limits.
- `clue.py`: is there a second clue besides loudness (rooms measured near and far; needs the set `rooms`).
