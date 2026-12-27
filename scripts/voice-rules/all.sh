#!/usr/bin/env bash
# all.sh <weights.bin> <data> <out> [<EARS folders> <people.json>] — the rules of README.md with other weights of the pitch network: streams (if missing), posts, every candidate against every limit.
set -euo pipefail
cd "$(dirname "$0")/../.."
weights=$1 data=$2 out=$3 talk=${4:-} people=${5:-} sets=teacher,same,two,creak,styles,reading,quiet py=${PYTHON:-python} practice=()
posts() { nice -n 10 node --import ./scripts/session-oracle/lib/register.mjs scripts/voice-rules/posts.mjs --file="$weights" --out="$out" --net --part="$1/2" "${@:2}"; }
both() { posts 0 "$@" & a=$!; posts 1 "$@" & b=$!; wait $a; wait $b; }
[ -e "$out/quiet.0.json" ] || "$py" -I -W ignore scripts/voice-rules/sets.py --data="$data" --out="$out" --sets=$sets
[ -e "$out/practice.0.json" ] || [ -z "$people" ] || "$py" -I -W ignore scripts/voice-rules/sets.py --data="$data" --out="$out" --sets=practice,talk --talk="$talk" --people="$people"
both --sets=$sets
[ ! -e "$out/whisper.0.json" ] || both --sets=whisper --line
if [ -e "$out/practice.0.json" ]; then both --sets=practice,talk --line; practice=(--practice="$out"); else echo "NO PRACTICE SESSIONS (README.md): the plan's limits for them are not checked"; fi
node scripts/voice-rules/own.mjs --out="$out" "${practice[@]}"
for rule in catching low; do node scripts/voice-rules/last.mjs --out="$out" --rule=$rule; done
