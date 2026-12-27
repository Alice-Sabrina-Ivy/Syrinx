# The closed check: run sheet

Plan: [closed-check-prereg-2026-12-25.md](../../measurements/closed-check-prereg-2026-12-25.md). One run, mostly on people nobody has looked at (some of those with real creak were used in earlier studies), the new page beside the live one. The closed people are used up by it: there is no second run with other settings.

`run.sh` does everything. Paths of the study's PC are given on the command line and stand in no file here.

```
bash scripts/closed-check/run.sh --commit=<frozen commit> --study=<study folder> --out=<empty folder> --models=<folder with cmvn.ark and fireredvad_stream_vad_with_cache.onnx> <step>
```

Before the first step:

1. The branch of this check is merged into the branch of the page. **Freeze the page there**: the commit that goes to the pull request, or one whose `src/` is the same. A later change of `src/` that touches pitch, resonance or what is drawn makes the result a statement about an older page; the note must then say so.
2. 8 GB free on the disk, nothing else heavy on the PC, the study's `slot.py` running as usual. No network is used: if a voice model is missing the program stops, it fetches nothing.

| step | what it does | opens closed people |
|---|---|---|
| `tree` | a clean worktree of the frozen commit, the live version (`origin/main`, cfbce00e) beside it, the weights compared with their published sha256; every file that the plan froze must be as the plan's commit has it; sha256 of all of it in `frozen.txt` | no |
| `dry` | a quarter of the practice people through every program on the frozen commit, and the planted answers. Compared with `dry.json`, the same run when the plan was written: the live page must read the same (it stops if not). The new page may differ by what was changed in it since; if it differs by more than 2, find out why before `open` | no |
| `look` | asks whether the closed files are there (names only) | no |
| `open` | packs archive 9 (readers with nothing in another archive), measures them, cuts all sets | **yes** |
| `pages` | both versions hear everything; then the networks alone | |
| `score` | tables, limits, verdict, the sentences for the cards and the pull request | |
| `delete` | asks once, then deletes the closed archive, everything cut from it and the worktree | |

Time, one unit of the queue (`--units=2`: both versions of the page at once), without waiting for the queue:

| `tree` | `dry` | `look` | `open` | `pages` | `score` | `delete` |
|---|---|---|---|---|---|---|
| 10 s | about 30 min | 1 s | about 20 min | about 1 h 25 min (55 min) | 1 min | 10 s |

So about 1 h 50 min from `open` to the tables, and the half hour of `dry` before it.

`look` says MISSING for something: the end of section 2 of the plan says what then. Without archive 9 there is no check. For another part give `--without=<sets>` (its sets: `real`, `read`, `doubled`, `svd` with the healthy speakers, `ears`, `silence`) to `look` and `open`; the tables and sentences then name it as not run.

**If `tree` says that a frozen file has changed**: read the change. If it cannot move a number, write a dated line about it at the end of the plan and commit that, before `open`; the plan's last commit is what counts as frozen. If it can, take the plan's file back.

**A broken run** goes on where it was: give the same command again. Finished sets, recordings and answers are left alone. After a crash of the PC look at `log.txt` for the last finished step. If it crashed while the archive was packed, the first try of `open` ends with `FileExistsError`: it finds the links of the broken run and removes them, and the second try goes on. Never delete a finished recording to run it again, except all of them, when the program itself was at fault; the note then says what was wrong and that it was repeated.

**What may be done after `open`:** repair a program that stops. Commit the repair together with a dated line about it at the end of the plan, then `git -C <out folder>/tree checkout <that commit>`, run `tree` and `dry` with it (`dry` only scores again), and give the step again. **What may not:** change a rule, a limit, a set, a seed, a network or the page. A fault in a scorer that changes numbers is repaired, and both results are reported.

`score` writes `result/tables.md` (goes into the measurement note), `result/words.md` (goes unchanged into the model cards and the pull request) and `result/result.json`. Before they are used, read `out.txt` for `FAULT` and `not made`: a part that did not run is named as "not run", in the note and in the sentences.

Then, in this order: commit the note, read it once against `result.json`, run `delete`, and change the cards and the pull request text (the sentence for the pull request says that the recordings have been deleted). In the same commit as the note change the two texts of the repository that say the networks have not been confirmed on such people: `README.md` ("What draws the lines, and where they fail": "neither has been confirmed on voices that played no part in making or choosing it") and `CLAUDE.md` (rows "Pitch network" and "Resonance network": "nor confirmed on fresh voices", "none was confirmed on fresh voices"). The note gives the breaks up to 300 ms of both pages and their difference beside the limit on breaks, which cannot be missed (plan, section 11).
