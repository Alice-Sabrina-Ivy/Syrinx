#!/bin/bash
# all.sh <study dir> <list> <split> [workers] [run.mjs args] — pitch.mjs then run.mjs, sharded
H="$(cd "$(dirname "$0")" && pwd)"; N=${4:-12}
for ((s=0;s<N;s++)); do node "$H/pitch.mjs" --root="$1" --list=$2 --split=$3 --shard=$s/$N & done; wait
rm -f "$1"/posts/$2-$3-*.jsonl
for ((s=0;s<N;s++)); do node "$H/run.mjs" --root="$1" --list=$2 --split=$3 --shard=$s/$N ${@:5} & done; wait
