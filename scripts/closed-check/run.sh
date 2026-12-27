#!/bin/bash
# run.sh -- the closed check in one go (README.md says what each step does; measurements/closed-check-prereg-2026-12-25.md is the plan).
#   bash scripts/closed-check/run.sh --commit=<the frozen commit> --study=<study folder> --out=<empty folder, 8 GB free> --models=<folder with FireRedVAD's two files> [--live=<commit of the live version>] <step> ...
# steps, in this order: tree  dry  look  open  pages  score  | later, after the result is written down: delete
#   "all" = tree dry look open pages score. Every step goes on where it broke off: give the same command again. Nothing closed is opened before the step "open".
# --without=ears,read: sets whose recordings are gone (the plan, end of section 2). Heavy work goes through the study's slot.py, one unit; --units=2 lets the two versions of the page run side by side.
set -u
LIVE=cfbce00e; UNITS=1; COMMIT=""; STUDY=""; OUT=""; MODELS=""; WITHOUT=""; STEPS=()
for a in "$@"; do case "$a" in --commit=*) COMMIT="${a#*=}";; --study=*) STUDY="${a#*=}";; --out=*) OUT="${a#*=}";; --models=*) MODELS="${a#*=}";; --live=*) LIVE="${a#*=}";; --units=*) UNITS="${a#*=}";; --without=*) WITHOUT="${a#*=}";; --*) echo "unknown: $a"; exit 2;; *) STEPS+=("$a");; esac; done
[ -n "$COMMIT" ] && [ -d "$STUDY" ] && [ -n "$OUT" ] && [ -d "$MODELS" ] && [ ${#STEPS[@]} -gt 0 ] || { sed -n 2,8p "$0"; exit 2; }
[ "${STEPS[*]}" = all ] && STEPS=(tree dry look open pages score)
HERE="$(cd "$(dirname "$0")/../.." && pwd -W 2>/dev/null || pwd)"; PY="$STUDY/venv/Scripts/python"; T="$OUT/tree"; L="$OUT/live"; mkdir -p "$OUT/weights"; LOG="$OUT/log.txt"
say() { echo "$(date '+%-I:%M %p') $*" | tee -a "$LOG"; }
stop() { say "STOPPED: $*"; exit 1; }
heavy() { "$PY" -I "$STUDY/work/bin/slot.py" --units=1 --who=closed-check -- "$@" >> "$OUT/out.txt" 2>&1; }
sums="7f58a49a3c5d318236360d0aab2539ee3a9d2c613b454343251ecfdd7c8a116b  pitch-c5.bin
863675ca1ec8f99bcef1ef8eb75208ec64a5cea7ef862d8852cbc613980a19e8  resonance-p1-a.bin"
# what the plan froze: the programs of the check, the makers and scorers that it uses, the plan itself
FROZEN="scripts/closed-check scripts/resonance/net-bench scripts/pitch/net/score.py scripts/pitch/net/sets.py scripts/pitch/net/closures.py scripts/pitch/net/even_real.py scripts/pitch/net/common.py scripts/line-truth/lib.mjs scripts/line-truth/meter.mjs measurements/closed-check-prereg-2026-12-25.md"

make_() { heavy "$PY" -I "$T/scripts/closed-check/make.py" "--data=$STUDY" "$@"; }
one() { # one <folder> <new|live>: a version of the page over all recordings of <folder>
  local src="$T/src"; [ "$2" = live ] && src="$L/src"
  heavy node "$T/scripts/closed-check/replay.mjs" "--src=$src" "--weights=$OUT/weights" "--list=$1/replay.json" "--out=$1/$2" && heavy node "$T/scripts/closed-check/page.mjs" "--src=$src" "--weights=$OUT/weights" "--in=$1/$2"
}
both() { if [ "$UNITS" -ge 2 ]; then one "$1" new & local p=$!; one "$1" live; local r=$?; wait $p && [ $r = 0 ]; else one "$1" new && one "$1" live; fi; }
answer() { # the networks' own lines
  heavy node "$T/scripts/closed-check/answers.mjs" "--bench=$1" "--raw=$1/raw" --name=P1 "--net=$OUT/weights/resonance-p1-a.bin" "--gate=$1/new" || return 1
  [ ! -f "$STUDY/work/resonet/out/resonance-n3.bin" ] || heavy node "$T/scripts/closed-check/answers.mjs" "--bench=$1" "--raw=$1/raw" --name=N3 "--net=$STUDY/work/resonet/out/resonance-n3.bin" --sets=clean,live
}
judge() { heavy "$PY" -I "$T/scripts/closed-check/score.py" "--bench=$1" "--new=$1/new" "--live=$1/live" "--raw=$1/raw" "--consts=$STUDY/work/resonet/raw/P1-int8/const.json" "--n3-consts=$STUDY/work/resonet/raw/N3-int8/const.json" "--out=$2" "${@:3}"; }

step_tree() {
  [ -d "$T" ] || git -C "$HERE" worktree add --detach "$T" "$COMMIT" >> "$OUT/out.txt" 2>&1 || stop "no worktree of $COMMIT"
  [ "$(git -C "$T" rev-parse HEAD)" = "$(git -C "$HERE" rev-parse "$COMMIT^{commit}")" ] || stop "$OUT holds another commit: take an empty folder"
  [ -z "$(git -C "$T" status --porcelain)" ] || stop "the worktree is not clean"
  local plan; plan="$(git -C "$T" log -1 --format=%H -- measurements/closed-check-prereg-2026-12-25.md)"; [ -n "$plan" ] || stop "the plan is not in $COMMIT: merge the branch of the closed check first"
  git -C "$T" diff --quiet "$plan" HEAD -- $FROZEN || stop "a frozen file is not as the plan's last commit ($plan) has it: $(git -C "$T" diff --name-only "$plan" HEAD -- $FROZEN | tr '\n' ' ')"
  [ -e "$T/node_modules" ] || powershell -NoProfile -Command "New-Item -ItemType Junction -Path '$T/node_modules' -Target '$HERE/node_modules'" > /dev/null || stop "node_modules"
  cp "$STUDY/work/final/hf/syrinx-pitch-net/pitch-c5.bin" "$STUDY/work/final/hf/syrinx-resonance-net/resonance-p1-a.bin" "$OUT/weights/" && (cd "$OUT/weights" && echo "$sums" | sha256sum -c --quiet) || stop "the weights are not the published ones"
  mkdir -p "$T/build/models/firered" "$T/public/pitch-net" "$T/public/resonance-net" "$L"; cp "$MODELS"/cmvn.ark "$MODELS"/fireredvad_stream_vad_with_cache.onnx "$T/build/models/firered/"; cp "$OUT/weights/pitch-c5.bin" "$T/public/pitch-net/"; cp "$OUT/weights/resonance-p1-a.bin" "$T/public/resonance-net/"
  [ -d "$L/src" ] || git -C "$HERE" archive "$LIVE" src public/resonance-lab package.json | tar -x -C "$L" || stop "no live version $LIVE"
  { echo "commit $(git -C "$T" rev-parse HEAD)"; echo "plan $plan"; echo "live version $(git -C "$HERE" rev-parse "$LIVE")"; (cd "$T" && git ls-files src $FROZEN scripts/resonance-line scripts/voice-rules scripts/live-check/score.mjs tests/audio/small-react.js | tr '\n' '\0' | xargs -0 sha256sum); (cd "$OUT/weights" && sha256sum *.bin); (cd "$L" && find src -type f | sort | tr '\n' '\0' | xargs -0 sha256sum); (cd "$STUDY/work" && sha256sum resonet/raw/P1-int8/const.json resonet/raw/N3-int8/const.json creak/creak.py creak/gen.py pitchnet/bench/creak2.py suppress/suppress.py pitchdouble/split.py data/pack_more.py data/measure.py); } > "$OUT/frozen.txt"
  say "tree: $COMMIT is there, clean, with the plan's own files; $(wc -l < "$OUT/frozen.txt") lines of sha256 in frozen.txt ($(sha256sum "$OUT/frozen.txt" | cut -c1-16))"
}
step_dry() { # a quarter of the practice people through every program, and the planted answers
  local D="$OUT/dry"; [ "$(cat "$D/ok" 2>/dev/null)" = "$COMMIT" ] && { say "dry: done before"; return; }; rm -f "$D/ok"
  make_ --mode=practice --few "--out=$D" && both "$D" && answer "$D" || stop "dry run: see out.txt"
  judge "$D" "$D/result" "--as=$T/scripts/closed-check/dry.json"; case $? in 0) ;; 5) stop "the live page does not read the practice people as it did when the plan was written: the programs no longer do the same (out.txt)";; *) stop "dry run, scoring: see out.txt";; esac
  judge "$D" "$D/result" --plant || stop "a planted answer was not seen: see out.txt"; echo "$COMMIT" > "$D/ok"; say "dry: every program ran on the frozen commit, every planted answer was seen. $(grep "SAME AS" "$OUT/out.txt" | tail -1). $(sed -n 3p "$D/result/tables.md")"
}
sets() { local o="" s; for s in clean live flute creaks real read doubled svd ears silence pitch start; do [[ ",$WITHOUT," == *",$s,"* ]] || o="$o,$s"; done; echo "${o#,}"; }
step_look() { "$PY" -I "$T/scripts/closed-check/make.py" "--data=$STUDY" --mode=closed "--open=$COMMIT" "--out=$OUT/closed" look | tee -a "$LOG"; [ "${PIPESTATUS[0]}" = 0 ] || [ -n "$WITHOUT" ] || stop "something is missing: the plan, end of section 2, says what then; go on with --without=<its sets>"; }
step_open() { [ -f "$OUT/frozen.txt" ] && [ "$(cat "$OUT/dry/ok" 2>/dev/null)" = "$COMMIT" ] || stop "first: tree dry look, with this commit"; say "open: from here on the closed people are used"; make_ --mode=closed "--open=$COMMIT" "--out=$OUT/closed" pack || stop "packing: see out.txt"; say "open: archive packed"; make_ --mode=closed "--open=$COMMIT" "--out=$OUT/closed" "--sets=$(sets)" || stop "making the sets: see out.txt"; say "open: sets made${WITHOUT:+, without $WITHOUT}"; }
step_pages() { both "$OUT/closed" || stop "the pages: see out.txt"; answer "$OUT/closed" || stop "the networks alone: see out.txt"; say "pages: both versions have heard everything"; }
step_score() { judge "$OUT/closed" "$OUT/result" || stop "scoring: see out.txt"; say "score: $(head -1 "$OUT/result/tables.md")"; echo "-> $OUT/result/tables.md, words.md, result.json"; }
step_delete() { # the user's condition: the 1.6 GB of voices go when the check is done, and everything cut from them
  [ -f "$OUT/result/result.json" ] || stop "no result yet"; read -r -p "The numbers are committed and read? Then type: delete the closed voices > " yes; [ "$yes" = "delete the closed voices" ] || stop "nothing deleted"
  [ -f "$OUT/frozen.txt" ] || stop "$OUT is not a folder of this check"
  rm -f "$STUDY/closed_cv9/en_train_9.tar" "$STUDY/closed_cv9/READ-FIRST.txt"; rmdir "$STUDY/closed_cv9" || stop "closed_cv9 is not empty"; rm -rf "$OUT/closed" "$OUT/dry"; cmd //c rmdir "$(cygpath -w "$T/node_modules")"; [ -e "$T/node_modules" ] && stop "the link node_modules is still there: do not remove the worktree"; rm -rf "$T/build" "$T/public/pitch-net" "$T/public/resonance-net"; git -C "$HERE" worktree remove --force "$T"
  [ -e "$STUDY/closed_cv9" ] && stop "closed_cv9 is still there"; say "delete: closed_cv9, the sets and the answers are gone; result/, frozen.txt and log.txt stay"
}
for s in "${STEPS[@]}"; do declare -F "step_$s" > /dev/null || stop "no step $s"; "step_$s"; done
